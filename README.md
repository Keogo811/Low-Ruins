# Low Ruins

FPS solo d'ambiance : une traversée vers une cathédrale en ruine, sous un ciel brisé d'où sort un œil.
Fait avec TypeScript et Three.js. Modèles, textures et sons sont tous générés par le code.

## Jouer

Ouvrir `dist/jeu.html` par double-clic (Chrome, Edge ou Firefox). Aucune installation, aucune connexion.

| Action | Commande |
|---|---|
| Marcher | ZQSD ou flèches |
| Courir, sauter | Maj, Espace |
| Tirer, recharger | Clic gauche, R |
| Passer l'introduction | Entrée |
| Pause | Échap |

## Modifier

Il faut Node.js.

```
npm install
npm run verifier     # contrôle des types
npm run construire   # recrée dist/jeu.html
```

| Fichier | Rôle |
|---|---|
| `src/main.ts` | Menu, mise en scène, textes, vagues, boucle de jeu |
| `src/ciel.ts` | Miroir brisé, œil, éclats |
| `src/monde.ts` | Plaine, ruines, placement des statues |
| `src/sculpture.ts` | Poses et sculpture des corps |
| `src/ombres.ts` | Ennemis et gribouillages |
| `src/joueur.ts` | Déplacements, collisions, arme |
| `src/son.ts` | Sons |

En cas de problème : ouvrir la console du navigateur (F12) et lire la ligne rouge.

`musiques/` est ignoré par Git : ne jamais publier de musique sous droits d'auteur dans ce dépôt.
