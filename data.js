// Séances de renfo, reprises des fiches « Renfo A » et « Renfo B ».
//
// Une séance se fait par blocs : les exercices d'un même bloc s'enchaînent sans pause,
// puis « rest » secondes de récup après chaque tour, avant de passer au bloc suivant.
//
// Chaque exercice :
//   block     numéro du bloc
//   type      "time" (chrono, en secondes) ou "reps" (bouton « Suivant »)
//   target    durée en secondes (type "time") ou texte de l'objectif (type "reps")
//   volume    texte affiché tel quel dans la liste
//   perSide   true si l'exercice se fait de chaque côté (une étape par côté)
//   alternateSides  true pour faire un seul côté par tour (gauche, puis droite)
//   est       durée estimée d'une étape en secondes (type "reps"), pour la durée de la séance
//   choice    exercices au choix : en cocher un décoche les autres du même nom
//   video     lien vers la démo (ouvert dans un nouvel onglet)
//   muscles   muscles travaillés (en orange sur l'animation)
//   media     exemple intégré dans l'appli :
//               anim: "nom"     boucle img/exercices/nom.webp + image fixe nom-poster.webp (ext: "svg" pour un SVG)
//               still: "nom"    position à tenir, image fixe img/exercices/nom.webp
//               side            côté montré par l'image ("gauche" ou "droite") : elle est retournée pour l'autre côté
//               youtube: "id"   vidéo YouTube, en plus de l'animation ou à sa place
//               photo           image affichée avant de lancer la vidéo, s'il n'y a pas d'animation
//   optional  true si l'exercice est décoché par défaut (alternative)

// Affiché sous le choix du nombre de tours.
window.PROGRESSION = [
  "Semaines 1 à 4 : 2 tours.",
  "À partir de la semaine 5 : toujours 2 tours, progresse par les répétitions ou la charge.",
  "Semaine 16 : 2 tours, sans augmenter la charge.",
  "Semaine 17 : mobilité seulement.",
];

