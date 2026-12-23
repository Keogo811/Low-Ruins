// La langue du jeu. Anglais par défaut, français au choix dans le menu.
// Les textes sont écrits en français dans le code ; EN donne leur version anglaise.
// Pour changer une phrase anglaise : la modifier ici, à droite. Un texte absent d'ici reste en français.
export type Langue = 'en' | 'fr';
const lire = (n: string) => { try { return localStorage.getItem(n); } catch { return null; } }, garder = (n: string, v: string) => { try { localStorage.setItem(n, v); } catch { /* navigation privée : on s'en passe */ } };
const adresse = location.hash.slice(1);
export const langue: Langue = adresse === 'fr' || adresse === 'en' ? adresse : lire('langue') === 'fr' ? 'fr' : 'en';
/** Les panneaux du décor sont peints au chargement : changer de langue recharge la page. */
export function changerLangue() { const l = langue === 'en' ? 'fr' : 'en'; garder('langue', l); location.hash = l; location.reload(); }

/** Clavier AZERTY ou QWERTY : deviné, puis vérifié à la première touche qui les distingue. */
let azerty = (lire('clavier') ?? (/^fr/i.test(navigator.language) ? 'azerty' : 'qwerty')) === 'azerty';
export const surClavier: (() => void)[] = [];
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(), a = (e.code === 'KeyQ' && k === 'a') || (e.code === 'KeyW' && k === 'z') || (e.code === 'KeyA' && k === 'q'), q = (e.code === 'KeyQ' && k === 'q') || (e.code === 'KeyW' && k === 'w') || (e.code === 'KeyA' && k === 'a'); if ((a && !azerty) || (q && azerty)) { azerty = a; garder('clavier', a ? 'azerty' : 'qwerty'); for (const f of surClavier) f(); } });
export const toucheAgir = () => (azerty ? 'A' : 'Q');

