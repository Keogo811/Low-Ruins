// Les matières de l'arc I : une image de ton et de relief par matière, projetée sur trois axes. Pas de couture, pas de dépliage.
import * as THREE from 'three';
import BOIS from '../../textures/bois.webp'; import DALLE from '../../textures/dalle.webp'; import METAL from '../../textures/metal.webp'; import PIERRE from '../../textures/pierre.webp';
import PAPIER from '../../textures/papier.webp'; import PLATRE from '../../textures/platre.webp'; import SABLE from '../../textures/sable.webp'; import TERRE from '../../textures/terre.webp'; import TOILE from '../../textures/toile.webp';

const IMAGES = { bois: BOIS, dalle: DALLE, metal: METAL, papier: PAPIER, pierre: PIERRE, platre: PLATRE, sable: SABLE, terre: TERRE, toile: TOILE };
export type Matiere = keyof typeof IMAGES;
const lues = new Map<Matiere, THREE.Texture>();
/** À appeler une fois, avant de bâtir. */
export async function lireMatieres() {
  await Promise.all((Object.keys(IMAGES) as Matiere[]).map(async (k) => { const im = await createImageBitmap(new Blob([IMAGES[k] as BlobPart], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }), t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; lues.set(k, t); }));
}
export interface Fini { /** Répétitions par mètre. */ e?: number; rugueux?: number; metal?: number; /** Force du relief. */ f?: number; /** Suit le corps au lieu du monde. */ corps?: boolean; /** Couleurs portées par les points. */ points?: boolean; lueur?: string; deux?: boolean; plat?: boolean; /** Salissure en bas des murs, à cette hauteur. */ crasse?: number; /** Contraste du ton. */ c?: number; /** Les veines courent à plat sur les murs. */ couche?: boolean; /** Des plaques d'eau, 0 à 1. */ mouille?: number }
/** Une surface qui a du grain. */
export function surface(m: Matiere, couleur = '#ffffff', o: Fini = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: couleur, roughness: o.rugueux ?? 0.92, metalness: o.metal ?? 0, vertexColors: !!o.points, side: o.deux ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.plat, emissive: o.lueur ?? '#000000' });
  const e = (o.e ?? 0.5).toFixed(3), f = (o.f ?? 1).toFixed(2), c = (o.c ?? 1).toFixed(2), A = o.couche ? 'yz' : 'zy', B = o.couche ? 'yx' : 'xy';
  mat.onBeforeCompile = (s) => {
    s.uniforms.tGrain = { value: lues.get(m) };
    s.vertexShader = `varying vec3 vP3; ${o.corps ? 'varying vec3 vN3;' : ''}\n` + s.vertexShader.replace('#include <project_vertex>', o.corps ? '#include <project_vertex>\nvP3=position; vN3=normal;' : '#include <project_vertex>\n{ vec4 w3=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw3=instanceMatrix*w3;\n#endif\nvP3=(modelMatrix*w3).xyz; }');
    s.fragmentShader = `varying vec3 vP3; ${o.corps ? 'varying vec3 vN3;' : ''} uniform sampler2D tGrain;\nvec3 grain_;\n` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `{ vec3 p3=vP3*${e}, n3=${o.corps ? 'normalize(vN3)' : 'normalize(inverseTransformDirection(normal,viewMatrix))'}, w3=pow(abs(n3),vec3(7.)); w3/=w3.x+w3.y+w3.z; vec3 dx=dFdx(p3),dy=dFdy(p3),g=vec3(0.),d=vec3(0.);
        if(w3.x>.03){ vec3 q=textureGrad(tGrain,p3.${A},dx.${A},dy.${A}).rgb; g+=q*w3.x; d+=${o.couche ? 'vec3(0.,q.g-.5,q.b-.5)' : 'vec3(0.,q.b-.5,q.g-.5)'}*w3.x; } if(w3.y>.03){ vec3 q=textureGrad(tGrain,p3.xz,dx.xz,dy.xz).rgb; g+=q*w3.y; d+=vec3(q.g-.5,0.,q.b-.5)*w3.y; } if(w3.z>.03){ vec3 q=textureGrad(tGrain,p3.${B},dx.${B},dy.${B}).rgb; g+=q*w3.z; d+=${o.couche ? 'vec3(q.b-.5,q.g-.5,0.)' : 'vec3(q.g-.5,q.b-.5,0.)'}*w3.z; }
        float large=texture2D(tGrain,(p3.xz+p3.y*vec2(.71,.37))*.137).r; g.r=.55+(g.r-.55)*${c}; grain_=vec3(g.r,large,0.); diffuseColor.rgb*=g.r*1.75*(.62+.72*large);
        ${o.crasse !== undefined ? `diffuseColor.rgb*=1.-.6*smoothstep(${(o.crasse + 1.1).toFixed(2)},${o.crasse.toFixed(2)},vP3.y+large*.7-.35);` : ''}
        float loin=smoothstep(34.,6.,length(vViewPosition)); normal=normalize(normal+${o.corps ? 'normalMatrix_' : '(viewMatrix*vec4'}(d*${f}*2.*loin${o.corps ? '' : ',0.)).xyz'}${o.corps ? ')' : ''}); }`.replace('normalMatrix_', 'mat3(viewMatrix)*'))
      .replace('#include <lights_physical_fragment>', `roughnessFactor=clamp(roughnessFactor*(1.28-.5*grain_.r),.06,1.);${o.mouille ? ` { float m=smoothstep(${(0.62 - 0.3 * o.mouille).toFixed(2)},${(0.74 - 0.3 * o.mouille).toFixed(2)},grain_.g+(.5-grain_.r)*.35)*step(.7,inverseTransformDirection(normal,viewMatrix).y); roughnessFactor=mix(roughnessFactor,.09,m); diffuseColor.rgb*=1.-.55*m; }` : ''}\n#include <lights_physical_fragment>`);
  };
  mat.customProgramCacheKey = () => `acte|${m}|${e}|${f}|${c}|${o.corps ? 1 : 0}|${o.crasse ?? ''}|${o.couche ? 1 : 0}|${o.mouille ?? 0}`; return mat;
}
const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Les matières du décor : la couleur est dans les points, un seul nuanceur par matière. */
export const REGLAGES: Record<Matiere, Fini> = { bois: { e: 0.62, f: 0.7 }, dalle: { e: 0.42, f: 1, rugueux: 0.72, mouille: 0.4 }, metal: { e: 0.9, f: 0.7, rugueux: 0.55, metal: 0.55 }, papier: { e: 0.62, f: 0.55 }, pierre: { e: 0.55, f: 0.95 }, platre: { e: 0.34, f: 0.5 }, sable: { e: 0.4, f: 0.75, c: 0.8 }, terre: { e: 0.5, f: 1 }, toile: { e: 0.9, f: 0.7, deux: true } };
/** `debout` : du bois dont les veines montent, comme une porte ou un poteau. */
export function decor(m: Matiere, debout = false) { const c = m + (debout ? '|' : ''); let k = cache.get(c); if (!k) cache.set(c, k = surface(m, '#ffffff', { ...REGLAGES[m], points: true, couche: m === 'bois' && !debout })); return k; }
