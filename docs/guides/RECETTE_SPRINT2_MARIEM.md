# Recette Sprint 2 — Mariem (SA-69, SA-73, SA-77)

Préconditions : environnement local smartcampus-team, catalogue commun, dix migrations, service IA local actif, outils de Hadil intégrés. Les pièces d'équivalence sont privées et ne sont pas indexées dans le RAG public. L'analyse cible un programme annuel choisi dans la formation. Toute décision d'équivalence est humaine. La simulation utilise les questions validées saisies par les responsables; les réponses ouvertes sont signalées à examiner, sans note automatique inventée.

```bash
docker exec smartcampus-team-frontend npm run build
docker exec smartcampus-team-backend node --experimental-strip-types --test test/sprint2-academic.test.mjs test/sprint2-equivalence.test.mjs test/sprint2-mariem.test.mjs
python3 tests/sprint2_mariem/recette.py --run
```

Attendus : 16/16 tests et `RECETTE MARIEM : OK`. La recette écrit des données de test fictives (deux candidats, dossiers, pièce, créneau, entretien, questions). Elle désactive ses questions mais conserve les autres données de test; pas de reset ou suppression. Ne pas l'exécuter sur une base réelle ni pendant un autre import. Les tests du chat Hadil peuvent être relancés après validation. Aucun commit/push/merge automatique.
