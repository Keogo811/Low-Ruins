"""Sculpte le Serein : un corps de goudron, trop grand, et le beau visage d'une statue posé sur une bouche ouverte.
Usage : python3 outils/serein.py /tmp/statue.json (maillage de la statue de Ruins Wrath, le visage seul est repris)"""
import json, struct, sys, zlib
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
import fast_simplification as fs
r = np.random.default_rng(3); A = lambda *p: np.array(p, float)
# ---------------------------------------------------------------- le squelette : nom, parent, début, fin
OS = [('bassin', -1, A(0, 1.10, 0), A(0, 1.24, -.01)), ('taille', 0, A(0, 1.24, -.01), A(0, 1.46, -.045)), ('torse', 1, A(0, 1.46, -.045), A(0, 1.80, -.06)), ('cou', 2, A(0, 1.80, -.05), A(0, 2.0, .05)), ('tete', 3, A(0, 2.0, .05), A(0, 2.2, .09)), ('machoire', 4, A(0, 2.02, .06), A(0, 1.80, .17))]
for i, s in enumerate((-1, 1)):
    n = len(OS); c = 'GD'[i]
    OS += [(f'epaule{c}', 2, A(s * .05, 1.80, -.05), A(s * .20, 1.79, -.05)), (f'bras{c}', n, A(s * .20, 1.79, -.05), A(s * .37, 1.36, -.03)), (f'avant{c}', n + 1, A(s * .37, 1.36, -.03), A(s * .50, .91, .05)), (f'main{c}', n + 2, A(s * .50, .91, .05), A(s * .525, .80, .075)),
           (f'doigts{c}', n + 3, A(s * .525, .80, .075), A(s * .54, .66, .10)), (f'griffes{c}', n + 4, A(s * .54, .66, .10), A(s * .545, .52, .10)),
           (f'cuisse{c}', 0, A(s * .095, 1.08, 0), A(s * .13, .60, .045)), (f'jambe{c}', n + 6, A(s * .13, .60, .045), A(s * .13, .11, -.03)), (f'pied{c}', n + 7, A(s * .13, .11, -.03), A(s * .145, .03, .17))]
# ---------------------------------------------------------------- la chair : des formes fondues ensemble
PAS = .0065; lo, hi = A(-.68, -.02, -.32), A(.68, 2.26, .36); g = [np.arange(lo[i], hi[i], PAS, dtype=np.float32) for i in range(3)]; X, Y, Z = np.meshgrid(*g, indexing='ij'); D = np.full(X.shape, 1., np.float32)
def zone(a, b, m): return tuple(slice(max(0, int((min(a[i], b[i]) - m - lo[i]) / PAS)), int((max(a[i], b[i]) + m - lo[i]) / PAS) + 2) for i in range(3))
def fondre(q, d, k):
    e = D[q]; h = np.clip(.5 + .5 * (e - d) / k, 0, 1); D[q] = e * (1 - h) + d * h - k * h * (1 - h)
def os_(a, b, r0, r1, k=.03, ventre=0):
    """Un membre : plus gros aux bouts, creux entre."""
    a, b = np.asarray(a, float), np.asarray(b, float); q = zone(a, b, max(r0, r1) + .09); v = b - a; t = np.clip(((X[q] - a[0]) * v[0] + (Y[q] - a[1]) * v[1] + (Z[q] - a[2]) * v[2]) / (v @ v), 0, 1); R = r0 + (r1 - r0) * t + ventre * np.sin(np.pi * t)
    fondre(q, np.sqrt((X[q] - a[0] - v[0] * t) ** 2 + (Y[q] - a[1] - v[1] * t) ** 2 + (Z[q] - a[2] - v[2] * t) ** 2) - R, k)
