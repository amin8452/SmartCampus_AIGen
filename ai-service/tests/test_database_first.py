import unittest
from unittest.mock import AsyncMock
from app.schemas.chat import ChatRequest
from app.services.retrieval_focus import focus
from app.services.rag_service import answer_from_passages, rank_passages

Q = "Quelle est la langue d'enseignement en Génie Civil ?"
FORMS = [(10,'Génie Civil','IIT'),(11,'Génie Informatique','IIT')]
def req(q=Q, history=()): return ChatRequest(conversation_id=1,message=q,history=list(history))
def passage(i,text,managed=False,school='IIT'):
    return dict(chunk_id=i,document_id=i,version_id=i,document_version=1,chunk_index=0,document_name='Génie Civil',formation_id=10,formation_name='Génie Civil',establishment=school,content=text,similarity=.92,metadata={'source_kind':'catalogue_postgresql'} if managed else {})
class DatabaseFirstTests(unittest.IsolatedAsyncioTestCase):
    def test_focus_multilingual(self):
        for q in (Q,'What is the teaching language of Civil Engineering at IIT?','ما هي لغة التدريس في الهندسة المدنية؟'):
            self.assertEqual(focus(req(q),FORMS)[0],[10])
    def test_focus_other_topic(self):
        self.assertEqual(focus(req('Quels sont les débouchés du génie civil ?'),FORMS)[0],[10])
        self.assertIn('stage',focus(req('Quelle est la durée du stage en Génie Civil ?'),FORMS)[1])
    def test_scope_relance(self):
        self.assertEqual(focus(req('Et la langue d’enseignement ?', [{'role':'user','content':'Tarifs du Génie Civil à IIT'}]),FORMS)[0],[10])
    async def test_db_snapshot_no_uploaded_file(self):
        p=passage(1,'Formation : Génie Civil\nDescription : Formation d’ingénieur.\nLangue de formation : Français.',True)
        r=await answer_from_passages(req(),[p],AsyncMock(return_value='{"evidence_ids":[1]}'),'fake'); self.assertEqual(r.status,'answered');self.assertIn('Français',r.response)
    async def test_uploaded_file_fallback_when_db_has_no_fact(self):
        r=await answer_from_passages(req(),[passage(1,'Cours de préparation DELF',True),passage(2,'Langue de formation : Français.')],AsyncMock(return_value='{"evidence_ids":[1]}'),'fake');self.assertEqual(r.status,'answered');self.assertEqual(r.sources[0].document_id,2)
    async def test_db_precedence(self):
        p=passage(1,'Langue de formation : Français.',True); doc=passage(2,'Langue de formation : Français.')
        ranked=rank_passages(req(),[doc,p],5,.875);self.assertEqual(ranked[0]['document_id'],1)
        r=await answer_from_passages(req(),ranked,AsyncMock(return_value='{"evidence_ids":[1]}'),'fake');self.assertEqual(r.sources[0].document_id,1)
    async def test_conflict(self):
        r=await answer_from_passages(req(),[passage(1,'Langue de formation : Français.',True),passage(2,'Langue de formation : Anglais.')],AsyncMock(return_value='{"evidence_ids":[1]}'),'fake');self.assertEqual(r.status,'insufficient_evidence')
