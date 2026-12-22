// Chef d'orchestre : menu, mise en scène, boucle de jeu.
import * as THREE from 'three';
import { Ciel, BRUME, DIR_OEIL } from './ciel';
import { Monde, creerAlea, DEPART, RUBAN, SEUIL_NEF } from './monde';
import { Ombres } from './ombres';
import { Joueur } from './joueur';
import { Son } from './son';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Une erreur doit toujours se voir. */
function erreur(m: string) { const e = $('erreur'); e.hidden = false; e.textContent = 'Le jeu a rencontré une erreur : ' + m; console.error(m); }
addEventListener('error', (e) => erreur(e.message));
addEventListener('unhandledrejection', (e) => erreur(String(e.reason)));

type Etat = 'menu' | 'intro' | 'jeu' | 'pause' | 'mort' | 'fin';

function lancer() {
  const rendu = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('vue'), antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  let finesse = Math.min(devicePixelRatio, 1.5);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(BRUME, 0.0068);
  const cam = new THREE.PerspectiveCamera(68, 1, 0.05, 3000); scene.add(cam);

  const alea = creerAlea(1212);
  const ciel = new Ciel(alea), monde = new Monde(alea), ombres = new Ombres(), son = new Son();
  scene.add(ciel.groupe, monde.groupe, ombres.groupe);
  const joueur = new Joueur(cam, monde.obstacles);
  joueur.surPas = (c) => son.pas(c);

  // La lumière vient de l'œil : on marche à contre-jour, vers lui.
  scene.add(new THREE.HemisphereLight('#8ea6bb', '#454548', 1.55));
  const soleil = new THREE.DirectionalLight('#e2eaea', 3.9);
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 190 });
  scene.add(soleil, soleil.target);

  let etat: Etat = 'menu', t = 0, tEtat = 0, vie = 5, sansCoup = 0, reprise = DEPART.z, vague = 0, aFaire: { d: number; f: () => void }[] = [];
  let sens = 1;

  // ---------------------------------------------------------- interface
  const texte = $('texte');
  let finTexte = 0;
  const dire = (m: string, duree = 4.5) => { texte.textContent = m; texte.classList.add('visible'); finTexte = t + duree; };
  const plusTard = (d: number, f: () => void) => aFaire.push({ d, f });
  const changer = (e: Etat) => {
    etat = e; tEtat = 0; document.body.dataset.etat = e;
    $('jouer').textContent = e === 'pause' ? 'Reprendre' : e === 'fin' ? 'Recommencer' : 'Commencer';
  };

  const encre = $<HTMLCanvasElement>('encre'), ctx = encre.getContext('2d')!;
  let derniereEncre = -1;
  /** Les coups reçus gribouillent les bords de l'écran. */
  const dessinerEncre = () => {
    const image = Math.floor(t * 9); if (image === derniereEncre) return; derniereEncre = image;
    const L = encre.width, H = encre.height, m = etat === 'mort' ? 1 : (5 - vie) / 5;
    ctx.clearRect(0, 0, L, H); if (m <= 0) return;
    ctx.strokeStyle = '#030406'; ctx.lineJoin = 'bevel';
    for (let i = 0; i < 26 * m; i++) {
      const cote = i % 4, a = Math.random(), prof = (0.06 + 0.2 * m * Math.random()) * Math.min(L, H);
      ctx.lineWidth = 1.5 + Math.random() * 4; ctx.beginPath();
      for (let k = 0; k < 16; k++) { const u = a + k * 0.012, v = (k & 1 ? 1 : 0) * prof * (0.6 + Math.random() * 0.7); ctx.lineTo(cote < 2 ? u * L : cote === 2 ? v : L - v, cote < 2 ? (cote ? H - v : v) : u * H); }
      ctx.stroke();
    }
  };

  // ---------------------------------------------------------- déroulé
  const nouvellePartie = () => {
    ombres.vider(); vie = 5; vague = 0; reprise = DEPART.z; aFaire = [];
    joueur.replacer(DEPART.z); changer('intro');
    plusTard(1.5, () => dire('Le jour où le ciel s’est brisé, tout le monde a levé les yeux.', 5));
    plusTard(7.5, () => dire('Toi, tu regardais ta petite sœur.', 4.5));
    plusTard(13, () => { changer('jeu'); dire('Retrouve-la.', 4); });
  };
  const mourir = () => {
    changer('mort'); son.notes([45, 44, 40], 0.9); dire('La pierre te gagne.', 3.2);
    plusTard(4, () => { ombres.vider(); vie = 5; vague = reprise === DEPART.z ? 0 : reprise > -30 ? 1 : 2; joueur.replacer(reprise); changer('jeu'); });
  };
  const surgir = (n: number) => {
    for (let i = 0; i < n; i++) plusTard(i * 0.22, () => {
      if (etat !== 'jeu') return;
      const a = (Math.random() - 0.5) * 4.6, d = 26 + Math.random() * 16; // surtout devant et sur les côtés
      const s = joueur.lacet + Math.PI + a; ombres.naitre(joueur.p.x + Math.sin(s) * d, joueur.p.z + Math.cos(s) * d);
    });
  };
  const scenario = () => {
    const z = joueur.p.z;
    if (vague === 0 && z < 44) { vague = 1; reprise = 46; surgir(9); son.dechirure(); dire('On dessine derrière toi.', 3); }
    if (vague === 1 && z < -46 && !aFaire.length) { vague = 2; reprise = -44; surgir(24); son.dechirure(); }
    if (vague === 2 && z < SEUIL_NEF - 2) { vague = 3; reprise = SEUIL_NEF - 4; dire('Les ombres n’entrent pas ici.', 4); }
    if (Math.hypot(joueur.p.x - RUBAN.x, z - (RUBAN.z - 2)) < 2.6) {
      changer('fin'); son.notes([69, 72, 76, 74, 69, 67, 69], 1.25);
      dire('Son ruban. Il est encore chaud.', 6);
      plusTard(8, () => { document.exitPointerLock?.(); document.body.dataset.etat = 'credits'; });
    }
  };

  const lanceur = new THREE.Raycaster();
  const etincelles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(42), 3)), new THREE.PointsMaterial({ color: '#c8d0d2', size: 0.07, transparent: true }));
  etincelles.frustumCulled = false; etincelles.visible = false; scene.add(etincelles);
  const vEt = Array.from({ length: 14 }, () => new THREE.Vector3()); let ageEt = 9;

  const tirer = () => {
    const avant = joueur.balles;
    if (!joueur.tirer()) { if (!avant) son.clic(); return; }
    son.tir();
    const d = new THREE.Vector3(); cam.getWorldDirection(d); lanceur.set(cam.position, d); lanceur.far = 160;
    const mur = lanceur.intersectObjects(monde.solides, false)[0];
    const vise = ombres.viser(cam.position, d, mur?.distance ?? 160);
    if (vise) { ombres.tuer(vise.ombre); son.dechirure(); }
    else if (mur) {
      const a = etincelles.geometry.attributes.position as THREE.BufferAttribute;
      vEt.forEach((v, i) => { a.setXYZ(i, mur.point.x, mur.point.y, mur.point.z); v.set(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(3).addScaledVector(d, -1.5); });
      a.needsUpdate = true; ageEt = 0; etincelles.visible = true; if (mur.distance < 50) son.impact();
    }
  };

  // ---------------------------------------------------------- un pas de temps
  const avancer = (dt: number) => {
    if (etat === 'pause') return;
    t += dt; tEtat += dt;
    const dus = aFaire.filter((x) => (x.d -= dt) <= 0); aFaire = aFaire.filter((x) => x.d > 0); dus.forEach((x) => x.f());
    if (t > finTexte) texte.classList.remove('visible');
    joueur.avancer(dt, t, etat === 'jeu');
    if (etat === 'menu') { cam.position.set(1.2, 1.25, 106.5); cam.rotation.set(0.3 + Math.sin(t * 0.12) * 0.02, -0.02 + Math.sin(t * 0.08) * 0.05, 0); }
    if (etat === 'intro') { // le regard quitte le sol et monte vers l'œil
      const k = THREE.MathUtils.smootherstep(tEtat, 2.5, 9), k2 = THREE.MathUtils.smootherstep(tEtat, 10, 13);
      joueur.tangage = -0.75 + k * 1.16 - k2 * 0.38; joueur.lacet = 0.35 - k * 0.45 + k2 * 0.1;
    }
    if (etat === 'jeu') scenario();
    const coups = ombres.avancer(dt, t, joueur.p);
    sansCoup += dt;
    if (coups && etat === 'jeu') { vie -= coups; sansCoup = 0; son.coup(); joueur.tangage += 0.03; if (vie <= 0) mourir(); }
    if (sansCoup > 5 && vie < 5 && etat === 'jeu') { vie++; sansCoup = 3.4; }
    let proche = 99; for (const o of ombres.liste) if (o.vivante) proche = Math.min(proche, o.p.distanceTo(joueur.p));
    son.avancer(dt, proche, ombres.vivantes);
    if (ageEt < 0.6) {
      ageEt += dt; const a = etincelles.geometry.attributes.position as THREE.BufferAttribute;
      vEt.forEach((v, i) => { v.y -= 9 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }); a.needsUpdate = true;
    } else etincelles.visible = false;
    ciel.avancer(dt, t, cam.position, ombres.vivantes > 0);
    monde.avancer(dt, t, cam.position);
    // la carte d'ombres suit le joueur, par crans pour éviter le scintillement
    const cx = Math.round(cam.position.x / 4) * 4, cz = Math.round((cam.position.z - 16) / 4) * 4;
    soleil.target.position.set(cx, 0, cz); soleil.position.copy(DIR_OEIL).multiplyScalar(95).add(soleil.target.position);
    $('munitions').textContent = joueur.recharge > 0 ? '· · ·' : '❘'.repeat(joueur.balles);
    dessinerEncre();
  };
  const image = () => rendu.render(scene, cam);

  const taille = () => {
    rendu.setPixelRatio(finesse); rendu.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    encre.width = innerWidth; encre.height = innerHeight;
  };
  addEventListener('resize', taille); taille();

  // ---------------------------------------------------------- commandes
  const vue = rendu.domElement;
  let capture = false, glisse = false;
  const capturer = async () => { try { await vue.requestPointerLock(); } catch { console.warn('Souris non capturée : maintiens le clic pour regarder.'); } };
  document.addEventListener('pointerlockchange', () => {
    const avait = capture; capture = document.pointerLockElement === vue;
    if (avait && !capture && (etat === 'jeu' || etat === 'intro')) { avantPause = etat; joueur.touches.clear(); changer('pause'); son.pause(); }
  });
  let avantPause: Etat = 'jeu';
  $('jouer').onclick = () => {
    son.demarrer(); void capturer();
    if (etat === 'pause') { const s = tEtat; changer(avantPause); if (avantPause === 'intro') tEtat = tIntro; else tEtat = s; } else nouvellePartie();
  };
  let tIntro = 0;
  $<HTMLInputElement>('sens').oninput = (e) => { sens = +(e.target as HTMLInputElement).value; };
  $<HTMLInputElement>('volume').oninput = (e) => son.regler(+(e.target as HTMLInputElement).value);
  addEventListener('keydown', (e) => {
    if (etat !== 'jeu' && etat !== 'intro') return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    joueur.touches.add(e.code);
    if (e.code === 'KeyR' && etat === 'jeu' && joueur.recharger()) { son.clic(); plusTard(0.7, () => son.clic()); plusTard(1.35, () => son.clic()); }
    if (e.code === 'Enter' && etat === 'intro') { aFaire = []; joueur.tangage = 0.03; joueur.lacet = 0; changer('jeu'); dire('Retrouve-la.', 4); }
    if (e.code === 'Escape' && !capture) { avantPause = etat; joueur.touches.clear(); changer('pause'); son.pause(); }
  });
  addEventListener('keyup', (e) => joueur.touches.delete(e.code));
  addEventListener('blur', () => joueur.touches.clear());
  vue.addEventListener('mousedown', (e) => { if (e.button) return; if (!capture) { glisse = true; void capturer(); } if (etat === 'jeu') tirer(); });
  addEventListener('mouseup', () => { glisse = false; });
  addEventListener('mousemove', (e) => { if ((capture || glisse) && etat === 'jeu') joueur.tourner(e.movementX, e.movementY, 0.0021 * sens); });

  // ---------------------------------------------------------- boucle
  let avant = performance.now(), lent = 0, manuel = false;
  const boucle = (n: number) => {
    if (manuel) return;
    requestAnimationFrame(boucle);
    const dt = Math.max(0, Math.min(0.05, (n - avant) / 1000)); avant = n;
    if (etat === 'intro') tIntro = tEtat;
    avancer(dt); image();
    // machine lente : on baisse la finesse plutôt que la fluidité
    lent = dt > 0.024 ? lent + dt : Math.max(0, lent - dt);
    if (lent > 2.5 && finesse > 0.6) { finesse = Math.max(0.6, finesse - 0.2); lent = 0; taille(); }
  };
  // Prise pour les tests automatiques et pour la console du navigateur
  (window as unknown as Record<string, unknown>).jeu = {
    joueur, ombres, rendu, cam, avancer, image, tirer, changer, nouvellePartie, ciel,
    arreter: () => { manuel = true; }, get etat() { return etat; }, get vie() { return vie; }, get vague() { return vague; },
  };
  changer('menu'); requestAnimationFrame(boucle);
}

// Laisse l'écran de chargement s'afficher avant de sculpter le monde
setTimeout(() => { try { lancer(); } catch (e) { erreur(e instanceof Error ? e.message : String(e)); } }, 60);
