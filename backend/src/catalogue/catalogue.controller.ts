import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { Req, UseGuards, BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CatalogueService, CATALOGUE_RESOURCES, CatalogueResource } from './catalogue.service.js';
import { CatalogueDto, ListQueryDto, ProgrammeMatiereDto } from './dto/catalogue.dto.js';

@Controller(['', 'api'])
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  private resource(value: string): CatalogueResource {
    if (!(CATALOGUE_RESOURCES as readonly string[]).includes(value)) {
      throw new BadRequestException('Ressource catalogue inconnue.');
    }
    return value as CatalogueResource;
  }

  @Get('agent/catalogue')
  agentCatalogue() {
    return this.catalogue.agentCatalogue();
  }

  // Consultation publique : uniquement les ressources publiées et, pour les tarifs
  // et conditions d'admission, encore dans leur période de validité.
  @Get([...CATALOGUE_RESOURCES])
  list(@Req() req: { path: string }, @Query() query: ListQueryDto) {
    const raw = req.path.split('/').filter(Boolean).slice(-1)[0];
    return this.catalogue.list(this.resource(raw), query, true);
  }
 // Consultation de gestion : inclut les brouillons et archives.
  // Accès de gestion réservé aux administrateurs.
  @Get('gestion/:resource')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  gestionList(@Param('resource') raw: string, @Query() query: ListQueryDto) {
    return this.catalogue.list(this.resource(raw), query, false);
  }

  @Get('gestion/:resource/:id')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  gestionGet(@Param('resource') raw: string, @Param('id', ParseIntPipe) id: number) {
    return this.catalogue.get(this.resource(raw), id, false);
  }
  @Get(CATALOGUE_RESOURCES.map(resource => `${resource}/:id`))
  get(@Req() req: { path: string }, @Param('id', ParseIntPipe) id: number) {
    const raw = req.path.split('/').filter(Boolean).slice(-2)[0];
    return this.catalogue.get(this.resource(raw), id, true);
  }



  @Post('gestion/:resource')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  create(@Param('resource') raw: string, @Body() body: CatalogueDto) {
    return this.catalogue.create(this.resource(raw), body);
  }

  @Patch('gestion/:resource/:id')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  update(@Param('resource') raw: string, @Param('id', ParseIntPipe) id: number, @Body() body: CatalogueDto) {
    return this.catalogue.update(this.resource(raw), id, body);
  }

  @Delete('gestion/:resource/:id')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  remove(@Param('resource') raw: string, @Param('id', ParseIntPipe) id: number) {
    return this.catalogue.remove(this.resource(raw), id);
  }

  @Get('programmes/:id/matieres')
  programmeMatieres(@Param('id', ParseIntPipe) id: number) {
    return this.catalogue.listProgrammeMatieres(id, true);
  }

  @Post('gestion/programmes/:id/matieres')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  linkMatiere(@Param('id', ParseIntPipe) id: number, @Body() body: ProgrammeMatiereDto) {
    return this.catalogue.linkMatiere(id, body);
  }

  @Delete('gestion/programmes/:id/matieres/:matiereId')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles("ADMIN")
  unlinkMatiere(
    @Param('id', ParseIntPipe) id: number,
    @Param('matiereId', ParseIntPipe) matiereId: number,
  ) {
    return this.catalogue.unlinkMatiere(id, matiereId);
  }
}
