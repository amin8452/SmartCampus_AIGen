#!/usr/bin/env python3
"""Recette locale SmartCampus. Crée 2 candidats FICTIFS et leurs dossiers; pas de reset ni suppression.
Les nouveaux créneaux et dossiers sont conservés; une question de test inactive est créée. Initialise les banques QCM avant la recette.
Exécuter uniquement dans smartcampus-team, avec --run. Aucun accès à des données réelles externes.
"""
import argparse, datetime as dt, io, json, re, secrets, subprocess, uuid, zipfile, time
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from xml.sax.saxutils import escape
BASE='http://127.0.0.1:3000/api'

def call(method,path,token=None,data=None,expected=(200,201),raw=None,content_type=None,binary=False):
    headers={'Accept':'application/json'}
    if token: headers['Authorization']='Bearer '+token
    if data is not None: raw=json.dumps(data,ensure_ascii=False).encode();content_type='application/json'
    if content_type: headers['Content-Type']=content_type
    try:
        with urlopen(Request(BASE+path,data=raw,headers=headers,method=method),timeout=240) as r: status,body=r.status,r.read()
    except HTTPError as e: status,body=e.code,e.read()
    assert status in expected,f'{method} {path}: HTTP {status}, attendu {expected}: {body[:600]!r}'
    if binary:return body
    return json.loads(body) if body else None

def login(email,password):return call('POST','/auth/login',data={'email':email,'password':password})['access_token']

def new_candidate(tag):
    email=f'recette.mariem.{tag}@example.test'; password='Test!'+secrets.token_hex(12)
    call('POST','/auth/register/candidat',data={'email':email,'password':password,'nom':'Recette Sprint2','prenom':'Fictif'})
    print('Candidat fictif :',email,flush=True)
    return login(email,password)

def docx():
    # A small valid OOXML document with a table, purely synthetic test data.
    types='''<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'''
    rels='''<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'''
    rows=[['Matière','Crédits','Heures','Contenu','Compétences'],['Algorithmique','5','30','Graphes et parcours','Résolution de problèmes']]
    table=''.join('<w:tr>'+''.join('<w:tc><w:p><w:r><w:t>'+escape(c)+'</w:t></w:r></w:p></w:tc>' for c in row)+'</w:tr>' for row in rows)
    xml='<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Relevé FICTIF de recette</w:t></w:r></w:p><w:tbl><w:tblPr/><w:tblGrid>'+('<w:gridCol w:w="1800"/>'*5)+'</w:tblGrid>'+table+'</w:tbl><w:sectPr/></w:body></w:document>'
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml',types);z.writestr('_rels/.rels',rels);z.writestr('word/document.xml',xml)
    return b.getvalue()

