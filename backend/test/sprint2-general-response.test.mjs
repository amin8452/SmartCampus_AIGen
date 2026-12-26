import test from 'node:test';
import assert from 'node:assert/strict';
import {validChatEvidence} from '../src/ai/chat-response-contract.ts';
const base = {response:'Réponse',model:'test',status:'answered',sources:[]};
const general = {...base,answer_mode:'general',response:'Connaissances générales — réponse non vérifiée dans les sources SmartCampus.\n\nTokyo.'};
test('labelled general answers cross the NestJS boundary',()=>{
  assert.equal(validChatEvidence(general),true);
  assert.equal(validChatEvidence(general,false),false);
});
test('uncited documentary and unlabelled general answers remain rejected',()=>{
  assert.equal(validChatEvidence(base),false);
  assert.equal(validChatEvidence({...base,answer_mode:'documentary'}),false);
  assert.equal(validChatEvidence({...general,response:'Tokyo.'}),false);
  assert.equal(validChatEvidence({...general,sources:[{}]}),false);
});
test('valid documentary answer and abstention remain accepted',()=>{
  const evidence = {document_id:1, version_id:2, document_version:1, chunk_index:0, title:'Fiche',page:null,establishment:null,excerpt:'Texte',score:0.9};
  assert.equal(validChatEvidence({...base,sources:[evidence]}),true);
  assert.equal(validChatEvidence({...base,status:'insufficient_evidence'}),true);
});
