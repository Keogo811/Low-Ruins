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
import { Peur } from './peur';
import { Penchee } from './penchee';
import { Personnage } from './perso';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Une erreur doit toujours se voir. */
function erreur(m: string) { const e = $('erreur'); e.hidden = false; e.textContent = 'Le jeu a rencontré une erreur : ' + m; console.error(m); }
addEventListener('error', (e) => erreur(e.message));
addEventListener('unhandledrejection', (e) => erreur(String(e.reason)));

type Etat = 'menu' | 'cine' | 'jeu' | 'pause' | 'mort' | 'fin';

function lancer() {
  const rendu = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('vue'), powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  const retro = new Retro(rendu);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(BRUME, 0.0062);
  const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 3000); scene.add(cam);

  const alea = creerAlea(1212);
  const ciel = new Ciel(alea), monde = new Monde(alea), lointain = new Lointain(alea), part = new Particules(), son = new Son();
  const ombres = new Ombres(monde.obstacles, monde.perchoirs);
  // le miroir : une seconde caméra, dans le dos
  const glace = new THREE.WebGLRenderTarget(300, 226, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, type: THREE.HalfFloatType }), camDos = new THREE.PerspectiveCamera(58, 300 / 226, 0.3, 3000);
  const joueur = new Joueur(cam, monde.obstacles, glace.texture), peur = new Peur(), penchee = new Penchee(), douilles = new Douilles(), appat = new Personnage('soeur');
  appat.groupe.visible = false; scene.add(penchee.groupe, douilles.objet, appat.groupe);
  const passeur = lointain.passeur;
  scene.add(ciel.groupe, lointain.groupe, monde.groupe, ombres.groupe, part.points, joueur.corps.groupe, passeur.groupe);

  // La lumière vient de l'œil : on marche à contre-jour, vers lui.
  scene.add(new THREE.HemisphereLight('#7fa9ab', '#4a4f4a', 1.45));
  const soleil = new THREE.DirectionalLight('#d8f0e6', 2.7);
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 230 });
  scene.add(soleil, soleil.target);
  // un peu de clarté sur l'arme et les mains, sinon à contre-jour
  const appoint = new THREE.PointLight('#c4e0dc', 0.42, 1.6, 1.2); appoint.position.set(-0.25, 0.3, 0.1); cam.add(appoint);
  const lampe = new THREE.SpotLight('#e2f5e6', 0, 46, 0.46, 0.7, 0.7); lampe.position.set(0.05, 0.12, -0.8); lampe.target.position.set(0, -0.4, -12); cam.add(lampe, lampe.target); let lampeOn = true, panne = 0;

  let etat: Etat = 'menu', t = 0, vie = VIE_MAX, sansCoup = 0, reprise = DEPART.z, invincible = false, sens = 1, aFaire: { d: number; f: () => void }[] = [];
  const vues = new Set<string>(); // moments déjà passés

  // ---------------------------------------------------------- interface
  const texte = $('texte'); let finTexte = 0;
  const dire = (m: string, duree = 4.5) => { texte.textContent = m; texte.classList.add('visible'); finTexte = t + duree; };
  const plusTard = (d: number, f: () => void) => aFaire.push({ d, f });
  const changer = (e: Etat) => { etat = e; document.body.dataset.etat = e; $('jouer').textContent = e === 'pause' ? 'Reprendre' : e === 'fin' ? 'Recommencer' : 'Commencer'; };
  const cine = new Cinema(cam, dire); scene.add(cine.groupe);
  const { heros, soeur } = cine;

  const encre = $<HTMLCanvasElement>('encre'), ctx = encre.getContext('2d')!; let derniereEncre = -1;
  /** Les coups reçus gribouillent les bords de l'écran. */
  const dessinerEncre = () => {
    const image = Math.floor(t * 9); if (image === derniereEncre) return; derniereEncre = image;
    const L = encre.width, H = encre.height, m = etat === 'mort' ? 1 : etat === 'jeu' ? Math.min(1, ((VIE_MAX - vie) / VIE_MAX) * 1.3) : 0;
    ctx.clearRect(0, 0, L, H); if (m <= 0) return;
    ctx.strokeStyle = '#030406'; ctx.lineJoin = 'bevel';
    for (let i = 0; i < 26 * m; i++) {
      const cote = i % 4, a = Math.random(), prof = (0.06 + 0.2 * m * Math.random()) * Math.min(L, H);
      ctx.lineWidth = 1.5 + Math.random() * 4; ctx.beginPath();
      for (let k = 0; k < 16; k++) { const u = a + k * 0.012, v = (k & 1 ? 1 : 0) * prof * (0.6 + Math.random() * 0.7); ctx.lineTo(cote < 2 ? u * L : cote === 2 ? v : L - v, cote < 2 ? (cote ? H - v : v) : u * H); }
      ctx.stroke();
    }
  };

  // ---------------------------------------------------------- effets
  /** Place un son dans l'espace, autour de la tête. */
  const ici = (p: THREE.Vector3, portee: number, f: () => void) => { const dx = p.x - joueur.p.x, dz = p.z - joueur.p.z, d = Math.hypot(dx, dz); if (d > portee) return; const c = Math.cos(joueur.lacet), s = Math.sin(joueur.lacet); son.depuis(Math.max(-1, Math.min(1, (dx * c - dz * s) / Math.max(d, 1))) * 0.9, (1 - d / portee) ** 1.3, f); };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
  joueur.surPas = (c, eau) => {
    if (eau) { son.eau(c); part.jet(V(joueur.p.x, EAU, joueur.p.z), { n: c ? 14 : 7, couleur: '#a9c3cf', taille: 0.035, vie: 0.5, vitesse: 1.6, etale: 0.45, dir: HAUT, poids: 7, rayon: 0.35 }); rides = 1; }
    else { son.pas(c); part.jet(V(joueur.p.x, joueur.p.y + 0.05, joueur.p.z), { n: c ? 9 : 4, couleur: '#8d8a84', taille: 0.09, vie: 1.1, vitesse: 0.5, etale: 0.6, dir: HAUT, poids: 0.25, frein: 2.4, rayon: 0.3 }); }
  };
  joueur.surChute = (f) => { son.pas(true); part.jet(joueur.p.clone().setY(joueur.p.y + 0.05), { n: Math.min(26, f * 4), couleur: dansEau(joueur.p.z) ? '#a9c3cf' : '#8d8a84', taille: 0.1, vie: 1, vitesse: 1.3, etale: 0.8, poids: 1, frein: 2, rayon: 0.4 }); };
  joueur.surSouffle = (i, s) => {
    son.respirer(i, s);
    if (!i && etat === 'jeu') { const d = V(0, -0.12, -1).applyQuaternion(cam.quaternion); part.jet(cam.position.clone().addScaledVector(d, 0.45).add(V(0, -0.14, 0)), { n: 3 + Math.round(s * 7), couleur: '#c3d2da', taille: 0.03, vie: 0.9, vitesse: 0.5 + s * 0.5, etale: 0.18, dir: d, poids: -0.15, frein: 2.5, rayon: 0.05 }); } // buée
  };
  joueur.surCoeur = (s) => son.coeur(s);
  joueur.arme.surBruit = (n) => son.mecanique(n);
  /** Sursaut : l'image lâche une fraction de seconde. */
  const sursaut = (f: number) => { peur.choc(f); retro.bug = Math.max(retro.bug, 0.55 + f); retro.restes = Math.max(retro.restes, 0.25 + f); if (f > 0.25) { retro.gel = 0.05; retro.negatif = Math.random() < 0.5 ? 0.055 : 0; } joueur.secousse = Math.max(joueur.secousse, 0.35 + f); };
  monde.surPierre = (p, f) => { if (f > 0.05 && Math.random() < 0.6) ici(p, 140, () => son.pierre(f * 1.4)); };
  douilles.surChoc = (p, f) => ici(p, 14, () => son.douille(f));
  penchee.ev = {
    craque: (p) => ici(p, 50, () => son.craque()), glisse: (p) => ici(p, 30, () => son.chuchoter(0.8)),
    touchee: (p) => { ici(p, 60, () => { son.craque(); son.rale(2); }); part.jet(p, { n: 20, couleur: '#030405', taille: 0.08, vie: 0.8, vitesse: 2, etale: 0.8, poids: 5 }); },
    saisie: () => { son.cri(); son.craque(); if (!invincible) vie -= 4; joueur.pris = true; peur.choc(1); retro.bug = 1; retro.gel = 0.09; retro.restes = 0.8; joueur.secousse = 1; plusTard(1.5, () => { joueur.pris = false; retro.parasites = 0.35; son.parasite(0.4); if (vie <= 0 && etat === 'jeu') mourir(); }); },
    fin: (p) => { son.cri(); son.trompe(0.6); part.jet(p.clone().setY(p.y + 1.6), { n: 220, couleur: '#030405', taille: 0.13, vie: 1.5, vitesse: 3, etale: 1, poids: 5, rayon: 1.6 }); peur.niveau *= 0.4; },
  };
  peur.surSangFroid = () => { son.notes([57, 64, 69], 0.16); dire('Tu regardes la peur en face.', 2.6); };
  peur.surPanique = () => { son.cri(); son.parasite(0.8); retro.restes = 1.2; retro.roulis = 0.4; dire('Respire. Respire. Respire.', 3); };
  peur.surHoquet = () => { son.respirer(true, 1); setTimeout(() => son.respirer(false, 1), 420); for (const o of ombres.liste) if (o.etat === 'traque' || o.etat === 'cache') o.chrono = Math.min(o.chrono, 0.3); };
  ombres.ev = {
    mort: (o) => { son.dechirure(); ici(o.p, 45, () => son.rale(2)); part.jet(o.centre.clone(), { n: o.ech > 2 ? 160 : 46, couleur: '#020305', taille: 0.09 * Math.min(2.4, o.ech), vie: 1, vitesse: 2.6 * Math.min(2, o.ech), etale: 1, poids: 7, rayon: 0.6 * o.ech }); },
    pas: (o) => { const d = o.p.distanceTo(joueur.p); if (o.ech > 1.6) { son.seisme(Math.max(0, 0.7 - d / 50)); joueur.secousse = Math.max(joueur.secousse, 0.75 - d / 45); } part.jet(o.p.clone(), { n: o.ech > 1.6 ? 40 : 9, couleur: '#6f6c68', taille: 0.12, vie: 1.2, vitesse: 1.6, etale: 0.8, poids: 1.2, frein: 1.8, rayon: 0.6 * o.ech }); },
    bond: (o) => { ici(o.p, 40, () => { son.crayon(3); son.rale(1.6); }); },
    nuque: () => { son.nuque(); peur.choc(0.12); },
    mue: () => { son.cri(); son.trompe(0.7); retro.bug = 1; joueur.secousse = 0.9; },
    surprise: (o) => { ici(o.p, 60, () => son.cri()); sursaut(0.3); },
  };
  let rides = 0;
  const conseils = new Set<string>(), conseil = (n: string, m: string) => { if (conseils.has(n) || t < finTexte) return; conseils.add(n); dire(m, 5); };
  passeur.surPas = (x, z) => {
    if (!passeur.groupe.visible) return;
    const d = Math.hypot(x - joueur.p.x, z - joueur.p.z); son.seisme(Math.max(0.1, 1 - d / 130)); joueur.secousse = Math.max(joueur.secousse, Math.min(1.1, 1.25 - d / 110));
    part.jet(V(x, 0.2, z), { n: 210, couleur: '#b4ccd6', taille: 0.55, vie: 2.4, vitesse: 11, etale: 0.42, dir: HAUT, poids: 9, rayon: 7, frein: 0.3 });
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
  const nettoyer = () => { ombres.vider(); aFaire = []; passeur.groupe.visible = false; traversee = -1; retro.bug = 0; penchee.disparaitre(); peur.vider(); joueur.pris = false; appat.groupe.visible = false; leurre = -1; prochainEffroi = 16; };
  const nouvellePartie = () => {
    nettoyer(); vie = VIE_MAX; vues.clear(); reprise = DEPART.z - 16; joueur.replacer(reprise); changer('cine');
    cine.jouer(introduction(), () => { joueur.replacer(DEPART.z - 16); changer('jeu'); joueur.arme.jouer('sortie'); dire('Retrouve-la.', 4); });
  };
  const mourir = () => {
    changer('mort'); son.notes([45, 44, 40], 0.9); dire('La pierre te gagne.', 3.2);
    plusTard(4, () => { nettoyer(); vie = VIE_MAX; for (const [n, z] of Object.entries(moments)) if (z < reprise) vues.delete(n); joueur.replacer(reprise); changer('jeu'); joueur.arme.jouer('sortie'); });
  };
  /** Compose une embuscade. */
  const surgir = (o: { courent?: number; murs?: number; cachees?: number; geants?: number }) => {
    for (let i = 0; i < (o.murs ?? 0); i++) ombres.surMur(joueur.p, 9, 42);
    for (let i = 0; i < (o.cachees ?? 0); i++) ombres.cachee(joueur.p, 9, 36);
    for (let i = 0; i < (o.courent ?? 0); i++) plusTard(0.4 + i * 0.4, () => {
      if (etat !== 'jeu') return; const s = joueur.lacet + Math.PI + (Math.random() - 0.5) * 4.6, d = 24 + Math.random() * 16;
      const lx = joueur.p.z < -20 && joueur.p.z > -112 ? 15 : 60; ombres.naitre(Math.max(-lx, Math.min(lx, joueur.p.x + Math.sin(s) * d)), joueur.p.z + Math.cos(s) * d, Math.random() < 0.5 ? 'rampe' : 'court');
    });
    for (let i = 0; i < (o.geants ?? 0); i++) plusTard(2.5 + i * 3, () => { if (etat !== 'jeu') return; const g = ombres.naitre(joueur.p.x + (i ? 9 : -4), joueur.p.z - 26); if (g) ombres.grandir(g); });
  };
  const moments: Record<string, number> = { guetteuses: 78, ville: 40, penchee: 19, vallee: -12, crane: -62, mer: -142, passeur: -152, penchee2: -178, maree: -196, nef: SEUIL_NEF - 2 };
  const passe = (n: string) => { if (vues.has(n) || joueur.p.z > moments[n]) return false; vues.add(n); return true; };
  let traversee = -1;
  const scenario = () => {
    if (passe('guetteuses')) { surgir({ cachees: 2, murs: 1 }); dire('E : l’éclat de miroir montre ce qui te suit.', 5); }
    if (passe('ville')) { reprise = 42; surgir({ courent: 6, murs: 3, cachees: 1 }); son.dechirure(); dire('On dessine derrière toi.', 3); }
    if (passe('penchee')) { penchee.apparaitre(joueur.p.x + 5, joueur.p.z - 27); son.craque(); dire('Ne la quitte pas des yeux.', 4); plusTard(9, () => conseil('souffle', 'F : retiens ton souffle, sans bouger. Elles te perdent.')); }
    if (passe('penchee2')) { penchee.apparaitre(joueur.p.x - 9, joueur.p.z - 24); }
    if (passe('vallee')) { penchee.disparaitre(); reprise = -11; ombres.vider(); const z = joueur.p.z; changer('cine'); cine.jouer(vallee(), () => { joueur.replacer(z); changer('jeu'); surgir({ murs: 4, cachees: 2 }); }); }
    if (passe('crane')) { reprise = -60; surgir({ geants: 1, murs: 2, courent: 3 }); }
    if (passe('mer')) { reprise = -141; ombres.vider(); dire('L’eau n’a pas de fond. Ne regarde pas dessous.', 4.5); }
    if (passe('passeur')) { traversee = 0; passeur.groupe.scale.setScalar(1.05); passeur.groupe.rotation.set(0, 0, 0); passeur.phase = 0; passeur.groupe.position.set(-150, -1, joueur.p.z - 52); passeur.groupe.visible = true; son.trompe(1.4); }
    if (passe('maree')) { reprise = -195; surgir({ courent: 16, geants: 1, cachees: 3 }); son.dechirure(); }
    if (passe('nef')) { penchee.disparaitre(); reprise = SEUIL_NEF - 4; dire('Les ombres n’entrent pas ici.', 4); }
    if (Math.hypot(joueur.p.x - RUBAN.x, joueur.p.z - (RUBAN.z - 2)) < 2.8) {
      ombres.vider(); changer('fin'); cine.jouer(finale(), () => { document.exitPointerLock?.(); document.body.dataset.etat = 'credits'; });
    }
  };

  const lanceur = new THREE.Raycaster(), dirTir = V(0, 0, 0), bouche = V(0, 0, 0);
  const tirer = () => {
    if (joueur.pris) return; const r = joueur.tirer(); if (!r) return;
    if (r === 'vide') { son.clic(); joueur.arme.recharger(); return; } if (r === 'enraye') { son.clic(); peur.choc(0.05); conseil('enraye', 'Enrayé ! R pour dégager la culasse.'); return; }
    son.tir(); retro.eclair = 1; cam.updateMatrixWorld(true); joueur.arme.bouche.getWorldPosition(bouche); cam.getWorldDirection(dirTir);
    const ecart = (1 - joueur.arme.visee * 0.88) * (0.008 + joueur.vitesse * 0.003 + joueur.stress * 0.014); dirTir.x += (Math.random() - 0.5) * ecart; dirTir.y += (Math.random() - 0.5) * ecart; dirTir.z += (Math.random() - 0.5) * ecart; dirTir.normalize();
    part.jet(bouche, { n: 16, couleur: '#ffc470', taille: 0.028, vie: 0.13, vitesse: 13, etale: 0.13, dir: dirTir, poids: 0, eclat: 2.4 }); part.jet(bouche, { n: 5, couleur: '#ff9a40', taille: 0.018, vie: 0.5, vitesse: 5, etale: 0.35, dir: dirTir, poids: 7, eclat: 2 }); part.jet(bouche, { n: 15, couleur: '#8fa09e', taille: 0.085, vie: 1.3, vitesse: 1.9, etale: 0.18, dir: dirTir, poids: -0.4, frein: 3.4 });
    const dr = V(Math.cos(joueur.lacet), 0, -Math.sin(joueur.lacet)); douilles.jeter(joueur.arme.ejection.getWorldPosition(V(0, 0, 0)), dr.multiplyScalar(0.7 + Math.random() * 0.6).add(V((Math.random() - 0.5) * 0.5, 2.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.5)));
    // le souffle du coup soulève la poussière
    if (cam.rotation.x < 0.25) part.jet(V(joueur.p.x + dirTir.x * 1.6, joueur.p.y + 0.05, joueur.p.z + dirTir.z * 1.6), { n: 9, couleur: '#6e7774', taille: 0.13, vie: 1.3, vitesse: 0.8, etale: 0.9, poids: 0.2, frein: 2.2, rayon: 1.4 });
    lanceur.set(cam.position, dirTir); lanceur.far = 170;
    if (leurre >= 0 && Math.hypot(appat.groupe.position.x - joueur.p.x - dirTir.x * 8, appat.groupe.position.z - joueur.p.z - dirTir.z * 8) < 14) { leurre = -1; appat.groupe.visible = false; retro.parasites = 0.3; son.parasite(0.3); peur.choc(0.3); }
    const mur = lanceur.intersectObjects(monde.solides, false)[0], vise = ombres.viser(cam.position, dirTir, mur?.distance ?? 170), elle = penchee.viser(cam.position, dirTir, Math.min(mur?.distance ?? 170, vise?.dist ?? 170));
    if (elle) { penchee.toucher(elle.tete); peur.courage += 0.05; } else if (vise) { const p = cam.position.clone().addScaledVector(dirTir, vise.dist); part.jet(p, { n: 16, couleur: '#020305', taille: 0.07, vie: 0.7, vitesse: 3, etale: 0.8, poids: 6 }); if (ombres.toucher(vise.ombre)) { peur.niveau *= 0.93; peur.courage += joueur.arme.visee * 0.1; } else son.crayon(3); }
    else if (mur) { part.jet(mur.point, { n: 12, couleur: '#b9b6ae', taille: 0.05, vie: 0.7, vitesse: 2.4, etale: 0.7, dir: dirTir.clone().negate(), poids: 7 }); part.jet(mur.point, { n: 7, couleur: '#8b8883', taille: 0.16, vie: 1.4, vitesse: 0.6, etale: 0.8, poids: 0.1, frein: 2.5 }); if (mur.distance < 50) son.impact(); }
  };

  // ---------------------------------------------------------- un pas de temps
  // Le metteur en peur : il attend que tu te croies seul.
  let prochainEffroi = 16, leurre = -1, effroiElle = 0; const pLeurre = V(0, 0, 0);
  const effrayer = (dt: number) => {
    if (leurre >= 0) { // la petite soeur, de dos… ce n'est pas elle
      leurre += dt; const d = Math.hypot(pLeurre.x - joueur.p.x, pLeurre.z - joueur.p.z), g = appat.groupe; appat.animer(t, { v: 0, phase: 0, vent: 1.4 });
      if (leurre < 100) { if (d < 7.5) leurre = 100; else if (leurre > 26) { leurre = -1; g.visible = false; retro.parasites = 0.25; son.parasite(0.3); } }
      else { const k = leurre - 100, a = Math.atan2(joueur.p.x - pLeurre.x, joueur.p.z - pLeurre.z) - g.rotation.y; appat.tete.rotation.y = Math.atan2(Math.sin(a), Math.cos(a)) * THREE.MathUtils.smoothstep(k, 0.1, 0.55); appat.tete.rotation.z = 0.5 * THREE.MathUtils.smoothstep(k, 0.4, 0.8); if (k > 0.1 && k - dt <= 0.1) ici(pLeurre, 40, () => son.craque());
        if (k > 1.05) { leurre = -1; g.visible = false; sursaut(0.4); son.cri(); const o = ombres.naitre(pLeurre.x, pLeurre.z, 'rampe'); if (o) { o.chrono = 0; o.bug = 0.4; o.typeBug = 5; } } }
    }
    panne = Math.max(0, panne - dt); prochainEffroi -= dt * (0.7 + peur.niveau * 0.6); if (prochainEffroi > 0 || joueur.p.z < SEUIL_NEF || ombres.vivantes > 5 || joueur.pris) return;
    prochainEffroi = 11 + Math.random() * 15; const h = Math.random(), dos = V(joueur.p.x - regard.x * 12, 0, joueur.p.z - regard.z * 12);
    if (h < 0.24) { const o = ombres.naitre(dos.x, dos.z, 'traque'); if (o) o.chrono = 0; } // elle marche derrière toi
    else if (h < 0.42) { const s = monde.statueProche(joueur.p, 2.5, 9); if (s) { const p = monde.briser(s); part.jet(p.clone().setY(p.y + 0.9), { n: 90, couleur: '#a9b0aa', taille: 0.13, vie: 1.6, vitesse: 2.4, etale: 1, poids: 4, rayon: 1, frein: 1 }); ici(p, 30, () => son.pierre(3)); const o = ombres.naitre(p.x, p.z, 'fige'); if (o) { o.apres = 'rampe'; o.chrono = 0.35; o.bug = 0.35; o.typeBug = 1; ombres.ev.surprise(o); } } } // une des statues n'en était pas une
    else if (h < 0.58) { panne = 1.7; ici(dos, 30, () => son.rale(1.5)); plusTard(1.6, () => { const o = ombres.naitre(joueur.p.x + regard.x * 4.6, joueur.p.z + regard.z * 4.6, 'fige'); if (o) { o.irreelle = true; o.chrono = 0.75; o.apres = 'fige'; } son.cri(); sursaut(0.32); plusTard(0.7, () => { if (o) { o.vivante = false; o.mort = 1; } }); }); } // la lampe meurt, revient… et il y a quelqu'un
    else if (h < 0.72) { retro.gel = 0.42; son.parasite(0.45); plusTard(0.42, () => { retro.parasites = 0.22; retro.restes = 0.9; const o = ombres.surMur(joueur.p, 3, 14); if (o) o.chrono = 2; peur.choc(0.12); }); } // l'image se fige, le monde non
    else if (h < 0.86 && leurre < 0 && joueur.p.z < 70 && joueur.p.z > -230) { const x = Math.max(-10, Math.min(10, joueur.p.x + (Math.random() < 0.5 ? -3.5 : 3.5))), z = joueur.p.z - 19; pLeurre.set(x, hauteur(x, z), z); leurre = 0; appat.groupe.position.copy(pLeurre); appat.groupe.rotation.y = Math.PI; appat.tete.rotation.set(0, 0, 0); appat.groupe.visible = true; ici(pLeurre, 60, () => son.berceuse()); }
    else { ici(dos, 24, () => son.chuchoter(1.4)); for (let i = 0; i < 4; i++) plusTard(0.9 + i * 0.42, () => ici(V(joueur.p.x - regard.x * (6 - i), 0, joueur.p.z - regard.z * (6 - i)), 16, () => son.pas(true))); } // des pas, dans les tiens
  };
  let trompeDans = 20, trainee = 0; const regard = V(0, 0, 0);
  const avancer = (dt: number) => {
    if (etat === 'pause') return;
    t += dt;
    const dus = aFaire.filter((x) => (x.d -= dt) <= 0); aFaire = aFaire.filter((x) => x.d > 0); dus.forEach((x) => x.f());
    if (t > finTexte) texte.classList.remove('visible');

    cam.getWorldDirection(regard); regard.y = 0; regard.normalize();
    const mt = dt * (peur.sangFroid > 0 ? 0.5 : 1); // sang-froid : le monde ralentit, pas toi
    let proche = 99, geant = 0, brave = false, dos = false;
    for (const o of ombres.liste) if (o.vivante && o.etat !== 'cache' && o.etat !== 'flaque') { const d = o.p.distanceTo(joueur.p); if (o.etat !== 'traque') proche = Math.min(proche, d); if (o.ech > 1.6) geant = 0.35; if (d < 15) { const f = -((joueur.p.x - o.p.x) * regard.x + (joueur.p.z - o.p.z) * regard.z) / Math.max(d, 0.1); if (f > 0.93) brave = true; else if (f < -0.2) dos = true; } }
    const libre = etat === 'jeu'; effroiElle = penchee.avancer(mt, t, joueur.p, regard, peur.silence, peur.niveau); if (penchee.active && penchee.vue && penchee.p.distanceTo(joueur.p) < 16) brave = true;
    const menace = libre ? Math.min(1, 0.06 + Math.max(0, 1 - proche / 22) * 0.72 + ombres.vivantes * 0.012 + (1 - vie / VIE_MAX) * 0.35 + geant + effroiElle + (traversee >= 0 ? 0.4 : 0) + (lampeOn && panne <= 0 ? 0 : 0.14)) : 0;
    peur.avancer(dt, { menace, retient: libre && joueur.touches.has('KeyF'), vitesse: joueur.vitesse, brave: brave && joueur.arme.visee > 0.7, fuit: dos && joueur.vitesse > 4.5 }); if (!libre) peur.niveau *= Math.exp(-dt * 1.5);
    joueur.stress = Math.min(1, peur.niveau + (peur.panique > 0 ? 0.25 : 0)); joueur.apnee = libre && joueur.touches.has('KeyF') && peur.air > 0; joueur.miroir = libre && joueur.touches.has('KeyE'); ombres.peur = peur.niveau; ombres.silence = peur.silence;
    if (joueur.pris) { const e = penchee.oeil(), x = e.x - joueur.p.x, z = e.z - joueur.p.z, k = 1 - Math.exp(-dt * 16), a = Math.atan2(-x, -z); joueur.lacet += Math.atan2(Math.sin(a - joueur.lacet), Math.cos(a - joueur.lacet)) * k; joueur.tangage += (Math.atan2(e.y - joueur.p.y - 1.62, Math.hypot(x, z)) - joueur.tangage) * k; joueur.secousse = Math.max(joueur.secousse, 0.4); }
    joueur.avancer(dt, t, libre);
    if (libre) effrayer(dt);
    if (etat === 'menu') { cam.position.set(1.2, 1.25, 106.5); cam.rotation.set(0.3 + Math.sin(t * 0.12) * 0.02, -0.02 + Math.sin(t * 0.08) * 0.05, 0); cam.fov = 68; cam.updateProjectionMatrix(); }
    if (etat === 'mort') cam.rotation.z += 0.12;
    if (etat === 'jeu') scenario();
    cine.avancer(dt);

    const degats = ombres.avancer(mt, t, joueur.p, regard); sansCoup += dt;
    if (degats && etat === 'jeu') { if (!invincible) vie -= degats; sansCoup = 0; son.coup(); joueur.secousse = Math.max(joueur.secousse, 0.6); sursaut(0.16); if (vie <= 0) mourir(); }
    if (sansCoup > 4 && vie < VIE_MAX && etat === 'jeu') { vie++; sansCoup = 3.3; }
    son.avancer(dt, proche, ombres.vivantes); if (ombres.trouble > 0.45 && Math.random() < dt * 1.6) son.bug(ombres.trouble);

    if (traversee >= 0) { // le passeur traverse, s'arrête, baisse la tête vers toi, repart
      traversee += dt; const a = THREE.MathUtils.smoothstep(traversee, 15.5, 17.5), b = THREE.MathUtils.smoothstep(traversee, 21.5, 24), arret = a * (1 - b), v = 0.42 * (1 - arret);
      passeur.groupe.position.x += dt * v * 26 * 1.05; passeur.marcher(dt, v, arret, cam.position);
      if (traversee > 18 && traversee - dt <= 18) { son.trompe(1.6); retro.bug = 0.8; retro.restes = 0.7; plusTard(1.2, () => son.rire(1.4)); }
      if (passeur.groupe.position.x > 230) { passeur.groupe.visible = false; traversee = -1; }
    }
    trompeDans -= dt; if (trompeDans < 0) { trompeDans = 38 + Math.random() * 40; if (etat === 'jeu') son.trompe(0.45); }

    // braises et cendres portées par le vent
    trainee -= dt; if (trainee < 0) { trainee = 0.09; const a = Math.random() * 6.283, d = 3 + Math.random() * 20; part.jet(V(cam.position.x + Math.cos(a) * d, cam.position.y - 1 + Math.random() * 4, cam.position.z + Math.sin(a) * d), { n: 1, couleur: Math.random() < 0.3 ? '#d9683a' : '#1a1c20', taille: 0.045, vie: 5, vitesse: 0.6, etale: 0.6, dir: V(0.8, 0.5, 0.2), poids: -0.12, frein: 0.1, eclat: 1.3 }); }
    if (joueur.arme.chaleur > 0.35 && Math.random() < dt * 26 * joueur.arme.chaleur) { joueur.arme.bouche.getWorldPosition(bouche); part.jet(bouche, { n: 1, couleur: '#93a5a3', taille: 0.03, vie: 1.5, vitesse: 0.12, etale: 0.3, dir: HAUT, poids: -0.5, frein: 0.6 }); }
    part.avancer(mt); douilles.avancer(dt); rides = Math.max(0, rides - dt * 0.8); monde.rider(joueur.p.x, joueur.p.z, rides);
    ciel.avancer(dt, t, cam.position, ombres.vivantes > 0); monde.avancer(dt, t, cam.position, regard, peur.niveau); lointain.avancer(mt, t, cam.position);
    retro.bug = Math.max(retro.bug - dt * 1.5, ombres.trouble > 0.5 ? (ombres.trouble - 0.5) * 0.8 : 0); retro.peur = etat === 'jeu' ? joueur.stress : retro.peur * Math.exp(-dt * 3); retro.coeur = joueur.coeurBat; retro.calme += ((peur.sangFroid > 0 ? 1 : 0) - retro.calme) * Math.min(1, dt * 4); if (peur.panique > 0 && Math.random() < dt * 2.5) { retro.restes = 0.5; retro.bug = 0.6; } if (peur.niveau > 0.7 && Math.random() < dt * 0.35) { retro.restes = 0.3; retro.bug = 0.35; } retro.avancer(dt);
    { const f = Math.min(1, Math.max(0, 1 - Math.min(proche, penchee.active ? penchee.p.distanceTo(joueur.p) : 99) / 13)), cl = Math.random() < f * 0.35 ? 0.15 : 1; lampe.intensity = lampeOn && panne <= 0 && (libre || etat === 'mort') ? 8.5 * cl : panne > 0 && Math.random() < 0.06 ? 5 : 0; }

    // la carte d'ombres suit la caméra, par crans pour éviter le scintillement
    const cx = Math.round(cam.position.x / 4) * 4, cz = Math.round((cam.position.z - 16) / 4) * 4;
    soleil.target.position.set(cx, 0, cz); soleil.position.copy(DIR_OEIL).multiplyScalar(120).add(soleil.target.position);
    $('munitions').textContent = joueur.arme.recharge > 0 ? '· · ·' : joueur.arme.enraye ? '✕' : '❘'.repeat(joueur.arme.balles);
    $('viseur').style.opacity = String(etat === 'jeu' ? 0.6 * (1 - joueur.arme.visee) * (1 - joueur.arme.miroir) : 0);
    dessinerEncre();
  };
  const image = () => {
    if (joueur.arme.miroir > 0.04 && etat === 'jeu') { // reflet : on rend ce qu'il y a derrière
      const v = joueur.corps.groupe.visible; joueur.corps.groupe.visible = false; joueur.arme.groupe.visible = false; camDos.position.copy(cam.position); camDos.rotation.set(-cam.rotation.x * 0.5 - 0.03, cam.rotation.y + Math.PI + 0.1, 0, 'YXZ');
      const li = lampe.intensity; lampe.intensity = 0; const eau = monde.masquerEau(true); rendu.setRenderTarget(glace); rendu.render(scene, camDos); rendu.setRenderTarget(null); monde.masquerEau(false, eau); lampe.intensity = li; joueur.corps.groupe.visible = v; joueur.arme.groupe.visible = true;
    }
    retro.dessiner(scene, cam, t);
  };

  const taille = () => { retro.redimensionner(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); encre.width = innerWidth; encre.height = innerHeight; };
  addEventListener('resize', taille); taille();

  // ---------------------------------------------------------- commandes
  const vue = rendu.domElement; let capture = false, glisse = false, avantPause: Etat = 'jeu';
  const capturer = async () => { try { await vue.requestPointerLock(); } catch { console.warn('Souris non capturée : maintiens le clic pour regarder.'); } };
  const pauser = () => { avantPause = etat; joueur.touches.clear(); joueur.vise = false; changer('pause'); son.pause(); };
  document.addEventListener('pointerlockchange', () => { const avait = capture; capture = document.pointerLockElement === vue; if (avait && !capture && (etat === 'jeu' || etat === 'cine')) pauser(); });
  $('jouer').onclick = () => { son.demarrer(); void capturer(); if (etat === 'pause') changer(avantPause); else nouvellePartie(); };
  $<HTMLInputElement>('sens').oninput = (e) => { sens = +(e.target as HTMLInputElement).value; };
  $<HTMLInputElement>('volume').oninput = (e) => son.regler(+(e.target as HTMLInputElement).value);
  $<HTMLInputElement>('invincible').onchange = (e) => { invincible = (e.target as HTMLInputElement).checked; };
  $<HTMLInputElement>('doux').onchange = (e) => { retro.doux = (e.target as HTMLInputElement).checked; };
  $<HTMLSelectElement>('finesse').onchange = (e) => { retro.hauteur = +(e.target as HTMLSelectElement).value; taille(); };
  addEventListener('keydown', (e) => {
    if (etat !== 'jeu' && etat !== 'cine') return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (etat === 'jeu') joueur.touches.add(e.code);
    if (e.code === 'KeyR' && etat === 'jeu') joueur.arme.recharger();
    if (e.code === 'KeyL' && etat === 'jeu' && !e.repeat) { lampeOn = !lampeOn; son.clic(); }
    if (e.code === 'KeyT' && etat === 'jeu') joueur.arme.jouer('inspecte');
    if (e.code === 'Enter' && etat === 'cine') cine.arreter();
    if (e.code === 'Escape' && !capture) pauser();
  });
  addEventListener('keyup', (e) => joueur.touches.delete(e.code));
  addEventListener('blur', () => { joueur.touches.clear(); joueur.vise = false; });
  vue.addEventListener('contextmenu', (e) => e.preventDefault());
  vue.addEventListener('mousedown', (e) => { if (e.button === 2) { joueur.vise = etat === 'jeu'; return; } if (e.button) return; if (!capture) { glisse = true; void capturer(); } if (etat === 'jeu') tirer(); });
  addEventListener('mouseup', (e) => { if (e.button === 2) joueur.vise = false; else glisse = false; });
  addEventListener('mousemove', (e) => { if ((capture || glisse) && etat === 'jeu') joueur.tourner(e.movementX, e.movementY, 0.0021 * sens); });

  // ---------------------------------------------------------- boucle
  let avant = performance.now(), lent = 0, manuel = false;
  const boucle = (n: number) => {
    if (manuel) return;
    requestAnimationFrame(boucle);
    const dt = Math.max(0, Math.min(0.05, (n - avant) / 1000)); avant = n; avancer(dt); image();
    // machine lente : on baisse la définition plutôt que la fluidité
    lent = dt > 0.026 ? lent + dt : Math.max(0, lent - dt);
    if (lent > 3 && retro.hauteur > 300) { retro.hauteur = Math.max(300, retro.hauteur - 90); lent = 0; taille(); }
  };
  // Prise pour les tests automatiques et pour la console du navigateur
  (window as unknown as Record<string, unknown>).jeu = {
    joueur, ombres, rendu, cam, avancer, image, tirer, changer, nouvellePartie, ciel, cine, surgir, passeur, lointain, part, retro, monde, vues, introduction, vallee, finale, peur, penchee, son, appat, effroi: () => { prochainEffroi = 0; effrayer(0); }, forcerLeurre: (x: number, z: number) => { pLeurre.set(x, hauteur(x, z), z); leurre = 0; appat.groupe.position.copy(pLeurre); appat.groupe.rotation.y = Math.PI; appat.groupe.visible = true; }, get leurre() { return leurre; },
    arreter: () => { manuel = true; }, get etat() { return etat; }, get vie() { return vie; },
  };
  changer('menu'); requestAnimationFrame(boucle);
}

// Laisse l'écran de chargement s'afficher avant de sculpter le monde
setTimeout(() => { try { lancer(); } catch (e) { erreur(e instanceof Error ? e.message : String(e)); } }, 60);