def upload(path,token,content,name='recette-fictive.docx',expected=(200,201)):
    boundary='smartcampus-'+uuid.uuid4().hex
    raw=(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{name}"\r\nContent-Type: application/octet-stream\r\n\r\n').encode()+content+f'\r\n--{boundary}--\r\n'.encode()
    return call('POST',path,token,raw=raw,content_type='multipart/form-data; boundary='+boundary,expected=expected)

def counts():
    sql='SELECT (SELECT count(*) FROM documents), (SELECT count(*) FROM document_versions), (SELECT count(*) FROM document_chunks), (SELECT count(embedding) FROM document_chunks)'
    return subprocess.check_output(['docker','exec','smartcampus-team-postgres','sh','-c','psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"','sh',sql],text=True).strip()

def prepare(t,action,**args):
    r=call('POST','/admissions/agent/preview',t,{'action':action,**args});assert r['confirmationRequired'] and r['recap'];return r

def execute(t,p,expected=(200,201)):
    return call('POST','/admissions/agent/confirm',t,{'confirmationToken':p['confirmationToken'],'confirmed':True},expected=expected)

def sql(query):
    return subprocess.check_output(['docker','exec','smartcampus-team-postgres','sh','-c','psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"','sh',query],text=True).strip()

def mail_mode():
    mode=subprocess.check_output(['docker','exec','smartcampus-team-ai-service','sh','-c','printf "%s|%s" "$SMTP_ENABLED" "$SMTP_HOST"'],text=True).strip().split('|')
    if mode[0].lower() in ('','0','false','no','off'): return False
    if mode[1]=='mailpit': return True
    raise SystemExit('SMTP réel interdit pour cette recette fictive. Utilisez SMTP désactivé ou Mailpit local.')

def run():
    smtp=mail_mode()
    print('Mode SMTP : '+('Mailpit local' if smtp else 'désactivé (outbox uniquement)'),flush=True)
    print('Recette locale : création de données FICTIVES, sans suppression. Interrompre les autres tests documentaires pendant la recette.',flush=True)
    before=counts()
    staff=login('responsable.nau.iit@gmail.com','Demo@2026!'); foreign=login('responsable.nau.isa@gmail.com','Demo@2026!')
    forms=call('GET','/formations?limit=100')['data']
    f=next(x for x in forms if x['nom']=='Génie Informatique');fid=f['id']
    tag=uuid.uuid4().hex[:12];a=new_candidate(tag+'a');b=new_candidate(tag+'b')
    A='/admissions';form={'diplome':'Licence informatique (FICTIF)','niveau':'Bac+3','domaine':'Informatique','objectifs':'Cycle ingénieur'}
    call('GET',A+'/preinscriptions',expected=(401,));call('GET',A+'/preinscriptions',staff,expected=(403,))
    call('POST',A+'/agent/preview',a,{'action':'draft','formationId':fid},expected=(400,))
    call('PATCH',A+'/profile',a,{**form,'confirmed':False},expected=(400,))
    def dossier(t):
        call('PATCH',A+'/profile',t,{**form,'confirmed':True})
        pr=prepare(t,'draft',formationId=fid)
        assert not call('GET',A+'/preinscriptions',t)
        call('POST',A+'/agent/confirm',t,{'confirmationToken':pr['confirmationToken'],'confirmed':False},expected=(400,))
        p=execute(t,pr);assert p['statut']=='BROUILLON';return p['id']
    pid=dossier(a);other=dossier(b)
    call('GET',f'{A}/preinscriptions/{pid}/slots',b,expected=(404,))
    p=prepare(a,'submit',preinscriptionId=pid)
    execute(b,p,expected=(403,));assert call('GET',A+'/preinscriptions',a)[0]['statut']=='BROUILLON'
    call('PATCH',A+'/profile',a,{**form,'objectifs':'Objectif changé (FICTIF)','confirmed':True});execute(a,p,expected=(409,))
    execute(a,prepare(a,'submit',preinscriptionId=pid));execute(b,prepare(b,'submit',preinscriptionId=other))
    print('OK SA-74/76 : profil, brouillon, récapitulatif sans écriture, confirmation, soumission, isolation',flush=True)
    e=call('POST',f'{A}/preinscriptions/{pid}/equivalences',a,{'diplomeSource':'Licence FICTIVE','etablissementSource':'Établissement de test','confirmed':True});eid=e['id'];ep=f'{A}/equivalences/{eid}'
    call('GET',ep,b,expected=(404,));call('POST',ep+'/analyse',a,{'programmeId':1},expected=(400,))
    upload(ep+'/evidence',a,b'invalid','bad.docx',expected=(400,))
    contents=docx();ev=upload(ep+'/evidence',a,contents);ev_id=ev['id'];assert 'Algorithmique' in (ev['extractedText'] or ''),ev
    d=call('GET',ep,a);assert d['suggestions'],d
    dl=ep+f'/evidence/{ev_id}/download'
    assert call('GET',dl,a,binary=True)==contents;assert call('GET',dl,staff,binary=True)==contents
    call('GET',dl,foreign,expected=(403,),binary=True);call('GET',dl,b,expected=(404,),binary=True)
    call('PATCH',ep+f'/evidence/{ev_id}',a,{'text':'Matière | Crédits | Heures | Contenu\nAlgorithmique | 5 | 30 | Graphes'})
    assert call('GET',ep,a)['evidence'][0]['extractionStatus']=='CORRIGE_CANDIDAT'
    print('OK SA-70 : DOCX, extraction, suggestions, correction et pièce privée',flush=True)
    options=call('GET',ep+'/programmes',a);target=next(p for p in options if p['_count']['programmeMatieres']>0);prid=target['id']
    official=call('GET',f'/programmes/{prid}/matieres'); assert official
    m=official[0]['matiere']; subject={'name':m['nom'],'description':'Contenu déclaré par le candidat fictif','skills':'Compétences fictives à vérifier','credits':m['credits'],'hours':m.get('heures')}
    call('PATCH',ep+'/subjects',a,{'subjects':[subject],'confirmed':False},expected=(400,))
    call('PATCH',ep+'/subjects',a,{'subjects':[subject],'confirmed':True})
    report=call('POST',ep+'/analyse',a,{'programmeId':prid});assert report['programme']['id']==prid and len(report['matches'])==len(official) and 0<=report['coverage']<=1,report
    assert call('GET',ep,a)['report']==report
    call('PATCH',ep+'/decision',foreign,{'statut':'ACCEPTEE','decision':'FICTIF','confirmed':True},expected=(403,))
    call('PATCH',ep+'/decision',a,{'statut':'ACCEPTEE','decision':'FICTIF','confirmed':True},expected=(403,))
    call('PATCH',ep+'/decision',staff,{'statut':'ACCEPTEE','decision':'Validation de recette uniquement - dossier fictif','confirmed':True})
    assert call('GET',ep,a)['statut']=='ACCEPTEE'
    assert counts()==before,'Les compteurs RAG ont changé (arrêter les imports parallèles et vérifier)'
    print('OK SA-71/72 : programme officiel ciblé, couverture indicative, rapport persistant, décision humaine, aucune indexation RAG',flush=True)
    # The new workflow must reject slots/reservation before a completed eligible test.
    when=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(days=60,seconds=secrets.randbelow(86400))).isoformat()
    slot=call('POST',A+'/slots',staff,{'dateHeure':when});sid=slot['id']
    call('GET',f'{A}/preinscriptions/{pid}/slots',a,expected=(400,))
    call('POST',f'{A}/preinscriptions/{pid}/reserve',a,{'slotId':sid,'confirmed':True},expected=(409,))
    call('POST',A+'/agent/preview',a,{'action':'reserve','preinscriptionId':pid,'slotId':sid},expected=(400,))
    proposal=call('POST',A+'/questions/propose',staff,{'formationId':fid,'confirmed':True})
    assert proposal['status']=='A_VALIDER_PAR_RESPONSABLE'
    assert call('POST',A+'/questions/propose',staff,{'formationId':fid,'confirmed':True})['created']==0
    created=[]; rid=None
    try:
        body={'formationId':fid,'prompt':f'[RECETTE {tag}] Quel mot-clé SQL lit des données ?', 'criteria':'SQL','difficulty':'FACILE','questionType':'UNIQUE','options':['SELECT','INSERT','DELETE','UPDATE'],'correctOptions':[0]}
        call('POST',A+'/questions',staff,{**body,'correctOptions':[0,1]},expected=(400,))
        q=call('POST',A+'/questions',staff,body);created.append(q['id']);assert not q['active']
        bank=call('GET',A+f'/questions?formationId={fid}',staff);refs={q['id']:q for q in bank if q['active']}
        assert len(refs)>=10 and any(q['questionType']=='MULTIPLE' for q in refs.values()),'Initialiser les banques QCM avant la recette'
        call('GET',A+f'/questions?formationId={fid}',a,expected=(403,));call('GET',A+f'/questions?formationId={fid}',foreign,expected=(403,))
        print('OK SA-78 : banque QCM et permissions',flush=True)
        def test_candidate(t,case,other_token,score):
            path=f'{A}/preinscriptions/{case}/interview';review=f'{A}/review/preinscriptions/{case}/interview'
            call('POST',path,other_token,{'confirmed':True},expected=(404,));call('POST',path,t,{'confirmed':False},expected=(400,))
            x=call('POST',path,t,{'confirmed':True});assert x['total']==10
            assert x==call('POST',path,t,{'confirmed':True})
            call('POST',path+'/answer',t,{'questionId':2147483647,'selectedOptions':[0]},expected=(409,))
            call('PATCH',review,staff,{'score':75,'confirmed':True},expected=(400,))
            n=0;total=x['total']
            while x['next']:
                q=x['next'];assert not any(k in q for k in ['reference','criteria','correctOptions']);assert len(q['options'])==4
                valid=refs[q['id']]['correctOptions'];wrong=next(i for i in range(4) if i not in valid)
                if n==0:call('POST',path+'/answer',t,{'questionId':q['id'],'selectedOptions':[4]},expected=(400,))
                answer=valid if score==100 else [wrong]
                x=call('POST',path+'/answer',t,{'questionId':q['id'],'selectedOptions':answer});n+=1
                assert x['answered']==n
            assert n==total
            x=call('GET',path,t);assert x['score']==score and json.loads(x['report'])['aExaminer']==0,x
            call('GET',review,foreign,expected=(403,));assert len(call('GET',review,staff)['progression'])==total
            body={'score':75,'commentaire':'Recette fictive','pointsForts':'Calcul','difficultes':'À approfondir','confirmed':True}
            call('PATCH',review,staff,body,expected=(409,))
            return x
        passed=test_candidate(a,pid,b,100); failed=test_candidate(b,other,a,0)
        assert passed['eligibility']=='ELIGIBLE' and failed['eligibility']=='NON_ELIGIBLE', (passed,failed)
        print('OK SA-79/80 : QCM, notation automatique, résultats et éligibilité',flush=True)
        call('GET',f'{A}/preinscriptions/{other}/slots',b,expected=(400,))
        call('POST',f'{A}/preinscriptions/{other}/reserve',b,{'slotId':sid,'confirmed':True},expected=(409,))
        assert any(x['id']==sid for x in call('GET',f'{A}/preinscriptions/{pid}/slots',a))
        # First hold rejected and released, second hold confirmed; no email before confirmation.
        rv=execute(a,prepare(a,'reserve',preinscriptionId=pid,slotId=sid)); rejected=rv['id']
        assert rv['statut']=='PLANIFIE' and rv['notificationStatus']=='NOT_QUEUED'
        assert call('GET',f'{A}/rendez-vous/{rejected}/notification',a)['status']=='NOT_QUEUED'
        call('PATCH',f'{A}/review/rendez-vous/{rejected}/reject',foreign,{'confirmed':True},expected=(403,))
        call('PATCH',f'{A}/review/rendez-vous/{rejected}/reject',staff,{'confirmed':True})
        assert any(x['id']==sid for x in call('GET',f'{A}/preinscriptions/{pid}/slots',a))
        rv=execute(a,prepare(a,'reserve',preinscriptionId=pid,slotId=sid));rid=rv['id']
        assert rv['statut']=='PLANIFIE' and rv['notificationStatus']=='NOT_QUEUED'
        assert sql(f"SELECT count(*) FROM admission_emails WHERE \"eventKey\" LIKE 'appointment:{rid}:%'")== '0'
        call('PATCH',f'{A}/review/rendez-vous/{rid}/confirm',foreign,{'confirmed':True},expected=(403,))
        call('PATCH',f'{A}/review/rendez-vous/{rid}/confirm',staff,{'confirmed':False},expected=(400,))
        rv=call('PATCH',f'{A}/review/rendez-vous/{rid}/confirm',staff,{'confirmed':True});assert rv['statut']=='CONFIRME' and rv['notificationStatus']=='QUEUED'
        call('PATCH',f'{A}/review/rendez-vous/{rid}/confirm',staff,{'confirmed':True},expected=(409,))
        assert sql(f"SELECT count(*) FROM admission_emails WHERE \"eventKey\" LIKE 'appointment:{rid}:%'")== '2'
        call('GET',f'{A}/rendez-vous/{rid}/notification',b,expected=(404,))
        call('PATCH',f'{A}/slots/{sid}/close',staff,{'confirmed':True},expected=(409,))
        print('OK SA-75/76 : refus, libération, confirmation humaine, deux emails seulement après confirmation',flush=True)
        if smtp:
            for _ in range(30):
                if sql(f"SELECT count(*) FROM admission_emails WHERE \"eventKey\" LIKE 'appointment:{rid}:%' AND status='SENT'")=='2':break
                time.sleep(2)
            else:raise AssertionError('Deux messages non acceptés par Mailpit ; vérifier les logs SMTP')
            print('OK SMTP : deux messages acceptés par Mailpit (ouvrir http://127.0.0.1:8025)',flush=True)
        else:
            assert call('GET',f'{A}/rendez-vous/{rid}/notification',a)['status']=='PENDING'
            print('OK outbox : PENDING. Transport SMTP non testé (désactivé).',flush=True)
    finally:
        for qid in created:
            try:call('PATCH',A+f'/questions/{qid}',staff,{'active':False,'confirmed':True})
            except Exception as ex:print('Question de recette à désactiver manuellement :',qid,str(ex),flush=True)
        if rid is not None:
            # Prevent sending fictitious test notifications later via a real SMTP server.
            sql(f"UPDATE admission_emails SET status='FAILED', \"lastError\"='RECETTE_FICTIVE' WHERE \"eventKey\" LIKE 'appointment:{rid}:%' AND status IN ('PENDING','RETRY')")
    print('RECETTE MARIEM : OK (scénarios exécutés). Dossiers fictifs conservés, question de recette inactive.',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--run',action='store_true');args=p.parse_args()
    if not args.run: p.print_help();raise SystemExit('Utiliser --run uniquement sur l’environnement local de test.')
    run()
