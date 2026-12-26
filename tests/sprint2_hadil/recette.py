#!/usr/bin/env python3
"""Local team demo recipe. Creates ONLY two test conversations, no admissions writes.
Optional --with-rag sends one real documentary request (may be slow on CPU).
"""
import argparse
import json
import re
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE = 'http://127.0.0.1:3000/api'

def call(method, path, *, data=None, token=None, visitor=None, expected=(200, 201)):
    headers = {'Accept':'application/json'}
    if token: headers['Authorization'] = 'Bearer ' + token
    if visitor: headers['x-visitor-token'] = visitor
    payload = None
    if data is not None:
        headers['Content-Type'] = 'application/json'
        payload = json.dumps(data, ensure_ascii=False).encode()
    try:
        with urlopen(Request(BASE+path, data=payload, headers=headers, method=method), timeout=360) as r:
            code, raw = r.status, r.read()
    except HTTPError as e:
        code, raw = e.code, e.read()
    if code not in expected:
        raise AssertionError(f'{method} {path}: HTTP {code}, attendu {expected}: {raw[:500]!r}')
    return json.loads(raw) if raw else None

def login(email,password):
    return call('POST','/auth/login',data={'email':email,'password':password})['access_token']

def check_response(out, *expected, forbidden=(), model='smartcampus-router'):
    response=out['assistantMessage']['contenu']
    assert out['model']==model, f'Mauvais routage : {out["model"]}, {response[:300]}'
    for item in expected:
        assert re.search(item,response,re.I), f'Manque {item}: {response[:700]}'
    for item in forbidden:
        assert not re.search(item,response,re.I), f'Inattendu {item}: {response[:700]}'
    return response

