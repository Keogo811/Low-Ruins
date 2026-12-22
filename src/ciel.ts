// Le ciel : un miroir brisé autour d'un point d'impact, d'où sort un œil.
import * as THREE from 'three';

/** Couleur de la brume : le sol, les ruines et l'horizon s'y rejoignent. */
export const BRUME = new THREE.Color('#33475a');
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
    uO: { value: DIR_OEIL }, uD: { value: new THREE.Vector3() }, uH: { value: new THREE.Vector3() },
  };
  private uOeil = {
    uT: { value: 0 }, uRegard: { value: new THREE.Vector2() }, uOuvert: { value: 1 }, uPupille: { value: 0.17 },
    uBrume: this.uCiel.uBrume,
  };
  private eclats: THREE.InstancedMesh;
  private donnees: { p: THREE.Vector3; axe: THREE.Vector3; s: number; v: number; w: number }[] = [];
  private regardCible = new THREE.Vector2();
  private prochainRegard = 4;
  private prochainClin = 9;
  private clin = 1;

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
        varying vec3 vP; uniform float uT; uniform vec3 uBrume,uO,uD,uH;
        ${bruit}
        const float N=17.;
        float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
        float rayon(float i){ float k=mod(i,N); return i+.62*(h1(k)-.5); }
        // bruit linéaire : donne des lignes brisées, pas des courbes
        float casse(float x,float g){ float i=floor(x); return mix(h1(i*7.+g),h1(i*7.+7.+g),fract(x)); }
        vec2 dir(float a){ return vec2(cos(a),sin(a)); }
        vec3 fond(vec3 d){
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
          float hz=smoothstep(.27,-.01,d.y+.03*(fbm(d.xz*5.)-.5));
          c=mix(c,uBrume,hz);
          c+=(h21(gl_FragCoord.xy+fract(uT))-.5)/200.;
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    dome.renderOrder = -10; dome.frustumCulled = false;

    // L'œil : une sphère réelle, qui dépasse du trou
    const oeil = new THREE.Mesh(new THREE.SphereGeometry(196, 64, 48), new THREE.ShaderMaterial({
      uniforms: this.uOeil,
      vertexShader: `varying vec3 vN; void main(){ vN=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN; uniform float uT,uOuvert,uPupille; uniform vec2 uRegard; uniform vec3 uBrume;
        ${bruit}
        void main(){
          vec3 n=normalize(vN);
          vec3 g=normalize(vec3(uRegard,1.));
          vec3 gx=normalize(cross(vec3(0,1,0),g)), gy=cross(g,gx);
          float a=acos(clamp(dot(n,g),-1.,1.));
          vec2 q=vec2(dot(n,gx),dot(n,gy)); float t=atan(q.y,q.x);
          // blanc de l'œil, veiné
          float ve=abs(fbm(vec2(t*3.2,a*3.))-.5);
          float ve2=abs(fbm(vec2(t*8.+3.,a*5.))-.5);
          vec3 c=mix(vec3(.55,.58,.57),vec3(.30,.34,.38),smoothstep(.4,1.2,a));
          c=mix(c,vec3(.42,.19,.18),(smoothstep(.035,.0,ve)*.75+smoothstep(.03,0.,ve2)*.4)*smoothstep(.45,.95,a));
          // iris : or terni, fibres
          float R=.47, fib=fbm(vec2(t*13.,a*5.))*.6+vn(vec2(t*34.,a*9.))*.4;
          vec3 ir=mix(vec3(.70,.55,.30),vec3(.25,.31,.33),smoothstep(uPupille,R*.96,a+.09*(fib-.5)));
          ir*=.45+fib*1.05;
          ir*=1.-.75*smoothstep(R*.8,R,a);
          c=mix(ir,c,smoothstep(R-.015,R+.02,a));
          c=mix(vec3(.004,.006,.012),c,smoothstep(uPupille-.012,uPupille+.02,a+.02*(fib-.5)));
          c+=vec3(.75,.85,.9)*smoothstep(.10,.03,length(n.xy-vec2(-.17,.22)))*.8;
          c*=.5+.6*smoothstep(-.7,.6,n.y+.3);
          c*=smoothstep(1.25,.35,acos(clamp(n.z,-1.,1.)));
          // paupières de pierre
          float x=n.x/.93;
          float am=max(0.,1.-x*x);
          float haut=.50*pow(am,.9)*uOuvert-.03, bas=-.40*pow(am,1.)*mix(.55,1.,uOuvert);
          float lim=min(haut-n.y,n.y-bas);
          float pl=fbm(n.xy*vec2(5.,11.)+3.);
          float rid=abs(fract((n.y>0.?haut-n.y:n.y-bas)*-5.5+pl*.35)-.5);
          vec3 li=mix(vec3(.10,.135,.17),vec3(.25,.31,.35),pl)*(.65+.7*rid);
          li*=1.-.55*smoothstep(.0,-.05,lim)*smoothstep(-.12,-.05,lim);
          li=mix(li,vec3(.02,.03,.045),smoothstep(.012,.0,abs(lim+.004)));
          c*=smoothstep(0.,.16,lim);
          c=mix(li,c,smoothstep(-.004,.004,lim));
          float bd=smoothstep(.12,.72,n.z);
          c=mix(vec3(.012,.018,.03),c,bd);
          c=mix(c,uBrume,.13);
          gl_FragColor=vec4(c,1.);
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
      fragmentShader: `varying vec3 vN; void main(){ float k=abs(normalize(vN).y); float s=pow(abs(normalize(vN).z),18.); gl_FragColor=vec4(mix(vec3(.05,.08,.12),vec3(.27,.36,.42),k)+s*vec3(.5,.6,.62),1.); }`,
    }), 90);
    this.eclats.frustumCulled = false; this.eclats.renderOrder = -8;
    for (let i = 0; i < 90; i++) {
      const a = alea() * 6.283, r = 225 + Math.pow(alea(), 1.6) * 330;
      const p = DIR_OEIL.clone().multiplyScalar(820 + alea() * 90).addScaledVector(d, Math.cos(a) * r).addScaledVector(h, Math.sin(a) * r);
      this.donnees.push({ p, axe: new THREE.Vector3(alea() - 0.5, alea() - 0.5, alea() - 0.5).normalize(), s: 4 + Math.pow(alea(), 3) * 26, v: 1.5 + alea() * 5, w: 0.05 + alea() * 0.3 });
    }
    this.groupe.add(dome, oeil, this.eclats);
  }

  /** `alerte` : l'œil fixe le joueur et sa pupille se resserre. */
  avancer(dt: number, t: number, camera: THREE.Vector3, alerte: boolean) {
    this.groupe.position.copy(camera);
    this.uCiel.uT.value = this.uOeil.uT.value = t;
    // le regard erre par saccades, puis revient toujours sur le joueur
    this.prochainRegard -= dt;
    if (this.prochainRegard < 0) {
      if (alerte || this.regardCible.lengthSq() > 0) { this.regardCible.set(0, 0); this.prochainRegard = 4 + Math.random() * 6; }
      else { this.regardCible.set((Math.random() - 0.5) * 1.1, -Math.random() * 0.4); this.prochainRegard = 0.6 + Math.random() * 1.2; }
    }
    this.uOeil.uRegard.value.lerp(this.regardCible, 1 - Math.exp(-dt * 14));
    this.uOeil.uPupille.value += ((alerte ? 0.085 : 0.17 + Math.sin(t * 0.7) * 0.012) - this.uOeil.uPupille.value) * Math.min(1, dt * 3);
    this.prochainClin -= dt;
    if (this.prochainClin < 0) { this.clin = 0; this.prochainClin = 11 + Math.random() * 14; }
    this.clin = Math.min(1, this.clin + dt * 1.1);
    this.uOeil.uOuvert.value = Math.abs(this.clin * 2 - 1) ** 0.6;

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
