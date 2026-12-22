// Le style : rendu basse définition, lumière en paliers, trait d'encre et trame.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

type Nuanceur = { vertexShader: string; fragmentShader: string };

/** Lumière en trois tons, comme un dessin animé peint à la main. */
export function paliers(s: Nuanceur) {
  s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float df=max(dot(diffuseColor.rgb,vec3(.3333)),.01), li=dot(reflectedLight.directDiffuse,vec3(.3333))/(df*1.12);
      float to=.30*smoothstep(.05,.09,li)+.70*smoothstep(.42,.48,li);
      reflectedLight.directDiffuse*=mix(1.,to/max(li,.02),.85*step(li,1.3)); }`);
}

/** Matière unie à facettes. */
export function matiere(couleur: string, o: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial({ color: couleur, flatShading: true, ...o });
  m.onBeforeCompile = paliers; m.customProgramCacheKey = () => 'paliers';
  return m;
}

/** À placer en fin de nuanceur maison, quand la couleur est pensée telle qu'à l'écran. */
export const SORTIE = 'gl_FragColor=sRGBTransferEOTF(gl_FragColor);\n#include <colorspace_fragment>';

export class Retro {
  hauteur = 480;
  /** Dérèglement de l'image, 0 à 1. */
  bug = 0;
  stress = 0;
  private cible: THREE.WebGLRenderTarget;
  private quad: FullScreenQuad;
  private u = {
    tI: { value: null as THREE.Texture | null }, tP: { value: null as THREE.Texture | null }, uTaille: { value: new THREE.Vector2() },
    uBug: { value: 0 }, uStress: { value: 0 }, uT: { value: 0 }, uPN: { value: new THREE.Vector2() },
  };

  constructor(private rendu: THREE.WebGLRenderer) {
    this.cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.u.tI.value = this.cible.texture; this.u.tP.value = this.cible.depthTexture;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tI,tP; uniform vec2 uTaille,uPN; uniform float uBug,uStress,uT;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float prof(vec2 u){ float d=texture2D(tP,u).x; return uPN.x*uPN.y/(uPN.y-d*(uPN.y-uPN.x)); }
        float trame(vec2 p){ vec2 a=mod(p,2.),b=mod(floor(p*.5),2.); return (4.*mod(a.x*2.+a.y*3.,4.)+mod(b.x*2.+b.y*3.,4.)+.5)/16.; }
        void main(){
          vec2 px=1./uTaille, u=vUv; float img=floor(uT*14.);
          // bug : des bandes de l'image glissent
          if(uBug>.01){ float b=floor(u.y*(9.+22.*h(vec2(img,3.)))); float k=h(vec2(b,img)); if(k<uBug*.5) u.x+=(h(vec2(b,img+7.))-.5)*.16*uBug; }
          vec2 q=(floor(u*uTaille)+.5)*px;
          float ec=uBug*3.*px.x*2.;
          vec3 c=vec3(texture2D(tI,q+vec2(ec,0.)).r,texture2D(tI,q).g,texture2D(tI,q-vec2(ec,0.)).b);
          // trait d'encre là où la profondeur casse
          float d=prof(q), l=prof(q-vec2(px.x,0.)),r=prof(q+vec2(px.x,0.)),b=prof(q-vec2(0.,px.y)),t=prof(q+vec2(0.,px.y));
          float s=max(max(l+r-2.*d,b+t-2.*d),0.)/d;
          float tr=smoothstep(.06,.12,s)*smoothstep(75.,18.,d)*step(.16,d);
          c=mix(c,vec3(.006,.008,.014),tr*.85);
          c=sRGBTransferOETF(vec4(max(c,0.),1.)).rgb;
          // étalonnage : ombres bleu nuit, lumières légèrement chaudes
          float g=dot(c,vec3(.3,.59,.11));
          c=mix(vec3(g),c,1.08-.45*uStress);
          c+=vec3(.012,.006,-.010)*smoothstep(.45,.9,g)-vec3(.006,.002,-.008)*smoothstep(.35,.0,g);
          c=(c-.5)*(1.06+.12*uStress)+.5;
          vec2 v=(vUv-.5)*vec2(1.,.85); c*=1.-dot(v,v)*(.75+1.5*uStress);
          float N=36.; c=floor(c*N+trame(floor(u*uTaille)))/N;
          gl_FragColor=vec4(c,1.);
        }`,
    }));
  }

  redimensionner(l: number, h: number) {
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, 1.5)); this.rendu.setSize(l, h);
    const y = Math.min(this.hauteur, h * devicePixelRatio), x = Math.round((y * l) / h);
    this.cible.setSize(x, y); this.u.uTaille.value.set(x, y);
  }

  dessiner(scene: THREE.Scene, cam: THREE.PerspectiveCamera, t: number) {
    this.u.uBug.value = this.bug; this.u.uStress.value = this.stress; this.u.uT.value = t; this.u.uPN.value.set(cam.near, cam.far);
    this.rendu.setRenderTarget(this.cible); this.rendu.render(scene, cam);
    this.rendu.setRenderTarget(null); this.quad.render(this.rendu);
  }
}
