# Mariem — SA-73 / SA-77 : SMTP, dates et questions de test

## 1. Ce qui change
- Le responsable ouvre un **créneau futur daté** dans son tableau de bord (heure de Tunis). Il peut fermer uniquement un créneau libre. Le candidat consulte seulement les disponibilités futures non réservées des responsables de son établissement, selon sa formation. Le premier créneau est affiché en priorité ; le candidat choisit et confirme via le récapitulatif signé. Aucune date inventée par un LLM.
- Le backend verrouille le dossier et marque le créneau réservé de façon atomique. Le rendez-vous et les deux notifications (candidat et responsable, destinataires récupérés depuis les comptes authentifiés) sont enregistrés dans la même transaction. Une notification d'un rendez-vous n'est créée qu'une fois par destinataire/événement. Elle contient le nom de la formation, l'identifiant du rendez-vous et la date/heure en fuseau Africa/Tunis ; aucun résultat de test ou pièce privée.
- La file PostgreSQL `admission_emails` est consommée par un worker indépendant du RAG, dans le conteneur AI-service, lorsque SMTP est activé. Envoi via Python smtplib, STARTTLS ou SSL avec certificats validés. La réservation reste valide si SMTP échoue. États PENDING, RETRY, SENT, FAILED ; maximum cinq tentatives pour pannes temporaires, temporisation croissante. Un statut SENT signifie acceptation SMTP, pas preuve de lecture ni livraison en boîte. Le verrou FOR UPDATE SKIP LOCKED évite qu'un deuxième worker traite simultanément la même ligne. En cas de crash entre acceptation SMTP et commit, un doublon est possible (SMTP n'est pas exactement-once) ; Message-ID stable.
- Banque de questions de test : proposition de 10 questions (4 faciles, 3 moyennes, 3 difficiles), contextualisées selon les intitulés et matières du catalogue. Questions techniques de base pour informatique/data, civil/architecture, filières techniques, finance/comptabilité, droit et business ; autres programmes utilisent les matières disponibles. Propositions **inactives**, modifiables par le responsable, qui valide/active les questions qu'il souhaite. Pas de question annoncée comme officielle sans validation. La création est idempotente sur le texte de question inchangé. Sélection d'au plus dix questions actives, équilibrage et variation stable selon l'identifiant du rendez-vous, progression persistante ; les références restent invisibles au candidat. Les réponses exactes sont évaluées ; réponses ouvertes ou incertaines à examiner par le responsable. Pas de note finale automatique lorsque des réponses sont incertaines.
- Distinction : le **test préparatoire en ligne** peut être passé dès confirmation ; l'entretien avec le responsable est fixé à la date réelle du créneau. Aucune date arbitraire ni double réservation.

## 2. Installation sûre
Le dernier ZIP final contient les dix migrations d'origine, en particulier la migration profiles. Elles sont conservées octet par octet. Une migration additive `20261214120000_admissions_email_outbox` ajoute uniquement la file SMTP. Vérifier l'historique et sauvegarder avant de migrer ; ne jamais faire reset, down -v, ni modifier la migration historique.

Dans le clone de recette isolé, Docker et Ollama démarrés, depuis la racine :
```bash
python infrastructure/team.py sync
python infrastructure/team.py check
```
Les utilisateurs sur Linux peuvent utiliser python3. Le script conserve les fichiers .env locaux. Son précontrôle refuse une divergence d'historique avant d'arrêter les services.

### Option A — SMTP local de recette (aucun e-mail externe)
Dans `infrastructure/.env` **local**, sans committer les paramètres, ajouter/modifier :
```dotenv
SMTP_ENABLED=1
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_SECURITY=plain
SMTP_FROM=smartcampus@example.test
SMTP_USERNAME=
SMTP_PASSWORD=
```
Dans `infrastructure/`, lancer le serveur SMTP de test optionnel et recréer le conteneur AI-service :
```bash
docker compose -p smartcampus-team --env-file .env -f docker-compose.yaml -f team.compose.yaml --profile smtp-debug up -d mailpit
docker compose -p smartcampus-team --env-file .env -f docker-compose.yaml -f team.compose.yaml up -d --build --force-recreate ai-service
```
Ouvrir http://localhost:8025 ; les messages restent dans Mailpit. Si aucune file n'est encore disponible, exécuter la migration via team.py sync dans l'environnement isolé. Ne pas utiliser un SMTP réel sur cette base de recette.
### Option B — SMTP réel
Définir **localement** les valeurs du serveur prestataire, sans partager de mot de passe :
```dotenv
SMTP_ENABLED=1
SMTP_HOST=smtp.votre-prestataire.example
SMTP_PORT=587
SMTP_SECURITY=starttls
SMTP_FROM=adresse-expediteur-verifiee@example.org
SMTP_USERNAME=adresse-compte@example.org
SMTP_PASSWORD=VOTRE_SECRET_LOCAL
```
Remplacer les valeurs d'exemple par les paramètres réels du fournisseur ; pour le port 465 utiliser `SMTP_SECURITY=ssl`. Pas d'authentification requise pour un relais autorisé sans login, mais TLS reste requis pour tout hôte non local. L'expéditeur doit être validé par le prestataire. Vérifier le destinataire et la politique SMTP avant de lancer des tests. Recréer AI-service avec la commande ci-dessus. Par défaut `SMTP_ENABLED=0` : les e-mails restent en attente et aucun e-mail externe ne part. Ne pas activer SMTP réel sur une base contenant des notifications de recette, des adresses fictives ou des demandes historiques non destinées à être envoyées.

