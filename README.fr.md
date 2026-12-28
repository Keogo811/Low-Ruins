# Low Ruins

**Game made by Keogo** · [English](README.md)

![Quelques secondes de chaque arc](docs/images/trailer.webp)

Le ciel s'est brisé comme un miroir. Derrière, un œil observe, sans rien faire. Les gens sont devenus des statues, là où ils se tenaient. Un soldat qui a perdu la raison, et presque toute sa peur, est certain que sa petite sœur est encore en vie.

**Low Ruins** est un FPS d'horreur solo et gratuit. Cinq arcs, une démo, six armes, plus d'une douzaine de monstres, deux fins. Rien à installer.

### [▶ Jouer dans le navigateur](https://keogo811.github.io/Low-Ruins/)

Il faut un ordinateur, un clavier et une souris. Un casque aide. La page pèse environ 31 Mo : laisser quelques secondes si la connexion est lente.

Pour jouer hors ligne : télécharger [`dist/jeu.html`](dist/jeu.html) et l'ouvrir par double-clic (Chrome, Edge ou Firefox).

**Avertissement :** sursauts, sons forts, flashs et sang.

## En images

| ![Arc I : la plaine](docs/images/arc1-front.jpg) | ![Arc I : il compte](docs/images/arc1-statue.jpg) |
|---|---|
| Arc I : la plaine | Arc I : il compte |

| ![Arc II : les cristaux](docs/images/arc2-crystals.jpg) | ![Arc II : celui qui joue](docs/images/arc2-colossus.jpg) |
|---|---|
| Arc II : les cristaux | Arc II : celui qui joue |

