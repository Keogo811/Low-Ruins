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
import { Particules } from './particules';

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
  const joueur = new Joueur(cam, monde.obstacles);
  const passeur = lointain.passeur;
  scene.add(ciel.groupe, lointain.groupe, monde.groupe, ombres.groupe, part.points, joueur.corps.groupe, passeur.groupe);

  // La lumière vient de l'œil : on marche à contre-jour, vers lui.
  scene.add(new THREE.HemisphereLight('#a3b8c8', '#6a625e', 2.35));
  const soleil = new THREE.DirectionalLight('#f2eee2', 4.3);
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 230 });
  scene.add(soleil, soleil.target);
  // un peu de clarté sur l'arme et les mains, sinon à contre-jour
  const appoint = new THREE.PointLight('#c9d6de', 0.55, 1.6, 1.2); appoint.position.set(-0.25, 0.3, 0.1); cam.add(appoint);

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
  ombres.ev = {
    mort: (o) => { son.dechirure(); part.jet(o.centre.clone(), { n: o.ech > 2 ? 160 : 46, couleur: '#020305', taille: 0.09 * Math.min(2.4, o.ech), vie: 1, vitesse: 2.6 * Math.min(2, o.ech), etale: 1, poids: 7, rayon: 0.6 * o.ech }); },
    pas: (o) => { const d = o.p.distanceTo(joueur.p); if (o.ech > 1.6) { son.seisme(Math.max(0, 0.7 - d / 50)); joueur.secousse = Math.max(joueur.secousse, 0.75 - d / 45); } part.jet(o.p.clone(), { n: o.ech > 1.6 ? 40 : 9, couleur: '#6f6c68', taille: 0.12, vie: 1.2, vitesse: 1.6, etale: 0.8, poids: 1.2, frein: 1.8, rayon: 0.6 * o.ech }); },
    bond: () => son.crayon(3),
    mue: () => { son.cri(); son.trompe(0.7); retro.bug = 1; joueur.secousse = 0.9; },
    surprise: () => { son.cri(); retro.bug = Math.max(retro.bug, 0.7); joueur.stress = Math.min(1, joueur.stress + 0.35); },
  };
  let rides = 0;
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
  const nettoyer = () => { ombres.vider(); aFaire = []; passeur.groupe.visible = false; traversee = -1; retro.bug = 0; };
  const nouvellePartie = () => {
    nettoyer(); vie = VIE_MAX; vues.clear(); reprise = DEPART.z - 16; joueur.replacer(reprise); changer('cine');
    cine.jouer(introduction(), () => { joueur.replacer(DEPART.z - 16); changer('jeu'); dire('Retrouve-la.', 4); });
  };
  const mourir = () => {
    changer('mort'); son.notes([45, 44, 40], 0.9); dire('La pierre te gagne.', 3.2);
    plusTard(4, () => { nettoyer(); vie = VIE_MAX; for (const [n, z] of Object.entries(moments)) if (z < reprise) vues.delete(n); joueur.replacer(reprise); changer('jeu'); });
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
  const moments: Record<string, number> = { guetteuses: 78, ville: 40, vallee: -12, crane: -62, mer: -142, passeur: -152, maree: -196, nef: SEUIL_NEF - 2 };
  const passe = (n: string) => { if (vues.has(n) || joueur.p.z > moments[n]) return false; vues.add(n); return true; };
  let traversee = -1;
  const scenario = () => {
    if (passe('guetteuses')) { surgir({ cachees: 2, murs: 1 }); }
    if (passe('ville')) { reprise = 42; surgir({ courent: 6, murs: 3, cachees: 1 }); son.dechirure(); dire('On dessine derrière toi.', 3); }
    if (passe('vallee')) { reprise = -11; ombres.vider(); const z = joueur.p.z; changer('cine'); cine.jouer(vallee(), () => { joueur.replacer(z); changer('jeu'); surgir({ murs: 4, cachees: 2 }); }); }
    if (passe('crane')) { reprise = -60; surgir({ geants: 1, murs: 2, courent: 3 }); }
    if (passe('mer')) { reprise = -141; ombres.vider(); dire('L’eau n’a pas de fond. Ne regarde pas dessous.', 4.5); }
    if (passe('passeur')) { traversee = 0; passeur.groupe.scale.setScalar(1.05); passeur.groupe.rotation.set(0, 0, 0); passeur.phase = 0; passeur.groupe.position.set(-150, -1, joueur.p.z - 52); passeur.groupe.visible = true; son.trompe(1.4); }
    if (passe('maree')) { reprise = -195; surgir({ courent: 16, geants: 1, cachees: 3 }); son.dechirure(); }
    if (passe('nef')) { reprise = SEUIL_NEF - 4; dire('Les ombres n’entrent pas ici.', 4); }
    if (Math.hypot(joueur.p.x - RUBAN.x, joueur.p.z - (RUBAN.z - 2)) < 2.8) {
      ombres.vider(); changer('fin'); cine.jouer(finale(), () => { document.exitPointerLock?.(); document.body.dataset.etat = 'credits'; });
    }
  };

  const lanceur = new THREE.Raycaster(), dirTir = V(0, 0, 0), bouche = V(0, 0, 0);
  const tirer = () => {
    if (!joueur.arme.balles && !joueur.arme.recharge) { son.clic(); joueur.arme.recharger(); return; }
    if (!joueur.tirer()) return;
    son.tir(); son.douille(); cam.updateMatrixWorld(true); joueur.arme.bouche.getWorldPosition(bouche); cam.getWorldDirection(dirTir);
    const ecart = (1 - joueur.arme.visee * 0.85) * (0.006 + joueur.vitesse * 0.0025 + joueur.stress * 0.008); dirTir.x += (Math.random() - 0.5) * ecart; dirTir.y += (Math.random() - 0.5) * ecart; dirTir.z += (Math.random() - 0.5) * ecart; dirTir.normalize();
    part.jet(bouche, { n: 9, couleur: '#ffd08a', taille: 0.03, vie: 0.12, vitesse: 7, etale: 0.18, dir: dirTir, poids: 0, eclat: 1.6 }); part.jet(bouche, { n: 9, couleur: '#a7adb0', taille: 0.06, vie: 0.9, vitesse: 1.2, etale: 0.2, dir: dirTir, poids: -0.5, frein: 3 });
    part.jet(bouche.clone().addScaledVector(dirTir, -0.2).add(V(0, 0.03, 0)), { n: 1, couleur: '#c79a4e', taille: 0.03, vie: 1.2, vitesse: 2.2, etale: 0.15, dir: V(Math.cos(joueur.lacet) * 0.7, 1, -Math.sin(joueur.lacet) * 0.7), poids: 9 }); // douille
    lanceur.set(cam.position, dirTir); lanceur.far = 170;
    const mur = lanceur.intersectObjects(monde.solides, false)[0], vise = ombres.viser(cam.position, dirTir, mur?.distance ?? 170);
    if (vise) { const p = cam.position.clone().addScaledVector(dirTir, vise.dist); part.jet(p, { n: 16, couleur: '#020305', taille: 0.07, vie: 0.7, vitesse: 3, etale: 0.8, poids: 6 }); if (ombres.toucher(vise.ombre)) joueur.stress = Math.max(0, joueur.stress - 0.07); else son.crayon(3); }
    else if (mur) { part.jet(mur.point, { n: 12, couleur: '#b9b6ae', taille: 0.05, vie: 0.7, vitesse: 2.4, etale: 0.7, dir: dirTir.clone().negate(), poids: 7 }); part.jet(mur.point, { n: 7, couleur: '#8b8883', taille: 0.16, vie: 1.4, vitesse: 0.6, etale: 0.8, poids: 0.1, frein: 2.5 }); if (mur.distance < 50) son.impact(); }
  };

  // ---------------------------------------------------------- un pas de temps
  let trompeDans = 20, trainee = 0; const regard = V(0, 0, 0);
  const avancer = (dt: number) => {
    if (etat === 'pause') return;
    t += dt;
    const dus = aFaire.filter((x) => (x.d -= dt) <= 0); aFaire = aFaire.filter((x) => x.d > 0); dus.forEach((x) => x.f());
    if (t > finTexte) texte.classList.remove('visible');

    let proche = 99, geant = 0; for (const o of ombres.liste) if (o.vivante && o.etat !== 'cache') { proche = Math.min(proche, o.p.distanceTo(joueur.p)); if (o.ech > 1.6) geant = 0.35; }
    const menace = etat === 'jeu' ? Math.min(1, Math.max(0, 1 - proche / 20) * 0.85 + ombres.vivantes * 0.012 + (1 - vie / VIE_MAX) * 0.4 + geant + (traversee >= 0 ? 0.45 : 0)) : 0;
    joueur.avancer(dt, t, etat === 'jeu', menace);
    if (etat === 'menu') { cam.position.set(1.2, 1.25, 106.5); cam.rotation.set(0.3 + Math.sin(t * 0.12) * 0.02, -0.02 + Math.sin(t * 0.08) * 0.05, 0); cam.fov = 68; cam.updateProjectionMatrix(); }
    if (etat === 'mort') cam.rotation.z += 0.12;
    if (etat === 'jeu') scenario();
    cine.avancer(dt);

    cam.getWorldDirection(regard); regard.y = 0; regard.normalize();
    const degats = ombres.avancer(dt, t, joueur.p, regard); sansCoup += dt;
    if (degats && etat === 'jeu') { if (!invincible) vie -= degats; sansCoup = 0; son.coup(); joueur.secousse = Math.max(joueur.secousse, 0.6); joueur.stress = Math.min(1, joueur.stress + 0.2); retro.bug = Math.max(retro.bug, 0.5); if (vie <= 0) mourir(); }
    if (sansCoup > 4 && vie < VIE_MAX && etat === 'jeu') { vie++; sansCoup = 3.3; }
    son.avancer(dt, proche, ombres.vivantes); if (ombres.trouble > 0.45 && Math.random() < dt * 1.6) son.bug(ombres.trouble);

    if (traversee >= 0) { // le passeur traverse, s'arrête, baisse la tête vers toi, repart
      traversee += dt; const a = THREE.MathUtils.smoothstep(traversee, 15.5, 17.5), b = THREE.MathUtils.smoothstep(traversee, 21.5, 24), arret = a * (1 - b), v = 0.42 * (1 - arret);
      passeur.groupe.position.x += dt * v * 26 * 1.05; passeur.marcher(dt, v, arret);
      if (traversee > 18 && traversee - dt <= 18) { son.trompe(1.6); retro.bug = 0.8; }
      if (passeur.groupe.position.x > 230) { passeur.groupe.visible = false; traversee = -1; }
    }
    trompeDans -= dt; if (trompeDans < 0) { trompeDans = 38 + Math.random() * 40; if (etat === 'jeu') son.trompe(0.45); }

    // braises et cendres portées par le vent
    trainee -= dt; if (trainee < 0) { trainee = 0.09; const a = Math.random() * 6.283, d = 3 + Math.random() * 20; part.jet(V(cam.position.x + Math.cos(a) * d, cam.position.y - 1 + Math.random() * 4, cam.position.z + Math.sin(a) * d), { n: 1, couleur: Math.random() < 0.3 ? '#d9683a' : '#1a1c20', taille: 0.045, vie: 5, vitesse: 0.6, etale: 0.6, dir: V(0.8, 0.5, 0.2), poids: -0.12, frein: 0.1, eclat: 1.3 }); }
    part.avancer(dt); rides = Math.max(0, rides - dt * 0.8); monde.rider(joueur.p.x, joueur.p.z, rides);
    ciel.avancer(dt, t, cam.position, ombres.vivantes > 0); monde.avancer(dt, t, cam.position); lointain.avancer(dt, t, cam.position);
    retro.bug = Math.max(retro.bug - dt * 1.5, ombres.trouble > 0.5 ? (ombres.trouble - 0.5) * 0.8 : 0); retro.stress = joueur.stress * 0.75;

    // la carte d'ombres suit la caméra, par crans pour éviter le scintillement
    const cx = Math.round(cam.position.x / 4) * 4, cz = Math.round((cam.position.z - 16) / 4) * 4;
    soleil.target.position.set(cx, 0, cz); soleil.position.copy(DIR_OEIL).multiplyScalar(120).add(soleil.target.position);
    $('munitions').textContent = joueur.arme.recharge > 0 ? '· · ·' : '❘'.repeat(joueur.arme.balles);
    $('viseur').style.opacity = String(etat === 'jeu' ? 0.75 * (1 - joueur.arme.visee) : 0);
    dessinerEncre();
  };
  const image = () => retro.dessiner(scene, cam, t);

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
  $<HTMLSelectElement>('finesse').onchange = (e) => { retro.hauteur = +(e.target as HTMLSelectElement).value; taille(); };
  addEventListener('keydown', (e) => {
    if (etat !== 'jeu' && etat !== 'cine') return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (etat === 'jeu') joueur.touches.add(e.code);
    if (e.code === 'KeyR' && etat === 'jeu') joueur.arme.recharger();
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
    joueur, ombres, rendu, cam, avancer, image, tirer, changer, nouvellePartie, ciel, cine, surgir, passeur, lointain, part, retro, monde, vues, introduction, vallee, finale,
    arreter: () => { manuel = true; }, get etat() { return etat; }, get vie() { return vie; },
  };
  changer('menu'); requestAnimationFrame(boucle);
}

// Laisse l'écran de chargement s'afficher avant de sculpter le monde
setTimeout(() => { try { lancer(); } catch (e) { erreur(e instanceof Error ? e.message : String(e)); } }, 60);
