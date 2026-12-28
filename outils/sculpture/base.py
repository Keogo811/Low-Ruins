"""Pose un modèle de Ruins Wrath et le fige : sommets, faces, matière de chaque face."""
import os, base64, json
import numpy as np
from playwright.sync_api import sync_playwright
D=os.environ.get('MODELES', 'modeles-ruins-wrath'); JS=os.environ.get('CHARGEUR', 'chargeur.js')
def poser(l):
    """l : {nom: (modele, pose)}"""
    R={}
    with sync_playwright() as p:
        b=p.chromium.launch(); q=b.new_page(); q.on('pageerror',lambda e:print('[erreur]',e)); q.set_content('<p>'); q.add_script_tag(path=JS)
        for m in {v[0] for v in l.values()}: q.evaluate("async ([n,b])=>{(window.M??={})[n]=b}",[m,base64.b64encode(open(f'{D}/{m}.glb','rb').read()).decode()])
        for n,(m,pose) in l.items():
            r=q.evaluate("""async ([m,pose])=>{const T=TT,o=await charger(M[m]);o.updateMatrixWorld(true);for(const [n,a,k] of pose){const b=o.getObjectByName(n);if(!b)throw 'os '+n;const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(...a),k),w=new T.Quaternion();b.parent.getWorldQuaternion(w);b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w));o.updateMatrixWorld(true)}
              const V=[],F=[],K=[],N=[],B={},v=new T.Vector3();let s=0;o.traverse(q=>{if(q.isBone){q.getWorldPosition(v);B[q.name]=v.toArray()}if(!q.isMesh)return;const G=q.geometry,P=G.attributes.position,I=G.index;const k=N.push(q.material.name)-1;if(q.isSkinnedMesh)q.skeleton.update();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(q.isSkinnedMesh)q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld);V.push(v.x,v.y,v.z)}for(let i=0;i<I.count;i+=3){F.push(I.getX(i)+s,I.getX(i+1)+s,I.getX(i+2)+s);K.push(k)}s+=P.count});return {V,F,K,N,B}}""",[m,pose])
            R[n]=dict(V=np.array(r['V'],np.float32).reshape(-1,3),F=np.array(r['F'],np.int32).reshape(-1,3),K=np.array(r['K']),N=r['N'],B={k:np.array(v) for k,v in r['B'].items()})
        b.close()
    return R
