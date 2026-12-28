#!/usr/bin/env python3
"""Graba toda la música del juego en estéreo, con instrumentos muestreados.

Uso: python3 tools/musica.py RUTA_A_TUXEMON [tema ...]
Necesita fluidsynth, el banco FluidR3_GM.sf2, ffmpeg y las bibliotecas mido y numpy.

Hay dos fuentes: las partituras MIDI de Yubatake (ARREGLOS reparte los instrumentos) y los temas propios de PROPIOS,
escritos acá como acordes y melodía. Cada archivo termina con un pedacito extra para que el bucle no se note;
data/musica.json guarda dónde empieza y dónde termina cada bucle, en segundos."""
import json, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import mido
import numpy as np

RAIZ = Path(__file__).resolve().parent.parent; SF = "/usr/share/sounds/sf2/FluidR3_GM.sf2"; SR = 44100; TPB = 480; COLA = .25; CRUCE = .12
# Instrumentos (número General MIDI)
PIANO, CELESTA, GLOCK, CAJITA, VIBRA, MARIMBA, XILO, CAMPANAS = 0, 8, 9, 10, 11, 12, 13, 14
ORGANO, BANDONEON, GUITARRA, ACERO = 19, 23, 24, 25
CONTRABAJO, BAJO, SLAP, SINTEBAJO, VIOLIN, CELLO, PIZZ, ARPA, TIMBAL = 32, 33, 36, 38, 40, 42, 45, 46, 47
CUERDAS, CUERDAS2, CORO, VOCES, TROMPETA, TROMBON, TUBA, SORDINA, CORNO, BRONCES = 48, 49, 52, 53, 56, 57, 58, 59, 60, 61
OBOE, CLARINETE, FLAUTIN, FLAUTA, FLAUTADULCE, ZAMPONA, OCARINA = 68, 71, 72, 73, 74, 75, 79
CUADRADA, SIERRA, CALIDO, BRILLO, TAMBORACERO = 80, 81, 89, 98, 114
BOMBO, CAJA, PLATILLO, HHC, HHA, RIDE, TOMB, TOMA, PANDERO, SHAKER, CONGA, BONGO, YUNQUE, TRIANG, PALMA = 36, 38, 49, 42, 46, 51, 45, 48, 54, 70, 63, 60, 56, 81, 39


class Mezcla:
    """Junta las notas de todas las pistas. Cada pista: instrumento, volumen y lugar en el estéreo."""
    def __init__(s, bpm): s.bpm = bpm; s.pistas = {}; s.notas = []; s.bat = []
    def pista(s, prog, vol, pan, eco=45):
        k = (prog, vol, pan)
        if k not in s.pistas:
            s.pistas[k] = [c for c in range(16) if c != 9][len(s.pistas)]; s.notas.append((-1, s.pistas[k], prog, vol, pan, eco))
        return s.pistas[k]
    def nota(s, canal, t, dur, n, vel): s.notas.append((t, dur, canal, n, max(1, min(127, int(vel)))))
    def golpe(s, t, n, vel): s.bat.append((t, n, max(1, min(127, int(vel)))))
    def guardar(s, f, tempos=None):
        ev = []; rnd = np.random.default_rng(7)
        for x in s.notas:
            if x[0] == -1 and len(x) == 6:
                _, c, prog, vol, pan, eco = x; ev += [(0, 0, mido.Message("program_change", channel=c, program=prog))] + [(0, 0, mido.Message("control_change", channel=c, control=k, value=v)) for k, v in ((7, vol), (10, pan), (91, eco), (93, 12))]
            else:
                t, d, c, n, v = x; a = max(0, round((t + rnd.normal(0, .004)) * TPB)); ev += [(a, 2, mido.Message("note_on", channel=c, note=n, velocity=v)), (max(a + 20, round((t + d) * TPB) - 6), 1, mido.Message("note_off", channel=c, note=n))]
        ev += [(0, 0, mido.Message("control_change", channel=9, control=k, value=v)) for k, v in ((7, 106), (91, 30))]
        for t, n, v in s.bat: a = max(0, round(t * TPB)); ev += [(a, 2, mido.Message("note_on", channel=9, note=n, velocity=v)), (a + 60, 1, mido.Message("note_off", channel=9, note=n))]
        ev += [(round(t * TPB), 0, mido.MetaMessage("set_tempo", tempo=q)) for t, q in (tempos or [(0, mido.bpm2tempo(s.bpm))])]
        ev.sort(key=lambda e: (e[0], e[1])); m = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); m.tracks.append(tr); p = 0
        for t, _, x in ev: tr.append(x.copy(time=t - p)); p = t
        m.save(f)


