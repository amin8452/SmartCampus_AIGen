#!/usr/bin/env python3
"""Local SmartCampus demo only. Creates one synthetic temporary document; always tries to remove it.
Creates visitor sessions/conversations. No seed, no reset, no direct database writes, no SMTP.
Run only on the disposable/local smartcampus-team stack with --run. Browser UI is tested separately.
"""
import argparse
import importlib.util
import json
import re
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

docs = load('doc_recipe', ROOT/'sprint2_omar'/'recette.py')
chat_api = load('chat_recipe', ROOT/'sprint2_hadil'/'recette.py')

def ask(question, visitor=None, conversation=None):
    if visitor is None:
        visitor=chat_api.call('POST','/visitor/session')['visitorToken']
        conversation=chat_api.call('POST','/visitor/conversations',visitor=visitor)['id']
    response=chat_api.call('POST',f'/visitor/conversations/{conversation}/messages',visitor=visitor,data={'contenu':question})
    msg=response['assistantMessage']; text=msg['contenu']; sources=msg.get('sources') or []
    print(f'[{response["status"]}] {question}\n{text[:350]}',flush=True)
    return response['status'],text,sources,visitor,conversation

def verify_source(out, id, version):
    assert out[0]=='answered',out[:2]
    assert any(s['document_id']==id and s['document_version']==version for s in out[2]),out[:3]

def counts(id):
    raw=docs.sql(f'''SELECT COALESCE(json_agg(row_to_json(t) ORDER BY t.version),'[]'::json) FROM (
      SELECT v.version, count(c.id) AS fragments, count(c.embedding) AS embeddings
      FROM document_versions v LEFT JOIN document_chunks c ON c."documentVersionId"=v.id
      WHERE v."documentId"={int(id)} GROUP BY v.id ORDER BY v.version) t;''')
    return json.loads(raw)

def published(id, version):
    rows=counts(id);assert rows[-1]['version']==version,rows
    assert rows[-1]['fragments']>0 and rows[-1]['fragments']==rows[-1]['embeddings'],rows
    assert all(r['fragments']==r['embeddings']==0 for r in rows[:-1]),rows
    return rows

def run():
    # Do not run on production. Technical reference markers are generated in memory.
    staff=docs.login('responsable.nau.iit@gmail.com','Demo@2026!')
    other=docs.login('responsable.nau.isa@gmail.com','Demo@2026!')
    forms=docs.call('GET','/formations?limit=100')['data']
    formation=next(f for f in forms if f['nom']=='Génie Civil')
    tag='SCRECETTE'+uuid.uuid4().hex[:10].upper(); title=f'Fiche de recette {tag}'
    ref1=tag+'-V1'; ref2=tag+'-V2'; id=None
    def query(t):return f'Quelle est la référence documentaire du document «{t}» du Génie Civil à IIT ?'
    def content(ref):return (f'# Recette technique {tag}\n\nREFERENCE_DOCUMENTAIRE : {ref}.\n\nDocument FICTIF de validation technique, non institutionnel.\n').encode()
    def file(ref):return ('file',f'{tag}-{ref[-2:]}.md',content(ref),'text/markdown')
    def absent(q):
        r=ask(q);assert ref1 not in r[1] and ref2 not in r[1],r[:2]
        if id is not None:assert not any(s['document_id']==id for s in r[2]),r[:3]
        assert r[0]=='insufficient_evidence',r[:2]
    # Baseline catalogue and memory, using actual published data.
    a=ask('Quelles sont les matières de première année du Génie Civil à l’IIT ?')
    assert a[0]=='answered' and 'catalogue PostgreSQL' in a[1] and 'Béton' in a[1],a[:2]
    b=ask('Et quelles sont les matières de deuxième année ?',a[3],a[4]);assert b[0]=='answered' and ('2ème année' in b[1] or 'année 2' in b[1]),b[:2]
    # The old bug must never list an entire curriculum for a language claim.
    x=ask('Est-ce que les cours de génie civil à l’IIT sont entièrement dispensés en allemand ?')
    assert 'Cursus Génie civil' not in x[1] and 'Béton armé I (S2)' not in x[1],x[:2]
    print('OK : catalogue, mémoire, routage question attributaire',flush=True)
    try:
        absent(query(title))
        d=docs.call('POST','/documents',staff,{'nom':title,'type':'TEST TECHNIQUE','formationId':formation['id']},file(ref1));id=d['id']
        d,_=docs.wait_job(id,staff);assert d['statutPublication']=='BROUILLON';published(id,1)
        docs.call('PATCH',f'/documents/{id}',other,{'nom':'INTERDIT'},expected=(403,404))
        docs.call('DELETE',f'/documents/{id}',other,expected=(403,404))
        absent(query(title))
        docs.call('PATCH',f'/documents/{id}',staff,{'statutPublication':'PUBLIE'})
        r=ask(query(title));verify_source(r,id,1);assert ref1 in r[1],r[:2]
        print('OK : import, embeddings, brouillon exclu, publication et isolation',flush=True)
        title += ' modifiée'
        docs.call('PATCH',f'/documents/{id}',staff,{'nom':title,'description':'Métadonnées de recette modifiées.'})
        d,_=docs.wait_job(id,staff);assert d['nom']==title and d['statutPublication']=='BROUILLON';published(id,1)
        docs.call('POST',f'/documents/{id}/versions',staff,file=file(ref2));d,_=docs.wait_job(id,staff)
        print('Vecteurs par version :',published(id,2),flush=True);absent(query(title))
        docs.call('PATCH',f'/documents/{id}',staff,{'statutPublication':'PUBLIE'})
        r=ask(query(title));verify_source(r,id,2);assert ref2 in r[1] and ref1 not in r[1],r[:2]
        print('OK : modification, réindexation, republication, seule V2 utilisée',flush=True)
        docs.call('DELETE',f'/documents/{id}',staff);assert all(r['fragments']==r['embeddings']==0 for r in counts(id));docs.wait_deleted(id)
        absent(query(title));a=ask('Quelles sont les matières de première année du Génie Civil à l’IIT ?');assert a[0]=='answered' and 'catalogue PostgreSQL' in a[1],a[:2]
        print('OK : retrait, zéro vecteur, exclusion RAG et catalogue intact',flush=True)
    finally:
        if id is not None:
            # Cleanup only our own ID, even after assertion failures.
            status=docs.sql(f'SELECT statut FROM documents WHERE id={int(id)};')
            if status!='SUPPRIME':docs.call('DELETE',f'/documents/{id}',staff)
            assert all(r['fragments']==r['embeddings']==0 for r in counts(id)),f'Nettoyage à vérifier pour {id}'
            print('Document technique retiré :',id,flush=True)
    print('RECETTE FINALE IA + DOCUMENTS : OK',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--run',action='store_true');a=p.parse_args()
    if not a.run:p.print_help();raise SystemExit('Ajouter --run uniquement sur le stack local de recette.')
    run()