## 3. Parcours interface
1. Se connecter comme responsable de l'établissement ; ouvrir Entretiens et résultats. Sélectionner une formation publiée, « Proposer 10 questions de test », afficher les propositions. Corriger les références et critères si nécessaire, valider/activer des questions. La banque reste modifiable. Répéter la proposition ne crée pas de doublons pour les mêmes textes.
2. Ouvrir plusieurs créneaux futurs ; fermer un créneau libre si indisponible.
3. Candidat actif : compléter son profil, créer un brouillon, soumettre, afficher les disponibilités. Choisir le premier créneau ou un autre, vérifier récapitulatif puis confirmer.
4. Deux e-mails dans la boîte Mailpit (candidat et responsable). Le statut côté candidat est actualisable. Vérifier que l'heure correspond à celle du créneau et la formation.
5. Cliquer « Commencer ou reprendre le test ». Répondre successivement ; actualiser ou reprendre la session pour vérifier la progression ; aucune réponse de référence ne doit apparaître.
6. Responsable : consulter la progression et le rapport, vérifier les réponses ouvertes et valider une note finale. Le rendez-vous avec le responsable reste fixé à son créneau.
7. Créer deux candidats de test et tenter de réserver simultanément le même créneau : une confirmation seulement, autre demande conflit. Vérifier que le créneau réservé ne peut pas être fermé.

## 4. API (mêmes JWT et rôles)
| Route | Rôle | Résultat |
|---|---|---|
| POST /api/admissions/slots | Responsable | Date ISO avec fuseau, future ; créneau unique par responsable/date. |
| PATCH /api/admissions/slots/:id/close | Responsable | Confirmation booléenne, uniquement un créneau libre lui appartenant. |
| GET /api/admissions/preinscriptions/:id/slots | Candidat propriétaire | Créneaux futurs disponibles. |
| POST /api/admissions/agent/preview + confirm | Candidat propriétaire | Réservation signée puis confirmée ; relecture et verrou transactionnel. |
| GET /api/admissions/rendez-vous/:id/notification | Candidat propriétaire | État SMTP, sans adresse d'un tiers ni corps du message. |
| POST /api/admissions/questions/propose | Responsable de la formation | formationId et confirmed:true ; questions inactives. |
| GET /api/admissions/questions?formationId=… | Responsable | Banque et références privées. |
| PATCH /api/admissions/questions/:id | Responsable | Activation/désactivation confirmée ; correction d'une question inactive (prompt, reference, criteria, difficulty, active, confirmed). |
| POST /api/admissions/rendez-vous/:id/interview | Candidat propriétaire | Test préparatoire sur rendez-vous confirmé. |
| POST /api/admissions/rendez-vous/:id/interview/answer | Candidat propriétaire | Question courante uniquement, progression persistante. |

## 5. Recette technique
Ne pas exécuter les scripts d'écriture sur une base réelle. Lancer la recette Mariem existante enrichie, sur base de test et avec SMTP local :
```bash
docker exec smartcampus-team-ai-service python -m unittest tests.test_admission_mail -v
python tests/sprint2_mariem/recette.py --run
```
Contrôle SQL (sans afficher les adresses ni contenu) dans psql :
```sql
SELECT status, count(*) FROM admission_emails GROUP BY status ORDER BY status;
SELECT id, "eventKey", status, attempts, "sentAt", "lastError" FROM admission_emails ORDER BY id DESC LIMIT 10;
```
Pour tester un SMTP temporairement absent, arrêt de Mailpit dans la base de recette seulement, réserver un nouveau rendez-vous puis vérifier RETRY, redémarrer Mailpit, attendre l'échéance. FAILED signifie erreur permanente ou épuisement des tentatives : vérifier la configuration et traiter les échecs administrativement après revue ; aucun renvoi automatique d'un événement SENT. Pas de suppression ni reset du catalogue.

## 6. Références techniques
- Python, [smtplib — SMTP protocol client](https://docs.python.org/3/library/smtplib.html) : STARTTLS, SMTP_SSL, authentification et gestion des exceptions.
- PostgreSQL, [SELECT — FOR UPDATE SKIP LOCKED](https://www.postgresql.org/docs/current/sql-select.html) : verrouillage de ligne pour consommation concurrente de file.
- [Mailpit Docker](https://mailpit.axllent.org/docs/install/docker/) : SMTP local de test, visualisation des messages, ports 1025/8025.
- Cours p. 158, 160 (HITL, confirmation), Gullí chapitre 13 (PDF p. 204), chapitre 18 (PDF p. 286) : action sensible validée, pas de mutation autonome.

Note d'intégration NestJS : [Mail](https://docs.nestjs.com/application/mail) et [Transactional outbox](https://docs.nestjs.com/reliability/outbox) décrivent la séparation transaction/envoi, les reprises et l'outbox durable. Ces packages ne sont pas installés dans le ZIP final ; Prisma + PostgreSQL existants et smtplib standard fournissent le mécanisme sans nouvelle dépendance npm ni base de données.
