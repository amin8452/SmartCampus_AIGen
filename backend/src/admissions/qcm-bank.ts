// Banque initiale de démonstration : thèmes du catalogue seed.ts, contenus rédigés et non examens officiels.
export const BANKS = {
  "IIT|Cycle Préparatoire aux Études d'Ingénieurs": [
    {
      "prompt": "Quel est le résultat de 3x = 12 ?",
      "options": [
        "x = 36",
        "x = 4",
        "x = 9",
        "x = 3"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Algèbre",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "x = 4"
    },
    {
      "prompt": "Quelle est la dérivée de x² ?",
      "options": [
        "2",
        "2x",
        "x",
        "x³"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Analyse",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "2x"
    },
    {
      "prompt": "Quelles grandeurs sont des unités SI de base ?",
      "options": [
        "mètre",
        "kilogramme",
        "newton",
        "joule"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Physique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "mètre ; kilogramme"
    },
    {
      "prompt": "Quel est le pH d'une solution neutre à 25 °C ?",
      "options": [
        "1",
        "7",
        "0",
        "14"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Chimie",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "7"
    },
    {
      "prompt": "Quelle est la probabilité de deux piles lors de deux lancers indépendants équilibrés ?",
      "options": [
        "1/3",
        "1",
        "1/4",
        "1/2"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Probabilités",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "1/4"
    },
    {
      "prompt": "Quelles fonctions sont continues sur R ?",
      "options": [
        "x²",
        "sin(x)",
        "ln(x)",
        "1/x"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Analyse",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "x² ; sin(x)"
    },
    {
      "prompt": "Un mobile parcourt 120 m en 15 s à vitesse constante. Quelle est sa vitesse ?",
      "options": [
        "15 m/s",
        "8 m/s",
        "120 m/s",
        "0,125 m/s"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Cinématique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "8 m/s"
    },
    {
      "prompt": "Quelles conditions garantissent qu'une matrice carrée est inversible ?",
      "options": [
        "Colonnes dépendantes",
        "Déterminant non nul",
        "Rang maximal",
        "Une ligne nulle"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Algèbre linéaire",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Déterminant non nul ; Rang maximal"
    },
    {
      "prompt": "Une force constante de 10 N déplace un objet de 3 m dans sa direction. Quel travail ?",
      "options": [
        "30 J",
        "3 J",
        "10 J",
        "300 J"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Mécanique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "30 J"
    },
    {
      "prompt": "Quelles opérations conservent l'équivalence d'une équation ?",
      "options": [
        "Multiplier les deux membres par un réel non nul",
        "Ajouter un nombre à un seul membre",
        "Multiplier les deux membres par zéro",
        "Ajouter le même nombre aux deux membres"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Raisonnement algébrique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Multiplier les deux membres par un réel non nul ; Ajouter le même nombre aux deux membres"
    }
  ],
  "IIT|Génie Informatique": [
    {
      "prompt": "Quel mot-clé SQL permet de lire des lignes ?",
      "options": [
        "INSERT",
        "SELECT",
        "DELETE",
        "UPDATE"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Bases de données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "SELECT"
    },
    {
      "prompt": "Quel type de structure suit LIFO ?",
      "options": [
        "Pile",
        "Table de hachage",
        "Arbre binaire",
        "File"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Structures de données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Pile"
    },
    {
      "prompt": "Quelles valeurs sont booléennes en Python ?",
      "options": [
        "True",
        "\"False\"",
        "None",
        "False"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Programmation Python",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "True ; False"
    },
    {
      "prompt": "Quel protocole transporte des pages web chiffrées ?",
      "options": [
        "HTTP",
        "HTTPS",
        "FTP",
        "ARP"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Réseaux",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "HTTPS"
    },
    {
      "prompt": "Quelles propriétés caractérisent une clé primaire relationnelle ?",
      "options": [
        "Doublons autorisés",
        "Non-nullité",
        "Unicité",
        "Valeur obligatoirement textuelle"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Modélisation SQL",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Non-nullité ; Unicité"
    },
    {
      "prompt": "Quelle complexité temporelle a une recherche binaire sur un tableau trié ?",
      "options": [
        "O(2^n)",
        "O(log n)",
        "O(n)",
        "O(n²)"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Algorithmique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "O(log n)"
    },
    {
      "prompt": "Quels mécanismes sont associés à la programmation orientée objet ?",
      "options": [
        "Encapsulation",
        "Indexation SQL",
        "Polymorphisme",
        "Fragmentation IP"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "POO",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Encapsulation ; Polymorphisme"
    },
    {
      "prompt": "Quelles pratiques réduisent la fuite de données en Machine Learning ?",
      "options": [
        "Séparer entraînement et test avant le prétraitement appris",
        "Inclure la cible dans les variables d'entrée",
        "Choisir les hyperparamètres sur le test final",
        "Ajuster le scaler sur l'entraînement seul"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Machine Learning",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Séparer entraînement et test avant le prétraitement appris ; Ajuster le scaler sur l'entraînement seul"
    },
    {
      "prompt": "Deux transactions modifient simultanément le même enregistrement. Que faut-il considérer ?",
      "options": [
        "Couleur du terminal",
        "Nom du fichier HTML",
        "Verrouillage ou contrôle de concurrence",
        "Isolation transactionnelle"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Transactions",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Verrouillage ou contrôle de concurrence ; Isolation transactionnelle"
    },
    {
      "prompt": "Quelle structure permet un parcours en largeur d'un graphe non pondéré ?",
      "options": [
        "Pile",
        "Ensemble sans ordre seul",
        "File FIFO",
        "Registre unique"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Graphes",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "File FIFO"
    }
  ],
  "IIT|Génie Civil": [
    {
      "prompt": "Quel matériau est particulièrement résistant à la compression ?",
      "options": [
        "Laine",
        "Polyéthylène mince",
        "Béton",
        "Papier"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Matériaux",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Béton"
    },
    {
      "prompt": "Quelle unité mesure une contrainte mécanique ?",
      "options": [
        "Litre",
        "Pascal",
        "Watt",
        "Kelvin"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Résistance des matériaux",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Pascal"
    },
    {
      "prompt": "Quels instruments servent au levé topographique ?",
      "options": [
        "Niveau optique",
        "Station totale",
        "Spectrophotomètre",
        "Thermomètre médical"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Topographie",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Niveau optique ; Station totale"
    },
    {
      "prompt": "À quoi sert une fondation ?",
      "options": [
        "Décorer le plafond",
        "Remplacer les poutres",
        "Transmettre les charges au sol",
        "Mesurer le vent"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Structures",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Transmettre les charges au sol"
    },
    {
      "prompt": "Quelles actions sont des charges permanentes ?",
      "options": [
        "Charge de neige variable",
        "Poids propre des poutres",
        "Occupation variable",
        "Poids d'une dalle fixe"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Calcul des structures",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Poids propre des poutres ; Poids d'une dalle fixe"
    },
    {
      "prompt": "Dans le béton armé, quel matériau reprend principalement la traction ?",
      "options": [
        "Sable",
        "Acier",
        "Eau",
        "Ciment seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Béton armé",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Acier"
    },
    {
      "prompt": "Quels paramètres influencent le tassement du sol ?",
      "options": [
        "Charge appliquée",
        "Compressibilité",
        "Nom de l'entreprise",
        "Couleur du plan"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Géotechnique",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Charge appliquée ; Compressibilité"
    },
    {
      "prompt": "Une poutre simplement appuyée de portée L reçoit une charge centrale P. Quel moment maximal ?",
      "options": [
        "PL/4",
        "P/L",
        "PL",
        "PL/2"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Calcul des structures",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "PL/4"
    },
    {
      "prompt": "Quels phénomènes faut-il contrôler pour une structure élancée comprimée ?",
      "options": [
        "Flambement",
        "Orientation du texte",
        "Imperfections géométriques",
        "Teinte du béton"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Stabilité",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Flambement ; Imperfections géométriques"
    },
    {
      "prompt": "Quels éléments sont nécessaires pour dimensionner un réseau d'évacuation gravitaire ?",
      "options": [
        "Couleur des tuyaux",
        "Débit de projet",
        "Pente disponible",
        "Nom du logiciel de dessin"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Hydraulique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Débit de projet ; Pente disponible"
    }
  ],
  "IIT|Génie Industriel": [
    {
      "prompt": "Quel outil représente la séquence temporelle des tâches d'un projet ?",
      "options": [
        "Plan de coupe",
        "Diagramme de Gantt",
        "Carte IP",
        "Arbre syntaxique"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Gestion de projet",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Diagramme de Gantt"
    },
    {
      "prompt": "Que mesure un indicateur de taux de défaut ?",
      "options": [
        "Durée de vacances",
        "Prix d'achat seul",
        "Surface du bâtiment",
        "Proportion de produits non conformes"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Qualité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Proportion de produits non conformes"
    },
    {
      "prompt": "Quelles données servent à analyser un flux de production ?",
      "options": [
        "Couleur des bureaux",
        "Temps de cycle",
        "Quantités produites",
        "Nom des visiteurs"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Production",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Temps de cycle ; Quantités produites"
    },
    {
      "prompt": "Quel concept désigne une ressource limitant le débit d'un processus ?",
      "options": [
        "Goulot d'étranglement",
        "Stock infini",
        "Serveur DNS",
        "Publicité"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Flux",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Goulot d'étranglement"
    },
    {
      "prompt": "Quelles actions font partie de l'amélioration continue ?",
      "options": [
        "Ignorer les anomalies",
        "Changer les mesures sans justification",
        "Mesurer les écarts",
        "Tester des actions correctives"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Qualité",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Mesurer les écarts ; Tester des actions correctives"
    },
    {
      "prompt": "Une ligne produit 120 unités en 4 heures. Quel débit moyen ?",
      "options": [
        "30 unités/h",
        "120 unités/h",
        "4 unités/h",
        "480 unités/h"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Productivité",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "30 unités/h"
    },
    {
      "prompt": "Que permet une maintenance préventive ?",
      "options": [
        "Supprimer tous les contrôles",
        "Réduire le risque de panne",
        "Garantir zéro panne",
        "Augmenter volontairement les défauts"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Maintenance",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Réduire le risque de panne"
    },
    {
      "prompt": "Quels éléments entrent dans le TRS (OEE) ?",
      "options": [
        "Performance",
        "Taux d'imposition",
        "Disponibilité",
        "Qualité"
      ],
      "correctOptions": [
        0,
        2,
        3
      ],
      "criteria": "Performance industrielle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Performance ; Disponibilité ; Qualité"
    },
    {
      "prompt": "Quels critères sont pertinents pour optimiser un planning de production ?",
      "options": [
        "Couleur des équipements",
        "Contraintes de délai",
        "Nombre de caractères des identifiants",
        "Capacité des ressources"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Recherche opérationnelle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Contraintes de délai ; Capacité des ressources"
    },
    {
      "prompt": "Un procédé stable produit 95 pièces conformes sur 100. Quel taux de conformité ?",
      "options": [
        "95 %",
        "100 %",
        "5 %",
        "0,95 %"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Statistiques industrielles",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "95 %"
    }
  ],
  "IIT|Génie Mécanique": [
    {
      "prompt": "Quelle unité SI mesure un couple ?",
      "options": [
        "Pa",
        "N·m",
        "kg/s",
        "W"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Mécanique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "N·m"
    },
    {
      "prompt": "Quel organe transmet un mouvement entre deux arbres via des dents ?",
      "options": [
        "Fusible",
        "Condensateur",
        "Filtre à air",
        "Engrenage"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Conception mécanique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Engrenage"
    },
    {
      "prompt": "Quelles grandeurs sont utilisées en thermodynamique ?",
      "options": [
        "Adresse IP",
        "Pression",
        "Température",
        "Clé primaire"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Thermodynamique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Pression ; Température"
    },
    {
      "prompt": "Quelle grandeur mesure un débit volumique ?",
      "options": [
        "kg·m",
        "N/m",
        "m³/s",
        "J/K"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Mécanique des fluides",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "m³/s"
    },
    {
      "prompt": "Quels efforts internes peuvent exister dans une poutre ?",
      "options": [
        "Fréquence IP",
        "Effort tranchant",
        "Tension électrique seule",
        "Moment fléchissant"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Résistance des matériaux",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Effort tranchant ; Moment fléchissant"
    },
    {
      "prompt": "Un arbre tourne à 10 rad/s avec un couple de 20 N·m. Quelle puissance ?",
      "options": [
        "200 W",
        "30 W",
        "0,5 W",
        "2 W"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Transmission de puissance",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "200 W"
    },
    {
      "prompt": "Quelles mesures réduisent les frottements dans un palier ?",
      "options": [
        "Augmenter les impuretés",
        "Lubrification adaptée",
        "Supprimer tout jeu sans étude",
        "Alignement des arbres"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Tribologie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Lubrification adaptée ; Alignement des arbres"
    },
    {
      "prompt": "Pour un gaz parfait à température constante, si le volume double, la pression absolue devient :",
      "options": [
        "Deux fois plus faible",
        "Identique",
        "Deux fois plus grande",
        "Nulle"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Thermodynamique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Deux fois plus faible"
    },
    {
      "prompt": "Quels paramètres influencent la fatigue d'une pièce ?",
      "options": [
        "Concentrations de contraintes",
        "Couleur de l'écran CAO",
        "Nom du fichier",
        "Amplitude des contraintes cycliques"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Fatigue mécanique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Concentrations de contraintes ; Amplitude des contraintes cycliques"
    },
    {
      "prompt": "Pour une section donnée, que permet d'évaluer le module de Young ?",
      "options": [
        "Vitesse d'un réseau",
        "Relation contrainte-déformation élastique",
        "Température de fusion seule",
        "Débit de pompe"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Mécanique des solides",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Relation contrainte-déformation élastique"
    }
  ],
  "IIT|Génie des Procédés": [
    {
      "prompt": "Quel principe exprime la conservation de la masse ?",
      "options": [
        "Entrées + sorties = zéro toujours",
        "La masse augmente sans apport",
        "Entrées - sorties = accumulation",
        "La masse est égale à la température"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Bilans matière",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Entrées - sorties = accumulation"
    },
    {
      "prompt": "Quel procédé sépare deux liquides par différence de volatilité ?",
      "options": [
        "Filtration solide",
        "Tamisage",
        "Broyage",
        "Distillation"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Opérations unitaires",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Distillation"
    },
    {
      "prompt": "Quelles grandeurs caractérisent un fluide ?",
      "options": [
        "Masse volumique",
        "Adresse IP",
        "Taux d'intérêt",
        "Viscosité"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Mécanique des fluides",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Masse volumique ; Viscosité"
    },
    {
      "prompt": "Quel appareil transfère de la chaleur entre fluides ?",
      "options": [
        "Batterie seule",
        "Commutateur réseau",
        "Échangeur thermique",
        "Tamis"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Thermique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Échangeur thermique"
    },
    {
      "prompt": "Dans un réservoir en régime permanent sans réaction, 10 kg/min entrent. Quel débit massique sort ?",
      "options": [
        "5",
        "10",
        "20 kg/min",
        "0"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Bilans matière",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "10"
    },
    {
      "prompt": "Quels facteurs influencent la vitesse d'une réaction chimique ?",
      "options": [
        "Concentration",
        "Nom du logiciel",
        "Couleur des dossiers",
        "Température"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Cinétique chimique",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Concentration ; Température"
    },
    {
      "prompt": "Quel procédé retire des particules solides d'un liquide via un milieu poreux ?",
      "options": [
        "Filtration",
        "Distillation",
        "Condensation seule",
        "Compression"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Séparation",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Filtration"
    },
    {
      "prompt": "Quelles données sont nécessaires pour un bilan énergétique d'un échangeur ?",
      "options": [
        "Couleur de la tuyauterie",
        "Débits",
        "Enthalpies ou températures et capacités calorifiques",
        "Nom de l'opérateur"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Bilans énergie",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Débits ; Enthalpies ou températures et capacités calorifiques"
    },
    {
      "prompt": "Quelle mesure est essentielle avant de modifier un procédé chimique ?",
      "options": [
        "Augmenter la température sans étude",
        "Désactiver les sécurités",
        "Évaluer risques et conditions de fonctionnement",
        "Ignorer les limites de pression"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Sécurité procédés",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Évaluer risques et conditions de fonctionnement"
    },
    {
      "prompt": "Quelles variables contrôlent typiquement une colonne de distillation ?",
      "options": [
        "Couleur du graphique",
        "Pression",
        "Adresse courriel",
        "Rapport de reflux"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Génie des procédés",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Pression ; Rapport de reflux"
    }
  ],
  "IIT|Licence en Systèmes Électriques Intelligents & Énergies Renouvelables": [
    {
      "prompt": "Quelle loi relie tension, résistance et courant d'une résistance ohmique ?",
      "options": [
        "U = I/R",
        "U = R + I",
        "U = R/I",
        "U = RI"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Circuits",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "U = RI"
    },
    {
      "prompt": "Quelle unité mesure une puissance électrique ?",
      "options": [
        "Watt",
        "Ampère-heure",
        "Farad",
        "Ohm"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Énergie électrique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Watt"
    },
    {
      "prompt": "Quels composants stockent de l'énergie électrique ou magnétique ?",
      "options": [
        "Condensateur",
        "Résistance idéale",
        "Inductance",
        "Interrupteur idéal ouvert"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Électronique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Condensateur ; Inductance"
    },
    {
      "prompt": "Quel dispositif convertit le courant continu en alternatif ?",
      "options": [
        "Onduleur",
        "Thermomètre",
        "Fusible",
        "Redresseur"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Électronique de puissance",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Onduleur"
    },
    {
      "prompt": "Deux résistances de 4 Ω en série donnent :",
      "options": [
        "4 Ω",
        "8 Ω",
        "16 Ω",
        "2 Ω"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Circuits",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "8 Ω"
    },
    {
      "prompt": "Quelles grandeurs sont utiles pour caractériser un panneau photovoltaïque ?",
      "options": [
        "Couleur de la fiche",
        "Adresse MAC",
        "Tension",
        "Courant"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Énergies renouvelables",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Tension ; Courant"
    },
    {
      "prompt": "Quel est le rôle d'un disjoncteur ?",
      "options": [
        "Stocker des données",
        "Couper un circuit en cas de surintensité",
        "Produire un signal radio",
        "Augmenter la tension"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Protection électrique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Couper un circuit en cas de surintensité"
    },
    {
      "prompt": "Un récepteur continu de 48 V consomme 5 A. Quelle puissance électrique absorbée ?",
      "options": [
        "9,6 W",
        "53 W",
        "240 W",
        "480 W"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Bilan énergétique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "240 W"
    },
    {
      "prompt": "Quels facteurs influencent la production photovoltaïque ?",
      "options": [
        "Nom de l'utilisateur",
        "Température des cellules",
        "Nombre de lignes SQL",
        "Irradiance"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Photovoltaïque",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Température des cellules ; Irradiance"
    },
    {
      "prompt": "Quel effet a une rétroaction négative correctement conçue sur un système régulé ?",
      "options": [
        "Augmenter systématiquement l'erreur",
        "Supprimer nécessairement tout retard",
        "Réduire l'écart à la consigne",
        "Annuler toute dynamique"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Automatique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Réduire l'écart à la consigne"
    }
  ],
  "IIT|Licence en Mécatronique & Systèmes Intelligents": [
    {
      "prompt": "Quel dispositif transforme une commande en mouvement physique ?",
      "options": [
        "Actionneur",
        "Routeur seul",
        "Fusible",
        "Table SQL"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Mécatronique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Actionneur"
    },
    {
      "prompt": "Quelles grandeurs un encodeur rotatif peut aider à mesurer ?",
      "options": [
        "Vitesse angulaire",
        "Taux de change",
        "Position angulaire",
        "pH seul"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Capteurs",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Vitesse angulaire ; Position angulaire"
    },
    {
      "prompt": "Quelle unité SI mesure un couple ?",
      "options": [
        "Pa",
        "N·m",
        "kg/s",
        "W"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Mécanique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "N·m"
    },
    {
      "prompt": "Quel organe transmet un mouvement entre deux arbres via des dents ?",
      "options": [
        "Filtre à air",
        "Fusible",
        "Condensateur",
        "Engrenage"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Conception mécanique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Engrenage"
    },
    {
      "prompt": "Quel système ajuste une commande en fonction d'une mesure de sortie ?",
      "options": [
        "Circuit ouvert passif",
        "Commande sans retour",
        "Boucle fermée",
        "Stockage de fichiers"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Automatique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Boucle fermée"
    },
    {
      "prompt": "Quels efforts internes peuvent exister dans une poutre ?",
      "options": [
        "Effort tranchant",
        "Fréquence IP",
        "Tension électrique seule",
        "Moment fléchissant"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Résistance des matériaux",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Effort tranchant ; Moment fléchissant"
    },
    {
      "prompt": "Un arbre tourne à 10 rad/s avec un couple de 20 N·m. Quelle puissance ?",
      "options": [
        "200 W",
        "0,5 W",
        "2 W",
        "30 W"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Transmission de puissance",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "200 W"
    },
    {
      "prompt": "Quels éléments vérifier avant le déploiement d'un robot mobile ?",
      "options": [
        "Limites des capteurs",
        "Arrêt d'urgence et détection d'obstacles",
        "Désactiver tous les contrôles",
        "Ignorer la collision"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Robotique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Limites des capteurs ; Arrêt d'urgence et détection d'obstacles"
    },
    {
      "prompt": "Pour un gaz parfait à température constante, si le volume double, la pression absolue devient :",
      "options": [
        "Identique",
        "Deux fois plus grande",
        "Nulle",
        "Deux fois plus faible"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Thermodynamique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Deux fois plus faible"
    },
    {
      "prompt": "Quels paramètres influencent la fatigue d'une pièce ?",
      "options": [
        "Concentrations de contraintes",
        "Couleur de l'écran CAO",
        "Nom du fichier",
        "Amplitude des contraintes cycliques"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Fatigue mécanique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Concentrations de contraintes ; Amplitude des contraintes cycliques"
    }
  ],
  "IIT|Licence en Réseaux et Cybersécurité": [
    {
      "prompt": "Quel équipement relie des réseaux IP distincts ?",
      "options": [
        "Routeur",
        "Microphone",
        "Écran",
        "Clavier"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Réseaux",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Routeur"
    },
    {
      "prompt": "Quel protocole résout les noms de domaine ?",
      "options": [
        "NTP",
        "DNS",
        "SMTP",
        "FTP"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Protocoles",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "DNS"
    },
    {
      "prompt": "Quelles propriétés constituent la triade CIA ?",
      "options": [
        "Compression",
        "Intégrité",
        "Disponibilité",
        "Confidentialité"
      ],
      "correctOptions": [
        1,
        2,
        3
      ],
      "criteria": "Cybersécurité",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Intégrité ; Disponibilité ; Confidentialité"
    },
    {
      "prompt": "Quel protocole fournit une connexion fiable orientée flux ?",
      "options": [
        "ARP",
        "UDP",
        "ICMP",
        "TCP"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Transport",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "TCP"
    },
    {
      "prompt": "Quels mécanismes améliorent la sécurité d'une authentification ?",
      "options": [
        "Mot de passe partagé public",
        "Désactivation des journaux",
        "MFA",
        "Limitation des tentatives"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Sécurité",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "MFA ; Limitation des tentatives"
    },
    {
      "prompt": "À quoi sert un VLAN ?",
      "options": [
        "Chiffrer automatiquement tous les paquets",
        "Segmenter logiquement un réseau local",
        "Remplacer DNS",
        "Augmenter la taille du disque"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Commutation",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Segmenter logiquement un réseau local"
    },
    {
      "prompt": "Quelles propriétés distingue-t-on pour TLS correctement configuré ?",
      "options": [
        "Authentification du serveur",
        "Garantie absolue contre tous les logiciels malveillants",
        "Chiffrement en transit",
        "Compression obligatoire"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "TLS",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Authentification du serveur ; Chiffrement en transit"
    },
    {
      "prompt": "Quel préfixe IPv4 correspond au masque 255.255.255.0 ?",
      "options": [
        "/24",
        "/32",
        "/16",
        "/8"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Adressage",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "/24"
    },
    {
      "prompt": "Quels contrôles limitent les mouvements latéraux après compromission ?",
      "options": [
        "Réseau plat sans filtrage",
        "Segmentation",
        "Principe du moindre privilège",
        "Compte administrateur partagé"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Défense en profondeur",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Segmentation ; Principe du moindre privilège"
    },
    {
      "prompt": "Quelles données sont pertinentes pour analyser une anomalie réseau ?",
      "options": [
        "Flux horodatés",
        "Journaux d'authentification",
        "Nom de la souris",
        "Couleur du bureau"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Supervision",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Flux horodatés ; Journaux d'authentification"
    }
  ],
  "IIT|Licence en Systèmes Embarqués & IoT": [
    {
      "prompt": "Quel composant exécute un programme dans un système embarqué ?",
      "options": [
        "Résistance",
        "Connecteur",
        "Relais passif seul",
        "Microcontrôleur"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Systèmes embarqués",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Microcontrôleur"
    },
    {
      "prompt": "Quel protocole série synchrone utilise une horloge et une ligne de données partagée ?",
      "options": [
        "I²C",
        "HTTP",
        "FTP",
        "SMTP"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Bus industriels",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "I²C"
    },
    {
      "prompt": "Quels dispositifs mesurent une grandeur physique ?",
      "options": [
        "Capteur de température",
        "Accéléromètre",
        "Fusible",
        "Routeur sans capteur"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Instrumentation",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Capteur de température ; Accéléromètre"
    },
    {
      "prompt": "À quoi sert un GPIO ?",
      "options": [
        "Compresser une vidéo",
        "Créer une table SQL",
        "Lire ou commander des signaux numériques",
        "Convertir du courant alternatif seul"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Microcontrôleurs",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Lire ou commander des signaux numériques"
    },
    {
      "prompt": "Quels mécanismes sont utiles pour traiter un événement asynchrone ?",
      "options": [
        "Interruption",
        "Suppression du code",
        "Blocage infini sans contrôle",
        "File d'événements"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Programmation embarquée",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Interruption ; File d'événements"
    },
    {
      "prompt": "Quel protocole léger utilise un modèle publication/abonnement ?",
      "options": [
        "MQTT",
        "ICMP",
        "ARP",
        "FTP"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "IoT",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "MQTT"
    },
    {
      "prompt": "Pourquoi utiliser un watchdog ?",
      "options": [
        "Redémarrer ou signaler un blocage logiciel",
        "Augmenter la RAM physiquement",
        "Créer une base de données",
        "Supprimer les capteurs"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Fiabilité",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Redémarrer ou signaler un blocage logiciel"
    },
    {
      "prompt": "Quels critères comptent pour une application temps réel ?",
      "options": [
        "Longueur du nom du fichier",
        "Temps de réponse maximal",
        "Respect des échéances",
        "Couleur du boîtier"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Temps réel",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Temps de réponse maximal ; Respect des échéances"
    },
    {
      "prompt": "Un ADC de 10 bits peut représenter combien de niveaux ?",
      "options": [
        "10",
        "100",
        "1024",
        "2048"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Conversion analogique-numérique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "1024"
    },
    {
      "prompt": "Quelles protections sont adaptées à un objet IoT connecté ?",
      "options": [
        "Mises à jour signées",
        "Désactivation du chiffrement",
        "Mot de passe identique public",
        "Authentification des équipements"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Sécurité IoT",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Mises à jour signées ; Authentification des équipements"
    }
  ],
  "IIT|Licence en Big Data et Analyse de Données": [
    {
      "prompt": "Quel langage permet d'interroger une base relationnelle ?",
      "options": [
        "SQL",
        "HTML",
        "CSS",
        "SVG"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "SQL"
    },
    {
      "prompt": "Quel indicateur est la somme des valeurs divisée par leur nombre ?",
      "options": [
        "Étendue",
        "Médiane",
        "Moyenne",
        "Mode"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Statistiques",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Moyenne"
    },
    {
      "prompt": "Quels types de données sont numériques ?",
      "options": [
        "Entiers",
        "Texte libre",
        "Images brutes",
        "Réels"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Analyse de données",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Entiers ; Réels"
    },
    {
      "prompt": "Quel algorithme est utilisé pour un regroupement non supervisé ?",
      "options": [
        "Régression logistique",
        "Régression linéaire",
        "Arbre de classification supervisé",
        "K-means"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Machine Learning",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "K-means"
    },
    {
      "prompt": "Quels traitements peuvent améliorer la qualité d'un jeu de données ?",
      "options": [
        "Supprimer arbitrairement la cible",
        "Traiter les valeurs manquantes",
        "Détecter les doublons",
        "Modifier les résultats pour les rendre favorables"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Préparation des données",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Traiter les valeurs manquantes ; Détecter les doublons"
    },
    {
      "prompt": "Quel agrégat SQL compte des lignes ?",
      "options": [
        "JOIN",
        "COUNT",
        "ORDER BY",
        "WHERE"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "SQL",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "COUNT"
    },
    {
      "prompt": "Quelles mesures évaluent une classification ?",
      "options": [
        "Watts",
        "Rappel",
        "Mètres",
        "Précision"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Évaluation",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Rappel ; Précision"
    },
    {
      "prompt": "Quels traitements évitent la fuite de données ?",
      "options": [
        "Inclure les réponses attendues comme variables",
        "Séparer les jeux avant apprentissage",
        "Apprendre sur le test final",
        "Ajuster le prétraitement sur l'entraînement seul"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Validation ML",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Séparer les jeux avant apprentissage ; Ajuster le prétraitement sur l'entraînement seul"
    },
    {
      "prompt": "Quel schéma décisionnel contient une table de faits reliée à des dimensions ?",
      "options": [
        "Liste chaînée",
        "Topologie bus seule",
        "Étoile",
        "Arbre AVL"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Data warehouse",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Étoile"
    },
    {
      "prompt": "Dans un jeu très déséquilibré, quels indicateurs complètent l'accuracy ?",
      "options": [
        "F1 par classe",
        "Nombre de couleurs du graphique",
        "Rappel de la classe minoritaire",
        "Taille du fichier seul"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Métriques",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "F1 par classe ; Rappel de la classe minoritaire"
    }
  ],
  "IIT|Licence en Génie Logiciel et Système d'Information": [
    {
      "prompt": "Quel outil permet de suivre les versions du code ?",
      "options": [
        "SQL seul",
        "DNS",
        "Git",
        "SMTP"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Génie logiciel",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Git"
    },
    {
      "prompt": "Quel test vérifie une petite unité de code isolée ?",
      "options": [
        "Test de charge uniquement",
        "Test unitaire",
        "Audit financier",
        "Test d'acceptation complet"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Tests logiciels",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Test unitaire"
    },
    {
      "prompt": "Quel mot-clé SQL permet de lire des lignes ?",
      "options": [
        "UPDATE",
        "SELECT",
        "DELETE",
        "INSERT"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Bases de données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "SELECT"
    },
    {
      "prompt": "Quel type de structure suit LIFO ?",
      "options": [
        "File",
        "Arbre binaire",
        "Table de hachage",
        "Pile"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Structures de données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Pile"
    },
    {
      "prompt": "Quelles pratiques améliorent la maintenabilité ?",
      "options": [
        "Secrets dans le code",
        "Séparation des responsabilités",
        "Tests automatisés",
        "Duplication systématique"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Conception logicielle",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Séparation des responsabilités ; Tests automatisés"
    },
    {
      "prompt": "Quelles propriétés caractérisent une clé primaire relationnelle ?",
      "options": [
        "Unicité",
        "Valeur obligatoirement textuelle",
        "Doublons autorisés",
        "Non-nullité"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Modélisation SQL",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Unicité ; Non-nullité"
    },
    {
      "prompt": "Quelle complexité temporelle a une recherche binaire sur un tableau trié ?",
      "options": [
        "O(2^n)",
        "O(n²)",
        "O(log n)",
        "O(n)"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Algorithmique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "O(log n)"
    },
    {
      "prompt": "Quels mécanismes préviennent des régressions lors d'une livraison ?",
      "options": [
        "Intégration continue avec vérifications",
        "Tests de non-régression",
        "Supprimer les tests en échec",
        "Déployer sans contrôle"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Qualité logicielle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Intégration continue avec vérifications ; Tests de non-régression"
    },
    {
      "prompt": "Quelles pratiques réduisent la fuite de données en Machine Learning ?",
      "options": [
        "Ajuster le scaler sur l'entraînement seul",
        "Séparer entraînement et test avant le prétraitement appris",
        "Choisir les hyperparamètres sur le test final",
        "Inclure la cible dans les variables d'entrée"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Machine Learning",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Ajuster le scaler sur l'entraînement seul ; Séparer entraînement et test avant le prétraitement appris"
    },
    {
      "prompt": "Deux transactions modifient simultanément le même enregistrement. Que faut-il considérer ?",
      "options": [
        "Nom du fichier HTML",
        "Couleur du terminal",
        "Isolation transactionnelle",
        "Verrouillage ou contrôle de concurrence"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Transactions",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Isolation transactionnelle ; Verrouillage ou contrôle de concurrence"
    }
  ],
  "IIT|Mastère Industrie V4.0": [
    {
      "prompt": "Que désigne la maintenance prédictive ?",
      "options": [
        "Supprimer la maintenance",
        "Anticiper les défaillances à partir de données",
        "Réparer uniquement après panne",
        "Changer le logo"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Industrie 4.0",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Anticiper les défaillances à partir de données"
    },
    {
      "prompt": "Quels éléments contribuent à une usine connectée ?",
      "options": [
        "Collecte de données de production",
        "Papier sans mesure",
        "Capteurs industriels",
        "Factures non structurées seules"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "IoT industriel",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Collecte de données de production ; Capteurs industriels"
    },
    {
      "prompt": "Quel outil représente la séquence temporelle des tâches d'un projet ?",
      "options": [
        "Arbre syntaxique",
        "Plan de coupe",
        "Carte IP",
        "Diagramme de Gantt"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Gestion de projet",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Diagramme de Gantt"
    },
    {
      "prompt": "Que mesure un indicateur de taux de défaut ?",
      "options": [
        "Surface du bâtiment",
        "Proportion de produits non conformes",
        "Durée de vacances",
        "Prix d'achat seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Qualité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Proportion de produits non conformes"
    },
    {
      "prompt": "Quelles données permettent de suivre l'état d'un moteur ?",
      "options": [
        "Couleur du dossier",
        "Température",
        "Vibrations",
        "Nom de l'opérateur seul"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Maintenance prédictive",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Température ; Vibrations"
    },
    {
      "prompt": "Quelles actions font partie de l'amélioration continue ?",
      "options": [
        "Ignorer les anomalies",
        "Mesurer les écarts",
        "Changer les mesures sans justification",
        "Tester des actions correctives"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Qualité",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Mesurer les écarts ; Tester des actions correctives"
    },
    {
      "prompt": "Une ligne produit 120 unités en 4 heures. Quel débit moyen ?",
      "options": [
        "480 unités/h",
        "120 unités/h",
        "30 unités/h",
        "4 unités/h"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Productivité",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "30 unités/h"
    },
    {
      "prompt": "Quels risques examiner avant de connecter une ligne industrielle ?",
      "options": [
        "Partager publiquement les identifiants",
        "Ignorer la segmentation",
        "Cybersécurité des équipements",
        "Disponibilité des opérations"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Systèmes industriels",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Cybersécurité des équipements ; Disponibilité des opérations"
    },
    {
      "prompt": "Quels éléments entrent dans le TRS (OEE) ?",
      "options": [
        "Qualité",
        "Performance",
        "Taux d'imposition",
        "Disponibilité"
      ],
      "correctOptions": [
        0,
        1,
        3
      ],
      "criteria": "Performance industrielle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Qualité ; Performance ; Disponibilité"
    },
    {
      "prompt": "Quels critères sont pertinents pour optimiser un planning de production ?",
      "options": [
        "Capacité des ressources",
        "Nombre de caractères des identifiants",
        "Couleur des équipements",
        "Contraintes de délai"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Recherche opérationnelle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Capacité des ressources ; Contraintes de délai"
    }
  ],
  "ISA|Architecture": [
    {
      "prompt": "Quelle représentation montre un bâtiment vu de dessus, coupé horizontalement ?",
      "options": [
        "Perspective seule",
        "Coupe verticale",
        "Plan",
        "Élévation"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Dessin architectural",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Plan"
    },
    {
      "prompt": "Quelle échelle signifie 1 cm sur le plan pour 1 m réel ?",
      "options": [
        "1:10",
        "100:1",
        "1:1",
        "1:100"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Dessin technique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "1:100"
    },
    {
      "prompt": "Quelles dimensions contribuent à l'accessibilité d'un espace ?",
      "options": [
        "Espace de manœuvre",
        "Largeur de passage",
        "Nom du fichier",
        "Couleur du crayon"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Accessibilité",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Espace de manœuvre ; Largeur de passage"
    },
    {
      "prompt": "Quel document montre une façade vue orthogonalement ?",
      "options": [
        "Tableau de trésorerie",
        "Élévation",
        "Diagramme réseau",
        "Plan de masse seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Représentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Élévation"
    },
    {
      "prompt": "Quels facteurs influencent le confort thermique d'un bâtiment ?",
      "options": [
        "Couleur du dossier",
        "Orientation solaire",
        "Isolation",
        "Nom de l'architecte"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Physique du bâtiment",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Orientation solaire ; Isolation"
    },
    {
      "prompt": "Quelle opération graphique représente une section verticale ?",
      "options": [
        "Coupe",
        "Plan horizontal",
        "Diagramme financier",
        "Photo aérienne seule"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Géométrie descriptive",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Coupe"
    },
    {
      "prompt": "Quels éléments analyser avant une implantation ?",
      "options": [
        "Format du clavier",
        "Topographie du site",
        "Accès et usages",
        "Nom du logiciel"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Analyse du site",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Topographie du site ; Accès et usages"
    },
    {
      "prompt": "Quelles stratégies passives peuvent réduire les besoins de refroidissement ?",
      "options": [
        "Protections solaires adaptées",
        "Ventilation naturelle lorsque possible",
        "Supprimer systématiquement l'isolation",
        "Vitrages sans contrôle partout"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Architecture bioclimatique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Protections solaires adaptées ; Ventilation naturelle lorsque possible"
    },
    {
      "prompt": "Quel objectif vise une conception universelle ?",
      "options": [
        "Réduire systématiquement les accès",
        "Imposer une seule esthétique",
        "Permettre l'usage au plus grand nombre",
        "Exclure les personnes à mobilité réduite"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Conception inclusive",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Permettre l'usage au plus grand nombre"
    },
    {
      "prompt": "Quelles informations comparer dans deux solutions constructives ?",
      "options": [
        "Nom des fichiers",
        "Coût global et contraintes",
        "Couleur de l'imprimante",
        "Performance et durabilité"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Technologie du bâtiment",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Coût global et contraintes ; Performance et durabilité"
    }
  ],
  "ISB|Licence in Business Administration": [
    {
      "prompt": "Quel terme désigne les recettes issues des ventes ?",
      "options": [
        "Capital social",
        "Chiffre d'affaires",
        "Stock",
        "Dette"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Gestion",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Chiffre d'affaires"
    },
    {
      "prompt": "Quel document présente actifs et passifs à une date donnée ?",
      "options": [
        "Catalogue",
        "Bilan",
        "Planning",
        "Organigramme seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Comptabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Bilan"
    },
    {
      "prompt": "Quelles fonctions relèvent du management ?",
      "options": [
        "Organisation",
        "Soudage",
        "Commutation IP",
        "Planification"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Management",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Organisation ; Planification"
    },
    {
      "prompt": "Que mesure une marge brute commerciale ?",
      "options": [
        "Dette totale",
        "Capital uniquement",
        "Nombre d'employés",
        "Ventes moins coût des marchandises vendues"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Gestion financière",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Ventes moins coût des marchandises vendues"
    },
    {
      "prompt": "Quelles composantes appartiennent à une analyse SWOT ?",
      "options": [
        "Adresse IP",
        "Forces",
        "Menaces",
        "Taux de change obligatoire"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Stratégie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Forces ; Menaces"
    },
    {
      "prompt": "Un produit coûte 80 et est vendu 100. Quelle marge sur prix de vente ?",
      "options": [
        "25 %",
        "125 %",
        "20 %",
        "80 %"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Calcul commercial",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "20 %"
    },
    {
      "prompt": "Quels éléments permettent de suivre un projet ?",
      "options": [
        "Jalons",
        "Nom du logiciel seul",
        "Budget",
        "Couleur du cahier"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Gestion de projet",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Jalons ; Budget"
    },
    {
      "prompt": "Quelles informations examiner avant une décision d'investissement ?",
      "options": [
        "Couleur du logo",
        "Nombre de pages du dossier",
        "Flux futurs estimés",
        "Risque et coût du capital"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Décision financière",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Flux futurs estimés ; Risque et coût du capital"
    },
    {
      "prompt": "Si charges fixes = 1000 et marge unitaire = 20, quel seuil en unités ?",
      "options": [
        "20",
        "200",
        "50",
        "100"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Contrôle de gestion",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "50"
    },
    {
      "prompt": "Quelles actions favorisent une décision organisationnelle fondée sur des faits ?",
      "options": [
        "Écarter les données défavorables",
        "Comparer les alternatives",
        "Définir des indicateurs mesurables",
        "Confondre corrélation et causalité"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Décision managériale",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Comparer les alternatives ; Définir des indicateurs mesurables"
    }
  ],
  "ISB|Licence in Business Intelligence": [
    {
      "prompt": "Quel outil présente des indicateurs de pilotage ?",
      "options": [
        "Tamis",
        "Tableau de bord",
        "Fusible",
        "Compilateur seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Business Intelligence",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Tableau de bord"
    },
    {
      "prompt": "Quelles dimensions servent à analyser des ventes ?",
      "options": [
        "Pression d'un fluide",
        "Date",
        "Tension électrique",
        "Produit"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Analyse multidimensionnelle",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Date ; Produit"
    },
    {
      "prompt": "Quel langage permet d'interroger une base relationnelle ?",
      "options": [
        "SQL",
        "SVG",
        "HTML",
        "CSS"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Données",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "SQL"
    },
    {
      "prompt": "Quel indicateur est la somme des valeurs divisée par leur nombre ?",
      "options": [
        "Mode",
        "Moyenne",
        "Étendue",
        "Médiane"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Statistiques",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Moyenne"
    },
    {
      "prompt": "Que signifie ETL ?",
      "options": [
        "Extraction, transformation, chargement",
        "Évaluation, test, lancement",
        "Émission, transmission, lecture",
        "Écriture, tri, log"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Intégration de données",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Extraction, transformation, chargement"
    },
    {
      "prompt": "Quels traitements peuvent améliorer la qualité d'un jeu de données ?",
      "options": [
        "Modifier les résultats pour les rendre favorables",
        "Traiter les valeurs manquantes",
        "Détecter les doublons",
        "Supprimer arbitrairement la cible"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Préparation des données",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Traiter les valeurs manquantes ; Détecter les doublons"
    },
    {
      "prompt": "Quel agrégat SQL compte des lignes ?",
      "options": [
        "ORDER BY",
        "COUNT",
        "WHERE",
        "JOIN"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "SQL",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "COUNT"
    },
    {
      "prompt": "Quelles pratiques rendent un indicateur décisionnel fiable ?",
      "options": [
        "Contrôles de qualité des sources",
        "Définition métier documentée",
        "Changer la définition sans trace",
        "Exclure des résultats sans justification"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Gouvernance BI",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Contrôles de qualité des sources ; Définition métier documentée"
    },
    {
      "prompt": "Quels traitements évitent la fuite de données ?",
      "options": [
        "Ajuster le prétraitement sur l'entraînement seul",
        "Apprendre sur le test final",
        "Inclure les réponses attendues comme variables",
        "Séparer les jeux avant apprentissage"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Validation ML",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Ajuster le prétraitement sur l'entraînement seul ; Séparer les jeux avant apprentissage"
    },
    {
      "prompt": "Quel schéma décisionnel contient une table de faits reliée à des dimensions ?",
      "options": [
        "Liste chaînée",
        "Topologie bus seule",
        "Arbre AVL",
        "Étoile"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Data warehouse",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Étoile"
    }
  ],
  "ISB|Licence Nationale en Gestion": [
    {
      "prompt": "Quel terme désigne les recettes issues des ventes ?",
      "options": [
        "Stock",
        "Chiffre d'affaires",
        "Dette",
        "Capital social"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Gestion",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Chiffre d'affaires"
    },
    {
      "prompt": "Quel document présente actifs et passifs à une date donnée ?",
      "options": [
        "Catalogue",
        "Bilan",
        "Planning",
        "Organigramme seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Comptabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Bilan"
    },
    {
      "prompt": "Quelles fonctions relèvent du management ?",
      "options": [
        "Organisation",
        "Soudage",
        "Commutation IP",
        "Planification"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Management",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Organisation ; Planification"
    },
    {
      "prompt": "Que mesure une marge brute commerciale ?",
      "options": [
        "Ventes moins coût des marchandises vendues",
        "Dette totale",
        "Nombre d'employés",
        "Capital uniquement"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Gestion financière",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Ventes moins coût des marchandises vendues"
    },
    {
      "prompt": "Quelles composantes appartiennent à une analyse SWOT ?",
      "options": [
        "Forces",
        "Taux de change obligatoire",
        "Menaces",
        "Adresse IP"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Stratégie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Forces ; Menaces"
    },
    {
      "prompt": "Un produit coûte 80 et est vendu 100. Quelle marge sur prix de vente ?",
      "options": [
        "125 %",
        "80 %",
        "25 %",
        "20 %"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Calcul commercial",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "20 %"
    },
    {
      "prompt": "Quels éléments permettent de suivre un projet ?",
      "options": [
        "Jalons",
        "Nom du logiciel seul",
        "Couleur du cahier",
        "Budget"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Gestion de projet",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Jalons ; Budget"
    },
    {
      "prompt": "Quelles informations examiner avant une décision d'investissement ?",
      "options": [
        "Flux futurs estimés",
        "Risque et coût du capital",
        "Nombre de pages du dossier",
        "Couleur du logo"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Décision financière",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Flux futurs estimés ; Risque et coût du capital"
    },
    {
      "prompt": "Si charges fixes = 1000 et marge unitaire = 20, quel seuil en unités ?",
      "options": [
        "100",
        "20",
        "200",
        "50"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Contrôle de gestion",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "50"
    },
    {
      "prompt": "Quelles actions favorisent une décision organisationnelle fondée sur des faits ?",
      "options": [
        "Comparer les alternatives",
        "Définir des indicateurs mesurables",
        "Écarter les données défavorables",
        "Confondre corrélation et causalité"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Décision managériale",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Comparer les alternatives ; Définir des indicateurs mesurables"
    }
  ],
  "ISB|Licence en Sciences Économiques - Business Economics": [
    {
      "prompt": "Que représente l'inflation ?",
      "options": [
        "Baisse d'un seul prix",
        "Augmentation du nombre d'entreprises",
        "Hausse du PIB réel obligatoire",
        "Hausse générale durable des prix"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Macroéconomie",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Hausse générale durable des prix"
    },
    {
      "prompt": "Quelle variable est un prix du travail ?",
      "options": [
        "Salaire",
        "Loyer",
        "Quantité vendue",
        "Taux de change"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Microéconomie",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Salaire"
    },
    {
      "prompt": "Quelles variables sont utilisées pour calculer une recette totale ?",
      "options": [
        "Adresse IP",
        "Prix unitaire",
        "Nom du vendeur",
        "Quantité vendue"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Microéconomie",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Prix unitaire ; Quantité vendue"
    },
    {
      "prompt": "Quel coût représente la meilleure alternative abandonnée ?",
      "options": [
        "Coût d'opportunité",
        "Salaire brut",
        "Coût irrécupérable uniquement",
        "TVA"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Choix économique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Coût d'opportunité"
    },
    {
      "prompt": "Toutes choses égales, une hausse de prix d'un bien ordinaire tend à :",
      "options": [
        "Annuler la monnaie",
        "Réduire sa quantité demandée",
        "Doubler l'offre",
        "Augmenter systématiquement la demande"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Demande",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Réduire sa quantité demandée"
    },
    {
      "prompt": "Quels indicateurs caractérisent une économie ?",
      "options": [
        "Taux de chômage",
        "PIB réel",
        "Couleur du logo national",
        "Nombre de pages web"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Macroéconomie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Taux de chômage ; PIB réel"
    },
    {
      "prompt": "Une quantité demandée baisse de 10 % après une hausse de prix de 5 %. Élasticité approximative ?",
      "options": [
        "0",
        "-2",
        "2",
        "-0,5"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Élasticité",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "-2"
    },
    {
      "prompt": "Quels facteurs peuvent déplacer la courbe de demande d'un bien ?",
      "options": [
        "Prix du bien lui-même seul",
        "Nom de la courbe",
        "Préférences",
        "Revenu des consommateurs"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Analyse économique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Préférences ; Revenu des consommateurs"
    },
    {
      "prompt": "Quel phénomène illustre une externalité négative ?",
      "options": [
        "Vente sans effet externe",
        "Pollution imposant un coût à des tiers",
        "Paiement du salaire",
        "Épargne personnelle seule"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Économie publique",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Pollution imposant un coût à des tiers"
    },
    {
      "prompt": "Quelles précautions s'imposent pour interpréter une corrélation économique ?",
      "options": [
        "Supposer toujours la causalité",
        "Examiner les facteurs confondants",
        "Ignorer la période",
        "Tester les hypothèses causales"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Économétrie",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Examiner les facteurs confondants ; Tester les hypothèses causales"
    }
  ],
  "ISB|Licence en Sciences Économiques - Transport et Logistique": [
    {
      "prompt": "Que signifie un stock de sécurité ?",
      "options": [
        "Stock périmé obligatoire",
        "Frais bancaires",
        "Profit net",
        "Réserve face aux incertitudes"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Gestion des stocks",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Réserve face aux incertitudes"
    },
    {
      "prompt": "Quel document accompagne souvent une expédition pour décrire les colis ?",
      "options": [
        "Plan marketing",
        "Bilan fiscal",
        "Liste de colisage",
        "Contrat de travail"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Transport",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Liste de colisage"
    },
    {
      "prompt": "Quelles données aident à planifier une livraison ?",
      "options": [
        "Délai",
        "Couleur du bureau",
        "Nom du tableur",
        "Quantité"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Logistique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Délai ; Quantité"
    },
    {
      "prompt": "Quel indicateur suit le respect de la date promise ?",
      "options": [
        "Nombre de salariés",
        "Taux d'inflation",
        "Taux de livraison à temps",
        "Marge brute seule"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Performance logistique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Taux de livraison à temps"
    },
    {
      "prompt": "Quels coûts interviennent dans la gestion des stocks ?",
      "options": [
        "Couleur de l'emballage seule",
        "Commande",
        "Nom de l'entrepôt",
        "Possession"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Stocks",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Commande ; Possession"
    },
    {
      "prompt": "Demande de 20 unités/jour, délai de 5 jours, sans stock de sécurité. Point de commande ?",
      "options": [
        "100",
        "20",
        "4",
        "25"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Approvisionnement",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "100"
    },
    {
      "prompt": "Quelle méthode fait sortir les articles les plus anciens en premier ?",
      "options": [
        "SWOT",
        "LIFO",
        "DNS",
        "FIFO"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Entrepôt",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "FIFO"
    },
    {
      "prompt": "Quels critères comparer pour un choix de mode de transport ?",
      "options": [
        "Nom du chauffeur seul",
        "Couleur du véhicule",
        "Délai et fiabilité",
        "Coût total"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Transport",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Délai et fiabilité ; Coût total"
    },
    {
      "prompt": "Quel risque le phénomène de bullwhip décrit-il ?",
      "options": [
        "Hausse certaine du profit",
        "Amplification de la variabilité de demande vers l'amont",
        "Disparition des stocks",
        "Annulation des délais"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Supply chain",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Amplification de la variabilité de demande vers l'amont"
    },
    {
      "prompt": "Quelles actions réduisent les ruptures sans gonfler aveuglément le stock ?",
      "options": [
        "Améliorer les prévisions",
        "Commander toujours au hasard",
        "Suivre les délais fournisseurs",
        "Ignorer la variabilité"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Pilotage logistique",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Améliorer les prévisions ; Suivre les délais fournisseurs"
    }
  ],
  "ISB|Licence Nationale en Droit des Affaires": [
    {
      "prompt": "Quel instrument formalise un accord entre parties ?",
      "options": [
        "Bilan technique",
        "Contrat",
        "Diagramme de Gantt",
        "Adresse IP"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Droit des contrats",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Contrat"
    },
    {
      "prompt": "Que désigne une personne morale ?",
      "options": [
        "Une dette",
        "Un document papier",
        "Entité dotée de personnalité juridique",
        "Tout mineur"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Droit des personnes",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Entité dotée de personnalité juridique"
    },
    {
      "prompt": "Quels éléments sont utiles pour analyser un cas juridique ?",
      "options": [
        "Faits pertinents",
        "Règles applicables",
        "Couleur des documents",
        "Nom de l'imprimante"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Méthodologie juridique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Faits pertinents ; Règles applicables"
    },
    {
      "prompt": "Quel document peut établir les règles internes d'une société ?",
      "options": [
        "Facture de carburant",
        "Plan de câblage",
        "Statuts",
        "Relevé météo"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Droit des sociétés",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Statuts"
    },
    {
      "prompt": "Quelles précautions prendre avant d'interpréter un contrat ?",
      "options": [
        "Lire les clauses pertinentes",
        "Présumer toutes les clauses valides partout",
        "Identifier le droit applicable",
        "Ignorer les parties"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Analyse contractuelle",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Lire les clauses pertinentes ; Identifier le droit applicable"
    },
    {
      "prompt": "Quel rôle joue une clause de confidentialité ?",
      "options": [
        "Fixer un taux de change",
        "Créer automatiquement un brevet",
        "Encadrer la divulgation d'informations",
        "Supprimer toute responsabilité"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Droit des affaires",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Encadrer la divulgation d'informations"
    },
    {
      "prompt": "Quels documents sont pertinents pour un litige commercial ?",
      "options": [
        "Preuves des échanges",
        "Contrat signé",
        "Plan météo",
        "Couleur du bureau"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Preuve",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Preuves des échanges ; Contrat signé"
    },
    {
      "prompt": "Quelles étapes structurent un raisonnement juridique ?",
      "options": [
        "Invention d'une juridiction",
        "Conclusion sans source",
        "Qualification des faits",
        "Application d'une règle vérifiée"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Méthodologie",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Qualification des faits ; Application d'une règle vérifiée"
    },
    {
      "prompt": "Avant d'affirmer qu'une clause est valable, que faut-il vérifier ?",
      "options": [
        "Couleur du texte",
        "Avis d'un chatbot seul",
        "Droit applicable et règles impératives",
        "Uniquement son titre"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Droit contractuel",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Droit applicable et règles impératives"
    },
    {
      "prompt": "Quels risques examiner dans une opération de reprise d'entreprise ?",
      "options": [
        "Nom du dossier seul",
        "Police du document",
        "Engagements contractuels",
        "Contentieux et passifs éventuels"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Droit des affaires",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Engagements contractuels ; Contentieux et passifs éventuels"
    }
  ],
  "ISB|Mastère en Marketing Digital": [
    {
      "prompt": "Quel concept désigne un groupe de consommateurs aux besoins similaires ?",
      "options": [
        "Bilan",
        "Segment",
        "Dette",
        "Passif"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Segmentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Segment"
    },
    {
      "prompt": "Que mesure le taux de conversion d'un site ?",
      "options": [
        "Part des visiteurs réalisant l'action ciblée",
        "Nombre de serveurs",
        "Coût salarial",
        "Nombre d'images"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Marketing digital",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Part des visiteurs réalisant l'action ciblée"
    },
    {
      "prompt": "Quels éléments appartiennent au marketing mix classique ?",
      "options": [
        "Produit",
        "Distribution",
        "Dette",
        "Prix"
      ],
      "correctOptions": [
        0,
        1,
        3
      ],
      "criteria": "Marketing mix",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Produit ; Distribution ; Prix"
    },
    {
      "prompt": "Que signifie SEO ?",
      "options": [
        "Gestion des dettes",
        "Optimisation pour les moteurs de recherche",
        "Stockage de fichiers",
        "Transport maritime"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Acquisition digitale",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Optimisation pour les moteurs de recherche"
    },
    {
      "prompt": "Quelles métriques sont pertinentes pour une campagne publicitaire ?",
      "options": [
        "Coût par acquisition",
        "Adresse du salarié",
        "Couleur du clavier",
        "CTR"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Performance marketing",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Coût par acquisition ; CTR"
    },
    {
      "prompt": "Une campagne reçoit 1000 impressions et 50 clics. CTR ?",
      "options": [
        "20 %",
        "5 %",
        "50 %",
        "0,5 %"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Marketing analytique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "5 %"
    },
    {
      "prompt": "Quels éléments caractérisent un persona utile ?",
      "options": [
        "Besoins",
        "Adresse privée exacte",
        "Comportements et motivations",
        "Mot de passe personnel"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Connaissance client",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Besoins ; Comportements et motivations"
    },
    {
      "prompt": "Quels contrôles sont nécessaires pour un test A/B valide ?",
      "options": [
        "Modifier le critère après lecture",
        "Indicateur défini à l'avance",
        "Répartition comparable des audiences",
        "Arrêter dès le premier clic"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Expérimentation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Indicateur défini à l'avance ; Répartition comparable des audiences"
    },
    {
      "prompt": "Coût campagne 200, 20 acquisitions. Quel CPA ?",
      "options": [
        "10",
        "4000",
        "4",
        "20"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Acquisition",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "10"
    },
    {
      "prompt": "Quelles pratiques améliorent la mesure d'une stratégie multicanale ?",
      "options": [
        "Définir les événements de conversion",
        "Ignorer les limites d'attribution",
        "Comparer les coûts et résultats par canal",
        "Additionner sans dédoublonner tous les clients"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Attribution",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Définir les événements de conversion ; Comparer les coûts et résultats par canal"
    }
  ],
  "ISB|Master in Business Administration (MBA)": [
    {
      "prompt": "Quel terme désigne les recettes issues des ventes ?",
      "options": [
        "Chiffre d'affaires",
        "Dette",
        "Stock",
        "Capital social"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Gestion",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Chiffre d'affaires"
    },
    {
      "prompt": "Quel document présente actifs et passifs à une date donnée ?",
      "options": [
        "Planning",
        "Bilan",
        "Catalogue",
        "Organigramme seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Comptabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Bilan"
    },
    {
      "prompt": "Quelles fonctions relèvent du management ?",
      "options": [
        "Soudage",
        "Planification",
        "Organisation",
        "Commutation IP"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Management",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Planification ; Organisation"
    },
    {
      "prompt": "Que mesure une marge brute commerciale ?",
      "options": [
        "Ventes moins coût des marchandises vendues",
        "Nombre d'employés",
        "Dette totale",
        "Capital uniquement"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Gestion financière",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Ventes moins coût des marchandises vendues"
    },
    {
      "prompt": "Quelles composantes appartiennent à une analyse SWOT ?",
      "options": [
        "Taux de change obligatoire",
        "Menaces",
        "Forces",
        "Adresse IP"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Stratégie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Menaces ; Forces"
    },
    {
      "prompt": "Un produit coûte 80 et est vendu 100. Quelle marge sur prix de vente ?",
      "options": [
        "80 %",
        "20 %",
        "25 %",
        "125 %"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Calcul commercial",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "20 %"
    },
    {
      "prompt": "Quels éléments permettent de suivre un projet ?",
      "options": [
        "Budget",
        "Couleur du cahier",
        "Nom du logiciel seul",
        "Jalons"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Gestion de projet",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Budget ; Jalons"
    },
    {
      "prompt": "Quelles informations examiner avant une décision d'investissement ?",
      "options": [
        "Flux futurs estimés",
        "Risque et coût du capital",
        "Nombre de pages du dossier",
        "Couleur du logo"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Décision financière",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Flux futurs estimés ; Risque et coût du capital"
    },
    {
      "prompt": "Si charges fixes = 1000 et marge unitaire = 20, quel seuil en unités ?",
      "options": [
        "20",
        "200",
        "100",
        "50"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Contrôle de gestion",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "50"
    },
    {
      "prompt": "Quelles actions favorisent une décision organisationnelle fondée sur des faits ?",
      "options": [
        "Écarter les données défavorables",
        "Définir des indicateurs mesurables",
        "Confondre corrélation et causalité",
        "Comparer les alternatives"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Décision managériale",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Définir des indicateurs mesurables ; Comparer les alternatives"
    }
  ],
  "ISB|Mastère en Comptabilité": [
    {
      "prompt": "Quel document présente les produits et charges d'une période ?",
      "options": [
        "Bon de livraison",
        "Bilan seul",
        "Organigramme",
        "Compte de résultat"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Comptabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Compte de résultat"
    },
    {
      "prompt": "Quel principe relie total actif et total passif du bilan ?",
      "options": [
        "Équilibre comptable",
        "Vitesse de réseau",
        "Rotation des employés",
        "Taux de clic"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Comptabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Équilibre comptable"
    },
    {
      "prompt": "Quels postes sont typiquement des actifs ?",
      "options": [
        "Capital social",
        "Créances clients",
        "Dettes fournisseurs",
        "Immobilisations"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Bilan",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Créances clients ; Immobilisations"
    },
    {
      "prompt": "Que représente un amortissement comptable ?",
      "options": [
        "Paiement intégral d'un emprunt",
        "Hausse du prix de vente",
        "Annulation automatique d'une dette",
        "Répartition du montant amortissable sur la durée d'utilité"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Immobilisations",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Répartition du montant amortissable sur la durée d'utilité"
    },
    {
      "prompt": "Quels contrôles contribuent à fiabiliser des comptes ?",
      "options": [
        "Justification des soldes",
        "Rapprochement bancaire",
        "Suppression des pièces",
        "Écritures sans validation"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Contrôle comptable",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Justification des soldes ; Rapprochement bancaire"
    },
    {
      "prompt": "Produits 1000, charges 750. Résultat avant autres éléments ?",
      "options": [
        "750",
        "1750",
        "250",
        "1000"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Résultat",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "250"
    },
    {
      "prompt": "Quels éléments expliquent un écart résultat-trésorerie ?",
      "options": [
        "Nom du comptable",
        "Créances non encaissées",
        "Amortissements",
        "Couleur du journal"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Flux de trésorerie",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Créances non encaissées ; Amortissements"
    },
    {
      "prompt": "Quels éléments vérifier lors d'une clôture comptable ?",
      "options": [
        "Modifier les soldes sans preuve",
        "Supprimer les dettes",
        "Justification des provisions",
        "Rattachement à la bonne période"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Clôture",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Justification des provisions ; Rattachement à la bonne période"
    },
    {
      "prompt": "Quel effet a un amortissement de 100, toutes choses égales, sur le résultat avant impôts ?",
      "options": [
        "Baisse de 100",
        "Baisse de 1000",
        "Hausse de 100",
        "Aucun effet"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Comptabilité avancée",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Baisse de 100"
    },
    {
      "prompt": "Quels indices peuvent révéler une anomalie comptable ?",
      "options": [
        "Couleur du logiciel",
        "Nom du dossier seul",
        "Écritures inhabituelles non justifiées",
        "Écarts de rapprochement"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Contrôle",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Écritures inhabituelles non justifiées ; Écarts de rapprochement"
    }
  ],
  "ISB|Mastère Finance d'Entreprise et Ingénierie Financière": [
    {
      "prompt": "Quelle grandeur exprime la valeur actuelle d'un flux futur ?",
      "options": [
        "Prix historique seul",
        "Stock de sécurité",
        "Valeur actualisée",
        "Taux de clic"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Finance",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Valeur actualisée"
    },
    {
      "prompt": "Que désigne la liquidité d'un actif ?",
      "options": [
        "Facilité de conversion en trésorerie",
        "Couleur de l'actif",
        "Temps de fabrication seul",
        "Nombre de salariés"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Finance de marché",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Facilité de conversion en trésorerie"
    },
    {
      "prompt": "Quels éléments constituent généralement un passif financier ?",
      "options": [
        "Créance client",
        "Emprunt bancaire",
        "Dette obligataire",
        "Stock"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Bilan",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Emprunt bancaire ; Dette obligataire"
    },
    {
      "prompt": "Quel rapport mesure un rendement relatif au capital investi ?",
      "options": [
        "DNS",
        "CTR",
        "FIFO",
        "ROI"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Rentabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "ROI"
    },
    {
      "prompt": "Quels facteurs influencent la valeur actuelle nette ?",
      "options": [
        "Nom du fichier",
        "Flux futurs",
        "Taux d'actualisation",
        "Couleur de l'écran"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Investissement",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Flux futurs ; Taux d'actualisation"
    },
    {
      "prompt": "Un flux de 110 dans un an est actualisé à 10 %. Valeur actuelle ?",
      "options": [
        "100",
        "90",
        "121",
        "110"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Actualisation",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "100"
    },
    {
      "prompt": "Que permet en général la diversification ?",
      "options": [
        "Éliminer tout risque systématique",
        "Garantir le rendement",
        "Supprimer les frais",
        "Réduire le risque spécifique"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Gestion de portefeuille",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Réduire le risque spécifique"
    },
    {
      "prompt": "Quels éléments entrent dans le coût moyen pondéré du capital ?",
      "options": [
        "Taux de clic",
        "Coût des capitaux propres",
        "Nombre de clients",
        "Coût de la dette pondéré"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Finance d'entreprise",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Coût des capitaux propres ; Coût de la dette pondéré"
    },
    {
      "prompt": "Quel projet crée de la valeur selon le critère VAN, toutes choses égales ?",
      "options": [
        "Flux total toujours nul",
        "VAN positive",
        "VAN négative",
        "Coût sans bénéfice"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Évaluation",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "VAN positive"
    },
    {
      "prompt": "Quelles hypothèses tester dans une analyse de sensibilité financière ?",
      "options": [
        "Croissance des flux",
        "Nom du projet seul",
        "Couleur des graphiques",
        "Taux d'actualisation"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Risque financier",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Croissance des flux ; Taux d'actualisation"
    }
  ],
  "ISB|Master of Science (MSc) in Digital Marketing": [
    {
      "prompt": "Quel concept désigne un groupe de consommateurs aux besoins similaires ?",
      "options": [
        "Bilan",
        "Segment",
        "Dette",
        "Passif"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Segmentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Segment"
    },
    {
      "prompt": "Que mesure le taux de conversion d'un site ?",
      "options": [
        "Nombre d'images",
        "Coût salarial",
        "Nombre de serveurs",
        "Part des visiteurs réalisant l'action ciblée"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Marketing digital",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Part des visiteurs réalisant l'action ciblée"
    },
    {
      "prompt": "Quels éléments appartiennent au marketing mix classique ?",
      "options": [
        "Prix",
        "Produit",
        "Dette",
        "Distribution"
      ],
      "correctOptions": [
        0,
        1,
        3
      ],
      "criteria": "Marketing mix",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Prix ; Produit ; Distribution"
    },
    {
      "prompt": "Que signifie SEO ?",
      "options": [
        "Gestion des dettes",
        "Stockage de fichiers",
        "Optimisation pour les moteurs de recherche",
        "Transport maritime"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Acquisition digitale",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Optimisation pour les moteurs de recherche"
    },
    {
      "prompt": "Quelles métriques sont pertinentes pour une campagne publicitaire ?",
      "options": [
        "Couleur du clavier",
        "Adresse du salarié",
        "CTR",
        "Coût par acquisition"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Performance marketing",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "CTR ; Coût par acquisition"
    },
    {
      "prompt": "Une campagne reçoit 1000 impressions et 50 clics. CTR ?",
      "options": [
        "50 %",
        "20 %",
        "0,5 %",
        "5 %"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Marketing analytique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "5 %"
    },
    {
      "prompt": "Quels éléments caractérisent un persona utile ?",
      "options": [
        "Mot de passe personnel",
        "Comportements et motivations",
        "Adresse privée exacte",
        "Besoins"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Connaissance client",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Comportements et motivations ; Besoins"
    },
    {
      "prompt": "Quels contrôles sont nécessaires pour un test A/B valide ?",
      "options": [
        "Arrêter dès le premier clic",
        "Indicateur défini à l'avance",
        "Modifier le critère après lecture",
        "Répartition comparable des audiences"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Expérimentation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Indicateur défini à l'avance ; Répartition comparable des audiences"
    },
    {
      "prompt": "Coût campagne 200, 20 acquisitions. Quel CPA ?",
      "options": [
        "4000",
        "20",
        "10",
        "4"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Acquisition",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "10"
    },
    {
      "prompt": "Quelles pratiques améliorent la mesure d'une stratégie multicanale ?",
      "options": [
        "Additionner sans dédoublonner tous les clients",
        "Définir les événements de conversion",
        "Comparer les coûts et résultats par canal",
        "Ignorer les limites d'attribution"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Attribution",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Définir les événements de conversion ; Comparer les coûts et résultats par canal"
    }
  ],
  "ISB|Master of Science (MSc) in Finance": [
    {
      "prompt": "Quelle grandeur exprime la valeur actuelle d'un flux futur ?",
      "options": [
        "Stock de sécurité",
        "Valeur actualisée",
        "Taux de clic",
        "Prix historique seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Finance",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Valeur actualisée"
    },
    {
      "prompt": "Que désigne la liquidité d'un actif ?",
      "options": [
        "Nombre de salariés",
        "Couleur de l'actif",
        "Temps de fabrication seul",
        "Facilité de conversion en trésorerie"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Finance de marché",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Facilité de conversion en trésorerie"
    },
    {
      "prompt": "Quels éléments constituent généralement un passif financier ?",
      "options": [
        "Dette obligataire",
        "Créance client",
        "Emprunt bancaire",
        "Stock"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Bilan",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Dette obligataire ; Emprunt bancaire"
    },
    {
      "prompt": "Quel rapport mesure un rendement relatif au capital investi ?",
      "options": [
        "CTR",
        "DNS",
        "FIFO",
        "ROI"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Rentabilité",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "ROI"
    },
    {
      "prompt": "Quels facteurs influencent la valeur actuelle nette ?",
      "options": [
        "Taux d'actualisation",
        "Flux futurs",
        "Nom du fichier",
        "Couleur de l'écran"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Investissement",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Taux d'actualisation ; Flux futurs"
    },
    {
      "prompt": "Un flux de 110 dans un an est actualisé à 10 %. Valeur actuelle ?",
      "options": [
        "110",
        "90",
        "121",
        "100"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Actualisation",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "100"
    },
    {
      "prompt": "Que permet en général la diversification ?",
      "options": [
        "Réduire le risque spécifique",
        "Éliminer tout risque systématique",
        "Supprimer les frais",
        "Garantir le rendement"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Gestion de portefeuille",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Réduire le risque spécifique"
    },
    {
      "prompt": "Quels éléments entrent dans le coût moyen pondéré du capital ?",
      "options": [
        "Coût des capitaux propres",
        "Coût de la dette pondéré",
        "Taux de clic",
        "Nombre de clients"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Finance d'entreprise",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Coût des capitaux propres ; Coût de la dette pondéré"
    },
    {
      "prompt": "Quel projet crée de la valeur selon le critère VAN, toutes choses égales ?",
      "options": [
        "Flux total toujours nul",
        "VAN négative",
        "Coût sans bénéfice",
        "VAN positive"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Évaluation",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "VAN positive"
    },
    {
      "prompt": "Quelles hypothèses tester dans une analyse de sensibilité financière ?",
      "options": [
        "Couleur des graphiques",
        "Taux d'actualisation",
        "Croissance des flux",
        "Nom du projet seul"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Risque financier",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Taux d'actualisation ; Croissance des flux"
    }
  ],
  "ISB|Master in Business Law": [
    {
      "prompt": "Quel instrument formalise un accord entre parties ?",
      "options": [
        "Adresse IP",
        "Diagramme de Gantt",
        "Bilan technique",
        "Contrat"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Droit des contrats",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Contrat"
    },
    {
      "prompt": "Que désigne une personne morale ?",
      "options": [
        "Entité dotée de personnalité juridique",
        "Une dette",
        "Un document papier",
        "Tout mineur"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Droit des personnes",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Entité dotée de personnalité juridique"
    },
    {
      "prompt": "Quels éléments sont utiles pour analyser un cas juridique ?",
      "options": [
        "Règles applicables",
        "Nom de l'imprimante",
        "Faits pertinents",
        "Couleur des documents"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Méthodologie juridique",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Règles applicables ; Faits pertinents"
    },
    {
      "prompt": "Quel document peut établir les règles internes d'une société ?",
      "options": [
        "Facture de carburant",
        "Statuts",
        "Plan de câblage",
        "Relevé météo"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Droit des sociétés",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Statuts"
    },
    {
      "prompt": "Quelles précautions prendre avant d'interpréter un contrat ?",
      "options": [
        "Ignorer les parties",
        "Présumer toutes les clauses valides partout",
        "Identifier le droit applicable",
        "Lire les clauses pertinentes"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Analyse contractuelle",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Identifier le droit applicable ; Lire les clauses pertinentes"
    },
    {
      "prompt": "Quel rôle joue une clause de confidentialité ?",
      "options": [
        "Créer automatiquement un brevet",
        "Encadrer la divulgation d'informations",
        "Supprimer toute responsabilité",
        "Fixer un taux de change"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Droit des affaires",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Encadrer la divulgation d'informations"
    },
    {
      "prompt": "Quels documents sont pertinents pour un litige commercial ?",
      "options": [
        "Couleur du bureau",
        "Preuves des échanges",
        "Contrat signé",
        "Plan météo"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Preuve",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Preuves des échanges ; Contrat signé"
    },
    {
      "prompt": "Quelles étapes structurent un raisonnement juridique ?",
      "options": [
        "Invention d'une juridiction",
        "Qualification des faits",
        "Application d'une règle vérifiée",
        "Conclusion sans source"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Méthodologie",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Qualification des faits ; Application d'une règle vérifiée"
    },
    {
      "prompt": "Avant d'affirmer qu'une clause est valable, que faut-il vérifier ?",
      "options": [
        "Uniquement son titre",
        "Couleur du texte",
        "Avis d'un chatbot seul",
        "Droit applicable et règles impératives"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Droit contractuel",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Droit applicable et règles impératives"
    },
    {
      "prompt": "Quels risques examiner dans une opération de reprise d'entreprise ?",
      "options": [
        "Police du document",
        "Contentieux et passifs éventuels",
        "Engagements contractuels",
        "Nom du dossier seul"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Droit des affaires",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Contentieux et passifs éventuels ; Engagements contractuels"
    }
  ],
  "ISB|Marketing des Produits et Services de Santé": [
    {
      "prompt": "Quel principe est central dans la communication de produits de santé ?",
      "options": [
        "Omission des limites",
        "Information exacte et vérifiable",
        "Témoignage obligatoire",
        "Promesse de guérison sans preuve"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Marketing de la santé",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Information exacte et vérifiable"
    },
    {
      "prompt": "Quelles données sont utiles pour identifier les besoins d'un service de santé ?",
      "options": [
        "Attentes des usagers",
        "Dossiers médicaux non autorisés",
        "Mots de passe des patients",
        "Accessibilité du service"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Étude des besoins",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Attentes des usagers ; Accessibilité du service"
    },
    {
      "prompt": "Quel concept désigne un groupe de consommateurs aux besoins similaires ?",
      "options": [
        "Dette",
        "Bilan",
        "Segment",
        "Passif"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Segmentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Segment"
    },
    {
      "prompt": "Que mesure le taux de conversion d'un site ?",
      "options": [
        "Nombre de serveurs",
        "Part des visiteurs réalisant l'action ciblée",
        "Nombre d'images",
        "Coût salarial"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Marketing digital",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Part des visiteurs réalisant l'action ciblée"
    },
    {
      "prompt": "Quels indicateurs peuvent évaluer l'expérience d'un service de santé ?",
      "options": [
        "Délai d'accès",
        "Couleur du logo seule",
        "Nombre de promesses non prouvées",
        "Satisfaction des usagers"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Qualité de service",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Délai d'accès ; Satisfaction des usagers"
    },
    {
      "prompt": "Quelles métriques sont pertinentes pour une campagne publicitaire ?",
      "options": [
        "Adresse du salarié",
        "CTR",
        "Couleur du clavier",
        "Coût par acquisition"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Performance marketing",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "CTR ; Coût par acquisition"
    },
    {
      "prompt": "Une campagne reçoit 1000 impressions et 50 clics. CTR ?",
      "options": [
        "5 %",
        "50 %",
        "0,5 %",
        "20 %"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Marketing analytique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "5 %"
    },
    {
      "prompt": "Avant de promouvoir un produit de santé, que faut-il vérifier ?",
      "options": [
        "Cadre réglementaire applicable",
        "Utiliser toute promesse virale",
        "Ignorer les contre-indications pertinentes",
        "Preuves des allégations"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Communication responsable",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Cadre réglementaire applicable ; Preuves des allégations"
    },
    {
      "prompt": "Quels contrôles sont nécessaires pour un test A/B valide ?",
      "options": [
        "Indicateur défini à l'avance",
        "Répartition comparable des audiences",
        "Modifier le critère après lecture",
        "Arrêter dès le premier clic"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Expérimentation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Indicateur défini à l'avance ; Répartition comparable des audiences"
    },
    {
      "prompt": "Coût campagne 200, 20 acquisitions. Quel CPA ?",
      "options": [
        "10",
        "20",
        "4",
        "4000"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Acquisition",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "10"
    }
  ],
  "ISB|Marketing : Distribution et Relation Client": [
    {
      "prompt": "Que signifie CRM ?",
      "options": [
        "Calcul de résistance mécanique",
        "Gestion de la relation client",
        "Gestion du réseau électrique",
        "Compte de résultat mensuel"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Relation client",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Gestion de la relation client"
    },
    {
      "prompt": "Quel indicateur mesure la rotation d'un stock ?",
      "options": [
        "Nombre de clics seul",
        "Taux d'intérêt",
        "Durée du contrat",
        "Coût des ventes rapporté au stock moyen"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Distribution",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Coût des ventes rapporté au stock moyen"
    },
    {
      "prompt": "Quel concept désigne un groupe de consommateurs aux besoins similaires ?",
      "options": [
        "Segment",
        "Passif",
        "Bilan",
        "Dette"
      ],
      "correctOptions": [
        0
      ],
      "criteria": "Segmentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Segment"
    },
    {
      "prompt": "Que mesure le taux de conversion d'un site ?",
      "options": [
        "Nombre d'images",
        "Nombre de serveurs",
        "Coût salarial",
        "Part des visiteurs réalisant l'action ciblée"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Marketing digital",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Part des visiteurs réalisant l'action ciblée"
    },
    {
      "prompt": "Quelles informations améliorent le choix d'un canal de distribution ?",
      "options": [
        "Couleur du siège social",
        "Nom du vendeur seul",
        "Coût de distribution",
        "Préférences des clients"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Canaux de distribution",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Coût de distribution ; Préférences des clients"
    },
    {
      "prompt": "Quelles métriques sont pertinentes pour une campagne publicitaire ?",
      "options": [
        "CTR",
        "Adresse du salarié",
        "Coût par acquisition",
        "Couleur du clavier"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Performance marketing",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "CTR ; Coût par acquisition"
    },
    {
      "prompt": "Une campagne reçoit 1000 impressions et 50 clics. CTR ?",
      "options": [
        "20 %",
        "0,5 %",
        "5 %",
        "50 %"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Marketing analytique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "5 %"
    },
    {
      "prompt": "Quelles actions réduisent l'attrition des clients ?",
      "options": [
        "Analyser les causes de départ",
        "Ignorer les plaintes",
        "Améliorer la qualité du service",
        "Multiplier les contacts non sollicités"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Fidélisation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Analyser les causes de départ ; Améliorer la qualité du service"
    },
    {
      "prompt": "Quels contrôles sont nécessaires pour un test A/B valide ?",
      "options": [
        "Indicateur défini à l'avance",
        "Répartition comparable des audiences",
        "Modifier le critère après lecture",
        "Arrêter dès le premier clic"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Expérimentation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Indicateur défini à l'avance ; Répartition comparable des audiences"
    },
    {
      "prompt": "Coût campagne 200, 20 acquisitions. Quel CPA ?",
      "options": [
        "4000",
        "10",
        "20",
        "4"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Acquisition",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "10"
    }
  ],
  "ISB|Management et Marketing des Produits Agroalimentaires": [
    {
      "prompt": "Quel objectif vise la traçabilité alimentaire ?",
      "options": [
        "Augmenter le prix seul",
        "Retrouver l'origine et le parcours des lots",
        "Remplacer toute analyse",
        "Supprimer les dates"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Filière agroalimentaire",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Retrouver l'origine et le parcours des lots"
    },
    {
      "prompt": "Quelles données sont importantes pour la gestion d'un produit périssable ?",
      "options": [
        "Conditions de conservation",
        "Adresse IP du vendeur",
        "Nom du logiciel seul",
        "Date limite pertinente"
      ],
      "correctOptions": [
        0,
        3
      ],
      "criteria": "Conservation",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Conditions de conservation ; Date limite pertinente"
    },
    {
      "prompt": "Quel concept désigne un groupe de consommateurs aux besoins similaires ?",
      "options": [
        "Passif",
        "Segment",
        "Bilan",
        "Dette"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Segmentation",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Segment"
    },
    {
      "prompt": "Que mesure le taux de conversion d'un site ?",
      "options": [
        "Nombre d'images",
        "Coût salarial",
        "Nombre de serveurs",
        "Part des visiteurs réalisant l'action ciblée"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Marketing digital",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Part des visiteurs réalisant l'action ciblée"
    },
    {
      "prompt": "Quel principe de rotation convient aux lots avec dates d'expiration différentes ?",
      "options": [
        "Ordre alphabétique",
        "FEFO, première expiration première sortie",
        "LIFO systématique",
        "Tirage au sort"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Distribution agroalimentaire",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "FEFO, première expiration première sortie"
    },
    {
      "prompt": "Quelles métriques sont pertinentes pour une campagne publicitaire ?",
      "options": [
        "Adresse du salarié",
        "Coût par acquisition",
        "CTR",
        "Couleur du clavier"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Performance marketing",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Coût par acquisition ; CTR"
    },
    {
      "prompt": "Une campagne reçoit 1000 impressions et 50 clics. CTR ?",
      "options": [
        "20 %",
        "0,5 %",
        "50 %",
        "5 %"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Marketing analytique",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "5 %"
    },
    {
      "prompt": "Quels éléments analyser pour positionner un produit alimentaire ?",
      "options": [
        "Qualité et contraintes de conservation",
        "Inventer des bénéfices nutritionnels",
        "Attentes des consommateurs",
        "Ignorer les informations d'étiquetage"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Marketing agroalimentaire",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Qualité et contraintes de conservation ; Attentes des consommateurs"
    },
    {
      "prompt": "Quels contrôles sont nécessaires pour un test A/B valide ?",
      "options": [
        "Arrêter dès le premier clic",
        "Modifier le critère après lecture",
        "Répartition comparable des audiences",
        "Indicateur défini à l'avance"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Expérimentation",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Répartition comparable des audiences ; Indicateur défini à l'avance"
    },
    {
      "prompt": "Coût campagne 200, 20 acquisitions. Quel CPA ?",
      "options": [
        "4000",
        "10",
        "20",
        "4"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Acquisition",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "10"
    }
  ],
  "ISB|Audit Interne": [
    {
      "prompt": "Quel objectif vise un audit interne ?",
      "options": [
        "Fixer les prix seul",
        "Évaluer et améliorer la maîtrise des risques et contrôles",
        "Créer des publicités",
        "Remplacer toute direction"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Audit interne",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Évaluer et améliorer la maîtrise des risques et contrôles"
    },
    {
      "prompt": "Quel terme désigne un événement susceptible d'affecter un objectif ?",
      "options": [
        "Actif immuable",
        "Facture",
        "Risque",
        "Profit garanti"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Risques",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Risque"
    },
    {
      "prompt": "Quelles pièces constituent des preuves d'audit possibles ?",
      "options": [
        "Rumeurs seules",
        "Observations documentées",
        "Documents vérifiables",
        "Couleur du bureau"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Preuves",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Observations documentées ; Documents vérifiables"
    },
    {
      "prompt": "Quel contrôle sépare les fonctions incompatibles ?",
      "options": [
        "Concentration des autorisations",
        "Suppression des validations",
        "Séparation des tâches",
        "Mot de passe commun"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Contrôle interne",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Séparation des tâches"
    },
    {
      "prompt": "Quels éléments permettent de hiérarchiser les risques ?",
      "options": [
        "Nom de l'auditeur",
        "Impact",
        "Couleur du tableau",
        "Probabilité"
      ],
      "correctOptions": [
        1,
        3
      ],
      "criteria": "Cartographie des risques",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Impact ; Probabilité"
    },
    {
      "prompt": "Quel document formalise objectifs, périmètre et procédures d'une mission ?",
      "options": [
        "Catalogue commercial",
        "Programme d'audit",
        "Planning des vacances",
        "Contrat de location seul"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Méthodologie",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Programme d'audit"
    },
    {
      "prompt": "Quelles propriétés sont attendues d'une preuve d'audit ?",
      "options": [
        "Pertinence",
        "Fiabilité",
        "Couleur uniforme",
        "Longueur maximale"
      ],
      "correctOptions": [
        0,
        1
      ],
      "criteria": "Qualité des preuves",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Pertinence ; Fiabilité"
    },
    {
      "prompt": "Quels contrôles tester pour un risque de paiement frauduleux ?",
      "options": [
        "Mot de passe partagé",
        "Absence de journalisation",
        "Rapprochement commande-réception-facture",
        "Validation indépendante"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Audit des achats",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Rapprochement commande-réception-facture ; Validation indépendante"
    },
    {
      "prompt": "Quel est l'objectif d'un test d'efficacité opérationnelle ?",
      "options": [
        "Vérifier seulement sa présence sur papier",
        "Garantie absolue de zéro risque",
        "Vérifier que le contrôle fonctionne dans la pratique",
        "Remplacer les preuves"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Tests d'audit",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Vérifier que le contrôle fonctionne dans la pratique"
    },
    {
      "prompt": "Quelles informations inclure dans une recommandation d'audit ?",
      "options": [
        "Rumeurs",
        "Action et responsable de suivi",
        "Constat étayé",
        "Conclusion sans preuve"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Rapport d'audit",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Action et responsable de suivi ; Constat étayé"
    }
  ],
  "ISB|Finance Islamique": [
    {
      "prompt": "Quel terme désigne une vente avec marge connue ?",
      "options": [
        "Qard",
        "Mudaraba",
        "Murabaha",
        "Wakala"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Finance islamique",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Murabaha"
    },
    {
      "prompt": "Quel terme désigne un contrat de location ?",
      "options": [
        "Musharaka",
        "Murabaha",
        "Salam",
        "Ijara"
      ],
      "correctOptions": [
        3
      ],
      "criteria": "Contrats",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Ijara"
    },
    {
      "prompt": "Quelles notions font l'objet de restrictions classiques en finance islamique ?",
      "options": [
        "Traçabilité",
        "Transparence contractuelle",
        "Riba",
        "Gharar excessif"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Principes",
      "difficulty": "FACILE",
      "questionType": "MULTIPLE",
      "reference": "Riba ; Gharar excessif"
    },
    {
      "prompt": "Quel terme désigne un partenariat avec apport de capital par les partenaires ?",
      "options": [
        "Hawala",
        "Musharaka",
        "Ijara",
        "Qard"
      ],
      "correctOptions": [
        1
      ],
      "criteria": "Partenariat",
      "difficulty": "FACILE",
      "questionType": "UNIQUE",
      "reference": "Musharaka"
    },
    {
      "prompt": "Dans une mudaraba classique, quels rôles sont distingués ?",
      "options": [
        "Locataire obligatoire",
        "Gestionnaire",
        "Apporteur de capital",
        "Assureur obligatoire"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Contrats participatifs",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Gestionnaire ; Apporteur de capital"
    },
    {
      "prompt": "Que représente un sukuk, selon sa structure ?",
      "options": [
        "Un compte courant obligatoire",
        "Une action ordinaire dans tous les cas",
        "Des droits dans des actifs ou activités sous-jacents",
        "Un intérêt garanti sur tout prêt"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Marchés financiers",
      "difficulty": "MOYEN",
      "questionType": "UNIQUE",
      "reference": "Des droits dans des actifs ou activités sous-jacents"
    },
    {
      "prompt": "Quelles vérifications sont importantes avant de retenir un produit financier islamique ?",
      "options": [
        "Couleur du logo",
        "Structure contractuelle",
        "Avis de conformité et cadre applicable",
        "Nom commercial seul"
      ],
      "correctOptions": [
        1,
        2
      ],
      "criteria": "Conformité",
      "difficulty": "MOYEN",
      "questionType": "MULTIPLE",
      "reference": "Structure contractuelle ; Avis de conformité et cadre applicable"
    },
    {
      "prompt": "Quelles précautions prendre pour analyser une murabaha ?",
      "options": [
        "Vérifier la marge et les conditions convenues",
        "Supposer tout contrat nommé murabaha conforme",
        "Vérifier l'actif et sa vente",
        "Ignorer les obligations des parties"
      ],
      "correctOptions": [
        0,
        2
      ],
      "criteria": "Structuration",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Vérifier la marge et les conditions convenues ; Vérifier l'actif et sa vente"
    },
    {
      "prompt": "Quelle méthode permet de comparer des flux futurs selon un taux d'actualisation choisi ?",
      "options": [
        "Taux de clic",
        "FIFO",
        "Valeur actuelle",
        "Bilan de masse"
      ],
      "correctOptions": [
        2
      ],
      "criteria": "Analyse financière",
      "difficulty": "DIFFICILE",
      "questionType": "UNIQUE",
      "reference": "Valeur actuelle"
    },
    {
      "prompt": "Quelles dimensions examiner dans la gestion d'un portefeuille conforme ?",
      "options": [
        "Absence de diversification obligatoire",
        "Rendement garanti par définition",
        "Conformité selon les critères applicables",
        "Risque financier"
      ],
      "correctOptions": [
        2,
        3
      ],
      "criteria": "Gestion de portefeuille",
      "difficulty": "DIFFICILE",
      "questionType": "MULTIPLE",
      "reference": "Conformité selon les critères applicables ; Risque financier"
    }
  ]
};