def boule(c, s, k=.03, creuse=False):
    c, s = A(*c), A(*s); q = zone(c, c, s.max() + .09); d = (np.sqrt(((X[q] - c[0]) / s[0]) ** 2 + ((Y[q] - c[1]) / s[1]) ** 2 + ((Z[q] - c[2]) / s[2]) ** 2) - 1) * s.min()
    if creuse: e = D[q]; h = np.clip(.5 - .5 * (e + d) / k, 0, 1); D[q] = e * (1 - h) - d * h + k * h * (1 - h)
    else: fondre(q, d, k)
boule((0, 1.65, -.05), (.135, .20, .095), .04); boule((0, 1.76, -.06), (.17, .075, .08), .05); os_((0, 1.50, -.06), (0, 1.16, -.03), .05, .055, .05, -.012); boule((0, 1.12, -.005), (.115, .075, .07), .04); boule((0, 1.36, .03), (.075, .10, .05), .03, True)
for s in (-1, 1): os_((s * .115, 1.17, .03), (s * .035, 1.06, .055), .017, .012, .015); boule((s * .1, 1.19, .0), (.035, .02, .045), .02)
for i in range(9): # les côtes, qu'on pourrait compter
    y = 1.79 - i * .042; w = .137 * np.sqrt(max(.05, 1 - ((y - 1.64) / .24) ** 2)); l = [A(np.sin(a) * w * 1.03, y - .05 * np.cos(a) - .01, -.05 + np.cos(a) * w * .74) for a in np.linspace(.22, 2.75, 8)]
    for s in (-1, 1):
        for p, q in zip(l, l[1:]): os_(p * A(s, 1, 1), q * A(s, 1, 1), .0085, .0085, .012)
for i in range(17): y = 1.12 + i * .045; z = np.interp(y, [1.1, 1.3, 1.5, 1.7, 1.85], [-.065, -.095, -.125, -.155, -.12]); boule((0, y, z), (.014, .013, .022), .012) # l'échine
os_((0, 1.80, -.07), (0, 1.99, .035), .042, .036, .03); boule((0, 2.075, .055), (.078, .105, .092), .03)
for s in (-1, 1): os_((s * .022, 1.80, -.0), (s * .045, 1.99, .07), .009, .008, .012); os_((s * .05, 1.81, .015), (s * .19, 1.81, -.03), .012, .014, .016)
# la bouche descend jusqu'à la gorge
for s in (-1, 1): os_((s * .068, 2.03, .075), (s * .052, 1.88, .115), .014, .012, .012); os_((s * .052, 1.88, .115), (s * .018, 1.80, .168), .012, .014, .012)
os_((-.02, 1.80, .168), (.02, 1.80, .168), .015, .015, .012); boule((0, 1.945, .13), (.043, .115, .085), .012, True); boule((0, 1.92, .07), (.03, .08, .06), .012, True)
for i in range(7): s = (-1) ** i; x = .012 + .006 * i; os_((s * x * 1.5, 2.035 - .004 * i, .125 - .004 * i), (s * x, 1.86 + .012 * i, .135 - .008 * i), .0026, .0022, .006) # des fils de peau
for i, s in enumerate((-1, 1)):
    _, _, a, b = OS[7 + i * 9]; os_(a, b, .038, .021, .035, .004); boule(a, (.045, .045, .042), .03); boule(b, (.029, .034, .03), .02); _, _, b, c = OS[8 + i * 9]; os_(b + A(0, -.02, 0), c, .029, .016, .02, .004); os_(b + A(s * .012, -.05, -.008), c + A(s * .012, .02, -.005), .01, .009, .01); boule(c, (.021, .026, .017), .015)
    h = c + A(s * .012, -.06, .015); boule(h, (.017, .058, .036), .015)
    for j in range(4): # quatre doigts, bien trop longs
        z = -.03 + j * .021; p = [h + A(0, -.04, z), h + A(s * .012, -.135 - .01 * (j in (1, 2)), z * 1.35 + .012), h + A(s * .010, -.235 - .02 * (j in (1, 2)), z * 1.6 + .022), h + A(-s * .006, -.325 - .03 * (j in (1, 2)), z * 1.7 + .012)]
        for k in range(3): os_(p[k], p[k + 1], [.0098, .0088, .0078][k], [.0088, .0078, .0032][k], .008); boule(p[k + 1], (.0105 - k * .001,) * 3, .006) if k < 2 else None
    os_(h + A(-s * .004, .0, .03), h + A(-s * .012, -.09, .075), .0095, .0085, .01); os_(h + A(-s * .012, -.09, .075), h + A(-s * .016, -.17, .085), .0085, .0035, .008)
    _, _, a, b = OS[12 + i * 9]; os_(a, b, .058, .032, .045, -.004); boule(b + A(0, 0, .008), (.036, .042, .038), .02); _, _, b, c = OS[13 + i * 9]; os_(b, c, .031, .02, .02, .006); os_(b + A(0, -.05, .02), c + A(0, .04, .012), .011, .008, .012); boule(c, (.025, .024, .03), .015); _, _, c, d = OS[14 + i * 9]; os_(c + A(0, -.045, 0), d + A(0, .005, -.03), .026, .02, .025)
    for j in range(4): os_(d + A((j - 1.5) * .019, .002, -.045), d + A((j - 1.5) * .026, -.012, .02), .010, .006, .008)
