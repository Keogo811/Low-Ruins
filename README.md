# Low Ruins

**Game made by Keogo** · [Français](README.fr.md)

![A few seconds from each arc](docs/images/trailer.webp)

The sky has shattered like a mirror. Behind it, an eye watches and does nothing. People have turned to stone where they stood. A soldier who has lost his reason, and most of his fear, is certain that his little sister is still alive.

**Low Ruins** is a free, single-player horror FPS. Five arcs, a demo, six weapons, more than a dozen monsters, two endings. Nothing to install.

### [▶ Play in your browser](https://keogo811.github.io/Low-Ruins/)

You need a computer with a keyboard and a mouse. Headphones help. The page weighs about 13 MB, so give it a moment on a slow connection.

To play offline, download [`dist/jeu.html`](dist/jeu.html) and double-click it (Chrome, Edge or Firefox).

**Warning:** jump scares, loud sounds, flashes and blood. “Soft effects” in the settings tones down flashes and distortion.

## The journey

### Arc I: The Sand

Nearly two kilometers of desert, from a battlefield to a mine shaft. The story is never explained: it is left in the scenery.

Ten bullets, no more: the rest has to be found. Someone in your uniform, made of stone, follows you when you are not looking. He cannot be killed. Outrun him, or take the place of a missing statue and stop breathing.

| ![Those who waited](docs/images/arc1-camp.jpg) | ![The oasis](docs/images/arc1-oasis.jpg) |
|---|---|
| Those who waited | The oasis |

### Arc II: The Shaft

Your little sister walks ahead with a torch. Statues digging other statues out of the rock, corridors of crystal, a cavern where a colossus plays without ever looking at you, and a darkness to survive while she counts to a hundred.

| ![The crystals](docs/images/arc2-crystals.jpg) | ![The one who plays](docs/images/arc2-colossus.jpg) |
|---|---|
| The crystals | The one who plays |

### Arc III: Open Sea

More than five kilometers in a rowboat, on a red sea. She sits at the bow and points at the safe way through. Mirages first, then the deep and whatever lives in it, then a fleet of ghost ships under flying whales. Only the sister in the boat is real.

| ![A city that is not there](docs/images/arc3-mirage.jpg) | ![Do not look behind you](docs/images/arc3-deep.jpg) |
|---|---|
| A city that is not there | Do not look behind you |

### Arc IV: The City

A collapsed city where time slips: towers fall, stand up again, and fall. Its people turned to stone while running for the harbor. Giants with a fixed smile walk behind the buildings, and one of them has seen you. Bullets do nothing to it. Use the tanks.

| ![The open floors](docs/images/arc4-angel.jpg) | ![The smile](docs/images/arc4-giant.jpg) |
|---|---|
| The open floors | The smile |

### Arc V: The Eye

The other side of the sky, in broad daylight, face to face with it. Stone islands, broken cloisters, a stopped clock, a drowned cathedral, and every monster of the game, two to five times larger. At the end there is a choice. The game never says what to trust.

| ![The islands](docs/images/arc5-islands.jpg) | ![The cathedral](docs/images/arc5-cathedral.jpg) |
|---|---|
| The islands | The cathedral |

![The lake](docs/images/arc5-lake.jpg)

### Short on time?

The **Demo** is a short run of its own: a ruined city, a valley of bones, a sea of glass and a nave, with three weapons and nine of the monsters.

## Weapons

![The six weapons](docs/images/weapons.jpg)

Every weapon has its own reload, recoil and jams. When there is no time to reload, there is the knife, the stock, the knee: fifteen melee moves, some of them long.

## Monsters

![Nine of the monsters](docs/images/monsters.jpg)

