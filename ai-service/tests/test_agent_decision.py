"""FastAPI route contract and real HTTP protocol to a local fake Ollama.
No ML runtime is needed and no result is claimed from Qwen itself."""
import json
import threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import unittest
from unittest.mock import patch,AsyncMock
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.api.agent_router import agent_router
from app.services.llm_service import llm_service
class OllamaStub(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_POST(self):
        self.server.request_payload=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        response=json.dumps({'message':{'content':json.dumps({'action':'catalogue'})}}).encode()
        self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(response)));self.end_headers();self.wfile.write(response)
class AgentApiTest(unittest.TestCase):
    def setUp(self):
        app=FastAPI();app.include_router(agent_router);self.client=TestClient(app)
    def test_real_local_http_structured_output(self):
        with ThreadingHTTPServer(('127.0.0.1',0),OllamaStub) as srv:
            th=threading.Thread(target=srv.serve_forever,daemon=True);th.start()
            try:
                with patch.object(llm_service,'base_url',f'http://127.0.0.1:{srv.server_address[1]}'):
                    r=self.client.post('/api/v1/agent/decision',json={'question':'tarif','allowed':['catalogue','rag'],'observations':[],'canStop':False})
                self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json(),{'action':'catalogue'})
                self.assertEqual(srv.request_payload['format']['properties']['action']['enum'],['catalogue','rag'])
                self.assertEqual(srv.request_payload['model'],llm_service.model)
            finally:srv.shutdown();th.join()
    def test_invalid_write_never_returned(self):
        with patch.object(llm_service,'generate_response',AsyncMock(return_value='{"action":"reserve"}')):
            r=self.client.post('/api/v1/agent/decision',json={'question':'x','allowed':['rag']})
            self.assertEqual(r.status_code,503)
    def test_disallowed_registry(self):
        r=self.client.post('/api/v1/agent/decision',json={'question':'x','allowed':['smtp']})
        self.assertEqual(r.status_code,422)
    def test_stop_after_observation(self):
        with patch.object(llm_service,'generate_response',AsyncMock(return_value='{"action":"stop"}')):
            r=self.client.post('/api/v1/agent/decision',json={'question':'x','allowed':['rag'],'observations':[{'tool':'catalogue','status':'answered','excerpt':'100 EUR'}],'canStop':True})
            self.assertEqual(r.json(),{'action':'stop'})
