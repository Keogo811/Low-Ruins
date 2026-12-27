"""Ajoute des statues à modeles/statues.bin : soldats, civils, couples, saints, corps brisés. Se lance après outils/statues.py.
Usage : python3 outils/statues2.py <dossier modeles de Ruins Wrath> <chargeur.js>"""
import base64, json, struct, sys
import numpy as np, trimesh, fast_simplification as fs
from playwright.sync_api import sync_playwright
D, JS = sys.argv[1], sys.argv[2]; X, Y, Z = [1, 0, 0], [0, 1, 0], [0, 0, 1]; r = np.random.default_rng(4)
def g(o, a, k): return [f'{o}_L', a, k]
def d(o, a, k): return [f'{o}_R', a, k]
def deux(o, a, k): return [g(o, a, k), d(o, a, k)]
bas = [g('upperarm01', Z, -.78), d('upperarm01', Z, .78)]; genoux = deux('upperleg01', X, -.12) + deux('lowerleg01', X, 1.72) + deux('foot', X, .7)
visage = [g('upperarm01', Z, -.5), d('upperarm01', Z, .5), *deux('upperarm01', X, -1.0), *deux('lowerarm01', X, -1.75), g('lowerarm01', Z, .35), d('lowerarm01', Z, -.35)]
SANS = ('bois', 'fer')
P = {
 # nom : (modèle, pose, matières écartées, taille visée)
 'assis': ('soldat', bas + [*deux('upperleg01', X, -1.42), g('lowerleg01', X, .55), d('lowerleg01', X, 1.15), ['spine03', X, -.05], ['neck01', X, .35], ['head', X, .3], g('upperarm01', X, -.35), d('upperarm01', X, -.55), d('lowerarm01', X, -.7)], SANS, 6000),
 'yeux': ('soldat', visage + [['spine03', X, .25], ['neck01', X, .3], g('upperleg01', X, -.25), g('lowerleg01', X, .3)], SANS, 6000),
 'rampe': ('soldat', [['root', X, 1.42], g('upperarm01', X, -2.5), d('upperarm01', X, -1.9), d('lowerarm01', X, -.9), ['neck01', X, -.55], ['head', X, -.4], g('upperleg01', X, -.3), g('lowerleg01', X, .5), d('upperleg01', X, .1), *deux('foot', X, .9)], SANS, 6000),
 'crie': ('soldat', [g('upperarm01', Z, .2), d('upperarm01', Z, -.2), *deux('upperarm01', X, -.5), *deux('lowerarm01', X, -.6), ['spine03', X, -.35], ['neck01', X, -.35], ['head', X, -.35], g('upperleg01', X, -.35), g('lowerleg01', X, .6)], SANS, 6000),
 'pendant': ('soldat', [['root', X, 1.5], ['spine03', X, .75], ['spine01', X, .5], ['neck01', X, .4], *deux('upperarm01', X, -.6), *deux('upperleg01', X, -.75), *deux('lowerleg01', X, .3)], SANS, 4000),
 'charge': ('soldat', bas + [d('upperarm01', X, -.9), d('lowerarm01', X, -1.4), g('upperarm01', X, -.2), ['spine03', X, .22], ['neck01', X, .1], g('upperleg01', X, -.4), g('lowerleg01', X, .3), d('upperleg01', X, .3), d('lowerleg01', X, .4)], SANS, 5000),
 'court': ('statue', bas + [g('upperleg01', X, -1.0), g('lowerleg01', X, 1.0), d('upperleg01', X, .55), d('lowerleg01', X, .8), ['spine03', X, .2], g('upperarm01', X, .7), g('lowerarm01', X, -1.2), d('upperarm01', X, -.9), d('lowerarm01', X, -1.2), ['head', Y, .7]], (), 5600),
 'elle_court': ('statuef', bas + [g('upperleg01', X, -.7), g('lowerleg01', X, .8), d('upperleg01', X, .45), d('lowerleg01', X, .7), ['spine03', X, .2], g('upperarm01', X, -1.1), d('upperarm01', X, .5), d('lowerarm01', X, -1.0), ['head', Y, -.8]], (), 5600),
 'supplie': ('statue', genoux + [['spine03', X, -.2], ['neck01', X, -.3], ['head', X, -.3], *deux('upperarm01', X, -2.1), g('upperarm01', Z, -.3), d('upperarm01', Z, .3), *deux('lowerarm01', X, -.4)], (), 5600),
 'couche': ('statue', [['root', X, -1.55], *bas, d('upperarm01', X, -.6), d('lowerarm01', X, -1.2), ['head', Y, .5], g('upperleg01', X, -.35), g('lowerleg01', X, .6)], (), 5200),
 'tombe': ('statue', [['root', X, -1.25], *deux('upperarm01', X, -1.7), g('lowerarm01', X, -.5), d('lowerarm01', X, -.3), ['neck01', X, .5], *deux('upperleg01', X, -.9), g('lowerleg01', X, 1.3), d('lowerleg01', X, .6)], (), 5200),
 'cavalier': ('statue', [g('upperarm01', X, -.5), g('upperarm01', Z, -.05), g('lowerarm01', X, -.5), d('upperarm01', X, -.75), d('upperarm01', Z, .25), d('lowerarm01', Y, -.7), d('lowerarm01', X, -.7), ['head', Y, -.35], g('upperleg01', X, -.25), g('lowerleg01', X, .2)], (), 5200),
 'cavaliere': ('statuef', [d('upperarm01', X, -.5), d('upperarm01', Z, .05), d('lowerarm01', X, -.5), g('upperarm01', X, -1.1), g('lowerarm01', X, -.6), ['head', Y, .5], ['neck01', X, -.2], ['spine03', X, -.12]], (), 5200),
 'mere': ('statuef', bas + [*deux('upperarm01', X, -.75), *deux('lowerarm01', X, -1.0), g('lowerarm01', Y, -.5), d('lowerarm01', Y, .5), ['spine03', X, .3], ['neck01', X, .45], ['head', X, .15]], (), 5200),
 'enfant': ('statue', bas + [*deux('upperarm01', X, -1.0), *deux('lowerarm01', X, -.6), ['head', X, .3]], (), 3000),
 'gisant': ('soldat', [*bas, *deux('lowerarm01', X, -1.75), g('lowerarm01', Y, -.75), d('lowerarm01', Y, .75), *deux('foot', X, .5), ['root', X, -1.571]], SANS, 6000),
 'madone': ('voilee', [], ('or', 'noir', 'blanc'), 14000),
 'ange': ('victoire', [], ('coque', 'fer', 'bois', 'feu', 'ivoire', 'noir', 'or'), 13000),
}
with sync_playwright() as p:
    b = p.chromium.launch(); q = b.new_page(); q.on('pageerror', lambda e: print('[erreur]', e)); q.set_content('<p>'); q.add_script_tag(path=JS); R = {}
    for m in {v[0] for v in P.values()}: q.evaluate("async ([n,b])=>{(window.M??={})[n]=b}", [m, base64.b64encode(open(f'{D}/{m}.glb', 'rb').read()).decode()])
    for n, (m, pose, sans, _) in P.items():
        R[n] = q.evaluate("""async ([m,pose,sans])=>{const T=TT,o=await charger(M[m]);o.updateMatrixWorld(true);for(const [n,a,k] of pose){const b=o.getObjectByName(n);if(!b){console.log('os absent',n);continue}const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(...a),k),w=new T.Quaternion();b.parent.getWorldQuaternion(w);b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w));o.updateMatrixWorld(true)}
          const V=[],F=[],v=new T.Vector3();let s=0;o.traverse(q=>{if(!q.isMesh||sans.includes(q.material.name))return;const G=q.geometry,P=G.attributes.position,I=G.index;if(q.isSkinnedMesh)q.skeleton.update();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(q.isSkinnedMesh)q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld);V.push(+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4))}for(let i=0;i<I.count;i++)F.push(I.getX(i)+s);s+=P.count});return [V,F]}""", [m, pose, list(sans)]); print(n, len(R[n][1]) // 3)
    b.close()
def net(V, F):
    T = trimesh.Trimesh(np.array(V).reshape(-1, 3), np.array(F).reshape(-1, 3), process=False); T.merge_vertices(digits_vertex=4); T.update_faces(T.nondegenerate_faces()); T.remove_unreferenced_vertices(); return T
def leger(T, k): v, f = fs.simplify(T.vertices.astype(np.float32), T.faces.astype(np.int32), target_count=k, agg=5) if len(T.faces) > k else (T.vertices, T.faces); return trimesh.Trimesh(v, f, process=False)
def poser(T, x=0, y=0, z=0, ry=0, e=1, rx=0, sol=True):
    T = T.copy(); T.apply_scale(e); T.apply_transform(trimesh.transformations.euler_matrix(rx, ry, 0, 'rxyz'))
    if sol: T.apply_translation([0, -T.vertices[:, 1].min(), 0])
    T.apply_translation([x, y, z]); return T
def roches(c, n, R, h=.05): return [trimesh.creation.icosphere(1, h * r.uniform(.5, 1.5)).apply_transform(trimesh.transformations.compose_matrix(scale=[r.uniform(.8, 1.4), r.uniform(.5, 1), r.uniform(.8, 1.3)], angles=r.uniform(0, 6, 3), translate=np.array(c) + [r.uniform(-1, 1) * R, r.uniform(-.4, .6) * h, r.uniform(-1, 1) * R])) for _ in range(n)]
def casser(T, garde):
    c = T.vertices[T.faces].mean(1); T = T.copy(); T.update_faces(garde(c + .035 * np.sin(c[:, [1, 2, 0]] * 31 + 1))); T.remove_unreferenced_vertices(); return T
S = {n: leger(net(*R[n]), P[n][3]) for n in P}; deja = {}
S['ange'] = casser(S['ange'], lambda c: (c[:, 1] > S['ange'].vertices[:, 1].min() + .62) | ((np.hypot(c[:, 0], c[:, 2]) < .55) & (c[:, 1] > S['ange'].vertices[:, 1].min() + .12)))
b = open('modeles/statues.bin', 'rb').read(); n0 = struct.unpack('<I', b[:4])[0]; T0 = json.loads(b[4:4 + n0]); corps = b[4 + n0:]
def lire(k): h = T0[k]; o = h['o']; m, M = np.array(h['min']), np.array(h['max']); v = np.frombuffer(corps, '<u2', h['n'] * 3, o).reshape(-1, 3) / 65535 * (M - m) + m; f = np.frombuffer(corps, '<u2', h['f'], o + (h['n'] * 6 + 3) // 4 * 4).reshape(-1, 3); return trimesh.Trimesh(v, f.astype(int), process=False)
N = ['garde', 'marche', 'leve', 'agenouille', 'tend', 'recule', 'mange', 'tourne', 'prie', 'debout', 'elle_mange', 'elle_tourne', 'elle_prie', 'elle_cache', 'elle']; A = {k: lire(k) for k in N}; J = trimesh.util.concatenate
O = {k: v for k, v in A.items()}
for k in ('assis', 'yeux', 'rampe', 'crie', 'court', 'elle_court', 'supplie', 'couche', 'tombe', 'gisant', 'madone', 'ange'): O[k] = poser(S[k])
O['porteur'] = J([poser(S['charge']), poser(S['pendant'], .06, 1.28, .04, 1.35, .96)])
O['valse'] = J([poser(S['cavalier'], 0, 0, -.27), poser(S['cavaliere'], .02, 0, .27, np.pi, .97)])
O['mere'] = J([poser(S['mere']), poser(S['enfant'], 0, 0, .36, np.pi, .62)])
O['decapite'] = J([casser(A['garde'], lambda c: ~((c[:, 1] > 1.6) & (np.hypot(c[:, 0], c[:, 2]) < .3))), *roches([0, 1.6, 0], 7, .05, .045)])
O['brise'] = J([casser(A['marche'], lambda c: c[:, 1] < 1.12 + .22 * c[:, 0]), *roches([0, 1.1, 0], 16, .13, .07), *roches([.3, .04, .5], 12, .45, .07)])
O['manchot'] = J([casser(A['debout'], lambda c: ~((c[:, 0] > .23) & (c[:, 1] > .8)) & ~((c[:, 0] < -.24) & (c[:, 1] < 1.15) & (c[:, 1] > .6))), *roches([.25, 1.42, 0], 5, .03, .04)])
O['tete_vide'] = J([casser(A['elle'], lambda c: ~((c[:, 1] > 1.66) & (c[:, 2] > -.02))), *roches([0, 1.68, .02], 6, .04, .035)])
for k, c in [('garde', 1000), ('marche', 1000), ('leve', 1000), ('agenouille', 1000), ('tend', 1000), ('recule', 1000), ('yeux', 1000), ('rampe', 1000), ('crie', 1000), ('decapite', 1000), ('brise', 900), ('porteur', 1700)]: O[k + '~'] = leger(O[k], c)
tete, corps2 = {}, b''
for k, T in O.items():
    v, f = np.array(T.vertices), np.array(T.faces); mi, ma = v.min(0), v.max(0); q = np.round((v - mi) / (ma - mi + 1e-9) * 65535).astype('<u2').tobytes(); q += b'\0' * (-len(q) % 4); i = f.astype('<u2').tobytes(); i += b'\0' * (-len(i) % 4); assert len(v) < 65536
    tete[k] = {'o': len(corps2), 'n': len(v), 'f': len(f) * 3, 'min': mi.round(4).tolist(), 'max': ma.round(4).tolist()}; corps2 += q + i
h = json.dumps(tete).encode(); h += b' ' * (-len(h) % 4); open('modeles/statues.bin', 'wb').write(struct.pack('<I', len(h)) + h + corps2); print(len(corps2), len(O))