| Monster | Rule |
|---|---|
| **The Watcher** | Wheels of eyes and six wings. Staying in its beam hurts. |
| **The Ringer** | A headless corpse carrying a bell. Walks toward noise. |
| **The Seamstress** | Sixteen arms, teeth everywhere. Your light nearly freezes it. |
| **The Glazier** | Made of sky, always smiling. Moves only when you move. |
| **The Broken Neck** | Tall, thin, very patient. Moves only when you are not looking. |
| **The Echo** | You, in stone, a few seconds late. Its head never turns away from you. |
| **The Round** | Six singing stone nuns closing in. Silence means they are about to strike. |
| **The Lure** | A serpent in a corridor. Its tail looks like your little sister. |
| **The Peeker** | Your sister's head, leaning out from a wall. Its neck is very long. |
| **The Spread** | A dead fish that grows along floors and walls. Cut a branch and everything past it dies. |
| **The Marksman** | You, scribbled over. Takes cover, dashes, changes position. When its thread turns white, dodge. |
| **The Pinner** | Fifteen feet of sewn skin. Needles, a hook that reels you in (shoot the thread or dodge), threads stretched as traps. |
| **The Howler** | Its mouth runs from throat to belly. It screams, vomits shadows, and a hand comes out of it. Shoot into the open mouth. |

Shadows do the rest. They climb walls, hide among the statues, and there are always more of them.

## Fear

- It rises with threats, darkness and running away. At its peak: panic.
- **Face it** (aim at a nearby threat) to build courage. When full: fourteen seconds of slow motion during which nothing can hurt you.
- **Hide**: break line of sight and they search where they last saw you. Running and shooting give you away.
- **The mirror shard** shows what is behind you. Look at it often. Some things exist only in it.
- **Stone** (Arc I): fear and blows harden you. Fingers first, then a leg. Fire undoes it.

## Controls

| Action | Control |
|---|---|
| Walk | WASD or arrows |
| Run, jump | Shift, Space |
| Shoot, aim | Left click, right click |
| Reload, clear a jam | R |
| Mirror shard | E, hold |
| Throw a flare (Arc I) | G |
| Bandage (Arc I) | H |
| Hold your breath, in an empty place (Arc I) | Space, hold |
| Switch weapon (when carrying several) | Mouse wheel, or number keys |
| Row, steer (Arc III) | W and S, A and D; Shift to row harder |
| Drop the oars and draw (Arc III) | Left or right click |
| Man a gun or a tank, climb down (Arc IV) | Q; the mouse aims, left click fires; any movement key to climb down |
| Crouch, hide | Ctrl (tap: stay down; hold: stand up on release) |
| Dodge | Double-tap a direction |
| Melee | F |
| Hold back time (Arc V) | C: seven seconds, then forty to recover |
| Interact, pick up | Q |
| Flashlight, inspect weapon | L, T |
| Skip a scene | Enter |
| Pause | Esc |

Keys follow your keyboard (QWERTY or AZERTY). The game is in English by default; the **Français** button in the menu switches language. The settings also include mouse speed, music volume, picture sharpness and an invincible mode.

**Sandbox**: a closed yard with every weapon, every monster and slow motion. `X` selects a monster, `C` summons it, `7` `8` size, `9` `0` speed, `N` clears.

## How it is made

TypeScript and [Three.js](https://threejs.org), on a budget of €0. There is not a single 3D model file or texture file in the project: characters, monsters, cities and skies are all built by code when the game starts. Everything ships as one HTML file.

- **Music**: ten original themes, rare on purpose. See [`themes/SOURCES.md`](themes/SOURCES.md).
- **Sounds**: weapons and impacts come from free recordings (CC0), listed in [`sons/SOURCES.md`](sons/SOURCES.md). Voices and ambience are synthesized.
- **Font**: IM Fell Double Pica (OFL).

To build it yourself, with Node.js:

```
npm install
npm run verifier     # type check
npm run construire   # rebuilds dist/jeu.html
```

The code and its detailed documentation are in French: see [README.fr.md](README.fr.md). All in-game text is in `src/langue.ts`.

## Credits

**Game made by Keogo**: direction, story, universe, design and testing. Code written with Claude (Anthropic).
