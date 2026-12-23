// Le ciel : un miroir brisé autour d'un point d'impact, d'où sort un œil.
import * as THREE from 'three';
import { SORTIE } from './retro';

/** Couleur de la brume : le sol, les ruines et l'horizon s'y rejoignent. */
export const BRUME = new THREE.Color('#1f4146');
/** Direction de l'œil dans le ciel, vue du joueur. */
export const DIR_OEIL = new THREE.Vector3(0.1, 0.42, -1).normalize();

const bruit = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+3.1)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

export class Ciel {
  groupe = new THREE.Group();
  private uCiel = {
    uT: { value: 0 }, uBrume: { value: new THREE.Vector3() },
    uEtoile: { value: 0 }, uVoile: { value: 0 }, uSang: { value: 0 }, uO: { value: DIR_OEIL }, uD: { value: new THREE.Vector3() }, uH: { value: new THREE.Vector3() },
  };
  private uOeil = {
    uT: { value: 0 }, uRegard: { value: new THREE.Vector2() }, uPupille: { value: 0.17 },
    uBrume: this.uCiel.uBrume, uVoile: this.uCiel.uVoile,
  };
  private eclats: THREE.InstancedMesh;
  private donnees: { p: THREE.Vector3; axe: THREE.Vector3; s: number; v: number; w: number }[] = [];
  private regardCible = new THREE.Vector2(); /** Ce qu'il suit, à l'accueil. */ suivi: THREE.Vector2 | null = null;
  private prochainRegard = 4;

