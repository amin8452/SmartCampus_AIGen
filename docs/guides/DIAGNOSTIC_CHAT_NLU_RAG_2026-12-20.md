# Diagnostic répété du chat NLU/RAG

Date : 2026-12-20

## Périmètre et méthode

Les conversations ont été envoyées par l’API visiteur réelle (`/api/visitor/conversations/:id/messages`), donc avec chargement de l’historique PostgreSQL, orchestration NestJS, NLU Qwen, catalogue et service IA. Deux scénarios de conversation ont été exécutés (11 tours au total). La reformulation de la question « possibilités après ma licence » a ensuite été testée trois fois à l’identique. La question sur les critères de candidature a été testée deux fois à l’identique.

Les journaux ajoutés enregistrent les intentions et niveaux de confiance, les établissements résolus, les outils sélectionnés, le nombre de passages retrouvés, les sources et la durée de recherche. Ils ne journalisent pas le texte personnel des messages.

## Résultats observés

| Conversation | Tour | Intention NLU | Route observée | Résultat |
| --- | ---: | --- | --- | --- |
| 60 | 1 | `greeting` | conversation Qwen | Réponse à la présentation; correcte. |
| 60 | 2 | `topic_opening` | clarification Qwen | L’IIT reste en contexte; réponse ouverte. |
| 60 | 3 | `catalogue` | catalogue PostgreSQL, école IIT | Liste correcte des 13 formations. |
| 60 | 4 | `orientation` | RAG | La demande sur les suites après une licence renvoie les licences IIT. |
| 60 | 5 | `action` | RAG, 0 passage | La question sur les critères de candidature reçoit une abstention générale. |
| 60 | 6 | `action` | RAG, 0 passage | La question sur le coût répète une réponse sur les critères d’admission. |
| 61 | 1 | `greeting` | conversation Qwen | Réponse à la présentation; correcte. |
| 61 | 2 | `orientation` | RAG, 0 passage | Le fallback Qwen affirme sans source que plusieurs mastères NAU sont disponibles, dont certains non confirmés par le catalogue. |
| 61 | 3 | `clarification_reply` | clarification Qwen | Qwen demande spécialisé ou généraliste, distinction qu’il a introduite sans preuve de catalogue. |
| 61 | 4 | `clarification_reply` | catalogue, plan `conditions`, école IIT | Le prix demandé est traité comme une question de conditions; aucune formation n’est identifiée. |
| 61 | 5 | `action` | RAG sans preuve suffisante | Qwen suppose un mastère spécialisé en cybersécurité, choix absent des messages précédents. |

Répétition NLU de « Quelles possibilités j’ai après ma licence ? » : **3/3** retours `orientation`, confiance `0.95`, reformulation « Quelles sont les possibilités d’études après une licence à l’IIT ? », mais `diploma=null` et `level=null` à chaque fois.

Répétition NLU de « Et pour candidater, qu’est-ce qu’il faut ? » : **2/2** retours `action`, confiance `0.95`, reformulation en question sur les critères de candidature; aucune clarification demandée.

Sur le tour 4 de la conversation 60, le RAG a renvoyé 16 passages. Les cinq premiers provenaient de pages de licences IIT et du catalogue général IIT (similarités d’environ 0.862–0.867). La réponse finale a cité une source catalogue IIT et énuméré les licences. Le retriever a donc trouvé des passages reliés au mot « licence », mais pas filtré selon le sens « études après une licence ».

## Diagnostic

1. **La classification NLU est stable, mais parfois sémantiquement fausse.** Les intentions `orientation` et `action` sont attribuées à des questions d’information. La confiance `0.95` ne signale pas ces erreurs et ne doit pas être considérée comme une mesure fiable de justesse.
2. **Le backend ne route pas correctement `action` selon le sens de la demande.** Le contrôle d’action réel a lieu avant le NLU et exige une formulation déterministe; une question sur les critères ou les frais classée ensuite `action` n’est pas convertie en plan catalogue. Elle tombe alors vers le RAG générique.
3. **La recherche confond niveau d’entrée et niveau déjà obtenu.** Le RAG récupère des pages de licences parce que la question contient une licence, sans utiliser la distinction « après une licence » pour privilégier les mastères ou demander une précision utile.
4. **Le fallback génératif peut ajouter des faits institutionnels non sourcés.** Quand le RAG ne trouve rien, Qwen a inventé une offre de plusieurs mastères, puis a choisi la cybersécurité sans indication de l’utilisateur. Le statut `insufficient_evidence` et l’absence de sources ne suffisent donc pas à empêcher une affirmation non fondée.
5. **Les relances ne sont pas toujours reliées à la question précédente.** « Ça coûte combien ? » reprend les conditions d’admission; « les frais pour cette formation » ne reprend pas le mastère IIT.

## Rejeu exact du dernier dialogue

La séquence complète fournie par l’utilisateur a été rejouée dans deux conversations fraîches (IDs 62 et 63). Les deux exécutions gardent l’IIT et retrouvent le Mastère Industrie V4.0 quand son nom est explicite, mais la génération et la route diffèrent :

