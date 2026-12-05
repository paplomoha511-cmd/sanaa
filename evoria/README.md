# Evoria – maquette de site

Une maquette de site pour Evoria Cosmetics Algeria. Le site n'est pas officiel : il faut l'accord de la marque avant de le mettre en ligne sous son nom.

- `index.html`, `style.css`: la page.
- `src/products.js`: le catalogue (collections, noms, couleurs des flacons) et les contacts (WhatsApp, téléphone, email).
- `src/scene.js`: le flacon 3D (Three.js), qui suit la page et change de couleur selon la collection.
- `src/svg.js`: les flacons en SVG des cartes produit.
- `assets/app.js`: le bundle généré. Ne pas modifier à la main.

## Rebuild après une modification de `src/`

```bash
npm i three@0.187.0 esbuild
npx esbuild evoria/src/main.js --bundle --minify --format=esm --target=es2020 --outfile=evoria/assets/app.js
```

## Commandes

Le formulaire « Commander » ne stocke rien : il prépare un message et ouvre WhatsApp vers le numéro d'Evoria.
