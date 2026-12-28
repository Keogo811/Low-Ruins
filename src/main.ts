// Chef d'orchestre : menu, déroulé de l'histoire, boucle de jeu.
import * as THREE from 'three';
import { Ciel, BRUME, DIR_OEIL } from './ciel';
import { Monde, creerAlea, hauteur, dansEau, DEPART, EAU, RUBAN, SEUIL_NEF } from './monde';
import { Ombres } from './ombres';
import { Joueur, VIE_MAX } from './joueur';
import { Son } from './son';
import { Retro } from './retro';
import { Cinema, type Plan } from './cine';
import { Lointain } from './lointain';
import { Particules, Douilles } from './particules';
import { Peur, Rythme } from './peur';
import { ARSENAL, NOMS, type NomArme } from './arsenal';
import { Bac, LIMITES_BAC, Z_BAC } from './bac';
import { EFFETS, LONGS, type Coup } from './perso';
import { Brasiers } from './feu';
import { Sang } from './sang';
import { Poste, type Objet } from './objets';
import type { Ombre } from './ombres';
import { Penchee } from './penchee';
import { Personnage } from './perso';
import { Decor } from './acte/decor';
import { lireMatieres } from './acte/matieres';
import { lireModeles } from './acte/modeles';
import { lieu as lieuActe } from './acte/plan';
import { Atelier } from './atelier';
import { Arc1, type Regie } from './arc1';
import { Arc2 } from './arc2';
import { Mine } from './mine';
import { Arc3, MOMENTS as MOMENTS3 } from './arc3';
import { Ocean } from './ocean';
import { Accueil, reglage } from './accueil';
import { Demo } from './demo';
import { Musique, type Airs } from './musique';
import { Arc4, MOMENTS as MOMENTS4 } from './arc4';
import { Cite } from './cite';
import { Arc5, MOMENTS5 } from './arc5';
import { Cieux, MIROIR, VRAI } from './cieux';
import { avance5, C0, CHEMIN5, contenirCieux, debut5, ile, ileEn, ILES, lieu5, LONG5, solPieds } from './iles';
import { avanceR, CHEMIN, contenirRuines, lieuR, N0, pieceEn, solRuines } from './ruines';
import { avanceO, axeO, caseDe, contenirMer, dedans, enMer, LAME, PONTS, pontSous } from './large';
import { axeM, avanceM, ETANG, contenirMine, enMine, M0 } from './galeries';
import { changerLangue, langue, surClavier, toucheAgir, tr, traduirePage } from './langue';
import './bestiaire2';
import { Bestiaire, FICHES, MOBS, type Mob, type Scene } from './bestiaire';
import { ENJAMBEE, COLOSSE } from './lointain';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Une erreur doit toujours se voir. */
function erreur(m: string) { const e = $('erreur'); e.hidden = false; e.textContent = /WebGL/.test(m) ? tr('Ton navigateur n’a pas accès à la carte graphique. Active l’accélération matérielle dans ses réglages, ou essaie Chrome, Edge ou Firefox.') : tr('Le jeu a rencontré une erreur :') + ' ' + m; console.error(m); }
addEventListener('error', (e) => erreur(e.message));
addEventListener('unhandledrejection', (e) => erreur(String(e.reason)));

/** `sable` : l'arc I. `histoire` : la démo, dans l'ancienne ville. */
type Mode = 'histoire' | 'bac' | 'sable' | 'mine' | 'mer' | 'ruines' | 'ciel';
type Etat = 'menu' | 'cine' | 'jeu' | 'pause' | 'mort' | 'fin';

function lancer() {
  const rendu = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('vue'), powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  const retro = new Retro(rendu);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(BRUME, 0.0062);
  const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 3000); scene.add(cam);

  const alea = creerAlea(1212);
  const ciel = new Ciel(alea), monde = new Monde(alea), lointain = new Lointain(alea), part = new Particules(), son = new Son(), musique = new Musique();
  const demo = new Demo(); monde.obstacles.push(...demo.obstacles); monde.perchoirs.push(...demo.perchoirs); monde.groupe.add(demo.groupe); const decor = new Decor(); monde.obstacles.push(...decor.obstacles); const betes = new Bestiaire(); scene.add(betes.groupe); scene.add(decor.groupe);
  const mine = new Mine(monde); monde.obstacles.push(...mine.obstacles); monde.perchoirs.push(...mine.perchoirs); scene.add(mine.groupe);
  const ocean = new Ocean(monde); monde.obstacles.push(...ocean.obstacles); monde.perchoirs.push(...ocean.perchoirs); scene.add(ocean.groupe);
  const cite = new Cite(monde, new Atelier()); monde.obstacles.push(...cite.obstacles); monde.perchoirs.push(...cite.perchoirs); scene.add(cite.groupe);
  const cieux = new Cieux(monde); monde.obstacles.push(...cieux.obstacles); monde.perchoirs.push(...cieux.perchoirs); scene.add(cieux.groupe); cam.layers.enable(VRAI);
  const regard = new THREE.Vector3(0, 0, -1);
  const ombres = new Ombres(monde.obstacles, monde.perchoirs);
  // le miroir : une seconde caméra, dans le dos
  const glace = new THREE.WebGLRenderTarget(520, 369, { samples: 4, type: THREE.HalfFloatType }), camDos = new THREE.PerspectiveCamera(56, 520 / 369, 0.3, 3000); camDos.layers.enable(MIROIR);
  const joueur = new Joueur(cam, monde.obstacles, glace.texture), peur = new Peur(), rythme = new Rythme(), bac = new Bac(), penchee = new Penchee(), douilles = new Douilles(), appat = new Personnage('soeur');
  appat.groupe.visible = false; monde.obstacles.push(...bac.obstacles); monde.perchoirs.push(...bac.perchoirs); ombres.couvert = (a, b) => monde.couvert(a, b);
  const lueur = new THREE.PointLight('#ff8a3a', 0, 26, 1.2); const feu = new Brasiers(), sang = new Sang($('sang'), $('douleur')); scene.add(feu.groupe, bac.groupe, lueur, penchee.groupe, douilles.objet, appat.groupe);
  const passeur = lointain.passeur;
  scene.add(ciel.groupe, lointain.groupe, monde.groupe, ombres.groupe, part.points, joueur.corps.groupe, passeur.groupe);

  // La lumière vient de l'œil : on marche à contre-jour, vers lui.
  const hemi = new THREE.HemisphereLight('#7fa9ab', '#4a4f4a', 1.45); scene.add(hemi);
  const soleil = new THREE.DirectionalLight('#d8f0e6', 2.7);
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 230 });
  scene.add(soleil, soleil.target);
  // un peu de clarté sur l'arme et les mains, sinon à contre-jour
  const appoint = new THREE.PointLight('#c4e0dc', 0.42, 1.6, 1.2); appoint.position.set(-0.25, 0.3, 0.1); cam.add(appoint);
  const lampe = new THREE.SpotLight('#e2f5e6', 0, 46, 0.46, 0.7, 0.7); lampe.position.set(0.05, 0.12, -0.8); lampe.target.position.set(0, -0.4, -12); lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.camera.near = 0.25; lampe.shadow.bias = -0.0012; lampe.shadow.normalBias = 0.02; cam.add(lampe, lampe.target); let lampeOn = true, panne = 0;

  let etat: Etat = 'menu', t = 0, vie = VIE_MAX, sansCoup = 0, invincible = false, sens = 1, mode: Mode = 'histoire', gachette = false, combat = 0, grandSursaut = 0, immun = 0, aFaire: { d: number; f: () => void }[] = [];

  // ---------------------------------------------------------- interface
  const texte = $('texte'); let finTexte = 0;
  const dire = (m: string, duree = 4.5) => { texte.textContent = tr(m); texte.classList.add('visible'); finTexte = t + duree; };
  const plusTard = (d: number, f: () => void) => aFaire.push({ d, f });
  const changer = (e: Etat) => { etat = e; document.body.dataset.etat = e; if (e === 'pause') $('jouer').focus({ preventScroll: true }); else (document.activeElement as HTMLElement | null)?.blur(); };
  const cine = new Cinema(cam, dire); scene.add(cine.groupe);
  const { heros, soeur } = cine;

  const encre = $<HTMLCanvasElement>('encre'), ctx = encre.getContext('2d')!; let derniereEncre = -1;
  /** Les coups reçus gribouillent les bords de l'écran. */
  const dessinerEncre = () => {
    const image = Math.floor(t * 9); if (image === derniereEncre) return; derniereEncre = image;
    const L = encre.width, H = encre.height, m = etat === 'mort' ? 1 : etat === 'jeu' ? Math.max(0, (VIE_MAX - vie) / VIE_MAX - 0.15) * 0.8 : 0; // jamais assez pour cacher le centre
    ctx.clearRect(0, 0, L, H); if (m <= 0) return;
    ctx.strokeStyle = '#030406'; ctx.lineJoin = 'bevel';
    for (let i = 0; i < 26 * m; i++) {
      const cote = i % 4, a = Math.random(), prof = (0.04 + (etat === 'mort' ? 0.22 : 0.12) * m * Math.random()) * Math.min(L, H);
      ctx.lineWidth = 1.5 + Math.random() * 4; ctx.beginPath();
      for (let k = 0; k < 16; k++) { const u = a + k * 0.012, v = (k & 1 ? 1 : 0) * prof * (0.6 + Math.random() * 0.7); ctx.lineTo(cote < 2 ? u * L : cote === 2 ? v : L - v, cote < 2 ? (cote ? H - v : v) : u * H); }
      ctx.stroke();
    }
  };

  // ---------------------------------------------------------- effets
  /** Place un son dans l'espace, autour de la tête. */
  const ici = (p: THREE.Vector3, portee: number, f: () => void) => { const dx = p.x - joueur.p.x, dz = p.z - joueur.p.z, d = Math.hypot(dx, dz); if (d > portee) return; const c = Math.cos(joueur.lacet), s = Math.sin(joueur.lacet); son.depuis([dx * c - dz * s, p.y - joueur.p.y - 1, dx * s + dz * c], (1 - d / portee) ** 1.3, f); };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
  const enArc = () => mode === 'sable' || mode === 'mine' || mode === 'mer' || mode === 'ruines' || mode === 'ciel';
  const poussiere = () => (mode === 'sable' ? '#b9ab90' : mode === 'ruines' ? '#8a7f80' : mode === 'ciel' ? '#cfc6b4' : '#8d8a84'), niveauEau = () => (enMine(joueur.p.z) ? (avanceM(joueur.p.z) > 1150 ? mine.repere.mer.y : ETANG.y) : EAU);
  joueur.surPas = (c, eau) => {
    if (mode === 'sable') arc1.marcherSur(c, joueur.accroupi);
    if (mode === 'sable') { if (arc1.poudreux) part.jet(V(joueur.p.x, joueur.p.y + 0.05, joueur.p.z), { n: c ? 7 : 3, couleur: poussiere(), taille: 0.07, vie: 0.9, vitesse: 0.4, etale: 0.6, dir: HAUT, poids: 0.3, frein: 2.4, rayon: 0.2 }); } else if (eau) { son.eau(c); part.jet(V(joueur.p.x, niveauEau(), joueur.p.z), { n: c ? 14 : 7, couleur: '#a9c3cf', taille: 0.035, vie: 0.5, vitesse: 1.6, etale: 0.45, dir: HAUT, poids: 7, rayon: 0.35 }); rides = 1; }
    else { son.pas(c, joueur.accroupi ? 0.35 : 1); part.jet(V(joueur.p.x, joueur.p.y + 0.05, joueur.p.z), { n: c ? 9 : 4, couleur: poussiere(), taille: 0.09, vie: 1.1, vitesse: 0.5, etale: 0.6, dir: HAUT, poids: 0.25, frein: 2.4, rayon: 0.3 }); }
  };
  joueur.surChute = (f) => { son.pas(true); part.jet(joueur.p.clone().setY(joueur.p.y + 0.05), { n: Math.min(26, f * 4), couleur: dansEau(joueur.p.z, joueur.p.x) ? '#a9c3cf' : poussiere(), taille: 0.1, vie: 1, vitesse: 1.3, etale: 0.8, poids: 1, frein: 2, rayon: 0.4 }); };
  joueur.surSouffle = (i, genre, s) => son.respirer(i, genre, s);
  joueur.surCoeur = (s) => son.coeur(s);
  joueur.arme.surBruit = (n) => son.mecanique(n, joueur.arme.nom);
  joueur.arme.surEjection = () => { cam.updateMatrixWorld(true); const dr = V(Math.cos(joueur.lacet), 0, -Math.sin(joueur.lacet)); douilles.jeter(joueur.arme.ejection.getWorldPosition(V(0, 0, 0)), dr.multiplyScalar(1 + Math.random() * 0.8).add(V((Math.random() - 0.5) * 0.5, joueur.arme.nom === 'mg42' ? -0.5 : 2.4 + Math.random() * 0.9, (Math.random() - 0.5) * 0.5))); };
  /** Sursaut. L'image ne lâche vraiment qu'une fois de temps en temps, et jamais en plein combat. */
  const sursaut = (f: number) => { peur.choc(f); const k = 1 - combat * 0.75; retro.bug = Math.max(retro.bug, (0.3 + f) * k); joueur.secousse = Math.max(joueur.secousse, (0.35 + f) * (0.5 + 0.5 * k)); if (f > 0.25 && combat < 0.4 && t > grandSursaut) { grandSursaut = t + 28; retro.gel = 0.05; retro.restes = 0.45; retro.negatif = Math.random() < 0.5 ? 0.055 : 0; } };
  monde.surPierre = (p, f) => { if (f > 0.05 && Math.random() < 0.6) ici(p, 140, () => son.pierre(f * 1.4)); };
  douilles.surChoc = (p, f) => ici(p, 14, () => son.douille(f, joueur.arme.nom === 'pompe'));
  penchee.ev = {
    craque: (p) => ici(p, 50, () => son.craque()), glisse: (p) => ici(p, 34, () => { const l: [string, number, number][] = [['gorge', 0.9, 0.8], ['dents', 0.8, 0.9], ['fredon', 0.7, 0.75], ['avale', 0.8, 0.8], ['sifflement', 0.45, 0.8]], [n, g, v] = l[Math.floor(Math.random() * l.length)]; son.cri_(n, g, v); }),
    touchee: (p) => { ici(p, 60, () => { son.craque(); son.rale(2); }); part.jet(p, { n: 20, couleur: '#030405', taille: 0.08, vie: 0.8, vitesse: 2, etale: 0.8, poids: 5 }); },
    saisie: () => { son.cri(false); son.craque(); son.blesse(1); sang.gicler(Math.random() < 0.5 ? -1 : 1, 1); immun = 2.4; if (!invincible && peur.sangFroid <= 0) vie -= 3; joueur.pris = true; peur.choc(0.6); retro.bug = 0.7; joueur.secousse = 1; plusTard(1.35, () => { joueur.pris = false; son.parasite(0.3); retro.parasites = 0.18; if (vie <= 0 && etat === 'jeu') mourir(); }); },
    fin: (p) => { son.cri(); son.trompe(0.6); part.jet(p.clone().setY(p.y + 1.6), { n: 220, couleur: '#030405', taille: 0.13, vie: 1.5, vitesse: 3, etale: 1, poids: 5, rayon: 1.6 }); peur.niveau *= 0.4; },
  };
  peur.surSangFroid = () => { son.notes([57, 64, 69], 0.16); dire('Tu regardes la peur en face. Plus rien ne peut te toucher.', 4); };
  peur.surPanique = () => { son.archet(1.6); retro.bug = 0.4; dire('Respire.', 3); };
  ombres.ev = {
    mort: (o) => { son.dechirure(); ici(o.p, 45, () => son.ombre(o.graine, 'mort', 1, o.ech)); part.jet(o.centre.clone(), { n: o.ech > 2 ? 160 : 46, couleur: '#020305', taille: 0.09 * Math.min(2.4, o.ech), vie: 1, vitesse: 2.6 * Math.min(2, o.ech), etale: 1, poids: 7, rayon: 0.6 * o.ech }); },
    pas: (o) => { const d = o.p.distanceTo(joueur.p); if (o.ech > 1.6) { son.seisme(Math.max(0, 0.7 - d / 50)); joueur.secousse = Math.max(joueur.secousse, 0.75 - d / 45); } part.jet(o.p.clone(), { n: o.ech > 1.6 ? 40 : 9, couleur: '#6f6c68', taille: 0.12, vie: 1.2, vitesse: 1.6, etale: 0.8, poids: 1.2, frein: 1.8, rayon: 0.6 * o.ech }); },
    bond: (o) => { ici(o.p, 40, () => { son.crayon(2); son.ombre(o.graine, 'bond', 0.9); }); },
    voix: (o, m) => ici(o.p, 42, () => son.ombre(o.graine, m, 1, o.ech)),
    feu: (o) => { if (Math.random() < 0.5) part.jet(o.centre.clone(), { n: 2, couleur: '#ff8a32', taille: 0.3, vie: 0.5, vitesse: 0.8, etale: 0.7, dir: HAUT, poids: -3, rayon: 0.7, eclat: 2 }); },
    nuque: () => { son.nuque(); peur.choc(0.12); },
    mue: (o) => { ici(o.p, 90, () => { son.craque(); son.cri(); }); son.trompe(0.7); retro.bug = 0.5; joueur.secousse = 0.8; },
    surprise: (o) => { ici(o.p, 60, () => son.cri(false)); sursaut(0.3); },
  };
  let rides = 0;
  const conseils = new Set<string>(), conseil = (n: string, m: string) => { if (conseils.has(n) || t < finTexte) return; conseils.add(n); dire(m, 5); };
  passeur.surPas = (x, z) => {
    if (!passeur.groupe.visible) return;
    const d = Math.hypot(x - joueur.p.x, z - joueur.p.z); son.seisme(Math.max(0.25, 1.1 - d / 300)); joueur.secousse = Math.max(joueur.secousse, Math.min(1, 1.1 - d / 330));
    part.jet(V(x, hauteur(x, z) + 0.2, z), { n: 210, couleur: mode === 'sable' ? '#b9ab90' : '#b4ccd6', taille: 0.55, vie: 2.4, vitesse: 11, etale: 0.42, dir: HAUT, poids: 9, rayon: 7, frein: 0.3 });
  };

  // ---------------------------------------------------------- scènes
  const introduction = (): Plan[] => {
    const z0 = DEPART.z;
    return [
      { duree: 6, texte: 'Le jour où le ciel s’est brisé, tout le monde a levé les yeux.', image: (k, s, dt) => { // visage
        cine.acteur(heros, 0, z0, Math.PI, t, dt, 0); heros.tete.rotation.y = 0.25 - k * 0.2; const y = hauteur(0, z0) + 1.66;
        cine.camera(-0.52 + k * 0.2, y + 0.02, z0 - 0.62, 0.03, y - 0.02, z0, 33, t); } },
      { duree: 7, texte: 'Toi, tu regardais ta petite sœur.', debut: () => son.trompe(), image: (k, s, dt) => { // l'infiniment petit
        const e = THREE.MathUtils.smootherstep(k, 0, 1); cine.acteur(heros, 0, z0, Math.PI, t, dt, 0); cine.camera(1.1 + e * 2, 1.2 + e * 8, z0 + 3.4 + e * 13, 0, 1.4 + e * 14, z0 - 12, 52 + e * 10, t); } },
      { duree: 4.2, image: (k, s, dt) => { // les pas
        const z = z0 - 2 - s * 1.7; cine.acteur(heros, 0, z, Math.PI, t, dt, 1.7, 'arme'); cine.camera(0.75, hauteur(0, z) + 0.24, z + 1.5 - k * 0.4, -0.2, 0.75, z - 1.5, 58, t); } },
      { duree: 3.8, image: (k, s, dt) => { // le Mauser
        const z = z0 - 10 - s * 1.4; cine.acteur(heros, 0, z, Math.PI, t, dt, 1.4, 'arme'); const y = hauteur(0, z); cine.camera(1.05, y + 1.12, z - 1.15 + k * 0.25, 0.16, y + 1.2, z - 0.2, 40, t); } },
      { duree: 5.4, texte: 'Elle est passée par ici.', image: (k, s, dt) => { // une silhouette, puis plus rien
        const z = z0 - 16; cine.acteur(heros, 0.35, z, Math.PI, t, dt, 0, 'arme'); const la = s < 3.6 || (s < 4.1 && Math.floor(s * 22) % 3 === 0);
        cine.acteur(soeur, -0.9, z - 12, s > 2.4 ? 0.1 : Math.PI, t, 0, 0); soeur.groupe.visible = la; if (s > 3.4 && s < 4.1) { retro.bug = 0.6; if (Math.random() < 0.15) son.bug(); }
        cine.camera(1.05, hauteur(0, z) + 1.78, z + 1.75, -0.7, 1.15, z - 14, 38 - k * 6, t); } },
      { duree: 1.8, debut: () => { soeur.groupe.visible = false; }, image: (k, s, dt) => { // la caméra entre dans la tête
        const e = THREE.MathUtils.smootherstep(k, 0, 1), z = z0 - 16; heros.groupe.visible = e < 0.72; cine.acteur(heros, 0, z, Math.PI, t, dt, 0, 'arme'); heros.groupe.visible = e < 0.72; const y = hauteur(0, z) + 1.62; cine.camera(0.5 * (1 - e), y + 0.2 * (1 - e), z + 1.7 * (1 - e), 0, y + 0.1, z - 14, 48 + e * 22, t); } },
    ];
  };
  const vallee = (): Plan[] => [
    { duree: 5.2, texte: 'Même les bêtes du ciel sont tombées.', debut: () => son.trompe(0.8), image: (k, s, dt) => { const z = -15 - s * 1.5; cine.acteur(heros, 0, z, Math.PI, t, dt, 1.5, 'arme'); const e = THREE.MathUtils.smootherstep(k, 0, 1); cine.camera(-3 + e * 1.5, 1 + e * 2.5, z + 6 + e * 9, 0, 3 + e * 11, z - 26, 60, t); } },
    { duree: 4.4, image: (k, s, dt) => { const z = -26 - s * 1.7; cine.acteur(heros, 0, z, Math.PI, t, dt, 1.7, 'arme'); cine.camera(9, 21.5 - k * 2, -56 + k * 4, 0, 1, z, 50 - k * 5, t); } },
  ];
  const finale = (): Plan[] => {
    const z = RUBAN.z - 1.1, y = 0.44;
    return [
      { duree: 6.5, texte: 'Son ruban. Il est encore chaud.', debut: () => son.notes([69, 72, 76, 74, 69, 67, 69], 1.25), image: (k, s, dt) => { cine.acteur(heros, 0, z, Math.PI, t, dt, 0, 'genou', y); cine.camera(1.5 - k * 0.45, y + 0.95, z - 1.5 + k * 0.2, -0.05, y + 0.85, z - 0.2, 38, t); } },
      { duree: 5, image: (k, s, dt) => { cine.acteur(heros, 0, z, Math.PI, t, dt, 0, 'genou', y); cine.camera(0.35, y + 0.75 + k * 0.25, z + 2.4 + k * 1.2, 0, y + 1.1 + k * 1.4, z - 3, 50, t); } },
      { duree: 11, debut: () => son.trompe(), image: (k, s, dt) => { cine.acteur(heros, 0, z, Math.PI, t, dt, 0, 'genou', y); const m = THREE.MathUtils.smootherstep(k, 0, 0.75), r = THREE.MathUtils.smootherstep(k, 0.4, 1); cine.camera(0, y + 1.6 + m * 36, z + 4 + r * 50, 0, y + 1.2 + m * 24 + r * 14, z - 30, 50 + r * 14, t); } },
    ];
  };

  // ---------------------------------------------------------- déroulé
