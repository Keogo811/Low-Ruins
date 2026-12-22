// La peur est une ressource : elle monte, trahit le joueur, ou se laisse dompter.
//  - regarder une menace en face, arme levée, forge le courage ; plein, il devient sang-froid (le temps ralentit)
//  - courir en tournant le dos nourrit la peur ; à son comble, c'est la panique
//  - retenir son souffle, immobile, rend invisible tant qu'il reste de l'air
export class Peur {
  niveau = 0; courage = 0; air = 1; sangFroid = 0; panique = 0;
  silence = false;
  surSangFroid: () => void = () => {}; surPanique: () => void = () => {}; surHoquet: () => void = () => {};
  private comble = 0; private bloque = 0;

  vider() { this.niveau = this.courage = this.sangFroid = this.panique = this.comble = 0; this.air = 1; this.silence = false; }
  choc(f: number) { if (this.sangFroid <= 0) this.niveau = Math.min(1, this.niveau + f); }

  avancer(dt: number, e: { menace: number; retient: boolean; vitesse: number; brave: boolean; fuit: boolean }) {
    this.bloque -= dt; const tient = e.retient && this.air > 0 && this.bloque <= 0;
    this.silence = tient && e.vitesse < 1.1;
    if (tient) { this.air -= dt / 6.5; if (this.air <= 0) { this.air = 0; this.bloque = 2.2; this.choc(0.3); this.surHoquet(); } } else this.air = Math.min(1, this.air + dt / 5);
    if (this.sangFroid > 0) { this.sangFroid -= dt; this.niveau += (0.12 - this.niveau) * Math.min(1, dt * 1.4); this.courage = Math.max(0, this.sangFroid / 6); return; }
    const but = Math.min(1, e.menace + (e.fuit ? 0.25 : 0)), k = but > this.niveau ? 0.95 : this.panique > 0 ? 0.05 : 0.15; this.niveau += (but - this.niveau) * (1 - Math.exp(-dt * k));
    if (e.brave) this.courage += dt * (0.13 + this.niveau * 0.2); else this.courage -= dt * (e.fuit ? 0.25 : 0.025);
    this.courage = Math.max(0, this.courage);
    if (this.courage >= 1) { this.sangFroid = 6; this.panique = 0; this.comble = 0; this.surSangFroid(); return; }
    this.panique = Math.max(0, this.panique - dt); this.comble = this.niveau > 0.9 && !this.panique ? this.comble + dt : 0;
    if (this.comble > 3.5) { this.comble = 0; this.panique = 6; this.surPanique(); }
  }
}
