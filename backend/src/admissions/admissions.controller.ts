import { admissionThreshold, eligibility, submitted } from './eligibility.js';
import { appointmentEmails, parseFutureSlot } from './appointment.js';
import { proposeInterviewBank, selectInterviewQuestions, validateQcm, gradeQcm, qcmReport } from './interview-bank.js';
import { proposeSubjects, assess, similarities } from './academic.js';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  UploadedFile,
  UseInterceptors,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth-user.interface.js';
import { compareSubjects, type Subject } from './equivalence.js';

const positive = (x: unknown): number => {
  if (!Number.isSafeInteger(x) || Number(x) <= 0)
    throw new BadRequestException('Identifiant invalide');
  return Number(x);
};
const str = (x: unknown, max = 2000): string => {
  if (typeof x !== 'string' || !x.trim() || x.length > max)
    throw new BadRequestException('Texte obligatoire ou trop long');
  return x.trim();
};
const confirm = (b: any) => {
  if (b?.confirmed !== true)
    throw new BadRequestException('Confirmation explicite obligatoire');
};
const validDates = (date: unknown) => {
  try { return parseFutureSlot(date); } catch { throw new BadRequestException('Date future ISO avec fuseau obligatoire'); }
};
// Catalogue already contains official ISA classroom hours in descriptions.
// Do not infer hours from credits, coefficients, or ambiguous/missing text.
const documentedIsaHours = (code: string, description: string | null): number | null => {
  if (!code.startsWith('ISA-ARCH-') || !description) return null;
  const matches = [...description.matchAll(/Volume horaire présentiel : (\d+(?:[.,]\d+)?) h\./g)];
  if (matches.length !== 1) return null;
  const hours = Number(matches[0][1].replace(',', '.'));
  return Number.isFinite(hours) && hours > 0 ? hours : null;
};
const jsonArr = (x: unknown): Record<string, any>[] =>
  Array.isArray(x) ? (x as Record<string, any>[]) : [];

