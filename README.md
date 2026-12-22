# Low Ruins

FPS d'horreur immersif, solo. Un soldat cherche sa petite sœur dans un monde en ruine, sous un ciel brisé d'où un œil observe tout.
Fait avec TypeScript et Three.js, budget 0 €. Modèles, textures et sons sont tous générés par le code.

## Jouer

Télécharger `dist/jeu.html` et l'ouvrir par double-clic (Chrome, Edge ou Firefox). Aucune installation, aucune connexion.

| Action | Commande |
|---|---|
| Marcher | ZQSD ou flèches |
| Courir, sauter | Maj, Espace |
| Tirer, viser | Clic gauche, clic droit |
| Recharger, désenrayer | R |
| Regarder derrière soi (éclat de miroir) | E, maintenir |
| S'accroupir, se cacher | C |
| Corps à corps | V |
| Lampe, inspecter l'arme | L, T |
| Passer une scène | Entrée |
| Pause | Échap |

Le menu propose aussi la finesse de l'image, un mode invincible pour tester, et des « effets doux » qui réduisent flashs et dérèglements.

**Bac à sable** (deuxième bouton du menu) : une cour fermée pour essayer six armes (touches 1 à 6), faire apparaître chaque monstre, revoir les recharges et les enrayages, ralentir le temps. La liste des touches est à l'écran. Seul le C96 est dans l'histoire pour l'instant.

**Avertissement :** sursauts, sons forts et flashs.

## La peur

- Elle monte avec les menaces, l'obscurité et la fuite dos tourné. Les bords se referment, le corps tangue, les mains tremblent, l'arme peut s'enrayer. À son comble : la panique.
- **Lui faire face** (viser une menace proche) forge le courage. Plein, il devient sang-froid : le monde ralentit six secondes.
- Elle trouble l'image avant le combat, jamais pendant.
- **Se cacher** : un décor entre toi et elles, et elles cherchent au dernier endroit où elles t'ont vu. Accroupi, lampe éteinte, on te voit de moins loin. Courir et tirer te trahissent.
- Peu d'ombres attaquent en même temps (`ombres.jetons`) ; les autres rôdent ou se cachent.
- **L'éclat de miroir** montre ce qui te suit.
- **La Penchée** n'avance que si on ne la regarde pas.

## La traversée

1. **La ville** : colonnes, immeubles éventrés, voie rapide rompue.
2. **La vallée des ossements** : on traverse la cage thoracique puis le crâne d'une bête.
3. **La mer de verre** : une eau miroir, une arche échouée, un géant qui passe.
4. **La cathédrale** : l'autel et le ruban.

## Modifier

Il faut Node.js.

```
npm install
npm run verifier     # contrôle des types
npm run construire   # recrée dist/jeu.html
```

| Fichier | Rôle |
|---|---|
| `src/main.ts` | Menu, textes, scènes, embuscades, boucle de jeu |
| `src/retro.ts` | Style : basse définition, lumière en paliers, trait d'encre |
| `src/perso.ts` | Personnages articulés, visages, cheveux, vêtements |
| `src/cine.ts` | Moteur des scènes : plans et acteurs |
| `src/joueur.ts` | Déplacements, collisions, corps visible, souffle et peur |
| `src/arsenal.ts` | Les six armes : modèles, réglages, animations de recharge et d'enrayage |
| `src/arme.ts` | L'arme en main : tir, recul, visée, miroir |
| `src/bac.ts` | Le bac à sable |
| `src/peur.ts` | Règles de la peur, du courage, et rythme des sursauts |
| `src/penchee.ts` | La Penchée |
| `src/ombres.ts` | Comportements et dérèglements des ombres |
| `src/monde.ts` | Décors et placement des statues |
| `src/sculpture.ts` | Poses et sculpture des corps |
| `src/ciel.ts` | Miroir brisé, œil, éclats |
| `src/lointain.ts` | Roues ailées, géant voilé, nuées |
| `src/particules.ts` | Poussière, encre, étincelles, eau, buée |
| `src/synthese.ts` | Fabrication des sons : tirs, mécanismes, voix |
| `src/son.ts` | Lecture des sons dans l'espace |

Réglages utiles : `VIE_MAX` dans `src/joueur.ts`, positions des événements dans `moments` et composition des embuscades dans `scenario`, surprises dans `EFFROIS` (`src/main.ts`), dégâts et recul des armes dans `ARSENAL` (`src/arsenal.ts`). Les néons sont gardés pour une autre zone : `ZONE_NEON` dans `src/monde.ts`.

En cas de problème : ouvrir la console du navigateur (F12) et lire la ligne rouge.

`musiques/` est ignoré par Git : ne jamais publier de musique sous droits d'auteur dans ce dépôt.