| ![Arc III : une ville qui n'est pas là](docs/images/arc3-mirage.jpg) | ![Arc III : ne te retourne pas](docs/images/arc3-deep.jpg) |
|---|---|
| Arc III : une ville qui n'est pas là | Arc III : ne te retourne pas |

| ![Arc IV : les étages ouverts](docs/images/arc4-angel.jpg) | ![Arc IV : le sourire](docs/images/arc4-giant.jpg) |
|---|---|
| Arc IV : les étages ouverts | Arc IV : le sourire |

| ![Arc V : les îles](docs/images/arc5-islands.jpg) | ![Arc V : la cathédrale](docs/images/arc5-cathedral.jpg) |
|---|---|
| Arc V : les îles | Arc V : la cathédrale |

![Arc V : le lac](docs/images/arc5-lake.jpg)

### Les armes

![Les six armes](docs/images/weapons.jpg)

### Les monstres

![Neuf des monstres](docs/images/monsters.jpg)

## Commandes

| Action | Commande |
|---|---|
| Marcher | ZQSD ou flèches |
| Courir, sauter | Maj, Espace |
| Tirer, viser | Clic gauche, clic droit |
| Recharger, désenrayer | R |
| Éclat de miroir | E, maintenir |
| Lancer une fusée (arc II) | G |
| Se bander (arc I) | H |
| Retenir son souffle, sous un drap (arc I) | Espace, maintenu |
| S'accroupir, se cacher | Ctrl (bref : on reste accroupi ; maintenu : on se relève en lâchant) |
| Esquiver | Deux appuis rapides sur une direction. Dans l'arc I, seulement après avoir reçu ce pouvoir |
| Changer d'arme (quand on en porte plusieurs) | Molette, ou touches 1, 2, 3 |
| Ramer, tourner (arc III) | Z et S, Q et D ; Maj pour forcer |
| Lâcher les rames et sortir l'arme (arc III) | Clic gauche ou droit |
| Servir un canon ou un char, en descendre (arc IV) | A ; la souris oriente, clic gauche pour tirer ; une touche de marche pour descendre |
| Corps à corps | F |
| Parer (arc I) | F, quand le coup part. Deux fois, et la bête meurt |
| Retenir le temps (arc V) | C : sept secondes, puis quarante de repos |
| Interagir, ramasser une arme | A |
| Lampe, inspecter l'arme | L, T |
| Passer une scène | Entrée |
| Pause | Échap |

L'accueil s'ouvre sur un clic ou une touche : c'est ce geste qui permet au navigateur de lancer la musique. Souris ou flèches et Entrée pour choisir ; les réglages sont gardés d'une partie à l'autre. En pause, « Retour à l'accueil » recharge la page.

Le jeu est en anglais par défaut. Le bouton **Français** du menu change la langue ; les touches affichées suivent le clavier (AZERTY ou QWERTY).

Les réglages proposent aussi le volume de la musique, la finesse de l'image, un mode invincible pour tester, et des « effets doux » qui réduisent flashs et dérèglements.

**Bac à sable** : une cour fermée pour essayer six armes (touches 1 à 6), faire apparaître chaque monstre, essayer le bestiaire, revoir les recharges et les enrayages, ralentir le temps. La liste des touches est à l'écran. L'arc I utilise le C96 et le StG 44.

## La peur

- Elle monte avec les menaces, l'obscurité et la fuite dos tourné. Les bords se referment, le corps tangue, les mains tremblent, l'arme peut s'enrayer. À son comble : la panique.
- **Lui faire face** (viser une menace proche) forge le courage. Plein, il devient sang-froid : quatorze secondes au ralenti, sans pouvoir être blessé (`SANG_FROID` dans `src/peur.ts`).
- Elle trouble l'image avant le combat, jamais pendant.
- **Se cacher** : un décor entre toi et elles, et elles cherchent au dernier endroit où elles t'ont vu. Accroupi, lampe éteinte, on te voit de moins loin. Courir et tirer te trahissent.
- Peu d'ombres attaquent en même temps (`ombres.jetons`) ; les autres rôdent ou se cachent.
- **L'éclat de miroir** montre ce qui te suit. Certaines choses n'existent que dedans.
- **La pierre** (arc I) : la peur et les coups te durcissent. Les doigts d'abord, puis une jambe. Le feu la défait (`src/pierre.ts`).
- **Le Treizième** (arc I) : il porte ton uniforme, il est en pierre, on ne le tue pas. Trois balles l'arrêtent quelques secondes. Une parade au couteau le met à terre. Sinon, se glisser sous un drap vide et ne plus respirer (`TREIZE` dans `src/acte/treizieme.ts`).
- **Les munitions** (arc I) sont comptées : dix balles au départ, le reste se fouille.
- **La Penchée** n'avance que si on ne la regarde pas.

## Se défendre

- **Corps à corps** : quinze enchaînements différents (couteau, crosse, genou, projection), plus un écrasement au sol, possibles sur tous les ennemis (un géant vacille au lieu de voler). Aucun dégât reçu pendant l'action, et la peur chute nettement. Sans ennemi, le coup part dans le vide.
- **Esquive** : environ 4 m, intouchable pendant l'élan, disponible toutes les 0,8 s.
- **Après une blessure** : 1,25 s sans pouvoir être touché.
- **Feu** : il brûle 12 à 19 s sur le décor. Les monstres reculent, puis cherchent à le contourner.
- **Poste de radio** : allumé, il attire les ombres quinze secondes.

## Arc I : le sable

Quatre cents mètres, refaits de zéro. Court, lent, presque silencieux : on devine les monstres bien avant de les voir, et chaque geste s'apprend en jouant.

1. **La tranchée** : quelqu'un est penché sur toi au réveil. Regarder, marcher, sauter, trouver une pile, s'accroupir. Puis une galerie étayée : des pas au-dessus, un étai qui casse, et tout cède derrière soi.
2. **L'abri** : bander sa plaie, prendre l'éclat de ciel, voir ce qu'il y a derrière soi. Le feu défait la pierre.
3. **Le front** : une armée de statues. L'une d'elles se rapproche quand on ne la regarde pas. Le C96, dix balles, un cadenas.
4. **La maison** : la clé est à la table d'une famille de pierre. Premier Serein. Puis le salon, aux meubles couverts de draps, où l'on apprend à se cacher.
5. **La cour et l'église** : un feu, la petite soeur au loin, une manivelle à trouver, un treuil bruyant, et le Treizième qui fait sa ronde.
6. **La crypte** : ce qui n'existe que dans l'éclat, puis un morceau de ciel qui donne le pouvoir d'esquiver.
7. **La tempête et le puits** : trois failles à franchir d'un élan, le StG 44, et tenir jusqu'à ce que la cage arrive.

- **Les cachettes** : une bougie brûle toujours près d'un drap ouvert et vide. Une fois dessous : retenir son souffle (Espace) et ne pas bouger la tête quand il se penche.
- **La caméra** a un poids, et le regard est parfois attiré (`attirer` dans `src/joueur.ts`). La souris reste maîtresse.
- **Pause** : « Dernier point de sauvegarde » y ramène aussitôt.
- **Les feux** soignent, défont la pierre et servent de point de reprise.
- **La lampe** use une pile. Éteinte, on te voit de moins loin.
- **Les sons** sont rares exprès : aucun bruit d'ambiance au hasard, chacun est placé dans le déroulé.

## Arc II : le puits

Plus d'un kilomètre sous terre. Il suit l'arc I, et le menu permet d'y aller directement. La petite soeur marche devant avec une torche : c'est la deuxième source de lumière.

1. **Descente**, **gare**, **salle des pendus** : les vêtements des mineurs hissés au plafond, et ce qui s'y cache.
2. **Les tailleurs** : des statues qui en sortent d'autres de la roche. **La carrière** : le Sonneur, à passer en silence ou à affronter.
3. **Les cristaux** : la Winchester, les Vitriers endormis parmi les éclats, de vrais miroirs, puis l'Écho.
4. **La grande caverne** : une statue immense qui joue et ne te regarde jamais. Étang, champ de fleurs, manège, école et lance-flammes à visiter dans l'ordre voulu ; ensuite la sortie s'ouvre. Il lance parfois sa balle : elle écrase tout, toi compris.
5. **Les galeries pleines** : dortoir et fosse, au lance-flammes, contre des hordes d'ombres.
6. **Le vide** : tenir pendant qu'elle compte jusqu'à cent. Couseuses et cous cassés.
7. **Le rivage** : une barque, deux rames.

Tracé : `src/galeries.ts` (tableau `PROFIL`). Décor : `src/mine.ts`. Déroulé, scènes et textes : `src/arc2.ts` (`MOMENTS`, `COMPTE`).

## Arc III : le large

Plus de cinq kilomètres en barque, sur une mer agitée : des lames de fond à prendre de face, et des formes géantes, à peine visibles, juste sous la surface. La petite soeur est assise à la proue et montre du doigt où passer. Seule celle de la barque est vraie : les autres n'ont pas de torche.

1. **Les mirages** : maison, fleurs, avenue, train, église, foule, port. Ils se défont quand on approche.
2. **Les fonds** : récifs, anguilles géantes, bras, marcheur (ne plus ramer quand il écoute), oeil sous la coque, chose à ne pas regarder derrière soi (le miroir, lui, a le droit), bouche à contourner.
3. **La flotte fantôme** : une vingtaine de navires, des baleines dans le ciel, et deux navires à traverser à pied. Le cuirassé (treuil, Mosin) et le paquebot (bal, cabines, piscine, corne de brume).
4. **La pluie de sang**, puis ce qui se lève à l'horizon.
5. **Le port**, au pied d'une ville moderne en ruine.

Route, houle et plans des deux navires en lettres : `src/large.ts`. Décor et créatures : `src/ocean.ts`. Déroulé, scènes et textes : `src/arc3.ts` (`MOMENTS`, `REPRISES`, `BRAS`, `RAME` pour la vitesse).

## Arc IV : la ville

Plus de deux kilomètres dans une ville moderne effondrée, sous le ciel rouge. Aucune des petites filles n'est la vraie : aucune n'a de torche. Le temps s'y reprend : ce qui tombe se relève.

1. **L'avenue** : les habitants changés en pierre en courant vers le port. Premier Tireur.
2. **La rue des barricades** : les soldats de pierre, la StG 44, un siège à tenir.
3. **Les étages ouverts** sur les géants qui marchent, puis un toit où la sortie retombe.
4. **La grande place** : deux Veilleurs quatre fois plus grands, à éviter.
5. **Le boulevard des chars**, et la tour qui tombe en travers puis se relève, en boucle.
6. **La galerie marchande** (Appâts, Guetteuses), puis l'atrium de l'Épingleuse.
7. **Les toits** : tireurs, ombre géante, Crieur. Puis le couloir qui revient.
8. **Le carrefour** : un siège, avec un canon.
9. **Le géant au sourire** : il casse le décor. Seuls les chars et les canons le blessent (deux fois plus à la tête). Ce qu'il écrase se répare tout seul.
10. **La montée** : son corps, la dalle, l'oeil.

Tracé, cratères et relief : `src/ruines.ts` (`PIECES`, `CHEMIN`, `CRATERES`). Décor : `src/cite.ts`. Géants et boss : `src/geant.ts` (`Geant.E` pour sa taille, `Geant.ALLURE` pour sa vitesse, `pv` pour sa résistance). Déroulé, scènes, sièges et textes : `src/arc4.ts` (`MOMENTS`, `REPRISES`).

## Arc V : l'oeil

Le dernier. Près de deux kilomètres d'îles de pierre, de l'autre côté du ciel, face à l'oeil. Vingt minutes au moins, de jour. Tous les monstres y sont, deux à cinq fois plus grands ; les Veilleurs vont bien au-delà.

1. **Le parvis** : les dalles qui viennent à toi, le portail, deux ponts.
2. **Le cloître, le clocher, la nef brisée** : la MG 42, et un siège à tenir.
3. **Les marches, l'horloge** : on y apprend à retenir le temps. Puis le jardin de verre.
4. **Le lac**, la grève, les campaniles et la cathédrale de l'Épingleuse.
5. **Les éclats** qui se souviennent des autres arcs, puis le dernier siège.
6. **La salle**, et un choix. Deux fins. Le menu se souvient de la dernière.

Tomber ne tue pas : on revient d'en haut, avec une blessure. Rien dans le jeu n'explique à quoi se fier : c'est voulu.

Tracé des îles : `src/iles.ts`. Décor : `src/cieux.ts`. Statues et salle des doubles : `src/doubles.ts`. Déroulé, scènes, fins et textes : `src/arc5.ts` (`MOMENTS5`, `REPRISES`, `TEMPS` pour la durée et le repos du ralenti).

## Bestiaire

L'arc II utilise le Sonneur, la Couseuse, le Vitrier et l'Écho. L'arc III utilise le Sonneur, l'Appât, la Guetteuse et la Marée. L'arc IV utilise le Veilleur (quatre fois plus grand), l'Appât, la Guetteuse, le Tireur, l'Épingleuse et le Crieur. L'arc V les réunit tous. La démo en reprend neuf. Bac à sable : `X` choisit, `C` appelle, `7` `8` taille, `9` `0` vitesse, `N` efface tout. Tous se combattent aussi au corps à corps (`F`).

| Monstre | Règle |
|---|---|
| **Le Serein** (arc I) | Un visage de marbre calme, posé sur une bouche ouverte. La tête compte double et casse le masque. Réglages : `SEREIN` dans `src/acte/serein.ts`. |
| **Le Veilleur** | Roues d'yeux et six ailes. Rester dans son faisceau blesse. Un coup le tire au sol. |
| **Le Sonneur** | Mort sans tête qui porte une cloche. Va vers le bruit. Son glas éteint la lampe, sauf si l'on est accroupi. La cloche arrête les balles. |
| **La Couseuse** | Seize bras, des dents partout. La lampe la ralentit presque jusqu'à l'arrêt. |
| **Le Vitrier** | En morceaux de ciel, avec un sourire fixe. Il n'avance que si l'on bouge. |
| **L'Écho** | Le joueur en pierre, qui refait son chemin avec retard. Sa tête le fixe toujours. |
| **La Ronde** | Six soeurs de pierre qui chantent et resserrent leur cercle. Quand elles se taisent, elles vont frapper. |
| **L'Appât** | Un serpent caché dans un couloir. Sa queue imite la petite soeur. S'approcher ferme le passage ; tirer de loin déjoue le piège. |
| **La Guetteuse** | La tête de la petite soeur, qui dépasse d'un mur et appelle. Parfois elle recule, parfois son cou s'allonge. |
| **La Marée** | Un poisson mort dont la chair gagne sol et murs. Couper une branche tue tout ce qui suit ; tuer la carcasse tue tout. |
| **Le Tireur** | Le joueur, gribouillé. Il se couvre, esquive et change de place. Quand son fil blanchit, esquiver. |
| **L'Épingleuse** | Quatre mètres et demi de peau cousue. Aiguilles, crochet qui ramène (tirer sur le fil ou esquiver), fils tendus en pièges. |
| **Le Crieur** | Ouvert de la gorge au ventre. Il crie, vomit des ombres, et une main sort de lui. Tirer dans la bouche ouverte. |

Pour les modifier : tableau `FICHES` en haut de `src/bestiaire.ts` (vie, vitesse, taille, dégâts, portée). Les réglages faits au bac à sable ne sont pas enregistrés : reporter les bons chiffres dans ce tableau. L'Appât a besoin d'un couloir (`Couloir` : entrée, fond, largeur, hauteur) ; celui du bac à sable est dans `src/bac.ts`.

## La démo Remastered (bouton « Démo Remastered »)

Quelques minutes dans le nouveau rendu : une rue sous la pluie, un immeuble, un marché couvert de draps. Elle utilise les mêmes règles que l'arc I. Décor : `src/acte/rue.ts`. Déroulé : `commencerDemo`, `rue` et `finDemo` dans `src/arc1.ts`.

![La rue](docs/images/remastered-street.jpg)

## La démo (bouton « Démo »)

Pour découvrir le jeu en quelques minutes, sans suivre les arcs. C'est l'ancienne ville, resserrée et repeuplée, avec trois armes.

1. **La ville** : la Guetteuse, puis un abri éclairé d'où sort un vieux disque. La Winchester est dedans, et l'Appât aussi. Ombres, Vitrier, Penchée.
2. **La vallée des ossements** : une barricade de soldats de pierre, le Sonneur, la Couseuse. La StG 44 est dans le crâne de la bête. À la sortie : un assaut et un Tireur.
3. **La mer de verre** : l'Écho, un colosse qui passe, un Veilleur en ronde, une dernière horde et le Crieur.
4. **La nef** : l'autel et le ruban.

Déroulé, décor ajouté et reprises : `src/demo.ts` (`MOMENTS`, `REPRISES`). Géographie d'origine : `src/monde.ts`.

## Musique

Dix thèmes composés pour le jeu (`themes/SOURCES.md`). Ils sont rares exprès : la plupart du temps, il n'y a que le vent et les bruits. Chaque arc dit ce qu'il veut entendre dans sa fonction `airs()` ; `src/musique.ts` s'occupe des fondus. La plupart ne jouent qu'une fois par passage.

Pour le combat final, « Choisir une autre musique », dans les réglages, remplace le thème du jeu par un fichier à soi. Le navigateur le garde en mémoire ; cliquer sur son nom revient au thème d'origine.

`musiques/` est ignoré par Git : ne jamais publier de musique sous droits d'auteur dans ce dépôt.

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
| `src/perso.ts` | Squelette des personnages, marche, poses de combat |
| `src/costumes.ts` | Le soldat au masque à gaz (sculpté) et la petite soeur (low poly anime, textures peintes) |
| `src/cine.ts` | Moteur des scènes : plans et acteurs |
| `src/joueur.ts` | Déplacements, collisions, corps visible, souffle et peur |
| `src/arsenal.ts` | Les six armes : modèles, réglages, animations de recharge et d'enrayage |
| `src/arme.ts` | L'arme en main : tir, recul, visée, miroir |
| `src/bac.ts` | Le bac à sable |
| `src/galeries.ts`, `src/mine.ts`, `src/arc2.ts` | L'arc II : tracé, décor, déroulé |
| `src/large.ts`, `src/ocean.ts`, `src/arc3.ts` | L'arc III : route, décor, déroulé |
| `src/ruines.ts`, `src/cite.ts`, `src/geant.ts`, `src/arc4.ts` | L'arc IV : tracé, décor, géants, déroulé |
| `src/iles.ts`, `src/cieux.ts`, `src/doubles.ts`, `src/arc5.ts` | L'arc V : tracé, décor, statues, déroulé et fins |
| `src/page.html`, `src/accueil.ts`, `polices/` | L'accueil et l'interface ; police IM Fell Double Pica (licence OFL) |
| `src/demo.ts` | La démo : décor ajouté, déroulé |
| `src/musique.ts`, `themes/` | Les musiques et leurs fondus |
| `src/bestiaire.ts`, `src/bestiaire2.ts` | Les monstres |
| `src/langue.ts` | Anglais et français : toutes les phrases du jeu |
| `src/feu.ts` | Flammes au sol, traces, contournement |
| `src/sang.ts` | Sang qui grimpe depuis le bas de l'écran et voile sombre après un coup |
| `src/objets.ts` | Objets utilisables, poste de radio |
| `src/peur.ts` | Règles de la peur, du courage, et rythme des sursauts |
| `src/penchee.ts` | La Penchée |
| `src/pierre.ts` | La pétrification du joueur (arc I) |
| `src/arc1.ts` | L'arc I : déroulé, textes, points de reprise |
| `src/acte/plan.ts`, `src/acte/decor.ts` | L'arc I : plan (`LIEUX`, en mètres) et décor |
| `src/acte/interieurs.ts`, `src/acte/details.ts` | L'arc I : ce qui meuble chaque lieu, et les objets eux-mêmes |
| `src/acte/guide.ts` | L'arc I : consignes à l'écran, but, repères, jauges |
| `src/acte/treizieme.ts`, `src/acte/serein.ts`, `src/acte/chemins.ts` | L'arc I : le poursuivant, le Serein, et comment ils trouvent leur chemin |
| `src/acte/rendu.ts`, `src/acte/matieres.ts`, `src/acte/modeles.ts` | L'arc I : image, matières, corps |
| `src/atelier.ts`, `src/bornes.ts` | Pièces de décor et limites communes à plusieurs arcs |
| `modeles/`, `textures/` | Corps venus de Ruins Wrath et statues qui en sont tirées ; textures écrites par `outils/textures.py` |
| `src/ombres.ts` | Comportements et dérèglements des ombres |
| `src/monde.ts` | Décors et placement des statues |
| `src/sculpture.ts` | Poses et sculpture des corps |
| `src/ciel.ts` | Miroir brisé, œil, éclats |
| `src/lointain.ts` | Roues ailées, statues colossales qui marchent, nuées |
| `src/particules.ts` | Poussière, encre, étincelles, eau, buée |
| `src/synthese.ts` | Fabrication des sons : tirs, mécanismes, voix |
| `src/son.ts` | Lecture des sons dans l'espace, voix des ombres, ambiances par zone |
| `sons/banque.ogg` | Bruitages réels montés par `outils/montage.py` |
| `sons/peur.ogg` | Sons de l'arc I, montés par `outils/peur.py` |

Réglages utiles : `VIE_MAX` dans `src/joueur.ts`, surprises dans `EFFROIS` (`src/main.ts`), dégâts et recul des armes dans `ARSENAL` (`src/arsenal.ts`). Les néons sont gardés pour une autre zone : `ZONE_NEON` dans `src/monde.ts`.

En cas de problème : ouvrir la console du navigateur (F12) et lire la ligne rouge.

## Mise en ligne

Le site est la branche `gh-pages` : le jeu y est copié sous le nom `index.html`, avec l'image de partage. Pour publier une nouvelle version : `npm run construire`, puis copier `dist/jeu.html` à la place de `index.html` sur cette branche.

## Crédits

**Game made by Keogo** : direction, histoire, univers, design et tests. Code écrit avec Claude (Anthropic). Le soldat, la petite soeur et les statues de l'arc I viennent de Ruins Wrath, un autre jeu de Keogo ; le reste des modèles et toutes les textures sont générés par le code. Bruitages libres : `sons/SOURCES.md`. Musiques originales : `themes/SOURCES.md`. Police : IM Fell Double Pica (OFL).
