// Le style : rendu basse définition, lumière en paliers, trait d'encre, trame…
// et tout ce qui peut mal tourner dans une image.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

import { RenduActe } from './acte/rendu';

type Nuanceur = { vertexShader: string; fragmentShader: string };

/** Lumière en trois tons, comme un dessin animé peint à la main. */
export function paliers(s: Nuanceur) {
  s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float df=max(dot(diffuseColor.rgb,vec3(.3333)),.01), li=dot(reflectedLight.directDiffuse,vec3(.3333))/(df*1.12);
      float to=.30*smoothstep(.05,.09,li)+.70*smoothstep(.42,.48,li);
      reflectedLight.directDiffuse*=mix(1.,to/max(li,.02),.75*step(li,1.3))*min(1.,1./max(li,.01)); }`);
}

/** Matière unie à facettes. */
export function matiere(couleur: string, o: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial({ color: couleur, flatShading: true, ...o });
  m.onBeforeCompile = paliers; m.customProgramCacheKey = () => 'paliers';
  return m;
}

/** À placer en fin de nuanceur maison, quand la couleur est pensée telle qu'à l'écran. */
export const SORTIE = 'gl_FragColor=sRGBTransferEOTF(gl_FragColor);\n#include <colorspace_fragment>';

const BRUIT = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }';
const PLEIN = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Retro {
  hauteur = 480;
  /** Atténue flashs et dérèglements pour les joueurs sensibles. */
  doux = false;
  /** Dérèglement général, 0 à 1. */
  bug = 0;
  /** Peur, 0 à 1 : les bords se referment. */
  peur = 0;
  /** La pierre gagne les bords du regard, 0 à 1. */
  pierre = 0;
  /** Battement du cœur, 0 à 1. */
  coeur = 0;
  /** Éclair du coup de feu, 0 à 1. */
  eclair = 0;
  /** Couleur vers laquelle tout verse, et à quel point. */
  teinte = new THREE.Vector3(0.6, 1.05, 1); verse = 0.46;
  /** Monde ralenti et net du sang-froid, 0 à 1. */
  calme = 0;
  /** L'arc I a sa propre image. */ neuf = false; readonly acte: RenduActe;
  // accidents brefs, en secondes restantes
  gel = 0; negatif = 0; parasites = 0; roulis = 0; restes = 0;
  private cible: THREE.WebGLRenderTarget;
  private suite: THREE.WebGLRenderTarget[];
  private quad: FullScreenQuad; private melange: FullScreenQuad;
  private um = { tI: { value: null as THREE.Texture | null }, tC: { value: null as THREE.Texture | null }, uK: { value: 0 }, uT: { value: 0 } };
  private u = {
    tI: { value: null as THREE.Texture | null }, tP: { value: null as THREE.Texture | null }, uTaille: { value: new THREE.Vector2() }, uPN: { value: new THREE.Vector2() },
    uBug: { value: 0 }, uPeur: { value: 0 }, uCoeur: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 }, uCalme: { value: 0 }, uNeg: { value: 0 }, uPara: { value: 0 }, uRoule: { value: 0 }, uTe: { value: this.teinte }, uVe: { value: 0.46 }, uPi: { value: 0 },
  };

  constructor(private rendu: THREE.WebGLRenderer) { this.acte = new RenduActe(rendu, this.u);
    const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    this.cible = new THREE.WebGLRenderTarget(4, 4, { ...o, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.suite = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    this.um.tI.value = this.cible.texture; this.u.tP.value = this.cible.depthTexture;
    this.melange = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.um, depthTest: false, depthWrite: false, vertexShader: PLEIN,
      // des blocs de l'image précédente refusent de s'effacer
      fragmentShader: `varying vec2 vUv; uniform sampler2D tI,tC; uniform float uK,uT; ${BRUIT}
        void main(){ vec4 c=texture2D(tI,vUv); if(uK>.01){ vec2 b=floor(vUv*vec2(26.,15.)); float i=floor(uT*7.);
          float k=h(b+i*1.7)*.6+h(floor(b/4.)+i)*.6; if(k<uK*.95){ vec2 d=(vec2(h(b+3.1),h(b+9.4))-.5)*vec2(.05,.035); c=texture2D(tC,vUv+d); } } gl_FragColor=c; }`,
    }));
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: PLEIN,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tI,tP; uniform vec2 uTaille,uPN; uniform float uBug,uPeur,uCoeur,uT,uFlash,uCalme,uNeg,uPara,uRoule,uVe,uPi; uniform vec3 uTe;
        ${BRUIT}
        float prof(vec2 u){ float d=texture2D(tP,u).x; return uPN.x*uPN.y/(uPN.y-d*(uPN.y-uPN.x)); }
        float trame(vec2 p){ vec2 a=mod(p,2.),b=mod(floor(p*.5),2.); return (4.*mod(a.x*2.+a.y*3.,4.)+mod(b.x*2.+b.y*3.,4.)+.5)/16.; }
        vec3 clair(vec2 u){ return max(texture2D(tI,u).rgb-.46,0.); }
        // la pierre : des plaques, et les fissures entre elles
        vec3 plaques(vec2 p){ vec2 n=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)),c=n+g; vec2 o=vec2(h(c+1.7),h(c+8.3)); float d=length(g+o-f); if(d<a){ b=a; a=d; id=h(c+4.4); } else if(d<b) b=d; } return vec3(a,b-a,id); }
        void main(){
          vec2 px=1./uTaille, u=vUv; float img=floor(uT*14.);
          // la peur tord l'image comme une ivresse
          u+=vec2(sin(vUv.y*7.+uT*1.7),cos(vUv.x*6.+uT*1.3))*.0035*uPeur*uPeur;
          u.y=fract(u.y+uRoule);
          if(uBug>.01){ float b=floor(u.y*(9.+22.*h(vec2(img,3.)))); float k=h(vec2(b,img)); if(k<uBug*.5) u.x+=(h(vec2(b,img+7.))-.5)*.2*uBug;
            float gr=h(vec2(img,11.)); if(gr<uBug*.35){ vec2 g=vec2(24.,14.); if(h(floor(u*g*.25)+img)<.3) u=(floor(u*g)+.5)/g; } }
          vec2 q=(floor(u*uTaille)+.5)*px;
          float ec=px.x*(uBug*6.+uPeur*1.6*smoothstep(.2,.7,length(vUv-.5)));
          vec3 c=vec3(texture2D(tI,q+vec2(ec,0.)).r,texture2D(tI,q).g,texture2D(tI,q-vec2(ec,0.)).b);
          // halo des lumières vives, dans l'air humide
          vec3 ha=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785+.3; vec2 d=vec2(cos(a),sin(a))*px; ha+=clair(q+d*2.5)+clair(q+d*6.)*.7; } 
          // trait d'encre là où la profondeur casse
          float d=prof(q), l=prof(q-vec2(px.x,0.)),r=prof(q+vec2(px.x,0.)),b=prof(q-vec2(0.,px.y)),t=prof(q+vec2(0.,px.y));
          float s=max(max(l+r-2.*d,b+t-2.*d),0.)/d;
          c=mix(c,vec3(.003,.007,.009),smoothstep(.06,.12,s)*smoothstep(75.,18.,d)*step(.16,d)*.8);
          c+=ha*.06;
          c=sRGBTransferOETF(vec4(max(c,0.),1.)).rgb;
          // étalonnage : tout verse dans le cyan malade, sauf le rouge
          float g=dot(c,vec3(.3,.59,.11)), ro=clamp((c.r-max(c.g,c.b))*4.5,0.,1.);
          c=mix(c,g*uTe,(uVe+.2*uPeur)*(1.-ro)*(1.-.5*uCalme));
          c+=vec3(-.004,.010,.012)*smoothstep(.4,0.,g);
          c=(c-.5)*(1.10+.06*uPeur)+.485;
          c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.05,1.,.93),.75*uCalme*(1.-ro));
          // les bords se referment, au rythme du cœur
          vec2 v=(vUv-.5)*vec2(1.12,1.); float di=length(v)+(h(floor(vUv*uTaille/3.)+img)-.5)*.035*uPeur;
          float R=mix(1.02,.60,uPeur)-uCoeur*uPeur*.075; c*=mix(1.,smoothstep(R,R-.44,di),.55+.45*uPeur); c*=1.+.35*uPeur*smoothstep(.3,.0,di);
          if(uPi>.02){ vec2 w=floor(vUv*uTaille)/uTaille.y; vec3 k=plaques(w*7.),k2=plaques(w*19.+3.); float bo=length((vUv-.5)*vec2(1.05,1.15)); float m=smoothstep(.0,.05,bo+(k.z-.5)*.22-(.80-.36*uPi)); vec3 st=vec3(.50,.49,.45)*(.62+.45*k.z+.18*k2.z)*(.55+.6*vUv.y); st=mix(st*.28,st,smoothstep(.02,.07,k.y)); st*=.8+.2*smoothstep(.0,.05,k2.y); c=mix(c,st,m*.96); float av=smoothstep(.0,.16,bo+(k.z-.5)*.22-(.66-.38*uPi))*(1.-m); c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),av*.8); c*=1.-.75*av*smoothstep(.05,.015,k.y); }
          c+=vec3(1.,.78,.48)*uFlash*(.16+.5*smoothstep(.75,.1,length(vUv-vec2(.56,.4))));
          if(uPara>.01){ float n=h(floor(vUv*uTaille*vec2(.5,1.))+fract(uT*7.)*91.); float ba=smoothstep(.06,0.,abs(fract(vUv.y-uT*.9)-.5)); c=mix(c,vec3(n*.7)*vec3(.7,1.,.98),uPara*(.55+.45*ba)); }
          if(uNeg>.5) c=vec3(.93,1.,.98)-c*1.1;
          c*=.965+.035*sin(vUv.y*uTaille.y*3.14159);
          float N=34.; c=floor(c*N+trame(floor(vUv*uTaille)))/N;
          gl_FragColor=vec4(c,1.);
        }`,
    }));
  }

  redimensionner(l: number, h: number) { this.acte.redimensionner(l, h);
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, 1.5)); this.rendu.setSize(l, h);
    const y = Math.round(Math.min(this.hauteur, h * devicePixelRatio)), x = Math.round((y * l) / h);
    this.cible.setSize(x, y); for (const s of this.suite) s.setSize(x, y); this.u.uTaille.value.set(x, y);
  }

  avancer(dt: number) {
    for (const k of ['gel', 'negatif', 'parasites', 'roulis', 'restes'] as const) this[k] = Math.max(0, this[k] - dt);
    this.eclair *= Math.exp(-dt * 26);
  }

  dessiner(scene: THREE.Scene, cam: THREE.PerspectiveCamera, t: number) {
    const k = this.doux ? 0.25 : 1, u = this.u;
    u.uBug.value = this.bug * k; u.uVe.value = this.verse; u.uPeur.value = this.peur; u.uPi.value = this.pierre; u.uCoeur.value = this.coeur; u.uT.value = t; u.uPN.value.set(cam.near, cam.far);
    u.uFlash.value = this.eclair * k; u.uCalme.value = this.calme; u.uNeg.value = this.negatif > 0 && !this.doux ? 1 : 0; u.uPara.value = Math.min(1, this.parasites * 5) * (this.doux ? 0.35 : 0.9); u.uRoule.value = this.roulis > 0 && !this.doux ? this.roulis * 2.3 : 0;
    if (this.neuf) { this.acte.dessiner(scene, cam, this.gel > 0); return; }
    // image gelée : on garde la dernière, le monde continue sans toi
    if (this.gel <= 0) {
      this.rendu.setRenderTarget(this.cible); this.rendu.render(scene, cam);
      const [a, b] = this.suite; this.um.tC.value = a.texture; this.um.uK.value = Math.min(1, this.restes * 1.6) * k; this.um.uT.value = t;
      this.rendu.setRenderTarget(b); this.melange.render(this.rendu); this.suite = [b, a]; u.tI.value = b.texture;
    }
    this.rendu.setRenderTarget(null); this.quad.render(this.rendu);
  }
}
