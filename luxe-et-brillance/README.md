# Luxe et Brillance – maquette de site

Une maquette de site pour la boutique Instagram [@luxe_et__brillance](https://www.instagram.com/luxe_et__brillance/) (bijoux et accessoires). Le site n'est pas officiel : il faut l'accord de la boutique avant de le mettre en ligne sous son nom. Il reste en `noindex` d'ici là.

- `index.html`, `style.css` : la page (en arabe, de droite à gauche).
- `src/products.js` : le catalogue (noms, descriptions, catégories, prix) et le compte Instagram.
- `src/scene.js` : la scène 3D de fond (Three.js) : bracelet de perles et d'or avec un cœur, bague, perles et paillettes qui flottent.
- `src/main.js` : catalogue, vitrine 3D tournante, fiche produit qui s'incline, panier et commande.
- `img/p01.jpg` … `img/p22.jpg` : les photos des produits, découpées dans des captures du compte Instagram. À remplacer par les photos originales dès que la boutique les fournit.

## Prix

Tous les prix sont à `null` : la carte affiche « السعر في الميساج ». Mettre un nombre (en DA) dans `price` pour l'afficher.

## Commandes

Le panier ne stocke rien sur un serveur. Le formulaire prépare un message court, le copie, puis ouvre la conversation Instagram de la boutique (app sur téléphone, site sur PC). La cliente colle le message et l'envoie.

## Build

```bash
npm i
npm run build   # produit dist/
```

Sur Vercel : un projet avec `luxe-et-brillance` comme Root Directory (le `vercel.json` lance le build et sert `dist/`).
