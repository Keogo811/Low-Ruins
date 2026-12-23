// La peur monte, trahit le joueur, ou se laisse dompter.
//  - regarder une menace en face, arme levée, forge le courage ; plein, il devient sang-froid (le temps ralentit)
//  - courir en tournant le dos nourrit la peur ; à son comble, c'est la panique
// Règle d'or : elle trouble l'image AVANT le combat. Pendant, le joueur doit voir et pouvoir agir.
/** Secondes de sang-froid : le monde ralentit et rien ne peut te blesser. */
export const SANG_FROID = 14;
export class Peur {
  niveau = 0; courage = 0; sangFroid = 0; panique = 0;
  surSangFroid: () => void = () => {}; surPanique: () => void = () => {};
  /** Ce que les souvenirs des autres donnent de courage, 0 à 0,4. */ cran = 0;
  private comble = 0;
  vider() { this.niveau = this.courage = this.sangFroid = this.panique = this.comble = 0; }
  /** Frapper à mains nues rend du cran : la peur tombe d'un coup. */
  defouler(f = 1) { this.niveau = Math.max(0, this.niveau * (1 - 0.65 * f) - 0.08 * f); this.panique = this.comble = 0; this.courage += 0.25 * f; }
  choc(f: number) { if (this.sangFroid <= 0) this.niveau = Math.min(1, this.niveau + f); }

  avancer(dt: number, e: { menace: number; brave: boolean; fuit: boolean; combat: number }) {
    if (this.sangFroid > 0) { this.sangFroid -= dt; this.niveau += (0.12 - this.niveau) * Math.min(1, dt * 1.4); this.courage = Math.max(0, this.sangFroid / SANG_FROID); return; }
    const but = Math.min(1, (e.menace + (e.fuit ? 0.2 : 0)) * (1 - this.cran)), k = but > this.niveau ? 0.6 : 0.13; this.niveau += (but - this.niveau) * (1 - Math.exp(-dt * k));
    if (e.brave) this.courage += dt * (0.13 + this.niveau * 0.2); else this.courage -= dt * (e.fuit ? 0.25 : 0.025); this.courage = Math.max(0, this.courage);
    if (this.courage >= 1) { this.sangFroid = SANG_FROID; this.panique = this.comble = 0; this.surSangFroid(); return; }
    this.panique = Math.max(0, this.panique - dt); this.comble = this.niveau > 0.9 && !this.panique && e.combat < 0.3 ? this.comble + dt : 0; if (this.comble > 4) { this.comble = 0; this.panique = 4; this.surPanique(); }
  }
}

/**
 * Le rythme : calme, montée, pic, relâche. Rien ne se déclenche tant que le joueur n'a pas eu le temps de se croire seul.
 */
export class Rythme {
  /** Tension récente, 0 à 1. */ tension = 0;
  /** Secondes de calme écoulées. */ calme = 0;
  private attente = 20; private derniers: string[] = [];
  vider() { this.tension = 0; this.calme = 0; this.attente = 20; this.derniers = []; }
  /** Vrai s'il est temps de faire peur. */
  avancer(dt: number, danger: number) { this.tension = Math.max(danger, this.tension - dt / 14); this.calme = this.tension < 0.2 ? this.calme + dt : 0; return this.calme > this.attente; }
  /** Tire un effet parmi ceux permis, jamais un des trois derniers. */
  choisir(l: string[], pause: [number, number]) { const c = l.filter((x) => !this.derniers.includes(x)), n = (c.length ? c : l)[Math.floor(Math.random() * (c.length || l.length))]; this.derniers = [n, ...this.derniers].slice(0, 3); this.calme = 0; this.attente = pause[0] + Math.random() * (pause[1] - pause[0]); return n; }
}
