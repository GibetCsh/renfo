# Renfo

Petite webapp (HTML/CSS/JS, sans dépendance ni build) pour faire ses séances de renforcement sur téléphone.

- **Choisir sa séance** : Renfo A (tronc, épaules, portage) ou Renfo B (jambes, hanches, palmage).
- **Fiche de séance** : exercices avec volume, description, adaptations et lien vers une démo. Choix du nombre de séries (1, 2 ou 3) et des exercices à inclure (le clamshell est une alternative décochée par défaut).
- **Mode séance** : l'appli enchaîne les exercices série par série et côté par côté.
  - Exercice chronométré : bouton « Démarrer », décompte de 3 s puis chrono, bips et vibration à la fin.
  - Exercice en répétitions : bouton « Fait, suivant ».
  - Récupération automatique entre les étapes (10 s pour changer de côté, 30 s entre séries, 40 s entre exercices), avec « +15 s » et « Passer ».
  - L'écran reste allumé pendant la séance (si le navigateur le permet).

## Lancer

Ouvrir `index.html` dans un navigateur, ou activer GitHub Pages sur la branche principale (dossier racine).

## Modifier les séances

Tout le contenu est dans [`data.js`](data.js). Pour intégrer un exemple directement dans l'appli plutôt qu'un lien, ajouter à un exercice :

```js
media: { gif: "https://…/exercice.gif" }   // ou
media: { youtube: "ID_DE_LA_VIDEO" }
```
