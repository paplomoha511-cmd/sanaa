# Evoria – maquette de site

Une maquette de site pour Evoria Cosmetics Algeria. Le site n'est pas officiel : il faut l'accord de la marque avant de le mettre en ligne sous son nom.

- `index.html`, `style.css`: la page.
- `src/products.js`: le catalogue (collections, noms, couleurs des flacons) et les contacts (WhatsApp, téléphone, email).
- `src/scene.js`: le flacon 3D (Three.js), qui suit la page et change de couleur selon la collection.
- `src/svg.js`: les flacons en SVG des cartes produit.
- `src/motion.js`: toutes les animations de la page (apparitions, couleurs des collections, survols, bandeau, menu mobile, fenêtre de commande), faites avec [Motion](https://motion.dev). La boucle du flacon 3D tourne aussi sur l'horloge de Motion. Le CSS ne contient plus ni `transition` ni `@keyframes` : seulement l'état de départ des éléments.

## Build

```bash
cd evoria
npm ci
npm run build   # produit dist/ (Three.js et Motion inclus dans dist/assets/app.js)
```

## Commandes

Le formulaire « Commander » ne stocke rien : il prépare un message et ouvre WhatsApp vers le numéro d'Evoria.
