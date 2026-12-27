"""Fige les modèles de Ruins Wrath en statues, une pose par statue, puis les allège.
Usage : python3 outils/statues.py <dossier modeles de Ruins Wrath> <chargeur.js : GLTFLoader + MeshoptDecoder, expose charger() et TT>"""
import base64, json, struct, sys
import numpy as np, trimesh, fast_simplification as fs
from playwright.sync_api import sync_playwright
D, JS = sys.argv[1], sys.argv[2]
# [os, axe du modèle (x droite, y haut, z devant), angle] : appliqués dans l'ordre, dans le repère du corps
def deux(o, a, k, b=None): return [[o + '_L', a, k], [o + '_R', a if b is None else b, k if b is None else k]]
X, Y, Z = [1, 0, 0], [0, 1, 0], [0, 0, 1]
bas = [['upperarm01_L', Z, -.78], ['upperarm01_R', Z, .78]] # les bras retombent
genoux = [['upperleg01_L', X, -.12], ['upperleg01_R', X, -.12], ['lowerleg01_L', X, 1.72], ['lowerleg01_R', X, 1.72], ['foot_L', X, .7], ['foot_R', X, .7]]
assis = [['upperleg01_L', X, -1.5], ['upperleg01_R', X, -1.5], ['lowerleg01_L', X, 1.5], ['lowerleg01_R', X, 1.5]]
P = {
 'garde': ('soldat', bas), 'marche': ('soldat', bas + [['upperleg01_L', X, -.55], ['lowerleg01_L', X, .35], ['upperleg01_R', X, .4], ['lowerleg01_R', X, .35], ['spine03', X, .12], ['upperarm01_R', X, -.3], ['upperarm01_L', X, .4], ['lowerarm01_L', X, -.4], ['neck01', X, -.25]]),
 'leve': ('soldat', [['upperarm01_R', Z, .78], ['spine03', X, -.14], ['neck01', X, -.35], ['head', X, -.3], ['upperarm01_L', Z, .5], ['upperarm01_L', X, -1.1], ['lowerarm01_L', X, -1.0], ['lowerarm01_L', Z, 1.1]]),
 'agenouille': ('soldat', bas + genoux + [['spine03', X, .3], ['neck01', X, .3], ['head', X, .2], ['upperarm01_L', X, -.5], ['lowerarm01_L', X, -.6]]),
 'tend': ('soldat', [['upperarm01_R', Z, .78], ['spine03', X, .45], ['neck01', X, .1], ['upperarm01_L', Z, -.7], ['upperarm01_L', X, -1.25], ['upperleg01_L', X, -.4], ['lowerleg01_L', X, .3], ['head', Z, .3]]),
 'recule': ('soldat', [['spine03', X, -.3], ['upperarm01_L', Z, -.2], ['upperarm01_L', X, -1.6], ['lowerarm01_L', X, -.9], ['lowerarm01_L', Z, .7], ['upperarm01_R', Z, .3], ['upperarm01_R', X, -1.0], ['upperleg01_R', X, .5], ['lowerleg01_R', X, .3], ['upperleg01_L', X, -.3], ['head', Y, .5]]),
 'mange': ('statue', bas + assis + [['spine03', X, .12], ['upperarm01_L', X, -.6], ['lowerarm01_L', X, -.8], ['upperarm01_R', X, -.7], ['lowerarm01_R', X, -.75], ['head', X, .25]]), 'tourne': ('statue', bas + assis + [['spine03', X, .06], ['upperarm01_L', X, -.6], ['lowerarm01_L', X, -.8], ['upperarm01_R', X, -.7], ['lowerarm01_R', X, -.75], ['neck01', Y, .55], ['head', Y, .85]]),
 'prie': ('statue', bas + genoux + [['spine03', X, .22], ['neck01', X, .35], ['upperarm01_L', X, -.75], ['upperarm01_R', X, -.75], ['lowerarm01_L', X, -1.25], ['lowerarm01_R', X, -1.25], ['lowerarm01_L', Y, -.55], ['lowerarm01_R', Y, .55]]), 'debout': ('statue', bas + [['head', X, .12]]),
 'elle_mange': ('statuef', bas + assis + [['upperarm01_L', X, -.6], ['lowerarm01_L', X, -.85], ['upperarm01_R', X, -.45], ['lowerarm01_R', X, -.6], ['head', X, .2]]), 'elle_tourne': ('statuef', bas + assis + [['upperarm01_L', X, -.6], ['lowerarm01_L', X, -.85], ['upperarm01_R', X, -.45], ['lowerarm01_R', X, -.6], ['neck01', Y, -.6], ['head', Y, -.85]]),
 'elle_prie': ('statuef', bas + genoux + [['spine03', X, .3], ['neck01', X, .4], ['upperarm01_L', X, -.8], ['upperarm01_R', X, -.8], ['lowerarm01_L', X, -1.3], ['lowerarm01_R', X, -1.3], ['lowerarm01_L', Y, -.6], ['lowerarm01_R', Y, .6]]), 'elle_cache': ('statuef', bas + [['spine03', X, .3], ['neck01', X, .35], ['upperarm01_L', X, -1.2], ['upperarm01_R', X, -1.2], ['lowerarm01_L', X, -1.5], ['lowerarm01_R', X, -1.5], ['lowerarm01_L', Y, -.45], ['lowerarm01_R', Y, .45]]), 'elle': ('statuef', bas),
}
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.on('pageerror', lambda e: print('[erreur]', e)); g.set_content('<p>'); g.add_script_tag(path=JS); R = {}
    for m in {v[0] for v in P.values()}: g.evaluate("async ([n,b])=>{(window.M??={})[n]=b}", [m, base64.b64encode(open(f'{D}/{m}.glb', 'rb').read()).decode()])
    for n, (m, pose) in P.items():
        R[n] = g.evaluate("""async ([m,pose])=>{const T=TT,o=await charger(M[m]);o.updateMatrixWorld(true);for(const [n,a,k] of pose){const b=o.getObjectByName(n);const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(...a),k),w=new T.Quaternion();b.parent.getWorldQuaternion(w);b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w));o.updateMatrixWorld(true)}
          const V=[],F=[],v=new T.Vector3();let s=0;o.traverse(q=>{if(!q.isMesh)return;const G=q.geometry,P=G.attributes.position,I=G.index;if(q.isSkinnedMesh)q.skeleton.update();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(q.isSkinnedMesh)q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld);V.push(+v.x.toFixed(5),+v.y.toFixed(5),+v.z.toFixed(5))}for(let i=0;i<I.count;i++)F.push(I.getX(i)+s);s+=P.count});return [V,F]}""", [m, pose])
    b.close()