# la peau : tirée en longueur, comme quelque chose qui a coulé puis séché
def bruit(px, py, pz, gr): t = np.random.default_rng(gr).random((32, 32, 32)); return map_coordinates(t, [px % 32, py % 32, pz % 32], order=1, mode='grid-wrap')
m = np.abs(D) < .03; x, y, z = X[m], Y[m], Z[m]; D[m] += .006 * (bruit(x * 60, y * 9, z * 60, 1) - .5) + .0045 * (bruit(x * 130, y * 22, z * 130, 2) - .5) + .010 * (bruit(x * 14, y * 7, z * 14, 3) - .5)
V, F, _, _ = marching_cubes(D, 0, spacing=(PAS,) * 3); V = V + lo; print('brut', len(V), len(F))
import trimesh; T = trimesh.Trimesh(V, F, process=False); C = T.split(only_watertight=False); T = trimesh.util.concatenate([c for c in C if len(c.faces) > 400]); V, F = fs.simplify(T.vertices.astype(np.float32), T.faces.astype(np.int32), target_count=30000, agg=4); F = F[:, ::-1] if trimesh.Trimesh(V, F).volume < 0 else F; print('chair', len(V), len(F))
# ---------------------------------------------------------------- le visage de la statue, brisé sous la lèvre du haut
q = json.load(open(sys.argv[1]))[0]; P = np.array(q['pos']).reshape(-1, 3); w = np.array(q['w']); I = np.array(q['idx']).reshape(-1, 3); c = P[I].mean(1); bord = 1.7085 + .012 * np.sin(c[:, 0] * 90) + .008 * np.sin(c[:, 0] * 210 + 1); garde = (w[I].min(1) > .55) & (c[:, 1] > bord) & (c[:, 2] > .055 + .02 * np.sin(c[:, 1] * 70) + .55 * np.maximum(0, c[:, 1] - 1.82)) & (np.abs(c[:, 0]) < .0765)
cle = np.round(P * 5000).astype(int); _, prem, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True); I = prem[inv.ravel()][I]; I = I[garde]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; u, k = np.unique(I, return_inverse=True); MV = P[u]; MF = k.reshape(-1, 3); MV = (MV - A(0, 1.76, .06)) * A(1.06, 1.12, 1.05) + A(0, 2.085, .098); n = len(MV); dos = (MV - A(0, 2.09, 0)) * A(.93, .95, 1) + A(0, 2.09, -.016); E = np.sort(np.concatenate([MF[:, [0, 1]], MF[:, [1, 2]], MF[:, [2, 0]]]), 1); eu, cnt = np.unique(E, axis=0, return_counts=True); libre = set(map(tuple, eu[cnt == 1])); L = []
for f in MF:
    for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
        if (min(a, b), max(a, b)) in libre: L += [(b, a, a + n), (b, a + n, b + n)]