window.SESSIONS = [
  {
    id: "A",
    title: "Renfo A",
    subtitle: "Tronc, épaules et portage",
    day: "Mercredi",
    duration: "≈ 17–18 min",
    equipment: "Sans banc ni haltères",
    goal:
      "Gainage du tronc, stabilité des épaules et force de portage (bouteilles relais, bi-bouteille).",
    rest: 30,
    exercises: [
      {
        name: "Pompes",
        block: 1,
        media: { anim: "pompes" },
        muscles: "pectoraux, épaules, triceps",
        type: "reps",
        est: 30,
        target: "8 à 12 répétitions",
        volume: "2 × 8–12",
        perSide: false,
        description: "Corps gainé en bloc, coudes à environ 45° du buste.",
        adapt: "Trop dures : mains sur une table ou un canapé.",
        video: "https://support.runna.com/fr/articles/6364837-tutoriel-d-exercice-de-pompes",
      },
      {
        name: "Dead bug",
        block: 1,
        media: { anim: "dead-bug" },
        muscles: "abdominaux",
        type: "reps",
        est: 40,
        target: "8 à 10 répétitions",
        volume: "2 × 8–10 par côté",
        perSide: true,
        description: "Bas du dos plaqué au sol, mouvement lent et contrôlé.",
        video: "https://support.runna.com/fr/articles/6376780-tutoriel-sur-l-exercice-deadbug",
      },
      {
        name: "Y-T-W au sol",
        block: 2,
        media: { anim: "ytw", ext: "svg", youtube: "A0FzBIoqppg" },
        muscles: "milieu du dos et arrière des épaules",
        type: "reps",
        est: 90,
        target: "10 répétitions par lettre (Y, T, W)",
        volume: "2 × 10 par lettre",
        perSide: false,
        description:
          "Allongé sur le ventre, front sur une serviette roulée. Décolle les bras de quelques centimètres en serrant les omoplates vers le bas, pause d'1 s. Sans poids au début.",
        adapt:
          "Quand c'est facile, ajoute des charges de 1 à 2 kg (haltères ou petites bouteilles).",
        video:
          "https://support.runna.com/fr/articles/7960114-tutoriel-d-exercice-de-levee-y-w-t",
      },
      {
        name: "Marche chargée à une main",
        block: 2,
        media: { youtube: "1fb0Q2d0cd0", photo: "img/exercices/marche-chargee-photo.jpg" },
        muscles: "obliques, avant-bras, trapèzes",
        type: "reps",
        est: 40,
        target: "40 m",
        volume: "2 × 40 m par côté",
        perSide: true,
        description:
          "Charge d'un seul côté, buste droit sans pencher. Sac à dos lourd, bidon d'eau ou cabas rempli.",
        video:
          "https://support.runna.com/fr/articles/6382767-tutoriel-d-exercice-farmer-s-carry",
      },
      {
        name: "Planche latérale",
        block: 3,
        media: { still: "planche-laterale", side: "gauche" },
        muscles: "obliques, bas du dos, fessiers",
        type: "time",
        target: 30,
        volume: "2 × 30–45 s par côté",
        perSide: true,
        description:
          "Coude sous l'épaule, corps aligné de la tête aux pieds. Genou du bas posé si c'est trop dur.",
        adapt: "Trop dure : genou du bas au sol. Trop facile : levée de la jambe du haut.",
        video:
          "https://support.runna.com/fr/articles/6363965-tutoriel-d-exercice-de-planche-laterale",
      },
      {
        name: "Hollow hold",
        block: 3,
        media: { still: "hollow-hold", youtube: "R4rLjkmbHjw" },
        muscles: "abdominaux, obliques, avant des cuisses",
        type: "time",
        target: 20,
        volume: "2 × 20–30 s",
        perSide: false,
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
    duration: "≈ 17–18 min",
    equipment: "Sans haltères (élastique conseillé)",
    goal:
      "Force unilatérale des jambes, stabilité des hanches (frog kick, helicopter turn), mollets et mobilité. Sans aller à l'échec, pour arriver frais à la sortie longue du dimanche.",
    rest: 30,
    exercises: [
      {
        name: "Squat bulgare",
        block: 1,
        media: { anim: "squat-bulgare", side: "droite", youtube: "z0meGj_UsPM" },
        muscles: "cuisses et fessiers",
        type: "reps",
        est: 36,
        target: "8 répétitions, descente en 3 s",
        volume: "2 × 8 par jambe",
        perSide: true,
        sideLabel: "jambe",
        description:
          "Pied arrière sur une chaise ou un canapé, buste gainé, genou avant dans l'axe du pied. Descente lente en 3 secondes. Au poids du corps pour commencer.",
        adapt: "Trop dur : fente arrière classique.",
        video:
          "https://support.runna.com/fr/articles/6376045-tutoriel-pour-l-exercice-de-fente-arriere-avec-jambe-levee",
      },
      {
        name: "Montée de mollets unilatérale",
        block: 1,
        media: { anim: "mollets", side: "droite", youtube: "d6Cv1qKF_Jk" },
        muscles: "mollets",
        type: "reps",
        est: 35,
        target: "12 à 15 répétitions",
        volume: "2 × 12–15 par jambe",
        perSide: true,
        sideLabel: "jambe",
        description: "Sur une marche. Amplitude complète, descente lente.",
        adapt: "Trop dur : à deux jambes, main en appui sur un mur.",
        video:
          "https://support.runna.com/fr/articles/6337186-tutoriel-d-exercice-de-soulevement-des-mollets-sur-une-jambe-pour-les-coureurs",
      },
      {
        name: "Step-down",
        block: 2,
        media: { anim: "step-down", ext: "svg", side: "droite", youtube: "sqXgAtf9Ya0" },
        muscles: "cuisses et fessiers",
        type: "reps",
        est: 36,
        target: "8 répétitions, descente en 3 s",
        volume: "2 × 8 par jambe",
        perSide: true,
        sideLabel: "jambe",
        description:
          "Descends vers l'avant de la marche, en 3 secondes, jusqu'à effleurer le sol du talon libre, sans t'y appuyer. Remonte sans élan. Marche de 15 à 20 cm, orteils d'appui au bord, genou dans l'axe des orteils, bassin horizontal, talon d'appui au sol.",
        adapt: "Besoin d'équilibre : une main au mur.",
        video: "https://support.runna.com/fr/articles/6332493-tutoriel-d-exercices-de-descente",
      },
      {
        name: "Pont fessier unilatéral",
        block: 2,
        media: { anim: "pont-fessier", side: "droite" },
        muscles: "fessiers, arrière des cuisses",
        type: "reps",
        est: 30,
        target: "10 répétitions",
        volume: "2 × 10 par côté",
        perSide: true,
        description: "Bassin à l'horizontale, sans le laisser tourner.",
        adapt: "Trop dur : pont à deux jambes, pied de l'autre jambe légèrement levé.",
        video:
          "https://support.runna.com/fr/articles/6344953-tutoriel-d-exercice-pour-le-pont-fessier-sur-une-jambe",
      },
      {
        name: "Marche latérale avec élastique",
        block: 3,
        media: { youtube: "g0O6nPe0piY", photo: "img/exercices/marche-laterale-photo.jpg" },
        muscles: "côté des hanches et fessiers",
        type: "reps",
        est: 25,
        target: "12 à 15 pas",
        volume: "2 × 12–15 pas par côté",
        perSide: true,
        choice: "hanche",
        description:
          "Genoux légèrement fléchis, élastique tendu au-dessus des genoux. Plus proche du geste de palmage que le clamshell.",
        video:
          "https://support.runna.com/fr/articles/6514251-tutoriel-sur-l-exercice-de-marche-laterale",
      },
      {
        name: "Clamshell",
        block: 3,
        media: { anim: "clamshell", side: "gauche", youtube: "2mMuZk69yCo" },
        muscles: "côté des hanches et fessiers",
        type: "reps",
        est: 25,
        target: "12 à 15 répétitions",
        volume: "2 × 12–15 par côté",
        perSide: true,
        choice: "hanche",
        optional: true,
        description:
          "Alternative à la marche latérale, possible sans élastique. Bassin immobile, seul le genou s'ouvre.",
        video:
          "https://support.runna.com/fr/articles/8001495-tutoriel-sur-l-exercice-clam-shell",
      },
      {
        name: "Mobilité : fléchisseurs de hanche",
        block: 3,
        media: { still: "flechisseurs-hanche", side: "droite" },
        muscles: "avant de la hanche",
        type: "time",
        target: 60,
        volume: "1 min par côté",
        perSide: true,
        alternateSides: true,
        description: "À genoux, bassin légèrement basculé vers l'arrière.",
        video:
          "https://support.runna.com/fr/articles/8773113-tutoriel-pour-l-etirement-des-flechisseurs-de-la-hanche-a-genoux",
      },
    ],
  },
];
