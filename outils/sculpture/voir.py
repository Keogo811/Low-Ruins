"""Montre un maillage peint, sous plusieurs angles."""
import os, base64, json, io
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
JS=os.environ.get('CHARGEUR', 'chargeur.js')
def voir(V,F,C,vues,out,W=520,H=720,lum=1.0):
    """vues : [(angle, hauteur visée, distance, champ, dx)]"""
    e=lambda a:base64.b64encode(a.tobytes()).decode()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=b.new_page(viewport={'width':W,'height':H}); q.on('pageerror',lambda x:print('[erreur]',x)); q.set_content('<canvas id=c>'); q.add_script_tag(path=JS)
        l=q.evaluate("""([v,f,c,vues,W,H,lum])=>{const T=TT,d=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(d(v)),3));g.setIndex(new T.BufferAttribute(new Uint32Array(d(f)),1));g.setAttribute('color',new T.BufferAttribute(new Float32Array(d(c)),4));g.computeVertexNormals();
          const R=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.toneMapping=T.ACESFilmicToneMapping;const S=new T.Scene();S.background=new T.Color('#0a0b0e');const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','roughnessFactor=mix(.85,.12,vColor.a);\\n#include <lights_physical_fragment>')};const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;S.add(o);const sol=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:'#1a1a1c'}));sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;S.add(sol);
          S.add(new T.HemisphereLight('#8090b0','#30241c',.55*lum));const k=new T.SpotLight('#ffe2bd',60*lum,20,.7,.6);k.castShadow=true;k.shadow.mapSize.set(2048,2048);k.shadow.bias=-.0006;S.add(k,k.target);const r=new T.PointLight('#7fa0ff',14*lum);S.add(r);const cam=new T.PerspectiveCamera(40,W/H,.02,60),out=[];
          for(const [a,h,D,fo,dx] of vues){cam.fov=fo;cam.updateProjectionMatrix();const s=Math.sin(a),co=Math.cos(a);cam.position.set(s*D+co*(dx||0),h+D*.06,co*D-s*(dx||0));cam.lookAt(co*(dx||0),h,-s*(dx||0));k.position.set(s*2.6-co*2.2,h+2.2,co*2.6+s*2.2);k.target.position.set(0,h,0);r.position.set(-s*1.8+co*1.6,h+1.2,-co*1.8-s*1.6);R.render(S,cam);out.push(R.domElement.toDataURL('image/jpeg',.9))}return out}""",[e(V.astype(np.float32)),e(F.astype(np.uint32)),e(C.astype(np.float32)),vues,W,H,lum]); b.close()
    I=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))) for x in l]; s=Image.new('RGB',(W*len(I),H)); [s.paste(i,(W*k,0)) for k,i in enumerate(I)]; s.save(out,quality=90)