| Tour | Conversation 62 | Conversation 63 | Trace IA |
| ---: | --- | --- | --- |
| 3, présentation de la licence et souhait de poursuivre | Réponse non sourcée proposant maîtrise/doctorat et spécialités IA/sécurité. | Réponse sans preuve disant ne pas pouvoir confirmer, puis demande de choisir licence/master. | NLU `orientation` dans les deux; RAG 0 passage. |
| 4, mastères après une licence | Source Mastère Industrie V4.0. | Source Mastère Industrie V4.0. | NLU `orientation` dans les deux; RAG retrouve 2 passages du mastère, scores 0.886–0.891. |
| 5, conditions d’admission | Réponse sourcée sur le prérequis licence. | Réponse sourcée sur le prérequis licence. | NLU `action` dans la première exécution, `document` dans la seconde; RAG retrouve 5 puis 2 passages du mastère. |
| 6, frais 2026-2027 | Réponse de secours redemande niveau et période déjà indiqués. | Réponse de secours demande si l’étudiant est tunisien ou étranger et affirme que les frais varient selon le statut fiscal, sans source. | NLU `action` puis `document`; RAG trouve respectivement 41 passages candidats mais aucun passage final qui confirme le tarif. |

Ces deux replays montrent que le texte utilisateur et l’établissement restent parfois présents, mais que l’intention NLU change (`action`/`document`) et que le fallback Qwen n’est pas stable. Pour les frais, l’absence d’un tarif confirmé explique l’abstention, mais pas les demandes répétées ou l’affirmation non sourcée sur le statut fiscal.

## Instrumentation

Le backend émet `nlu_turn` et `agent_run`. Le service IA émet `nlu_turn`, `chat_route`, `rag_retrieval` et `rag_answer`, avec identifiant de conversation. Une première exécution a révélé un `UnboundLocalError` dans le nouveau journal NLU (import local de `logging`); ce défaut a été corrigé avant les résultats décrits ci-dessus. Les réponses de cette première exécution ont été exclues.

## Conclusion

Les tests initiaux montrent que le problème ne vient pas seulement de la capacité générale de Qwen. Le contrat entre le NLU, le routeur, l’état multi-tour et la sélection des passages laisse une mauvaise classification changer la route, puis le fallback compléter les faits manquants. Les corrections correspondantes et leur mesure après rejeu sont détaillées ci-dessous.

## Correctif appliqué et validation après correction

Le correctif change le traitement des tours, pas les poids du modèle :

- Le routeur essaie maintenant de construire un plan catalogue depuis le message réellement envoyé avant de prendre la reformulation NLU pour une question de clarification. Une reformulation périmée de Qwen ne peut donc plus remplacer « conditions » ou « frais » par la liste précédente.
- Le niveau est interprété comme « mastère » quand une licence/Bac+3 est donnée comme point de départ pour poursuivre les études. Si Qwen omet ce niveau dans sa reformulation, le backend le reprend du message courant.
- Après une liste qui contient une seule formation, son titre est gardé dans l’état de conversation. « Cette formation » et « ce même mastère » désignent alors le mastère affiché.
- Quand le catalogue n’a aucun tarif correspondant à une période donnée, la réponse indique cette absence et la période. Elle ne part plus dans une génération générale qui pourrait redemander l’année ou inventer un régime national/international.

Le backend a été compilé (`npm run build`) et le service IA vérifié par `python -m compileall -q app`. La conversation complète a été rejouée via les vraies routes visiteur, PostgreSQL, NestJS, NLU et catalogue, sur trois conversations fraîches après le correctif final (IDs 65, 66 et 67). Les deux derniers rejeux (66 et 67) sont identiques sur les quatre tours clés :

| Tour | Résultat répété | Trace backend |
| --- | --- | --- |
| Licence en génie logiciel, souhaite poursuivre | Un seul résultat : Mastère Industrie V4.0 — IIT. | plan catalogue `list`, école IIT, catalogue `answered` |
| Mastères après licence | Même mastère unique; aucune liste de licences de premier cycle. | plan `list`, catalogue `answered` |
| Conditions d’admission pour cette formation | « Mastère Industrie V4.0 — IIT »; prérequis Licence. | plan `conditions`, catalogue `answered` |
| Frais du même mastère, année 2026-2027 | Le catalogue indique qu’aucun tarif correspondant n’est publié pour cette période; il n’invente pas de montant. | plan `fees`, catalogue `answered` |

Les quatre résultats ont été répétés deux fois à l’identique. Ces tours utilisent le catalogue PostgreSQL; aucun fallback RAG n’a été nécessaire. Le prénom reste uniquement dans la réponse conversationnelle et les journaux ne stockent pas le texte des messages.

La correction produit donc un résultat mesurable sur la discussion rapportée : le sujet et le mastère sont conservés, le niveau d’études est filtré correctement et la demande de frais ne repart pas sur une question déjà résolue. Elle ne démontre pas une compréhension parfaite sur toutes les formulations. Les traces affichent encore une confiance NLU souvent égale à 0,95 même lorsqu’il demande une précision; cette valeur ne permet pas, à elle seule, de mesurer la qualité de compréhension.