  constructor(alea: () => number) {
    const c = BRUME.clone().convertLinearToSRGB();
    this.uCiel.uBrume.value.set(c.r, c.g, c.b);
    const d = new THREE.Vector3().crossVectors(DIR_OEIL, new THREE.Vector3(0, 1, 0)).normalize();
    const h = new THREE.Vector3().crossVectors(d, DIR_OEIL);
    this.uCiel.uD.value.copy(d); this.uCiel.uH.value.copy(h);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.uCiel,
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP; uniform float uT,uEtoile,uVoile,uSang; uniform vec3 uBrume,uO,uD,uH;
        ${bruit}
        const float N=17.;
        float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
        float rayon(float i){ float k=mod(i,N); return i+.62*(h1(k)-.5); }
        // bruit linéaire : donne des lignes brisées, pas des courbes
        float casse(float x,float g){ float i=floor(x); return mix(h1(i*7.+g),h1(i*7.+7.+g),fract(x)); }
        vec2 dir(float a){ return vec2(cos(a),sin(a)); }
        float astres(vec3 d,float K,float seuil){ vec3 p=d*K,i=floor(p),f=fract(p)-.5; float h=h21(i.xy+i.z*17.31); vec3 o=(vec3(h21(i.yz+3.1),h21(i.zx+7.7),h21(i.xy+1.3))-.5)*.62; return smoothstep(.2,.02,length(f-o))*step(seuil,h)*(.35+.65*fract(h*57.))*(.75+.25*sin(uT*(1.+3.*fract(h*31.))+h*90.)); }
        // quelques étoiles brûlent plus que les autres : un coeur, un halo, quatre branches
        vec3 phares(vec3 d){ vec3 s=vec3(0.); for(int i=0;i<15;i++){ float k=float(i); vec3 e=normalize(vec3(sin(k*2.4+.6),.28+.62*fract(k*.618),cos(k*2.4+.6))); float c=dot(d,e); if(c<.985) continue; vec3 x=normalize(cross(e,vec3(0.,1.,.01))), y=cross(x,e); vec2 q=vec2(dot(d,x),dot(d,y)); float r=length(q), t=.72+.28*sin(uT*(1.3+fract(k*.37)*2.6)+k*5.), g=.55+.75*fract(k*.731); vec3 cc=mix(vec3(.72,.84,1.35),vec3(1.35,1.02,.72),step(.62,fract(k*.443)));
          s+=cc*g*t*(smoothstep(.0072*g,.0018,r)*2.4+.34*exp(-r*95./g)+.6*exp(-abs(q.x)*900.)*exp(-abs(q.y)*52./g)+.6*exp(-abs(q.y)*900.)*exp(-abs(q.x)*52./g)); } return s; }
        // la nuit du désert : profonde, pleine d'étoiles, et cassée elle aussi
        vec3 nuit(vec3 d){
          float y=max(d.y,0.), b=dot(d,normalize(vec3(.62,-.28,.55))), n=fbm(d.xz*3.3+d.y*2.1), voie=exp(-b*b*11.)*smoothstep(.22,.75,n+.12);
          vec3 c=mix(vec3(.17,.20,.37),vec3(.020,.030,.085),smoothstep(0.,.62,y));
          c+=vec3(.25,.22,.36)*voie+vec3(.20,.12,.12)*voie*voie*smoothstep(.4,.7,fbm(d.zx*7.));
          c+=vec3(.86,.90,1.)*(astres(d,74.,.80-voie*.35)*.85+astres(d.zxy,33.,.90)*1.15+astres(d.yzx,120.,.72-voie*.3)*.42);
          c+=phares(d);
          return c;
        }
        vec3 fond(vec3 d){
          if(uEtoile>.5) return nuit(d);
          float y=max(d.y,0.);
          vec2 q=d.xz/(y+.32);
          float n=fbm(q*1.1+vec2(uT*.006,0.));
          float m=fbm(q*2.7-vec2(0.,uT*.01)+n*1.6);
          vec3 bas=vec3(.235,.335,.40), haut=vec3(.035,.062,.115);
          vec3 c=mix(bas,haut,smoothstep(0.,.8,y));
          c+=vec3(.10,.15,.17)*smoothstep(.42,.8,m)*(1.-y*.6);
          c=mix(c,vec3(.13,.12,.20),.45*smoothstep(.5,.75,n));
          return c;
        }
        void main(){
          vec3 d=normalize(vP);
          float ca=dot(d,uO), th=acos(clamp(ca,-1.,1.));
          float ang=atan(dot(d,uH),dot(d,uD));
          // plan où les fêlures parties du point d'impact restent droites
          float R=2.*tan(min(th,3.05)*.5); vec2 q=R*dir(ang);
          float lr=log(max(R,.003));
          float u=ang/6.28318*N+.5*(casse(lr*2.3+20.,1.)-.5)+.22*(casse(lr*6.+40.,2.)-.5);
          float i=floor(u); if(u<rayon(i)) i-=1.; else if(u>rayon(i+1.)) i+=1.;
          float sec=mod(i,N), g0=rayon(i), g1=rayon(i+1.);
          float bRay=min(u-g0,g1-u)*6.28318/N*R;
          // cassures en travers, droites, propres à chaque secteur
          float am=(g0+g1)*.5*6.28318/N; vec2 nn=dir(am+(h1(sec+31.)-.5)*1.25);
          float cc=max(dot(q,nn),.002), kk=1.75, ks=log(cc)*kk+h1(sec+50.)*3.;
          float an=floor(ks), c0=exp((an-h1(sec+50.)*3.)/kk), c1=exp((an+1.-h1(sec+50.)*3.)/kk);
          float bTr=min(cc-c0,c1-cc);
          vec2 cel=vec2(sec,an);
          // certains éclats sont refendus une seconde fois
          vec2 ce=dir(am)*(c0+c1)*.5/max(.35,dot(dir(am),nn));
          float bF=9.;
          if(h21(cel+2.2)<.68){ vec2 m=dir(am+1.2+h21(cel+8.)*1.9); float x=dot(q-ce,m); bF=abs(x)*1.6; if(x>0.) cel+=vec2(40.,0.); }
          vec2 rnd=h22(cel+17.3); float r3=h21(cel+5.7);
          float thc=length(ce);
          float e=min(min(bRay,bTr*1.3),bF)/(1.+R*R*.25);
          vec2 p=q*6.;
          // chaque éclat est un miroir un peu tourné : il reflète un autre morceau de ciel
          float tilt=.22+.5*smoothstep(1.7,.2,th);
          vec3 dd=normalize(d+(uD*(rnd.x-.5)+uH*(rnd.y-.5))*2.*tilt);
          dd.y=abs(dd.y);
          vec3 c=fond(dd)*(.6+.75*r3);
          c+=vec3(.20,.27,.31)*pow(r3,7.);
          float lum=smoothstep(1.1,.15,th);
          c+=vec3(.10,.15,.17)*lum;
          // tranches du verre
          float ep=.0007+.0021*smoothstep(1.,.25,th)*(.4+rnd.y);
          float tr=1.-smoothstep(ep,ep*1.9,e);
          float lisere=smoothstep(ep*2.+.0022,ep*1.9,e)*(1.-tr);
          c+=vec3(.34,.42,.46)*lisere*step(.35,rnd.x)*(.35+.65*lum)*1.1;
          c=mix(c,vec3(.012,.018,.03),tr*.93);
          // éclats manquants : le vide derrière le ciel
          bool vide=thc<.27+.13*rnd.y || (r3>.95 && thc<.95);
          if(vide){
            float v=fbm(p*1.5+uT*.03);
            c=vec3(.008,.011,.02)+vec3(.05,.035,.05)*v*smoothstep(.36,.1,th);
          }
          c*=mix(vec3(.60,.86,.82),vec3(.92,.94,1.08),uEtoile);
          float hz=smoothstep(.27,-.01,d.y+.03*(fbm(d.xz*5.)-.5));
          c=mix(c,vec3(dot(c,vec3(.35,.45,.2)))*vec3(1.75,.24,.2)+vec3(.05,0.,.004),uSang);
          c=mix(c,uBrume,max(hz,uVoile));
          c+=(h21(gl_FragCoord.xy+fract(uT))-.5)/200.;
          gl_FragColor=vec4(c,1.);
          ${SORTIE}
        }`,
    }));
    dome.renderOrder = -10; dome.frustumCulled = false;

    // L'œil : une sphère réelle, qui dépasse du trou
    const oeil = this.oeil = new THREE.Mesh(new THREE.SphereGeometry(196, 64, 48), new THREE.ShaderMaterial({
      uniforms: this.uOeil,
      vertexShader: `varying vec3 vN; void main(){ vN=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN; uniform float uT,uPupille,uVoile; uniform vec2 uRegard; uniform vec3 uBrume;
        ${bruit}
        void main(){
          vec3 n=normalize(vN);
          vec3 g=normalize(vec3(uRegard,1.));
          vec3 gx=normalize(cross(vec3(0,1,0),g)), gy=cross(g,gx);
          float a=acos(clamp(dot(n,g),-1.,1.));
          vec2 q=vec2(dot(n,gx),dot(n,gy)); float t=atan(q.y,q.x);
          // le blanc : nacre sale, veines qui viennent de l'arrière
          float ve=abs(fbm(vec2(t*3.2,a*2.6))-.5), ve2=abs(fbm(vec2(t*8.+3.,a*4.))-.5);
          vec3 c=mix(vec3(.63,.65,.62),vec3(.40,.38,.40),smoothstep(.5,1.4,a));
          c*=.86+.2*fbm(n.xy*5.);
          float fo=smoothstep(.5,1.35,a);
          c=mix(c,vec3(.46,.12,.12),fo*(smoothstep(.045,0.,ve)*.9+smoothstep(.035,0.,ve2)*.55));
          c=mix(c,vec3(.33,.10,.12),smoothstep(1.,1.6,a)*.55);
          // iris : or terni, fibres
          float R=.5, fib=fbm(vec2(t*13.,a*5.))*.6+vn(vec2(t*34.,a*9.))*.4;
          vec3 ir=mix(vec3(.74,.57,.29),vec3(.20,.27,.31),smoothstep(uPupille,R*.96,a+.09*(fib-.5)));
          ir*=.42+fib*1.1; ir*=1.-.8*smoothstep(R*.78,R,a);
          c=mix(ir,c,smoothstep(R-.015,R+.03,a));
          c=mix(vec3(.004,.006,.012),c,smoothstep(uPupille-.012,uPupille+.02,a+.02*(fib-.5)));
          // volume : éclairé d'en haut, mouillé, dévoré par le noir sur les bords
          float l=dot(n,normalize(vec3(-.35,.75,.65)));
          c*=.34+.42*smoothstep(-.35,.0,l)+.38*smoothstep(.3,.62,l);
          c+=vec3(.75,.85,.9)*smoothstep(.13,.05,length(n.xy-vec2(-.24,.30)))*.85;
          c+=vec3(.5,.6,.66)*smoothstep(.05,.02,length(n.xy-vec2(.22,-.26)))*.4;
          c+=vec3(.16,.22,.27)*pow(1.-n.z,3.)*step(.0,n.y+.4);
          c=mix(vec3(.012,.018,.03),c,smoothstep(.0,.42,n.z));
          c*=.86; c=mix(c,uBrume,max(.10,uVoile*.97));
          gl_FragColor=vec4(c,1.);
          ${SORTIE}
        }`,
    }));
    oeil.position.copy(DIR_OEIL).multiplyScalar(1000);
    oeil.lookAt(0, 0, 0);
    oeil.renderOrder = -9; oeil.frustumCulled = false;

    // Éclats de miroir qui tombent du trou
    const forme = new THREE.BufferGeometry();
    forme.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.3, 0, 0.6, -0.1, 0.05, 0.05, 0.8, 0, -0.5, -0.3, 0, -0.1, -1, 0.05, 0.6, -0.1, 0.05], 3));
    forme.computeVertexNormals();
    this.eclats = new THREE.InstancedMesh(forme, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN; void main(){ vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vN; void main(){ float k=abs(normalize(vN).y); float s=pow(abs(normalize(vN).z),18.); gl_FragColor=vec4(mix(vec3(.05,.08,.12),vec3(.27,.36,.42),k)+s*vec3(.5,.6,.62),1.);\n${SORTIE}\n}`,
    }), 90);
    this.eclats.frustumCulled = false; this.eclats.renderOrder = -8;
    for (let i = 0; i < 90; i++) {
      const a = alea() * 6.283, r = 225 + Math.pow(alea(), 1.6) * 330;
      const p = DIR_OEIL.clone().multiplyScalar(820 + alea() * 90).addScaledVector(d, Math.cos(a) * r).addScaledVector(h, Math.sin(a) * r);
      this.donnees.push({ p, axe: new THREE.Vector3(alea() - 0.5, alea() - 0.5, alea() - 0.5).normalize(), s: 4 + Math.pow(alea(), 3) * 26, v: 1.5 + alea() * 5, w: 0.05 + alea() * 0.3 });
    }
    this.groupe.add(dome, oeil, this.eclats);
  }

  /** Couleur d'horizon, étoiles, et voile de poussière (0 à 1). */
  /** Le ciel reflète la mer : il n'est plus bleu. */
  /** L'oeil, qui grossit quand on monte vers lui. */ private oeil!: THREE.Mesh; approcher(k: number, loin = 1) { this.oeil.position.copy(DIR_OEIL).multiplyScalar(1000 * loin); this.oeil.scale.setScalar(k * loin); this.oeil.renderOrder = k > 1.02 ? -7 : -9; }
  saigner(k: number) { this.uCiel.uSang.value = k; }
  teinter(c: THREE.Color, etoiles: boolean, voile = 0) { const k = c.clone().convertLinearToSRGB(); this.uCiel.uBrume.value.set(k.r, k.g, k.b); this.uCiel.uEtoile.value = etoiles ? 1 : 0; this.uCiel.uVoile.value = voile; this.eclats.visible = voile < 0.4; }

  /** `alerte` : l'œil fixe le joueur et sa pupille se resserre. */
  avancer(dt: number, t: number, camera: THREE.Vector3, alerte: boolean) {
    this.groupe.position.copy(camera);
    this.uCiel.uT.value = this.uOeil.uT.value = t;
    // le regard erre par saccades, puis revient toujours sur le joueur
    this.prochainRegard -= dt;
    if (this.prochainRegard < 0) {
      if (alerte || this.regardCible.lengthSq() > 0) { this.regardCible.set(0, 0); this.prochainRegard = 4 + Math.random() * 6; }
      else { this.regardCible.set((Math.random() - 0.5) * 1.8, -Math.random() * 0.7 + 0.1); this.prochainRegard = 0.6 + Math.random() * 1.2; }
    }
    if (this.suivi) { this.regardCible.copy(this.suivi); this.prochainRegard = 1.5; }
    this.uOeil.uRegard.value.lerp(this.regardCible, 1 - Math.exp(-dt * (this.suivi ? 7 : 14)));
    this.uOeil.uPupille.value += ((alerte ? 0.085 : 0.17 + Math.sin(t * 0.7) * 0.012) - this.uOeil.uPupille.value) * Math.min(1, dt * 3);
    // tremblement minuscule, comme un œil vivant
    this.uOeil.uRegard.value.x += (Math.random() - 0.5) * 0.006; this.uOeil.uRegard.value.y += (Math.random() - 0.5) * 0.006;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    this.donnees.forEach((e, i) => {
      e.p.y -= e.v * dt;
      if (e.p.y < 40) e.p.y += 560;
      m.compose(e.p, q.setFromAxisAngle(e.axe, t * e.w + i), s.setScalar(e.s));
      this.eclats.setMatrixAt(i, m);
    });
    this.eclats.instanceMatrix.needsUpdate = true;
  }
}
