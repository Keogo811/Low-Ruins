"""Monte la banque de bruitages : découpe les prises CC0, les assemble en gestes, et écrit une seule piste.
Sources et licences : sons/SOURCES.md. Usage : python3 outils/montage.py <dossier des prises wav 44,1 kHz mono> <dossier des autres sons>"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
from fractions import Fraction
SR = 44100; ARMES, DIVERS = sys.argv[1], sys.argv[2]; lu = {}
def lire(n):
    if n not in lu:
        d = ARMES if n[1] == '_' and n[2:].isdigit() else DIVERS; lu[n] = wavfile.read(f'{d}/{n}.wav')[1].astype(np.float64)
    return lu[n]
def c(n, t=0, d=None, g=1, v=1, inv=False):
    """Un extrait : prise, début, durée, crête, vitesse."""
    x = lire(n); a = int(t * SR); x = x[a:a + int(d * SR)] if d else x[a:]; x = x.copy()
    if v != 1: f = Fraction(1 / v).limit_denominator(60); x = resample_poly(x, f.numerator, f.denominator)
    m = min(90, len(x) // 4); x[:m] *= np.linspace(0, 1, m); q = min(int(.045 * SR), len(x) // 3); x[-q:] *= np.linspace(1, 0, q) ** 2
    if inv: x = x[::-1]
    return x / (np.abs(x).max() + 1e-9) * g
def f(x, bas=None, haut=None):
    if bas: x = sosfilt(butter(2, bas, 'lowpass', fs=SR, output='sos'), x)
    if haut: x = sosfilt(butter(2, haut, 'highpass', fs=SR, output='sos'), x)
    return x
def pose(*l, crete=.92):
    """Superpose des (instant, extrait)."""
    n = max(int(t * SR) + len(x) for t, x in l); o = np.zeros(n)
    for t, x in l: i = int(t * SR); o[i:i + len(x)] += x
    o = np.tanh(o * 1.15); return o / np.abs(o).max() * crete
r = np.random.default_rng(7); G = {}
def met(n, *v): G.setdefault(n, []).extend(v)
u = lambda a, b: r.uniform(a, b)

# ---------------------------------------------------------------- C96 : M1911, plus la lame-chargeur du Mosin
met('tire', *[pose((0, c(n, t, d))) for n, t, d in [('A_6', .60, .17), ('A_7', .22, .2), ('A_7', 1.04, .22), ('A_6', 2.0, .18)]])
met('lache', *[pose((0, c(n, t, d))) for n, t, d in [('A_9', .585, .2), ('A_10', .635, .22), ('A_15', .945, .24), ('A_16', .815, .24)]])
met('culasse', *[pose((0, c(n, t, d)), (.004, c('impactMetal_medium_001', g=.25))) for n, t, d in [('A_10', .635, .22), ('A_15', .945, .24), ('A_9', .585, .2)]])
met('lame', pose((0, c('A_22', .70, .27))), pose((0, c('K_13', .52, .3))), pose((0, c('A_2', .81, .22))))
coups = [('C_15', .52, .07), ('C_15', 1.07, .15), ('C_15', 1.86, .11), ('C_15', 3.07, .06), ('C_15', 3.87, .06), ('A_0', .76, .1), ('A_0', 1.90, .11), ('G_11', 10.47, .06)]
for k in range(3): met('pousse', pose(*[(i * .042 + u(0, .008), c(*coups[r.integers(8)], g=u(.45, 1), v=u(.95, 1.2))) for i in range(10)], (.0, f(c('M_1', 3.18, .4, g=.35), haut=600)), (.43, c('M_1', 6.29, .16, g=1))))
# l'enrayage : la culasse claque trop tôt, écrase l'étui, puis tout vibre dans le vide
met('enraye', pose((0, c('A_12', 1.02, .12)), (.05, c('G_10', .955, .13, g=.95)), (.085, c('K_13', .52, .2, g=.6, v=.8)), (.2, c('A_29', .59, .15, g=.5)), (.33, c('clink2', g=.16, v=1.3))),
    pose((0, c('A_12', 1.02, .1)), (.04, c('M_5', .85, .13, g=.9, v=1.15)), (.11, c('M_0', .52, .2, g=.6)), (.27, c('A_19', .7, .08, g=.5)), (.36, c('clink1', g=.14, v=1.25))))
met('sec', *[pose((0, c(n, t, .12))) for n, t in [('A_19', .69), ('C_7', .32), ('A_19', .69)]][:2], pose((0, c('G_3', .695, .12))))
met('tape', *[pose((0, c(f'impactPunch_medium_00{i}', g=.9)), (.004, c('impactGeneric_light_000', g=.35)), (.012, c('A_3', 1.16, .16, g=.4))) for i in range(3)])
met('tissu', *[pose((0, c(n)), crete=.8) for n in ('cloth1', 'cloth3', 'clothBelt2', 'handleSmallLeather')])
# ---------------------------------------------------------------- StG 44 : AK-47
met('stg44:tire', pose((0, c('C_0', .29, .22))), pose((0, c('C_12', .20, .21))), pose((0, c('C_0', 1.24, .19)))); met('stg44:lache', pose((0, c('C_1', .28, .2))), pose((0, c('C_13', .13, .2))), pose((0, c('C_1', .88, .2))))
met('chargeurOut', pose((0, c('C_11', .23, .28))), pose((0, c('P_7', .11, .55))), pose((0, c('G_9', .46, .16)))); met('chargeurIn', pose((0, c('C_10', .2, .2))), pose((0, c('P_6', .52, .18))), pose((0, c('G_8', .36, .24))))
met('chute', *[pose((0, c(f'impactTin_medium_00{a}', g=.7)), (.004, c(f'impactMetal_medium_00{a}', g=.8)), (.17 + u(0, .04), c(f'impactMetal_light_00{b}', g=.38)), (.27 + u(0, .04), c(f'impactMetal_light_00{a}', g=.2))) for a, b in [(0, 1), (3, 2)]])
# ---------------------------------------------------------------- Winchester : Model 12
met('pompe1', *[pose((0, c(n, t, d))) for n, t, d in [('K_0', 1.38, .19), ('K_0', 4.2, .2), ('K_4', 1.27, .25)]]); met('pompe2', *[pose((0, c(n, t, d))) for n, t, d in [('K_1', .95, .22), ('K_5', 1.09, .24), ('K_2', 1.02, .22)]])
met('cartouche', *[pose((0, c(n, t, d))) for n, t, d in [('K_3', 1.6, .36), ('K_3', 4.51, .36), ('K_3', 7.4, .38), ('K_13', 3.06, .3)]])
# ---------------------------------------------------------------- Mosin : Mosin
met('verrou1', pose((0, c('M_2', .67, .32)), (.17, c('M_3', .6, .26))), pose((0, c('M_2', .67, .32, v=1.05)), (.17, c('M_4', .84, .28)))); met('verrou2', pose((0, c('M_5', .83, .24)), (.18, c('M_7', .69, .24))), pose((0, c('M_6', .79, .24)), (.18, c('M_7', .69, .24, v=.96))))
met('mosin:lame', pose((0, c('M_18', .97, .26))), pose((0, c('M_1', 1.17, .3)))); met('mosin:pousse', pose((0, c('M_1', 3.17, .95, v=1.6))), pose((0, c('M_1', 5.74, .85, v=1.45)))); met('mosin:sec', pose((0, c('M_10', 1.2, .12))))
# ---------------------------------------------------------------- MG 42 : PPSh et M45, trappe du Mosin
met('mg42:tire', pose((0, c('G_2', .92, .3))), pose((0, c('P_0', 4.73, .3)))); met('mg42:lache', pose((0, c('P_1', .95, .14)), (.003, c('impactPlate_medium_001', g=.3))), pose((0, c('G_3', .69, .14)), (.003, c('impactPlate_medium_004', g=.3))))
met('capot', pose((0, c('M_9', .9, .22)), (.006, c('impactPlate_medium_002', g=.5))), pose((0, c('M_8', .78, .14)), (.006, c('impactPlate_medium_001', g=.5))))
for k in range(2): met('bande', pose(*[(u(0, .55), c(*coups[r.integers(8)], g=u(.25, .7), v=u(1, 1.45))) for i in range(13)], (0, c('handleCoins', g=.35, v=.9)), (.25, c('handleCoins2', g=.3))))
met('visse', pose((0, c('creak2', .3, .4, g=.6, v=1.2)), (.38, c('metalClick', .2, .2, g=.6))), pose((0, c('creak1', .25, .38, g=.6, v=1.3)), (.4, c('metalLatch', g=.4))))
met('manche', pose((0, c('A_24', .2, .3))), pose((0, c('metalLatch', g=.9)), (.02, c('clothBelt', g=.5))))
for a in (1, 2, 3): met('douille', pose((0, c(f'clink{a}', v=1.65)), (.14 + u(0, .04), c(f'clink{a % 3 + 1}', g=.45, v=1.8)), (.24 + u(0, .04), c(f'clink{a}', g=.2, v=1.9))))
met('etui', *[pose((0, c(f'impactGeneric_light_00{a}', v=1.25)), (.15, c(f'impactGeneric_light_00{a + 1}', g=.35, v=1.4))) for a in (0, 2)])
met('impact', *[f(pose((0, c(f'impactMining_00{a}', v=1.3)), (0, c('impactPlate_light_00' + str(a), g=.3))), haut=120) for a in range(3)])
# ---------------------------------------------------------------- corps
# un geste : l'air et la manche ; l'impact vient d'un seul bloc, sourd et sec, sans rien de mouillé
met('fend', *[f(pose((0, c(n, t, .24, g=.8)), (.02, c(k, g=.9)), crete=.75), bas=3400, haut=140) for n, t, k in [('knifeSlice', .15, 'cloth1'), ('knifeSlice2', .2, 'cloth2'), ('knifeSlice', .17, 'cloth3')]])
met('choc', *[pose((0, c(f'impactPunch_heavy_00{a}')), (0, f(c(f'impactSoft_heavy_00{a}', g=.55), bas=240))) for a in range(5)])
met('botte', *[pose((0, c(f'impactPunch_heavy_00{a}', v=.88)), (0, c('dropLeather', .09, .25, g=.6)), (.002, c(f'footstep0{b}', g=.4))) for a, b in [(0, 1), (2, 3), (4, 8)]])
met('crosse', *[pose((0, c(f'impactPunch_heavy_00{a}')), (0, c(f'impactMetal_medium_00{b}', g=.42))) for a, b in [(1, 0), (3, 3), (0, 1)]])
met('tombe', *[f(pose((0, c(f'impactSoft_heavy_00{a}', g=.9)), (.01, c('dropLeather', .08, .3, g=.8)), (.13, c(f'impactSoft_medium_00{a}', g=.35))), bas=1800) for a in (1, 2, 3)])
met('barda', *[pose((0, c(n, g=.8)), (.05, c(m, g=.5)), crete=.6) for n, m in [('beltHandle1', 'cloth4'), ('beltHandle2', 'cloth2'), ('clothBelt2', 'cloth4')]])
met('os', *[pose((0, c('C_7', .32, .06, g=.35, v=.7)), (0, c(f'impactGeneric_light_00{a}', v=1.5)), (.018, c('impactPlate_light_00' + str(a), 0, .05, g=.6, v=1.3)), (.045, c('fresh_meat_002', .25, .2, g=.4))) for a in range(3)])
met('dash', pose((0, c('cloth1', g=.9)), (.02, c('footstep05', g=.9)), (.06, c('knifeSlice', .1, .35, g=.35, v=.5)), (.2, c('footstep09', g=.7))), pose((0, c('dropLeather', g=.9)), (.01, c('footstep02', g=.9)), (.05, c('knifeSlice2', .15, .3, g=.35, v=.5)), (.19, c('footstep04', g=.7))))
met('pas', *[pose((0, c(f'footstep0{a}')), (.03 + u(0, .03), f(c('cloth4', g=.12), haut=900)), crete=.85) for a in range(10)])
met('blesse', pose((0, c('hurt_05', v=.86))), pose((0, c('hurt_03', v=.68))), pose((0, c('hurt_01_0', v=.8))), pose((0, c('hurt_02', v=.72))))
# ---------------------------------------------------------------- monstres
for i, (n, v) in enumerate([('03_zombey', .8), ('07_zombey', .74), ('01_zombey', .7), ('04_zombey_0', .78)]): met('grogne', pose((0, c(n, v=v)), (.03, f(c(n, g=.5, v=v * .5), bas=700)), crete=.85))
met('gargouille', *[pose((0, c(n, t, d, v=v)), (.08, c('07_zombey', .3, .9, g=.35, v=.6)), crete=.85) for n, t, d, v in [('fresh_meat_001', .1, 1.4, .8), ('fresh_meat_002', .1, 1.5, .75), ('fresh_meat_008_clean', .3, 1.3, .7)]])
met('hurle', pose((0, c('02_zombey', v=1.25)), (.0, c('06_zombey', g=.6, v=.8)), (.02, c('02_zombey', g=.5, v=.62)), crete=.92), pose((0, c('06_zombey', v=1.4)), (.0, c('01_zombey', g=.7, v=1.1)), (.03, c('06_zombey', g=.5, v=.6)), crete=.92))
met('insecte', *[pose(*[(k * .19 * u(.8, 1.3), c(n, v=u(.32, .5), g=u(.5, 1))) for k in range(3)], crete=.75) for n in ('insect0', 'insect3', 'insect5')])
met('machoire', *[pose((0, c('skeleton1sfx_0', t, .7, v=v)), crete=.8) for t, v in [(.6, .8), (1.5, .9), (2.4, .75)]])
met('avale', pose((0, c('06_zombey', v=.9, inv=True)), (.7, c('fresh_meat_001', .1, .5, g=.4)), crete=.85), pose((0, c('01_zombey', v=.8, inv=True)), crete=.85))
# ---------------------------------------------------------------- décor lointain
met('ferraille', *[pose((0, c(n, v=v)), (.5, c(m, g=.4, v=v * .8)), crete=.85) for n, m, v in [('metalPot1', 'bong1', .34), ('metalPot3', 'metalPot2', .3), ('bong1', 'metalPot1', .45)]])
met('grince', *[pose((0, c(n, v=v)), crete=.8) for n, v in [('creak1', .32), ('creak2', .28), ('creak3', .24), ('doorOpen_2', .5)]])
met('porte', pose((0, c('doorClose_3', v=.55))), pose((0, c('doorClose_1', v=.5)))); met('eboulis', *[pose(*[(u(0, 1.1) ** 1.3, c(f'impactMining_00{r.integers(5)}', g=u(.2, 1), v=u(.5, 1.1))) for k in range(11)], crete=.85) for i in range(2)])

piste, table, t = [np.zeros(2205)], {}, 2205
for n, l in G.items():
    table[n] = []
    for x in l: x = np.trim_zeros(x, 'f'); table[n].append([round(t / SR, 4), round(len(x) / SR, 4)]); piste += [x, np.zeros(2205)]; t += len(x) + 2205
p = np.concatenate(piste); wavfile.write('/tmp/banque.wav', SR, (p * 32000).astype(np.int16))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/banque.wav', '-c:a', 'libvorbis', '-q:a', '3', 'sons/banque.ogg'], check=True)
json.dump(table, open('src/banque.json', 'w'), separators=(',', ':')); print(len(table), 'gestes', sum(map(len, table.values())), 'variantes', round(t / SR, 1), 's')
