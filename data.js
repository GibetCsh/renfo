// Séances de renfo, reprises des fiches « Renfo A » et « Renfo B ».
//
// Chaque exercice :
//   type      "time" (chrono, en secondes) ou "reps" (bouton « Suivant »)
//   target    durée en secondes (type "time") ou texte de l'objectif (type "reps")
//   volume    texte affiché tel quel dans la liste
//   perSide   true si l'exercice se fait de chaque côté (une étape par côté)
//   sets      nombre de séries (peut être changé au lancement : 1, 2 ou 3)
//   video     lien vers la démo (ouvert dans un nouvel onglet)
//   media     exemple intégré dans l'appli, au choix :
//               { frames: ["img/…-0.jpg", "img/…-1.jpg"] }  positions de départ et d'arrivée, en boucle
//               { gif: "url" }                               une animation GIF
//               { youtube: "id" }                            un lecteur vidéo YouTube
//   optional  true si l'exercice est décoché par défaut (alternative)

window.SESSIONS = [
  {
    id: "A",
    title: "Renfo A",
    subtitle: "Tronc, épaules et portage",
    day: "Mercredi",
    duration: "≈ 20 min",
    equipment: "Sans banc ni haltères",
    goal:
      "Gainage du tronc, stabilité des épaules et force de portage (bouteilles relais, bi-bouteille).",
    rest: 40,
    exercises: [
      {
        name: "Planche latérale",
        media: { frames: ["img/exercices/planche-laterale-0.jpg", "img/exercices/planche-laterale-1.jpg"] },
        type: "time",
        target: 30,
        volume: "2 × 30–45 s par côté",
        perSide: true,
        sets: 2,
        description:
          "Coude sous l'épaule, corps aligné de la tête aux pieds. Genou du bas posé si c'est trop dur.",
        adapt: "Trop dure : genou du bas au sol. Trop facile : levée de la jambe du haut.",
        video:
          "https://support.runna.com/fr/articles/6363965-tutoriel-d-exercice-de-planche-laterale",
      },
      {
        name: "Dead bug",
        media: { frames: ["img/exercices/dead-bug-0.jpg", "img/exercices/dead-bug-1.jpg"] },
        type: "reps",
        target: "8 à 10 répétitions",
        volume: "2 × 8–10 par côté",
        perSide: true,
        sets: 2,
        description: "Bas du dos plaqué au sol, mouvement lent et contrôlé.",
        video: "https://support.runna.com/fr/articles/6376780-tutoriel-sur-l-exercice-deadbug",
      },
      {
        name: "Marche chargée à une main",
        media: { frames: ["img/exercices/marche-chargee-0.jpg", "img/exercices/marche-chargee-1.jpg"] },
        type: "reps",
        target: "40 m",
        volume: "2 × 40 m par côté",
        perSide: true,
        sets: 2,
        description:
          "Charge d'un seul côté, buste droit sans pencher. Sac à dos lourd, bidon d'eau ou cabas rempli. La vidéo montre la version à deux mains (farmer's carry).",
        video:
          "https://support.runna.com/fr/articles/6382767-tutoriel-d-exercice-farmer-s-carry",
      },
      {
        name: "Y-T-W au sol",
        media: { youtube: "A0FzBIoqppg" },
        type: "reps",
        target: "10 répétitions par lettre (Y, T, W)",
        volume: "2 × 10 par lettre",
        perSide: false,
        sets: 2,
        description:
          "Allongé sur le ventre, front sur une serviette roulée. Décolle les bras de quelques centimètres en serrant les omoplates vers le bas, pause d'1 s. Sans poids au début.",
        adapt:
          "Quand c'est facile, ajoute des charges de 1 à 2 kg (haltères ou petites bouteilles).",
        video:
          "https://support.runna.com/fr/articles/7960114-tutoriel-d-exercice-de-levee-y-w-t",
      },
      {
        name: "Pompes",
        media: { frames: ["img/exercices/pompes-0.jpg", "img/exercices/pompes-1.jpg"] },
        type: "reps",
        target: "8 à 12 répétitions",
        volume: "2 × 8–12",
        perSide: false,
        sets: 2,
        description: "Corps gainé en bloc, coudes à environ 45° du buste.",
        adapt: "Trop dures : mains sur une table ou un canapé.",
        video: "https://support.runna.com/fr/articles/6364837-tutoriel-d-exercice-de-pompes",
      },
      {
        name: "Hollow hold",
        media: { youtube: "R4rLjkmbHjw" },
        type: "time",
        target: 20,
        volume: "2 × 20–30 s",
        perSide: false,
        sets: 2,
        description: "Bas du dos au sol, respiration courte et contrôlée.",
        adapt: "Trop dur : genoux fléchis, bras le long du corps.",
        video: "https://musclewiki.com/fr-fr/exercise/hollow-hold",
      },
    ],
  },
  {
    id: "B",
    title: "Renfo B",
    subtitle: "Jambes, hanches et palmage",
    day: "Vendredi",
    duration: "≈ 20–25 min",
    equipment: "Sans haltères (élastique conseillé)",
    goal:
      "Force unilatérale des jambes, stabilité des hanches (frog kick, helicopter turn), mollets et mobilité. Sans aller à l'échec, pour arriver frais à la sortie longue du dimanche.",
    rest: 40,
    exercises: [
      {
        name: "Squat bulgare",
        media: { youtube: "z0meGj_UsPM" },
        type: "reps",
        target: "8 répétitions",
        volume: "2 × 8 par jambe",
        perSide: true,
        sideLabel: "jambe",
        sets: 2,
        description:
          "Pied arrière sur une chaise ou un canapé, buste gainé, genou avant dans l'axe du pied. Descente lente en 3 secondes. Au poids du corps pour commencer.",
        adapt: "Trop dur : fente arrière classique.",
        video:
          "https://support.runna.com/fr/articles/6376045-tutoriel-pour-l-exercice-de-fente-arriere-avec-jambe-levee",
      },
      {
        name: "Pont fessier unilatéral",
        media: { frames: ["img/exercices/pont-fessier-0.jpg", "img/exercices/pont-fessier-1.jpg"] },
        type: "reps",
        target: "10 répétitions",
        volume: "2 × 10 par côté",
        perSide: true,
        sets: 2,
        description: "Bassin à l'horizontale, sans le laisser tourner.",
        adapt: "Trop dur : pont à deux jambes, pied de l'autre jambe légèrement levé.",
        video:
          "https://support.runna.com/fr/articles/6344953-tutoriel-d-exercice-pour-le-pont-fessier-sur-une-jambe",
      },
      {
        name: "Montée de mollets unilatérale",
        media: { youtube: "d6Cv1qKF_Jk" },
        type: "reps",
        target: "12 à 15 répétitions",
        volume: "2 × 12–15 par jambe",
        perSide: true,
        sideLabel: "jambe",
        sets: 2,
        description: "Sur une marche. Amplitude complète, descente lente.",
        adapt: "Trop dur : à deux jambes, main en appui sur un mur.",
        video:
          "https://support.runna.com/fr/articles/6337186-tutoriel-d-exercice-de-soulevement-des-mollets-sur-une-jambe-pour-les-coureurs",
      },
      {
        name: "Step-down",
        media: { youtube: "UfVYtlQ-5-Q" },
        type: "reps",
        target: "8 répétitions",
        volume: "2 × 8 par jambe",
        perSide: true,
        sideLabel: "jambe",
        sets: 2,
        description:
          "Descends de la marche en 3 secondes sur la jambe d'appui, genou dans l'axe du pied, bassin stable. Remonte sans élan.",
        video: "https://support.runna.com/fr/articles/6332493-tutoriel-d-exercices-de-descente",
      },
      {
        name: "Équilibre sur une jambe",
        media: { youtube: "7SF7AYh2_Yw" },
        type: "time",
        target: 30,
        volume: "2 × 30 s par côté",
        perSide: true,
        sideLabel: "jambe",
        sets: 2,
        description:
          "Sol stable, yeux ouverts. Plus tard : pied d'appui sur un coussin ou yeux fermés.",
        video:
          "https://www.physitrack.com/fr/exercise-library/how-to-perform-the-one-leg-balance-exercise",
      },
      {
        name: "Marche latérale avec élastique",
        media: { frames: ["img/exercices/marche-laterale-0.jpg", "img/exercices/marche-laterale-1.jpg"] },
        type: "reps",
        target: "12 à 15 pas",
        volume: "2 × 12–15 pas par côté",
        perSide: true,
        sets: 2,
        description:
          "Genoux légèrement fléchis, élastique tendu au-dessus des genoux. Plus proche du geste de palmage que le clamshell.",
        video:
          "https://support.runna.com/fr/articles/6514251-tutoriel-sur-l-exercice-de-marche-laterale",
      },
      {
        name: "Clamshell",
        media: { youtube: "2mMuZk69yCo" },
        type: "reps",
        target: "12 à 15 répétitions",
        volume: "2 × 12–15 par côté",
        perSide: true,
        sets: 2,
        optional: true,
        description:
          "Alternative à la marche latérale, possible sans élastique. Bassin immobile, seul le genou s'ouvre.",
        video:
          "https://support.runna.com/fr/articles/8001495-tutoriel-sur-l-exercice-clam-shell",
      },
      {
        name: "Mobilité : fléchisseurs de hanche",
        media: { frames: ["img/exercices/flechisseurs-hanche-0.jpg", "img/exercices/flechisseurs-hanche-1.jpg"] },
        type: "time",
        target: 60,
        volume: "1 min par côté",
        perSide: true,
        sets: 1,
        fixedSets: true,
        description: "À genoux, bassin légèrement basculé vers l'arrière.",
        video:
          "https://support.runna.com/fr/articles/8773113-tutoriel-pour-l-etirement-des-flechisseurs-de-la-hanche-a-genoux",
      },
      {
        name: "Respiration diaphragmatique",
        media: { youtube: "eZY3VK5TFzo" },
        type: "time",
        target: 120,
        volume: "2 min",
        perSide: false,
        sets: 1,
        fixedSets: true,
        description:
          "Allongé, une main sur le ventre, expirations longues. À sauter si le temps manque.",
      },
    ],
  },
];