# ---------- Temas propios ----------
SEMI = dict(c=0, d=2, e=4, f=5, g=7, a=9, b=11); FORMAS = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "sus": (0, 5, 7), "dim": (0, 3, 6)}
def alto(s): m = re.fullmatch(r"([a-g])([#b]?)(\d)", s); return SEMI[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
def acorde(s):
    m = re.fullmatch(r"([A-G][#b]?)(maj7|m7|m|7|sus|dim)?(?:/([A-G][#b]?))?", s); r = alto(m[1].lower() + "0") % 12; return dict(notas=[(r + i) % 12 for i in FORMAS[m[2] or ""]], raiz=r, bajo=alto(m[3].lower() + "0") % 12 if m[3] else r)
def melodia(s): return [(None if n == "r" else alto(n), float(d)) for n, d in (x.split(":") for x in s.replace("|", " ").split())]
def cerca(pc, ref):
    """La nota de esa clase más cercana a ref."""
    return ref + ((pc - ref + 6) % 12) - 6
def voces(ac, ref, n=3): return sorted({cerca(p, ref) for p in ac["notas"]})[:n + 1]

def acompanar(z, estilo, ch, t, C, ac, fuerza, ultimo):
    """Un compás de acompañamiento. ch: canales por papel."""
    raiz = cerca(ac["bajo"], 40); quinta = cerca((ac["raiz"] + 7) % 12, 47); V = voces(ac, 60); arp = [cerca(ac["raiz"], 55)] + voces(ac, 64)
    def b(o, d, n, v=82): "bajo" in ch and z.nota(ch["bajo"], t + o, d, n, v * fuerza)
    def a(o, d, n, v=62): "arp" in ch and z.nota(ch["arp"], t + o, d, n, v * fuerza)
    if "pad" in ch:
        for n in V: z.nota(ch["pad"], t, C * .98, n, 52 * fuerza)
    if estilo == "calmo":
        b(0, C / 2, raiz); b(C / 2, C / 2, quinta, 66)
        for i in range(C * 2): a(i / 2, 1.2, arp[[0, 1, 2, 3, 2, 1, 2, 1][i % 8] % len(arp)], 66 if i % 4 == 0 else 54)
    elif estilo == "marcha":
        for i in range(C): b(i, .7, raiz if i % 2 == 0 else quinta, 88 if i == 0 else 74)
        for i in range(C):
            for n in V: a(i + .5, .3, n, 58)
    elif estilo == "vals":
        b(0, .9, raiz, 90)
        for i in (1, 2):
            for n in V: a(i, .4, n, 60 - i * 4)
    elif estilo == "calipso":
        for o, n in ((0, raiz), (1.5, quinta), (3, raiz + 12 if raiz < 42 else raiz)): b(o, .8, n, 84)
        for o in (.5, 1, 2, 2.5, 3.5):
            for n in V: a(o, .28, n, 60)
    elif estilo == "motor":
        for i in range(C * 2): b(i / 2, .42, raiz + (12 if i % 4 == 3 else 0), 92 if i % 2 == 0 else 76)
        for i in range(C * 4): a(i / 4, .24, arp[[0, 2, 1, 3][i % 4] % len(arp)] + (12 if i % 8 > 3 else 0), 64 if i % 4 == 0 else 48)
    elif estilo == "funk":
        for o, n, v in ((0, raiz, 100), (.75, raiz, 72), (1.5, raiz + 12, 84), (2, raiz, 88), (2.75, quinta, 74), (3.5, raiz + 10, 76)): b(o, .35, n, v)
        for o in (.5, 1.25, 2.5, 3.25):
            for n in V: a(o, .2, n, 62)
    elif estilo == "forja":
        for o, n in ((0, raiz), (1, raiz), (1.5, quinta), (2, raiz), (3, raiz + 12), (3.5, quinta)): b(o, .4, n, 90 if o == 0 else 76)
        for i in range(C * 2): a(i / 2, .4, arp[[1, 3, 2, 3][i % 4] % len(arp)], 52)

BAT = {
    None: lambda z, t, C, i, u: None,
    "suave": lambda z, t, C, i, u: [z.golpe(t + k / 2, SHAKER, 44 if k % 2 == 0 else 28) for k in range(C * 2)] + ([z.golpe(t, TRIANG, 40)] if i % 4 == 0 else []),
    "marcha": lambda z, t, C, i, u: [z.golpe(t, BOMBO, 84), z.golpe(t + 2, BOMBO, 74)] + [z.golpe(t + o, CAJA, v) for o, v in ((1, 62), (1.75, 34), (2.5, 40), (3, 64), (3.5, 38), (3.75, 44))] + ([z.golpe(t, PLATILLO, 62)] if i % 8 == 0 else []) + ([z.golpe(t + 3 + k / 4, CAJA, 50 + k * 9) for k in range(4)] if u else []),
    "vals": lambda z, t, C, i, u: [z.golpe(t, BOMBO, 54), z.golpe(t + 1, PANDERO, 34), z.golpe(t + 2, PANDERO, 28)],
    "bosque": lambda z, t, C, i, u: [z.golpe(t, TRIANG, 30)] if i % 2 == 0 else [z.golpe(t + 2, SHAKER, 26)],
    "calipso": lambda z, t, C, i, u: [z.golpe(t + k / 2, SHAKER, 50 if k % 2 else 34) for k in range(8)] + [z.golpe(t + o, CONGA, v) for o, v in ((1, 56), (2.5, 50), (3, 64), (3.5, 58))] + [z.golpe(t, BOMBO, 70), z.golpe(t + 1.5, BOMBO, 52), z.golpe(t + 3, BOMBO, 60)],
    "rock": lambda z, t, C, i, u: [z.golpe(t + k / 2, HHC, 64 if k % 2 == 0 else 44) for k in range(8)] + [z.golpe(t + o, BOMBO, 104) for o in (0, .75, 2, 2.5)] + [z.golpe(t + o, CAJA, 98) for o in (1, 3)] + ([z.golpe(t, PLATILLO, 88)] if i % 8 == 0 else []) + ([z.golpe(t + 3 + k / 4, [CAJA, TOMA, TOMA, TOMB][k], 84 + k * 6) for k in range(4)] if u else []),
    "funk": lambda z, t, C, i, u: [z.golpe(t + k / 4, HHC, 58 if k % 4 == 0 else 36) for k in range(16) if k != 14] + [z.golpe(t + 3.5, HHA, 50)] + [z.golpe(t + o, BOMBO, 92) for o in (0, .75, 2.25)] + [z.golpe(t + o, CAJA, 82) for o in (1, 3)] + [z.golpe(t + 3, PALMA, 60)],
    "forja": lambda z, t, C, i, u: [z.golpe(t, BOMBO, 100), z.golpe(t + 2, BOMBO, 88), z.golpe(t + 1, YUNQUE, 42), z.golpe(t + 3, YUNQUE, 50), z.golpe(t + 3.5, YUNQUE, 30)] + [z.golpe(t + k / 2 + .25, SHAKER, 30) for k in range(8)] + ([z.golpe(t + 3 + k / 4, TOMB, 60 + k * 6) for k in range(4)] if u else []),
}

# Cada tema: compás, tempo, acompañamiento, batería, instrumentos por papel (número, volumen, paneo) y secciones (acordes, melodía).
# `plan` da el orden: sección, instrumentos que llevan la melodía, si lleva segunda voz y cuánta fuerza.
PROPIOS = {
    "albor": dict(C=4, bpm=96, est="calmo", bat="suave", ch=dict(bajo=(CONTRABAJO, 78, 60), arp=(GUITARRA, 74, 44), pad=(CUERDAS, 46, 74)), sec=dict(
        A=("G D/F# Em C G/B Am7 D G", "d5:1 g5:1.5 f#5:.5 g5:1 | a5:1 f#5:1.5 e5:.5 d5:1 | g5:1 b5:1.5 a5:.5 g5:1 | e5:3 c5:.5 d5:.5 | d5:1 g5:1.5 f#5:.5 g5:1 | a5:1 c6:1.5 b5:.5 a5:1 | f#5:1 a5:1 g5:1 f#5:1 | g5:3 r:1"),
        B=("Em Bm C G Am G/B C D", "b5:1.5 a5:.5 g5:1 e5:1 | f#5:2 d5:1 f#5:1 | g5:1.5 f#5:.5 e5:1 c5:1 | d5:3 d5:.5 e5:.5 | c5:1 e5:1 a5:1.5 g5:.5 | g5:1 d5:1 b5:1.5 a5:.5 | g5:1 e5:1 c6:1 b5:1 | a5:3 d5:1")),
        plan=[("A", [(FLAUTA, 84, 70)], 0, .9), ("B", [(CLARINETE, 80, 52)], 0, .95), ("A", [(FLAUTA, 80, 70), (GLOCK, 46, 84)], 1, 1)]),
    "marcha": dict(C=4, bpm=132, est="marcha", bat="marcha", ch=dict(bajo=(CONTRABAJO, 88, 60), arp=(PIZZ, 78, 40), pad=(CUERDAS, 50, 80)), sec=dict(
        A=("D A/C# Bm G D/F# G A A", "a4:.5 a4:.5 d5:1 f#5:1 a5:1 | g5:.75 f#5:.25 e5:2 a4:1 | b4:.5 b4:.5 d5:1 f#5:1 b5:1 | a5:.75 b5:.25 g5:2 r:1 | f#5:1 a5:1 d6:1.5 c#6:.5 | b5:1 g5:1 d5:1 b5:1 | a5:1.5 g5:.5 e5:1 c#5:1 | e5:3 a4:1"),
        Z=("D A/C# Bm G D/F# G A D", "a4:.5 a4:.5 d5:1 f#5:1 a5:1 | g5:.75 f#5:.25 e5:2 a4:1 | b4:.5 b4:.5 d5:1 f#5:1 b5:1 | a5:.75 b5:.25 g5:2 r:1 | f#5:1 a5:1 d6:1.5 c#6:.5 | b5:1 g5:1 d5:1 b5:1 | a5:1.5 g5:.5 e5:1 c#5:1 | d5:3 r:1"),
        B=("G A F#m Bm Em A D A", "b5:1.5 a5:.5 g5:1 d5:1 | c#6:1.5 b5:.5 a5:1 e5:1 | a5:1 c#6:1 f#5:2 | b5:1 d6:1 f#5:2 | g5:1 b5:1 e6:1.5 d6:.5 | c#6:1 a5:1 e5:1 g5:1 | f#5:1.5 g5:.5 a5:1 f#5:1 | e5:2 r:1 a4:1")),
        plan=[("A", [(TROMPETA, 84, 58)], 0, .95), ("Z", [(TROMPETA, 84, 58), (FLAUTIN, 48, 82)], 1, 1), ("B", [(CUERDAS, 84, 74), (FLAUTA, 70, 50)], 0, .92), ("Z", [(TROMPETA, 84, 58), (FLAUTIN, 48, 82), (GLOCK, 40, 90)], 1, 1.05)]),
    "costa": dict(C=4, bpm=104, est="calipso", bat="calipso", ch=dict(bajo=(BAJO, 84, 62), arp=(MARIMBA, 74, 40), pad=(CALIDO, 38, 80)), sec=dict(
        A=("F Bb C7 F F Bb C7 F", "c5:.5 f5:1 a5:.5 g5:1 f5:1 | d5:.5 f5:1 bb5:.5 a5:1 f5:1 | g5:.5 e5:1 g5:.5 bb5:1 g5:1 | a5:1.5 g5:.5 f5:2 | c5:.5 f5:1 a5:.5 c6:1 a5:1 | d6:1 bb5:.5 a5:.5 bb5:1 f5:1 | g5:.5 a5:.5 bb5:.5 g5:.5 e5:1 g5:1 | f5:3 r:1"),
        B=("Dm Am Bb F Gm C7 F C7", "a5:1.5 f5:.5 d5:1 f5:1 | e5:1.5 c5:.5 a4:1 c5:1 | d5:1 f5:1 bb5:1.5 a5:.5 | a5:1 g5:.5 f5:.5 c5:2 | bb5:1.5 a5:.5 g5:1 d5:1 | e5:1 g5:1 bb5:1 g5:1 | a5:1 f5:1 a5:1 c6:1 | g5:3 c5:1")),
        plan=[("A", [(TAMBORACERO, 106, 72)], 0, .92), ("A", [(TAMBORACERO, 102, 72), (FLAUTA, 60, 50)], 1, 1), ("B", [(FLAUTA, 86, 54)], 0, .95), ("A", [(TAMBORACERO, 106, 72), (MARIMBA, 60, 52)], 1, 1)]),
    "bosque": dict(C=3, bpm=112, est="vals", bat="bosque", ch=dict(bajo=(CELLO, 74, 56), arp=(PIZZ, 72, 42), pad=(CUERDAS2, 40, 84)), sec=dict(
        A=("Dm Dm Bb C Dm Gm A7 A7", "a4:1 d5:1 e5:1 | f5:2 e5:1 | d5:2 f5:1 | e5:2 c5:1 | a4:1 d5:1 f5:1 | g5:2 bb5:1 | a5:1.5 g5:.5 e5:1 | c#5:3"),
        Z=("Dm Dm Bb C Dm Gm A7 Dm", "a4:1 d5:1 e5:1 | f5:2 e5:1 | d5:2 f5:1 | e5:2 c5:1 | a4:1 d5:1 f5:1 | g5:2 bb5:1 | a5:1 g5:1 c#5:1 | d5:3"),
        B=("F C Gm Dm Bb F E7 A7", "c5:1 f5:1 a5:1 | g5:2 e5:1 | bb5:2 g5:1 | a5:3 | f5:1 bb5:1 d6:1 | c6:2 a5:1 | g#5:2 b5:1 | a5:2 g5:1")),
        plan=[("A", [(OCARINA, 84, 70)], 0, .85), ("Z", [(OCARINA, 80, 70), (CELESTA, 62, 86)], 0, .9), ("B", [(OBOE, 78, 54)], 0, 1), ("Z", [(OBOE, 70, 54), (CELESTA, 66, 86)], 1, .95), ("B", [(VIOLIN, 72, 72), (CELESTA, 50, 86)], 0, 1), ("Z", [(OCARINA, 82, 70), (CELESTA, 60, 86)], 1, .85)]),
    "jacaranda": dict(C=3, bpm=152, est="vals", bat="vals", ch=dict(bajo=(CONTRABAJO, 90, 62), arp=(GUITARRA, 84, 42), pad=(CUERDAS, 34, 84)), sec=dict(
        A=("Am Am E7 E7 E7 E7 Am Am A7 A7 Dm Dm Am E7 Am Am", "e5:1 a5:1 c6:1 | b5:2 a5:1 | g#5:1 b5:1 d6:1 | b5:2 g#5:1 | e5:1 g#5:1 b5:1 | d6:2 b5:1 | c6:1 b5:1 a5:1 | e5:3 | e5:1 g5:1 c#6:1 | e6:2 c#6:1 | d6:1 a5:1 f5:1 | a5:3 | c6:1 b5:1 a5:1 | g#5:1 b5:1 e5:1 | a5:3 | r:3"),
        B=("A A Bm E7 E7 E7 A A A A7 D Dm A E7 A A", "c#6:2 b5:1 | a5:1 e5:1 a5:1 | d6:2 c#6:1 | b5:3 | g#5:1 b5:1 d6:1 | e6:2 d6:1 | c#6:1 b5:1 a5:1 | e5:3 | c#6:2 b5:1 | a5:1 c#6:1 e6:1 | f#6:2 e6:1 | d6:1 a5:1 f5:1 | e5:1 a5:1 c#6:1 | b5:1 c#6:1 g#5:1 | a5:3 | r:3")),
        plan=[("A", [(BANDONEON, 76, 56)], 0, .95), ("B", [(BANDONEON, 64, 56), (VIOLIN, 68, 78)], 0, 1), ("A", [(VIOLIN, 78, 76)], 0, .92), ("B", [(BANDONEON, 70, 56), (VIOLIN, 70, 78)], 1, 1.04)]),
    "forja": dict(C=4, bpm=100, est="forja", bat="forja", ch=dict(bajo=(BAJO, 92, 62), arp=(MARIMBA, 64, 42), pad=(CORNO, 40, 80)), sec=dict(
        A=("Em Em C D Em Em Am B7", "e5:1.5 g5:.5 b5:1 a5:1 | g5:1 f#5:1 e5:2 | e5:1.5 g5:.5 c6:1 b5:1 | a5:3 f#5:1 | e5:1.5 g5:.5 b5:1 d6:1 | b5:2 g5:2 | a5:1 c6:1 b5:1 a5:1 | b5:2 d#5:1 f#5:1"),
        B=("G D Em Bm C G Am B7", "d5:1 g5:1 b5:2 | a5:1.5 g5:.5 f#5:2 | g5:1 f#5:1 e5:1 b4:1 | d5:3 r:1 | e5:1 g5:1 c6:2 | b5:1.5 a5:.5 g5:2 | c6:1 b5:1 a5:1 e5:1 | d#5:2 f#5:1 b4:1")),
        plan=[("A", [(CLARINETE, 86, 56)], 0, .92), ("A", [(CLARINETE, 74, 56), (SORDINA, 58, 76)], 1, 1), ("B", [(CORNO, 90, 70)], 0, .98), ("A", [(BRONCES, 66, 64), (CLARINETE, 62, 48)], 1, 1.04)]),
    "voltaje": dict(C=4, bpm=118, est="funk", bat="funk", ch=dict(bajo=(SLAP, 88, 62), arp=(4, 74, 42), pad=(CALIDO, 38, 84)), sec=dict(
        A=("Am7 D Am7 D F G Am Am", "a5:.75 c6:.25 r:.5 a5:.5 g5:.5 e5:1.5 | f#5:.75 a5:.25 r:.5 f#5:.5 e5:.5 d5:1.5 | a5:.75 c6:.25 r:.5 d6:.5 c6:.5 a5:1.5 | c6:.5 a5:.5 f#5:1 d5:2 | c6:1.5 a5:.5 f5:2 | d6:1.5 b5:.5 g5:2 | e6:1 d6:.5 c6:.5 b5:.5 a5:1.5 | a5:2 r:2"),
        B=("F G Em Am F G A A", "a5:2 c6:2 | b5:2 d6:2 | g5:1 b5:1 e6:2 | c6:1.5 b5:.5 a5:2 | a5:1 c6:1 f6:2 | d6:1.5 b5:.5 g5:2 | a5:1 c#6:1 e6:2 | e6:4")),
        plan=[("A", [(CUADRADA, 42, 70)], 0, .95), ("A", [(CUADRADA, 40, 70), (VIBRA, 66, 48)], 1, 1), ("B", [(CUERDAS, 78, 76), (VIBRA, 56, 48)], 0, .95), ("A", [(CUADRADA, 41, 70), (BRONCES, 46, 54)], 1, 1.04)]),
    "salvaje": dict(C=4, bpm=168, est="motor", bat="rock", ch=dict(bajo=(SINTEBAJO, 64, 62), arp=(CUADRADA, 30, 34), pad=(CUERDAS, 56, 86)), intro=[("Cm G", "c6:.25 b5:.25 bb5:.25 a5:.25 ab5:.25 g5:.25 f#5:.25 f5:.25 b5:.25 bb5:.25 a5:.25 ab5:.25 g5:.25 f#5:.25 f5:.25 e5:.25 | eb5:.5 r:.5 eb5:.5 r:.5 g5:.25 ab5:.25 a5:.25 bb5:.25 b5:1", [(BRONCES, 74, 64), (XILO, 58, 84)])], sec=dict(
        A=("Cm Cm Ab Bb Cm Cm Fm G", "c5:.5 c5:.5 eb5:.5 g5:.5 r:.5 g5:.5 f5:.5 eb5:.5 | g5:1.5 eb5:.5 c5:2 | c5:.5 c5:.5 eb5:.5 ab5:.5 r:.5 ab5:.5 g5:.5 eb5:.5 | f5:1.5 d5:.5 bb4:2 | c5:.5 c5:.5 eb5:.5 g5:.5 r:.5 c6:.5 bb5:.5 g5:.5 | c6:1.5 bb5:.5 g5:2 | ab5:.5 g5:.5 f5:.5 c5:.5 f5:.5 ab5:.5 c6:1 | b5:1 g5:.5 f5:.5 d5:1 g5:1"),
        B=("Eb Bb Cm Gm Ab Eb Fm G", "g5:1.5 ab5:.5 bb5:2 | f5:1.5 g5:.5 f5:1 d5:1 | eb5:1.5 f5:.5 g5:2 | d5:3 bb4:1 | c6:1.5 bb5:.5 ab5:2 | g5:1.5 ab5:.5 bb5:1 g5:1 | ab5:1 g5:1 f5:1 c6:1 | b5:2 d6:2")),
        plan=[("A", [(TROMPETA, 92, 60)], 0, .95), ("A", [(TROMPETA, 86, 60), (CUADRADA, 40, 80)], 1, 1), ("B", [(CUERDAS, 92, 74), (CORNO, 74, 50)], 0, .98), ("A", [(BRONCES, 78, 64), (CUADRADA, 40, 82)], 1, 1.05), ("B", [(TROMPETA, 86, 60), (CUERDAS, 78, 78)], 1, 1.05)]),
    "umbra_c": dict(C=4, bpm=150, est="motor", bat="rock", ch=dict(bajo=(SINTEBAJO, 70, 62), arp=(SIERRA, 26, 36), pad=(ORGANO, 44, 84)), sec=dict(
        A=("Em F Em F Am Bb B7 B7", "e5:.75 e5:.75 g5:.5 b5:1 bb5:1 | a5:1.5 f5:.5 c5:2 | e5:.75 e5:.75 g5:.5 b5:1 d6:1 | c6:1.5 a5:.5 f5:2 | e5:.75 a5:.75 c6:.5 b5:1 a5:1 | bb5:.75 d6:.75 f6:.5 d6:2 | d#6:1 b5:1 a5:1 f#5:1 | b5:3 r:1"),
        B=("Em D C B7 Em D C B7", "g5:2 b5:2 | a5:3 f#5:1 | g5:2 e5:2 | f#5:3 d#5:1 | g5:1 b5:1 e6:2 | d6:3 a5:1 | c6:1 b5:1 g5:1 e5:1 | d#5:1 f#5:1 b5:2")),
        plan=[("A", [(BRONCES, 80, 60)], 0, .95), ("A", [(BRONCES, 76, 60), (SIERRA, 34, 82)], 1, 1), ("B", [(CORO, 92, 74), (CUERDAS, 66, 52)], 0, 1), ("A", [(BRONCES, 80, 60), (XILO, 52, 84)], 1, 1.05), ("B", [(CORO, 86, 74), (TROMPETA, 76, 54)], 1, 1.05)]),
    "alba": dict(C=4, bpm=72, est="calmo", bat=None, ch=dict(bajo=(CELLO, 72, 58), arp=(ARPA, 86, 42), pad=(CUERDAS2, 62, 80)), sec=dict(
        A=("C G/B Am F C/E Dm7 G G7", "g4:1 c5:1.5 b4:.5 c5:1 | d5:1 b4:1.5 a4:.5 g4:1 | c5:1 e5:1.5 d5:.5 c5:1 | a4:3 c5:1 | g4:1 c5:1.5 b4:.5 c5:1 | d5:1 f5:1.5 e5:.5 d5:1 | b4:1 d5:1 g5:2 | f5:2 d5:2"),
        B=("F G Em Am F G C C", "a5:1.5 g5:.5 f5:1 c5:1 | b4:1 d5:1 g5:2 | g5:1.5 e5:.5 b4:2 | c5:1 e5:1 a5:2 | a5:1 c6:1 a5:1 f5:1 | g5:1 b5:1 d6:1 b5:1 | c6:4 | g5:4")),
        plan=[("A", [(FLAUTA, 82, 70)], 0, .85), ("B", [(VIOLIN, 78, 58), (CORO, 60, 74)], 0, .95), ("A", [(CORO, 84, 72), (GLOCK, 44, 88)], 1, 1), ("B", [(CUERDAS, 92, 60), (CORO, 72, 76), (CORNO, 60, 46)], 1, 1.05)]),
    "encuentro": dict(C=4, bpm=144, est="marcha", bat="marcha", ch=dict(bajo=(CONTRABAJO, 92, 62), arp=(PIZZ, 80, 42)), sec=dict(
        A=("Gm Gm Eb D7", "g5:.5 r:.5 g5:.25 a5:.25 bb5:.5 a5:.5 g5:.5 d5:1 | g5:.5 r:.5 g5:.25 a5:.25 bb5:.5 d6:.5 c6:.5 bb5:1 | g5:.5 bb5:.5 eb6:1 d6:.5 bb5:.5 g5:1 | f#5:.5 a5:.5 c6:.5 a5:.5 d5:1 r:1")),
        plan=[("A", [(TROMPETA, 86, 60)], 0, .95), ("A", [(TROMPETA, 82, 60), (XILO, 56, 84)], 1, 1)]),
}

def compas(z, spec):
    """Arma un tema propio y devuelve (pulsos de introducción, pulsos del bucle)."""
    C = spec["C"]; ch = {k: z.pista(*v) for k, v in spec["ch"].items()}; t = 0
    def cantar(t0, mel, acs, ins, dos, f):
        t = t0
        for n, d in melodia(mel):
            if n is not None:
                v = (96 if (t - t0) % C == 0 else 88 if (t - t0) % 1 == 0 else 80) * f
                for i, x in enumerate(ins): z.nota(z.pista(*x), t, d * .96, n + (12 if x[0] in (FLAUTIN, GLOCK, CELESTA) else 0), v * (1 if i == 0 else .82))
                if dos and d >= .5: # segunda voz: la nota del acorde que queda abajo, a una tercera o más
                    ac = acs[int((t - t0) // C)]; m = next((n - k for k in range(3, 10) if (n - k) % 12 in ac["notas"]), None)
                    if m: z.nota(z.pista(*ins[0]), t, d * .94, m, v * .66)
            t += d
        assert abs(t - t0 - C * len(acs)) < 1e-6, (mel[:40], t - t0, C * len(acs))
    for acs, mel, ins in spec.get("intro", []):
        A = [acorde(a) for a in acs.split()]; cantar(t, mel, A, ins, 0, 1.05)
        for i, a in enumerate(A): acompanar(z, "motor", ch, t + i * C, C, a, .9, False); z.golpe(t + i * C, PLATILLO, 90); z.golpe(t + i * C, BOMBO, 100)
        t += C * len(A)
    ini = t
    for _ in range(2):
        for s, ins, dos, f in spec["plan"]:
            acs, mel = spec["sec"][s]; A = [acorde(a) for a in acs.split()]; cantar(t, mel, A, ins, dos, f)
            for i, a in enumerate(A): acompanar(z, spec["est"], ch, t + i * C, C, a, f, i == len(A) - 1); BAT[spec["bat"]](z, t + i * C, C, i, i == len(A) - 1)
            t += C * len(A)
    return ini, (t - ini) / 2


# ---------- Arreglos de las partituras de Yubatake ----------
# Por canal: lista de (instrumento, octavas, volumen, paneo). `bat`: canal → "kit" (bombo y caja según el pulso), "caja", "bombo", "plato", "gong", "suave".
# `pad` agrega cuerdas suaves con las notas largas; `bucle` False para piezas cortas.
ARREGLOS = {
    "titulo": ("mainTheme", {0: [(FLAUTA, 0, 88, 72), (CUERDAS, 0, 74, 50)], 1: [(ARPA, 0, 92, 42)], 2: [(CELLO, 0, 86, 60)]}, {}, dict(pad=CUERDAS2)),
    "pueblo": ("town", {0: [(FLAUTADULCE, 0, 84, 70)], 1: [(GUITARRA, 0, 84, 44)], 2: [(GUITARRA, 0, 66, 84)], 3: [(PIZZ, 0, 70, 54)], 4: [(CONTRABAJO, 0, 92, 62)]}, {5: "suave"}, dict(pad=CUERDAS)),
    "puerto": ("docks", {0: [(BANDONEON, 0, 70, 58), (FLAUTA, 1, 60, 78)], 1: [(ACERO, 0, 82, 42)], 2: [(CONTRABAJO, 0, 94, 62)]}, {3: "suave"}, {}),
    "ruta": ("fields", {0: [(CORNO, 0, 92, 60), (FLAUTA, 1, 64, 78)], 1: [(PIZZ, 0, 82, 42)], 2: [(CONTRABAJO, 0, 90, 62)], 3: [(CUERDAS, 0, 84, 76)]}, {4: "suave", 5: "suave"}, dict(pad=CUERDAS)),
    "nieve": ("mysticIsle", {2: [(OCARINA, 0, 86, 70), (CELESTA, 1, 56, 86)], 0: [(CUERDAS2, 0, 76, 80), (ARPA, 0, 60, 44)], 1: [(CUERDAS2, 0, 74, 46)], 4: [(CELLO, 0, 88, 62)]}, {}, {}),
    "gimnasio": ("royalCourt", {0: [(TROMPETA, 0, 88, 58), (CUERDAS, 0, 60, 80)], 1: [(BRONCES, 0, 60, 44)]}, {3: "kit3"}, dict(pad=CUERDAS)),
    "princesa": ("princess", {0: [(VIOLIN, 0, 72, 58), (CAJITA, 0, 66, 84)], 1: [(FLAUTA, 0, 64, 78)], 2: [(ARPA, 0, 84, 44)]}, {}, dict(pad=CUERDAS2)),
    "batalla": ("battle", {0: [(TROMPETA, 0, 96, 58), (CUERDAS, 1, 66, 80)], 1: [(SINTEBAJO, 0, 64, 62)], 2: [(BRONCES, 0, 66, 44), (CUADRADA, 0, 34, 86)]}, {3: "kit"}, dict(pad=CUERDAS)),
    "cueva": ("labyrinth", {0: [(VIBRA, 0, 88, 72)], 1: [(PIZZ, 0, 78, 44)], 2: [(CONTRABAJO, 0, 92, 60)]}, {3: "suave"}, dict(pad=CALIDO)),
    "mazmorra": ("dungeon", {0: [(CLARINETE, 0, 78, 70)], 1: [(ARPA, 0, 82, 44)], 2: [(CELLO, 0, 94, 60)]}, {3: "suave"}, dict(pad=CUERDAS2)),
    "templo": ("temple", {0: [(CORO, 0, 92, 70), (CAMPANAS, 1, 40, 84)], 1: [(CUERDAS2, 0, 84, 48)], 2: [(CELLO, 1, 90, 62)]}, {}, dict(pad=CORO)),
    "centro": ("inn", {0: [(VIBRA, 0, 88, 70), (FLAUTA, 0, 56, 50)], 1: [(PIANO, 0, 74, 44)], 2: [(CONTRABAJO, 0, 90, 62)]}, {3: "suave"}, dict(pad=CUERDAS)),
    "tienda": ("shop", {0: [(XILO, 1, 58, 76), (CLARINETE, 0, 78, 56)], 1: [(PIZZ, 0, 82, 42)], 2: [(CONTRABAJO, 0, 92, 62)]}, {3: "suave"}, {}),
    "taberna": ("tavern", {2: [(BANDONEON, 0, 74, 58), (VIOLIN, 0, 48, 82)], 0: [(GUITARRA, 0, 86, 42)], 1: [(ACERO, 0, 76, 86)]}, {}, {}),
    "umbra": ("machineRoom", {0: [(SINTEBAJO, 0, 55, 58)], 1: [(SORDINA, 0, 78, 72), (SIERRA, 0, 24, 40)], 2: [(BAJO, 0, 92, 62)]}, {3: "bombo", 4: "plato", 5: "caja"}, dict(pad=ORGANO)),
    "lider": ("battleBoss", {0: [(BRONCES, 0, 84, 58), (CUERDAS, 0, 70, 80)], 1: [(CUERDAS, 0, 78, 42), (PIANO, 0, 58, 84)], 6: [(TIMBAL, 0, 90, 62)], 2: [(SINTEBAJO, 0, 60, 62), (CELLO, 0, 80, 56)]}, {3: "caja", 5: "plato", 4: "gong"}, dict(pad=CORO)),
    "campeon": ("battleFinal", {0: [(TROMPETA, 0, 92, 56), (CUADRADA, 0, 28, 84)], 6: [(CORNO, 0, 96, 66), (CORO, 0, 80, 80)], 2: [(CUERDAS, 0, 78, 46)], 1: [(SINTEBAJO, 0, 64, 62), (CUERDAS, 0, 48, 76)]}, {3: "caja", 4: "bombo", 5: "plato"}, dict(pad=CORO)),
    "final": ("winBattleFinal", {0: [(CUERDAS, 0, 88, 60), (FLAUTA, 0, 62, 78)], 6: [(CORNO, 0, 84, 50)], 1: [(CUERDAS, 0, 76, 80)], 4: [(ARPA, 0, 76, 40)], 7: [(TROMPETA, 0, 96, 70)], 8: [(TROMPETA, 0, 92, 56)], 2: [(CELLO, 0, 92, 62)]}, {3: "bombo", 5: "plato"}, dict(bucle=False)),
    "gloria": ("winBattleBoss", {0: [(TROMPETA, 0, 104, 60)], 1: [(BRONCES, 0, 78, 46), (CUERDAS, 0, 70, 80)], 2: [(TUBA, 0, 92, 62)]}, {3: "caja", 4: "plato"}, dict(bucle=False)),
    "victoria": ("winBattle", {0: [(TROMPETA, 0, 104, 60), (FLAUTA, 1, 60, 78)], 1: [(BRONCES, 0, 76, 48)], 2: [(TUBA, 0, 92, 62)]}, {3: "caja"}, dict(bucle=False)),
    "medalla": ("winBattleBig", {0: [(TROMPETA, 0, 104, 58)], 1: [(TROMPETA, 0, 90, 74)], 2: [(BRONCES, 0, 84, 62), (TIMBAL, 0, 60, 62)]}, {3: "caja"}, dict(bucle=False)),
    "nivel": ("levelUp", {0: [(TROMPETA, 0, 100, 60), (GLOCK, 1, 60, 80)], 1: [(BRONCES, 0, 74, 48)], 2: [(TUBA, 0, 80, 62)]}, {}, dict(bucle=False)),
    "objeto": ("discovery", {0: [(FLAUTA, 0, 88, 60), (GLOCK, 1, 66, 80)], 1: [(ARPA, 0, 80, 46)], 2: [(CUERDAS, 0, 74, 64)]}, {}, dict(bucle=False)),
    "captura": ("joinParty", {0: [(TROMPETA, 0, 98, 60), (GLOCK, 1, 64, 82)], 1: [(BRONCES, 0, 74, 46)], 2: [(CUERDAS, 0, 74, 64)]}, {}, dict(bucle=False)),
    "curar": ("characterRevived", {0: [(CELESTA, 0, 96, 70), (FLAUTA, 0, 70, 54)], 1: [(ARPA, 0, 84, 44)], 2: [(CUERDAS, 0, 76, 64)]}, {}, dict(bucle=False)),
    "dormir": ("goodNight", {0: [(CAJITA, 0, 100, 70), (FLAUTA, 0, 60, 52)], 1: [(CUERDAS2, 0, 74, 46)], 2: [(CELLO, 0, 80, 62)]}, {}, dict(bucle=False)),
    "derrota": ("gameOver", {0: [(OBOE, 0, 86, 64)], 1: [(CUERDAS2, 0, 82, 46)], 2: [(CELLO, 0, 88, 70)]}, {}, dict(bucle=False)),
}

def arreglar(z, mid, canales, bat, op):
    m = mido.MidiFile(mid); q = m.ticks_per_beat; tempos, notas, abiertas, C = [], [], {}, 4
    for tr in m.tracks:
        t = 0
        for x in tr:
            t += x.time
            if x.type == "set_tempo": tempos.append((t / q, x.tempo))
            elif x.type == "time_signature" and t == 0: C = x.numerator * 4 / x.denominator
            elif x.type == "note_on" and x.velocity: abiertas[x.channel, x.note] = (t, x.velocity)
            elif x.type in ("note_on", "note_off") and (x.channel, x.note) in abiertas: a, v = abiertas.pop((x.channel, x.note)); notas.append((a / q, (t - a) / q, x.channel, x.note, v))
    notas.sort(); fin = max(a + d for a, d, *_ in notas); L = C * max(1, np.ceil(fin / C - .02)); tempos = sorted(tempos) or [(0, 500000)]; loop = op.get("bucle", True); med = {c: np.median([n[4] for n in notas if n[2] == c]) for c in {n[2] for n in notas}}
    for r in range(2 if loop else 1):
        for a, d, c, n, v in notas:
            t = a + r * L; k = (v / med[c]) ** .7
            if c in bat:
                b, w = bat[c], a % C
                if b == "suave": z.golpe(t, SHAKER if w % 1 else HHC, (34 if w % 1 else 46) * k); w == 0 and z.golpe(t, BOMBO, 54); w == 2 and C == 4 and z.golpe(t, BOMBO, 40)
                elif b == "kit": z.golpe(t, HHC, (60 if w % 1 == 0 else 42) * k); w in (0, 2, 2.5) and z.golpe(t, BOMBO, 104); w in (1, 3) and z.golpe(t, CAJA, 98); a % (C * 8) == 0 and z.golpe(t, PLATILLO, 88)
                elif b == "kit3": z.golpe(t, CAJA, (56 if w % 1 == 0 else 38) * k); w == 0 and z.golpe(t, BOMBO, 92); a % (C * 8) == 0 and z.golpe(t, PLATILLO, 70)
                else: z.golpe(t, dict(caja=CAJA, bombo=BOMBO, plato=PLATILLO, gong=PLATILLO)[b], dict(caja=80, bombo=92, plato=66, gong=84)[b] * k)
            else:
                for i, o, vol, pan in canales.get(c, []): z.nota(z.pista(i, vol, pan), t, d, max(12, min(115, n + 12 * o)), 88 * k)
        if op.get("pad"): # acorde de cada compás con las clases de nota que más suenan
            mel = [x for x in notas if x[2] in canales]; p = z.pista(op["pad"], 60, 84, 70)
            for i in range(int(L / C)):
                peso = np.zeros(12)
                for a, d, _, n, _ in mel: peso[n % 12] += max(0, min(a + d, (i + 1) * C) - max(a, i * C))
                for pc in [int(x) for x in np.argsort(-peso)[:3] if peso[x] > .22 * peso.max() > 0]: z.nota(p, i * C + r * L, C * .97, cerca(pc, 60), 50)
    reales = [(t + r * L, u) for r in range(2 if loop else 1) for t, u in tempos]
    if loop and len(tempos) > 1: reales.append((L, tempos[0][1]))
    return (0, L if loop else None), sorted(reales), fin


def segundos(tempos, p):
    s = 0
    for i, (t, u) in enumerate(tempos):
        if t >= p: break
        s += (min(p, tempos[i + 1][0] if i + 1 < len(tempos) else p) - t) * u / 1e6
    return s

def grabar(nombre, tux, td, volumen=-17.5):
    mid, wav, sal = Path(td) / f"{nombre}.mid", Path(td) / f"{nombre}.wav", RAIZ / "assets/music" / f"{nombre}.mp3"
    if nombre in PROPIOS:
        s = PROPIOS[nombre]; z = Mezcla(s["bpm"]); ini, L = compas(z, s); tempos = [(0, 6e7 / s["bpm"])]; z.guardar(mid); fin = None
    else:
        src, canales, bat, op = ARREGLOS[nombre]; f = next((tux / "mods/tuxemon/music").glob(f"JRPGCollection*/midi/JRPG_{src}.mid")); z = Mezcla(120); (ini, L), tempos, fin = arreglar(z, f, canales, bat, op); z.guardar(mid, tempos)
    subprocess.run(["fluidsynth", "-ni", "-g", "0.45", "-r", str(SR), "-o", "synth.reverb.room-size=0.55", "-o", "synth.reverb.level=0.55", "-F", str(wav), SF, str(mid)], check=True, capture_output=True)
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-f", "f32le", "-ac", "2", "-"], check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
    s0 = segundos(tempos, ini)
    if L:
        l = segundos(tempos, ini + L) - s0; p, q = round((s0 + COLA) * SR), round((s0 + COLA + l) * SR); w = round(CRUCE * SR); k = np.linspace(0, 1, w)[:, None]; a[q - w:q] = a[q - w:q] * (1 - k) + a[p - w:p] * k; a[q:q + SR // 5] = a[p:p + SR // 5]; a = a[:q + SR // 5]
    else:
        l = 0; a = a[:round((segundos(tempos, fin) + 1.6) * SR)]; w = min(len(a), SR); a[-w:] *= np.linspace(1, 0, w)[:, None]
    n = len(a) // 4410; E = np.sqrt((a[:n * 4410] ** 2).reshape(n, -1).mean(1)); g = 10 ** (volumen / 20) / np.sqrt(np.mean(E[E > E.max() * .15] ** 2)); a = np.tanh(a * g * .95) / .98
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-ar", "32000", "-joint_stereo", "1", "-b:a", "80k", "-map_metadata", "-1", str(sal)], input=a.astype("<f4").tobytes(), check=True)
    return nombre, [round(float(s0 + COLA), 4), round(float(s0 + COLA + l), 4)] if L else None, round(len(a) / SR, 1), float(np.abs(a).max())

if __name__ == "__main__":
    tux = Path(sys.argv[1]); todos = [*ARREGLOS, *PROPIOS]; pedidos = sys.argv[2:] or todos; J = RAIZ / "data/musica.json"; info = json.loads(J.read_text()) if J.exists() else {}
    with tempfile.TemporaryDirectory() as td, ThreadPoolExecutor(4) as ex:
        for n, b, d, pico in ex.map(lambda n: grabar(n, tux, td), pedidos): info[n] = b; print(f"{n:10} {d:6.1f} s  bucle {b}  pico {pico:.2f}")
    J.write_text(json.dumps({k: info[k] for k in todos if k in info}, separators=(",", ":")) + "\n")
