// L'image de l'arc I : bords lissés, ombres de contact, halos, faisceau de lampe dans la poussière, étalonnage sombre.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const PLEIN = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const H = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }';
/** La déchirure du drap, par où l'on voit net : 1 dedans, 0 dehors. */
const TROU = 'float trou(vec2 v,vec2 ta,float t){ vec2 p=(v-vec2(.5,.53))*vec2(ta.x/ta.y,1.); p+=.006*vec2(sin(t*1.5),cos(t*1.2)); float a=atan(p.y,p.x); float r=.31+.05*sin(a*3.+1.)+.028*sin(a*7.+2.)+.014*sin(a*17.); return smoothstep(r+.035,r-.02,length(p*vec2(.62,1.25))); }';
type U = Record<string, THREE.IUniform>;

export class RenduActe {
  /** Lignes de l'image. */ hauteur = 720;
  /** Force du faisceau de la lampe, 0 à 1. */ faisceau = 0; /** Couleur des ombres et des lumières. */ ombre = new THREE.Vector3(0.92, 0.98, 1.1); clair = new THREE.Vector3(1.03, 1, 0.94); expo = 1.15; /** Gris : 0 couleur, 1 noir et blanc. */ gris = 0.18;
  /** Le drap devant les yeux, 0 à 1. */ drap = 0; /** Flou de profondeur : lointain, et tout près. */ flou_ = 1; pres = 1; /** Vitesse du regard, en part d'écran par image. */ elan = new THREE.Vector2();
  private foyers!: THREE.WebGLRenderTarget[]; private net!: THREE.WebGLRenderTarget; private viseur!: FullScreenQuad; private objectif!: FullScreenQuad; private uV!: U; private uN!: U;
  private cible: THREE.WebGLRenderTarget; private petits: THREE.WebGLRenderTarget[]; private filtre: FullScreenQuad; private flou: FullScreenQuad; private fin: FullScreenQuad; private uF: U; private uB: U; private u: U; private taille = new THREE.Vector2();
  constructor(private rendu: THREE.WebGLRenderer, partage: U) {
    const t = THREE.HalfFloatType; this.cible = new THREE.WebGLRenderTarget(4, 4, { type: t, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.petits = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: t, depthBuffer: false }));
    const q = (uniforms: U, fragmentShader: string) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: PLEIN, fragmentShader, depthTest: false, depthWrite: false }));
    this.uF = { tI: { value: null }, px: { value: new THREE.Vector2() } }; this.filtre = q(this.uF, 'varying vec2 vUv; uniform sampler2D tI; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec3 s=texture2D(tI,vUv+(vec2(float(x),float(y))-.5)*2.*px).rgb; c+=min(s,vec3(9.)); } c*=.25; float l=dot(c,vec3(.3,.59,.11)); gl_FragColor=vec4(c*smoothstep(.42,1.5,l),1.); }');
    this.uB = { tI: { value: null }, d: { value: new THREE.Vector2() } }; this.flou = q(this.uB, 'varying vec2 vUv; uniform sampler2D tI; uniform vec2 d; void main(){ vec3 c=texture2D(tI,vUv).rgb*.16; float w[5]; w[0]=.15;w[1]=.12;w[2]=.08;w[3]=.045;w[4]=.025; for(int i=0;i<5;i++){ vec2 o=d*(float(i)*1.7+1.); c+=(texture2D(tI,vUv+o).rgb+texture2D(tI,vUv-o).rgb)*w[i]; } gl_FragColor=vec4(c,1.); }');
    // l'œil fait le point sur ce qu'il regarde, avec un temps de retard
    const LIN = 'uniform sampler2D tP; uniform vec2 uPN; float prof(vec2 u){ float d=texture2D(tP,u).x; return uPN.x*uPN.y/(uPN.y-d*(uPN.y-uPN.x)); }';
    this.foyers = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: t, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.net = new THREE.WebGLRenderTarget(4, 4, { type: t, depthBuffer: false });
    this.uV = { tP: { value: this.cible.depthTexture }, uPN: partage.uPN, tA: { value: null }, k: { value: 0.1 } }; this.viseur = q(this.uV, `varying vec2 vUv; uniform sampler2D tA; uniform float k; ${LIN} void main(){ float s=0.,w=0.; for(int y=-2;y<3;y++) for(int x=-2;x<3;x++){ float d=prof(vec2(.5,.54)+vec2(float(x),float(y))*vec2(.022,.034)); if(d<.95) continue; float q=1./(d+.4); s+=min(d,60.)*q; w+=q; } float a=texture2D(tA,vec2(.5)).x,b=w>0.?s/w:a; if(a<=.01) a=b; gl_FragColor=vec4(1./mix(1./a,1./b,k),0.,0.,1.); }`);
    this.uN = { tI: { value: this.cible.texture }, tP: { value: this.cible.depthTexture }, uPN: partage.uPN, uT: partage.uT, tA: { value: null }, uTa: { value: this.taille }, uK: { value: 1 }, uPr: { value: 1 }, uE: { value: this.elan }, uD: { value: 0 } };
    this.objectif = q(this.uN, `varying vec2 vUv; uniform sampler2D tI,tA; uniform vec2 uTa,uE; uniform float uK,uPr,uD,uT; ${LIN} ${H}
      float cercle(float d,float f){ float k=abs(1./f-1./max(d,.05)); return d>f?min(k*7.*uK,4.2*uK):min(k*2.4,3.4)*uPr; }
      ${TROU}
      void main(){ float f=texture2D(tA,vec2(.5)).x,d=prof(vUv),e=uTa.y/720.,c0=cercle(d,f); float dr=uD*(1.-trou(vUv,uTa,uT)); c0=max(c0,11.*dr); vec2 px=1./uTa; vec3 s=texture2D(tI,vUv).rgb; vec2 m=d<1.05?vec2(0.):uE;
        if(c0<.45&&dot(m,m)<2e-6){ gl_FragColor=vec4(s,1.); return; } float w=1.,r=h(floor(vUv*uTa)+7.3)*6.283; s=min(s,vec3(14.));
        for(int i=0;i<18;i++){ float fi=float(i)+.5,a=r+fi*2.4,q=sqrt(fi/18.); vec2 o=vec2(cos(a),sin(a))*q*c0*e*px+m*(fi/18.-.5); vec2 u=vUv+o; float d2=prof(u),c1=max(cercle(d2,f),11.*dr),p=d2<d-.12*d?smoothstep(0.,1.,c1-q*c0+1.):1.; if(d2<1.05&&d>1.05) p=0.; vec3 k=min(texture2D(tI,u).rgb,vec3(14.)); p*=1.+.35*dot(k,vec3(.33)); s+=k*p; w+=p; } gl_FragColor=vec4(s/w,1.); }`);
    this.u = { ...partage, uD: { value: 0 }, tI: { value: this.net.texture }, tP: { value: this.cible.depthTexture }, tH: { value: null }, uL: { value: 0 }, uO: { value: this.ombre }, uCl: { value: this.clair }, uX: { value: 1 }, uG: { value: 0 }, uTa: { value: this.taille } };
    this.fin = q(this.u, /* glsl */ `
      varying vec2 vUv; uniform sampler2D tI,tP,tH; uniform vec2 uTa,uPN; uniform float uD,uBug,uPeur,uCoeur,uT,uFlash,uCalme,uNeg,uPara,uRoule,uPi,uL,uX,uG; uniform vec3 uO,uCl; ${H}
      ${TROU}
      float prof(vec2 u){ float d=texture2D(tP,u).x; return uPN.x*uPN.y/(uPN.y-d*(uPN.y-uPN.x)); }
      vec3 plaques(vec2 p){ vec2 n=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)),c=n+g; vec2 o=vec2(h(c+1.7),h(c+8.3)); float d=length(g+o-f); if(d<a){ b=a; a=d; id=h(c+4.4); } else if(d<b) b=d; } return vec3(a,b-a,id); }
      void main(){ vec2 px=1./uTa,u=vUv; float img=floor(uT*24.); { vec2 q=vUv-.5; float r2=dot(q,q); u=.5+q*(.982+.05*r2); } // l'objectif courbe un peu les bords
        u+=vec2(sin(vUv.y*7.+uT*1.7),cos(vUv.x*6.+uT*1.3))*.0028*uPeur*uPeur; u.y=fract(u.y+uRoule);
        if(uBug>.01){ float b=floor(u.y*(9.+22.*h(vec2(img,3.)))); float k=h(vec2(b,img)); if(k<uBug*.4) u.x+=(h(vec2(b,img+7.))-.5)*.12*uBug; }
        vec2 v=(vUv-.5)*vec2(1.12,1.); float bo=length(vUv-.5), ec=px.x*(uBug*6.+(.7+uPeur*2.2)*smoothstep(.25,.75,bo));
        vec3 c=vec3(texture2D(tI,u+vec2(ec,0.)).r,texture2D(tI,u).g,texture2D(tI,u-vec2(ec,0.)).b); float d=prof(u);
        // ombres de contact : là où deux choses se touchent, la lumière n'entre pas
        if(d<48.){ float oc=0.,rr=h(floor(vUv*uTa)+fract(uT)*17.)*6.283; for(int i=0;i<16;i++){ float fi=float(i)+.5,a=rr+fi*2.4,ra=sqrt(fi/16.),R=i<8?.62:.16; vec2 o=vec2(cos(a),sin(a))*ra*R/d*.72; o.x*=uTa.y/uTa.x; float df=d-prof(u+o); oc+=smoothstep(.015,.12*R+.02,df)*smoothstep(R*2.4,R*.7,df); } c*=1.-.82*smoothstep(.08,.82,oc/16.)*smoothstep(48.,16.,d); }
        c+=texture2D(tH,u).rgb*.55;
        // la lampe allume la poussière entre elle et le mur
        vec2 l=(vUv-vec2(.505,.47))*vec2(uTa.x/uTa.y,1.); c+=vec3(.80,.90,.86)*uL*.030*smoothstep(.62,.0,length(l))*(1.-exp(-d*.16))*(.75+.5*h(floor(vUv*uTa/2.)+img));
        if(uD>.01){ float o=trou(vUv,uTa,uT),re=uTa.x/uTa.y; vec2 p=(vUv-.5)*vec2(re,1.); float s=.004*sin(uT*1.5); vec2 w=p*210.+vec2(s*90.,0.); float tr=.5+.5*sin(w.x)*sin(w.y), pli=.5+.5*sin(p.x*9.+2.2*sin(p.y*2.1+1.)+s*60.); float l=dot(c,vec3(.3,.59,.11)); vec3 t=(c*.42+vec3(.028,.027,.025)*(.4+pli)+l*.16)*(.55+.45*tr)*(.62+.5*pli); float bord=smoothstep(.0,.5,o)*smoothstep(1.,.5,o); c=mix(c,mix(c,t,1.-o)*(1.-.75*bord),uD); }
        c*=uX; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(max(c,0.),vec3(1./2.2)); // pellicule
        float g=dot(c,vec3(.3,.59,.11)),ro=clamp((c.r-max(c.g,c.b))*3.,0.,1.); c=mix(c,vec3(g),uG*(1.-ro)); c*=mix(uO,uCl,smoothstep(.12,.7,g)); c=mix(c,vec3(g)*vec3(1.05,1.,.93),.75*uCalme*(1.-ro));
        float di=length(v)+(h(floor(vUv*uTa/3.)+img)-.5)*.02*uPeur,R=mix(1.0,.62,uPeur)-uCoeur*uPeur*.075; c*=mix(1.,smoothstep(R,R-.52,di),.62+.38*uPeur);
        if(uPi>.02){ vec2 w=floor(vUv*uTa)/uTa.y; vec3 k=plaques(w*7.),k2=plaques(w*19.+3.); float b=length((vUv-.5)*vec2(1.05,1.15)); float m=smoothstep(.0,.05,b+(k.z-.5)*.22-(.80-.36*uPi)); vec3 st=vec3(.50,.49,.45)*(.5+.4*k.z+.18*k2.z)*(.4+.6*vUv.y); st=mix(st*.28,st,smoothstep(.02,.07,k.y)); c=mix(c,st,m*.96); float av=smoothstep(.0,.16,b+(k.z-.5)*.22-(.66-.38*uPi))*(1.-m); c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),av*.8); c*=1.-.75*av*smoothstep(.05,.015,k.y); }
        c+=vec3(1.,.78,.48)*uFlash*(.10+.4*smoothstep(.75,.1,length(vUv-vec2(.56,.4))));
        if(uPara>.01){ float n=h(floor(vUv*uTa*vec2(.5,1.))+fract(uT*7.)*91.); c=mix(c,vec3(n*.6)*vec3(.8,1.,.98),uPara*.6); } if(uNeg>.5) c=vec3(.93,1.,.98)-c*1.1;
        c+=(h(floor(vUv*uTa)+img*1.7)-.5)*mix(.045,.018,g); gl_FragColor=vec4(c,1.); }`);
  }
  redimensionner(l: number, hE: number) { const y = Math.round(Math.min(this.hauteur, hE * devicePixelRatio)), x = Math.round((y * l) / hE); this.cible.setSize(x, y); this.net.setSize(x, y); for (const p of this.petits) p.setSize(x >> 2, y >> 2); this.taille.set(x, y); (this.uF.px.value as THREE.Vector2).set(1 / x, 1 / y); }
  /** `gel` : on garde la dernière image du monde. */
  dessiner(scene: THREE.Scene, cam: THREE.Camera, gel: boolean) {
    const r = this.rendu, [a, b] = this.petits; if (!gel) { r.setRenderTarget(this.cible); r.render(scene, cam); const [fa, fb] = this.foyers; this.uV.tA.value = fa.texture; r.setRenderTarget(fb); this.viseur.render(r); this.foyers = [fb, fa]; this.uN.tA.value = fb.texture; this.uN.uK.value = this.flou_; this.uN.uPr.value = this.pres; this.uN.uD.value = this.drap; r.setRenderTarget(this.net); this.objectif.render(r); this.uF.tI.value = this.cible.texture; r.setRenderTarget(a); this.filtre.render(r); for (let k = 1; k < 3; k++) { this.uB.tI.value = a.texture; (this.uB.d.value as THREE.Vector2).set((4 / this.taille.x) * k, 0); r.setRenderTarget(b); this.flou.render(r); this.uB.tI.value = b.texture; (this.uB.d.value as THREE.Vector2).set(0, (4 / this.taille.y) * k); r.setRenderTarget(a); this.flou.render(r); } this.u.tH.value = a.texture; }
    this.u.uL.value = this.faisceau; this.u.uX.value = this.expo; this.u.uG.value = this.gris; this.u.uD.value = this.drap; r.setRenderTarget(null); this.fin.render(r);
  }
}
