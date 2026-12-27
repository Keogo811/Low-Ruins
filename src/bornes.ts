// Où l'on a le droit d'être, selon l'arc. L'arc I n'en a pas besoin : ses murs sont de vrais murs.
import { contenirCieux, enCieux } from './iles';
import { contenirMine, enMine } from './galeries';
import { contenirMer, enMer } from './large';
import { contenirRuines, enRuines } from './ruines';
/** Ramène un point dans le passage. Renvoie l'écart corrigé. */
export function contenir(p: { x: number; z: number }) { return enMine(p.z) ? contenirMine(p) : enMer(p.z) ? contenirMer(p) : enRuines(p.z) ? contenirRuines(p) : enCieux(p.z) ? contenirCieux(p) : 0; }
