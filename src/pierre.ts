// La pierre gagne ceux qui ont peur. Chez toi, cela commence par les mains.
/** Les trois seuils : les doigts, la jambe, tout le reste. */
export const SEUILS = [0.33, 0.66, 1] as const;
export class Pierre {
  /** 0 : de la chair. 1 : une statue. */ k = 0;
  /** Appelé quand un seuil est franchi. */ surSeuil: (n: number) => void = () => {};
  private palier() { return this.k >= SEUILS[1] ? 2 : this.k >= SEUILS[0] ? 1 : 0; }
  vider(k = 0) { this.k = k; }
  ajouter(f: number) { const a = this.palier(), plein = this.k >= 1; this.k = Math.min(1, this.k + f); if (this.k >= 1 && !plein) this.surSeuil(3); else if (this.palier() > a) this.surSeuil(this.palier()); }
  /** Le feu la fait reculer, jusqu'au bout. */
  fondre(dt: number) { this.k = Math.max(0, this.k - dt * 0.075); }
  /** `peur` de 0 à 1 ; `fige` : il fait la statue, et la pierre aime ça. */
  avancer(dt: number, peur: number, fige: boolean) {
    if (fige) this.ajouter(dt * 0.011); else if (peur > 0.55) this.ajouter((peur - 0.5) * 0.034 * dt);
    else if (peur < 0.3) this.k = Math.max(this.palier() ? SEUILS[this.palier() - 1] : 0, this.k - dt * 0.005); // au calme elle recule, mais jamais d'un seuil
  }
  /** Les doigts : recharger prend plus de temps. */ get doigts() { return this.k > SEUILS[0] ? 1 + 0.5 * Math.min(1, (this.k - SEUILS[0]) / 0.5) : 1; }
  /** La jambe : il traîne. */ get jambe() { return this.k > SEUILS[1] ? 1 - 0.24 * Math.min(1, (this.k - SEUILS[1]) / 0.3) : 1; }
}