MV = np.concatenate([MV, dos]); MF = np.concatenate([MF, MF[:, ::-1] + n, np.array(L)]); print('visage', len(MV), len(MF), MV.min(0), MV.max(0))
# les dents : en haut contre le masque, en bas sur la mâchoire
DV, DF, DB = [], [], []
def dent(p, d, l, e, os): p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); a = np.cross(d, A(0, 0, 1)); a /= np.linalg.norm(a); b = np.cross(d, a); k = sum(map(len, DV)); DV.append(np.array([p + (a * np.cos(t) + b * np.sin(t)) * e for t in np.arange(5) * 1.2566] + [p + d * l])); DF.extend([(k + i, k + (i + 1) % 5, k + 5) for i in range(5)]); DB.extend([os] * 6)
for i in range(11): t = (i - 5) / 5; dent((t * .042, 2.03 - .004 * r.random(), .152 - .05 * t * t), (t * .1, -1, .05), .02 + .014 * r.random() + .012 * (abs(i - 5) == 3), .0046, 4)
for i in range(10): t = (i - 4.5) / 4.5; dent((t * .04, 1.812 + .07 * t * t, .168 - .045 * t * t), (-t * .15, 1, -.15), .018 + .016 * r.random(), .0044, 5)
DV = np.concatenate(DV); DF = np.array(DF)
# ---------------------------------------------------------------- à quel os tient chaque point
def poids(V):
    W = np.zeros((len(V), len(OS)))
    for i, (_, _, a, b) in enumerate(OS): v = b - a; t = np.clip(((V - a) @ v) / (v @ v), 0, 1); W[:, i] = 1 / (np.linalg.norm(V - a - t[:, None] * v, axis=1) + .004) ** 5
    W[:, 5] *= np.where((V[:, 1] < 2.0) & (V[:, 2] > .085), 60, .02); W[:, 3] *= np.where((V[:, 2] > .1) & (V[:, 1] < 1.95), .05, 1); return W
def quatre(W): j = np.argsort(-W, 1)[:, :4]; p = np.take_along_axis(W, j, 1); p /= p.sum(1, keepdims=True); p = np.round(p * 255).astype(int); p[:, 0] += 255 - p.sum(1); return j.astype(np.uint8), p.astype(np.uint8)
J, W = quatre(poids(V)); seul = lambda n, o: (np.tile([o, 0, 0, 0], (n, 1)).astype(np.uint8), np.tile([255, 0, 0, 0], (n, 1)).astype(np.uint8)); J2, W2 = seul(len(MV), 4); J3, W3 = seul(len(DV), 0); J3[:, 0] = DB
AV = np.concatenate([V, MV, DV]); groupes = [len(F) * 3, len(MF) * 3, len(DF) * 3]; AF = np.concatenate([F, MF + len(V), DF + len(V) + len(MV)]); mi, ma = AV.min(0), AV.max(0); Q = np.round((AV - mi) / (ma - mi) * 65535).astype('<u2')
tete = json.dumps({'os': [[n, p, *map(lambda v: round(float(v), 4), a)] for n, p, a, b in OS], 'n': len(AV), 'f': len(AF) * 3, 'groupes': groupes, 'min': mi.tolist(), 'max': ma.tolist()}).encode(); tete += b' ' * (-len(tete) % 4)
corps = Q.tobytes() + b'\0' * (-Q.nbytes % 4) + np.concatenate([J]).tobytes() + W.tobytes()[:0]; J = np.concatenate([J, J2, J3]); W = np.concatenate([W, W2, W3]); corps = Q.tobytes() + b'\0' * (-Q.nbytes % 4) + J.tobytes() + W.tobytes() + AF.astype('<u2' if len(AV) < 65536 else '<u4').tobytes()
o = struct.pack('<I', len(tete)) + tete + corps; open('modeles/serein.bin', 'wb').write(o); print('octets', len(o), 'compressé', len(zlib.compress(o, 9)), 'points', len(AV))
