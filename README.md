# Backplate

**Appli en ligne : https://gibetcsh.github.io/renfo/**

Petite webapp (HTML/CSS/JS, sans dépendance ni build) pour faire ses séances de renforcement sur téléphone.

- **Choisir sa séance** : Renfo A (tronc, épaules, portage) ou Renfo B (jambes, hanches, palmage).
- **Fiche de séance** : exercices avec volume, description, adaptations, un exemple intégré (animation ou vidéo) et un lien vers un tutoriel détaillé. Choix du nombre de tours par bloc (1 ou 2) et des exercices à inclure (le clamshell remplace la marche latérale quand on le coche).
- **Mode séance** : l'appli déroule des blocs de 2 exercices enchaînés sans pause, tour par tour et côté par côté.
  - Exercice chronométré : le chrono part tout seul à la fin de la récup (ou après un décompte de 3 s si on passe la récup, ou de 5 s s'il suit un autre exercice du bloc), bips et vibration à la fin. Pour le premier exercice ou après un retour en arrière : bouton « Démarrer » et décompte de 3 s.
  - Exercice en répétitions : bouton « Fait, suivant ».
  - Récupération automatique entre les étapes (10 s pour changer de côté, 30 s après chaque tour), avec « +15 s » et « Passer ».
  - L'écran reste allumé pendant la séance (si le navigateur le permet).

## Lancer

Ouvrir `index.html` dans un navigateur, ou activer GitHub Pages sur la branche principale (dossier racine).

## Modifier les séances

Tout le contenu est dans [`data.js`](data.js). L'exemple de chaque exercice est défini par `media` :

```js
media: { frames: ["img/exercices/x-0.jpg", "img/exercices/x-1.jpg"] } // deux positions en boucle
media: { gif: "https://…/exercice.gif" }                              // une animation GIF
media: { youtube: "ID_DE_LA_VIDEO" }                                  // un lecteur YouTube
```

## Crédits

Les photos de `img/exercices/` viennent de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), dans le domaine public (Unlicense). Les vidéos YouTube appartiennent à leurs auteurs et sont seulement intégrées.

## Version

La version s'affiche en bas de l'écran d'accueil (`version.js`). À chaque mise à jour de `main` (merge d'une PR), le workflow [`version.yml`](.github/workflows/version.yml) incrémente le dernier chiffre, ajoute une ligne au [CHANGELOG](CHANGELOG.md) et pose un tag `vX.Y.Z`. Pour une nouvelle fonctionnalité, on peut passer soi-même à la version mineure suivante dans la PR : le workflow ne l'incrémente alors pas une seconde fois.

## Sur iPhone

- Ouvrir l'appli dans Safari puis Partager > « Sur l'écran d'accueil » pour l'avoir en plein écran.
- L'écran reste allumé pendant la séance (Safari iOS 16.4+, et iOS 18.4+ depuis l'écran d'accueil). Sinon, un message le signale.
- Safari ne permet pas de faire vibrer l'iPhone depuis une page web sans toucher l'écran. En fin de chrono, l'appli émet donc un bip et fait clignoter l'écran ; les boutons, eux, donnent un retour haptique (iOS 18+). Une option permet d'entendre les bips même en mode silencieux (iOS 17+).
