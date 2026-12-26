# SmartCampus — révision Hadil + Mariem (14 décembre 2026)

Base exacte : `SmartCampus_Sprint2_Final.zip`. La synchronisation Omar, le RAG Ahlem, le seed du catalogue et les anciens benchmarks sont conservés. La présente livraison modifie uniquement l'orchestration, SMTP, les créneaux et la banque de questions/recette, ainsi que l'intégration commune nécessaire.

## Hadil
SA-60 et SA-64 : graphe agentique hybride ReAct/Router/HITL, Qwen3 1.7B choisit une action JSON parmi les outils de lecture autorisés, observation, limite de deux lectures/décisions, garde-fous et repli déterministe ; règles de catalogue, profil et sécurité existantes conservées. Document de recherche et correspondance exacte pages 155–162 du cours / chapitres du PDF Gulli :
- `docs/guides/ARCHITECTURE_AGENTIQUE_SA60_SA64.md`

## Mariem
SA-73 / SA-77 : date issue de la disponibilité du responsable, réservation transactionnelle, notification SMTP durable, proposition de 10 questions par formation et validation responsable, test préparatoire interactif / rapport. Le test est distinct du rendez-vous réel qui se déroule à l'heure confirmée.
- `docs/guides/RECETTE_MARIEM_SMTP_ENTRETIEN.md`

## Démarrage
Pour une recette, utiliser un environnement Docker et une base réellement isolés ; **ne pas remplacer un projet local non sauvegardé ou réinitialiser les données**. Les 10 migrations d'origine sont conservées ; une migration additive crée la file SMTP. Le script d'équipe contrôle l'historique avant d'arrêter les services.
```bash
python infrastructure/team.py sync
python infrastructure/team.py check
```
Puis ouvrir http://localhost:5173. Qwen3 et E5 restent inchangés, Ollama doit être disponible. SMTP est désactivé par défaut (`SMTP_ENABLED=0`). Pour une recette sans envoi externe, activer le profil Mailpit avec les paramètres du guide ; pour un SMTP réel, définir les paramètres privés de votre fournisseur. Aucun mot de passe ou compte SMTP n'est fourni. Les e-mails ne sont envoyés que par le worker configuré après réservation effective. Les deux branches doivent être intégrées ensemble pour le fonctionnement complet des fichiers communs.

## Validation
Voir `VALIDATION_REVISION.md` : tests locaux exécutés, préconditions et limites. Le projet n'a pas été certifié sur une plateforme Docker ou un serveur SMTP réel dans cet environnement.
