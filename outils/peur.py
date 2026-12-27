"""Monte les sons de l'arc I : peu de sons, chacun travaillé. Prises CC0 superposées, ralenties, passées dans une gorge ou une église.
Sources et licences : sons/SOURCES.md. Usage : python3 outils/peur.py <dossier des prises wav 44,1 kHz>"""
import json, subprocess, sys, glob
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve, iirpeak, lfilter
from fractions import Fraction
SR = 44100; D = sys.argv[1]; r = np.random.default_rng(11); u = r.uniform
def lire(n):
    f = glob.glob(f'{D}/{n}-*.wav')[0]; x = wavfile.read(f)[1].astype(float); x = x if x.ndim == 1 else x.mean(1); return x / (np.abs(x).max() + 1)
def fondu(x, a=.005, b=.04):
    x = x.copy(); m = min(int(a * SR), len(x) // 3); q = min(int(b * SR), len(x) // 3); x[:m] *= np.linspace(0, 1, m); x[-q:] *= np.linspace(1, 0, q) ** 1.5; return x
def c(n, t=0, d=None, v=1, g=1, inv=False, a=.005, b=.05):
    """Un extrait : prise, début, durée lue, vitesse, crête."""
    x = lire(n)[int(t * SR):]; x = x[:int(d * SR)] if d else x
    if v != 1: f = Fraction(1 / v).limit_denominator(80); x = resample_poly(x, f.numerator, f.denominator)
    x = fondu(x, a, b); x = x[::-1] if inv else x; return x / (np.abs(x).max() + 1e-9) * g
def etire(x, k, w=.09):
    """Allonge sans changer la hauteur, par petits grains qui se chevauchent au hasard : tout devient nappe."""
    n = int(w * SR); f = np.hanning(n); o = np.zeros(int(len(x) * k) + n); p = 0
    while p < len(o) - n: i = int(p / k + u(-.03, .03) * SR); i = max(0, min(len(x) - n - 1, i)); o[p:p + n] += x[i:i + n] * f; p += n // 4
    return o / (np.abs(o).max() + 1e-9)
def bas(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def haut(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def bande(x, a, b): return bas(haut(x, a), b)
def gorge(x, F=((420, 5, 1), (980, 7, .8), (2300, 9, .45)), sec=.18):
    """Une bouche autour du son : trois résonances, comme une voyelle."""
    o = x * sec
    for f, q, g in F: b, a = iirpeak(f, q, fs=SR); o = o + lfilter(b, a, x) * g
    return o / (np.abs(o).max() + 1e-9)
def sature(x, k=3): return np.tanh(x * k) / np.tanh(k)
def grave(f0, f1, d, g=1): t = np.arange(int(d * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t * 6 / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2 / d) * g
def salle(d, clair=4200, pre=.012, dens=1.0):
    n = int(d * SR); t = np.arange(n) / SR; x = r.normal(size=n) * np.exp(-t * 6.9 / d); y = np.zeros(n); m = 6
    for k in range(m): a, b = k * n // m, (k + 1) * n // m; y[a:b] += bas(x, clair / (1 + k * .8))[a:b] # les aigus meurent d'abord
    e = np.zeros(int(pre * SR)); y = np.concatenate([e, y * dens])
    for q in range(7): i = int(u(.006, .07) * SR); y[i] += u(.8, 2.2) * r.choice([-1, 1]) * 3
    return y / np.sqrt((y ** 2).sum())
NEF, COULOIR, LOIN = salle(3.6, 3600), salle(1.1, 5200), salle(5.5, 1300, .05)
def dans(x, ri, m=.35, queue=1.0):
    y = fftconvolve(x, ri)[:len(x) + int(len(ri) * queue)]; y = y / (np.abs(y).max() + 1e-9) * np.abs(x).max(); o = y * m; o[:len(x)] += x * (1 - m * .5); return fondu(o, .001, .3)
def pose(*l, crete=.9, sat=1.1):
    n = max(int(t * SR) + len(x) for t, x in l); o = np.zeros(n)
    for t, x in l: i = max(0, int(t * SR)); o[i:i + len(x)] += x
    o = np.tanh(o * sat); return o / (np.abs(o).max() + 1e-9) * crete
def env(x, *p):
    """Volume par points (instant, valeur)."""
    t = np.arange(len(x)) / SR; return x * np.interp(t, [q[0] for q in p], [q[1] for q in p])
def boucle(x, d, f=1.2):
    """Coupe `d` secondes qui se rejoignent sans qu'on l'entende."""
    n, m = int(d * SR), int(f * SR); x = np.tile(x, int(np.ceil((n + m) / len(x)))) if len(x) < n + m else x; k = np.linspace(0, 1, m); o = x[:n].copy(); o[:m] = x[:m] * np.sqrt(k) + x[n:n + m] * np.sqrt(1 - k); return o / (np.abs(o).max() + 1e-9) * .8
def mele(*l): n = max(map(len, l)); return sum(np.resize(x, n) for x in l)
G = {}
def met(n, *v): G.setdefault(n, []).extend(v)

# ---------------------------------------------------------------- elle : jamais un cri de film, d'abord un râle
CRAQUE = [('3-103401-D', .1, .9), ('3-103401-B', 1.0, .9), ('3-103401-D', 1.6, .8), ('4-107117-A', 1.6, 1.1), ('3-103401-C', 2.2, .9)]
for i, (n, t, d) in enumerate(CRAQUE):
    x = c(n, t, d, v=[.4, .34, .46, .5, .38][i]); x = gorge(haut(x, 90), ((360 + 60 * i, 6, 1), (900 + 90 * i, 8, .8), (2100, 9, .5)), .1); s = c('5-261464-A', .1 + .3 * i, 1.6, v=.66, g=.22)
    met('rale', dans(pose((0, env(x, (0, .2), (.3, 1), (len(x) / SR, .15))), (.05, bas(s, 1800))), COULOIR, .3))
for t, v in [(0, .7), (2.3, .62), (.9, .78)]:
    a = c('5-261464-A', t, 1.9, v=v); b = c('5-232816-A', 1 + t * .5, 1.7, v=.6, g=.5); met('souffle', dans(pose((0, gorge(a, sec=.5)), (.1, bas(b, 900))), COULOIR, .2))
for n, t, d, v in [('3-146964-A', .05, 1.9, .5), ('3-146965-A', .05, 1.6, .46)]:
    m = c(n, t, d, v=v); p = c('3-233151-A', 0, 1.5, v=.52, g=.8); b = c('1-260640-B', 1.6, 1.1, v=.4, g=.5); asp = c('3-166125-A', 1.4, .8, v=.8, inv=True, g=.7)
    met('cri', dans(pose((0, asp), (.62, sature(gorge(m, ((620, 3, 1), (1500, 4, .9), (2900, 5, .7)), .5), 3.2)), (.62, sature(p, 2.5)), (.66, b), (.6, grave(95, 34, 1.4, .8)), sat=1.6), NEF, .3, .6))
for t, v in [(.75, .42), (3.2, .38)]: met('plainte', dans(bas(c('1-202111-A', t, 1.5, v=v), 1500), LOIN, .8, .8))
met('plainte', dans(bas(c('5-194899-B', .3, 1.2, v=.36), 1200), LOIN, .85, .8))
met('meurt', dans(pose((0, sature(gorge(c('4-133047-A', 1.4, .9, v=.4)), 2)), (.7, gorge(c('3-103401-D', .1, 1.3, v=.4))), (.2, bas(c('5-234145-A', 2, 1.6, v=.6, g=.6), 1500))), COULOIR, .35))
for t, v in [(.2, .5), (.7, .55), (1.2, .46), (2.0, .52)]: met('main', pose((0, bas(c('1-51147-A', t, .32, v=v), 3200)), (.01, bas(c('5-263501-A', t + 1, .2, v=.6, g=.4), 2500)), (0, grave(90, 50, .16, .5)))) # une paume nue sur la pierre
# ---------------------------------------------------------------- lui : la pierre qui marche
for i in range(4): met('pas13', dans(pose((0, grave(74, 30, .7)), (0, bas(c('5-251426-A', .9, .18, v=.5, g=.8), 900)), (.02, bas(c('5-263491-A', .1 + .6 * i, .4, v=.4, g=.7), 2600)), (.3, bas(c('5-263491-A', 1.4 + .3 * i, .5, v=.34, g=.3), 1900)), sat=1.5), NEF, .28, .5))
for t in (.7, 2.6, 0): met('masque', pose((0, bande(c('5-232816-A', t, 1.5, v=.74), 160, 1500)), (.02, c('3-147343-A', .02, .05, v=.6, g=.12)), (1.35, bande(c('5-233260-A', 3, 1.4, v=.7, g=.8), 120, 1000))))
met('tourne', dans(pose((0, bas(c('5-263491-A', .2, 1.0, v=.36), 2800)), (.2, gorge(c('3-103401-C', 1, .8, v=.36, g=.6)))), COULOIR, .3))
for a in (0, 1): met('frappe', dans(pose((0, bas(c('5-250026-A', .25 + a, .25, v=.6), 1700)), (0, grave(88, 32, .8)), (.01, c('2-133889-A', .3, .4, v=.6, g=.7)), sat=1.7), COULOIR, .3))
met('defonce', dans(pose((0, grave(110, 26, 1.4, 1.1)), (0, sature(c('2-118624-A', 0, .7, v=.6), 3)), (.03, c('5-51149-A', .4, .5, v=.6, g=.9)), (.1, c('3-103401-A', 1.9, .6, v=.8, g=.8)), (.16, c('1-223162-A', 0, .25, v=.8, g=.8)), (.35, c('1-155858-A', 3.9, .4, v=.7, g=.6)), (.55, c('4-198962-B', .4, .4, v=.7, g=.45)), sat=2.2), COULOIR, .35))
met('saisit', pose((0, grave(120, 30, .7, 1.1)), (0, bas(c('5-251426-A', 4.2, .3, v=.6), 2200)), (.02, bas(c('5-263491-A', .1, .7, v=.5, g=.9), 4000)), (.12, c('3-103401-D', 0, .5, v=.6, g=.7)), sat=2))
# ---------------------------------------------------------------- les coups au cœur : une aspiration, un trou, puis le métal
def choc(k):
    m = c('3-208820-A', .3 + k, 1.6, v=.72, inv=False); f = c('1-116765-A', 1.6, 1.2, v=1.5, g=.35); v = c('3-203371-A', 0, .9, v=.5, g=.6, inv=True, a=.2, b=.001)
    return dans(pose((0, env(v, (0, 0), (.9, .5), (1.75, 1))), (1.84, env(sature(gorge(m, ((740, 4, 1), (1560, 5, 1), (3300, 6, .8)), .4), 3), (0, 1), (.2, .8), (2.15, 0))), (1.84, env(haut(f, 700), (0, 1), (.7, 0))), (1.84, grave(130, 24, 1.8, 1.2)), (1.86, env(c('5-133989-A', 0, .9, v=.33, g=.4), (0, 1), (2.6, 0))), sat=2), NEF, .35, .8)
met('sursaut', choc(0), choc(1.4)); met('coup', *[choc(k)[int(1.83 * SR):] for k in (.7, 2.0)])
for k in (0, 1): m = c('3-208820-A', .8 + k * 1.7, 1.3, v=.6); met('frisson', dans(pose((0, env(haut(m, 300), (0, .1), (.5, 1), (2.1, 0))), (0, bas(c('1-48298-A', 3.1, 1.6, v=.4, g=.5), 700))), NEF, .5, .8))
b = bas(etire(c('1-48298-A', .2, 4.4), 2.2), 1200); w = etire(c('2-59321-A', .3, 3), 3.4); met('monte', env(pose((0, b * .8), (0, haut(w, 900) * .35), (0, bas(etire(c('5-133989-A', .5, 3, v=.3), 1.0), 500) * .6)), (0, 0), (7.6, 1), (8.0, 0), (30, 0))[:int(8 * SR)])
# ---------------------------------------------------------------- les lieux
met('porte', dans(pose((0, c('4-107117-A', .2, 2.0, v=.8)), (1.95, c('2-118624-A', 0, .3, v=.8, g=.25))), COULOIR, .3), dans(c('5-173568-A', .05, 1.1, v=.6), COULOIR, .35), dans(c('3-94355-A', .3, 2.0, v=.85), COULOIR, .3))
met('claque', dans(pose((0, c('2-118624-A', 0, .7, v=.8)), (0, grave(100, 40, .4, .7)), sat=1.6), COULOIR, .4))
for n, t, d in [('1-51805-A', .8, .8), ('1-51805-C', .1, .9), ('1-51805-E', 3.7, .9), ('2-123712-A', .02, .5)]: met('parquet', dans(bas(c(n, t, d, v=.72), 3800), COULOIR, .3))
met('etage', dans(pose(*[(i * .72 + u(0, .06), bas(c('4-198962-B', .45 + .5 * (i % 3), .3, v=.62), 700)) for i in range(5)]), COULOIR, .3), dans(pose(*[(i * .21, bas(c('4-198962-B', .45 + .5 * (i % 3), .2, v=.95), 900)) for i in range(9)]), COULOIR, .3))
for t in (.2, 2.0, 4.05): met('goutte', dans(c('3-166324-A', t, .5, v=.8), NEF, .55, .5))
met('cloche', dans(bas(c('5-198373-A', .7, 3.6, v=.5), 1600), LOIN, .5, .7))
met('rire', dans(bande(c('4-164243-A', 2.2, 1.9, v=.94), 250, 3000), NEF, .75, .8))
met('sanglot', dans(bande(c('3-112557-B', .4, 1.7, v=1.15), 250, 3200), NEF, .6, .7))
met('mouches', bas(c('4-143118-A', 4.1, .8, v=.9), 3500)); met('eboule', dans(pose((0, bas(c('5-156999-A', .9, 1.8, v=.6), 900)), (.1, c('5-263491-A', .1, 2.2, v=.45, g=.7)), (0, grave(60, 24, 1.8))), COULOIR, .3))
met('tonnerre', bas(c('4-156993-A', .6, 2.4, v=.55), 1100)); met('verre', c('3-203374-A', 0, .8), c('3-203377-A', 0, .8)); met('eclat', dans(pose((0, c('3-203374-A', 0, .6, v=.5, inv=True, a=.2, b=.001, g=.7)), (1.18, c('3-203377-A', 0, .5, v=1.5, g=.4))), NEF, .6, .6))
met('pouvoir', dans(pose((0, env(c('3-203371-A', 0, 1.1, v=.36, inv=True, a=.2, b=.001), (0, 0), (2.8, 1), (3.06, 1))), (3.0, grave(160, 22, 2.4, 1.2)), (3.0, c('3-203377-A', 0, .9, v=.6)), (3.02, c('1-48298-A', 3.1, 1.5, v=.7, g=.5)), sat=1.7), NEF, .4, .8))
met('elan', pose((0, env(bande(c('5-117773-A', 2.7, .5, v=1.6), 300, 5000), (0, 0), (.05, 1), (.32, 0))), (.0, haut(c('3-203374-A', 0, .3, v=1.6, g=.3), 2500)), (0, grave(120, 45, .25, .6))))
met('treuil', dans(pose(*[(i * .33, c('3-147343-A', .02, .12, v=.42, g=.7)) for i in range(7)], (0, c('5-191497-A', .1, .6, v=.5, g=.6)), (1.1, c('5-191497-A', 3, .9, v=.5, g=.6))), COULOIR, .3)); met('allume', pose((0, c('3-147343-A', .02, .06, v=1.1, g=.4)), (.12, env(c('1-17808-A', .5, 1.0, v=.8), (0, 0), (.1, 1), (1.2, .2)))))
met('corde', dans(gorge(c('4-107120-A', .1, .9, v=.6)), COULOIR, .2))
met('pas_terre', *[bas(c('3-94344-A', t, .26, v=.85), 5000) for t in (.42, 1.2, 1.95, 3.42, 4.18)]); met('pas_bois', *[pose((0, c('4-198962-B', t, .24, v=.9)), (0, grave(110, 70, .08, .3))) for t in (.42, 1.45, 2.4, 4.2)]); met('pas_dalle', *[c('5-244310-A', t, .24, v=.85) for t in (1.35, 2.3, 2.62, 3.6)])
# ---------------------------------------------------------------- les fonds, en boucle : on ne doit les remarquer que lorsqu'ils s'arrêtent
met('f_dehors', boucle(bas(etire(c('3-117504-A'), 3), 1500), 11)); met('f_tempete', boucle(mele(etire(c('5-117773-A'), 2.6, .2), haut(etire(c('1-29532-A'), 2.6, .2), 1500) * .25), 9))
met('f_maison', boucle(mele(bas(etire(c('5-179496-A', v=.5), 1.6, .3), 300), bas(etire(c('5-191497-A', .1, .6, v=.3), 7, .3), 800) * .08), 10)); m = etire(c('3-87936-A', 1, 3.6, v=.3), 1.3, .35); met('f_nef', boucle(mele(bas(dans(m, NEF, .9), 420), bas(etire(c('5-179496-A', v=.4), 1.2, .3), 200) * .7), 12))
met('f_crypte', boucle(bas(dans(etire(c('5-233260-A', .2, 4, v=.3), 1.1, .4), NEF, .9), 260), 11)); met('f_feu', boucle(c('4-181563-A'), 3.6, .8))
t = np.arange(int(9.6 * SR)) / SR; q = np.zeros(len(t))
for i in range(8):
    for d, g in ((0, 1), (.27, .7)): x = grave(66, 36, .3, g); p = int((i * 1.2 + d) * SR); q[p:p + len(x)] += x[:len(q) - p]
a = bas(etire(c('5-133989-A', .5, 3.6, v=.3), 1.0, .3), 650); s = haut(etire(c('3-208820-A', .5, 4, v=.5), 1.6, .25), 500); n = len(t); lp = lambda x: np.resize(x, n + SR * 2)
met('f_traque', boucle(np.concatenate([q, q])[:n + SR * 2] * .8 + lp(a) * .5 + lp(s) * .16, 9.6, .3))

# ---------------------------------------------------------------- remastered : le fer qu'il traîne, les draps, la galerie qui cède, la pluie
def souffle_(d): return r.normal(size=int(d * SR)) * .3
for f in (1.0, .86): n = souffle_(1.25); w = np.interp(np.arange(len(n)) / SR, np.arange(0, 1.4, .045), u(.25, 1, len(np.arange(0, 1.4, .045)))); met('racle', dans(pose((0, env(gorge(bande(n, 500, 7000) * w, ((870 * f, 34, 1), (1930 * f, 46, .8), (3260 * f, 50, .55)), .04), (0, 0), (.08, 1), (1.0, .7), (1.24, 0))), (0, env(bas(n * w, 900), (0, 0), (.1, .5), (1.2, 0))), (.03, c('5-191497-A', .1, .6, v=.8, g=.3)), sat=1.3), COULOIR, .35))
for i in range(3): d = u(.5, .8); n = bande(souffle_(d), 500 + 200 * i, 6500); w = np.interp(np.arange(len(n)) / SR, np.linspace(0, d, 13), np.r_[0, u(.1, 1, 11), 0]); met('drap', dans(n * w, COULOIR, .2) * .55)
for i, t in enumerate((.02, 1.1, 2.3)): met('craque', dans(pose((0, c('2-123712-A', t, .6, v=.55 + .1 * i)), (.18 + .1 * i, c('4-198962-B', .42, .16, v=.7, g=.9)), (.2 + .1 * i, haut(c('2-118624-A', 0, .2, v=1.3, g=.6), 900)), (.18 + .1 * i, grave(140, 50, .3, .7)), sat=1.9), COULOIR, .3))
for i in (0, 1): n = bande(souffle_(2.2), 200, 3200); met('coule', dans(pose((0, env(n, (0, 0), (.12, 1), (.7, .5), (2.1, 0))), (.02, c('5-263491-A', .1 + .3 * i, 2.0, v=.62, g=.6)), (0, grave(70, 28, 1.2, .8)), sat=1.4), COULOIR, .3))
for t in (1.35, 2.62): met('toc', dans(pose((0, haut(c('5-244310-A', t, .12, v=1.15), 500)), (0, grave(230, 120, .09, .5))), NEF, .4, .6))
met('f_pluie', boucle(mele(etire(c('2-81731-A'), 2.4, .2), haut(etire(c('2-72970-A'), 2.4, .2), 900) * .4), 10))

# ---------------------------------------------------------------- le corps à corps : la lame, la chair, l'os, et le souffle qui manque
def mouille(d, n=26, f=(260, 1300), g=1):
    """De la chair qui s'ouvre et se referme : des bulles, chacune très brève, de moins en moins serrées."""
    o = np.zeros(int((d + .12) * SR))
    for _ in range(n): e = u(.010, .045); t = np.arange(int(e * SR)) / SR; q = u(*f); x = np.sin(2 * np.pi * (q * t + q * u(.2, 1.1) * t ** 2 / e)) * np.exp(-t * 3.6 / e) * np.minimum(1, t / .0015) * u(.25, 1); p = int(u(0, 1) ** 1.7 * d * SR); o[p:p + len(x)] += x
    b = bande(souffle_(d + .12), 300, 3400) * np.interp(np.arange(len(o)) / SR, np.linspace(0, d + .12, 12), np.r_[.9, u(.1, .8, 10), 0]); o = o / np.abs(o).max() * .75 + b[:len(o)] * 1.1; return fondu(o / np.abs(o).max() * g, .001, .06)
def tinte(F, d=.9, g=1): t = np.arange(int(d * SR)) / SR; x = sum(np.sin(2 * np.pi * f * t + u(0, 6)) * np.exp(-t * k) * a for f, k, a in F); x[:120] += r.normal(size=120) * 2; return fondu(x / np.abs(x).max() * g, .0004, .1)
for i in range(4): met('chair', dans(pose((0, haut(c('5-251426-A', .9, .10, v=1.1, g=.55), 300)), (0, grave(150, 46, .22, .9)), (.012, mouille(.30 + .05 * i, 24)), (.05, bas(c('3-166324-A', .2 + 1.8 * (i % 2), .3, v=.42, g=.45), 2400)), sat=1.7), COULOIR, .14, .3))
for i in range(2): met('retire', dans(pose((0, mouille(.42, 40, (420, 2100))), (.02, haut(env(souffle_(.4), (0, 0), (.1, .8), (.4, 0)), 1800) * .5)), COULOIR, .14, .3))
for i in range(3): met('poing', dans(pose((0, grave(125, 38, .3, 1.15)), (0, bas(c('5-250026-A', .25 + (i % 2), .16, v=.8, g=.9), 1900)), (.008, c('3-103401-D', .1 + .22 * i, .16, v=1.15, g=.5)), (.02, mouille(.12, 9, (240, 700), .4)), sat=2.1), COULOIR, .16, .3))
for i in range(2): met('brise', dans(pose((0, c('3-103401-D', .1, .5, v=.62, g=.9)), (.02, c('3-103401-B', 1.0, .4, v=.74, g=.8)), (0, grave(110, 40, .3, .9)), (.05, mouille(.3, 18, g=.5)), sat=1.9), COULOIR, .16, .3))
for f in (1, 1.13): met('fers', dans(pose((0, tinte([(1870 * f, 9, 1), (3120 * f, 7, .8), (4410 * f, 11, .6), (5930 * f, 14, .45), (8100 * f, 20, .3)])), (0, grave(210, 90, .12, .7)), (.0, haut(c('2-118624-A', 0, .12, v=1.6, g=.5), 900)), sat=1.6), NEF, .22, .4))
n_ = souffle_(1.5); w_ = np.interp(np.arange(len(n_)) / SR, np.linspace(0, 1.5, 44), u(.15, 1, 44)); met('grince', dans(env(gorge(haut(n_ * w_, 700), ((2150, 60, 1), (3420, 70, .8), (5210, 60, .5)), .02), (0, 0), (.05, 1), (1.2, .9), (1.5, 0)), NEF, .2, .3))
for i in range(2): x = c('5-261464-A', .1 + .9 * i, .8, v=.9, inv=True); met('etrangle', pose(*[(t, env(gorge(bande(x[int(k * .06 * SR):int((k * .06 + .16) * SR)], 200, 2600), ((520, 4, 1), (1250, 6, .8)), .2), (0, 0), (.02, 1), (.15, 0))) for k, t in enumerate((0, .28, .46, .9, 1.06))], (.05, mouille(.9, 12, (180, 500), .3)), crete=.8))
for v in (.62, .54): met('rage', dans(pose((0, bande(sature(gorge(c('4-133047-A', 1.4, .8, v=v), ((480, 3, 1), (1020, 4, .9)), .4), 4), 130, 1500)), (0, c('5-232816-A', .7, .9, v=.6, g=.3)), sat=1.9), COULOIR, .22, .5))
met('avale', pose((0, env(bas(sature(c('5-234145-A', 2, 1.4, v=.42), 2), 700), (0, 0), (.3, 1), (2.6, 0))), (.3, mouille(1.5, 70, (120, 620))), (1.0, grave(70, 24, 1.2, 1)), (1.6, c('3-103401-B', 1.0, .5, v=.5, g=.7)), sat=1.6))
t = np.arange(int(4.2 * SR)) / SR; met('sourd', fondu((np.sin(2 * np.pi * 3860 * t) * .5 + np.sin(2 * np.pi * 3871 * t) * .3) * np.exp(-t * .9) + bas(r.normal(size=len(t)), 130) * .9 * np.exp(-t * .7), .01, .6) * .5)
met('verse', bas(c('3-166324-A', .2, 1.2, v=.5), 3000) * .7)

# ---------------------------------------------------------------- une seule piste
o, T, p = [], {}, 0
for n, l in G.items():
    for x in l:
        rms = np.sqrt((x ** 2).mean()); x = x * min(.92 / np.abs(x).max(), (.12 if n.startswith('f_') else 9) / rms if n.startswith('f_') else 9); T.setdefault(n, []).append([round(p / SR, 4), round(len(x) / SR, 4)]); v = np.zeros(int(.06 * SR)); o += [x, v]; p += len(x) + len(v)
x = np.concatenate(o); wavfile.write('/tmp/peur.wav', SR, (x * 32767).clip(-32767, 32767).astype(np.int16)); json.dump(T, open('src/peur.json', 'w'), separators=(',', ':'))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/peur.wav', '-c:a', 'libopus', '-b:a', '64k', 'sons/peur.ogg'], check=True); print(round(p / SR, 1), 's', {k: [w[1] for w in v] for k, v in T.items()})