@Controller('admissions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdmissionsController {
  constructor(private readonly db: PrismaService) {}
  private async candidate(userId: number) {
    const c = await this.db.candidat.findUnique({ where: { userId } });
    if (!c || c.statut !== 'ACTIF') throw new ForbiddenException();
    return c;
  }
  private async owner(userId: number, id: number) {
    const c = await this.candidate(userId);
    const p = await this.db.preinscription.findFirst({
      where: { id, candidatId: c.id },
      include: { formation: true },
    });
    if (!p) throw new NotFoundException();
    return p;
  }
  private async staff(userId: number, formationId: number) {
    const r = await this.db.responsable.findUnique({ where: { userId } });
    const f = await this.db.formation.findUnique({
      where: { id: formationId },
    });
    if (!r || !f || r.etablissementId !== f.etablissementId)
      throw new ForbiddenException();
    return r;
  }

  @Get('profile')
  @Roles('CANDIDAT')
  async profile(@CurrentUser() u: AuthenticatedUser) {
    await this.candidate(u.id);
    return (
      (await this.db.profilAcademique.findUnique({
        where: { userId: u.id },
      })) ?? {}
    );
  }
  @Patch('profile')
  @Roles('CANDIDAT')
  async saveProfile(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    confirm(b);
    await this.candidate(u.id);
    const data = {
      diplome: str(b.diplome, 200),
      niveauEtude: str(b.niveauEtude ?? b.niveau, 100),
      domaine: str(b.domaine, 500),
      objectifs: str(b.objectifs, 500),
    };
    return this.db.profilAcademique.upsert({
      where: { userId: u.id },
      create: { userId: u.id, ...data },
      update: data,
    });
  }
  @Get('review/cases')
  @Roles('RESPONSABLE')
  async cases(@CurrentUser() u: AuthenticatedUser) {
    const staff = await this.db.responsable.findUnique({
      where: { userId: u.id },
    });
    if (!staff) throw new ForbiddenException();
    return this.db.preinscription.findMany({
      where: { formation: { etablissementId: staff.etablissementId } },
      select: {
        id: true,
        statut: true,
        dateCreation: true,
        candidat: { select: { user: { select: { nom: true, prenom: true, email: true } } } },
        formation: { select: { nom: true, id: true } },
        testAdmission: { select: { id: true, score: true, seuilAdmission: true } },
        rendezVous: {
          where: { responsableId: staff.id },
          select: {
            id: true,
            dateHeure: true,
            statut: true,
            entretien: { select: { id: true, score: true } },
          },
        },
      },
    });
  }

  private actionAllowed(action: string) {
    const required = action === 'reserve' ? 'reservation' : ['equivalence', 'interview'].includes(action) ? action : 'preinscription';
    const allowed = (
      process.env.AGENT_TOOLS ??
      'rag,catalogue,orientation,preinscription,reservation,equivalence,interview'
    )
      .split(',')
      .map((x) => x.trim());
    if (!allowed.includes(required))
      throw new ForbiddenException('Outil agent désactivé');
  }
  private signAction(payload: string) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new ForbiddenException('Configuration manquante');
    return createHmac('sha256', secret)
      .update('smartcampus-action:' + payload)
      .digest('base64url');
  }
  @Post('agent/preview')
  @Roles('CANDIDAT')
  async preview(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    await this.candidate(u.id);
    const action = str(b.action, 50);
    if (!['draft', 'submit', 'reserve'].includes(action))
      throw new BadRequestException('Outil non autorisé');
    this.actionAllowed(action);
    let args: Record<string, number>, recap: unknown;
    if (action === 'draft') {
      const formationId = positive(b.formationId);
      const f = await this.db.formation.findFirst({
        where: { id: formationId, statut: 'PUBLIE' },
        select: { id: true, nom: true },
      });
      if (!f) throw new NotFoundException();
      args = { formationId };
      const profile = await this.db.profilAcademique.findUnique({ where: { userId: u.id } });
      if (!profile?.diplome || !profile.niveauEtude || !profile.domaine || !profile.objectifs)
        throw new BadRequestException('Enregistrez le profil académique complet avant la préinscription');
      recap = { action: 'Créer un brouillon', formation: f, diplôme: profile.diplome,
        niveau: profile.niveauEtude, domaine: profile.domaine, objectifs: profile.objectifs };
    } else {
      const id = positive(b.preinscriptionId),
        p = await this.owner(u.id, id);
      args = { preinscriptionId: id };
      recap = {
        action: 'Soumettre la préinscription',
        formation: p.formation.nom,
      };
      if (action === 'submit') {
        const profile = await this.db.profilAcademique.findUnique({ where: { userId: u.id } });
        if (p.statut !== 'BROUILLON' || p.formation.statut !== 'PUBLIE' || !profile?.diplome || !profile.niveauEtude || !profile.domaine || !profile.objectifs)
          throw new BadRequestException('Brouillon, profil complet et formation publiée requis');
        recap = { action: 'Soumettre la préinscription', formation: p.formation.nom,
          diplôme: profile.diplome, niveau: profile.niveauEtude, domaine: profile.domaine, objectifs: profile.objectifs };
      }
      if (action === 'reserve') {
        if (!submitted(p.statut) || eligibility(await this.db.entretien.findUnique({where:{preinscriptionId:id}})) !== 'ELIGIBLE')
          throw new BadRequestException('Test validé et éligibilité requis avant la réservation');
        if (await this.db.rendezVous.findFirst({ where: { preinscriptionId: id, statut: { in: ['PLANIFIE', 'CONFIRME'] } } }))
          throw new ConflictException('Un rendez-vous existe déjà pour ce dossier');
        const slotId = positive(b.slotId);
        const slot = await this.db.availabilitySlot.findFirst({
          where: {
            id: slotId,
            booked: false,
            dateHeure: { gt: new Date() },
            responsable: { etablissementId: p.formation.etablissementId },
          },
        });
        if (!slot) throw new ConflictException('Créneau indisponible');
        args.slotId = slotId;
        recap = {
          action: 'Proposer un créneau (confirmation du responsable requise)',
          formation: p.formation.nom,
          dateHeure: slot.dateHeure,
        };
      }
    }
    const payload = Buffer.from(
      JSON.stringify({
        uid: u.id,
        action,
        args,
        recapHash: createHash('sha256').update(JSON.stringify(recap) ?? '').digest('hex'),
        exp: Date.now() + 5 * 60 * 1000,
      }),
    ).toString('base64url');
    return {
      recap,
      confirmationRequired: true,
      confirmationToken: payload + '.' + this.signAction(payload),
    };
  }
  @Post('agent/confirm')
  @Roles('CANDIDAT')
  async confirmAction(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    confirm(b);
    const token = str(b.confirmationToken, 4000),
      [payload, signature, ...rest] = token.split('.');
    if (!payload || !signature || rest.length)
      throw new BadRequestException('Jeton invalide');
    const expected = Buffer.from(this.signAction(payload)),
      actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
      throw new ForbiddenException('Jeton invalide');
    let x: any;
    try {
      x = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      throw new BadRequestException();
    }
    if (x.uid !== u.id || x.exp < Date.now())
      throw new ForbiddenException('Confirmation expirée ou étrangère');
    this.actionAllowed(x.action);
    if (!['draft', 'submit', 'reserve'].includes(x.action)) throw new BadRequestException('Outil non autorisé');
    const current = await this.preview(u, { action: x.action, ...x.args });
    if (createHash('sha256').update(JSON.stringify(current.recap) ?? '').digest('hex') !== x.recapHash)
      throw new ConflictException('Les informations ont changé. Préparez un nouveau récapitulatif.');
    if (x.action === 'draft')
      return this.draft(u, { ...x.args, confirmed: true });
    if (x.action === 'submit')
      return this.submit(u, x.args.preinscriptionId, { confirmed: true });
    if (x.action === 'reserve')
      return this.reserve(u, x.args.preinscriptionId, {
        slotId: x.args.slotId,
        confirmed: true,
      });
    throw new BadRequestException();
  }

  @Get('preinscriptions')
  @Roles('CANDIDAT')
  async list(@CurrentUser() u: AuthenticatedUser) {
    const c = await this.candidate(u.id);
    const cases = await this.db.preinscription.findMany({
      where: { candidatId: c.id },
      include: {
        formation: true,
        rendezVous: true,
        testAdmission: true,
        equivalences: { select: { id: true, statut: true } },
      },
    });
    return cases.map(({testAdmission, ...p}) => ({...p, eligibility: eligibility(testAdmission), testScore: testAdmission?.score ?? null, testThreshold: testAdmission?.seuilAdmission ?? null}));
  }

  @Post('preinscriptions')
  @Roles('CANDIDAT')
  async draft(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    this.actionAllowed('draft');
    confirm(b);
    const c = await this.candidate(u.id),
      formationId = positive(b.formationId);
    const f = await this.db.formation.findFirst({
      where: { id: formationId, statut: 'PUBLIE' },
    });
    if (!f) throw new NotFoundException('Formation publiée introuvable');
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(${c.id}::integer,${formationId}::integer)::text`;
      const existing = await tx.preinscription.findFirst({
        where: { candidatId: c.id, formationId, statut: { not: 'ANNULEE' } },
      });
      if (existing) return existing;
      return tx.preinscription.create({
        data: {
          candidatId: c.id,
          formationId,
          commentaire:
            typeof b.commentaire === 'string' ? str(b.commentaire) : undefined,
        },
      });
    });
  }

  @Patch('preinscriptions/:id/submit')
  @Roles('CANDIDAT')
  async submit(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('submit');
    confirm(b);
    const p = await this.owner(u.id, id);
    const profile = await this.db.profilAcademique.findUnique({
      where: { userId: u.id },
    });
    if (
      !profile?.diplome ||
      !profile.niveauEtude || !profile.domaine || !profile.objectifs ||
      p.formation.statut !== 'PUBLIE'
    )
      throw new BadRequestException(
        'Diplôme, niveau et formation publiée requis',
      );
    const updated = await this.db.preinscription.updateMany({
      where: { id, statut: 'BROUILLON' },
      data: { statut: 'SOUMISE' },
    });
    if (updated.count !== 1)
      throw new ConflictException('Seul un brouillon peut être soumis');
    return { id, statut: 'SOUMISE' };
  }

  @Get('slots')
  @Roles('RESPONSABLE')
  async ownSlots(@CurrentUser() u: AuthenticatedUser) {
    const r = await this.db.responsable.findUnique({ where: { userId: u.id } });
    if (!r) throw new ForbiddenException();
    return this.db.availabilitySlot.findMany({ where: { responsableId: r.id, dateHeure: { gt: new Date() } }, orderBy: { dateHeure: 'asc' } });
  }

  @Post('slots')
  @Roles('RESPONSABLE')
  async slot(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    const r = await this.db.responsable.findUnique({ where: { userId: u.id } });
    if (!r) throw new ForbiddenException();
    const dateHeure = validDates(b.dateHeure);
    return this.db.availabilitySlot.upsert({
      where: {
        responsableId_dateHeure: {
          responsableId: r.id,
          dateHeure,
        },
      },
      create: { responsableId: r.id, dateHeure },
      update: {},
    });
  }

  @Patch('slots/:id/close')
  @Roles('RESPONSABLE')
  async closeSlot(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() b: any) {
    confirm(b);
    const r=await this.db.responsable.findUnique({where:{userId:u.id}});
    if(!r)throw new ForbiddenException();
    const removed=await this.db.availabilitySlot.deleteMany({where:{id,responsableId:r.id,booked:false,dateHeure:{gt:new Date()}}});
    if(removed.count!==1)throw new ConflictException('Créneau réservé, expiré ou inaccessible');
    return {id,closed:true};
  }

  @Get('preinscriptions/:id/slots')
  @Roles('CANDIDAT')
  async slots(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const p = await this.owner(u.id, id);
    if (!submitted(p.statut) || eligibility(await this.db.entretien.findUnique({where:{preinscriptionId:id}})) !== 'ELIGIBLE')
      throw new BadRequestException('Test validé et éligibilité requis');
    return this.db.availabilitySlot.findMany({
      where: {
        booked: false,
        dateHeure: { gt: new Date() },
        responsable: { etablissementId: p.formation.etablissementId },
      },
      orderBy: { dateHeure: 'asc' },
    });
  }

  @Post('preinscriptions/:id/reserve')
  @Roles('CANDIDAT')
  async reserve(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('reserve');
    confirm(b);
    const p = await this.owner(u.id, id),
      slotId = positive(b.slotId);
    if (!['SOUMISE', 'EN_COURS', 'ACCEPTEE'].includes(p.statut))
      throw new BadRequestException('Préinscription non soumise');
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(-73175::integer, ${p.id}::integer)::text`;
      const current = await tx.preinscription.findFirst({ where: { id: p.id, statut: { in: ['SOUMISE', 'EN_COURS', 'ACCEPTEE'] }, formation: { statut: 'PUBLIE' } } });
      if (!current || eligibility(await tx.entretien.findUnique({where:{preinscriptionId:p.id}})) !== 'ELIGIBLE') throw new ConflictException('Dossier non éligible ou non réservable');
      if (await tx.rendezVous.findFirst({ where: { preinscriptionId: p.id, statut: { in: ['PLANIFIE', 'CONFIRME'] } } }))
        throw new ConflictException('Un rendez-vous existe déjà pour ce dossier');
      const slot = await tx.availabilitySlot.findFirst({
        where: {
          id: slotId,
          booked: false,
          dateHeure: { gt: new Date() },
          responsable: { etablissementId: p.formation.etablissementId },
        },
      });
      if (!slot) throw new ConflictException('Créneau indisponible');
      const held = await tx.availabilitySlot.updateMany({
        where: { id: slotId, booked: false, dateHeure: { gt: new Date() } },
        data: { booked: true },
      });
      if (held.count !== 1) throw new ConflictException('Créneau déjà réservé');
      const appointment = await tx.rendezVous.create({
        data: {
          preinscriptionId: p.id,
          responsableId: slot.responsableId,
          dateHeure: slot.dateHeure,
          statut: 'PLANIFIE',
        },
      });
      return {...appointment, notificationStatus:'NOT_QUEUED'};
    });
  }

  @Patch('review/rendez-vous/:id/confirm')
  @Roles('RESPONSABLE')
  async confirmAppointment(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() b:any) {
    this.actionAllowed('reserve'); confirm(b);
    const r=await this.db.rendezVous.findUnique({where:{id},include:{preinscription:true}});
    if(!r) throw new NotFoundException();
    const staff=await this.staff(u.id,r.preinscription.formationId);
    if(staff.id!==r.responsableId) throw new ForbiddenException();
    return this.db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(-73175::integer, ${r.preinscriptionId}::integer)::text`;
      const p=await tx.preinscription.findUniqueOrThrow({where:{id:r.preinscriptionId},include:{formation:true,candidat:true}});
      if(!submitted(p.statut) || p.formation.statut!=='PUBLIE' || eligibility(await tx.entretien.findUnique({where:{preinscriptionId:p.id}}))!=='ELIGIBLE') throw new ConflictException('Dossier non éligible');
      const changed=await tx.rendezVous.updateMany({where:{id,responsableId:staff.id,statut:'PLANIFIE',dateHeure:{gt:new Date()}},data:{statut:'CONFIRME'}});
      if(changed.count!==1) throw new ConflictException('Créneau expiré ou déjà traité');
      const appointment=await tx.rendezVous.findUniqueOrThrow({where:{id}});
      // Commit confirmation AND notifications together. Never send before DB commit.
      const [candidate, responsible] = await Promise.all([
        tx.user.findUniqueOrThrow({where:{id:p.candidat.userId},select:{email:true}}),
        tx.responsable.findUniqueOrThrow({where:{id:staff.id},select:{user:{select:{email:true}}}}),
      ]);
      await tx.admissionEmail.createMany({data:appointmentEmails(appointment.id,p.formation.nom,appointment.dateHeure,candidate.email,responsible.user.email),skipDuplicates:true});
      return {...appointment, notificationStatus:'QUEUED'};
    });
  }

  @Patch('review/rendez-vous/:id/reject')
  @Roles('RESPONSABLE')
  async rejectAppointment(@CurrentUser() u:AuthenticatedUser,@Param('id',ParseIntPipe) id:number,@Body() b:any) {
    this.actionAllowed('reserve'); confirm(b);
    const r=await this.db.rendezVous.findUnique({where:{id},include:{preinscription:true}});
    if(!r)throw new NotFoundException();
    const staff=await this.staff(u.id,r.preinscription.formationId);
    if(staff.id!==r.responsableId)throw new ForbiddenException();
    return this.db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(-73175::integer, ${r.preinscriptionId}::integer)::text`;
      const changed=await tx.rendezVous.updateMany({where:{id,statut:'PLANIFIE',responsableId:staff.id},data:{statut:'ANNULE'}});
      if(changed.count!==1)throw new ConflictException('Créneau déjà traité');
      await tx.availabilitySlot.updateMany({where:{responsableId:staff.id,dateHeure:r.dateHeure,booked:true},data:{booked:false}});
      return {id,statut:'ANNULE'};
    });
  }

  @Get('rendez-vous/:id/notification')
  @Roles('CANDIDAT')
  async notification(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    const r=await this.appointment(u,id);
    const status=await this.db.admissionEmail.findUnique({where:{eventKey:`appointment:${r.id}:candidate`},select:{status:true,sentAt:true}});
    return status??{status:'NOT_QUEUED',sentAt:null};
  }

  @Post('preinscriptions/:id/equivalences')
  @Roles('CANDIDAT')
  async equivalence(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('equivalence');
    await this.owner(u.id, id);
    confirm(b);
    return this.db.equivalence.create({
      data: {
        preinscriptionId: id,
        diplomeSource: str(b.diplomeSource, 200),
        etablissementSource: str(b.etablissementSource, 200),
      },
    });
  }
  private async ownEquivalence(u: AuthenticatedUser, id: number) {
    const e = await this.db.equivalence.findUnique({ where: { id } });
    if (!e) throw new NotFoundException();
    await this.owner(u.id, e.preinscriptionId);
    return e;
  }

  @Post('equivalences/:id/evidence')
  @Roles('CANDIDAT')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  async evidence(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() f: Express.Multer.File,
  ) {
    this.actionAllowed('equivalence');
    const e = await this.ownEquivalence(u, id);
    if (
      e.statut !== 'EN_ATTENTE' ||
      !f?.buffer ||
      !/\.(pdf|docx)$/i.test(f.originalname)
    )
      throw new BadRequestException('PDF/DOCX requis, dossier en attente');
    const isPdf = /\.pdf$/i.test(f.originalname);
    const signature = f.buffer.subarray(0, 5);
    if (!f.buffer.length || (isPdf ? signature.toString('ascii') !== '%PDF-' : f.buffer.subarray(0, 4).toString('hex') !== '504b0304'))
      throw new BadRequestException('Signature PDF/DOCX invalide');
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(f.buffer)], { type: f.mimetype }),
      f.originalname,
    );
    form.append('document_id', String(id));
    form.append('version_id', String(id));
    let text: string | null = null,
      status = 'A_CORRIGER';
    try {
      const base = (
        process.env.AI_SERVICE_URL || 'http://localhost:8000'
      ).replace(/\/+$/, '');
      const response = await fetch(base + '/api/v1/documents/extract', {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(120000),
      });
      if (response.ok) {
        const result: any = await response.json();
        text = (result.sections || [])
          .map((s: any) =>
            [
              s.title,
              s.content,
              (s.tables || [])
                .flatMap((t: any) => t.rows.map((r: string[]) => r.join(' | ')))
                .join('\n'),
            ].join('\n'),
          )
          .join('\n')
          .slice(0, 200000);
        status = text?.trim() && result.status === 'SUCCESS' ? 'EXTRAIT' : 'A_CORRIGER';
      }
    } catch {
      /* keep attachment privately for human correction */
    }
    return this.db.$transaction(async (tx) => {
      const locked = await tx.equivalence.updateMany({
        where: { id, statut: 'EN_ATTENTE', updatedAt: e.updatedAt },
        data: { report: Prisma.DbNull, subjects: [] },
      });
      if (!locked.count) throw new ConflictException('Dossier modifié');
      if (await tx.equivalenceEvidence.count({ where: { equivalenceId: id } }) >= 20)
        throw new BadRequestException('Maximum 20 pièces par dossier');
      return tx.equivalenceEvidence.create({
        data: {
          equivalenceId: id,
          filename: f.originalname,
          content: new Uint8Array(f.buffer),
          extractedText: text,
          extractionStatus: status,
        },
        select: {
          id: true,
          filename: true,
          extractedText: true,
          extractionStatus: true,
        },
      });
    });
  }

  @Get('equivalences/:id')
  @Roles('CANDIDAT')
  async getEquivalence(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const dossier = await this.ownEquivalence(u, id);
    const evidence = await this.db.equivalenceEvidence.findMany({
      where: { equivalenceId: id },
      select: {
        id: true,
        filename: true,
        extractedText: true,
        extractionStatus: true,
      },
    });
    return {
      ...dossier,
      evidence,
      suggestions: proposeSubjects(
        evidence.map((x) => x.extractedText || '').join('\n'),
      ),
    };
  }
  @Get('equivalences/:id/evidence/:evidenceId/download')
  @Roles('CANDIDAT', 'RESPONSABLE')
  async evidenceDownload(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number,
    @Param('evidenceId', ParseIntPipe) evidenceId: number) {
    if (u.role === 'CANDIDAT') await this.ownEquivalence(u, id);
    else {
      const e = await this.db.equivalence.findUnique({ where: { id }, include: { preinscription: true } });
      if (!e) throw new NotFoundException();
      await this.staff(u.id, e.preinscription.formationId);
    }
    const file = await this.db.equivalenceEvidence.findFirst({ where: { id: evidenceId, equivalenceId: id },
      select: { filename: true, content: true } });
    if (!file) throw new NotFoundException();
    const filename = file.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-150) || 'piece';
    return new StreamableFile(Buffer.from(file.content), { type: 'application/octet-stream', disposition: `attachment; filename="${filename}"` });
  }

  @Patch('equivalences/:id/evidence/:evidenceId')
  @Roles('CANDIDAT')
  async correctEvidence(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('evidenceId', ParseIntPipe) evidenceId: number,
    @Body() b: any,
  ) {
    this.actionAllowed('equivalence');
    const e = await this.ownEquivalence(u, id);
    if (e.statut !== 'EN_ATTENTE') throw new BadRequestException();
    return this.db.$transaction(async (tx) => {
      const locked = await tx.equivalence.updateMany({
        where: { id, statut: 'EN_ATTENTE', updatedAt: e.updatedAt },
        data: { report: Prisma.DbNull, subjects: [] },
      });
      if (!locked.count) throw new ConflictException('Dossier modifié');
      const updated = await tx.equivalenceEvidence.updateMany({
        where: { id: evidenceId, equivalenceId: id },
        data: {
          extractedText: str(b.text, 200000),
          extractionStatus: 'CORRIGE_CANDIDAT',
        },
      });
      if (updated.count !== 1) throw new NotFoundException();
      return { id: evidenceId, status: 'CORRIGE_CANDIDAT' };
    });
  }

  @Get('review/equivalences')
  @Roles('RESPONSABLE')
  async reviewEquivalences(@CurrentUser() u: AuthenticatedUser) {
    const r = await this.db.responsable.findUnique({ where: { userId: u.id } });
    if (!r) throw new ForbiddenException();
    return this.db.equivalence.findMany({
      where: {
        preinscription: { formation: { etablissementId: r.etablissementId } },
      },
      include: {
        evidence: {
          select: {
            id: true,
            filename: true,
            extractedText: true,
            extractionStatus: true,
          },
        },
      },
    });
  }

  @Patch('equivalences/:id/subjects')
  @Roles('CANDIDAT')
  async subjects(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('equivalence');
    const e = await this.ownEquivalence(u, id);
    confirm(b);
    if (
      e.statut !== 'EN_ATTENTE' ||
      !Array.isArray(b.subjects) ||
      !b.subjects.length ||
      b.subjects.length > 100 ||
      b.subjects.some((s: any) => !s || typeof s !== 'object')
    )
      throw new BadRequestException();
    const subjects = b.subjects.map((s: any) => ({
      name: str(s.name, 250),
      description: s.description ? str(s.description, 4000) : '',
      skills: s.skills ? str(s.skills, 2000) : '',
      credits:
        typeof s.credits === 'number' &&
        Number.isFinite(s.credits) &&
        s.credits >= 0
          ? s.credits
          : null,
      hours:
        typeof s.hours === 'number' && Number.isFinite(s.hours) && s.hours >= 0
          ? s.hours
          : null,
    }));
    return this.db.equivalence.update({
      where: { id, statut: 'EN_ATTENTE', updatedAt: e.updatedAt },
      data: { subjects, report: Prisma.DbNull },
    });
  }

  @Get('equivalences/:id/programmes')
  @Roles('CANDIDAT')
  async targetProgrammes(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    const e = await this.ownEquivalence(u, id);
    const p = await this.owner(u.id, e.preinscriptionId);
    if (p.formation.statut !== 'PUBLIE') throw new BadRequestException('Formation non publiée');
    return this.db.programme.findMany({
      where: { specialite: { formationId: p.formationId } },
      select: { id: true, nom: true, annee: true, specialite: { select: { nom: true } }, _count: { select: { programmeMatieres: true } } },
      orderBy: [{ annee: 'asc' }, { id: 'asc' }],
    });
  }

  @Post('equivalences/:id/analyse')
  @Roles('CANDIDAT')
  async analyse(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('equivalence');
    const e = await this.ownEquivalence(u, id);
    if (e.statut !== 'EN_ATTENTE') throw new BadRequestException();
    const p = await this.owner(u.id, e.preinscriptionId);
    if (p.formation.statut !== 'PUBLIE')
      throw new BadRequestException('Formation non publiée');
    const programmeId = positive(b?.programmeId);
    const programme = await this.db.programme.findFirst({
      where: { id: programmeId, specialite: { formationId: p.formationId } },
      select: { id: true, nom: true, annee: true, specialite: { select: { nom: true } } },
    });
    if (!programme) throw new BadRequestException('Programme hors de la formation choisie');
    const official = await this.db.matiere.findMany({
      where: { programmeMatieres: { some: { programmeId } } },
      orderBy: { id: 'asc' },
    });
    const source = jsonArr(e.subjects) as unknown as Subject[];
    const count = await this.db.equivalenceEvidence.count({
      where: { equivalenceId: id },
    });
    if (!count || !source.length || !official.length)
      throw new BadRequestException(
        'Données insuffisantes. Vérifiez les pièces, les matières confirmées et le programme officiel.',
      );
    const targets = official.map((m) => ({
      name: m.nom,
      description: m.description || '',
      credits: m.credits,
      hours: m.heures ?? documentedIsaHours(m.code, m.description),
      skills: m.competences || '',
    }));
    const describe = (s: Subject) =>
      [s.name, s.description, s.skills]
        .filter(Boolean)
        .join(' ')
        .slice(0, 5000);
    const matrix = await similarities(
      source.map(describe),
      targets.map(describe),
    );
    const report = { ...compareSubjects(source, targets, matrix), programme, formationId: p.formationId,
      calculatedAt: new Date().toISOString(), sourceConfirmedByCandidate: true };
    const saved = await this.db.equivalence.updateMany({
      where: { id, statut: 'EN_ATTENTE', updatedAt: e.updatedAt },
      data: { report },
    });
    if (saved.count !== 1) throw new ConflictException('Dossier modifié');
    return report;
  }

  @Patch('equivalences/:id/decision')
  @Roles('RESPONSABLE')
  async decide(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    const e = await this.db.equivalence.findUnique({
      where: { id },
      include: { preinscription: true },
    });
    if (!e) throw new NotFoundException();
    await this.staff(u.id, e.preinscription.formationId);
    confirm(b);
    if (
      !['ACCEPTEE', 'REFUSEE'].includes(b.statut) ||
      e.statut !== 'EN_ATTENTE' ||
      !e.report ||
      typeof (e.report as any).coverage !== 'number' ||
      !(e.report as any).programme?.id
    )
      throw new BadRequestException();
    const r = await this.db.equivalence.updateMany({
      where: { id, statut: 'EN_ATTENTE', updatedAt: e.updatedAt },
      data: { statut: b.statut, decision: str(b.decision) },
    });
    if (r.count !== 1) throw new ConflictException();
    return { id, statut: b.statut };
  }

  @Get('questions')
  @Roles('RESPONSABLE')
  async questions(@CurrentUser() u: AuthenticatedUser, @Query('formationId', ParseIntPipe) formationId: number) {
    await this.staff(u.id, formationId);
    return this.db.interviewQuestion.findMany({ where: { formationId }, orderBy: { id: 'asc' } });
  }
  @Post('questions/propose')
  @Roles('RESPONSABLE')
  async proposeQuestions(@CurrentUser() u: AuthenticatedUser,@Body() b:any) {
    confirm(b);
    const formationId=positive(b.formationId);
    await this.staff(u.id,formationId);
    const form=await this.db.formation.findFirst({where:{id:formationId,statut:'PUBLIE'},select:{nom:true,etablissement:{select:{code:true}}}});
    if(!form)throw new BadRequestException('Formation publiée requise');
    const suggestions=proposeInterviewBank(form.nom,form.etablissement.code);
    if(!suggestions.length)throw new BadRequestException('Aucune banque initiale pour cette formation. Ajoutez des QCM spécifiques.');
    return this.db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(-73178::integer, ${formationId}::integer)::text`;
      const existing=await tx.interviewQuestion.findMany({where:{formationId,questionType:{not:null}},select:{prompt:true}});
      const known=new Set(existing.map(x=>x.prompt));
      const rows=suggestions.filter(x=>!known.has(x.prompt)).map(x=>({...x,formationId,active:false}));
      if(rows.length)await tx.interviewQuestion.createMany({data:rows});
      return {created:rows.length,status:'A_VALIDER_PAR_RESPONSABLE'};
    });
  }

  @Patch('questions/:id')
  @Roles('RESPONSABLE')
  async questionStatus(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() b: any) {
    const question = await this.db.interviewQuestion.findUnique({ where: { id } });
    if (!question) throw new NotFoundException();
    await this.staff(u.id, question.formationId);
    confirm(b);
    if (typeof b.active !== 'boolean') throw new BadRequestException('État actif booléen requis');
    const edit = ['prompt','criteria','difficulty','questionType','options','correctOptions'].some(k=>b[k]!==undefined);
    if(edit && question.active)throw new BadRequestException('Désactivez la question avant de la modifier');
    if(edit && !['FACILE','MOYEN','DIFFICILE'].includes(b.difficulty))throw new BadRequestException('Difficulté invalide');
    const fields=edit?this.qcmFields(b):b.active?this.qcmFields(question):null;
    return this.db.interviewQuestion.update({where:{id},data:{active:b.active,...(edit&&fields?{prompt:str(b.prompt),criteria:str(b.criteria),difficulty:b.difficulty,...fields}:{})}});
  }
  private qcmFields(b:any) {
    try {return validateQcm(b);}catch(e){throw new BadRequestException(e instanceof Error?e.message:'QCM invalide');}
  }
  @Post('questions')
  @Roles('RESPONSABLE')
  async question(@CurrentUser() u: AuthenticatedUser, @Body() b: any) {
    const formationId = positive(b.formationId);
    await this.staff(u.id, formationId);
    if (!['FACILE', 'MOYEN', 'DIFFICILE'].includes(b.difficulty))throw new BadRequestException('Difficulté invalide');
    return this.db.interviewQuestion.create({data:{formationId,prompt:str(b.prompt),criteria:str(b.criteria),difficulty:b.difficulty,...this.qcmFields(b),active:false}});
  }
  private async appointment(u: AuthenticatedUser, id: number) {
    const r = await this.db.rendezVous.findUnique({
      where: { id },
      include: { preinscription: true, entretien: true },
    });
    if (!r) throw new NotFoundException();
    await this.owner(u.id, r.preinscriptionId);
    return r;
  }
  @Post('preinscriptions/:id/interview')
  @Roles('CANDIDAT')
  async start(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('interview');
    confirm(b);
    const p = await this.owner(u.id, id);
    if (!submitted(p.statut) || p.formation.statut !== 'PUBLIE') throw new BadRequestException('Préinscription soumise et formation publiée requises');
    const existing = await this.db.entretien.findUnique({where:{preinscriptionId:id}});
    if(existing) return this.progress(existing.id,existing.progression);
    const questions = await this.db.interviewQuestion.findMany({
      where: { formationId: p.formationId, active: true, questionType:{in:['UNIQUE','MULTIPLE']} },
      orderBy: { id: 'asc' },
    });
    if (questions.filter(q=>q.difficulty==='FACILE').length<4 || questions.filter(q=>q.difficulty==='MOYEN').length<3 || questions.filter(q=>q.difficulty==='DIFFICILE').length<3)
      throw new BadRequestException('Banque QCM insuffisante : 4 faciles, 3 moyennes et 3 difficiles actives requises.');
    for(const q of questions)this.qcmFields(q);
    const chosen = selectInterviewQuestions(questions, id);
    const result = await this.db.entretien.upsert({
      where: { preinscriptionId: id },
      create: {
        preinscriptionId: id,
        seuilAdmission: admissionThreshold(),
        progression: chosen.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          criteria: q.criteria,
          difficulty: q.difficulty,
          ...this.qcmFields(q),
          answer: null,
        })),
      },
      update: {},
    });
    return this.progress(result.id, result.progression);
  }
  private progress(id: number, value: unknown) {
    const all = jsonArr(value),
      next = all.find((q) => q.answer === null);
    return {
      id,
      answered: all.filter((q) => q.answer !== null).length,
      total: all.length,
      next: next
        ? { id: next.id, prompt: next.prompt, difficulty: next.difficulty, ...(next.questionType?{questionType:next.questionType,options:next.options}:{}) }
        : null,
    };
  }
  @Post('preinscriptions/:id/interview/answer')
  @Roles('CANDIDAT')
  async answer(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    this.actionAllowed('interview');
    const p=await this.owner(u.id, id);
    if(!submitted(p.statut) || p.formation.statut!=='PUBLIE') throw new BadRequestException('Dossier non actif');
    const e=await this.db.entretien.findUnique({where:{preinscriptionId:id}});
    if(!e) throw new NotFoundException();
    const q = jsonArr(e.progression),
      next = q.find((x) => x.answer === null);
    if (!next || next.id !== positive(b.questionId))
      throw new ConflictException('Question inattendue');
    if(next.questionType){
      try{Object.assign(next,gradeQcm(next,b.selectedOptions));}catch(e){throw new BadRequestException(e instanceof Error?e.message:'Choix invalides');}
    }else{
      // Historical pre-QCM sessions only: retain their original review semantics.
      next.answer=str(b.answer,4000);Object.assign(next,await assess(next.answer,next.reference,next.criteria));
    }
    const complete=q.every(x=>x.answer!==null);
    const known=q.filter(x=>x.evaluation==='CORRECT_EXACT').length;
    const auto=complete&&q.every(x=>!!x.questionType)?qcmReport(q.map(x=>({prompt:x.prompt,criteria:x.criteria,evaluation:x.evaluation,reason:x.reason}))):null;
    const result = await this.db.entretien.updateMany({
      where: { id: e.id, updatedAt: e.updatedAt },
      data: {
        progression: q,
        resultat: auto ? JSON.stringify(auto.report) : complete
          ? JSON.stringify({
              exact: known,
              aExaminer: q.length - known,
              total: q.length,
              scoreMinimalIndicatif: Math.round(100 * known / q.length),
              limitation: 'Les réponses ouvertes non évaluables sont à examiner. Aucun score final sans revue.',
              evaluations: q.map((x) => ({ question: x.prompt, critere: x.criteria, evaluation: x.evaluation, verification: x.reason })),
              pointsForts: q
                .filter((x) => x.evaluation === 'CORRECT_EXACT')
                .map((x) => x.criteria),
              niveau: known === q.length ? 'Acquis' : 'À confirmer',
              difficultes: q
                .filter((x) => x.evaluation === 'A_EXAMINER')
                .map((x) => ({ critere: x.criteria, verification: x.reason })),
            })
          : null,
        score: auto ? auto.score : complete && known === q.length ? 100 : null,
      },
    });
    if (result.count !== 1)
      throw new ConflictException('Progression modifiée; réessayer');
    return this.progress(e.id, q);
  }
  @Get('review/preinscriptions/:id/interview')
  @Roles('RESPONSABLE')
  async staffInterview(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const p=await this.db.preinscription.findUnique({where:{id}});
    if(!p) throw new NotFoundException();
    await this.staff(u.id,p.formationId);
    const e=await this.db.entretien.findUnique({where:{preinscriptionId:id}});
    if(!e) throw new NotFoundException();
    return e;
  }
  @Patch('review/preinscriptions/:id/interview')
  @Roles('RESPONSABLE')
  async grade(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: any,
  ) {
    const e = await this.staffInterview(u, id);
    if (
      !jsonArr(e.progression).length || !jsonArr(e.progression).every((x) => typeof x.answer === 'string' && x.answer.trim()) ||
      typeof b.score !== 'number' ||
      !Number.isFinite(b.score) ||
      b.score < 0 ||
      b.score > 100
    )
      throw new BadRequestException('Entretien incomplet ou score invalide');
    confirm(b);
    if(e.score!==null) throw new ConflictException('Résultat final déjà enregistré');
    const result = await this.db.entretien.updateMany({
      where: { id: e.id, updatedAt: e.updatedAt, score:null },
      data: {
        score: b.score,
        commentaire: str(b.commentaire, 4000),
        resultat: JSON.stringify({
          reviewed: true,
          score: b.score,
          evaluations: jsonArr(e.progression).map(x => ({ question: x.prompt, critere: x.criteria, evaluation: x.evaluation, verification: x.reason })),
          pointsForts: str(b.pointsForts, 2000),
          difficultes: str(b.difficultes, 2000),
        }),
      },
    });
    if (result.count !== 1) throw new ConflictException('Entretien modifié; actualisez la revue');
    return { id: e.id, score: b.score, reviewed: true, eligibility: eligibility({...e,score:b.score}) };
  }
  // Legacy read-only reports remain accessible; old mutation routes are retired.
  @Get('rendez-vous/:id/interview')
  @Roles('CANDIDAT')
  async legacyInterview(@CurrentUser() u:AuthenticatedUser,@Param('id',ParseIntPipe) id:number) {
    const r=await this.appointment(u,id);
    if(!r.entretien)throw new NotFoundException();
    return {...this.progress(r.entretien.id,r.entretien.progression),report:r.entretien.resultat,score:r.entretien.score,legacy:true};
  }
  @Get('review/rendez-vous/:id/interview')
  @Roles('RESPONSABLE')
  async legacyStaffInterview(@CurrentUser() u:AuthenticatedUser,@Param('id',ParseIntPipe) id:number) {
    const r=await this.db.rendezVous.findUnique({where:{id},include:{preinscription:true,entretien:true}});
    if(!r?.entretien)throw new NotFoundException();
    const staff=await this.staff(u.id,r.preinscription.formationId);
    if(staff.id!==r.responsableId)throw new ForbiddenException();
    return r.entretien;
  }
  @Get('preinscriptions/:id/interview')
  @Roles('CANDIDAT')
  async interview(
    @CurrentUser() u: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.owner(u.id, id);
    const e=await this.db.entretien.findUnique({where:{preinscriptionId:id}});
    if(!e) throw new NotFoundException();
    return { ...this.progress(e.id,e.progression), report:e.resultat, score:e.score, threshold:e.seuilAdmission, eligibility:eligibility(e) };
  }
}
