"""Draws the animal and fish charts used across the site and writes public/cuts.svg and
src/lib/cuts.json.

Each drawing is an outline plus cut lines. The cut lines are subtracted from the outline, and the
pieces that fall out are named by a point inside them.

    pip install shapely numpy && python scripts/draw_cuts.py
"""
import hashlib
import json
import math
import pathlib
import sys

from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

GAP = 7


def curve(pts, closed=True, n=10):
    """Catmull-Rom through the points. A third value of 1 marks a hard corner."""
    out, N = [], len(pts)
    P = lambda i: pts[i % N] if closed else pts[max(0, min(N - 1, i))]
    for i in range(N if closed else N - 1):
        p0, p1, p2, p3 = P(i - 1), P(i), P(i + 1), P(i + 2)
        m1 = (0, 0) if len(p1) > 2 else ((p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2)
        m2 = (0, 0) if len(p2) > 2 else ((p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2)
        for k in range(n):
            t = k / n
            a, b = 2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t
            c, d = -2 * t**3 + 3 * t**2, t**3 - t**2
            out.append(tuple(a * p1[j] + b * m1[j] + c * p2[j] + d * m2[j] for j in (0, 1)))
    if not closed:
        out.append(pts[-1][:2])
    return out


def shape(*pts):
    return Polygon(curve(list(pts))).buffer(0)


def line(*pts, w=GAP, smooth=True):
    return LineString(curve(list(pts), closed=False) if smooth and len(pts) > 2 else [p[:2] for p in pts]).buffer(w / 2, cap_style=2)


def limb(pts, widths):
    """A tapering stroke, for tails, legs and tentacles."""
    c = curve(pts, closed=False)
    ws = curve([(i, w) for i, w in enumerate(widths)], closed=False)
    return unary_union([
        Point(a).buffer(wa[1] / 2).union(Point(b).buffer(wb[1] / 2)).convex_hull
        for a, b, wa, wb in zip(c, c[1:], ws, ws[1:])
    ])


def ell(x, y, rx, ry, rot=0):
    return affinity.rotate(affinity.scale(Point(x, y).buffer(1, 32), rx, ry), rot)


def path(g):
    polys = [g] if isinstance(g, Polygon) else [p for p in getattr(g, 'geoms', []) if isinstance(p, Polygon)]
    d = ''
    for p in polys:
        for r in [p.exterior, *p.interiors]:
            c = list(r.simplify(0.5).coords)[:-1]
            d += 'M' + 'L'.join(f'{round(x, 1):g} {round(y, 1):g}' for x, y in c) + 'Z'
    return d


def drawing(body, cuts, names, back=None, marks=None, soft=3):
    """names: {part: [(x, y), ...]} seed points. Pieces without a name go to 'rest'."""
    left = body.difference(unary_union(cuts)) if cuts else body
    pieces = list(left.geoms) if isinstance(left, MultiPolygon) else [left]
    parts, used = {}, set()
    for name, seeds in names.items():
        got = []
        for s in seeds:
            i = next((i for i, p in enumerate(pieces) if p.contains(Point(s))), None)
            if i is None or i in used:
                print('  seed problem', name, s, 'already used' if i in used else 'outside')
                continue
            used.add(i)
            got.append(pieces[i])
        if got:
            parts[name] = unary_union(got).buffer(-soft).buffer(soft * 2).buffer(-soft)
    rest = [p for i, p in enumerate(pieces) if i not in used and p.area > 60]
    everything = [body] + ([back] if back is not None else [])
    x0, y0, x1, y1 = unary_union(everything).bounds
    pad = 6
    out = {
        'viewBox': [round(v) for v in (x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)],
        'parts': {k: {'d': path(v), 'at': [round(c) for c in v.representative_point().coords[0]]} for k, v in parts.items()},
    }
    if rest:
        out['rest'] = path(unary_union(rest).buffer(-1).buffer(1))
    if back is not None:
        out['back'] = path(back.difference(body.buffer(GAP * 0.8)))
    if marks is not None:
        out['marks'] = path(marks)
    return out


D = {}

# ---------------------------------------------------------------- beef
cow = shape(
    (188, 112), (255, 116), (345, 98), (430, 112), (560, 120), (680, 112), (770, 96), (850, 108), (898, 145),
    (912, 230), (900, 320), (872, 400), (884, 446), (872, 520), (868, 575), (882, 612, 1), (815, 612, 1),
    (826, 572), (826, 510), (814, 452), (782, 405), (740, 374), (690, 398), (570, 432), (450, 428),
    (412, 430), (402, 480), (396, 520), (388, 572), (400, 612, 1), (334, 612, 1), (344, 572), (340, 515),
    (324, 440), (284, 398), (258, 350), (236, 296), (206, 266), (176, 272), (136, 304), (96, 326),
    (62, 318), (48, 288), (62, 258), (96, 206), (128, 150), (152, 120),
)
horn = limb([(168, 122), (140, 98), (132, 62)], [26, 18, 4])
cow = cow.union(horn)
cowback = unary_union([
    limb([(892, 130), (934, 190), (938, 290), (932, 360)], [18, 14, 11, 10]),
    ell(930, 392, 16, 42, -4),
    shape((420, 380), (490, 390), (478, 450), (470, 520), (464, 570), (476, 604, 1), (414, 604, 1), (424, 570), (426, 500)),
    shape((700, 360), (800, 380), (770, 440), (776, 500), (764, 566), (776, 604, 1), (714, 604, 1), (724, 566), (726, 500), (712, 440)),
])
ear = shape((186, 142), (226, 130), (268, 150), (238, 176), (200, 170))
D['cow'] = drawing(
    cow,
    [
        ear.buffer(GAP).difference(ear),
        line((222, 60), (236, 180), (206, 300)).difference(ear.buffer(GAP)),
        line((338, 60), (320, 200), (262, 330)),
        line((455, 60), (448, 300), (446, 460)),
        line((248, 338), (340, 318), (448, 322)),
        line((262, 434), (450, 408)),
        line((446, 306), (600, 312), (752, 320)),
        line((590, 60), (590, 314)),
        line((590, 440), (596, 310)),
        line((588, 244), (650, 236), (722, 246)),
        line((728, 60), (716, 190), (738, 320)),
        line((940, 196), (840, 236), (724, 262)),
        line((738, 316), (760, 350), (742, 390)),
        line((770, 392), (840, 372), (930, 388)),
    ],
    {
        'neck': [(280, 220)], 'chuck': [(390, 220)], 'brisket': [(360, 372)], 'shank': [(368, 500), (850, 480)],
        'ribeye': [(520, 210)], 'striploin': [(655, 170)], 'tenderloin': [(655, 278)], 'rump': [(800, 170)],
        'round': [(830, 310)], 'plate': [(520, 370)], 'flank': [(660, 350)],
    },
    back=cowback,
    marks=unary_union([ell(122, 208, 7, 9), ell(66, 284, 5, 8, 20)]),
)

# ---------------------------------------------------------------- pork
pig = shape(
    (205, 188), (260, 150), (350, 118), (470, 104), (600, 108), (720, 122), (810, 160), (858, 230), (866, 310),
    (842, 390), (822, 440), (826, 490), (820, 530), (832, 562, 1), (768, 562, 1), (776, 526), (766, 480),
    (738, 442), (690, 428), (580, 446), (470, 444), (418, 436), (404, 480), (400, 526), (410, 562, 1),
    (348, 562, 1), (356, 524), (350, 470), (326, 420), (290, 392), (250, 384), (200, 376), (150, 362),
    (104, 358), (76, 362), (62, 340), (64, 306), (78, 290), (118, 284), (150, 258), (176, 216),
)
pigear = shape((196, 176), (172, 146), (158, 110), (206, 124), (250, 152), (262, 200), (240, 236), (214, 214))
pig = pig.union(pigear)
curl = [(852 + 0, 196), (884, 176), (912, 190), (910, 220), (886, 222), (884, 196), (914, 170), (940, 172)]
pigback = unary_union([
    limb(curl, [17, 16, 15, 14, 14, 13, 11, 7]),
    shape((430, 400), (500, 410), (478, 470), (476, 520), (486, 554, 1), (426, 554, 1), (434, 518), (430, 470)),
    shape((660, 400), (760, 410), (726, 470), (730, 520), (740, 554, 1), (680, 554, 1), (688, 518), (680, 470)),
])
D['pig'] = drawing(
    pig,
    [
        pigear.buffer(GAP).difference(pigear).intersection(Polygon([(150, 160), (300, 130), (300, 260), (190, 260)])),
        line((292, 80), (300, 230), (262, 420)),
        line((420, 80), (412, 200), (416, 260)),
        line((284, 262), (350, 252), (418, 256)),
        line((416, 250), (440, 340), (428, 460)),
        line((416, 256), (560, 262), (700, 262)),
        line((560, 206), (630, 202), (700, 208)),
        line((560, 206), (556, 264)),
        line((716, 80), (694, 260), (716, 460)),
        line((310, 420), (430, 424)),
        line((730, 440), (860, 420)),
    ],
    {
        'neck': [(355, 190)], 'shoulder': [(350, 340)], 'loin': [(500, 170)], 'tenderloin': [(630, 234)],
        'belly': [(570, 350)], 'ham': [(780, 290)], 'knuckle': [(378, 490), (796, 500)],
    },
    back=pigback,
    marks=unary_union([ell(150, 288, 6, 7), ell(74, 322, 4, 8), ell(90, 322, 4, 8)]),
)

# ---------------------------------------------------------------- lamb
def woolly(pts, r=27):
    ring = LineString(curve(pts + [pts[0]], closed=False))
    n = round(ring.length / (r * 1.45))
    return Polygon(curve(pts)).buffer(0).union(unary_union([ring.interpolate(i / n, normalized=True).buffer(r) for i in range(n)]))


fleece = woolly([(300, 170), (400, 140), (540, 136), (680, 144), (778, 186), (812, 270), (790, 352), (720, 392), (600, 408), (470, 406), (360, 390), (296, 330), (270, 250)])
leg = lambda x, y=400: shape((x, y - 30), (x + 62, y - 30), (x + 52, y + 50), (x + 46, y + 100), (x + 56, y + 142, 1), (x + 2, y + 142, 1), (x + 10, y + 100), (x + 8, y + 50))
lamb = unary_union([fleece, leg(352), leg(704)])
lambhead = shape((206, 128), (252, 122), (296, 150), (306, 210), (284, 262), (236, 280), (184, 288), (150, 276), (142, 250), (164, 206), (184, 156))
lambear = shape((262, 158), (306, 150), (352, 172), (330, 200), (286, 196))
lamb = lamb.difference(lambhead.buffer(GAP)).union(lambhead)
D['lamb'] = drawing(
    lamb.difference(lambear.buffer(GAP)).union(lambear),
    [
        line((372, 90), (384, 260), (340, 330), (250, 330)),
        line((476, 80), (466, 260), (474, 460)),
        line((464, 292), (600, 296), (690, 296)),
        line((590, 80), (590, 298)),
        line((700, 80), (678, 290), (716, 450)),
        line((330, 420), (440, 420)),
        line((690, 422), (800, 422)),
    ],
    {
        'neck': [(332, 260)], 'shoulder': [(420, 290)], 'rack': [(530, 210)], 'loin': [(640, 210)],
        'breast': [(580, 360)], 'leg': [(760, 280)], 'shank': [(385, 480), (736, 480)],
    },
    back=unary_union([leg(440, 392), leg(628, 392), ell(836, 250, 20, 46, -14)]),
    marks=unary_union([ell(208, 196, 6, 8), ell(158, 256, 4, 6, 30)]),
)

# ---------------------------------------------------------------- chicken
hen = shape(
    (232, 88), (274, 98), (300, 140), (330, 208), (400, 254), (490, 262), (560, 226), (610, 160), (660, 96),
    (704, 92), (724, 130), (730, 200), (712, 280), (674, 350), (614, 420), (530, 466), (430, 480),
    (330, 462), (254, 408), (214, 330), (206, 250), (212, 190), (200, 150), (206, 110),
)
comb = unary_union([ell(222, 76, 15, 24, -20), ell(250, 66, 16, 28), ell(278, 82, 15, 24, 24)])
beak = Polygon([(208, 122), (156, 142), (208, 156)])
wattle = ell(212, 182, 14, 26, 8)
def foot(x):
    return unary_union([line((x, 440), (x - 4, 610), w=16, smooth=False)] + [limb([(x - 4, 606), (x - 4 + dx, 622)], [15, 7]) for dx in (-52, -14, 34)])
thigh = shape((400, 330), (470, 316), (536, 350), (546, 410), (506, 456), (470, 490), (462, 534), (430, 534), (424, 490), (392, 440), (380, 380))
wing = shape((366, 262), (440, 268), (530, 262), (612, 236), (640, 258), (606, 318), (540, 356), (462, 362), (396, 338), (356, 300))
henbody = unary_union([hen, thigh])
D['chicken'] = drawing(
    henbody,
    [
        wing.buffer(GAP / 2).boundary.buffer(GAP / 2),
        thigh.buffer(GAP / 2).boundary.buffer(GAP / 2).difference(wing),
        line((180, 236), (270, 236), (346, 214)),
        line((566, 180), (600, 210), (628, 240)),
        line((636, 256), (700, 300), (740, 320)),
        line((380, 440), (460, 462), (520, 452)),
    ],
    {
        'breast': [(290, 340)], 'wing': [(480, 310)], 'thigh': [(470, 410)], 'drumstick': [(446, 500)], 'back': [(600, 380)],
    },
    back=unary_union([comb, beak, wattle, foot(446), foot(530)]),
    marks=ell(244, 132, 7, 7),
)


# ---------------------------------------------------------------- fish
def fish(top, bottom, tail, fins, cuts, names, gill, eye, extra=None, stripes=None):
    body = shape(*top, *tail, *bottom)
    back = unary_union([shape(*f) for f in fins])
    marks = [ell(*eye)]
    if stripes:
        marks += stripes
    g = line(*gill)
    return drawing(body if extra is None else body.union(extra), [g, *cuts], names, back=back, marks=unary_union(marks))


D['salmon'] = fish(
    [(40, 262), (90, 222), (180, 182), (300, 150), (440, 140), (600, 160), (740, 200), (830, 222)],
    [(830, 290), (740, 310), (600, 344), (440, 362), (300, 352), (180, 324), (96, 292), (56, 280)],
    [(880, 200), (946, 150, 1), (926, 256), (946, 362, 1), (880, 312)],
    [[(410, 150), (440, 84), (500, 90), (540, 150)], [(700, 196), (730, 158), (756, 164), (750, 204)],
     [(420, 350), (470, 414), (504, 410), (500, 350)], [(640, 330), (670, 392), (708, 384), (720, 312)]],
    [line((232, 254), (500, 250), (830, 256)), line((826, 150), (812, 256), (826, 360))],
    {'loin': [(500, 200)], 'belly': [(500, 310)], 'tail': [(890, 256)]},
    [(218, 130), (246, 250), (212, 370)], (116, 238, 9, 9),
    stripes=[ell(x, y, 6, 5) for x, y in [(300, 186), (350, 172), (370, 200), (430, 176), (480, 196), (540, 182), (600, 204), (660, 206)]],
)
D['cod'] = fish(
    [(40, 250), (100, 196), (200, 152), (310, 134), (440, 142), (600, 184), (740, 216), (830, 230)],
    [(830, 274), (740, 288), (600, 320), (440, 366), (310, 378), (200, 350), (110, 306), (60, 286)],
    [(884, 206), (926, 178, 1), (918, 252), (926, 326, 1), (884, 298)],
    [[(290, 146), (330, 78), (380, 92), (410, 146)], [(440, 150), (480, 98), (540, 124), (580, 182)], [(620, 194), (650, 152), (710, 174), (740, 220)],
     [(470, 350), (500, 404), (560, 384), (590, 318)], [(620, 308), (650, 350), (710, 332), (740, 284)], [(120, 310), (112, 346), (122, 350), (134, 318)]],
    [line((232, 262), (420, 236), (600, 250), (830, 252)), line((826, 170), (814, 252), (826, 340))],
    {'loin': [(450, 200)], 'belly': [(450, 310)], 'tail': [(890, 252)]},
    [(220, 110), (250, 250), (214, 400)], (120, 222, 11, 11),
)
D['tuna'] = fish(
    [(36, 262), (90, 206), (200, 142), (340, 108), (480, 110), (640, 160), (770, 224), (838, 246)],
    [(838, 270), (770, 290), (640, 350), (480, 398), (340, 398), (200, 366), (96, 312), (50, 282)],
    [(866, 200), (934, 96, 1), (892, 258), (934, 420, 1), (866, 314)],
    [[(330, 118), (356, 46), (400, 62), (460, 116)], [(520, 130), (590, 20), (600, 30), (590, 150)], [(520, 380), (580, 486), (596, 480), (590, 360)]]
    + [[(x, y - 6), (x + 18, y - 24), (x + 24, y - 4), (x + 12, y + 8)] for x, y in [(640, 166), (686, 188), (732, 210)]]
    + [[(x, y + 6), (x + 18, y + 24), (x + 24, y + 4), (x + 12, y - 8)] for x, y in [(640, 346), (686, 326), (732, 304)]],
    [line((238, 250), (500, 240), (838, 258)), line((770, 140), (756, 258), (770, 380))],
    {'loin': [(480, 170)], 'belly': [(480, 330)]},
    [(226, 80), (256, 250), (222, 430)], (118, 236, 9, 9),
)
D['bream'] = fish(
    [(60, 300), (96, 226), (160, 150), (260, 92), (380, 76), (510, 112), (630, 188), (700, 232)],
    [(700, 288), (630, 326), (510, 386), (380, 416), (260, 408), (160, 368), (96, 330)],
    [(752, 200), (820, 140, 1), (790, 262), (820, 384, 1), (752, 322)],
    [[(230, 110), (270, 44), (330, 22), (400, 30), (470, 62), (540, 104), (580, 160)], [(440, 400), (480, 446), (550, 422), (590, 340)], [(290, 400), (310, 452), (350, 452), (360, 408)]],
    [line((694, 130), (684, 260), (694, 390))],
    {'body': [(450, 250)], 'tail': [(760, 262)]},
    [(212, 60), (250, 240), (206, 430)], (140, 246, 13, 13),
    stripes=[line((x, 170 + abs(i - 2) * 8), (x + 14, 250), (x, 340 - abs(i - 2) * 10), w=4) for i, x in enumerate([330, 390, 450, 510, 570])],
)
D['zander'] = fish(
    [(30, 262), (110, 222), (220, 188), (340, 170), (480, 172), (640, 200), (770, 222), (850, 232)],
    [(850, 278), (770, 288), (640, 312), (480, 336), (340, 338), (220, 320), (116, 288), (48, 278)],
    [(894, 208), (950, 168, 1), (928, 256), (950, 344, 1), (894, 304)],
    [[(280, 184), (300, 104, 1), (340, 112), (400, 112), (460, 136), (500, 178)], [(540, 186), (560, 122, 1), (630, 140), (690, 172), (710, 214)],
     [(590, 318), (620, 374), (670, 356), (690, 300)], [(270, 326), (300, 380), (340, 376), (350, 334)]],
    [line((262, 256), (500, 252), (850, 256)), line((846, 170), (834, 256), (846, 340))],
    {'loin': [(520, 210)], 'belly': [(520, 300)], 'tail': [(900, 256)]},
    [(246, 150), (276, 250), (240, 370)], (122, 240, 9, 9),
    stripes=[line((x, 182), (x + 6, 206), (x, 232), w=9) for x in (330, 390, 450, 510, 570, 630, 690)],
)

# ---------------------------------------------------------------- seafood
arc = lambda cx, cy, r, a: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
angs = [198, 222, 248, 274, 300, 326, 352, 378, 402]
outer = [arc(400, 300, 236 - i * 3, a) for i, a in enumerate(angs)]
inner = [arc(400, 300, 104 + i * 8, a) for i, a in enumerate(angs)]
abdomen = shape(*outer, *reversed(inner))
shrimphead = shape((192, 222), (240, 176), (300, 196), (322, 262), (300, 316), (238, 340), (170, 330), (118, 300), (60, 262, 1), (128, 262))
shrimphead = affinity.translate(shrimphead, -78, 22)
abdomen = abdomen.difference(shrimphead.buffer(GAP))
shrimp = unary_union([abdomen, shrimphead])
seg = [line(arc(400, 300, 60, a), arc(400 + 6, 300 + 6, 175, a + 5), arc(400, 300, 280, a)) for a in (228, 254, 280, 306, 332, 358, 382)]
fan = unary_union([ell(506, 470, 62, 19, 150), ell(478, 446, 60, 18, 176), ell(526, 492, 60, 17, 122)])
legs = unary_union([limb([(142 + i * 26, 350 - i * 4), (136 + i * 28, 398), (108 + i * 30, 436)], [13, 9, 5]) for i in range(4)]
                   + [limb([arc(400, 300, 120, a), arc(398, 300, 74, a + 10), arc(396, 300, 56, a + 26)], [20, 16, 8]) for a in (250, 276, 302, 328, 354)])
feelers = unary_union([limb([(32, 296), (-58, 232), (-58, 112), (32, 52)], [7, 6, 5, 3]), limb([(42, 318), (-68, 352), (-98, 452), (-38, 542)], [7, 6, 5, 3])])
D['shrimp'] = drawing(
    shrimp,
    seg,
    {'tail': [arc(400, 300, 175, a) for a in (215, 240, 266, 292, 318, 344, 370, 392)]},
    back=unary_union([fan, legs, feelers]),
    marks=ell(94, 284, 10, 10),
    soft=2,
)
D['shrimp']['rest'] = path(shrimphead.buffer(-2).buffer(2))
mantle = shape((900, 260), (840, 214), (720, 180), (560, 168), (430, 178), (392, 200), (384, 260), (392, 320), (430, 342), (560, 352), (720, 340), (840, 306))
sfin = shape((930, 260), (880, 190), (800, 120), (730, 130), (690, 180), (690, 340), (730, 390), (800, 400), (880, 330))
shead = shape((376, 214), (330, 206), (280, 222), (262, 260), (280, 298), (330, 314), (376, 306))
arms = unary_union(
    [limb([(286, 240 + i * 10), (200, 206 + i * 26), (120, 216 + i * 24), (50 + (i % 2) * 30, 190 + i * 34)], [24, 20, 13, 5]) for i in range(5)]
    + [limb([(280, 240), (160, 150), (40, 170), (-60, 110)], [14, 10, 8, 10]), ell(-66, 106, 30, 13, 30),
       limb([(280, 284), (170, 380), (40, 370), (-60, 430)], [14, 10, 8, 10]), ell(-66, 434, 30, 13, -30)])
D['squid'] = drawing(mantle.union(shead), [], {'tube': [(600, 260)], 'head': [(320, 260)]}, back=unary_union([sfin, arms]), marks=ell(316, 250, 13, 13))

ohead = shape((330, 40), (430, 30), (512, 76), (540, 160), (510, 240), (470, 290), (420, 320), (340, 320), (290, 280), (262, 220), (250, 140), (276, 74))
tent = [
    ([(300, 280), (200, 300), (110, 270), (60, 320), (100, 372), (140, 340)], [58, 48, 36, 26, 16, 7]),
    ([(310, 300), (230, 380), (130, 410), (50, 470), (80, 540), (130, 510)], [60, 50, 38, 27, 16, 7]),
    ([(350, 310), (310, 420), (230, 490), (190, 570), (240, 610), (280, 570)], [60, 50, 38, 27, 16, 7]),
    ([(400, 310), (400, 430), (360, 520), (370, 600), (430, 610), (440, 566)], [60, 50, 38, 27, 16, 7]),
    ([(450, 300), (500, 410), (510, 500), (560, 580), (620, 560), (600, 516)], [60, 50, 38, 27, 16, 7]),
    ([(480, 280), (580, 350), (640, 440), (720, 480), (760, 430), (720, 400)], [58, 50, 38, 27, 16, 7]),
    ([(490, 260), (600, 270), (690, 320), (770, 300), (770, 240), (726, 246)], [54, 46, 34, 25, 16, 7]),
]
octo = ohead
for p, w in tent:
    t = limb(p, w)
    octo = octo.difference(t.buffer(GAP).difference(ohead.buffer(-30))).union(t)
suck = unary_union([Point(curve(p, closed=False)[k]).buffer(w[k // 10] * 0.16) for p, w in tent for k in range(14, 40, 5)])
D['octopus'] = drawing(octo.difference(suck), [], {'whole': [(400, 160)]}, marks=unary_union([ell(346, 236, 15, 11), ell(436, 230, 15, 11)]))
whole = unary_union([octo.difference(suck).buffer(0)])
D['octopus']['parts']['whole']['d'] = path(whole)
D['octopus'].pop('rest', None)

# ---------------------------------------------------------------- sushi ingredients
def sheet(dx, dy, rot):
    return affinity.rotate(Polygon([(150 + dx, 90 + dy), (560 + dx, 90 + dy), (560 + dx, 500 + dy), (150 + dx, 500 + dy)]), rot)


top = sheet(0, 0, -7)
weave = unary_union([affinity.rotate(line((150 + 41 * i, 110), (150 + 41 * i, 480), w=4), -7, origin=(355, 295)) for i in range(1, 10)])
D['nori'] = drawing(top.difference(weave), [], {'sheet': []}, back=unary_union([sheet(40, 26, 6), sheet(-20, 44, -20)]))
D['nori']['parts'] = {'sheet': {'d': path(top.difference(weave)), 'at': [355, 295]}}
D['nori'].pop('rest', None)

import random

random.seed(4)
bowl = shape((110, 300, 1), (690, 300, 1), (670, 390), (590, 480), (490, 520), (310, 520), (210, 480), (130, 390)).union(Polygon([(300, 510), (500, 510), (520, 556), (280, 556)]))
grains, tries = [], 0
while len(grains) < 150 and tries < 9000:
    tries += 1
    x, y = random.uniform(130, 670), random.uniform(90, 286)
    if ((x - 400) / 262) ** 2 + ((y - 292) / 190) ** 2 > 1:
        continue
    g = ell(x, y, 21, 9, random.uniform(0, 180))
    if all(g.distance(o) > 2.2 for o in grains):
        grains.append(g)
D['rice'] = {'viewBox': [100, 76, 600, 486], 'back': path(bowl), 'parts': {'grain': {'d': path(unary_union(grains)), 'at': [400, 200]}}}


def petal(x, y, s, rot):
    g = shape((0, -100), (70, -84), (104, -20), (92, 50), (40, 96), (-30, 92), (-88, 52), (-100, -16), (-66, -80))
    g = g.difference(unary_union([line((-60, 60), (-6, 0), (20, -76), w=5), line((-10, 74), (36, 10), (58, -56), w=5)]))
    return affinity.translate(affinity.rotate(affinity.scale(g, s, s, origin=(0, 0)), rot, origin=(0, 0)), x, y)


stack = None
for a in [(210, 330, 1.15, 10), (560, 320, 1.1, 200), (300, 180, 1.05, 120), (480, 170, 1.0, 300), (390, 310, 1.25, 60)]:
    p = petal(*a)
    hull = Polygon(p.exterior if isinstance(p, Polygon) else max(p.geoms, key=lambda q: q.area).exterior).buffer(GAP)
    stack = p if stack is None else stack.difference(hull).union(p)
x0, y0, x1, y1 = stack.bounds
D['ginger'] = {'viewBox': [round(x0 - 6), round(y0 - 6), round(x1 - x0 + 12), round(y1 - y0 + 12)], 'parts': {'slice': {'d': path(stack), 'at': [390, 310]}}}


def roe(r, seed):
    random.seed(seed)
    pts, step = [], r * 2.12
    rows = int(420 / (step * 0.866)) + 1
    for j in range(rows):
        for i in range(int(640 / step) + 2):
            x, y = 90 + i * step + (j % 2) * step / 2, 90 + j * step * 0.866
            if ((x - 400) / 290) ** 2 + ((y - 290) / 195) ** 2 < 1 + random.uniform(-0.12, 0.1):
                pts.append((x + random.uniform(-1, 1) * r * 0.08, y + random.uniform(-1, 1) * r * 0.08))
    beads = unary_union([Point(p).buffer(r, 5) for p in pts])
    shine = unary_union([Point(x - r * 0.3, y - r * 0.32).buffer(r * 0.24, 3) for x, y in pts])
    x0, y0, x1, y1 = beads.bounds
    return {'viewBox': [round(x0 - 6), round(y0 - 6), round(x1 - x0 + 12), round(y1 - y0 + 12)], 'parts': {'roe': {'d': path(beads), 'at': [400, 290]}}, 'marks': path(shine)}


D['tobiko'] = roe(23, 3)
D['masago'] = roe(14, 5)

# ---------------------------------------------------------------- anything else
front = Polygon([(110, 230), (420, 300), (420, 560), (110, 480)])
side = Polygon([(430, 300), (700, 226), (700, 474), (430, 560)])
lid = Polygon([(114, 220), (390, 150), (696, 216), (425, 290)])
D['box'] = {'viewBox': [104, 144, 602, 422], 'back': path(side), 'rest': path(front), 'parts': {'box': {'d': path(lid), 'at': [400, 220]}}}

# The shapes go in one cached SVG file; the code only needs names, sizes and label positions.
root = pathlib.Path(__file__).resolve().parent.parent
sprite = '<svg xmlns="http://www.w3.org/2000/svg">'
for k, d in D.items():
    for layer in ('back', 'rest', 'marks'):
        if d.get(layer):
            sprite += f'<path id="{k}-{layer}" d="{d[layer]}"/>'
    sprite += f'<g id="{k}-all">' + ''.join(f'<path id="{k}-{n}" d="{p["d"]}"/>' for n, p in d['parts'].items()) + '</g>'
sprite += '</svg>\n'
(root / 'public').mkdir(exist_ok=True)
(root / 'public/cuts.svg').write_text(sprite)
meta = {
    'version': hashlib.sha1(sprite.encode()).hexdigest()[:8],
    'drawings': {
        k: {'viewBox': d['viewBox'], 'layers': [x for x in ('back', 'rest', 'marks') if d.get(x)], 'parts': {n: p['at'] for n, p in d['parts'].items()}}
        for k, d in D.items()
    },
}
(root / 'src/lib/cuts.json').write_text(json.dumps(meta, indent=1) + '\n')
print(len(sprite), 'bytes', list(D))

if len(sys.argv) > 1:  # contact sheet for checking
    cells = ''
    for i, (k, d) in enumerate(D.items()):
        vb = ' '.join(map(str, d['viewBox']))
        body = f'<path d="{d.get("back", "")}" fill="#8c1d1d"/><path d="{d.get("rest", "")}" fill="#8c1d1d"/>'
        body += ''.join(f'<path d="{p["d"]}" fill="#d9352b"><title>{n}</title></path>' for n, p in d['parts'].items())
        body += f'<path d="{d.get("marks", "")}" fill="#f7c4bd"/>'
        cells += f'<div><b>{k}</b><svg viewBox="{vb}">{body}</svg></div>'
    pathlib.Path(sys.argv[1]).write_text(f'<style>body{{background:#f7c4bd;display:grid;grid-template-columns:repeat(4,1fr);gap:24px;font:14px sans-serif}}svg{{width:100%;height:230px}}</style>{cells}')