tete, corps, k = {}, b'', 0
for n, (V, F) in R.items():
    V = np.array(V).reshape(-1, 3); F = np.array(F).reshape(-1, 3); T = trimesh.Trimesh(V, F, process=False); T.merge_vertices(digits_vertex=5); T.update_faces(T.nondegenerate_faces()); V, F = T.vertices, T.faces; y = V[:, 1].min(); V = V - [0, y, 0]
    v, f = fs.simplify(V.astype(np.float32), F.astype(np.int32), target_count=6400, agg=5); T = trimesh.Trimesh(v, f, process=False); T.remove_unreferenced_vertices(); v, f = np.array(T.vertices), np.array(T.faces); mi, ma = v.min(0), v.max(0); q = np.round((v - mi) / (ma - mi) * 65535).astype('<u2').tobytes(); q += b'\0' * (-len(q) % 4); i = f.astype('<u2').tobytes(); i += b'\0' * (-len(i) % 4)
    tete[n] = {'o': k, 'n': len(v), 'f': len(f) * 3, 'min': mi.round(4).tolist(), 'max': ma.round(4).tolist()}; corps += q + i; k += len(q) + len(i); print(n, len(v), len(f), mi.round(2), ma.round(2))
h = json.dumps(tete).encode(); h += b' ' * (-len(h) % 4); open('modeles/statues.bin', 'wb').write(struct.pack('<I', len(h)) + h + corps); print(len(corps))
# de loin : les mêmes, six fois plus légères (nom suivi de ~)
def alleger(chemin='modeles/statues.bin', cible=1000):
    b = open(chemin, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; T = {k: v for k, v in json.loads(b[4:4 + n]).items() if '~' not in k}; c = b[4 + n:]; fin = max(h['o'] + (h['n'] * 6 + 3) // 4 * 4 + (h['f'] * 2 + 3) // 4 * 4 for h in T.values()); c = c[:fin]
    for k in ['garde', 'marche', 'leve', 'agenouille', 'tend', 'recule']:
        h = T[k]; o = h['o']; m, M = np.array(h['min']), np.array(h['max']); v = np.frombuffer(c, '<u2', h['n'] * 3, o).reshape(-1, 3) / 65535 * (M - m) + m; f = np.frombuffer(c, '<u2', h['f'], o + (h['n'] * 6 + 3) // 4 * 4).reshape(-1, 3)
        v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=cible, agg=6); mi, ma = v.min(0), v.max(0); q = np.round((v - mi) / (ma - mi) * 65535).astype('<u2').tobytes(); q += b'\0' * (-len(q) % 4); i = f.astype('<u2').tobytes(); i += b'\0' * (-len(i) % 4); T[k + '~'] = {'o': len(c), 'n': len(v), 'f': len(f) * 3, 'min': mi.round(4).tolist(), 'max': ma.round(4).tolist()}; c += q + i; print(k, len(f))
    e = json.dumps(T).encode(); e += b' ' * (-len(e) % 4); open(chemin, 'wb').write(struct.pack('<I', len(e)) + e + c); print(len(c))
alleger()
