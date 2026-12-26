# Validation révision — 14 décembre 2026

## Résultats exécutés
- Node 24 : 39 tests réussis (10 nouveaux, 16 académiques/équivalence/Mariem existants et 13 tests purs du catalogue repris de la suite Hadil).
- Python : 20 tests réussis (4 contrats API dont un dialogue HTTP local vers faux Ollama, 7 SMTP dont dialogue SMTP local réel et transitions de retry simulées, 9 tests RAG focus existants).
- Total : 59 tests réussis. Le dialogue SMTP a été réalisé avec un serveur de test local, pas avec un destinataire réel. Le modèle du test HTTP a été simulé.
- Vérification AST Python et YAML Compose ; seed et dix migrations originales identiques octet par octet.

### Node
```text
✔ Accents, crédits décimaux et volume horaire (1.762476ms)
✔ Une donnée manquante reste inconnue (1.077964ms)
✔ Une réponse numérique en lettres est reconnue (0.308264ms)
✔ select tool then see observation and decide next (2.054807ms)
✔ model cannot call a write or arbitrary command (0.269335ms)
✔ tool selection failure recovers with other authorised tool (0.329867ms)
✔ strict published facts never fall back to old document (0.264588ms)
✔ disabled tools are never reached; no loop (0.210627ms)
✔ stop allowed after observation, no duplicate calls (0.196927ms)
✔ date comes from actual ISO slot timezone (19.397173ms)
✔ two distinct idempotency keys and exact appointment time (1.076282ms)
✔ ten contextual draft questions, 4/3/3 (0.641737ms)
✔ selection max 10, stable, no duplicates and difficulty ordering (0.437539ms)
✔ list ISB all 18, not IIT/ISA (5.631587ms)
✔ IIT licences only (1.476716ms)
✔ annual ISB exact year and period (0.882139ms)
✔ unknown period does not invent a tariff (0.444299ms)
✔ no unsupported annual conversion for IIT (0.338471ms)
✔ no published tariff for unknown mapping (0.256296ms)
✔ ISA duration (0.169545ms)
✔ ISB payment common clauses (1.059998ms)
✔ ISA year 1 subjects and missing year 6 (0.641517ms)
✔ admission prerequisites and specialties (0.445561ms)
✔ follow-up year does not reuse previous amount (1.038816ms)
✔ unknown programme and school mismatch (0.977143ms)
✔ level selection for bac, bac+2, bac+3 and master (0.401195ms)
✔ identical subject matches (2.825959ms)
✔ no evidence does not invent equivalence (0.159541ms)
✔ single source cannot satisfy two targets (0.209786ms)
✔ no target data yields null (0.119039ms)
✔ same hours and credits cannot establish equivalence (2.506267ms)
✔ content and competencies support a differently named course (0.316677ms)
✔ matching stays one-to-one (0.271499ms)
✔ no programme yields no rate (0.122475ms)
✔ subject extraction does not invent missing hours (1.557998ms)
✔ semantic service errors are not evidence (1.38003ms)
✔ invalid cosine scores are rejected (0.296316ms)
✔ large target corpus preserves ordering in batches (0.579333ms)
✔ exact normalized answer can be evaluated without AI (0.214093ms)
ℹ tests 39
ℹ suites 0
ℹ pass 39
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 268.899696
```

### Python
```text
/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/site-packages/fastapi/testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
  from starlette.testclient import TestClient as TestClient  # noqa
test_disallowed_registry (tests.test_agent_decision.AgentApiTest.test_disallowed_registry) ... ok
test_invalid_write_never_returned (tests.test_agent_decision.AgentApiTest.test_invalid_write_never_returned) ... ok
test_real_local_http_structured_output (tests.test_agent_decision.AgentApiTest.test_real_local_http_structured_output) ... ok
test_stop_after_observation (tests.test_agent_decision.AgentApiTest.test_stop_after_observation) ... ok
test_real_local_smtp_dialogue (tests.test_admission_mail.MailTest.test_real_local_smtp_dialogue) ... ok
test_refuse_external_cleartext (tests.test_admission_mail.MailTest.test_refuse_external_cleartext) ... ok
test_refuse_header_injection (tests.test_admission_mail.MailTest.test_refuse_header_injection) ... ok
test_refuse_password_in_cleartext (tests.test_admission_mail.MailTest.test_refuse_password_in_cleartext) ... ok
test_smtp_success_marks_sent (tests.test_admission_mail.MailTest.test_smtp_success_marks_sent) ... ok
test_terminal_after_five_attempts (tests.test_admission_mail.MailTest.test_terminal_after_five_attempts) ... Admission email job 7: FAILED
ok
test_transient_retry_no_sensitive_error_payload (tests.test_admission_mail.MailTest.test_transient_retry_no_sensitive_error_payload) ... Admission email job 7: RETRY
ok
test_focused_existence (tests.test_rag_focus.FocusTests.test_focused_existence) ... ok
test_full_list_retains_line_breaks (tests.test_rag_focus.FocusTests.test_full_list_retains_line_breaks) ... ok
test_invalid_ids_abstain (tests.test_rag_focus.FocusTests.test_invalid_ids_abstain) ... ok
test_invented_quote_not_used (tests.test_rag_focus.FocusTests.test_invented_quote_not_used) ... ok
test_licences_only (tests.test_rag_focus.FocusTests.test_licences_only) ... ok
test_no_tariff_abstains (tests.test_rag_focus.FocusTests.test_no_tariff_abstains) ... ok
test_quote_cannot_cut_conditions (tests.test_rag_focus.FocusTests.test_quote_cannot_cut_conditions) ... ok
test_unlisted_never_affirmed (tests.test_rag_focus.FocusTests.test_unlisted_never_affirmed) ... ok
test_wrong_school_never_affirmed (tests.test_rag_focus.FocusTests.test_wrong_school_never_affirmed) ... ok

----------------------------------------------------------------------
Ran 20 tests in 1.098s

OK
```

## Non exécuté
Docker, PostgreSQL/pgvector, vraie génération Qwen/E5, compilation NestJS/React complète, migration en base et scénario de réservation concurrente réel. Docker/psql/torch/psycopg indisponibles et npm ci --offline échoue (ENOTCACHED). Les tests d’intégration sont fournis mais n’ont pas été déclarés réussis. Aucun SMTP externe envoyé : secrets fournisseur et configuration réelle non fournis. Dans une base isolée, suivre les deux guides, valider Mailpit, puis configurer un SMTP réel.
