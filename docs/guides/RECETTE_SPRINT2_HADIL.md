# Hadil — SA-60 et SA-64 : architecture, outils et recette

## SA-61 — Décision d'architecture

| Option | Avantages | Limites dans SmartCampus |
|---|---|---|
| Agent unique piloté exclusivement par le LLM | Flexible, peu de code de sélection | Sélection d'outil et arguments peu fiables sur un petit modèle ; confirmation indispensable |
| Multi-agents | Spécialisation et séparation des rôles | Plusieurs générations, état et coordination, pression mémoire et latence CPU |
| Orchestrateur unique déterministe + génération RAG locale | Choix de l'outil vérifiable, consultations exactes, faible coût ; réutilise NestJS/FastAPI | Règles linguistiques à enrichir ; demande de précision ou repli documentaire lorsque nécessaire |

Choix : **orchestrateur unique hybride**, implanté dans le service NestJS existant. Il ne s'agit pas d'un framework multi-agents ajouté. Qwen3 1.7B (Ollama), multilingual-e5-small et PostgreSQL/pgvector restent inchangés. Les outils sont des fonctions/consultations métier autorisées, pas du SQL produit par le modèle. L'entrée est le message courant et l'historique de la conversation vérifiée par les contrôleurs. Les réponses catalogue sont rendues à partir des enregistrements, sans appel LLM supplémentaire. Les questions documentaires sont confiées à `AiService` et au RAG existant. Les écritures métier restent dans les endpoints Admissions et leur workflow de confirmation (périmètre Mariem). Le chat ne réserve, ne soumet et ne crée aucun dossier par lui-même.

## SA-62 / SA-63 / SA-65 / SA-66 / SA-67

- SA-62 : routage vers orientation, catalogue, RAG et propositions de démarches ; accueil local sans RAG ; mémorisation des 4 champs de l'orientation dans l'historique, suivi simple d'année pour le catalogue. Les corrections des points d'entrée visiteur et candidat déjà installées sont présupposées, pas réinstallées.
- SA-63 : registre fermé, filtre des ressources publiées et des périodes de validité, utilisateur issu du contrôleur authentifié, candidat actif et dossiers du propriétaire, aucune écriture à partir du texte du chat. Les tests HTTP vérifient également les refus du workflow Admissions déjà intégré (sans exécuter d'écriture positive). Les actions confirmées, les signatures, les réservations et leur concurrence restent à tester lors des stories de Mariem.
- SA-65 : lecture directe de PostgreSQL via Prisma (même catalogue que les API), formations, durée, descriptions, prérequis, conditions, spécialités, programmes, matières et tarifs. Pas d'invention de montant, devise ou année. La source catalogue est indiquée en texte ; les citations documentaires structurées du RAG restent intactes. En cas d'ambiguïté, l'agent demande une formation, une année ou une période. Certaines formulations, les comparaisons libres complexes et le multilingue complet ne sont pas couverts par cette recette.
- SA-66 : collecte diplôme/niveau/domaine/objectifs, filtre de niveau, classement par pertinence des intitulés et descriptions, maximum trois résultats ; aucune décision d'admission. Bac+2 et Bac+3 sont des indications de parcours, les conditions officielles restent déterminantes.
- SA-67 : `/api/agent/tools` (ADMIN, RESPONSABLE) expose la configuration. `AGENT_TOOLS=rag,catalogue,orientation,preinscription,reservation,equivalence,interview` ; `AGENT_SOURCES=documents,catalogue` ; ces valeurs sont les défauts si absentes. Pour désactiver un outil, retirer son nom de `AGENT_TOOLS` dans `backend/.env` local (ne pas partager ce fichier) puis recréer le conteneur backend via `team.py`. L'orientation exige aussi catalogue. Une source désactivée ne doit pas être utilisée par l'orchestrateur. Les API métier indépendantes de l'agent conservent leurs propres contrôles. `maxReadCalls` désigne un budget logique d'outils, pas le nombre de requêtes SQL internes. La sélection actuelle ne lance qu'un parcours outil par message.

## Installation

Appliquer le ZIP avec le script de précontrôle ; il refuse d'écraser une version inconnue. Pas de migration, changement de seed, diagramme, Docker Compose, Git ou modèle IA. Reconstruire seulement le backend avec `team.config()` puis `team.dc("up", "-d", "--build", "--no-deps", "backend")`.

## Recette

Depuis la racine du projet local, après le build backend :

```bash
docker exec -e AGENT_TOOLS=rag,catalogue,orientation,preinscription,reservation,equivalence,interview -e AGENT_SOURCES=documents,catalogue smartcampus-team-backend node --test test/sprint2-hadil.test.mjs
python3 tests/sprint2_hadil/recette.py --with-rag
```

Le premier test charge le catalogue versionné (pas la BD active) et le service compilé avec des doubles mémoire. Attendu : 19/19. Le second nécessite Docker en cours d'exécution, la BD locale de référence et les comptes de démo. Il crée deux conversations de test et des sessions visiteur, sans modifier profil, catalogue, documents, dossiers ni rendez-vous. Il vérifie les données réellement accessibles, les profils Bac/Bac+3, les messages visiteur/candidat, la configuration et les refus d'accès/confirmation. L'option `--with-rag` vérifie le passage par le service IA réel ; une abstention RAG correctement signalée n'est pas une validation de la qualité documentaire. Sans cette option, ce passage n'est pas testé. Les données ISA/ISB non renseignées ne doivent pas être inventées. Le RAG automatique depuis le catalogue reste une extension Omar/Ahlem distincte.

Attendu : `RECETTE HADIL : OK (scénarios exécutés)`. La clôture des deux stories reste conditionnée aux résultats sur le poste de l'équipe et à la revue des critères du backlog. Ne pas publier automatiquement.