const EN: Record<string, string> = {
  // --- menu
  'Commencer': 'Start', 'Reprendre': 'Resume', 'Recommencer': 'Start again', 'Bac à sable': 'Sandbox', 'Ancienne zone : la ville': 'Old area: the city', 'Le monde se fige…': 'The world is setting…',
  'Marcher': 'Walk', 'ZQSD ou flèches': 'WASD or arrows', 'Courir, sauter': 'Run, jump', 'Maj, Espace': 'Shift, Space', 'Tirer, viser': 'Shoot, aim', 'Clic gauche, clic droit': 'Left click, right click', 'Recharger, désenrayer': 'Reload, clear a jam', 'Éclat de miroir': 'Mirror shard', 'E (maintenir)': 'E (hold)', 'Lancer une fusée': 'Throw a flare', 'Changer d’arme': 'Switch weapon', 'Molette, ou 1 et 2': 'Mouse wheel, or 1 and 2', 'S’accroupir, se cacher': 'Crouch, hide', 'Esquiver': 'Dodge', 'Deux fois une direction': 'Double-tap a direction', 'Corps à corps': 'Melee', 'Interagir, ramasser': 'Interact, pick up', 'Lampe, inspecter l’arme': 'Flashlight, inspect weapon', 'Passer une scène': 'Skip a scene', 'Entrée': 'Enter', 'Échap': 'Esc',
  'Souris': 'Mouse', 'Gros pixels': 'Big pixels', 'Rétro': 'Retro', 'Nette': 'Sharp', 'Effets doux': 'Soft effects', 'Horreur : sursauts, sons forts et flashs. « Effets doux » les réduit. Casque conseillé.': 'Horror: jump scares, loud sounds and flashes. “Soft effects” tones them down. Headphones recommended.',
  'Le jeu a rencontré une erreur :': 'The game ran into an error:', 'Caché': 'Hidden', 'Accroupi': 'Crouching',
  // --- scènes et conseils
  'ZQSD pour marcher. Suis-la.': 'WASD to walk. Follow her.', 'I. Le sable': 'I. The Sand', 'Un morceau du ciel. E pour voir derrière toi.': 'A piece of the sky. E to see behind you.', 'Il tenait encore, quand la peur l’a pris.': 'He was still holding on when the fear took him.', 'Des balles dans ta poche. Il y en a toujours eu.': 'Bullets in your pocket. There always were.', 'Clic pour tirer. R pour recharger.': 'Click to shoot. R to reload.', 'Tu lui fais peur, avec ça.': 'You’re scaring her with that.', 'Attends-moi.': 'Wait for me.', 'Fin de l’arc I': 'End of Arc I', 'Le puits': 'The Shaft',
  'L pour la lampe. Ctrl pour t’accroupir : dans le noir, on ne te voit pas.': 'L for the flashlight. Ctrl to crouch: in the dark, nothing sees you.', 'Pas d’arme. Cache-toi derrière une pierre. Sinon, F.': 'No weapon. Hide behind a rock. If you can’t, F.', 'L’eau respire.': 'The water is breathing.', 'Cours.': 'Run.', 'Derrière toi, le sable est sec.': 'Behind you, the sand is dry.', 'Il écoute. Ne cours pas. La pierre te cache.': 'It’s listening. Don’t run. Stone hides you.', 'Ne perds pas ses traces. Allume les feux.': 'Don’t lose her tracks. Light the fires.', 'La tempête se tait. Pas le reste.': 'The storm goes quiet. The rest doesn’t.', 'Elles couraient.': 'They were running.', 'Il fait jour, en dessous.': 'It’s daylight, down there.', 'La radio s’est allumée toute seule. Elles arrivent.': 'The radio turned itself on. They’re coming.', 'Le silence. Deux fusées dans la caisse.': 'Silence. Two flares in the crate.',
  'Tu regardes la peur en face. Plus rien ne peut te toucher.': 'You look fear in the eye. Nothing can touch you now.', 'Respire.': 'Breathe.', 'Le jour où le ciel s’est brisé, tout le monde a levé les yeux.': 'The day the sky broke, everyone looked up.', 'Toi, tu regardais ta petite sœur.': 'You were looking at your little sister.', 'Elle est passée par ici.': 'She came through here.', 'Même les bêtes du ciel sont tombées.': 'Even the beasts of the sky fell.', 'Son ruban. Il est encore chaud.': 'Her ribbon. It’s still warm.', 'Retrouve-la.': 'Find her.', 'La pierre te gagne.': 'The stone takes you.', 'E : l’éclat de miroir montre ce qui te suit.': 'E: the mirror shard shows what’s following you.', 'Ctrl pour t’accroupir. Le décor te cache.': 'Ctrl to crouch. Cover hides you.', 'Ne la quitte pas des yeux.': 'Don’t take your eyes off her.', 'L’eau n’a pas de fond. Ne regarde pas dessous.': 'The water has no bottom. Don’t look beneath it.', 'Les ombres n’entrent pas ici.': 'The shadows don’t come in here.', 'Enrayé ! R pour dégager la culasse.': 'Jammed! R to clear the bolt.',
  // --- à trouver
  '« Maman dit que le soleil est en retard. Ça fait trente-neuf jours. »': '“Mom says the sun is running late. It’s been thirty-nine days.”', '« On a couvert les miroirs. Ça n’a servi à rien : ils regardent aussi. »': '“We covered the mirrors. It didn’t help: they watch too.”', '« Les chiens sont partis les premiers. Puis les oiseaux. Puis papa. »': '“The dogs left first. Then the birds. Then Dad.”', '« Ceux qui se bandent les yeux durcissent aussi. Mais ils ne savent pas quand. »': '“The ones who blindfold themselves harden too. They just don’t know when.”', '« Il y a une petite fille qui frappe aux portes. Ne pas ouvrir. »': '“There’s a little girl knocking on doors. Do not open.”', '« J’ai compté mes voisins. Il y a une statue de trop. »': '“I counted my neighbors. There’s one statue too many.”', '« Le sergent partage sa ration en deux. Il pose l’autre moitié à côté de lui. »': '“The sergeant splits his ration in two. He sets the other half down beside him.”', '« La mer est montée en une nuit. Elle a la couleur de l’intérieur. »': '“The sea rose in one night. It’s the color of our insides.”', '« S’il pose une question avec sa voix à elle, ne réponds pas. »': '“If it asks you something in her voice, don’t answer.”',
  'Regarder sa montre': 'Look at his watch', '4 h 12. L’aiguille recule.': '4:12. The hand is moving backwards.', 'Toucher le blindage': 'Touch the armor', 'Il roulait encore hier.': 'It was still running yesterday.', 'Lire sa plaque': 'Read his tag', 'Vasseur. Dix-neuf ans. Il avait peur du noir.': 'Vasseur. Nineteen. He was afraid of the dark.', 'Compter les casques': 'Count the helmets', 'Douze casques. Vous étiez treize.': 'Twelve helmets. There were thirteen of you.', 'Leurs plaques manquent. Quelqu’un les a semées.': 'Their tags are missing. Someone scattered them.', 'Regarder à l’intérieur': 'Look inside', 'Toutes les places sont prises.': 'Every seat is taken.', 'Frapper': 'Knock', 'Regarder la gravure': 'Look at the carving', 'Une maison, deux bonshommes, un soleil. C’est son dessin.': 'A house, two stick figures, a sun. It’s her drawing.', 'Se pencher sur l’eau': 'Lean over the water', 'Dans l’eau, il fait jour.': 'In the water, it’s daylight.', 'Et quelqu’un te regarde, d’en bas.': 'And someone is looking up at you.', 'Lire le carnet': 'Read the notebook', '« Jour 61. Le sergent parle encore à sa sœur. »': '“Day 61. The sergeant is talking to his sister again.”', '« Personne n’ose lui dire. »': '“No one dares tell him.”', 'Lire l’écriteau': 'Read the sign', 'Puits 4. Descendus : 212. Remontés : 0.': 'Shaft 4. Went down: 212. Came back up: 0.', 'Lire la carte': 'Read the map', 'Toutes les flèches vont au puits. Aucune n’en revient.': 'Every arrow leads to the shaft. None lead back.', 'Regarder les poteaux': 'Look at the posts', 'Les yeux bandés. Fusillés parce qu’ils avaient peur.': 'Blindfolded. Shot for being afraid.', 'Arrêter la balançoire': 'Stop the swing', 'Jeter une pierre': 'Throw a stone', 'Rien. Pas de fond.': 'Nothing. No bottom.', 'Elle est revenue.': 'It came back.', 'Décrocher': 'Pick up the phone', '« Tu as mis longtemps. »': '“You took your time.”', '« Ce n’est pas moi, sur la dune. »': '“That’s not me, on the dune.”', 'Remonter le gramophone': 'Wind up the gramophone', 'Elles viendront écouter.': 'They’ll come to listen.',
  'Ramasser l’éclat de ciel': 'Pick up the shard of sky', 'Prendre le pistolet': 'Take the pistol', 'Prendre le StG 44': 'Take the StG 44', 'Encore tiède.': 'Still warm.', 'Tourner la manivelle': 'Turn the crank', 'Lever la herse': 'Raise the gate', 'Ouvrir la porte blindée': 'Open the armored door', 'Ouvrir': 'Open', 'Il manque la manivelle. Ses petits pas repartent vers une maison.': 'The crank is missing. Her small footprints lead back to a house.', 'Tout le village l’a entendue.': 'The whole village heard it.', 'Prendre la manivelle': 'Take the crank', 'La manivelle.': 'The crank.', 'Prendre le fusible': 'Take the fuse', 'Il en faut un autre.': 'You need another one.', 'Quelque chose de grand vient de se lever.': 'Something big just stood up.', 'Le tableau est près de la grande porte.': 'The fuse box is by the big door.', 'Remettre le courant': 'Restore the power', 'Deux logements. Tu n’as qu’un fusible.': 'Two slots. You only have one fuse.', 'Deux logements vides.': 'Two empty slots.',
  'Ramasser la plaque': 'Pick up the dog tag', 'Une plaque sur douze. Ton cœur ralentit un peu.': 'One tag out of twelve. Your heart slows a little.', 'Ramasser la treizième plaque': 'Pick up the thirteenth tag', 'Elle porte ton nom.': 'It has your name on it.', 'Allumer le feu': 'Light the fire', 'Les ombres n’aiment pas le feu. Tu te relèveras ici.': 'The shadows don’t like fire. You’ll get back up here.', 'Une fusée éclairante.': 'A flare.', 'Une fusée éclairante. G pour la lancer.': 'A flare. G to throw it.', 'Du sable.': 'Sand.', 'Un dessin : toi, elle, et quelqu’un derrière vous.': 'A drawing: you, her, and someone behind you both.', 'Personne. La forme tenait toute seule.': 'No one. The shape was holding itself up.',
  'Il chantait la nuit. On lui a demandé d’arrêter.': 'He sang at night. They asked him to stop.', 'Il a regardé l’œil une heure entière, pour voir.': 'He stared at the eye for a whole hour, just to see.', 'Mort debout. On l’a cru vivant trois jours.': 'Died standing. For three days they thought he was alive.', 'Il disait que les ombres avaient peur du feu.': 'He said the shadows were afraid of fire.', 'Il a tiré sur son frère. Son frère était déjà en pierre.': 'He shot his brother. His brother was already stone.', 'Il refusait de dormir. Il avait raison.': 'He refused to sleep. He was right.', 'Seize ans. Il avait menti.': 'Sixteen. He had lied.', 'Il a compté les étoiles. Il en manquait chaque nuit.': 'He counted the stars. Every night, some were missing.', 'Il disait t’avoir vu parler à quelqu’un.': 'He said he saw you talking to someone.', 'Il a gardé le blockhaus. Personne ne lui a dit de partir.': 'He guarded the bunker. No one told him to leave.', 'Il a suivi une voix. Une voix d’enfant.': 'He followed a voice. A child’s voice.', 'Capitaine Ferrand': 'Captain Ferrand', 'Dernier ordre : « Ne laissez pas le sergent descendre. »': 'Last order: “Don’t let the sergeant go down.”', 'Inconnu': 'Unknown',
  'Fouiller': 'Search', 'Fouiller le paquetage': 'Search the pack', 'Fouiller la caisse': 'Search the crate', 'Ouvrir la malle': 'Open the trunk', 'Fouiller le cartable': 'Search the school bag', 'Soulever le drap': 'Lift the sheet', 'Regarder dans la voiture': 'Look in the car',
  // --- peint sur les murs
  'REGARDE DANS LE VERRE': 'LOOK IN THE GLASS', 'ELLE N’Y EST PAS': 'SHE ISN’T THERE', 'NE LEVEZ PAS': 'DON’T', 'LES YEUX': 'LOOK UP', 'ELLE COMPTE': 'SHE COUNTS', 'JUSQU’À CENT': 'TO A HUNDRED', 'ILS FONT SEMBLANT': 'THEY’RE ONLY', 'D’ÊTRE DES PIERRES': 'PRETENDING TO BE STONE', 'ILS SONT DÉJÀ': 'THEY’RE ALREADY', 'À L’INTÉRIEUR': 'INSIDE', 'ABRI 9': 'SHELTER 9', '40 HOMMES': '40 MEN', 'HÔTEL DE LA MER': 'SEASIDE HOTEL', 'ELLE T’A MENTI': 'SHE LIED TO YOU', 'NE LÈVE PAS LES YEUX': 'DON’T LOOK UP', 'IL TE VOIT': 'IT SEES YOU', 'PHARMACIE': 'PHARMACY', 'OUVERT': 'OPEN', 'DERRIÈRE': 'BEHIND YOU', 'SOURIS': 'SMILE', 'SOURIS SOURIS': 'SMILE SMILE',
  // --- radio
  '« … ne regardez pas le ciel. Je répète, ne regardez … »': '“… do not look at the sky. I repeat, do not look …”', '« … ceux qui ont peur durcissent. N’ayez pas peur. N’ayez … »': '“… the frightened are hardening. Do not be afraid. Do not be …”', '« … n’ayez pas … »': '“… do not be …”', '« … la mer est montée jusqu’à nous. Elle est tiède. »': '“… the sea has reached us. It’s warm.”', '« … on entend des enfants dans le puits … »': '“… we can hear children in the shaft …”', '« … ici la tranchée neuf. Nous sommes toujours là. »': '“… this is trench nine. We are still here.”', '« … ici la tranchée neuf. Qui est derrière toi ? »': '“… this is trench nine. Who is that behind you?”', 'Éteindre le poste': 'Turn off the radio', 'Allumer le poste': 'Turn on the radio', 'Elles vont l’écouter. Profites-en.': 'They’ll go and listen. Use it.',
  // --- bac à sable
  'Ramasser :': 'Pick up:', 'ramasser sur la table': 'pick up from the table', 'une ombre': 'a shadow', 'une ombre cachée': 'a hidden shadow', 'la Penchée': 'the Leaning One', 'un géant': 'a giant', 'tout effacer': 'clear everything', 'Bestiaire (pas encore dans le jeu)': 'Bestiary (not in the game yet)', 'l’appeler': 'summon it', 'taille': 'size', 'vitesse': 'speed', 'recharge suivante': 'next reload', 'enrayage suivant': 'next jam', 'ralenti': 'slow motion', 'invincible': 'invincible', 'sursauts aléatoires': 'random scares', 'Dernier tir :': 'Last shot:', 'dégâts': 'damage', 'Il attend au fond du couloir, à droite.': 'It’s waiting at the end of the corridor, on the right.',
  'Le Veilleur': 'The Watcher', 'Six ailes, cent yeux. Son regard pèse : sors du faisceau.': 'Six wings, a hundred eyes. Its gaze has weight: get out of the beam.', 'Le Sonneur': 'The Ringer', 'Un mort sans tête qui porte sa cloche. Il va vers le bruit ; son glas éteint ta lampe.': 'A headless corpse carrying its bell. It walks toward noise; its toll kills your light.', 'La Couseuse': 'The Seamstress', 'Trop de bras, trop de dents. La lumière la fige, le noir la lâche.': 'Too many arms, too many teeth. Light freezes it, darkness lets it loose.', 'Le Vitrier': 'The Glazier', 'Fait de morceaux du ciel. Il ne bouge que quand tu bouges. Il sourit toujours.': 'Made of pieces of the sky. It only moves when you move. It never stops smiling.', 'L’Écho': 'The Echo', 'Toi, en pierre, quelques secondes plus tard. Il ne te quitte pas des yeux.': 'You, in stone, a few seconds later. It never looks away.', 'La Ronde': 'The Round', 'Six soeurs de pierre chantent autour de toi. Quand elles se taisent, fuis.': 'Six stone nuns sing around you. When they stop, run.', 'L’Appât': 'The Lure', 'Au fond du couloir, ta petite soeur t’attend. Regarde son dos.': 'At the end of the corridor, your little sister is waiting. Look at her back.',
  'Ce n’est pas elle.': 'That’s not her.', 'Quelque chose la tenait debout.': 'Something was holding her up.',
  // --- arc II
  "Arc II : le puits": "Arc II: The Shaft",
  "II. Le puits": "II. The Shaft",
  "Suis la lumière.": "Follow the light.",
  "Fin de l’arc II": "End of Arc II",
  "Le rivage": "The Shore",
  "Lire le tableau": "Read the board",
  "Deux cent douze plaques de mineurs. Et un clou de plus, tout en bas, à sa hauteur.": "Two hundred and twelve miners’ tags. And one extra nail, near the bottom, at her height.",
  "Regarder la cage": "Look at the cage",
  "Le canari est en pierre. Le bec ouvert, au milieu d’une note.": "The canary is stone. Beak open, halfway through a note.",
  "Toucher le petit manteau": "Touch the small coat",
  "Son manteau. Il est trempé. Il n’a jamais plu ici.": "Her coat. It’s soaked. It has never rained here.",
  "Dans la poche : du sable.": "In the pocket: sand.",
  "Lire le registre": "Read the logbook",
  "« Jour 12. Ils ne s’arrêtent plus pour manger. Ils disent qu’il y en a encore dessous. »": "“Day 12. They don’t stop to eat anymore. They say there are more underneath.”",
  "« Ce ne sont pas des statues qu’ils taillent. Ils les sortent. »": "“They aren’t carving statues. They’re getting them out.”",
  "Regarder la corde": "Look at the rope",
  "C’est ici que pendait la cloche. La corde est encore chaude.": "This is where the bell used to hang. The rope is still warm.",
  "Prendre la Winchester": "Take the Winchester",
  "Onze cartouches vides. Toutes tirées sur son propre reflet.": "Eleven empty shells. All of them fired at his own reflection.",
  "Molette, ou 1 et 2, pour changer d’arme.": "Mouse wheel, or 1 and 2, to switch weapons.",
  "Regarder la table": "Look at the table",
  "Quatre assiettes. Quatre chaises. La nappe de ta mère.": "Four plates. Four chairs. Your mother’s tablecloth.",
  "Regarder l’encadrement": "Look at the door frame",
  "Deux colonnes de traits, d’année en année. La sienne s’arrête à neuf ans.": "Two columns of height marks, year after year. Hers stops at nine.",
  "Regarder la photo": "Look at the photo",
  "Une famille. Quelqu’un a gratté ton visage.": "A family. Someone scratched out your face.",
  "Regarder dans l’eau": "Look into the water",
  "Il y a des bouquets au fond. Certains sont encore frais.": "There are bouquets at the bottom. Some are still fresh.",
  "Regarder les deux statues": "Look at the two statues",
  "Un soldat, une petite fille. Il les rapproche. Elle tombe. Il recommence.": "A soldier and a little girl. He brings them together. She falls. He starts again.",
  "Prendre le lance-flammes": "Take the flamethrower",
  "Le réservoir est plein. Il ne servira qu’ici.": "The tank is full. It will only last for this place.",
  "Ramasser une torche éteinte": "Pick up a dead torch",
  "La même que la sienne. Il y en a des dizaines.": "Same as hers. There are dozens of them.",
  "Elle est descendue la première.": "She went down first.",
  "Quarante mètres. Quatre-vingts. On ne compte plus.": "Forty meters. Eighty. You stop counting.",
  "Ce qu’ils taillent leur ressemble.": "What they carve looks like them.",
  "Tu lèves la main. Il lève la sienne.": "You raise your hand. He raises his.",
  "Tu la baisses.": "You lower yours.",
  "Il joue.": "He’s playing.",
  "Il lui manquait une maison.": "He was one house short.",
  "La mer. La même.": "The sea. The same one.",
  "« Tu m’as promis de compter avec moi. »": "“You promised you’d count with me.”",
  "Autour de toi, des dizaines de torches. Toutes éteintes.": "Around you, dozens of torches. All of them out.",
  "Chaque homme hisse ses vêtements avant de descendre. Personne n’est venu les reprendre.": "Every man hoists up his clothes before going down. No one came back for them.",
  "Dans les murs, quelque chose court sur les mains.": "Inside the walls, something is running on its hands.",
  "Garde-la dans ta lampe.": "Keep it in your light.",
  "Il n’a plus d’oreilles non plus. Il entend quand même. Accroupis-toi.": "He has no ears either. He hears you anyway. Crouch.",
  "Certains éclats sourient.": "Some of the shards are smiling.",
  "Dans le cristal, la torche avance toute seule.": "In the crystal, the torch is moving on its own.",
  "Ne reviens jamais sur tes pas.": "Never retrace your steps.",
  "Il ne te regarde pas. Tu es trop petit pour ça.": "He isn’t looking at you. You’re too small for that.",
  "Le réservoir est vide. Tu le laisses à l’entrée.": "The tank is empty. You leave it at the entrance.",
  "Derrière.": "Behind you.",
  "De l’air. Il sent le fer.": "Fresh air. It smells of iron.",
  "L’eau est tiède. On dirait qu’il fait beau.": "The water is warm. It almost feels like a nice day.",
  "Elle en a cueilli une. Elle te la tend. Tes doigts passent à travers.": "She picked one. She holds it out to you. Your fingers go right through.",
  "Le passage est ouvert.": "The way is open.",
  "Une maison bouche la sortie. Il l’a posée là. Elle t’attend ailleurs.": "A house is blocking the way out. He put it there. She’s waiting for you somewhere else.",
  "« Trouvé. »": "“Found you.”",
  "« On joue ? Je compte jusqu’à cent. »": "“Want to play? I’ll count to a hundred.”",
  "« Un. Deux. Trois. »": "“One. Two. Three.”",
  "« Dix-sept. Dix-huit. »": "“Seventeen. Eighteen.”",
  "« Trente. Tu respires trop fort. »": "“Thirty. You’re breathing too loud.”",
  "« Quarante et un. »": "“Forty-one.”",
  "« Cinquante-deux. Elles jouent aussi. »": "“Fifty-two. They’re playing too.”",
  "« Soixante-six. Soixante-six. Soixante-six. »": "“Sixty-six. Sixty-six. Sixty-six.”",
  "« Soixante-dix-neuf. J’avais neuf ans. »": "“Seventy-nine. I was nine.”",
  "« Quatre-vingt-dix. »": "“Ninety.”",
  "« Quatre-vingt-dix-neuf. »": "“Ninety-nine.”",
  "« Cent. »": "“A hundred.”",
  "ON NE CREUSE PAS": "WE ARE NOT DIGGING",
  "ON LES SORT": "WE ARE GETTING THEM OUT",
  "PLUS BAS": "DEEPER",
  "COMPTE": "COUNT",
  "AVEC ELLE": "WITH HER",
};

/** Le texte dans la langue du joueur, avec les touches de son clavier. */
export function tr(s: string): string {
  let r = s; if (langue === 'en') { const n = /^(\d+) sur 12\.$/.exec(s); r = n ? `${n[1]} of 12.` : EN[s] ?? s; }
  return azerty ? r.replace('WASD', 'ZQSD') : r.replace('ZQSD', 'WASD');
}
export const connu = (s: string) => s in EN;

/** Traduit le menu, écrit en français dans page.html. */
const origines = new Map<Node, string>();
export function traduirePage() {
  document.documentElement.lang = langue; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n: Node | null;
  while ((n = w.nextNode())) { if (n.parentElement!.closest('script')) continue; if (!origines.has(n)) { if (!n.textContent!.trim()) continue; origines.set(n, n.textContent!); } const o = origines.get(n)!, m = o.trim(); n.textContent = o.replace(m, () => tr(m)); }
  const b = document.getElementById('langue'); if (b) b.textContent = langue === 'en' ? 'Français' : 'English'; const a = document.getElementById('agir'); if (a) a.textContent = toucheAgir();
}