def run(with_rag):
    admin=login('admin@smartcampus.tn','admin123456789@')
    candidate=login('test@gmail.com','test2026a')
    staff=login('responsable.nau.iit@gmail.com','Demo@2026!')
    call('GET','/agent/tools',expected=(401,))
    call('GET','/agent/tools',token=candidate,expected=(403,))
    a=call('GET','/agent/tools',token=admin)
    b=call('GET','/agent/tools',token=staff)
    assert a==b, 'Configuration différente selon le rôle'
    assert set(a['tools'])=={'rag','catalogue','orientation','preinscription','reservation','equivalence','interview'}, a
    assert set(a['sources'])=={'documents','catalogue'},a
    print('OK : SA-67, configuration commune et rôles autorisés')
    call('POST','/agent/orientation',data={'diplome':12},expected=(400,))
    call('POST','/agent/orientation',data={'diplome':'Bac','userId':1},expected=(400,))
    assert call('POST','/agent/orientation',data={'diplome':'Bac'})['status']=='clarification'
    profiles=[
        ({'diplome':'Baccalauréat informatique','niveau':'Bac','domaine':'Informatique','objectifs':'Devenir ingénieur en IA'}, {'Licence','Cycle préparatoire','Architecture'}),
        ({'diplome':'Licence en informatique','niveau':'Bac+3','domaine':'Intelligence artificielle','objectifs':'Poursuivre un cycle ingénieur en informatique'}, {'Ingénieur'}),
    ]
    for profile,levels in profiles:
        r=call('POST','/agent/orientation',data=profile)
        assert r['status']=='shortlist' and 1<=len(r['recommendations'])<=3,r
        assert all(f['niveau'] in levels for f in r['recommendations']),r
        if profile['niveau']=='Bac+3': assert r['recommendations'][0]['formation']=='Génie Informatique',r
        print('OK : SA-66, orientation',profile['niveau'])
    # Only test records in chat tables. No profile changes, drafts or reservations.
    vt=call('POST','/visitor/session')['visitorToken']
    vid=call('POST','/visitor/conversations',visitor=vt)['id']
    print('Conversation de test visiteur :',vid)
    def v(msg):return call('POST',f'/visitor/conversations/{vid}/messages',visitor=vt,data={'contenu':msg})
    for msg,expected in [
        ('Je souhaite une orientation universitaire.',r'diplôme actuel'),
        ('Baccalauréat informatique',r'niveau d’études'),
        ('Bac',r'domaine'),
        ('Informatique',r'objectif professionnel'),
        ('Devenir ingénieur en intelligence artificielle',r'Licence en Big Data'),
    ]: check_response(v(msg),expected)
    print('OK : SA-62/66, orientation visiteur sur 5 échanges')
    check_response(v('Quelles sont les formations disponibles à l’ISB ?'),r'18 formation',forbidden=[r'Génie Informatique — IIT'])
    check_response(v('Quels sont les frais de scolarité en première année de Business Administration à l’ISB pour 2026-2027 ?'),r'10712',r'devise à confirmer',forbidden=[r'11248',r'11809'])
    check_response(v('Et en deuxième année ?'),r'11248',forbidden=[r'10712'])
    check_response(v('Combien d’années dure la formation Architecture à l’ISA ?'),r'6 ans')
    check_response(v('Quelles sont les modalités de paiement à l’ISB ?'),r'800',r'10 tranches mensuelles',r'4 échéances de 25 %')
    first=check_response(v('Quelles sont les matières de première année Architecture ISA ?'),r'Source : catalogue PostgreSQL')
    assert len([line for line in first.splitlines() if line.startswith('- ')])==15,first[:800]
    out=v('Quelles sont les matières de sixième année Architecture ISA ?');assert out['status']=='insufficient_evidence',out
    check_response(v('Tarif Business Administration ISB année 1 2028-2029 ?'),r'aucun tarif publié',forbidden=[r'10712'])
    check_response(v('Bonjour, comment peux-tu m’aider ?'),r'SmartCampus AI',r'orientation personnalisée')
    print('OK : SA-65, catalogue PostgreSQL réel, années, paiements, données manquantes')
    for action in ['préinscription','équivalence','entretien','rendez-vous']:
        check_response(v('Je souhaite faire une '+action),r'Connectez-vous')
    # Independent visitor session cannot read the test conversation.
    other=call('POST','/visitor/session')['visitorToken']
    call('GET',f'/visitor/conversations/{vid}',visitor=other,expected=(404,))
    print('OK : SA-63, visiteurs et isolation des conversations')
    before=call('GET','/admissions/preinscriptions',token=candidate)
    cid=call('POST','/conversations',token=candidate)['id']
    print('Conversation de test candidat :',cid)
    def c(msg):return call('POST',f'/conversations/{cid}/messages',token=candidate,data={'contenu':msg})
    check_response(c('Combien d’années dure la formation Architecture à l’ISA ?'),r'6 ans')
    check_response(c('Je veux faire une préinscription.'),r'Mes démarches',r'Aucun changement')
    check_response(c('Je confirme'),r'aucune écriture')
    call('POST','/admissions/agent/preview',data={'action':'draft'},expected=(401,))
    call('POST','/admissions/agent/preview',token=admin,data={'action':'draft'},expected=(403,))
    call('POST','/admissions/agent/preview',token=staff,data={'action':'draft'},expected=(403,))
    call('POST','/admissions/agent/preview',token=candidate,data={'action':'deleteAll'},expected=(400,))
    call('POST','/admissions/agent/confirm',token=candidate,data={'confirmed':False},expected=(400,))
    call('POST','/admissions/agent/confirm',token=candidate,data={'confirmed':True,'confirmationToken':'invalide.invalide'},expected=(403,))
    assert before==call('GET','/admissions/preinscriptions',token=candidate),'Les dossiers ont changé pendant la recette'
    print('OK : SA-63, refus des outils/actions invalides et absence de modification métier')
    if with_rag:
        out=v('Selon les documents officiels, est-ce que l’IIT propose le Génie Informatique ?')
        assert out['model']!='smartcampus-router',out
        assert out['status'] in ('answered','insufficient_evidence'),out
        print('OK : SA-62, appel documentaire réel, modèle',out['model'],'statut',out['status'])
        print('Extrait :',out['assistantMessage']['contenu'][:250])
    else: print('RAG réel non exécuté (option --with-rag).')
    print('RECETTE HADIL : OK (scénarios exécutés)')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--with-rag',action='store_true')
    run(p.parse_args().with_rag)
