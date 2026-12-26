#!/usr/bin/env python3
"""Initialisation des QCM du catalogue local. Aperçu par défaut; --apply remplace les banques publiées.
Les snapshots d'entretiens, dossiers, documents, vecteurs et notifications ne sont pas modifiés.
"""
import argparse, json, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def load():
    s=(ROOT/'backend/src/admissions/qcm-bank.ts').read_text(encoding='utf-8')
    banks,_=json.JSONDecoder().raw_decode(s.split('export const BANKS = ',1)[1])
    rows=[]
    for key,qs in banks.items():
        school,formation=key.split('|',1)
        assert len(qs)==10 and len({q['prompt'] for q in qs})==10,key
        assert [sum(q['difficulty']==d for q in qs) for d in ('FACILE','MOYEN','DIFFICILE')]==[4,3,3],key
        for q in qs:
            opts=q['options'];good=q['correctOptions'];typ=q['questionType']
            assert len(opts)==4 and len(set(x.strip().casefold() for x in opts))==4 and all(x.strip() for x in opts),key
            assert len(good)==len(set(good)) and all(type(i)==int and 0<=i<4 for i in good),key
            assert (typ=='UNIQUE' and len(good)==1) or (typ=='MULTIPLE' and 2<=len(good)<=3),key
            assert q['reference']==' ; '.join(opts[i] for i in good),key
            rows.append(dict(school=school,formation=formation,**q))
    return rows

def sql_for(rows,apply):
    # Escape single quotes; standard_conforming_strings forced on. No credentials in SQL.
    payload=json.dumps(rows,ensure_ascii=False).replace("'","''")
    return f'''BEGIN;
SET LOCAL standard_conforming_strings = on;
SET LOCAL lock_timeout = '10s';
{'LOCK TABLE interview_questions IN ACCESS EXCLUSIVE MODE; LOCK TABLE formations, etablissements IN SHARE MODE;' if apply else ''}
CREATE TEMP TABLE qcm_input ON COMMIT DROP AS SELECT * FROM jsonb_to_recordset('{payload}'::jsonb) AS t(school text,formation text,prompt text,reference text,criteria text,difficulty text,"questionType" text,options jsonb,"correctOptions" jsonb);
CREATE TEMP TABLE qcm_live ON COMMIT DROP AS SELECT f.id,e.code AS school,f.nom AS formation FROM formations f JOIN etablissements e ON e.id=f."etablissementId" WHERE f.statut='PUBLIE';
DO $$ BEGIN
  IF EXISTS (SELECT school,formation FROM qcm_live EXCEPT SELECT school,formation FROM qcm_input) OR EXISTS (SELECT school,formation FROM qcm_input EXCEPT SELECT school,formation FROM qcm_live) OR EXISTS (SELECT 1 FROM qcm_live GROUP BY school,formation HAVING count(*)<>1) THEN
    RAISE EXCEPTION 'Catalogue différent : noms/établissements publiés non concordants. Aucun remplacement effectué.';
  END IF;
END $$;
SELECT l.school,l.formation, count(q.id) AS anciennes_questions, 10 AS nouveaux_qcm FROM qcm_live l LEFT JOIN interview_questions q ON q."formationId"=l.id GROUP BY l.school,l.formation ORDER BY l.school,l.formation;
SELECT count(*) AS anciens_entretiens_conserves FROM entretiens;
''' + ('''DELETE FROM interview_questions WHERE "formationId" IN (SELECT id FROM qcm_live);
INSERT INTO interview_questions ("formationId",prompt,reference,criteria,difficulty,"questionType",options,"correctOptions",active)
SELECT l.id,q.prompt,q.reference,q.criteria,q.difficulty,q."questionType",q.options,q."correctOptions",true FROM qcm_input q JOIN qcm_live l USING(school,formation) ORDER BY l.id, CASE q.difficulty WHEN 'FACILE' THEN 0 WHEN 'MOYEN' THEN 1 ELSE 2 END,q.prompt;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM qcm_live l LEFT JOIN interview_questions q ON q."formationId"=l.id GROUP BY l.id HAVING count(q.id)<>10 OR count(*) FILTER(WHERE q.active AND q."questionType" IN ('UNIQUE','MULTIPLE'))<>10) THEN RAISE EXCEPTION 'Banque incomplète'; END IF;
END $$;
SELECT count(*) AS qcm_actifs, count(DISTINCT "formationId") AS formations FROM interview_questions WHERE active AND "formationId" IN (SELECT id FROM qcm_live);
COMMIT;
''' if apply else 'ROLLBACK;\n')

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--apply',action='store_true');p.add_argument('--activate',action='store_true',help='Accepte activation des banques pédagogiques initiales non officielles');args=p.parse_args()
    if args.apply!=args.activate:p.error('Pour remplacer et activer : --apply --activate ; sans option : aperçu')
    rows=load();print(f'{len(rows)} QCM préparés pour {len({(q["school"],q["formation"]) for q in rows})} formations.',flush=True)
    if args.apply:print('Remplacement des anciennes questions des formations publiées ; résultats historiques conservés.',flush=True)
    subprocess.run(['docker','exec','-i','smartcampus-team-postgres','psql','-X','-v','ON_ERROR_STOP=1','-U','smartcampus','-d','smartcampus'],input=sql_for(rows,args.apply),text=True,check=True)
    print('INITIALISATION QCM : OK' if args.apply else 'APERÇU : aucune modification',flush=True)
if __name__=='__main__':main()