const nettoyer = () => { ombres.vider(); betes.vider(); aFaire = []; reserve = []; passeur.groupe.visible = false; traversee = -1; retro.bug = retro.restes = 0; penchee.disparaitre(); peur.vider(); rythme.vider(); joueur.pris = false; appat.groupe.visible = false; leurre = -1; execution = null; heros.groupe.visible = false; feu.vider(); sang.vider(); immun = 0; vide = null; joueur.ruade = -1; for (const r of postes) r.reste = 0; };
  // la tache d'une vieille lampe : un cœur chaud, des anneaux, un verre sale
  let cookie: THREE.Texture | null = null; const verre = () => { const k = document.createElement('canvas'); k.width = k.height = 512; const x = k.getContext('2d')!, g = x.createRadialGradient(256, 256, 0, 256, 256, 250); for (const [a, v] of [[0, 255], [0.12, 240], [0.3, 150], [0.42, 118], [0.5, 138], [0.58, 96], [0.72, 74], [0.8, 92], [0.88, 40], [1, 0]]) g.addColorStop(a, `rgb(${v},${v},${v})`); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, r = Math.random() * 230, q = 4 + Math.random() ** 3 * 60, X = 256 + Math.cos(a) * r, Y = 256 + Math.sin(a) * r, h = x.createRadialGradient(X, Y, 0, X, Y, q), v = 150 + Math.random() * 80; h.addColorStop(0, `rgb(${v},${v},${v * 0.96})`); h.addColorStop(1, '#fff'); x.fillStyle = h; x.fillRect(X - q, Y - q, q * 2, q * 2); } x.strokeStyle = 'rgba(150,150,150,.5)'; for (let i = 0; i < 6; i++) { x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(Math.random() * 512, Math.random() * 512); x.bezierCurveTo(Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512); x.stroke(); } const c = new THREE.CanvasTexture(k); c.colorSpace = THREE.SRGBColorSpace; return c; };
  const ouvrir = (m: Mode) => { if (enArc()) arc.quitter(); demo.quitter(); mode = m; demo.actif = m === 'histoire'; const S = m === 'sable', A = enArc(); if (A) arc = S ? arc1 : m === 'mine' ? arc2 : m === 'mer' ? arc3 : m === 'ciel' ? arc5 : arc4; arc5.actif = cieux.groupe.visible = m === 'ciel'; soeur.groupe.visible = false; arc4.actif = cite.groupe.visible = m === 'ruines'; arc1.actif = S; arc2.actif = m === 'mine'; arc3.actif = ocean.groupe.visible = m === 'mer'; mine.groupe.visible = m === 'mine'; ombres.toits = m === 'mine' ? mine.toits : m === 'mer' ? ocean.toits : m === 'ruines' ? cite.toits : m === 'ciel' ? cieux.toits : []; ciel.groupe.visible = true; joueur.aMiroir = true; decor.groupe.visible = S; lointain.groupe.visible = !A; son.sable = false; lampe.castShadow = S; soleil.shadow.normalBias = S ? 0.012 : 0.05; soleil.shadow.bias = S ? -0.00025 : -0.0006; lampe.angle = S ? 0.56 : 0.46; lampe.penumbra = S ? 1 : 0.7; lampe.decay = S ? 0.62 : 0.7; lampe.position.z = S ? -1.1 : -0.8; lampe.map = S ? (cookie ??= verre()) : null; joueur.cinema = S; if (!S) { lampe.target.position.set(0, -0.4, -12); document.body.classList.remove('plan'); } if (S) arc1.entrer(); retro.neuf = S; son.sobre = S; joueur.arme.desarmee = false; if (!A) { (scene.fog as THREE.FogExp2).color.copy(BRUME); (scene.fog as THREE.FogExp2).density = 0.0062; ciel.teinter(BRUME, false); part.brume(BRUME, 0.0068); retro.teinte.set(0.6, 1.05, 1); retro.verse = 0.46; hemi.color.set('#7fa9ab'); hemi.groundColor.set('#4a4f4a'); hemi.intensity = 1.45; soleil.color.set('#d8f0e6'); soleil.intensity = 2.7; paupieres(1); titre('', '', 0); } document.body.dataset.mode = m; bac.groupe.visible = m === 'bac'; monde.groupe.visible = m === 'histoire'; joueur.limites = m === 'bac' ? LIMITES_BAC : undefined; if (S) chauffer(); };
  /** Prépare toutes les matières de l'arc I pendant l'écran noir : rien ne se compile plus en pleine partie. */
  const chauffer = () => { const lot = new THREE.Group(), l: THREE.Object3D[] = []; for (const g of [decor.groupe, joueur.arme.groupe]) g.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) l.push(o); }); lot.children = l; rendu.setRenderTarget(glace); void rendu.compileAsync(lot, cam, scene); rendu.setRenderTarget(null); };
  const commencer = () => { ouvrir('sable'); nettoyer(); vie = VIE_MAX; joueur.arme.forcer('c96'); arc.commencer(); };
  const descendre = () => { ouvrir('mine'); nettoyer(); vie = VIE_MAX; arc.commencer(); };
  const embarquer = () => { ouvrir('mer'); nettoyer(); vie = VIE_MAX; arc.commencer(); };
  const entrer = () => { ouvrir('ruines'); nettoyer(); vie = VIE_MAX; arc.commencer(); };
  const monter = () => { ouvrir('ciel'); nettoyer(); vie = VIE_MAX; arc.commencer(); };
  const essayerDemo = () => { ouvrir('histoire'); nettoyer(); vie = VIE_MAX; demo.commencer(); };
  const essayerRefonte = () => { ouvrir('sable'); nettoyer(); vie = VIE_MAX; joueur.arme.forcer('c96'); arc1.commencerDemo(); };
  const essayer = () => { ouvrir('bac'); nettoyer(); vie = VIE_MAX; joueur.replacer(Z_BAC); changer('jeu'); joueur.arme.jouer('sortie'); peindrePanneau(); };
  /** Retour au dernier point de sauvegarde, depuis la pause. */
  const revenir = () => { aFaire = []; execution = null; agonie = false; joueur.pris = false; nettoyer(); vie = VIE_MAX; if (enArc()) arc.reprendre(); else if (mode === 'histoire') demo.reprendre(); changer('jeu'); };
  let agonie = false;
  const mourir = (mot = '') => {
    if (etat === 'mort' || agonie) return; if (mode === 'sable') { agonie = true; execution = null; arc1.agonie(mot, () => { agonie = false; paupieres(0); son.silence(2); changer('mort'); plusTard(2.6, () => { nettoyer(); vie = VIE_MAX; arc.reprendre(); changer('jeu'); }); }); return; } mot ||= 'La pierre te gagne.';
    execution = null; joueur.pris = false; changer('mort'); son.silence(3); son.notes([45, 44, 40], 0.9); dire(mot, 3.2);
    plusTard(4, () => { nettoyer(); vie = VIE_MAX; if (enArc()) arc.reprendre(); else if (mode === 'bac') joueur.replacer(Z_BAC); else demo.reprendre(); changer('jeu'); if (mode === 'bac') joueur.arme.jouer('sortie'); });
  };

  // ---------------------------------------------------------- le rythme des rencontres
  // Les ombres attendent dans une réserve : jamais plus de `plafond` à la fois, et peu attaquent ensemble.
  let reserve: (() => void)[] = [], plafond = 2, prochaine = 0;
  const devant = (d: number, ecart = 0.5) => { const a = Math.atan2(regard.x, regard.z) + (Math.random() - 0.5) * ecart * 2; return V(joueur.p.x + Math.sin(a) * d, 0, joueur.p.z + Math.cos(a) * d); };
  const accourt = () => { const a = Math.atan2(regard.x, regard.z) + (Math.random() < 0.65 ? (Math.random() - 0.5) * 1.8 : (Math.random() - 0.5) * 5), d = 24 + Math.random() * 12, L = enArc() ? 1e6 : mode === 'bac' ? 25 : joueur.p.z < -20 && joueur.p.z > -112 ? 15 : 60; let z = joueur.p.z + Math.cos(a) * d; if (mode === 'bac') z = Math.max(LIMITES_BAC.z0 + 2, Math.min(LIMITES_BAC.z1 - 2, z));
    if (mode === 'mer') { const p = pontSous(joueur.p.x, joueur.p.z); if (!p) return null; const ici_ = p.plan.flatMap((r, l) => [...r].map((k, c) => ({ k, ...caseDe(p, l, c) }))).filter((q) => (dedans(q.k) || q.k === ',') && q.k !== '~' && Math.hypot(q.x - joueur.p.x, q.z - joueur.p.z) > 8 && Math.hypot(q.x - joueur.p.x, q.z - joueur.p.z) < 22), q = ici_[Math.floor(Math.random() * ici_.length)]; return q ? ombres.naitre(q.x, q.z, Math.random() < 0.5 ? 'rampe' : 'court') : null; }
    if (mode === 'ruines') { const s = avanceR(joueur.p.x, joueur.p.z), large = /^(place|carrefour|arene|atrium|toit)/.test(pieceEn(joueur.p.x, joueur.p.z)?.nom ?? ''), g = V(joueur.p.x + Math.sin(a) * d * 0.75, 0, joueur.p.z + Math.cos(a) * d * 0.75); if (!large) { const c = lieuR(s), f = Math.sign(regard.x * c.dx - regard.z * c.dn || 1) * (Math.random() < 0.68 ? 1 : -1), q = lieuR(Math.max(0, s + f * (17 + Math.random() * 11))); g.x = q.x + (Math.random() - 0.5) * 11; g.z = q.z + (Math.random() - 0.5) * 11; } contenirRuines(g); for (let k = 0; k < 8 && cite.obstacles.some((b) => !b.mou && b.haut > 0 && Math.hypot(b.x - g.x, b.z - g.z) < (b.r ?? Math.min(b.dx!, b.dz!)) + 0.4); k++) { g.x += (Math.random() - 0.5) * 6; g.z += (Math.random() - 0.5) * 6; contenirRuines(g); } return ombres.naitre(g.x, g.z, Math.random() < 0.5 ? 'rampe' : 'court'); }
    if (mode === 'ciel') { const s = avance5(joueur.p.x, joueur.p.z), g = V(joueur.p.x + Math.sin(a) * d * 0.72, 0, joueur.p.z + Math.cos(a) * d * 0.72), i = ileEn(joueur.p.x, joueur.p.z), large = !!i && (i.r > 18 || i.l > 14); if (!large) { const c = lieu5(s), f = Math.sign(regard.x * c.dx - regard.z * c.dn || 1) * (Math.random() < 0.7 ? 1 : -1), q = lieu5(Math.max(0, Math.min(LONG5, s + f * (15 + Math.random() * 11)))); g.x = q.x + (Math.random() - 0.5) * 8; g.z = q.z + (Math.random() - 0.5) * 8; } contenirCieux(g); for (let k = 0; k < 8 && cieux.obstacles.some((b) => !b.mou && Math.hypot(b.x - g.x, b.z - g.z) < (b.r ?? Math.min(b.dx!, b.dz!)) + 0.5); k++) { g.x += (Math.random() - 0.5) * 6; g.z += (Math.random() - 0.5) * 6; contenirCieux(g); } return ombres.naitre(g.x, g.z, Math.random() < 0.5 ? 'rampe' : 'court'); }
    if (mode === 'mine') { const s = avanceM(joueur.p.z), g = V(joueur.p.x, 0, 0), av = Math.sign(-regard.z || 1) * (Math.random() < 0.6 ? 1 : -1), e = s > 545 && s < 806; if (e) { g.x = joueur.p.x + Math.sin(a) * d * 0.9; g.z = joueur.p.z + Math.cos(a) * d * 0.9; } else { const q = s + av * (15 + Math.random() * 9); g.x = axeM(q) + (Math.random() - 0.5) * 3; g.z = M0 - q; } contenirMine(g); return ombres.naitre(g.x, g.z, Math.random() < 0.5 ? 'rampe' : 'court'); }
    const o = ombres.naitre(Math.max(-L, Math.min(L, joueur.p.x + Math.sin(a) * d)), z, Math.random() < 0.5 ? 'rampe' : 'court'); return o; };
  const surgir = (o: { courent?: number; murs?: number; cachees?: number; tapies?: number; toits?: number; emmurees?: number; geants?: number }) => {
    for (let i = 0; i < (o.toits ?? 0); i++) reserve.push(() => { if (!ombres.surToit(joueur.p, 5, 24)) accourt(); }); for (let i = 0; i < (o.emmurees ?? 0); i++) reserve.push(() => { if (!ombres.emmurer(joueur.p, 5, 20)) ombres.cachee(joueur.p, 6, 24); });
    for (let i = 0; i < (o.tapies ?? 0); i++) reserve.push(() => { if (!ombres.tapir(joueur.p, 5, 17, regard)) ombres.cachee(joueur.p, 6, 24); });
    for (let i = 0; i < (o.murs ?? 0); i++) reserve.push(() => { if (!ombres.surMur(joueur.p, enArc() ? 6 : 12, enArc() ? 20 : 40)) accourt(); }); for (let i = 0; i < (o.cachees ?? 0); i++) reserve.push(() => { ombres.cachee(joueur.p, 10, 34); }); for (let i = 0; i < (o.courent ?? 0); i++) reserve.push(() => { accourt(); });
    for (let i = 0; i < (o.geants ?? 0); i++) reserve.push(() => { const g = ombres.naitre(joueur.p.x - 4, joueur.p.z - (mode === 'bac' ? 22 : 27)); if (g) ombres.grandir(g); });
  };
  const alimenter = (dt: number) => { prochaine -= dt; if (!reserve.length || prochaine > 0 || joueur.pris) return; let n = 0; for (const o of ombres.liste) if (o.vivante && !o.irreelle && o.etat !== 'mime') n++; if (n >= plafond) return; prochaine = 1.6 + Math.random() * 3.2; reserve.shift()!(); };
  /** Une silhouette immobile au loin, qui n'est plus là quand on s'approche. */
  const silhouette = (d: number) => { const p = devant(d, 0.35), o = ombres.naitre(p.x, p.z, 'fige'); if (o) { o.irreelle = true; o.chrono = 14; o.apres = 'fige'; } return o; };
  let traversee = -1;
  const solides_ = () => (mode === 'bac' ? bac.solides : mode === 'sable' ? decor.cibles : mode === 'mine' ? mine.solides : mode === 'mer' ? ocean.solides : mode === 'ruines' ? cite.solides : mode === 'ciel' ? cieux.solides : mode === 'histoire' ? [...monde.solides, ...demo.solides] : monde.solides);
  /** Ce que voient les monstres du bestiaire. */
  const decorMob = (): Scene => ({ t, j: joueur.p, yeux: V(joueur.p.x, joueur.p.y + joueur.yeux, joueur.p.z), regard, vitesse: joueur.vitesse, bruit: joueur.bruit, accroupi: joueur.accroupi, obstacles: monde.obstacles, dire, lampe: lampeOn && panne <= 0, axe: cam.getWorldDirection(V(0, 0, 0)), vise: joueur.arme.visee > 0.5, tire: joueur.bruit > 2.8, elan: joueur.elan > 0, tir: (p) => ici(p, 110, () => son.tir('mosin', ARSENAL.mosin.son, 0.8)), naitre: (x, z) => { const o = ombres.naitre(x, z, 'rampe'); if (o) o.recul = 0.6; }, couvert: (a, b) => monde.couvert(a, b), son: (n, p, g, v = 1) => ici(p, 45, () => n === 'ver' ? son.ver(g) : n === 'pierre' || n === 'eboulis' ? son.pierre(g * 3) : son.cri_(n, g, v)), eteindre: (s) => { panne = Math.max(panne, s); }, peur: (f) => peur.choc(f), secouer: (f) => { joueur.secousse = Math.max(joueur.secousse, f); }, eclats: (p, couleur, n) => part.jet(p, { n, couleur, taille: 0.09, vie: 1.3, vitesse: 3.4, etale: 1, poids: 6, rayon: 0.8 }) });
  const lanceur = new THREE.Raycaster(), dirTir = V(0, 0, 0), bouche = V(0, 0, 0);
