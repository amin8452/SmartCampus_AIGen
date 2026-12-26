# Mesure du RAG hybride SmartCampus

Date : 2026-12-20

## Configuration mise en place

- Embeddings : `Qwen/Qwen3-Embedding-0.6B`, sortie 384 dimensions, format compatible avec les vecteurs PostgreSQL existants.
- Recherche lexicale : BM25 sur les passages publiés et validés du catalogue.
- Fusion : Reciprocal Rank Fusion, constante 60.
- Reranker disponible : `Qwen/Qwen3-Reranker-0.6B`, 8 candidats.
- Génération de réponse conservée sur Ollama : `qwen3.5:4b-q4_K_M`.
- Le contexte des prompts décrit brièvement NAU, IIT, ISA et ISB. Le contenu complet du catalogue reste dans PostgreSQL, récupéré à la demande.

Le catalogue courant contient 35 documents automatiques et 1 233 passages publiés. La base active n’a pas de documents manuels supplémentaires dans le corpus de cette mesure.

## Méthode

Un échantillon fixe de 24 cas a été exécuté sur le vrai catalogue PostgreSQL : 20 questions avec 24 éléments de preuve attendus et 4 questions sans réponse attendue. La preuve est considérée disponible seulement si son texte apparaît dans la bonne formation et le bon établissement. Ce contrôle évite de compter, par exemple, la mention « Français » d’une autre formation comme preuve pour Droit Privé.

Les latences du tableau mesurent l’extraction des passages, sans génération Qwen 4B. La médiane et le p95 excluent le premier appel à froid dans leur interprétation opérationnelle; les champs `first` et `max` conservent le coût à froid.

## Résultats

| Variante | Preuves retrouvées parmi celles présentes (10) | Rappel sur les 24 preuves demandées | Médiane chaude | p95 chaud | Premier appel |
| --- | ---: | ---: | ---: | ---: | ---: |
| Référence E5, recherche vectorielle seule | 9/10 (90 %) | 9/24 (37,5 %) | 334 ms | 745 ms | 5,38 s |
| Qwen3 Embedding + BM25 + RRF | 9/10 (90 %) | 9/24 (37,5 %) | 1,42 s | 2,79 s | 15,63 s |
| Qwen3 Embedding + BM25 + RRF + reranker Qwen3 | 8/10 (80 %) | 8/24 (33,3 %) | 17,29 s | 26,61 s | 6,69 s |

La couverture documentaire est le plafond de ce jeu : 10 des 24 éléments sont présents dans la bonne fiche (41,7 %). Plusieurs attentes viennent de fiches détaillées IIT/ISB absentes du catalogue publié courant. Un reranker ne peut pas reconstituer ces textes absents.

Le reranker n’améliore pas le rappel mesuré ici et multiplie fortement la latence CPU. Il reste dans le code, désactivé dans la configuration locale (`RAG_RERANKER_ENABLED=false`), et peut être activé explicitement sur une machine plus rapide pour une nouvelle évaluation.

## Vérification par l’API du chat

Trois appels ont été envoyés à `POST /api/v1/chat`, avec le catalogue complet :

1. « Quelles formations sont publiées à l’IIT ? » → liste des 13 formations, une source IIT, 10,8 s au premier appel mesuré.
2. « Quel diplôme est indiqué comme prérequis pour le Mastère Industrie V4.0 à l’IIT ? » → Licence, une source de la fiche du mastère, 13,5 s au total; extraction mesurée à 1,39 s.
3. Demande des frais exacts 2026-2027 → statut `insufficient_evidence`, sans montant ni source. L’abstention reste concise et n’ajoute pas d’affirmation générée selon laquelle les frais n’auraient pas été publiés ou validés. Latence totale observée : 7,72 s.

Le troisième cas a mis au jour un fallback conversationnel qui reformulait l’absence de preuve en fait institutionnel non confirmé. Il est maintenant ignoré lorsqu’une demande correspond à un attribut officiel du catalogue.

## Contraintes machine

Le poste a une RTX 3050 Laptop de 4 Go et 15,4 Go de RAM. L’environnement projet avait PyTorch CPU (`2.16.0+cpu`), donc Qwen Embedding et Qwen Reranker tournaient sur CPU dans le service. Pour l’indexation initiale, un paquet CUDA PyTorch temporaire a été utilisé hors de l’environnement du projet; les 1 233 embeddings ont été recalculés en 103 s. Les dépendances permanentes du service n’ont pas été remplacées.

Ollama partage la VRAM avec les encodeurs. Sa mémoire a dû être libérée pendant la synchronisation initiale du catalogue. Après celle-ci, 35 documents ont été synchronisés avec Qwen et la synchronisation automatique est conservée; les empreintes indexées correspondent maintenant au modèle configuré.

## Choix opérationnel sur ce PC

Le chemin actif est Qwen Embedding + BM25 + RRF, sans reranker. Il égale E5 sur le rappel de ce petit échantillon, au prix d’environ 1,1 s de latence médiane supplémentaire à chaud. Le reranker reste une option, pas le réglage local par défaut.

Commande de reindexation complète lorsque le modèle d’embedding est volontairement changé :

```powershell
cd ai-service
.\.venv\Scripts\python.exe -m app.scripts.reindex_embeddings
```

Les modèles d’embedding ne doivent pas être changés sans recalculer les vecteurs stockés. Sinon les requêtes et le corpus ne partagent plus le même espace vectoriel.

## Vérification après ajout du dossier IIT

Après la mesure ci-dessus, `infrastructure/catalogue/sources/08_Dossier_IIT_RAG.md` a été publié dans la base locale comme document IIT version 3, indexé en 33 passages. Le corpus est passé à 1 266 passages publiés. Cette compilation est une source documentaire complémentaire et conserve les marqueurs de validité ; elle ne remplace pas le catalogue PostgreSQL.

Le test en direct a révélé deux défauts d'orchestration : les passages complémentaires étaient ajoutés après les cinq premiers résultats et pouvaient être coupés ; Qwen pouvait aussi renvoyer zéro identifiant même lorsqu'un passage unique d'un document répondait à la question. Le classement conserve maintenant les preuves portant explicitement sur la période demandée, et une sélection vide peut utiliser le meilleur passage admissible lorsque les preuves viennent d'un seul document. Le prompt de sélection traite explicitement les passages qui documentent une période inconnue ou un rattachement interdit.

Vérifications en direct après correction, sur `qwen3.5:4b-q4_K_M` :

- Question sur le semestre du module MLOps du parcours SDIA : réponse année 3, semestre 5 et 3 crédits, source catalogue PostgreSQL IIT.
- Question sur les frais du Mastère Industrie V4.0 pour 2026-2027 : Qwen répond que les montants indiqués sont 556 TND/mois et 234 EUR/mois, mais qu'ils ne peuvent pas être confirmés pour 2026-2027, avec citation du dossier IIT.
- Question sur les poursuites après une licence en génie logiciel : le catalogue structuré renvoie les cinq cycles ingénieur et le Mastère Industrie V4.0, avec les prérequis de chaque formation. Les formations de licence accessibles après le baccalauréat ne sont plus prises pour des poursuites après une licence.
- Le même parcours a été essayé avec l'IIT uniquement dans l'historique utilisateur : l'établissement est repris pour la relance et les six options sont restituées sans redemander de le préciser.

Ces appels confirment que les deux sources sont mobilisées. Ils ne changent pas le résultat du benchmark de 24 cas, qui a été exécuté avant l'ajout du dossier ; ce jeu doit être rejoué sur une nouvelle base de test pour mesurer le rappel après import.
