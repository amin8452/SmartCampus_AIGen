import unittest
from unittest.mock import AsyncMock
from app.schemas.chat import ChatRequest, ChatResponse, Source
from app.services.rag_service import answer_from_passages, rank_passages, named_passages
from app.services.answer_generation import compose_answer
from app.services.relevance import teaching_language_question, subject_detail_question
from app.services.catalogue_rag import hints, select as select_catalogue, answer as catalogue_answer

def req(q):return ChatRequest(conversation_id=1,message=q)
def passage(content,**kw):return dict(dict(chunk_id=1,document_id=1,version_id=1,document_version=1,chunk_index=0,document_name='Génie Civil',formation_id=3,formation_name='Génie Civil',establishment='IIT',content=content,similarity=.95,metadata={}),**kw)
def result(text):return ChatResponse(response=f'« {text} » [1]',status='answered',model='fake',sources=[Source(document_id=1,version_id=1,document_version=1,chunk_index=0,title='Génie Civil',excerpt=text,score=.95)])
class FinalTests(unittest.IsolatedAsyncioTestCase):
    async def test_wrong_premise_and_multilingual(self):
        for q,expected in [('Est-ce que les cours de génie civil à l’IIT sont entièrement dispensés en allemand ?', 'le français'), ('What is the language of instruction for Civil Engineering at IIT?', 'French'), ('ما هي لغة التدريس في اختصاص الهندسة المدنية في IIT؟','الفرنسية'),('هل تدرس الهندسة المدنية بالألمانية في IIT؟','الفرنسية')]:
            self.assertTrue(teaching_language_question(q),q);self.assertIsNone(hints(req(q)))
            g=AsyncMock(return_value='{"evidence_ids":[1]}')
            r=await answer_from_passages(req(q),[passage('LANGUE_ENSEIGNEMENT : Français.')],g,'fake')
            self.assertEqual(r.status,'answered',q)
            out=await compose_answer(req(q),r,g);self.assertIn(expected,out.response);self.assertEqual(out.sources,r.sources);self.assertTrue(out.response.endswith('[1]'))
    async def test_no_curriculum_for_nonlist(self):
        q=req('Quels sont les horaires des cours de Génie Civil à IIT ?')
        p=passage('MATIERES PRINCIPALES :\n- Béton armé',metadata={'catalogue_kind':'subject_list'})
        self.assertIsNone(hints(q));self.assertEqual(rank_passages(q,[p],5,.8),[])
        g=AsyncMock();r=await answer_from_passages(q,[p],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_specific_subject_detail_uses_curriculum_evidence(self):
        q=req('Dans quel semestre et quelle année le module MLOps est-il indiqué dans le parcours SDIA du Génie Informatique à l’IIT ?')
        p=passage('Matière : MLOps\nAnnée : 3\nSemestre : 5\nCrédits : 3.0',document_name='IIT — Génie Informatique — Catalogue PostgreSQL',formation_name='Génie Informatique',metadata={'catalogue_kind':'subjects'})
        self.assertTrue(subject_detail_question(q.message))
        self.assertEqual(rank_passages(q,[p],5,.875),[p])
        g=AsyncMock(return_value='{"evidence_ids":[1]}')
        r=await answer_from_passages(q,[p],g,'fake')
        self.assertEqual(r.status,'answered')
        self.assertEqual(r.sources[0].title,'IIT — Génie Informatique — Catalogue PostgreSQL')
        g.assert_awaited_once()
    async def test_licence_progression_lists_engineering_cycles_and_mastere(self):
        q=req('J ai une licence en genie logiciel et je veux poursuivre mes etudes a IIT. Quelles formations puis-je envisager apres ma licence ?')
        plan=hints(q)
        self.assertEqual(plan['kind'],'pathways')
        self.assertEqual(hints(req('Quelles licences propose IIT ?'))['kind'],'formations')
        contextual=ChatRequest(conversation_id=1,message='J ai une licence en genie logiciel et je veux poursuivre mes etudes. Quelles formations puis-je envisager ?',history=[{'role':'user','content':'Je veux parler des etudes a IIT.'}])
        self.assertEqual(hints(contextual)['kind'],'pathways')
        names=['Génie Informatique','Génie Civil','Génie Industriel','Génie Mécanique','Génie des Procédés','Mastère Industrie V4.0']
        passages=[]
        requirements=[
            'Diplôme de préparatoire ou licence dans une spécialité informatique/technologique admissible.',
            'Diplôme de préparatoire MP/PC/PT ou licence admissible.',
            'Prépa, licence ou mastère selon les conditions publiées.',
            'Prépa, licence ou diplôme admissible selon les conditions de l’IIT.',
            'Prépa, licence ou diplôme admissible selon les conditions de l’IIT.',
            'Licence.',
        ]
        for i,(name,requirement) in enumerate(zip(names,requirements),start=1):
            p=passage(f'Prérequis : {requirement}\nNiveau : {"Mastère" if name.startswith("Mastère") else "Ingénieur"}',chunk_id=i,document_id=i,version_id=i,document_name=f'IIT — {name} — Catalogue PostgreSQL',formation_id=i,formation_name=name,metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'admission','formation':name,'section_parts':1,'section_index':1,'catalogue_refs':{'formations':[i]}})
            passages.append(p)
        passages.append(passage('Prérequis : Baccalauréat scientifique.\nNiveau : Licence',chunk_id=7,document_id=7,version_id=7,document_name='IIT — Licence GLSI — Catalogue PostgreSQL',formation_id=7,formation_name='Licence en Génie Logiciel et Système d’Information',metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'admission','formation':'Licence en Génie Logiciel et Système d’Information','section_parts':1,'section_index':1,'catalogue_refs':{'formations':[7]}}))
        result=catalogue_answer(q,passages,'fake')
        self.assertEqual(result.status,'answered')
        self.assertEqual(len(result.sources),6)
        for name in names:self.assertIn(name,result.response)
        self.assertNotIn('Licences publiées',result.response)
        self.assertNotIn('Licence GLSI',result.response)
    async def test_named_formation_can_include_matching_published_dossier(self):
        q=req('Quels frais sont indiqués pour le Mastère Industrie V4.0 à l’IIT ?')
        catalogue=passage('Tarif indicatif : 556 TND/mois.',document_name='Catalogue IIT',formation_name='Mastère Industrie V4.0',metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'tariff','formation':'Mastère Industrie V4.0'})
        dossier=passage('Formation mentionnée : Mastère Industrie V4.0 — IIT. Les frais publiés ne précisent pas l’année universitaire de validité.',chunk_id=2,document_id=2,version_id=2,document_name='IIT — Dossier technique compilé',formation_id=None,formation_name=None,metadata={'source_kind':'manual_document'})
        self.assertEqual([p['chunk_id'] for p in named_passages(q,[catalogue,dossier],False)],[1,2])
        other_school=dict(dossier,chunk_id=3,document_id=3,establishment='ISB')
        self.assertNotIn(other_school,named_passages(q,[catalogue,other_school],False))
    async def test_matching_dossier_passage_is_not_cut_off_by_top_k(self):
        q=req('Quel est le tarif du Mastere Industrie V4.0 a IIT pour 2026-2027 ?')
        catalogue=[passage('Tarif catalogue.',chunk_id=i,document_id=1,formation_name='Mastère Industrie V4.0',metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'tariff','formation':'Mastère Industrie V4.0'},rrf_score=.01,similarity=.9) for i in range(1,7)]
        dossier=passage('Mastère Industrie V4.0. Ne pas associer le tarif à 2026-2027.',chunk_id=20,document_id=2,version_id=2,document_name='IIT — Dossier technique compilé',formation_id=None,formation_name=None,metadata={'source_kind':'manual_document'},rrf_score=.03,similarity=.88)
        ranked=rank_passages(q,[*catalogue,dossier],5,.875)
        self.assertIn(20,[p['chunk_id'] for p in ranked])
    async def test_exact_period_evidence_is_kept_ahead_of_generic_matches(self):
        q=req('Quel est le tarif du Mastere Industrie V4.0 a IIT pour 2026-2027 ?')
        generic=[passage('Tarif indicatif de la formation.',chunk_id=i,document_id=1,formation_name='Mastère Industrie V4.0',metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'tariff','formation':'Mastère Industrie V4.0'},rrf_score=.03-i*.001,similarity=.9) for i in range(1,7)]
        date_note=passage('Mastère Industrie V4.0. Montant affiché : 556 TND/mois. Ne pas associer ce montant à 2026-2027 sans preuve supplémentaire.',chunk_id=20,document_id=2,version_id=2,document_name='IIT — Dossier technique compilé',formation_id=None,formation_name=None,metadata={'source_kind':'manual_document'},rrf_score=.005,similarity=.82)
        ranked=rank_passages(q,[*generic,date_note],5,.875)
        self.assertIn(20,[p['chunk_id'] for p in ranked])
    async def test_specific_tariff_period_uses_published_dossier_caveat(self):
        q=req('Quel est le tarif du Mastère Industrie V4.0 à l’IIT pour 2026-2027 ?')
        catalogue=passage('Tarif indicatif année 1 : 556 TND/mois.',document_name='Catalogue IIT',formation_name='Mastère Industrie V4.0',metadata={'source_kind':'catalogue_postgresql','catalogue_kind':'tariff','formation':'Mastère Industrie V4.0','year':1,'tariff_label':'TND/mois'})
        dossier=passage('Formation mentionnée : Mastère Industrie V4.0 — IIT. Montant affiché : 556 TND/mois. L’année universitaire de validité de ce montant n’est pas explicitement identifiée. Ne pas associer ce montant à 2026-2027 sans preuve supplémentaire.',chunk_id=2,document_id=2,version_id=2,document_name='IIT — Dossier technique compilé',formation_id=None,formation_name=None,metadata={'source_kind':'manual_document'})
        self.assertIsNone(catalogue_answer(q,[catalogue,dossier],'fake'))
        generate=AsyncMock(return_value='{"evidence_ids":[1]}')
        r=await answer_from_passages(q,[catalogue,dossier],generate,'fake')
        self.assertEqual(r.status,'answered')
        self.assertEqual(r.sources[0].title,'IIT — Dossier technique compilé')
        self.assertIn('Ne pas associer',r.response)
    async def test_empty_model_evidence_selection_uses_one_direct_source(self):
        q=req('Quel est le tarif du Mastere Industrie V4.0 a IIT pour annee universitaire 2026-2027 ?')
        dossier=passage('Mastère Industrie V4.0 — IIT. Montant affiché : 556 TND/mois. Ne pas associer ce montant à 2026-2027 sans preuve supplémentaire.',document_id=2,version_id=2,document_name='IIT — Dossier technique compilé',formation_id=None,formation_name=None,metadata={'source_kind':'manual_document'},similarity=.9,rrf_score=.03)
        generate=AsyncMock(return_value='{"evidence_ids":[]}')
        r=await answer_from_passages(q,[dossier],generate,'fake')
        self.assertEqual(r.status,'answered')
        self.assertEqual(r.sources[0].title,'IIT — Dossier technique compilé')
        self.assertIn('Ne pas associer',r.response)
    async def test_bulleted_source_can_be_naturalized_for_single_fact_question(self):
        q=req('Quel est le tarif du Mastere Industrie V4.0 a IIT pour 2026-2027 ?')
        r=result('Mastère Industrie V4.0 — IIT.\n- Montant indicatif : 556 TND/mois.\n- Ne pas associer ce montant à 2026-2027 sans preuve supplémentaire.')
        generated='{"answer":"Le tarif du Mastère Industrie V4.0 n’est pas confirmé pour 2026-2027. Le montant indicatif de 556 TND/mois ne peut pas être rattaché à cette année sans preuve supplémentaire. [1]"}'
        g=AsyncMock(return_value=generated)
        out=await compose_answer(q,r,g)
        self.assertIn('n’est pas confirmé pour 2026-2027',out.response)
        self.assertEqual(out.sources,r.sources)
        g.assert_awaited_once()
    async def test_no_evidence_for_wrong_premise(self):
        q=req('Les cours du Génie Civil sont-ils en allemand ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('MATIERES PRINCIPALES : DELF')],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_qualifiers_preserved_and_invalid_model_output(self):
        r=result('Langue enseignement : Français. Sauf pour certains modules.')
        out=await compose_answer(req('Quelle est la langue de formation ?'),r,AsyncMock(return_value='{"variant":"invented","response":"Allemand"}'))
        self.assertIn('Sauf',out.response);self.assertNotIn('Allemand',out.response);self.assertEqual(out.sources,r.sources)
    async def test_reference_general_and_no_llm_extra(self):
        g=AsyncMock();r=result('REFERENCE_DOCUMENTAIRE : SC-GC-TEST-V2.')
        out=await compose_answer(req('Quelle est la référence documentaire ?'),r,g);self.assertEqual(out.response,'La référence documentaire est : SC-GC-TEST-V2. [1]');g.assert_not_awaited()
    async def test_generic_localized_quote(self):
        r=result('Le dossier doit être signé par le responsable.');out=await compose_answer(req('What is the admission requirement?'),r,AsyncMock());self.assertIn('According to',out.response);self.assertIn(r.response,out.response)
    async def test_conflicting_other_language(self):
        q=req('Quelle est la langue d’enseignement du Génie Civil à IIT ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('Langue de formation : Français.'),passage('Langue de formation : Allemand.',chunk_id=2,document_id=2)],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_explicit_document_title_does_not_substitute(self):
        q=req('Quelle est la référence documentaire du document «Fiche introuvable» du Génie Civil à IIT ?')
        p=passage('REFERENCE_DOCUMENTAIRE : AUTRE.',document_name='Autre fiche')
        self.assertEqual(rank_passages(q,[p],5,.8),[])
        g=AsyncMock();r=await answer_from_passages(q,[p],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_reference_keeps_remaining_sentence(self):
        r=result('REFERENCE_DOCUMENTAIRE : SC-GC-TEST-V2. Cette référence est exclusivement destinée à la validation technique.')
        out=await compose_answer(req('Quelle est la référence documentaire ?'),r,AsyncMock(return_value='{"variant":"source"}'))
        self.assertIn('SC-GC-TEST-V2',out.response);self.assertIn('exclusivement',out.response)
    async def test_named_lexical_reference_below_dense_threshold(self):
        q=req('Quelle est la référence documentaire du document «Fiche de recette» du Génie Civil à IIT ?')
        p=passage('REFERENCE_DOCUMENTAIRE : SC-TEST-V2.',document_name='Fiche de recette',similarity=.65)
        self.assertEqual(rank_passages(q,[p],5,.875),[p])
        r=await answer_from_passages(q,[p],AsyncMock(return_value='{"evidence_ids":[1]}'),'fake')
        self.assertEqual(r.status,'answered')
    async def test_negative_delivery_is_not_positive_proof(self):
        q=req('Quelle est la langue d’enseignement du Génie Civil à IIT ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('Les cours ne sont pas dispensés en anglais.')],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_school_identity_only_for_pure_identity_questions(self):
        p='L’Institut International de Technologie de Sfax (IIT) propose des formations d’ingénieur.'
        r=result(p)
        pure=await compose_answer(req('C’est quoi l’IIT ?'),r,AsyncMock())
        self.assertEqual(pure.response,'L’IIT désigne l’Institut International de Technologie de Sfax. [1]')
        pure_en=await compose_answer(req('Who is IIT?'),r,AsyncMock())
        self.assertEqual(pure_en.response,'IIT refers to the Institut International de Technologie de Sfax. [1]')
        non_identity=await compose_answer(req('Qu’est-ce que l’IIT exige pour la bourse ?'),r,AsyncMock(return_value='{"variant":"verbatim"}'))
        self.assertIn('formations d’ingénieur',non_identity.response)