let ticFeu = 0, souffleFeu = 0;
  const tirer = (tenu = false) => {
    if (mode === 'sable' && (arc1.cache || arc1.soigne)) return; if (joueur.pris || execution || (mode === 'mer' && !arc3.degainer()) || (mode === 'ruines' && !arc4.degainer())) return; const f = joueur.arme.fiche; if (tenu && f.mode !== 'auto' && f.mode !== 'flammes') return; const r = joueur.tirer(); if (!r) return;
    if (r === 'vide') { if (!tenu || f.mode === 'auto') son.clic(); if (joueur.arme.poche <= 0) conseil('sec', 'Plus une balle. Cours, cache-toi, ou F.'); joueur.arme.recharger(joueur.stress); return; } if (r === 'enraye') { if (!tenu) son.clic(); peur.choc(0.06); conseil('enraye', 'Enrayé ! R pour dégager la culasse.'); return; }
    cam.updateMatrixWorld(true); joueur.arme.bouche.getWorldPosition(bouche); cam.getWorldDirection(dirTir); if (f.mode === 'flammes') { cracher(); return; }
    son.tir(joueur.arme.nom, f.son, joueur.arme.nom === 'mg42' ? 0.72 : 1); retro.eclair = Math.min(1, 0.55 + f.flamme * 0.35);
    const gros = f.flamme, jet = (n: number, couleur: string, o: Partial<import('./particules').Jet>) => part.jet(bouche, { n: Math.round(n * gros), couleur, taille: 0.03, vie: 0.13, vitesse: 13, etale: 0.13, dir: dirTir, poids: 0, ...o });
    jet(16, '#ffc470', { eclat: 2.4, taille: 0.03 * gros }); jet(6, '#ff9a40', { taille: 0.018, vie: 0.5, vitesse: 6, etale: 0.35, poids: 7, eclat: 2 }); jet(f.mode === 'auto' ? 5 : 17, '#8fa09e', { taille: 0.1, vie: 1.5, vitesse: 2.1, etale: 0.2, poids: -0.4, frein: 3.4 });
    if (cam.rotation.x < 0.25 && f.mode !== 'auto') part.jet(V(joueur.p.x + dirTir.x * 1.6, joueur.p.y + 0.05, joueur.p.z + dirTir.z * 1.6), { n: 9 * gros, couleur: '#6e7774', taille: 0.13, vie: 1.3, vitesse: 0.8, etale: 0.9, poids: 0.2, frein: 2.2, rayon: 1.4 }); // le souffle soulève la poussière
    if (leurre >= 0 && Math.hypot(appat.groupe.position.x - joueur.p.x - dirTir.x * 8, appat.groupe.position.z - joueur.p.z - dirTir.z * 8) < 14) { leurre = -1; appat.groupe.visible = false; retro.parasites = 0.2; son.parasite(0.3); peur.choc(0.3); }
    const visee = joueur.arme.visee, base = f.plombs > 1 ? f.dispersion * (1 - visee * 0.25) : (1 - visee * 0.9) * (f.dispersion + joueur.vitesse * 0.003 + joueur.stress * 0.01), axe = dirTir.clone(), solides = solides_();
    if (mode === 'sable') { lanceur.set(cam.position, axe); lanceur.far = f.portee; const m = lanceur.intersectObjects(solides, false)[0]; if (arc1.touche13(cam.position, axe, m?.distance ?? f.portee, f.degats)) { arc1.tirer(cam.position, axe, 0); return; } }
    lanceur.set(cam.position, axe); lanceur.far = f.portee; const droit = f.plombs > 1 ? lanceur.intersectObjects(solides, false)[0] : undefined; let total = 0; const touches = new Set<Ombre>();
    for (let k = 0; k < f.plombs; k++) {
      dirTir.set(axe.x + (Math.random() - 0.5) * base, axe.y + (Math.random() - 0.5) * base, axe.z + (Math.random() - 0.5) * base).normalize(); let mur = droit;
      if (f.plombs === 1 || k < 3) { lanceur.set(cam.position, dirTir); mur = lanceur.intersectObjects(solides, false)[0]; }
      let reste = f.degats, portee = mur?.distance ?? f.portee;
      for (let n = 0; n < (f.traverse ? 4 : 1) && reste > 0; n++) {
        if (n === 0 && betes.liste.length) { const b = betes.viser(cam.position, dirTir, portee); if (b) { const p = cam.position.clone().addScaledVector(dirTir, b.dist); part.jet(p, { n: 14, couleur: '#d6c9ae', taille: 0.06, vie: 0.6, vitesse: 3, etale: 0.8, poids: 7 }); b.mob.toucher(reste * b.k, decorMob()); total += reste * b.k; reste = 0; mur = undefined; break; } }
        const vise = ombres.viser(cam.position, dirTir, portee, touches), elle = n ? null : penchee.viser(cam.position, dirTir, Math.min(portee, vise?.dist ?? portee));
        if (elle) { penchee.toucher(elle.tete, reste); peur.courage += 0.04; total += reste; reste = 0; mur = undefined; } else if (vise) {
          const p = cam.position.clone().addScaledVector(dirTir, vise.dist), pv = vise.ombre.pv; part.jet(p, { n: f.plombs > 1 ? 6 : 16, couleur: '#020305', taille: 0.07, vie: 0.7, vitesse: 3 + f.degats, etale: 0.8, dir: dirTir, poids: 6 }); total += reste;
          if (ombres.toucher(vise.ombre, reste)) { peur.niveau *= 0.93; peur.courage += visee * 0.1; } else if (f.plombs === 1) son.crayon(2); if (f.traverse) { touches.add(vise.ombre); reste -= pv; } else reste = 0; mur = f.traverse ? mur : undefined;
        } else break;
      }
      if (mur && (f.plombs === 1 || k < 7)) { const p = k < 3 || f.plombs === 1 ? mur.point : cam.position.clone().addScaledVector(dirTir, mur.distance), m = mur.object.userData.mannequin; if (m !== undefined) { bac.frapper(m as number, f.degats); total += f.degats; } part.jet(p, { n: f.plombs > 1 ? 5 : 12, couleur: '#b9b6ae', taille: 0.05, vie: 0.7, vitesse: 2.4, etale: 0.7, dir: axe.clone().negate(), poids: 7 }); part.jet(p, { n: 4, couleur: '#8b8883', taille: 0.17, vie: 1.4, vitesse: 0.6, etale: 0.8, poids: 0.1, frein: 2.5 }); if (k === 0 && mur.distance < 50) ici(p, 60, () => son.impact()); }
    }
    if (enArc()) arc.tirer(cam.position, axe, droit?.distance ?? f.portee);
    if (mode === 'bac' && total) { dernierDegat = total; peindrePanneau(); }
  };
  /** Jet de flammes : il colle, il éclaire, il fait fuir. */
  const cracher = () => {
    souffleFeu = 0.14; ticFeu++; const d = dirTir.clone(); part.jet(bouche, { n: 5, couleur: '#ffb04a', taille: 0.16, vie: 0.62, vitesse: 17, etale: 0.075, dir: d, poids: 2, frein: 1.3, eclat: 2.6 }); part.jet(bouche, { n: 3, couleur: '#ff5a1c', taille: 0.42, vie: 0.85, vitesse: 13, etale: 0.11, dir: d, poids: -1.5, frein: 1.5, eclat: 1.6 }); if (ticFeu % 3 === 0) part.jet(bouche.clone().addScaledVector(d, 5), { n: 1, couleur: '#0b0c0d', taille: 0.9, vie: 2, vitesse: 2.4, etale: 0.4, dir: V(d.x, 0.8, d.z), poids: -1.2, frein: 0.8 });
    for (const o of ombres.liste) { if (!o.vivante) continue; const x = o.centre.x - bouche.x, y = o.centre.y - bouche.y, z = o.centre.z - bouche.z, l = Math.hypot(x, y, z); if (l < 13 && (x * d.x + y * d.y + z * d.z) / l > 0.95) { if (o.brule <= 0) ici(o.p, 40, () => son.cri_('cri', 0.6, 1.1)); o.brule = 3.5; o.recul = Math.max(o.recul, 2); } }
    if (betes.liste.length) betes.bruler(cam.position, d, 12, 0.22, decorMob());
    if (penchee.active) { const e = penchee.oeil(), x = e.x - bouche.x, y = e.y - 0.8 - bouche.y, z = e.z - bouche.z, l = Math.hypot(x, y, z); if (l < 13 && (x * d.x + y * d.y + z * d.z) / l > 0.94) penchee.brule = 3; }
    if (ticFeu % 3 === 0) { // le liquide touche, colle et coule : il brûle là où il tombe
      lanceur.set(cam.position, d); lanceur.far = 13; const m = lanceur.intersectObjects(solides_(), false)[0], loin = m ? m.distance : 11; const sol = (x: number, z: number) => V(x, hauteur(x, z) + 0.02, z);
      if (m) { const n = m.face ? m.face.normal.clone().transformDirection(m.object.matrixWorld) : HAUT.clone(); if (n.dot(d) > 0) n.negate(); feu.allumer(m.point, n); if (n.y < 0.5 && m.point.y - hauteur(m.point.x, m.point.z) < 3) feu.allumer(sol(m.point.x + n.x * 0.45, m.point.z + n.z * 0.45), HAUT); }
      const h = Math.hypot(d.x, d.z) || 1, k = Math.min(loin - 0.4, (d.y < -0.05 ? loin : 6 + Math.random() * 5)); if (k > 2.2 && ticFeu % 6 === 0) feu.allumer(sol(cam.position.x + (d.x / h) * k + (Math.random() - 0.5) * 0.9, cam.position.z + (d.z / h) * k + (Math.random() - 0.5) * 0.9), HAUT);
      const c = V(cam.position.x + (d.x / h) * Math.min(loin, 7), 0, cam.position.z + (d.z / h) * Math.min(loin, 7)); ombres.effaroucher(c.x, c.z, 3.4, 1.4);
    }
  };

  // ---------------------------------------------------------- corps à corps
  // La caméra quitte la tête une seconde : on se voit frapper.
  let execution: { type: Coup; t: number; o?: Ombre; elle?: boolean; b?: Mob; m?: number; dx: number; dz: number; cote: number; fait: boolean; /** Coups déjà portés, dans un enchaînement. */ n: number; de: THREE.Vector3; q: THREE.Quaternion } | null = null, dernierCoup: Coup = 'pied', reposCoup = 0, vide: { t: number; n: 'revers' | 'direct' | 'pied'; fait: boolean } | null = null, dernierVide = '';
  let recents: Coup[] = [], /** Pour les essais. */ forceCoup: Coup | undefined;
  const UN = { duree: 1.12, impacts: [0.42] };
  const frapper = () => {
    if (execution || joueur.pris || reposCoup > 0 || etat !== 'jeu') return; if (mode === 'sable' && (arc1.cache || arc1.soigne)) return; if (joueur.abord) { reposCoup = 0.55; if (mode === 'ruines') arc4.cogner(); else arc3.cogner(); return; } let cible: Ombre | undefined, dist = 3.1;
    for (const o of ombres.liste) { if (!o.vivante || o.etat === 'projete' || o.etat === 'emmure' || o.etat === 'toit') continue; const x = o.p.x - joueur.p.x, z = o.p.z - joueur.p.z, d = Math.hypot(x, z), g = o.ech > 1.6 ? 1.6 : 0; if (d - g < dist && (d < 1.4 || (x * regard.x + z * regard.z) / d > 0.35) && Math.abs(o.p.y - joueur.p.y) < (o.etat === 'mur' ? 3.4 : 2)) { cible = o; dist = d - g; } } // toutes : géants, collées aux murs, cachées, hallucinations
    const bete = betes.liste.length ? betes.proche(joueur.p, regard.x, regard.z, Math.min(3.3, dist + 0.3)) : null; if (bete) cible = undefined; // le bestiaire aussi se bat au corps à corps
    const px = penchee.p.x - joueur.p.x, pz = penchee.p.z - joueur.p.z, pd = Math.hypot(px, pz), elle = !cible && !bete && penchee.active && pd < 3.3 && (px * regard.x + pz * regard.z) / pd > 0.35, m = !cible && !elle && !bete && mode === 'bac' ? bac.proche(joueur.p, regard.x, regard.z, 2.6) : -1;
    joueur.arme.jouerCoup();
    if (!cible && !elle && !bete && m < 0) { const l = (joueur.arme.desarmee ? ['pied'] as const : ['revers', 'direct', 'pied'] as const).filter((x) => joueur.arme.desarmee || x !== dernierVide), n = l[Math.floor(Math.random() * l.length)] as 'revers' | 'direct' | 'pied'; dernierVide = n; vide = { t: 0, n, fait: false }; reposCoup = 0.62; joueur.arme.fouetter(n); return; } // personne : il frappe quand même
    reposCoup = 1.3;
    const x = bete ? bete.p.x - joueur.p.x : cible ? cible.p.x - joueur.p.x : elle ? px : regard.x, z = bete ? bete.p.z - joueur.p.z : cible ? cible.p.z - joueur.p.z : elle ? pz : regard.z, l = Math.hypot(x, z) || 1, proche_ = !joueur.arme.desarmee && joueur.arme.balles > 0 && !joueur.arme.enraye && joueur.arme.fiche.mode !== 'flammes' && Math.random() < 0.7, colosse = !!bete?.mob.lourd || (!!cible && (cible.ech > 1.6 || cible.etat === 'mue')), dur = !elle && m < 0 && (forceCoup || Math.random() < 0.62), courts: Coup[] = colosse ? ['pied', 'epaule', 'retourne', 'crosse', 'balayage', ...(proche_ ? ['bout' as const] : [])] : ['pied', 'crosse', 'casque', 'genou', 'coude', 'retourne', 'balayage', 'epaule', ...(proche_ && !elle ? ['bout' as const] : [])], longs: Coup[] = colosse ? ['decolle', 'decolle', 'lame', 'acheve'] : ['lame', 'brise', 'projette', 'acheve', ...(proche_ && joueur.arme.balles > 3 ? ['rafale' as const] : [])], choix: Coup[] = cible?.etat === 'flaque' ? ['ecrase'] : (dur ? longs : courts).filter((c) => (colosse ? c !== dernierCoup || c === 'decolle' : !recents.includes(c))), choix_ = joueur.arme.desarmee ? choix.filter((c) => !['crosse', 'lame', 'rafale', 'acheve', 'decolle'].includes(c)) : choix, type = forceCoup ?? choix_[Math.floor(Math.random() * choix_.length)] ?? 'pied'; dernierCoup = type; if (cible?.irreelle) { cible.irreelle = false; cible.pv = 0.1; } if (cible?.etat === 'mur') cible.p.y = hauteur(cible.p.x, cible.p.z); recents = [type, ...recents].slice(0, 4);
    cine.equiper(joueur.arme.nom); betes.tenu = bete?.mob ?? null; execution = { type, t: 0, o: cible, elle, b: bete?.mob, m: m >= 0 ? m : undefined, dx: x / l, dz: z / l, cote: Math.random() < 0.5 ? 1 : -1, fait: false, n: 0, de: cam.position.clone(), q: cam.quaternion.clone() }; joueur.pris = true; joueur.vise = false;
    if (cible && !colosse) { cible.mur = cible.planque = undefined; if (cible.etat !== 'flaque') { cible.etat = 'fige'; cible.apres = 'rampe'; } cible.chrono = 3; cible.bug = 0; }
  };
  const jouerCoup = (dt: number) => {
    const e = execution!, L = LONGS[e.type] ?? UN, long = L !== UN, der = L.impacts[L.impacts.length - 1], colosse = !!e.o && (e.o.ech > 1.6 || e.o.etat === 'geant' || e.o.etat === 'mue'), k0 = e.t / L.duree;
    e.t += dt * (long && k0 > der - 0.045 && k0 < der + 0.05 ? 0.42 : 1); // le dernier coup s'étire
    const k = Math.min(1, e.t / L.duree), a = Math.atan2(e.dx, e.dz), P = joueur.p, dedans = THREE.MathUtils.smoothstep(k, 0, long ? 0.1 : 0.13), dehors = THREE.MathUtils.smoothstep(k, long ? 0.9 : 0.84, 1), m = dedans * (1 - dehors);
    const haut = e.type === 'decolle' && !e.b?.lourd && !colosse ? 0.35 : 1; // il ne saute haut que sur ce qui est haut
    heros.groupe.visible = m > 0.25; heros.groupe.position.set(P.x, P.y, P.z); heros.groupe.rotation.y = a; heros.frapper(e.type, k); if (haut < 1 && heros.bassin.position.y > 0.95) heros.bassin.position.y = 0.95 + (heros.bassin.position.y - 0.95) * haut; cine.lame.visible = e.type === 'lame' || e.type === 'decolle'; cine.arme.visible = !joueur.arme.desarmee; joueur.corps.groupe.visible = false; joueur.arme.groupe.visible = false;
    if (e.b && !e.fait) { const T = e.b, u = Math.min(1, dt * 12); if (T.lourd) { const q = T.cibles()[T.touche]?.[0]; if (q) { joueur.p.x += (q.x - e.dx * 1.2 - joueur.p.x) * u; joueur.p.z += (q.z - e.dz * 1.2 - joueur.p.z) * u; } } else { const d = EFFETS[e.type].dist + T.marge; T.amener(P.x + e.dx * d, P.z + e.dz * d, u); } }
    if (colosse && !e.fait) { const o = e.o!, u = Math.min(1, dt * 9); joueur.p.x += (o.p.x - e.dx * 1.5 - joueur.p.x) * u; joueur.p.z += (o.p.z - e.dz * 1.5 - joueur.p.z) * u; } // il va au contact de la jambe
    else if (e.o && !e.fait && e.type !== 'ecrase') { let d = EFFETS[e.type].dist; const o = e.o; o.porte = 0; if (e.type === 'projette') { const w = THREE.MathUtils.smoothstep(k, 0.26, 0.6); d = 0.9 * Math.cos(w * Math.PI); o.porte = Math.sin(w * Math.PI) * 1.75; o.cap = a + w * 3; } if (e.type === 'brise') o.porte = 0.28 * THREE.MathUtils.smoothstep(k, 0.42, 0.51) * (1 - THREE.MathUtils.smoothstep(k, 0.68, 0.75)); if (e.type === 'lame') o.porte = 0.2 * THREE.MathUtils.smoothstep(k, 0.4, 0.45) * (1 - THREE.MathUtils.smoothstep(k, 0.6, 0.67)); o.p.x += (P.x + e.dx * d - o.p.x) * Math.min(1, dt * 16); o.p.z += (P.z + e.dz * d - o.p.z) * Math.min(1, dt * 16); }
    for (const q of L.impacts) if (k >= q - 0.13 && k0 < q - 0.13) son.fend(); // l'air siffle juste avant l'impact
    const E = EFFETS[e.type], H = e.type === 'rafale' ? (e.n ? 0.35 : 0.5) : e.type === 'projette' ? (e.n ? 0.2 : 1.2) : e.type === 'lame' ? [1.05, 1.3, 1.5][Math.min(2, e.n)] : e.type === 'brise' ? [1.6, 1.15, 1.2][Math.min(2, e.n)] : e.type === 'decolle' ? 1.6 + 0.9 * haut : E.haut, dv = e.type === 'projette' && e.n ? -0.7 : 1.1, h = V(P.x + e.dx * dv, P.y + H, P.z + e.dz * dv), rouge = e.b ? '#4a0a0c' : '#020305';
    /** Une balle à bout portant. */
    const feuProche = () => { const f = joueur.arme.fiche, b = heros.mains[0].getWorldPosition(V(0, 0, 0)).addScaledVector(V(e.dx, 0, e.dz), 0.35); joueur.arme.balles = Math.max(0, joueur.arme.balles - 1); joueur.bruit = 3; son.tir(joueur.arme.nom, f.son); retro.eclair = 1; lueur.position.copy(b); lueur.intensity = 160; part.jet(b, { n: 26, couleur: '#ffc470', taille: 0.05, vie: 0.16, vitesse: 11, etale: 0.35, dir: V(e.dx, e.type === 'rafale' ? -1.4 : 0.1, e.dz), poids: 0, eclat: 2.4 }); part.jet(b, { n: 16, couleur: '#8fa09e', taille: 0.13, vie: 1.4, vitesse: 1.6, etale: 0.4, dir: V(e.dx, 0.3, e.dz), poids: -0.4, frein: 3 }); };
    /** Le jet gicle vers la caméra, puis retombe. */
    const gerbe = (n: number, f: number) => { part.jet(h, { n, couleur: rouge, taille: 0.1, vie: 0.9, vitesse: 5.5 * f, etale: 0.55, dir: V(e.dx, 0.45, e.dz), poids: 9 }); part.jet(h, { n: Math.round(n * 0.4), couleur: rouge, taille: 0.05, vie: 0.7, vitesse: 7 * f, etale: 0.3, dir: V(e.dz * e.cote, 0.5, -e.dx * e.cote), poids: 9 }); part.jet(h, { n: 8, couleur: '#cfe0dd', taille: 0.05, vie: 0.16, vitesse: 6, etale: 1, poids: 0, eclat: 1.6 }); };
    if (e.n < L.impacts.length - 1 && k >= L.impacts[e.n]) { // les premiers coups d'un enchaînement
      const n = e.n++, lame = e.type === 'lame' || e.type === 'decolle'; retro.gel = 0.035; joueur.secousse = Math.max(joueur.secousse, 0.7); if (e.type === 'rafale' && n > 0) feuProche(); else { son.heurte(lame ? 'choc' : e.type === 'acheve' ? 'crosse' : e.type === 'projette' ? 'choc' : n === 0 && e.type === 'brise' ? 'crosse' : 'botte'); if (lame) { son.mecanique('lame'); son.dechirure(); } } if (e.type === 'projette' && n === 1) { son.tombe(); part.jet(h, { n: 40, couleur: poussiere(), taille: 0.2, vie: 1.1, vitesse: 3, etale: 1, dir: HAUT, poids: 1, frein: 2, rayon: 0.5 }); } gerbe(lame ? 54 : 34, 0.85); if (e.o) { e.o.bug = 0.09; e.o.typeBug = 3; ici(e.o.p, 30, () => son.ombre(e.o!.graine, 'blesse', 0.5, e.o!.ech)); } if (e.b) ici(e.b.p, 30, () => son.cri_('os', 0.7, 0.9 + Math.random() * 0.3));
    }
    if (!e.fait && k >= der) {
      e.fait = true; e.n = L.impacts.length; if (e.o) e.o.porte = 0; retro.gel = long ? 0.085 : 0.06; joueur.secousse = 1; son.heurte(e.type === 'crosse' || e.type === 'casque' || e.type === 'acheve' || e.type === 'brise' ? 'crosse' : e.type === 'pied' || e.type === 'retourne' || e.type === 'balayage' || e.type === 'ecrase' || e.type === 'genou' || e.type === 'projette' || e.type === 'decolle' ? 'botte' : 'choc'); if (e.type === 'lame') { son.dechirure(); son.mecanique('lame'); } if (long) { son.craque(); if (Math.random() < 0.5) sang.gicler(e.cote, 0.35); } if (e.type !== 'ecrase' && e.type !== 'projette') plusTard(0.62, () => son.tombe()); if (e.type === 'bout' || e.type === 'rafale') feuProche(); gerbe(long ? 130 : 60, long ? 1.25 : 1); if (long) part.jet(h, { n: 60, couleur: rouge, taille: 0.17, vie: 1.3, vitesse: 3.4, etale: 1, dir: HAUT, poids: 8, rayon: 0.25 });
      if (e.o) { if (e.type === 'ecrase') ombres.achever(e.o); else if (colosse) { ombres.ebranler(e.o, e.type === 'bout' ? Math.max(3, joueur.arme.fiche.degats * joueur.arme.fiche.plombs) : long ? E.degats : 2); part.jet(h, { n: 90, couleur: '#020305', taille: 0.16, vie: 1.1, vitesse: 6, etale: 0.9, dir: HAUT, poids: 7 }); } else if (e.type === 'projette' || e.type === 'rafale') ombres.achever(e.o); else ombres.projeter(e.o, e.dx, e.dz, E.force, E.degats); const v = e.o; plusTard(0.16, () => ici(v.p, 30, () => son.ombre(v.graine, 'blesse', 0.55, v.ech))); peur.defouler(); }
      if (e.b && betes.liste.includes(e.b)) { const b = e.b, n = e.type === 'bout' ? 3 : long ? 4.2 : 1.6; betes.tenu = null; b.frapper(n, e.dx, e.dz, E.force, decorMob()); part.jet(h, { n: 60, couleur: '#3a0a0c', taille: 0.12, vie: 1, vitesse: 5, etale: 0.8, dir: HAUT, poids: 8 }); dernierDegat = n; if (mode === 'bac') peindrePanneau(); peur.defouler(); }
      if (e.elle) { penchee.repousser(e.dx, e.dz); peur.defouler(0.8); } if (e.m !== undefined) { bac.frapper(e.m, long ? 8 : 4); dernierDegat = 0.6; peindrePanneau(); }
      for (const o of ombres.liste) if (o !== e.o && o.p.distanceTo(P) < 5) o.recul = Math.max(o.recul, long ? 1.6 : 1.1);
    }
    // la caméra : de côté ; pour les longs, elle tourne autour d'eux et se rapproche du dernier coup
    const s = e.cote, tour = long ? (k - 0.35) * 1.5 : 0, pres = long ? 0.45 * THREE.MathUtils.smoothstep(k, der - 0.16, der) * (1 - THREE.MathUtils.smoothstep(k, der + 0.06, 0.95)) : 0.25 * THREE.MathUtils.smoothstep(k, 0.3, 0.45), rr = (e.type === 'decolle' ? 2.7 : long ? 2.15 : 1.9) - pres, an = tour * s, ux = e.dz * s, uz = -e.dx * s, lx = ux * Math.cos(an) - e.dx * Math.sin(an) * s, lz = uz * Math.cos(an) - e.dz * Math.sin(an) * s, bas = long ? 1.25 - 0.75 * THREE.MathUtils.smoothstep(k, 0.12, der) : 1.3 - 0.35 * THREE.MathUtils.smoothstep(k, 0.1, 0.5), cx = P.x + lx * rr - (long ? 0 : e.dx * 0.55), cz = P.z + lz * rr - (long ? 0 : e.dz * 0.55), cy = P.y + bas, oeil = V(cx, cy, cz), but = V(P.x + e.dx * (e.type === 'projette' && k > 0.5 ? -0.3 : 0.6), P.y + (e.type === 'ecrase' || e.type === 'balayage' ? 0.6 : e.type === 'rafale' || (e.type === 'projette' && k > 0.5) ? 0.85 : e.type === 'decolle' ? 1.2 + 1.1 * haut * THREE.MathUtils.smoothstep(k, 0.16, 0.36) * (1 - THREE.MathUtils.smoothstep(k, 0.76, 0.92)) : 1.1), P.z + e.dz * (e.type === 'projette' && k > 0.5 ? -0.3 : 0.6)), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(oeil, but, HAUT)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s * (0.09 + (long ? 0.12 * THREE.MathUtils.smoothstep(k, der - 0.1, der) : 0))));
    // la caméra ne traverse pas les murs
    if (monde.couvert(V(P.x, P.y + 1.2, P.z), oeil)) oeil.lerp(V(P.x, P.y + 1.5, P.z), 0.55);
    const tr = joueur.secousse ** 2 * 0.07, fp = V(P.x, P.y + joueur.yeux, P.z), qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a + Math.PI, 0, 'YXZ')); cam.position.copy(k < 0.5 ? e.de : fp).lerp(oeil, m).add(V((Math.random() - 0.5) * tr, (Math.random() - 0.5) * tr, 0)); cam.quaternion.copy(k < 0.5 ? e.q : qf).slerp(q, m); cam.fov = 70 - 14 * m - (long ? 9 * THREE.MathUtils.smoothstep(k, der - 0.12, der) * m : 0); cam.updateProjectionMatrix();
    if (k >= 1) { execution = null; cine.lame.visible = false; betes.tenu = null; immun = Math.max(immun, 0.9); joueur.pris = false; heros.groupe.visible = false; joueur.lacet = a + Math.PI; joueur.tangage = 0; if (e.o) e.o.porte = 0; if (e.o && e.type !== 'ecrase' && e.o.vivante) e.o.recul = Math.max(e.o.recul, 2.5); }
  };

  // ---------------------------------------------------------- le bac à sable
  let iMob = 0; let dernierDegat = 0, ralenti = false, effrois = false, numero = 0;
  const peindrePanneau = () => {
    const a = joueur.arme, l = (k: string, m: string, on = false) => `<div${on ? ' class="actif"' : ''}><b>${k}</b>${tr(m)}</div>`;
    $('panneau').innerHTML = NOMS.map((n, i) => l(String(i + 1), ARSENAL[n].nom, a.nom === n)).join('') + l(toucheAgir(), 'ramasser sur la table') + '<hr>' + l('G', 'une ombre') + l('H', 'une ombre cachée') + l('J', 'la Penchée') + l('K', 'un géant') + l('N', 'tout effacer') + '<hr>' + `<div>${tr('Bestiaire (pas encore dans le jeu)')}</div>` + l('X', FICHES[MOBS[iMob]].nom, true) + `<div style="color:#9fb0b2;font-size:13px">${tr(FICHES[MOBS[iMob]].idee)}</div>` + l('C', 'l’appeler') + l('7 8', `${tr('taille')} ${FICHES[MOBS[iMob]].taille.toFixed(1)}`) + l('9 0', `${tr('vitesse')} ${FICHES[MOBS[iMob]].vitesse.toFixed(1)}`) + '<hr>' + l('U', 'recharge suivante') + l('I', 'enrayage suivant') + l('B', 'ralenti', ralenti) + l('O', 'invincible', invincible) + l('P', 'sursauts aléatoires', effrois) + `<hr>${tr('Dernier tir :')} ${dernierDegat ? dernierDegat.toFixed(1).replace('.', langue === 'fr' ? ',' : '.') : '–'} ${tr('dégâts')}`;
  };
  const commandeBac = (c: string) => {
    { const f = FICHES[MOBS[iMob]], q: Record<string, () => void> = { KeyX: () => { iMob = (iMob + 1) % MOBS.length; }, Digit7: () => { f.taille = Math.max(0.3, f.taille - 0.1); }, Digit8: () => { f.taille += 0.1; }, Digit9: () => { f.vitesse = Math.max(0, f.vitesse - 0.3); }, Digit0: () => { f.vitesse += 0.3; }, KeyC: () => { const p = devant(11, 0.3); betes.naitre(MOBS[iMob], Math.max(-24, Math.min(MOBS[iMob] === 'appat' ? 24 : 20, p.x)), Math.max(LIMITES_BAC.z0 + 2, Math.min(LIMITES_BAC.z1 - 2, p.z)), bac.couloir); if (MOBS[iMob] === 'appat') dire('Il attend au fond du couloir, à droite.', 4); } }; if (q[c]) { q[c](); peindrePanneau(); return; } }
    if (c.startsWith('Digit')) { const n = NOMS[+c.slice(5) - 1]; if (n) { joueur.arme.changer(n); son.prechauffer(n, ARSENAL[n].son); setTimeout(peindrePanneau, 350); } return; }
    const p = devant(16, 0.6), x = Math.max(-24, Math.min(24, p.x)), z = Math.max(LIMITES_BAC.z0 + 2, Math.min(LIMITES_BAC.z1 - 2, p.z)); ombres.jetons = 2;
    switch (c) { case 'KeyG': ombres.naitre(x, z, Math.random() < 0.5 ? 'rampe' : 'court'); break; case 'KeyH': if (Math.random() < 0.5) ombres.cachee(joueur.p, 6, 30); else ombres.surMur(joueur.p, 6, 30); break; case 'KeyJ': penchee.apparaitre(x, z); break; case 'KeyK': { const g = ombres.naitre(x, z); if (g) ombres.grandir(g); break; } case 'KeyN': betes.vider(); ombres.vider(); penchee.disparaitre(); feu.vider(); sang.vider(); peur.vider(); vie = VIE_MAX; break;
      case 'KeyU': joueur.arme.montrer('recharge', numero++); break; case 'KeyI': joueur.arme.montrer('enraye', numero++); son.mecanique('enraye'); break; case 'KeyB': ralenti = !ralenti; break; case 'KeyO': invincible = !invincible; $<HTMLInputElement>('invincible').checked = invincible; break; case 'KeyP': effrois = !effrois; break; } peindrePanneau();
  };

  // ---------------------------------------------------------- objets
  const place = (x: number, z: number) => { for (let k = 0; k < 60; k++) { const a = k * 2.4, r = Math.sqrt(k) * 0.7, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!monde.obstacles.some((o) => Math.hypot(o.x - X, o.z - Z) < (o.r ?? Math.hypot(o.dx!, o.dz!)) + 0.7)) return V(X, hauteur(X, Z), Z); } return V(x, hauteur(x, z), z); };
  const postes = [place(3.4, 51), place(-3.2, -74), place(3.5, -199), V(-3.4, 0, Z_BAC - 1.5)].map((p, i) => new Poste(p, i % 2 ? 0.5 : -0.4)); postes.forEach((r, i) => { (i === 3 ? bac.groupe : monde.groupe).add(r.groupe); monde.obstacles.push({ x: r.p.x, z: r.p.z, r: 0.42, bas: r.p.y - 1, haut: r.p.y + 0.8 }); });
  const objets: Objet[] = [
    ...postes.map((r, i): Objet => ({ p: r.p.clone().add(V(0, 0.6, 0)), portee: 1.9, texte: () => r.reste > 0 ? 'Éteindre le poste' : 'Allumer le poste', actif: () => mode === (i === 3 ? 'bac' : 'histoire'), faire: () => { son.mecanique('sec'); son.mecanique('visse'); r.reste = r.reste > 0 ? 0 : 15; r.attente = 0.5; if (r.reste && i <= 3) conseil('poste', 'Elles vont l’écouter. Profites-en.'); } })),
    ...bac.etal.map((a): Objet => ({ p: a.p, portee: 2, texte: () => tr('Ramasser :') + ' ' + ARSENAL[a.nom].nom, actif: () => mode === 'bac' && joueur.arme.nom !== a.nom, faire: () => { son.mecanique('manche'); joueur.arme.changer(a.nom); son.prechauffer(a.nom, ARSENAL[a.nom].son); setTimeout(peindrePanneau, 350); } })),
  ];
  // ---------------------------------------------------------- l'arc I
  const titre = (m: string, sous: string, d: number) => { const e = $('titre'); e.innerHTML = m ? `<span>${tr(m)}</span><small>${tr(sous)}</small>` : ''; e.classList.toggle('visible', !!m); if (m) setTimeout(() => e.classList.remove('visible'), d * 1000); };
  const paupieres = (k: number) => { const h = `${Math.max(0, 52 * (1 - k))}%`; for (const e of $('paupieres').children) (e as HTMLElement).style.height = h; };
  const regie: Regie = { lampe: () => lampeOn && panne <= 0, couperLampe: () => { if (lampeOn) { lampeOn = false; son.clic(); } }, allumer: () => { lampeOn = true; }, vie: () => vie, panne: (s) => { panne = Math.max(panne, s); }, obstacles: monde.obstacles, couvert: (a, b) => monde.couvert(a, b), cam, scene, joueur, cine, son, peur, ombres, penchee, part, retro, ciel, soeur: appat, hemi, soleil, regard, postes, feu, dire, plusTard, ici, titre, paupieres, sursaut,
    mourir: (m) => mourir(m), gicler: (c, f) => sang.gicler(c, f), mortel: (d) => !invincible && peur.sangFroid <= 0 && vie <= d, soigner: (n) => { vie = Math.min(VIE_MAX, vie + n); }, retour: () => location.reload(), piege: () => leurre >= 0,
    pieger: (p) => { pLeurre.copy(p); leurre = 100; appat.groupe.position.copy(p); appat.groupe.rotation.y = Math.atan2(p.x - joueur.p.x, p.z - joueur.p.z); appat.tete.rotation.set(0, 0, 0); appat.groupe.visible = true; son.silence(2); },
    changer: (e) => changer(e), surgir: (o) => surgir(o), rythmer: (p, j) => { plafond = p; ombres.jetons = j; }, calmer: () => { reserve = []; ombres.vider(); penchee.disparaitre(); traversee = -1; passeur.groupe.visible = false; },
    traverser: (z) => { traversee = 0; passeur.groupe.scale.setScalar(COLOSSE); passeur.groupe.rotation.set(0, 0, 0); passeur.phase = 0; passeur.groupe.position.set(joueur.p.x - 330, 2, z - 60); passeur.groupe.visible = true; son.trompe(1.4); },
    blesser: (d, x, z) => { if (peur.sangFroid > 0) { joueur.secousse = 1; return; } if (!invincible) vie -= d; sansCoup = 0; immun = 2; sang.gicler(joueur.heurter(x, z, 1.6), 1); son.blesse(2); peur.choc(0.3); if (vie <= 0) mourir(); },
    fin: () => { document.exitPointerLock?.(); document.body.dataset.etat = 'credits'; }, jouable: () => etat === 'jeu', temps: () => t };
  // ---------------------------------------------------------- l'arc V regarde en arrière
  /** Le désert de l'arc I à la place du ciel, le temps d'un plan. */
  let auDesert = false; const NUIT = new THREE.Color('#2b3554');
  const ailleurs = (on: boolean) => { if (on === auDesert) return; auDesert = on; decor.groupe.visible = on; cieux.groupe.visible = !on && mode === 'ciel'; if (!on) return; ciel.approcher(1); habiller(NUIT, 0.0043, '#8496cc', '#4b4741', 1.5, '#e9ecff', 3.1); ciel.teinter(NUIT, true); retro.teinte.set(0.86, 0.96, 1.16); retro.verse = 0.26; };
  const habiller = (b: THREE.Color, d: number, c: string, sol: string, i: number, j: string, k: number) => { const f = scene.fog as THREE.FogExp2; f.color.copy(b); f.density = d; part.brume(b, d * 1.1); hemi.color.set(c); hemi.groundColor.set(sol); hemi.intensity = i; soleil.color.set(j); soleil.intensity = k; };
  /** Une image de chaque arc passé, prise une fois pour toutes. */
  const souvenirs = () => {
    const G = [decor.groupe, mine.groupe, ocean.groupe, cite.groupe, monde.groupe, lointain.groupe, cieux.groupe, bac.groupe, ombres.groupe, betes.groupe, joueur.corps.groupe, cam, appat.groupe, part.points], avant_ = G.map((g) => g.visible), c = new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000), l: THREE.Texture[] = [], vis = heros.groupe.visible, p0 = joueur.p.clone(), cible0 = soleil.target.position.clone(), sp = soleil.position.clone();
    const prendre = (g: THREE.Group[], p: THREE.Vector3, but: THREE.Vector3, prep: () => void) => { for (const q of G) q.visible = g.includes(q as THREE.Group); prep(); c.position.copy(p); c.lookAt(but); c.updateMatrixWorld(); ciel.groupe.position.copy(p); soleil.target.position.copy(p); soleil.position.copy(DIR_OEIL).multiplyScalar(120).add(p); const rt = new THREE.WebGLRenderTarget(512, 320, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.NearestFilter }); rendu.setRenderTarget(rt); rendu.render(scene, c); rendu.setRenderTarget(null); l.push(rt.texture); };
    const debout_ = (p: THREE.Vector3) => { cine.acteur(heros, p.x, p.z, Math.PI, 1, 0, 0, 'arme', p.y); }; ciel.approcher(1); const a = lieuActe(9, -0.2), sable = (enfoui: number) => () => { debout_(a.clone().setY(a.y - enfoui)); habiller(NUIT, 0.0043, '#8496cc', '#4b4741', 1.5, '#e9ecff', 3.1); ciel.teinter(NUIT, true); ciel.saigner(0); decor.avancer(0.01, t, a); };
    prendre([decor.groupe], a.clone().add(V(1.6, 1.7, 5)), a.clone().add(V(-0.6, 2.4, -12)), sable(0));
    prendre([monde.groupe], V(0.4, hauteur(0, 100) + 1.7, 106), V(1, 7, 60), () => { debout_(V(0, hauteur(0, 100), 100)); habiller(BRUME, 0.0062, '#7fa9ab', '#4a4f4a', 1.45, '#d8f0e6', 2.7); ciel.teinter(BRUME, false); });
    prendre([ocean.groupe], V(axeO(300) + 3, 3.2, -7000 - 296), V(axeO(330), 3, -7000 - 345), () => { heros.groupe.visible = false; const R = new THREE.Color('#5a2526'); habiller(R, 0.0052, '#dca9a0', '#54292a', 1.9, '#ffc0a4', 2.6); ciel.teinter(R, true); ciel.saigner(1); });
    prendre([cite.groupe], V(2, 2.2, N0 - 16), V(1, 12, N0 - 80), () => { debout_(V(-1, solRuines(-1, N0 - 22), N0 - 22)); cite.avancer(0.01, t, V(2, 2, N0 - 16)); });
    prendre([decor.groupe], a.clone().add(V(-1.7, 1.3, 4.2)), a.clone().add(V(0.6, 1.2, -9)), sable(0.55));
    G.forEach((g, i) => { g.visible = avant_[i]; }); heros.groupe.visible = vis; joueur.p.copy(p0); soleil.target.position.copy(cible0); soleil.position.copy(sp); ciel.saigner(0); return l;
  };
  const arc5: Arc5 = new Arc5({ ...regie, cieux, betes, eteindre: (s) => { panne = Math.max(panne, s); }, scene_: () => decorMob(), ailleurs, souvenirs, desertLieu: (o) => { o.position.copy(lieuActe(5.2, 0.2)); o.position.y -= 0.04; o.rotation.set(0, Math.PI - 0.25, 0); }, ajouterObstacles: (l) => { monde.obstacles.push(...l); } }); arc5.glace(glace.texture);
  const arc4: Arc4 = new Arc4({ ...regie, fin: () => monter(), cite, betes, eteindre: (s) => { panne = Math.max(panne, s); }, scene_: () => decorMob() }), arc3: Arc3 = new Arc3({ ...regie, fin: () => entrer(), ocean, betes, eteindre: (s) => { panne = Math.max(panne, s); } }), arc1: Arc1 = new Arc1({ ...regie, fin: () => descendre() }, decor), arc2 = new Arc2({ ...regie, fin: () => embarquer(), rythmer: (p, j) => regie.rythmer(Math.min(p, 8), Math.min(j, 3)), mine, betes, eteindre: (s) => { panne = Math.max(panne, s); } }); let arc: Arc1 | Arc2 | Arc3 | Arc4 | Arc5 = arc1;
  objets.push(...arc1.objets, ...arc2.objets, ...arc3.objets, ...arc4.objets, ...arc5.objets);
  demo.brancher({ ...regie, fin: () => { document.exitPointerLock?.(); document.body.dataset.etat = 'credits'; }, betes, eteindre: (s) => { panne = Math.max(panne, s); }, scene_: () => decorMob(), scenes: { ouverture: introduction, vallee, fin: finale }, silhouette: (d) => { silhouette(d); } }); objets.push(...demo.objets);
  let vise_: Objet | null = null;
  /** L'objet qu'on regarde, à portée de main. */
  const chercherObjet = () => { let m = 0.66; vise_ = null; if (etat !== 'jeu' || joueur.pris || execution) return; cam.getWorldDirection(dirObj); for (const o of objets) { if (!o.actif()) continue; const x = o.p.x - cam.position.x, y = o.p.y - cam.position.y, z = o.p.z - cam.position.z, l = Math.hypot(x, y, z); if (Math.hypot(x, z) > o.portee) continue; const c = (x * dirObj.x + y * dirObj.y + z * dirObj.z) / l; if (c > m) { m = c; vise_ = o; } } };
  const dirObj = V(0, 0, 0); let inviteVue = '';
  const interagir = () => { if (vise_ && etat === 'jeu') vise_.faire(); };
  const vivreObjets = (dt: number) => {
    ombres.appat = null; for (const r of postes) { r.avancer(dt, t); if (r.reste <= 0) continue; ombres.appat = r.p; r.attente -= dt; if (r.attente < 0) { r.attente = 1.1 + Math.random() * 0.8; ici(r.p, 55, () => son.poste()); } }
    for (const a of bac.etal) a.g.visible = joueur.arme.nom !== a.nom; chercherObjet(); const m = (vise_ as Objet | null)?.texte() ?? ''; if (m !== inviteVue) { inviteVue = m; if (m) $('invite').innerHTML = `<b>${toucheAgir()}</b>` + tr(m); $('invite').classList.toggle('visible', !!m); }
  };

  // ---------------------------------------------------------- un pas de temps
