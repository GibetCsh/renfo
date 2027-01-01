# Backplate

**Appli en ligne : https://gibetcsh.github.io/renfo/**

Petite webapp (HTML/CSS/JS, sans dépendance ni build) pour faire ses séances de renforcement sur téléphone.

- **Accueil** : la séance du jour (ou la prochaine) est en tête, avec son profil et un bouton pour commencer directement.
- **Profil de séance** : la séance est dessinée comme un profil de plongée. Chaque bloc est un palier, chaque récup une petite remontée. Pendant la séance, un point montre où on en est.
- **Fiche de séance** : exercices par bloc, 1 ou 2 tours par bloc, et choix des exercices à inclure (marche latérale ou clamshell, au choix). Toucher un exercice ouvre sa fiche : animation, vidéo s'il y en a une, consignes, adaptation et muscles travaillés.
- **Exemples animés** : muscles travaillés en orange, rythme calé sur la consigne (descente en 3 s pour le squat bulgare et le step-down), image retournée selon le côté à travailler. Toucher l'animation la fige.
- **Mode séance** : l'appli enchaîne les exercices d'un bloc sans pause, tour par tour et côté par côté.
  - Exercice chronométré : le chrono part tout seul après une récup, ou après un décompte de 5 s quand il suit un autre exercice du bloc.
  - Exercice en répétitions : bouton « C'est fait ».
  - Récupération automatique (10 s pour changer de côté, 30 s après chaque tour), écran turquoise, avec « +15 s » et « Passer ».
  - L'écran reste allumé pendant la séance (si le navigateur le permet).

## Lancer

Ouvrir `index.html` dans un navigateur, ou activer GitHub Pages sur la branche principale (dossier racine).

## Modifier les séances

Tout le contenu est dans [`data.js`](data.js). L'exemple de chaque exercice est défini par `media` :

```js
media: { anim: "pompes" }                         // img/exercices/pompes.webp + pompes-poster.webp
media: { still: "planche-laterale", side: "gauche" } // position à tenir ; side = côté montré par l'image
media: { anim: "mollets", side: "droite", youtube: "ID" } // animation et vidéo
media: { youtube: "ID", photo: "img/exercices/x.jpg" }    // vidéo seule
```

## Crédits

Auteurs et licences des images : [img/exercices/CREDITS.md](img/exercices/CREDITS.md). Police [Saira](https://github.com/Omnibus-Type/Saira), sous [licence OFL](fonts/OFL.txt). Les vidéos YouTube appartiennent à leurs auteurs et sont seulement intégrées.

## Version

La version s'affiche en bas de l'écran d'accueil (`version.js`). À chaque mise à jour de `main` (merge d'une PR), le workflow [`version.yml`](.github/workflows/version.yml) incrémente le dernier chiffre, ajoute une ligne au [CHANGELOG](CHANGELOG.md) et pose un tag `vX.Y.Z`. Pour une nouvelle fonctionnalité, on peut passer soi-même à la version mineure suivante dans la PR : le workflow ne l'incrémente alors pas une seconde fois.

## Sur iPhone

- Ouvrir l'appli dans Safari puis Partager > « Sur l'écran d'accueil » pour l'avoir en plein écran.
- L'écran reste allumé pendant la séance (Safari iOS 16.4+, et iOS 18.4+ depuis l'écran d'accueil). Sinon, un message le signale.
- Safari ne permet pas de faire vibrer l'iPhone depuis une page web sans toucher l'écran. En fin de chrono, l'appli émet donc un bip et fait clignoter l'écran ; les boutons, eux, donnent un retour haptique (iOS 18+). Une option permet d'entendre les bips même en mode silencieux (iOS 17+).
