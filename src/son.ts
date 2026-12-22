// Tous les sons sont fabriqués par le code : aucun fichier audio à charger.
import { SR, coupDeFeu, geste, pas as synthPas, os, brasier, CRIS, GESTES, type Onde, type Tir } from './synthese';

export class Son {
  private c?: AudioContext;
  private sortie!: GainNode;
  private echo!: ConvolverNode;
  private bruit!: AudioBuffer;
  private menace!: GainNode;
  private etouffe!: BiquadFilterNode; private maitre!: DynamicsCompressorNode; private general!: GainNode; private sature!: WaveShaperNode; private coups!: GainNode;
  /** Position de la source, dans le repère de la tête : droite, haut, arrière. */
  private rel: [number, number, number] | null = null; private att = 1; private sourd = 0;
  private lit = new Map<string, AudioBuffer[]>(); private dernier = new Map<string, number>(); private ambiance!: GainNode; private flamme?: { g: GainNode };
  private grattage = 0;
  volume = 0.7;

  demarrer() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch (e) { console.error('Son indisponible :', e); return; }
    const c = this.c, n = c.sampleRate;
    this.sortie = c.createGain(); this.etouffe = c.createBiquadFilter(); this.etouffe.type = 'lowpass'; this.etouffe.frequency.value = 20000; this.maitre = c.createDynamicsCompressor(); this.maitre.threshold.value = -9; this.maitre.ratio.value = 9; this.maitre.attack.value = 0.001; this.maitre.release.value = 0.16; this.general = c.createGain(); this.general.gain.value = this.volume;
    // limiteur : rien ne dépasse jamais 0,85, même quand tout hurle à la fois
    const lim = c.createWaveShaper(), cl = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cl[i] = Math.tanh(x * 1.6) * 0.92; } lim.curve = cl;
    this.sortie.connect(this.etouffe).connect(this.maitre).connect(lim).connect(this.general).connect(c.destination);
    this.sature = c.createWaveShaper(); const co = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5 - 1) * 5; co[i] = Math.tanh(x); } this.sature.curve = co; this.sature.connect(this.maitre);
    this.coups = c.createGain(); this.coups.gain.value = 1.25; this.coups.connect(this.maitre);
    this.bruit = c.createBuffer(1, n * 3, n);
    const b = this.bruit.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    // réverbération longue : l'espace est immense et vide
    const ri = c.createBuffer(2, n * 4, n);
    for (let k = 0; k < 2; k++) { const d = ri.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.echo = c.createConvolver(); this.echo.buffer = ri;
    const ge = c.createGain(); ge.gain.value = 0.5; this.echo.connect(ge).connect(this.sortie);
    this.ambiance = c.createGain(); this.ambiance.connect(this.sortie);
    // vent
    for (const [f, q, g, v] of [[260, 1.2, 0.1, 0.07], [620, 3, 0.03, 0.11]]) {
      const s = this.source(true), fi = c.createBiquadFilter(), ga = c.createGain(), l = c.createOscillator(), lg = c.createGain(), lf = c.createGain();
      fi.type = 'bandpass'; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = g;
      l.frequency.value = v; lg.gain.value = g * 0.6; lf.gain.value = f * 0.35; l.connect(lg).connect(ga.gain); l.connect(lf).connect(fi.frequency); l.start();
      s.connect(fi).connect(ga).connect(this.ambiance); s.start();
    }
    // bourdon grave, à peine audible, qui enfle avec le danger
    this.menace = c.createGain(); this.menace.gain.value = 0.02;
    const pb = c.createBiquadFilter(); pb.type = 'lowpass'; pb.frequency.value = 170;
    for (const f of [41.2, 41.7, 61.9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(pb); o.start(); }
    pb.connect(this.menace).connect(this.ambiance);
  }

  regler(v: number) { this.volume = v; if (this.c) this.general.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  /** Joue des sons depuis un point, au casque : droite, haut, arrière (mètres). `force` de 0 à 1. */
  depuis(rel: [number, number, number], force: number, f: () => void) { const [r, a] = [this.rel, this.att]; this.rel = rel; this.att = force; f(); this.rel = r; this.att = a; }
  /** Même endroit, mais plus tard. */
  private apres(ms: number, f: () => void) { const r = this.rel, a = this.att; setTimeout(() => { const [r0, a0] = [this.rel, this.att]; this.rel = r; this.att = a; f(); this.rel = r0; this.att = a0; }, ms); }
  /** Entrée où brancher un son : placé dans l'espace, et assourdi par la distance. */
  private entree(vers: AudioNode = this.sortie): AudioNode {
    if (!this.rel) return vers; const c = this.c!, p = c.createPanner(), l = c.createBiquadFilter(), n = Math.hypot(...this.rel) || 1; p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0;
    p.positionX.value = this.rel[0] / n; p.positionY.value = this.rel[1] / n; p.positionZ.value = this.rel[2] / n; l.type = 'lowpass'; l.frequency.value = 900 + 17000 * this.att ** 0.8; l.connect(p).connect(vers); return l;
  }

  private travaux: (() => void)[] = []; private commandes = new Set<string>(); private occupe = false;
  /** Un calcul à la fois, entre deux images. */
  private travailler() { if (this.occupe) return; this.occupe = true; const f = () => { this.travaux.shift()?.(); if (this.travaux.length) setTimeout(f, 40); else this.occupe = false; }; setTimeout(f, 40); }
  private fabriquer(cle: string, f: (g: number) => Onde) {
    let l = this.lit.get(cle); if (!l) this.lit.set(cle, l = []); const o = f(l.length * 97 + cle.length * 13 + 5), b = new AudioBuffer({ numberOfChannels: o.length, length: o[0].length, sampleRate: SR }); o.forEach((v, i) => b.copyToChannel(v as Float32Array<ArrayBuffer>, i)); l.push(b); return b;
  }
  /** Échantillons calculés une fois, puis réutilisés. */
  private tampon(cle: string, n: number, f: (g: number) => Onde) {
    const l = this.lit.get(cle) ?? []; if (!l.length) return this.fabriquer(cle, f);
    if (l.length < n && !this.commandes.has(cle)) { this.commandes.add(cle); this.travaux.push(() => { this.commandes.delete(cle); this.fabriquer(cle, f); }); this.travailler(); } // une variante de plus, mais plus tard
    let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.dernier.get(cle)) i = (i + 1) % l.length; this.dernier.set(cle, i); return l[i];
  }
  private jouer(b: AudioBuffer, gain: number, o: { vitesse?: number; echo?: number; vers?: AudioNode } = {}) {
    const c = this.c!, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = o.vitesse ?? 0.97 + Math.random() * 0.06; g.gain.value = gain * this.att; s.connect(g).connect(this.entree(o.vers)); if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; g.connect(e).connect(this.echo); } s.start(); return s;
  }
  private get pret() { return !!this.c && this.c.state === 'running'; }
  /** Prépare les sons dès le menu, par petits morceaux, pour ne jamais figer l'image en jeu. */
  preparer(arme: string, p: Tir) {
    const w = (cle: string, n: number, f: (g: number) => Onde) => { for (let i = 0; i < n; i++) this.travaux.push(() => this.fabriquer(cle, f)); };
    w('t:' + arme, 3, (g) => coupDeFeu(p, g)); w('pas', 7, (g) => synthPas(g, 0.7)); for (const k of Object.keys(CRIS)) w('v:' + k, k === 'archet' ? 1 : 2, CRIS[k]); for (const k of Object.keys(GESTES)) w('g:' + k, 2, (g) => geste(k, g)); w('os', 3, os); this.travailler();
  }
  /** Une voix des ombres. */
  cri_(nom: string, gain = 0.5, vitesse = 1, echo = 0.5) { if (this.pret) this.jouer(this.tampon('v:' + nom, 3, CRIS[nom]), gain, { vitesse: vitesse * (0.95 + Math.random() * 0.1), echo }); }
  geste(nom: string, gain = 0.6, vers?: AudioNode) { if (this.pret && GESTES[nom]) this.jouer(this.tampon('g:' + nom, 3, (g) => geste(nom, g)), gain, { vers }); }
  /** Le monde retient son souffle : l'ambiance s'éteint, puis revient. */
  silence(d: number) { if (!this.c) return; const g = this.ambiance.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.02, t, 0.5); g.setTargetAtTime(1, t + d, 1.6); }
  pause() { void this.c?.suspend(); }

  private source(boucle = false) { const s = this.c!.createBufferSource(); s.buffer = this.bruit; s.loop = boucle; s.loopEnd = 3; return s; }

  private souffle(f: number, q: number, gain: number, duree: number, type: BiquadFilterType = 'bandpass', echo = 0, vitesse = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, s = this.source(), fi = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    fi.type = type; fi.frequency.value = f; fi.Q.value = q; s.playbackRate.value = vitesse;
    g.gain.setValueAtTime(Math.max(0.0002, gain * this.att), t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(fi).connect(g).connect(this.entree());
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    s.start(t, Math.random() * 2, duree + 0.05);
  }

  pas(course: boolean, gain = 1) { if (this.pret) this.jouer(this.tampon('pas', 7, (g) => synthPas(g, 0.7)), (course ? 0.42 : 0.24) * gain, { vitesse: 0.9 + Math.random() * 0.2, echo: 0.08 }); }

  eau(course: boolean) { this.souffle(900 + Math.random() * 500, 0.9, course ? 0.3 : 0.17, 0.22, 'bandpass', 0.25, 0.8); this.souffle(2600, 0.8, 0.04, 0.3, 'highpass', 0.15); }

  /** Coup de feu : l'arme joue très près, l'oreille encaisse, la plaine répond. */
  tir(arme: string, p: Tir, force = 1) {
    if (!this.pret) return; const c = this.c!, t = c.currentTime;
    this.jouer(this.tampon('t:' + arme, 4, (g) => coupDeFeu(p, g)), 1.5 * force, { vers: this.coups, vitesse: 0.975 + Math.random() * 0.05 });
    // coup au sternum
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(p.f0 * 0.9, t); o.frequency.exponentialRampToValueAtTime(27, t + 0.2); g.gain.setValueAtTime(1.1 * p.basse * force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g).connect(this.coups); o.start(t); o.stop(t + 0.36);
    this.sourd = Math.min(1, this.sourd + 0.2 * force); const fr = this.etouffe.frequency; fr.cancelScheduledValues(t); fr.setValueAtTime(420, t); fr.exponentialRampToValueAtTime(20000, t + 0.5 + this.sourd * 1.2);
    if (this.sourd > 0.3) { const s2 = c.createOscillator(), g2 = c.createGain(); s2.frequency.value = 5350; g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.012 * this.sourd, t + 0.12); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1 + this.sourd * 1.6); s2.connect(g2).connect(this.maitre); s2.start(t); s2.stop(t + 2.8); }
  }
  prechauffer(arme: string, p: Tir) { if (this.lit.has('t:' + arme) || this.commandes.has('p' + arme)) return; this.commandes.add('p' + arme); for (let i = 0; i < 3; i++) this.travaux.unshift(() => this.fabriquer('t:' + arme, (g) => coupDeFeu(p, g))); this.travailler(); }
  /** L'enrayage passe par-dessus la surdité : on doit le reconnaître les yeux fermés. */
  mecanique(n: string) { this.geste(n, n === 'enraye' ? 0.85 : 0.62, n === 'enraye' ? this.maitre : undefined); }
  douille(f: number, etui = false) { if (this.pret) this.jouer(this.tampon(etui ? 'g:etui' : 'g:douille', 3, (g) => geste(etui ? 'etui' : 'douille', g)), 0.3 * f, { vitesse: 0.88 + Math.random() * 0.25, echo: 0.25 }); }
  /** Lance-flammes : intensité 0 à 1. */
  feu(k: number) {
    if (!this.pret) return; const c = this.c!; if (!this.flamme) { if (k <= 0) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.tampon('brasier', 1, brasier); s.loop = true; g.gain.value = 0; s.connect(g).connect(this.maitre); s.start(); this.flamme = { g }; }
    this.flamme.g.gain.setTargetAtTime(k * 0.95, c.currentTime, k > 0 ? 0.05 : 0.18);
  }
  fend() { this.geste('fend', 0.8); } heurte() { this.geste('choc', 1.3, this.maitre); }

  /** Respiration du personnage : longue et basse au calme, courte et rauque dans la peur. */
  respirer(inspire: boolean, s: number) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime, d = 1.7 - s * 1.15, src = this.source(true), g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((0.018 + s * 0.13) * (inspire ? 0.75 : 1), t + d * (inspire ? 0.55 : 0.18)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const [f, q, a] of inspire ? [[1250, 2.2, 1], [2700, 3, 0.45]] : [[620, 1.7, 1], [1500, 2.6, 0.4]]) {
      const fi = c.createBiquadFilter(), ga = c.createGain(); fi.type = 'bandpass'; fi.Q.value = q; ga.gain.value = a; fi.frequency.setValueAtTime(f, t); fi.frequency.linearRampToValueAtTime(f * (inspire ? 1.35 : 0.72), t + d); src.connect(fi).connect(ga).connect(g);
    }
    if (s > 0.45 && !inspire) { // un filet de voix tremble dans l'expiration
      const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), og = c.createGain(), fi = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(172, t); o.frequency.linearRampToValueAtTime(138, t + d); v.frequency.value = 11; vg.gain.value = 9; v.connect(vg).connect(o.frequency); og.gain.value = 0.07 * (s - 0.4); fi.type = 'bandpass'; fi.frequency.value = 760; fi.Q.value = 2; o.connect(fi).connect(og).connect(g); for (const x of [o, v]) { x.start(t); x.stop(t + d); }
    }
    g.connect(this.sortie); src.start(t, Math.random() * 2); src.stop(t + d + 0.05);
  }
  private grave(f0: number, f1: number, gain: number, d: number, echo = 0, retard = 0) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime + retard, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.sortie);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); } o.start(t); o.stop(t + d + 0.05);
  }
  coeur(s: number) { this.grave(72, 42, 0.5 * s, 0.13); this.grave(62, 38, 0.36 * s, 0.13, 0, 0.17 - s * 0.05); }
  /** Un pas de colosse : `proche` de 0 à 1. */
  seisme(proche: number) { this.grave(58, 24, 0.2 + proche, 1.3, 0.8); this.souffle(130, 0.6, 0.25 + proche * 0.8, 1.1, 'lowpass', 0.7); }
  /** Trompe de l'Apocalypse, très loin. */
  trompe(force = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime, d = 6.5, fi = c.createBiquadFilter(), g = c.createGain(); fi.type = 'lowpass'; fi.Q.value = 1.5; fi.frequency.setValueAtTime(90, t); fi.frequency.linearRampToValueAtTime(620, t + 1.6); fi.frequency.linearRampToValueAtTime(120, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * force, t + 1.1); g.gain.setValueAtTime(0.13 * force, t + 3.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const f of [55, 55.5, 82.6, 110.4, 58.3]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.9); o.frequency.linearRampToValueAtTime(f * 0.9, t + d); o.connect(fi); o.start(t); o.stop(t + d); }
    fi.connect(g); g.connect(this.sortie); g.connect(this.echo);
  }
  /** Erreur numérique : quelques échantillons coincés. */
  bug(force = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, n = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) { const t = c.currentTime + i * 0.045, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = [47, 94, 1310, 2200, 330][Math.floor(Math.random() * 5)]; g.gain.setValueAtTime(0.045 * force, t); g.gain.setValueAtTime(0, t + 0.03); o.connect(g).connect(this.sortie); o.start(t); o.stop(t + 0.035); }
  }
  /** Hurlement : une aspiration à l'envers, un trou, puis le cri. */
  cri(aspire = true) { if (!this.pret) return; if (aspire) this.cri_('aspire', 0.5, 1.5, 0.2); this.apres(aspire ? 620 : 0, () => { this.cri_('cri', 0.95, 0.9 + Math.random() * 0.3, 0.9); this.grave(120, 26, 0.8, 0.9, 0.6); }); }
  /** Bruits d'une ombre proche : jamais deux fois la même chose. */
  rale(f: number) { const h = Math.random(); if (h < 0.4) this.cri_('gorge', 0.75 * f, 0.9 + Math.random() * 0.5); else if (h < 0.62) this.cri_('dents', 0.6 * f); else if (h < 0.82) this.cri_('rire', 0.4 * f, 0.55 + Math.random() * 0.2); else this.cri_('pleurs', 0.4 * f, 1.35); }
  chuchoter(f = 1) { this.cri_('souffleOuEsTu', 0.6 * f, 0.85 + Math.random() * 0.4, 0.3); }
  /** Quelqu'un est juste derrière l'oreille. */
  nuque() { const s = Math.random() < 0.5 ? -1 : 1; this.depuis([s, 0, 0.35], 1, () => { this.cri_('gorge', 0.55, 1.1, 0); this.apres(1300, () => this.cri_('souffleOuEsTu', 0.9, 0.95, 0)); }); }
  craque() { if (this.pret) this.jouer(this.tampon('os', 5, os), 0.95, { vitesse: 0.85 + Math.random() * 0.3, echo: 0.3 }); }
  /** Bloc de pierre qui pivote. */
  pierre(f: number) { this.souffle(190, 1.2, 0.5 * f, 0.7, 'lowpass', 0.5, 0.35); this.souffle(620, 2.5, 0.16 * f, 0.5, 'bandpass', 0.4, 0.3); }
  rire(f: number) { this.cri_('rire', 0.55 * f, 1, 0.7); }
  enfant(nom: 'rire' | 'pleurs' | 'ouEsTu' | 'chant', f = 1, vitesse = 1) { this.cri_(nom, 0.5 * f, vitesse, 0.8); }
  archet(f = 1) { this.cri_('archet', 0.3 * f, 0.8 + Math.random() * 0.5, 0.8); }
  parasite(d = 0.4) { this.souffle(4200, 0.4, 0.3, d, 'highpass'); this.souffle(1200, 0.5, 0.2, d); this.bug(1.5); }
  berceuse() { this.cri_('chant', 0.42, 1, 0.8); }
  clic() { this.geste('sec', 0.6); }
  impact() { this.souffle(900, 1, 0.12, 0.14, 'bandpass', 0.25); }

  /** Crayon qu'on frotte : la voix des ombres. */
  crayon(force: number) { this.souffle(1900 + Math.random() * 2300, 2.6, 0.11 * force, 0.05 + Math.random() * 0.09, 'bandpass', 0.12, 0.7 + Math.random() * 0.8); }
  dechirure() { for (let i = 0; i < 5; i++) this.apres(i * 38, () => this.crayon(1.6)); this.souffle(520, 1, 0.3, 0.5, 'bandpass', 0.6); }
  coup() { this.geste('choc', 0.9); this.souffle(120, 0.7, 0.9, 0.35, 'lowpass', 0.3); }

  /** Quelques notes lentes et lointaines, réservées aux moments forts. */
  notes(suite: number[], ecart = 1.5) {
    if (!this.c) return;
    const c = this.c;
    suite.forEach((m, i) => {
      const t = c.currentTime + 0.1 + i * ecart, f = 440 * 2 ** ((m - 69) / 12);
      for (const [k, a] of [[1, 0.1], [2, 0.03], [3.01, 0.012]]) {
        const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
        o.connect(g); g.connect(this.sortie); g.connect(this.echo); o.start(t); o.stop(t + 3.8);
      }
    });
  }

  /** Appelé à chaque image avec la distance de l'ombre la plus proche. */
  avancer(dt: number, proche: number, nombre: number) {
    if (!this.c || this.c.state !== 'running') return;
    const f = nombre ? Math.max(0, 1 - proche / 45) : 0;
    this.menace.gain.setTargetAtTime(0.018 + f * 0.1, this.c.currentTime, 0.6);
    this.grattage -= dt; this.sourd = Math.max(0, this.sourd - dt * 0.12);
    if (f > 0.3 && this.grattage < 0) { this.crayon(f * f * 0.9); this.grattage = 0.05 + Math.random() * 0.4; } // par à-coups, avec des trous
  }
}