// Le metteur en peur. Il laisse le silence travailler, ment sur la direction, et ne se répète pas.
  let leurre = -1, effroiElle = 0; const pLeurre = V(0, 0, 0);
  const derriere = (d: number) => V(joueur.p.x - regard.x * d, joueur.p.y + 1, joueur.p.z - regard.z * d), autour = (d: number) => { const a = Math.random() * 6.283; return V(joueur.p.x + Math.sin(a) * d, joueur.p.y + 1, joueur.p.z + Math.cos(a) * d); };
  const EFFROIS: Record<string, () => void> = {
    // --- des riens
    rire: () => ici(autour(17), 40, () => son.enfant('rire')), pleurs: () => ici(autour(20), 45, () => son.enfant('pleurs')), appel: () => ici(derriere(9), 30, () => son.enfant('ouEsTu')), archet: () => son.archet(1), dents: () => ici(autour(8), 26, () => son.cri_('dents', 0.8)), pierre: () => ici(derriere(7), 40, () => son.pierre(2)),
    pas: () => { for (let i = 0; i < 5; i++) plusTard(i * 0.46, () => ici(derriere(7 - i), 18, () => son.pas(true, 1.5))); },
    // l'ambiance s'éteint. Rien ne vient. C'est pire.
    vide: () => { son.silence(8); if (Math.random() < 0.5) plusTard(7, () => ici(derriere(1.2), 4, () => son.chuchoter(1.2))); },
    // --- voir
    silhouette: () => { silhouette(26); }, lampe: () => { panne = 1.6; ici(derriere(5), 20, () => son.cri_('gorge', 0.8)); },
    // on t'appelle à gauche ; elle est à droite
    diversion: () => { const s = Math.random() < 0.5 ? 1 : -1, g = V(joueur.p.x + regard.z * 9 * s, joueur.p.y + 1, joueur.p.z - regard.x * 9 * s); ici(g, 30, () => son.enfant('ouEsTu', 1.2)); plusTard(2.6, () => { const o = ombres.naitre(joueur.p.x - regard.z * 7 * s, joueur.p.z + regard.x * 7 * s, 'fige'); if (o) { o.irreelle = true; o.chrono = 5; o.apres = 'fige'; } }); },
    suiveuse: () => { const p = derriere(13), o = ombres.naitre(p.x, p.z, 'traque'); if (o) { o.irreelle = Math.random() < 0.45; o.chrono = 0; } },
    apparition: () => { panne = 1.8; son.silence(3); plusTard(1.7, () => { const p = devant(4.4, 0.05), o = ombres.naitre(p.x, p.z, 'fige'); if (o) { o.irreelle = true; o.chrono = 0.7; o.apres = 'fige'; } son.cri(false); sursaut(0.34); plusTard(0.6, () => { if (o) { o.vivante = false; o.mort = 1; } }); }); },
    gel: () => { retro.gel = 0.4; son.parasite(0.4); plusTard(0.4, () => { retro.parasites = 0.15; ombres.surMur(joueur.p, 5, 16); peur.choc(0.1); }); },
    // --- pour de vrai
    leurre: () => { const x = Math.max(-10, Math.min(10, joueur.p.x + (Math.random() < 0.5 ? -3.5 : 3.5))), z = joueur.p.z - 19; pLeurre.set(x, hauteur(x, z), z); leurre = 0; appat.groupe.position.copy(pLeurre); appat.groupe.rotation.y = Math.PI; appat.tete.rotation.set(0, 0, 0); appat.groupe.visible = true; ici(pLeurre, 60, () => son.enfant('chant')); },
    statue: () => { const s = mode === 'histoire' ? monde.statueProche(joueur.p, 2.5, 9) : undefined; if (!s) return; const p = monde.briser(s); part.jet(p.clone().setY(p.y + 0.9), { n: 90, couleur: '#a9b0aa', taille: 0.13, vie: 1.6, vitesse: 2.4, etale: 1, poids: 4, rayon: 1, frein: 1 }); ici(p, 30, () => son.pierre(3)); const o = ombres.naitre(p.x, p.z, 'fige'); if (o) { o.apres = 'rampe'; o.chrono = 0.5; o.bug = 0.35; o.typeBug = 1; ombres.ev.surprise(o); } },
    guet: () => { ombres.cachee(joueur.p, 7, 20); }, tapie: () => { ombres.tapir(joueur.p, 5, 14); }, mur: () => { ombres.surMur(joueur.p, 5, 15); }, perchee: () => { ombres.surToit(joueur.p, 6, 20); }, emmuree: () => { ombres.emmurer(joueur.p, 4, 14); },
    // --- le désert en a d'autres
    halete: () => son.halete(Math.random() < 0.5 ? 0.9 : -0.9), sirene: () => son.cri_('sirene', 0.5, 0.75), homme: () => ici(autour(26), 60, () => son.cri_('homme', 1, 0.95, 1)), tambour: () => son.cri_('tambour', 0.8, 0.9), nourrisson: () => ici(autour(15), 34, () => son.cri_('nourrisson', 0.7, 0.95)), foule: () => ici(derriere(3), 16, () => son.cri_('foule', 0.9, 1)), verre: () => ici(derriere(6), 26, () => son.verre_()),
    // quelqu'un court derrière toi, de gauche à droite
    course: () => { const k = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 9; i++) plusTard(i * 0.17, () => ici(derriere(4).add(V(regard.z * (i - 4) * 1.3 * k, -1, -regard.x * (i - 4) * 1.3 * k)), 18, () => son.pas(true, 1.7))); },
  };
  const effrayer = (dt: number) => {
    if (leurre >= 0) { // la petite soeur, de dos… ce n'est pas elle
      leurre += dt; const d = Math.hypot(pLeurre.x - joueur.p.x, pLeurre.z - joueur.p.z), g = appat.groupe; appat.animer(t, { v: 0, phase: 0, vent: 1.4 });
      if (leurre < 100) { if (d < 7.5) leurre = 100; else if (leurre > 26) { leurre = -1; g.visible = false; retro.parasites = 0.25; son.parasite(0.3); } }
      else { const k = leurre - 100, a = Math.atan2(joueur.p.x - pLeurre.x, joueur.p.z - pLeurre.z) - g.rotation.y; appat.tete.rotation.y = Math.atan2(Math.sin(a), Math.cos(a)) * THREE.MathUtils.smoothstep(k, 0.1, 0.55); appat.tete.rotation.z = 0.5 * THREE.MathUtils.smoothstep(k, 0.4, 0.8); if (k > 0.1 && k - dt <= 0.1) ici(pLeurre, 40, () => son.craque());
        if (k > 1.05) { leurre = -1; g.visible = false; sursaut(0.4); son.cri(false); const o = ombres.naitre(pLeurre.x, pLeurre.z, 'rampe'); if (o) { o.chrono = 0; o.bug = 0.4; o.typeBug = 5; } } }
    }
    panne = Math.max(0, panne - dt); let danger = combat; for (const o of ombres.liste) if (o.vivante && !o.irreelle && o.etat !== 'cache' && o.etat !== 'flaque' && o.etat !== 'mime' && o.etat !== 'emmure' && o.etat !== 'toit') danger = Math.max(danger, 0.3); if (penchee.active || leurre >= 0 || reserve.length || traversee >= 0) danger = Math.max(danger, 0.5);
    if (!rythme.avancer(dt, danger) || (mode === 'histoire' && joueur.p.z < SEUIL_NEF) || joueur.pris) return;
    if (enArc()) { const l = arc.frayeurs(); if (l.length) EFFROIS[rythme.choisir(l, arc.intervalle)](); return; }
    // l'audace croît avec la distance parcourue
    const acte = mode === 'bac' ? 3 : joueur.p.z > 62 ? 0 : joueur.p.z > 0 ? 1 : joueur.p.z > -140 ? 2 : 3, l = ['rire', 'pas', 'pierre', 'vide', 'pleurs']; if (acte >= 1) l.push('silhouette', 'lampe', 'appel', 'dents', 'archet', 'suiveuse'); if (acte >= 2) l.push('diversion', 'apparition', 'gel', 'statue', 'guet'); if (acte >= 1 && joueur.p.z < 70 && joueur.p.z > -230) l.push('leurre'); EFFROIS[rythme.choisir(l, acte ? [13, 27] : [16, 28])]();
  };
  let trompeDans = 20, trainee = 0, voixDans = 3;
  /** La musique du moment. La plupart du temps : rien. */
  const airs = (): Airs => {
    if (document.body.dataset.etat === 'credits') return { main: 0.9 }; if (etat === 'menu') return accueil.ouvert ? { menu: 0.8 } : {}; if (mode === 'bac') return {};
    const l = enArc() ? arc.airs() : demo.airs(); if (etat === 'mort') for (const n of Object.keys(l) as (keyof Airs)[]) l[n]! *= 0.25; return l;
  };
  const avancer = (dt: number) => { if (ralenti && mode === 'bac' && etat === 'jeu') dt *= 0.25;
    if (etat === 'pause') return;
    t += dt;
    const dus = aFaire.filter((x) => (x.d -= dt) <= 0); aFaire = aFaire.filter((x) => x.d > 0); dus.forEach((x) => x.f());
    if (t > finTexte) texte.classList.remove('visible');

    cam.getWorldDirection(regard); regard.y = 0; regard.normalize();
    const mt = dt * (execution ? 0.3 : 1) * (peur.sangFroid > 0 ? 0.5 : 1) * (mode === 'ciel' ? arc5.allure : mode === 'sable' ? arc1.allure : 1); // sang-froid : le monde ralentit, pas toi
    let proche = 99, geant = 0, brave = false, dos = false, n = 0; reposCoup -= dt; immun -= dt; ombres.treve = !!execution || immun > 0 || joueur.elan > 0; penchee.treve = ombres.treve; ombres.feux = penchee.feux = enArc() ? [...feu.foyers, ...arc.foyers()] : feu.foyers;
    for (const o of ombres.liste) if (o.vivante && o.etat !== 'cache' && o.etat !== 'flaque' && o.etat !== 'mime' && o.etat !== 'emmure' && o.etat !== 'toit' && o.etat !== 'fuite') { const d = o.p.distanceTo(joueur.p); if (o.etat !== 'traque') proche = Math.min(proche, d); if (!o.irreelle && o.perte < 1.3 && d < 16 && o.etat !== 'traque') n++; if (o.ech > 1.6) geant = 0.25; if (d < 15) { const f = -((joueur.p.x - o.p.x) * regard.x + (joueur.p.z - o.p.z) * regard.z) / Math.max(d, 0.1); if (f > 0.93) brave = true; else if (f < -0.2) dos = true; } }
    for (const b of betes.liste) { if ('dort' in b && b.dort) continue; const d = b.p.distanceTo(joueur.p); proche = Math.min(proche, d); if (d < 14) n++; if (d < 15 && ((b.p.x - joueur.p.x) * regard.x + (b.p.z - joueur.p.z) * regard.z) / Math.max(d, 0.1) > 0.9) brave = true; }
    combat += ((n ? 1 : 0) - combat) * (1 - Math.exp(-dt * (n ? 3 : 0.6))); joueur.combat = combat;
    const libre = etat === 'jeu', e1 = V(0, 0, 0), yeux = V(joueur.p.x, joueur.p.y + joueur.yeux, joueur.p.z); if (penchee.active) penchee.oeil(e1);
    // caché : le décor coupe la vue, ou l'on est accroupi, lampe éteinte, à distance
    penchee.masquee = penchee.active && monde.couvert(e1, yeux); const pasVue = penchee.active && joueur.bruit <= 0 && penchee.etat === 'guette' && (penchee.masquee || (joueur.accroupi && !lampeOn && e1.distanceTo(yeux) > 10)); effroiElle = penchee.avancer(execution ? 0 : mt, t, joueur.p, regard, pasVue, peur.niveau); if (penchee.active && penchee.vue && penchee.p.distanceTo(joueur.p) < 16) brave = true;
    ombres.cible = { yeux: joueur.yeux, discret: joueur.accroupi && !lampeOn, bruit: joueur.bruit };
    const menace = libre ? Math.min(1, 0.05 + Math.max(0, 1 - proche / 22) * 0.5 + (1 - vie / VIE_MAX) * 0.3 + geant + effroiElle + (traversee >= 0 ? 0.4 : 0) + (mode === 'sable' ? arc1.menace : 0) + (lampeOn && panne <= 0 ? 0 : 0.12) + (rythme.calme > 8 && mode !== 'sable' ? 0.08 : 0)) : 0;
    peur.avancer(dt, { menace, brave: brave && joueur.arme.visee > 0.7, fuit: dos && joueur.vitesse > 4.5, combat }); if (!libre) peur.niveau *= Math.exp(-dt * 1.5);
    if (peur.sangFroid > 0 && peur.sangFroid < 2.4 && Math.floor(peur.sangFroid / 0.8) !== Math.floor((peur.sangFroid + dt) / 0.8)) son.coeur(1.2); // il s'épuise : on l'entend
    joueur.stress = peur.niveau; joueur.miroir = libre && joueur.touches.has('KeyE') && joueur.aMiroir; ombres.peur = peur.niveau;
    if (joueur.pris && !execution) { const e = penchee.oeil(), x = e.x - joueur.p.x, z = e.z - joueur.p.z, k = 1 - Math.exp(-dt * 16), a = Math.atan2(-x, -z); joueur.lacet += Math.atan2(Math.sin(a - joueur.lacet), Math.cos(a - joueur.lacet)) * k; joueur.tangage += (Math.atan2(e.y - joueur.p.y - joueur.yeux, Math.hypot(x, z)) - joueur.tangage) * k; joueur.secousse = Math.max(joueur.secousse, 0.35); }
    if (vide) { // coup dans le vide : si quelque chose passe à portée au bon moment, il prend
      const v = vide; v.t += dt / (v.n === 'pied' ? 0.62 : 0.55); joueur.ruade = v.n === 'pied' ? v.t : -1; if (v.t > 0.22 && v.t - dt * 1.8 <= 0.22) son.fend();
      if (!v.fait && v.t > 0.42) { v.fait = true;  joueur.secousse = Math.max(joueur.secousse, 0.34); for (const o of ombres.liste) { const x = o.p.x - joueur.p.x, z = o.p.z - joueur.p.z, d = Math.hypot(x, z); if (o.vivante && !o.irreelle && o.etat !== 'projete' && d < 2.1 && (x * regard.x + z * regard.z) / d > 0.5) { son.heurte(); if (o.ech > 1.6) ombres.ebranler(o, 1); else ombres.projeter(o, x / d, z / d, 4, 0.5); peur.defouler(0.6); immun = Math.max(immun, 0.5); break; } } }
      if (v.t >= 1) { vide = null; joueur.ruade = -1; } }
    joueur.avancer(dt, t, libre); if (execution) { if (libre) jouerCoup(dt); else { execution = null; cine.lame.visible = false; betes.tenu = null; heros.groupe.visible = false; } }
    if (gachette && libre) tirer(true);
    // feu : lueur, brasiers au sol, grondement
    souffleFeu = Math.max(0, souffleFeu - dt); feu.avancer(mt, t); let bx = 0, pf: THREE.Vector3 | null = null, df = 1e9; for (const b of feu.liste) { const d = b.p.distanceTo(joueur.p); if (d < df) { df = d; pf = b.p; } bx = Math.max(bx, Math.min(1, b.vie / 3)); if (Math.random() < dt * 2.2) part.jet(b.p, { n: 1, couleur: Math.random() < 0.5 ? '#ffb050' : '#17191a', taille: Math.random() < 0.5 ? 0.03 : 0.13, vie: 1.4, vitesse: 1.3, etale: 0.35, dir: HAUT, poids: -1.6, rayon: 0.6, eclat: 1.6 }); } son.feu(souffleFeu > 0 ? 1 : pf ? 0.34 * Math.max(0, 1 - df / 22) * bx : 0);
    if (souffleFeu > 0) lueur.position.copy(joueur.arme.bouche.getWorldPosition(V(0, 0, 0))).addScaledVector(dirTir, 4); else if (pf) lueur.position.copy(pf).setY(pf.y + 0.8); lueur.intensity += ((souffleFeu > 0 ? 70 : bx * 42) * (0.75 + Math.random() * 0.5) - lueur.intensity) * Math.min(1, dt * 18);
    if (libre && (mode !== 'bac' || effrois)) effrayer(dt); if (libre) alimenter(dt); vivreObjets(dt); if (mode === 'bac') bac.avancer(dt);
    if (etat === 'menu') { // la rue de la démo : l'oeil, et elle, de dos. De temps en temps, plus de dos.
      cam.position.set(0.2, hauteur(0, 112) + 1.25 + Math.sin(t * 0.21) * 0.05, 112); cam.rotation.set(0.17 + Math.sin(t * 0.12) * 0.012, 0.27 + Math.sin(t * 0.08) * 0.018, 0, 'YXZ'); cam.fov = 60; cam.updateProjectionMatrix();
      const c = t % 52, face = c > 41 && c < 44.5; cine.acteur(soeur, 0.55, 103.6, face ? 0.1 : Math.PI + 0.12, t, dt, 0); if (Math.abs(c - 41) < dt || Math.abs(c - 44.5) < dt) { retro.bug = 0.35; if (accueil.ouvert) son.bug(); }
    }
    if (etat === 'mort') cam.rotation.z += 0.12;
        cine.avancer(dt); if (enArc()) arc.avancer(dt, t); else if (mode === 'histoire') demo.avancer(dt, t);

    const morsure = betes.liste.length ? betes.avancer(mt, decorMob()) : 0; if (morsure) ombres.source.copy(betes.source);
    const degats = morsure + ombres.avancer(execution && !execution.fait ? dt * 0.12 : mt, t, joueur.p, regard); sansCoup += dt;
    if (degats && etat === 'jeu' && !execution && immun <= 0 && peur.sangFroid <= 0) { // il encaisse : recul, choc, sang, et un instant de répit
      if (!invincible) vie -= degats; sansCoup = 0; immun = 1.25; const x = ombres.source.x - joueur.p.x, z = ombres.source.z - joueur.p.z, l = Math.hypot(x, z) || 1, f = Math.min(1.5, 0.75 + degats * 0.25), c = joueur.heurter(x / l, z / l, f); sang.gicler(c, Math.min(1, degats / 2)); son.blesse(degats); peur.choc(0.08); if (vie <= 0) mourir(); }
    if (sansCoup > 6 && vie < (mode === 'sable' ? 5 : VIE_MAX) && etat === 'jeu') { vie++; sansCoup = 4.5; }
    { const z = joueur.p.z; son.zone = enArc() ? (arc.clos ? 'clos' : 'oasis') : mode === 'bac' ? 'ville' : z < SEUIL_NEF + 6 ? 'nef' : z < -118 ? 'mer' : z < -14 ? 'vallee' : 'ville'; son.tension = etat === 'jeu' ? Math.min(1, peur.niveau * 0.55 + Math.min(1, rythme.calme / 24) * 0.45 + (penchee.active ? 0.25 : 0)) : 0.15; }
    son.avancer(dt, proche, ombres.vivantes); musique.avancer(dt, airs());
    // leurs voix : espacées, jamais en chœur
    voixDans -= dt; if (voixDans < 0) { voixDans = 1.6 + Math.random() * 3.4; const l = ombres.liste.filter((o) => o.vivante && !o.irreelle && o.etat !== 'flaque' && o.etat !== 'cache' && o.etat !== 'mime' && o.etat !== 'emmure' && o.p.distanceTo(joueur.p) < 34), o = l[Math.floor(Math.random() * l.length)]; if (o && etat === 'jeu') ici(o.p, 38, () => son.ombre(o.graine, o.etat === 'mur' ? 'mur' : 'rode', 1, o.ech)); }

    if (traversee >= 0) { // le passeur traverse, s'arrête, baisse la tête vers toi, repart
      traversee += dt; const a = THREE.MathUtils.smoothstep(traversee, 17, 20), b = THREE.MathUtils.smoothstep(traversee, 28, 31), arret = a * (1 - b), v = 0.34 * (1 - arret);
      passeur.groupe.position.x += dt * v * ENJAMBEE * COLOSSE; passeur.marcher(dt, v, arret, cam.position);
      if (traversee > 21 && traversee - dt <= 21) { son.trompe(1.6); son.archet(1.8); retro.bug = 0.4; }
      if (passeur.groupe.position.x > (mode === 'sable' ? joueur.p.x : 0) + 380) { passeur.groupe.visible = false; traversee = -1; }
    }
    trompeDans -= dt; if (trompeDans < 0) { trompeDans = 38 + Math.random() * 40; if (etat === 'jeu' && mode !== 'bac' && mode !== 'mine' && mode !== 'mer' && mode !== 'sable') son.trompe(0.45); }

    // braises et cendres portées par le vent
    trainee -= dt; if (trainee < 0 && (mode !== 'sable' || arc1.braises)) { trainee = 0.09; const a = Math.random() * 6.283, d = 3 + Math.random() * 20; part.jet(V(cam.position.x + Math.cos(a) * d, cam.position.y - 1 + Math.random() * 4, cam.position.z + Math.sin(a) * d), { n: 1, couleur: Math.random() < 0.3 && (!enArc() || mode === 'sable') ? '#d9683a' : enArc() ? '#a89b84' : '#1a1c20', taille: 0.045, vie: 5, vitesse: 0.6, etale: 0.6, dir: V(0.8, 0.5, 0.2), poids: -0.12, frein: 0.1, eclat: 1.3 }); }
    if (joueur.arme.chaleur > 0.35 && Math.random() < dt * 26 * joueur.arme.chaleur) { joueur.arme.bouche.getWorldPosition(bouche); part.jet(bouche, { n: 1, couleur: '#93a5a3', taille: 0.03, vie: 1.5, vitesse: 0.12, etale: 0.3, dir: HAUT, poids: -0.5, frein: 0.6 }); }
    part.avancer(mt); douilles.avancer(dt); rides = Math.max(0, rides - dt * 0.8); monde.rider(joueur.p.x, joueur.p.z, rides);
    ciel.suivi = etat === 'menu' ? accueil.regard(dt, cam, DIR_OEIL) : null; ciel.avancer(dt, t, cam.position, ombres.vivantes > 0); if (!enArc()) { monde.avancer(dt, t, cam.position, regard, peur.niveau); lointain.avancer(mt, t, cam.position); }
    retro.bug = Math.max(retro.bug - dt * 1.5, ombres.trouble > 0.5 ? (ombres.trouble - 0.5) * (0.6 - combat * 0.42) : 0); retro.peur = etat === 'jeu' ? joueur.stress * (1 - combat * 0.68) : retro.peur * Math.exp(-dt * 3); retro.coeur = joueur.coeurBat; retro.calme += ((peur.sangFroid > 0 ? 1 : 0) - retro.calme) * Math.min(1, dt * 4); if (peur.niveau > 0.7 && combat < 0.2 && Math.random() < dt * 0.22) { retro.restes = 0.25; retro.bug = 0.3; } retro.avancer(dt);
    { const f = Math.min(1, Math.max(0, 1 - Math.min(proche, penchee.active ? penchee.p.distanceTo(joueur.p) : 99) / 13)), cl = Math.random() < f * 0.35 ? 0.15 : 1; lampe.intensity = lampeOn && panne <= 0 && (libre || etat === 'mort') ? 8.5 * cl * (mode === 'sable' ? 3.3 : 1) * (mode === 'ciel' ? 0.22 : 1) * (mode === 'mine' && arc.s > 552 && arc.s < 800 ? 0.12 : 1) : panne > 0 && Math.random() < 0.06 ? 5 : 0; }

    // la carte d'ombres suit la caméra, par crans pour éviter le scintillement
    const cx = Math.round(cam.position.x / 4) * 4, cz = Math.round((cam.position.z - 16) / 4) * 4;
    const jour = mode === 'mine' ? arc2.jour : undefined; soleil.target.position.set(cx, mode === 'mine' || mode === 'mer' || mode === 'ruines' || mode === 'ciel' ? Math.round(cam.position.y / 4) * 4 : 0, cz); soleil.position.copy(jour ?? DIR_OEIL).multiplyScalar(120).add(soleil.target.position);
    $('fusees').textContent = enArc() ? arc.hud() : mode === 'histoire' ? demo.hud() : ''; $('munitions').textContent = joueur.arme.desarmee ? '' : joueur.arme.recharge && joueur.arme.nom !== 'pompe' ? '· · ·' : joueur.arme.enraye ? '✕' : joueur.arme.fiche.chargeur > 30 ? String(joueur.arme.balles) : '❘'.repeat(joueur.arme.balles) || (joueur.arme.reserve ? '0' : ''); if (joueur.arme.reserve && !joueur.arme.desarmee) $('munitions').textContent += `  / ${joueur.arme.poche}`;
    const cachee = etat === 'jeu' && ombres.cachee_ && (!penchee.active || pasVue) && (joueur.accroupi || ombres.liste.length > 0 || penchee.active); const el = $('etat'); el.textContent = tr(cachee ? 'Caché' : 'Accroupi'); el.classList.toggle('visible', etat === 'jeu' && (joueur.accroupi || (cachee && ombres.vivantes > 0)));
    $('lunette').style.opacity = String(etat === 'jeu' && joueur.arme.fiche.lunette && !execution ? THREE.MathUtils.smoothstep(joueur.arme.visee, 0.82, 0.95) : 0);
    $('viseur').style.opacity = String(etat === 'jeu' ? 0.6 * (1 - joueur.arme.visee) * (1 - joueur.arme.miroir) * (execution ? 0 : 1) : 0);
    dessinerEncre();
  };
  /** Le reflet se dessine une image sur deux, sans refaire les ombres portées. */ let tourGlace = 0;
  const image = () => {
    if (mode === 'ciel' && arc5.reflet) { const q = arc5.reflet; camDos.position.copy(q.p); camDos.up.set(0, 1, 0); camDos.lookAt(q.vers); camDos.fov = q.fov; camDos.near = 0.05; camDos.updateProjectionMatrix(); rendu.setRenderTarget(glace); rendu.render(scene, camDos); rendu.setRenderTarget(null); camDos.fov = 56; camDos.near = 0.3; camDos.updateProjectionMatrix(); }
    if (joueur.arme.miroir <= 0.04) tourGlace = 0; else if (etat === 'jeu' && !execution && tourGlace++ % 2 === 0) { // reflet : on rend ce qu'il y a derrière
      const v = joueur.corps.groupe.visible; joueur.corps.groupe.visible = false; joueur.arme.groupe.visible = false; camDos.position.copy(cam.position); camDos.rotation.set(-cam.rotation.x * 0.5 - 0.03, cam.rotation.y + Math.PI + 0.1, 0, 'YXZ');
      const so = appat.groupe.visible; appat.groupe.visible = so && mode === 'ciel'; ombres.yeuxCaches.visible = true; if (enArc()) arc.refleter(true); const li = lampe.intensity, he = heros.groupe.visible; heros.groupe.visible = false; lampe.intensity = 0; const eau = monde.masquerEau(true); rendu.shadowMap.autoUpdate = false; rendu.setRenderTarget(glace); rendu.render(scene, camDos); rendu.setRenderTarget(null); rendu.shadowMap.autoUpdate = true; monde.masquerEau(false, eau); appat.groupe.visible = so; ombres.yeuxCaches.visible = false; if (enArc()) arc.refleter(false); lampe.intensity = li; heros.groupe.visible = he; joueur.corps.groupe.visible = v; joueur.arme.groupe.visible = true;
    }
    retro.dessiner(scene, cam, t);
  };

  const taille = () => { retro.redimensionner(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); encre.width = innerWidth; encre.height = innerHeight; };
  addEventListener('resize', taille); taille();

  // ---------------------------------------------------------- commandes
  const vue = rendu.domElement; let capture = false, glisse = false, avantPause: Etat = 'jeu';
  const capturer = async () => { try { await vue.requestPointerLock(); } catch { console.warn('Souris non capturée : maintiens le clic pour regarder.'); } };
  const pauser = () => { gachette = false; son.feu(0); avantPause = etat; document.body.classList.toggle('sauve', etat === 'jeu' && mode !== 'bac'); joueur.touches.clear(); joueur.vise = false; changer('pause'); son.pause(); musique.pause(); };
  document.addEventListener('pointerlockchange', () => { const avait = capture; capture = document.pointerLockElement === vue; if (avait && !capture && (etat === 'jeu' || etat === 'cine')) pauser(); });
  const lancer = (id: string, f: () => void) => { $(id).onclick = () => { son.demarrer(); void capturer(); accueil.volet(''); f(); }; };
  lancer('jouer', () => changer(avantPause)); lancer('sauvegarde', revenir); lancer('ville', essayerDemo); lancer('ville2', essayerRefonte); $('monstres').onclick = () => { son.demarrer(); accueil.volet(''); ouvrir('sable'); nettoyer(); arc1.visiter(); }; lancer('arc1', commencer); lancer('arc2', descendre); lancer('arc3', embarquer); lancer('arc4', entrer); lancer('arc5', monter); lancer('essai', essayer);
  $('retour').onclick = () => location.reload(); for (const b of document.querySelectorAll<HTMLElement>('.fermer')) b.onclick = () => accueil.volet('');
  const fichier = $<HTMLInputElement>('fichier'); $('musique').onclick = () => fichier.click(); fichier.onchange = () => { const f = fichier.files?.[0]; if (f) void musique.choisir(f); }; musique.surNom = () => { $('morceau').textContent = musique.nom ? `♪ ${musique.nom}  ✕` : ''; }; $('morceau').onclick = () => void musique.oublier();
  $('langue').onclick = changerLangue; surClavier.push(() => { traduirePage(); if (mode === 'bac') peindrePanneau(); });
  const force = () => { const v = +$<HTMLInputElement>('volume').value; son.regler(v); musique.volume = v * +$<HTMLInputElement>('volmus').value; };
  reglage('sens', (v) => { sens = +v; }); reglage('volume', force); reglage('volmus', force); reglage('doux', (v) => { retro.doux = !!v; }, 'change'); reglage('finesse', (v) => { retro.hauteur = +v; retro.acte.hauteur = +v * 1.5; taille(); }, 'change');
  $<HTMLInputElement>('invincible').onchange = (e) => { invincible = (e.target as HTMLInputElement).checked; };
  // deux appuis rapprochés sur une direction : esquive
  const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }; let dernierAppui = '', quandAppui = -9, ctrlDepuis = 0;
  const appuyer = (c: string) => { const d = DIRS[c]; if (!d || (mode === 'sable' && !arc1.pouvoir)) return; if (c === dernierAppui && t - quandAppui < 0.27) { quandAppui = -9; if (joueur.esquiver(d[0], d[1])) { if (mode === 'sable') { arc1.elancer(); return; } son.esquive(); if (!dansEau(joueur.p.z, joueur.p.x)) part.jet(joueur.p.clone().setY(joueur.p.y + 0.06), { n: 16, couleur: poussiere(), taille: 0.12, vie: 1, vitesse: 1.6, etale: 0.7, dir: V(0, 0.4, 0), poids: 0.4, frein: 2.4, rayon: 0.5 }); else { son.eau(true); rides = 1; } } } else { dernierAppui = c; quandAppui = t; } };
  // Ctrl + une lettre ferme ou recharge la page dans certains navigateurs : on demande avant de quitter
  addEventListener('beforeunload', (e) => { if (etat === 'jeu' && capture) e.preventDefault(); });
  let dernierCran = 0; addEventListener('wheel', (e) => { if (etat !== 'jeu' || Math.abs(e.deltaY) < 1 || e.timeStamp - dernierCran < 140) return; dernierCran = e.timeStamp; const k = Math.sign(e.deltaY); if (enArc()) arc.tourner(k); else if (mode === 'histoire') demo.tourner(k); else if (mode === 'bac') { const i = (NOMS.indexOf(joueur.arme.nom) + k + NOMS.length) % NOMS.length; commandeBac('Digit' + (i + 1)); } }, { passive: true });
  addEventListener('keydown', (e) => {
    if (etat !== 'jeu' && etat !== 'cine') return; if (e.ctrlKey) e.preventDefault();
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (etat === 'jeu') { joueur.touches.add(e.code); if (!e.repeat) { if (e.code.startsWith('Control')) { joueur.accroupi = !joueur.accroupi; ctrlDepuis = joueur.accroupi ? e.timeStamp : 0; } if (e.code === 'KeyF') { if (mode === 'sable') arc1.lamer(); else frapper(); } if (e.code === 'KeyQ') interagir(); if (e.code === 'KeyG' && enArc()) arc.lancer(); if (e.code === 'KeyH' && mode === 'sable') arc1.soigner(); if (e.code === 'KeyC' && mode === 'ciel') arc5.ralentir(); if (/^Digit[1-9]$/.test(e.code)) { if (enArc()) arc.choisir(+e.code[5] - 1); else if (mode === 'histoire') demo.choisir(+e.code[5] - 1); } appuyer(e.code); } if (!e.repeat && mode === 'bac') commandeBac(e.code); }
    if (e.code === 'KeyR' && etat === 'jeu') joueur.arme.recharger(joueur.stress);
    if (e.code === 'KeyL' && etat === 'jeu' && !e.repeat) { lampeOn = !lampeOn && (mode !== 'sable' || arc1.eclairable); son.clic(); }
    if (e.code === 'KeyT' && etat === 'jeu') joueur.arme.jouer('inspecte');
    if (e.code === 'Enter' && etat === 'cine' && !e.repeat) cine.arreter();
    if (e.code === 'Escape' && !capture) pauser();
  });
  addEventListener('keyup', (e) => { joueur.touches.delete(e.code); if (e.code.startsWith('Control') && ctrlDepuis && e.timeStamp - ctrlDepuis > 350) joueur.accroupi = false; }); // bref : on reste accroupi ; maintenu : on se relève en lâchant
  addEventListener('blur', () => { joueur.touches.clear(); joueur.vise = false; gachette = false; });
  vue.addEventListener('contextmenu', (e) => e.preventDefault());
  vue.addEventListener('mousedown', (e) => { if (e.button === 2) { joueur.vise = etat === 'jeu'; return; } if (e.button) return; if (!capture) { glisse = true; void capturer(); } if (etat === 'jeu') { gachette = true; tirer(); } });
  addEventListener('mouseup', (e) => { if (e.button === 2) joueur.vise = false; else { glisse = false; gachette = false; } });
  addEventListener('mousemove', (e) => { if ((capture || glisse) && etat === 'jeu') joueur.tourner(e.movementX, e.movementY, 0.0021 * sens); });

  // ---------------------------------------------------------- accueil
  const accueil: Accueil = new Accueil({ reveiller: () => son.demarrer(), note: (m) => son.notes([m], 1, 0.35), ouvrirYeux: () => { document.body.classList.add('eveil'); paupieres(1); setTimeout(() => document.body.classList.remove('eveil'), 2800); } });

  // ---------------------------------------------------------- boucle
  let avant = performance.now(), lent = 0, manuel = false;
  const boucle = (n: number) => {
    if (manuel) return;
    requestAnimationFrame(boucle);
    const dt = Math.max(0, Math.min(0.05, (n - avant) / 1000)); avant = n; avancer(dt); image();
    if (mode === 'sable') decor.ombres = retro.acte.hauteur > 500;
    // machine lente : on baisse la définition plutôt que la fluidité
    lent = dt > 0.026 ? lent + dt : Math.max(0, lent - dt);
    if (lent > 3 && (retro.neuf ? retro.acte.hauteur > 450 : retro.hauteur > 300)) { if (retro.neuf) retro.acte.hauteur -= 90; else retro.hauteur = Math.max(300, retro.hauteur - 90); lent = 0; taille(); }
  };
  // Prise pour les tests automatiques et pour la console du navigateur
  (window as unknown as Record<string, unknown>).jeu = {
    betes, mine, arc2, arc1, arc3, arc4, arc5, cieux, monter, MOMENTS5, avance5, C0, CHEMIN5, debut5, ile, ileEn, ILES, lieu5, LONG5, solPieds, cite, entrer, demo, essayerDemo, accueil, musique, MOMENTS4, avanceR, lieuR, CHEMIN, N0, contenirRuines, ocean, PONTS, LAME, MOMENTS3, avanceO, axeO, contenirMer, embarquer, descendre, axeM, contenirM: contenirMine, hauteur, decor, scene, lampe, get arc() { return arc; }, commencer, dire, get mode() { return mode; },
    joueur, ombres, rendu, cam, avancer, image, tirer, changer, ciel, cine, surgir, passeur, lointain, part, retro, monde, introduction, vallee, finale, peur, penchee, son, appat, EFFROIS, frapper, essayer, commandeBac, bac, plusTard, set forceCoup(c: Coup | undefined) { forceCoup = c; reposCoup = 0; }, get execution() { return execution; }, set gachette(b: boolean) { gachette = b; }, get combat() { return combat; }, rythme, feu, sang, postes, objets, interagir, appuyer, get immun() { return immun; }, set vie(n: number) { vie = n; }, forcerLeurre: (x: number, z: number) => { pLeurre.set(x, hauteur(x, z), z); leurre = 0; appat.groupe.position.copy(pLeurre); appat.groupe.rotation.y = Math.PI; appat.groupe.visible = true; }, get leurre() { return leurre; },
    arreter: () => { manuel = true; }, get etat() { return etat; }, get vie() { return vie; },
  };
  son.preparer('c96', ARSENAL.c96.son);
  ouvrir('histoire'); paupieres(0); changer('menu'); requestAnimationFrame(boucle);
}

// Laisse l'écran de chargement s'afficher avant de sculpter le monde
traduirePage();
setTimeout(async () => { try { await Promise.all([lireMatieres(), lireModeles()]); lancer(); } catch (e) { erreur(e instanceof Error ? e.message : String(e)); } }, 60);
