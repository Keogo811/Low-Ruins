"""Fabrique les matières de l'arc I, sans aucune photo : rouge = nuance de la couleur, vert et bleu = relief. Chacune se répète sans couture.
Usage : python3 outils/textures.py"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
N = 512; r = np.random.default_rng(5); Y, X = np.mgrid[0:N, 0:N] / N
def bruit(fx, fy, oct=5, k=.5):
    """Bruit fractal qui se referme sur lui-même."""
    o = np.zeros((N, N)); a = 1; s = 0
    for i in range(oct):
        nx, ny = int(fx * 2 ** i), int(fy * 2 ** i)
        if max(nx, ny) > N // 2: break
        g = r.random((ny, nx)); x, y = X * nx, Y * ny; o += a * map_coordinates(g, [y, x], order=3, mode='grid-wrap'); s += a; a *= k
    return o / s
def cellules(n, graine=0):
    """Distances aux deux points les plus proches : pavés, éclats, fissures."""
    q = np.random.default_rng(graine); P = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1).reshape(-1, 2) + q.random((n * n, 2))) / n; a = np.full((N, N), 9.); b = a.copy(); I = np.zeros((N, N))
    for i, (py, px) in enumerate(P):
        dy = np.abs(Y - py); dx = np.abs(X - px); d = np.hypot(np.minimum(dy, 1 - dy), np.minimum(dx, 1 - dx)) * n; m = d < a; b = np.where(m, a, np.minimum(b, d)); a = np.where(m, d, a); I = np.where(m, i, I)
    return a, b, I
def norme(x): return (x - x.min()) / (x.max() - x.min())
def ecrire(n, ton, haut, force):
    """`haut` : le relief ; `force` : sa profondeur."""
    dx = (np.roll(haut, -1, 1) - np.roll(haut, 1, 1)) * force * N / 512; dy = (np.roll(haut, -1, 0) - np.roll(haut, 1, 0)) * force * N / 512; l = np.sqrt(dx ** 2 + dy ** 2 + 1)
    im = np.stack([ton.clip(0, 1), (-dx / l * .5 + .5), (dy / l * .5 + .5)], -1); Image.fromarray((im * 255).round().astype(np.uint8)).save(f'textures/{n}.webp', quality=90, method=6); print(n, ton.mean().round(2), ton.std().round(2))
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(((x - a) / (b - a)).clip(0, 1))
fin = bruit(64, 64, 3); gros = bruit(3, 3, 5)
# bois : quatre planches par carreau, veines tordues, nœuds, clous
pl = np.floor(X * 4); xx = X * 4 % 1; w = bruit(4, 2, 4) ; phase = np.array([.0, .37, .71, .19])[pl.astype(int)]
v = np.sin((xx * 9 + 2.4 * bruit(8, 2, 3) + phase * 20 + w * 3) * 6.28) * .5 + .5; fibre = bruit(128, 4, 2); joint = sm(0, .035, xx) * sm(0, .035, 1 - xx); fente = sm(.012, .0, np.abs(bruit(16, 1, 3) - .5)) * sm(.5, .62, bruit(4, 3, 2))
h = (.35 * v + .5 * fibre) * joint + joint * 1.2 - fente * .9; ton = (.42 + .3 * fibre + .16 * v + .12 * (phase - .3)) * (.25 + .75 * joint) * (1 - .55 * fente) * (.8 + .4 * gros)
for i in range(4):
    for y0 in (.04, .54): q = np.hypot((X - (i + .5) / 4) * 1.0, (Y - y0)) < .006; ton[q] = .12; h[q] += .5
ecrire('bois', ton, h, 2.6)
# plâtre : lavé par la pluie, écaillé, fissuré
a, b, I = cellules(5, 3); fis = sm(.05, .0, (b - a) + .16 * (bruit(8, 8, 4) - .5)) * sm(.45, .6, bruit(3, 3, 3)); ec = sm(.53, .56, bruit(5, 5, 6, .6)); coul = bruit(24, 2, 4)
h = ec * 1.0 + .5 * bruit(32, 32, 4) - fis * .9; ton = (.46 + .24 * ec) * (.72 + .45 * coul) * (1 - .6 * fis) * (.86 + .28 * fin); ecrire('platre', ton, h, 3.2)
# pierre taillée : éclats, piqûres, quelques fissures ; pour les statues et les murs
a, b, I = cellules(9, 8); a2, b2, I2 = cellules(26, 4); fis = sm(.035, .0, (b - a) + .1 * (bruit(16, 16, 3) - .5)) * sm(.5, .62, bruit(4, 4, 3)); piq = sm(.22, .08, a2) * sm(.5, .7, bruit(9, 9, 3))
h = .7 * bruit(12, 12, 5, .62) + .35 * fin - fis - .55 * piq; ton = (.6 + .3 * (bruit(6, 6, 6, .62) - .5) * 2) * (1 - .55 * fis) * (1 - .35 * piq) * (.88 + .24 * fin); ecrire('pierre', ton, h, 3.4)
# dalles : quatre par côté, usées, joints noirs
n = 4; ry = np.floor(Y * n); xx = (X * n / 2 + (ry % 2) * .5) % 1; yy = Y * n % 1; id_ = (np.floor(X * n / 2 + (ry % 2) * .5) % 2 + ry * 2).astype(int); d = np.minimum(np.minimum(xx, 1 - xx) * 2, np.minimum(yy, 1 - yy)) + .05 * (bruit(16, 16, 3) - .5); j = sm(.015, .06, d); tt = np.random.default_rng(2).random(n * 2 + 2)[id_]
h = j * (1.3 + .5 * tt) + .4 * bruit(16, 16, 4) - fis * .5; ton = (.24 + .76 * j) * (.42 + .22 * tt + .3 * (bruit(8, 8, 5) - .3)) * (1 - .4 * fis) * (.85 + .3 * fin); ecrire('dalle', ton, h, 3.2)
# sable : rides du vent, grains
rid = np.sin((Y * 14 + .9 * bruit(3, 3, 3) * 2 + .15 * np.sin(X * 12.566)) * 6.2832); h = .55 * (rid * .5 + .5) ** 1.4 + .16 * bruit(128, 128, 2) + .3 * gros; ton = .62 + .1 * (rid * .5) + .26 * (bruit(170, 170, 1) - .5) + .3 * (bruit(5, 5, 4) - .5); ecrire('sable', ton, h, 3.0)
# terre battue, boue séchée et cailloux
a, b, I = cellules(16, 6); cail = sm(.42, .2, a) * (np.random.default_rng(3).random(300)[I.astype(int) % 300] > .62); h = .8 * bruit(10, 10, 6, .6) + .8 * cail; ton = (.42 + .5 * (bruit(7, 7, 6, .6) - .5)) * (1 + .5 * cail) * (.85 + .3 * fin); ecrire('terre', ton, h, 3.4)
# métal rouillé
ro = sm(.42, .6, bruit(6, 6, 6, .62)); h = ro * .6 * bruit(48, 48, 3) + .1 * bruit(4, 170, 1); ton = (.34 + .1 * bruit(4, 200, 1)) * (1 - ro) + ro * (.55 + .4 * (bruit(24, 24, 4) - .5)); ecrire('metal', ton, h, 2.4)
# toile et drap
tr = (np.sin(X * 6.2832 * 128) * np.sin(Y * 6.2832 * 128)) * .5 + .5; pli = bruit(5, 2, 4); h = .25 * tr + 2.2 * pli; ton = (.5 + .16 * tr) * (.62 + .7 * pli) * (.9 + .2 * bruit(16, 16, 4)); ecrire('toile', ton, h, 1.5)
# papier peint : rayures et rinceaux passés, lambeaux arrachés, coulures
u8 = X * 8 % 1; ray = sm(.42, .46, u8) * sm(.96, .92, u8); cx = (X * 8 % 1 - .22) * 2.2; cy = (Y * 6 % 1 - .5) * 2; fl = sm(.62, .5, np.hypot(cx, cy) + .22 * np.cos(5 * np.arctan2(cy, cx))) * (1 - ray); tige = sm(.09, .04, np.abs(cx + .3 * np.sin(Y * 37.7))) * (1 - ray)
arr = sm(.585, .6, bruit(4, 3, 6, .6)); bord = sm(.555, .585, bruit(4, 3, 6, .6)) * (1 - arr); cou = bruit(20, 2, 4); h = (1 - arr) * .9 + bord * .5 + .12 * fin + .12 * fl; ton = np.where(arr > .5, .74 + .2 * (fin - .5), .44 + .1 * ray + .17 * fl + .1 * tige) * (.6 + .6 * cou) * (1 - .35 * bord) * (.75 + .5 * bruit(3, 3, 4)); ecrire('papier', ton, h, 2.6)
