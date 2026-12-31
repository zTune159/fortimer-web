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
FORE = [
    (326, 370, 1), (330, 430), (340, 478), (345, 514), (350, 552), (347, 590), (343, 625, 1), (393, 625, 1), (385, 590), (382, 552),
    (390, 514), (398, 476), (408, 430), (420, 370, 1),
]
HIND = [
    (880, 290, 1), (896, 350), (890, 405), (886, 448), (892, 484), (877, 520), (869, 560), (871, 592), (878, 625, 1), (828, 625, 1),
    (835, 592), (837, 556), (833, 508), (812, 460), (774, 416), (740, 370, 1),
]


def leg(pts, x, ground, sx=1, sy=1):
    """A front or hind leg, moved sideways by x and standing on the ground line."""
    ox = pts[0][0]
    return shape(*[(ox + (p[0] - ox) * sx + x, ground + (p[1] - 625) * sy, *p[2:]) for p in pts])


cow = unary_union([shape(
    (188, 118), (255, 122), (345, 104), (430, 114), (560, 120), (680, 112), (780, 100), (856, 110), (900, 144),
    (914, 210), (908, 290), (893, 360), (820, 392), (740, 384), (680, 402), (570, 430), (460, 432),
    (380, 428), (322, 410), (276, 376), (252, 340), (234, 296), (206, 266), (176, 272), (136, 304), (96, 326),
    (62, 318), (48, 288), (62, 258), (96, 206), (128, 150), (152, 122),
), leg(FORE, 0, 625), leg(HIND, 0, 625)])
horn = limb([(168, 122), (140, 98), (132, 62)], [26, 18, 4])
cow = cow.union(horn)
cowback = unary_union([
    limb([(892, 130), (934, 190), (938, 290), (932, 360)], [18, 14, 11, 10]),
    ell(930, 392, 16, 42, -4),
    leg(FORE, 84, 614), leg(HIND, -92, 614),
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
        line((262, 440), (450, 414)),
        line((446, 306), (600, 312), (752, 320)),
        line((590, 60), (590, 314)),
        line((590, 440), (596, 310)),
        line((588, 244), (650, 236), (722, 246)),
        line((728, 60), (716, 190), (738, 320)),
        line((940, 196), (840, 236), (724, 262)),
        line((738, 316), (760, 350), (742, 390)),
        line((736, 400), (840, 392), (940, 404)),
        line((320, 516), (410, 516)), line((810, 504), (920, 504)),
    ],
    {
        'neck': [(280, 220)], 'chuck': [(390, 220)], 'brisket': [(360, 372)], 'shank': [(370, 470), (850, 440)],
        'ribeye': [(520, 210)], 'striploin': [(655, 170)], 'tenderloin': [(655, 278)], 'rump': [(800, 170)],
        'round': [(830, 310)], 'plate': [(520, 370)], 'flank': [(660, 350)],
    },
    back=cowback,
    marks=unary_union([ell(122, 208, 7, 9), ell(66, 284, 5, 8, 20)]),
)

# ---------------------------------------------------------------- pork
pig = unary_union([shape(
    (205, 188), (260, 150), (350, 118), (470, 104), (600, 108), (720, 122), (810, 160), (852, 230), (858, 300),
    (846, 366), (780, 408), (720, 412), (670, 428), (580, 446), (470, 446), (390, 436), (328, 416), (290, 396), (250, 384), (200, 376), (150, 362),
    (104, 358), (76, 362), (62, 340), (64, 306), (78, 290), (118, 284), (150, 258), (176, 216),
), leg(FORE, 6, 572, 1.05, 0.74), leg(HIND, -42, 572, 1.05, 0.8)])
pigear = shape((196, 176), (172, 146), (158, 110), (206, 124), (250, 152), (262, 200), (240, 236), (214, 214))
pig = pig.union(pigear)
curl = [(852 + 0, 196), (884, 176), (912, 190), (910, 220), (886, 222), (884, 196), (914, 170), (940, 172)]
pigback = unary_union([
    limb(curl, [17, 16, 15, 14, 14, 13, 11, 7]),
    leg(FORE, 88, 562, 1.05, 0.74), leg(HIND, -136, 562, 1.05, 0.8),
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
        line((700, 418), (780, 414), (880, 400)),
        line((320, 498), (420, 498)), line((750, 478), (870, 478)),
    ],
    {
        'neck': [(355, 190)], 'shoulder': [(350, 340)], 'loin': [(500, 170)], 'tenderloin': [(630, 234)],
        'belly': [(570, 350)], 'ham': [(780, 290)], 'knuckle': [(378, 460), (800, 445)],
    },
    back=pigback,
    marks=unary_union([ell(150, 288, 6, 7), ell(74, 322, 4, 8), ell(90, 322, 4, 8)]),
)

# ---------------------------------------------------------------- lamb
def woolly(pts, r=27):
    ring = LineString(curve(pts + [pts[0]], closed=False))
    n = round(ring.length / (r * 1.45))
    return Polygon(curve(pts)).buffer(0).union(unary_union([ring.interpolate(i / n, normalized=True).buffer(r) for i in range(n)]))


fleece = woolly([(300, 170), (400, 140), (540, 136), (680, 144), (778, 186), (812, 270), (782, 340), (710, 376), (600, 396), (470, 398), (360, 382), (296, 330), (270, 250)])
lamb = unary_union([fleece, leg(FORE, 30, 590, 0.84, 0.86), leg(HIND, -112, 590, 0.84, 0.9)])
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
        line((700, 80), (678, 290), (712, 446)),
        line((320, 418), (450, 418)), line((690, 408), (840, 408)),
        line((330, 496), (440, 496)), line((680, 482), (820, 482)),
    ],
    {
        'neck': [(332, 260)], 'shoulder': [(420, 290)], 'rack': [(530, 210)], 'loin': [(640, 210)],
        'breast': [(580, 360)], 'leg': [(760, 280)], 'shank': [(385, 460), (752, 446)],
    },
    back=unary_union([leg(FORE, 108, 580, 0.84, 0.86), leg(HIND, -194, 580, 0.84, 0.9), ell(836, 250, 20, 46, -14)]),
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
thigh = shape((394, 340), (462, 314), (530, 340), (546, 390), (538, 440), (516, 478), (490, 508), (474, 532), (468, 552), (442, 552), (437, 532), (422, 506), (402, 476), (388, 438), (384, 388))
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
        line((378, 429), (460, 441), (560, 430)),
    ],
    {
        'breast': [(290, 340)], 'wing': [(480, 310)], 'thigh': [(470, 410)], 'drumstick': [(456, 500)], 'back': [(600, 380)],
    },
    back=unary_union([comb, beak, wattle, affinity.translate(affinity.scale(thigh, 0.8, 1, origin=(456, 0)), 50, -14), foot(457), foot(508)]),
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

# ---------------------------------------------------------------- duck and other birds
duck = shape(
    (196, 96), (238, 84), (282, 104), (296, 148), (288, 200), (300, 250), (360, 268), (460, 250), (570, 236), (680, 226),
    (760, 196), (806, 178, 1), (800, 236), (764, 310), (690, 380), (590, 428), (470, 440), (350, 424), (262, 380),
    (218, 316), (212, 250), (216, 196), (190, 164), (180, 126),
)
dwing = shape((400, 300), (480, 282), (580, 280), (690, 262), (740, 262), (690, 326), (600, 366), (500, 374), (420, 350))
dleg = shape((470, 392), (540, 384), (580, 420), (556, 466), (520, 496), (500, 540), (476, 540), (476, 496), (452, 450))
dfoot = lambda x, y: unary_union([line((x + 6, y - 130), (x, y - 8), w=17, smooth=False), Polygon([(x + 16, y - 16), (x - 74, y + 10), (x - 40, y + 14), (x - 10, y + 12), (x + 22, y + 12)])])
D['duck'] = drawing(
    unary_union([duck, dleg]),
    [
        dwing.buffer(GAP / 2).boundary.buffer(GAP / 2),
        dleg.buffer(GAP / 2).boundary.buffer(GAP / 2).difference(dwing),
        line((190, 226), (250, 222), (330, 240)),
        line((690, 200), (720, 290), (760, 340)).difference(dwing.buffer(GAP / 2)),
    ],
    {'breast': [(300, 340)], 'wing': [(560, 320)], 'leg': [(510, 440)], 'back': [(640, 380)]},
    back=unary_union([shape((190, 122), (150, 138), (98, 148), (96, 168), (150, 176), (196, 166)), dfoot(488, 600), dfoot(580, 588)]),
    marks=ell(230, 128, 8, 8),
)

# ---------------------------------------------------------------- game
deer = shape(
    (246, 178), (282, 214), (306, 262), (370, 276), (480, 282), (600, 270), (700, 262), (768, 286), (790, 340),
    (778, 400), (752, 440), (770, 490), (762, 550), (764, 616), (772, 650, 1), (728, 650, 1), (732, 612), (728, 550), (722, 496), (690, 452),
    (650, 424), (560, 440), (460, 446), (404, 440), (398, 500), (392, 560), (394, 616), (404, 650, 1), (358, 650, 1), (364, 612), (358, 550), (352, 480),
    (316, 420), (274, 380), (244, 320), (222, 266), (196, 252), (150, 262), (104, 262), (92, 244), (110, 224), (156, 196), (192, 168),
)
deerear = shape((236, 180), (270, 150), (312, 140), (300, 172), (262, 200))
antler = unary_union([
    limb([(214, 168), (196, 110), (220, 60), (270, 20)], [17, 14, 12, 6]), limb([(200, 116), (160, 90), (146, 50)], [12, 10, 5]),
    limb([(216, 66), (196, 34), (196, 0)], [11, 9, 5]), limb([(236, 166), (290, 116), (340, 90), (350, 40)], [15, 13, 11, 5]),
    limb([(296, 112), (300, 76), (290, 50)], [11, 9, 5]),
])
dl = lambda x: shape((x, 410), (x + 66, 410), (x + 44, 500), (x + 42, 570), (x + 48, 642, 1), (x + 6, 642, 1), (x + 12, 570), (x + 10, 500))
D['deer'] = drawing(
    deer.union(deerear),
    [
        deerear.buffer(GAP).difference(deerear),
        line((190, 150), (232, 214), (206, 280)).difference(deerear.buffer(GAP)),
        line((330, 220), (322, 320), (262, 380)),
        line((440, 240), (430, 340), (436, 480)),
        line((426, 356), (560, 360), (660, 358)),
        line((428, 320), (540, 320), (658, 320)),
        line((650, 230), (646, 340), (668, 470)),
        line((320, 432), (410, 436)), line((690, 466), (800, 446)),
    ],
    {
        'neck': [(270, 290)], 'shoulder': [(380, 360)], 'loin': [(540, 292)], 'tenderloin': [(540, 340)],
        'belly': [(540, 400)], 'leg': [(720, 350)], 'shank': [(376, 520), (744, 520)],
    },
    back=unary_union([antler, dl(430), dl(620), limb([(776, 296), (806, 320), (800, 350)], [22, 22, 8])]),
    marks=ell(180, 208, 6, 7),
)
rabbit = shape(
    (196, 250), (236, 226), (280, 240), (312, 276), (380, 262), (470, 236), (570, 236), (660, 276), (716, 346), (724, 430),
    (700, 480), (690, 512, 1), (520, 512, 1), (470, 500), (420, 482), (392, 500), (380, 512, 1), (300, 512, 1), (318, 490), (330, 440), (300, 400), (268, 360),
    (220, 350), (172, 336), (150, 306), (166, 272),
)
thighr = shape((520, 360), (580, 316), (650, 330), (690, 390), (680, 450), (640, 480), (660, 506, 1), (500, 506, 1), (540, 470), (508, 420))
D['rabbit'] = drawing(
    rabbit,
    [thighr.boundary.buffer(GAP / 2),
     line((330, 220), (322, 330), (262, 390)), line((440, 220), (426, 340), (430, 510))],
    {'shoulder': [(380, 380)], 'loin': [(480, 300)], 'leg': [(600, 420)]},
    back=unary_union([limb([(236, 240), (262, 160), (326, 90)], [30, 46, 20]), limb([(262, 246), (320, 180), (396, 140)], [28, 42, 18]), ell(738, 420, 32, 30)]),
    marks=ell(206, 290, 8, 9),
)

# ---------------------------------------------------------------- more seafood
def mirror(g, x=400):
    return unary_union([g, affinity.scale(g, -1, 1, origin=(x, 0))])


shell = shape((210, 250), (290, 190), (400, 174), (510, 190), (590, 250), (606, 310), (560, 372), (480, 410), (400, 418), (320, 410), (240, 372), (194, 310))
claw = limb([(250, 240), (190, 200), (150, 150)], [34, 34, 40]).union(shape((180, 176), (110, 160), (84, 90), (120, 28), (170, 10, 1), (146, 80), (164, 104), (206, 40, 1), (222, 100), (212, 156)))
crablegs = unary_union([limb([(230, 280 + i * 34), (130 - i * 4, 250 + i * 50), (50 + i * 22, 330 + i * 56)], [30, 24, 7]) for i in range(4)])
D['crab'] = drawing(
    unary_union([shell, mirror(claw).difference(shell.buffer(GAP)), mirror(crablegs).difference(shell.buffer(GAP))]).buffer(0),
    [], {'body': [(400, 300)]},
    marks=unary_union([mirror(ell(352, 224, 10, 12))]),
)
crabarms = unary_union([mirror(claw), mirror(crablegs)]).difference(shell.buffer(GAP))
D['crab']['parts'] = {'body': {'d': path(shell), 'at': [400, 300]}, 'leg': {'d': path(crabarms), 'at': [100, 300]}}
D['crab'].pop('rest', None)

ltail = [ell(500 + i * 52, 300, 34, 78 - i * 7) for i in range(6)]
lt = None
for t in reversed(ltail):
    lt = t if lt is None else lt.difference(t.buffer(GAP)).union(t)
carapace = shape((210, 300, 1), (280, 250), (380, 222), (470, 226), (492, 260), (494, 300), (492, 340), (470, 374), (380, 378), (280, 350))
lt = lt.difference(carapace.buffer(GAP))
lclaw = limb([(330, 240), (250, 190), (200, 150)], [22, 22, 26]).union(shape((226, 176), (150, 170), (80, 130), (30, 60, 1), (100, 92), (120, 84), (80, 40, 1), (150, 50), (210, 90), (240, 140)))
updown = lambda g: unary_union([g, affinity.scale(g, 1, -1, origin=(0, 300))])
D['lobster'] = {
    'viewBox': [20, 24, 960, 552],
    'back': path(unary_union([
        updown(unary_union([limb([(380 + i * 34, 240), (400 + i * 40, 160), (380 + i * 50, 100)], [16, 13, 6]) for i in range(3)])),
        updown(limb([(240, 290), (120, 262), (30, 270)], [8, 6, 3])),
    ]).difference(carapace.buffer(GAP))),
    'rest': path(unary_union([carapace, updown(lclaw).difference(carapace.buffer(GAP))])),
    'parts': {'tail': {'d': path(unary_union([lt] + [ell(842 + dx, 300 + dy, 58, 24, r).difference(lt.buffer(GAP / 2)) for dx, dy, r in ((0, -52, -34), (30, -4, 0), (0, 52, 34))])), 'at': [600, 300]}},
    'marks': path(updown(ell(272, 276, 8, 8))),
}

fan_edge = [(400 + 290 * math.sin(math.radians(a)) * (1 + 0.035 * (i % 2)), 470 - 330 * math.cos(math.radians(a)) * (1 + 0.035 * (i % 2))) for i, a in enumerate(range(-78, 79, 6))]
scallop = shape((370, 480), *fan_edge, (430, 480)).union(Polygon([(310, 470), (490, 470), (474, 520), (326, 520)]))
ribs = [line((400 + 40 * math.sin(math.radians(a)), 470 - 40 * math.cos(math.radians(a))), (400 + 268 * math.sin(math.radians(a)), 470 - 304 * math.cos(math.radians(a))), w=6) for a in range(-60, 61, 20)]
D['scallop'] = {'viewBox': [90, 116, 620, 414], 'parts': {'shell': {'d': path(scallop.difference(unary_union(ribs))), 'at': [400, 330]}}}

mus = lambda: shape((120, 330, 1), (170, 250), (270, 180), (400, 150), (530, 166), (620, 226), (640, 300), (600, 360), (500, 396), (380, 400), (250, 380))
rings = [line((230 + i * 80, 372 - i * 2), (330 + i * 78, 300 - i * 8), (340 + i * 72, 190), w=6) for i in range(4)]
m1, m2 = mus().difference(unary_union(rings)), affinity.translate(affinity.rotate(mus(), 24), 60, 90)
D['mussel'] = drawing(mus(), [], {'shell': []}, back=m2)
D['mussel']['parts'] = {'shell': {'d': path(m1), 'at': [400, 280]}}
D['mussel'].pop('rest', None)
lips = lambda k: shape(*[(400 + (250 + 16 * (i % 2)) * k * math.cos(t) * (0.8 if math.cos(t) < 0 else 1.06), 300 + (170 + 14 * (i % 2)) * k * math.sin(t)) for i, t in enumerate([2 * math.pi * j / 22 for j in range(22)])])
D['oyster'] = {'viewBox': [170, 100, 520, 400], 'back': path(lips(1).difference(lips(0.8).buffer(GAP / 2))), 'parts': {'meat': {'d': path(lips(0.8).difference(line((290, 330), (400, 260), (520, 300), w=7))), 'at': [420, 310]}}}

# ---------------------------------------------------------------- more fish
D['flatfish'] = fish(
    [(60, 300), (110, 236), (220, 176), (360, 146), (500, 160), (640, 220), (720, 264)],
    [(720, 312), (640, 356), (500, 416), (360, 430), (220, 400), (110, 350)],
    [(780, 220), (838, 206), (846, 288), (838, 370), (780, 356)],
    [[(120, 226), (230, 126), (370, 88), (520, 104), (660, 176), (712, 250)], [(120, 352), (230, 450), (370, 488), (520, 472), (660, 400), (712, 326)]],
    [line((216, 280), (440, 288), (730, 288)), line((716, 200), (706, 288), (716, 380))],
    {'loin': [(460, 220)], 'belly': [(460, 350)], 'tail': [(790, 288)]},
    [(204, 120), (232, 280), (204, 460)], (132, 262, 10, 10),
    stripes=[ell(x, y, 9, 8) for x, y in [(320, 210), (420, 190), (520, 220), (600, 250), (330, 370), (450, 384), (560, 350)]] + [ell(168, 232, 10, 10)],
)
D['herring'] = fish(
    [(50, 262), (120, 220), (230, 190), (360, 178), (500, 186), (640, 214), (760, 242)],
    [(760, 272), (640, 300), (500, 330), (360, 336), (230, 324), (120, 294)],
    [(800, 226), (872, 168, 1), (838, 257), (872, 346, 1), (800, 288)],
    [[(400, 186), (424, 132), (478, 142), (500, 192)], [(560, 310), (600, 344), (650, 330), (660, 290)], [(420, 326), (446, 368), (476, 356), (480, 322)]],
    [line((230, 256), (500, 252), (770, 257)), line((754, 180), (744, 257), (754, 330))],
    {'loin': [(480, 220)], 'belly': [(480, 296)], 'tail': [(806, 257)]},
    [(212, 160), (238, 256), (208, 350)], (126, 246, 11, 11),
)
eel = limb([(70, 250), (180, 210), (310, 280), (430, 380), (560, 350), (640, 240), (760, 200), (860, 260), (930, 330)], [44, 78, 80, 78, 74, 68, 58, 38, 8])
D['eel'] = drawing(eel, [line((186, 150), (204, 220), (176, 280))], {'body': [(320, 290)]}, marks=ell(92, 238, 8, 8),
                   back=limb([(300, 226), (440, 318), (536, 296), (606, 200), (750, 142), (880, 226), (946, 330)], [8, 30, 34, 32, 32, 26, 6]).difference(eel.buffer(GAP)))

D['ikura'] = roe(36, 9)

# ---------------------------------------------------------------- store cupboard
def rect(x0, y0, x1, y1, r=8):
    return Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]).buffer(-r).buffer(r)


def pack(silhouette, label, mark=None, cap=None, holes=None):
    """Something on the shelf: the label is the part, and a small picture on it says what is inside."""
    body = silhouette if holes is None else silhouette.difference(holes)
    body = body.difference(label.buffer(GAP))
    if cap is not None:
        body = body.difference(cap.buffer(GAP)).union(cap)
    label = label.intersection(silhouette)
    x0, y0, x1, y1 = unary_union([body, label]).bounds
    out = {
        'viewBox': [round(x0 - 6), round(y0 - 6), round(x1 - x0 + 12), round(y1 - y0 + 12)],
        'back': path(body),
        'parts': {'label': {'d': path(label), 'at': [round(c) for c in label.centroid.coords[0]]}},
    }
    if mark is not None:
        out['marks'] = path(mark)
    return out


drop = lambda x, y, k: shape(*[(x + a * k, y + b * k, *c) for a, b, *c in [(0, -50, 1), (24, -8), (30, 18), (18, 40), (0, 46), (-18, 40), (-30, 18), (-24, -8)]])
fishmark = lambda x, y, k: shape(*[(x + a * k, y + b * k, *c) for a, b, *c in [(-60, 0), (-30, -20), (10, -20), (40, -5), (64, -24, 1), (58, 0), (64, 24, 1), (40, 5), (10, 20), (-30, 20)]]).difference(ell(x - 38 * k, y - 5 * k, 4 * k, 4 * k))

bottle = shape((330, 60, 1), (430, 60, 1), (430, 180, 1), (450, 230), (500, 280), (510, 340), (510, 620, 1), (250, 620, 1), (250, 340), (260, 280), (310, 230), (330, 180, 1))
D['bottle'] = pack(bottle, Polygon([(250, 370), (510, 370), (510, 560), (250, 560)]), cap=rect(322, 30, 438, 92, 4))
# Soy: the table bottle with a waist and a wide foot.
soy = shape((352, 120, 1), (408, 120, 1), (414, 176), (452, 226), (468, 290), (452, 350), (462, 430), (492, 520), (496, 600, 1), (484, 620, 1), (276, 620, 1), (264, 600, 1), (268, 520), (298, 430), (308, 350), (292, 290), (308, 226), (346, 176))
D['soy'] = pack(soy, shape((240, 430, 1), (520, 430, 1), (520, 566, 1), (240, 566, 1)), cap=rect(338, 60, 422, 126, 10).union(ell(330, 78, 18, 9, 20)),
                mark=unary_union([ell(356, 500, 26, 20, 35), ell(408, 500, 26, 20, 35)]).difference(unary_union([line((346, 508), (366, 492), w=5), line((398, 508), (418, 492), w=5)])))
# Chilli: a squeeze bottle with a pointed nozzle.
chilli = shape((300, 236, 1), (460, 236, 1), (486, 270), (490, 320), (490, 600, 1), (474, 620, 1), (286, 620, 1), (270, 600, 1), (270, 320), (274, 270))
D['chilli'] = pack(chilli, rect(262, 330, 498, 548, 2), cap=shape((370, 70, 1), (390, 70, 1), (406, 160), (440, 184, 1), (452, 228, 1), (308, 228, 1), (320, 184, 1), (354, 160)),
                   mark=limb([(346, 390), (352, 440), (386, 480), (426, 492)], [30, 34, 22, 4]).union(limb([(346, 384), (350, 368), (366, 358)], [16, 8, 7])))
# Mayonnaise: the soft bottle with narrow shoulders.
mayo = shape((352, 190, 1), (408, 190, 1), (424, 240), (484, 300), (512, 390), (504, 500), (486, 596, 1), (468, 620, 1), (292, 620, 1), (274, 596, 1), (256, 500), (248, 390), (276, 300), (336, 240))
D['mayo'] = pack(mayo, ell(380, 440, 104, 92), cap=rect(340, 128, 420, 196, 8),
                 mark=shape((380, 384), (412, 420), (418, 460), (400, 488), (380, 494), (360, 488), (342, 460), (348, 420)))
# Oil: a jug with a handle.
jug = shape((330, 150, 1), (420, 150, 1), (424, 190), (520, 250), (556, 320), (560, 420), (560, 600, 1), (544, 620, 1), (226, 620, 1), (210, 600, 1), (210, 330), (234, 260), (322, 196))
D['oil'] = pack(jug, rect(200, 420, 570, 570, 2), cap=rect(322, 92, 428, 152, 8), holes=shape((456, 268), (510, 304), (520, 380), (478, 384), (462, 330)), mark=drop(385, 496, 1))
# Vinegar: tall, with a long neck.
tall = shape((356, 90, 1), (404, 90, 1), (408, 210), (424, 270), (462, 320), (470, 380), (470, 604, 1), (456, 620, 1), (304, 620, 1), (290, 604, 1), (290, 380), (298, 320), (336, 270), (352, 210))
D['vinegar'] = pack(tall, rect(280, 390, 480, 570, 2), cap=rect(346, 30, 414, 96, 6),
                    mark=unary_union([ell(380 + 30 * math.sin(math.radians(a)), 482 - 30 * math.cos(math.radians(a)), 9, 22, a) for a in (-70, -20, 30, 80)] + [limb([(380, 540), (380, 500)], [6, 6])]))
# Dressing: a round flask.
flask = shape((346, 200, 1), (414, 200, 1), (420, 260), (478, 322), (520, 410), (520, 520), (478, 612, 1), (462, 620, 1), (298, 620, 1), (282, 612, 1), (240, 520), (240, 410), (282, 322), (340, 260))
random.seed(6)
D['dressing'] = pack(flask, ell(380, 474, 100, 88), cap=rect(330, 134, 430, 204, 8),
                     mark=unary_union([ell(x, y, 8, 15, random.uniform(0, 180)) for x, y in [(340, 440), (384, 424), (424, 452), (328, 492), (372, 480), (416, 504), (362, 526)]]))
# Cooking sauces: a square bottle with a wide cap.
square = shape((310, 220, 1), (450, 220, 1), (462, 250), (520, 290), (526, 330), (526, 600, 1), (512, 620, 1), (248, 620, 1), (234, 600, 1), (234, 330), (240, 290), (298, 250))
D['sauce'] = pack(square, rect(224, 350, 536, 556, 2), cap=rect(298, 142, 462, 214, 8),
                  mark=unary_union([limb([(x, 500), (x - 14, 474), (x + 14, 440), (x, 404)], [5, 13, 13, 4]) for x in (330, 380, 430)]))
# Miso: a tub.
tub = shape((222, 440, 1), (538, 440, 1), (512, 606, 1), (496, 620, 1), (264, 620, 1), (248, 606, 1))
D['miso'] = pack(tub, shape((222, 474, 1), (538, 474, 1), (520, 580, 1), (240, 580, 1)), cap=rect(208, 392, 552, 440, 10),
                 mark=shape((334, 512, 1), (426, 512, 1), (414, 540), (394, 552), (366, 552), (346, 540)))
tin = ell(400, 210, 230, 62)
can = unary_union([Polygon([(170, 224), (630, 224), (630, 400), (170, 400)]), ell(400, 400, 230, 62)]).difference(tin.buffer(GAP))
D['tin'] = {'viewBox': [160, 140, 480, 330], 'back': path(can.difference(fishmark(400, 366, 1.7))),
            'parts': {'lid': {'d': path(tin.difference(ell(400, 210, 200, 48).boundary.buffer(3))), 'at': [400, 210]}}, 'marks': path(ell(480, 206, 38, 16).difference(ell(480, 206, 24, 8)))}
loops = []
for i, (x, w) in enumerate([(210, 150), (300, 190), (420, 170), (500, 180), (590, 140), (360, 120), (470, 110)]):
    top_y = [190, 140, 120, 150, 200, 200, 210][i]
    loops.append(unary_union([limb([(x - w / 2 + k * 18, 300), (x - w / 4 + k * 10, top_y + k * 20), (x + w / 4 - k * 10, top_y + k * 20), (x + w / 2 - k * 18, 300)], [11] * 4) for k in range(3)]))
pile = None
for l in loops:
    pile = l if pile is None else pile.difference(l.buffer(4)).union(l)
D['noodles'] = {'viewBox': [100, 60, 600, 502], 'back': path(bowl.union(unary_union([limb([(470, 292), (640, 70)], [12, 16]), limb([(510, 292), (690, 90)], [12, 16])]).difference(pile.buffer(GAP)))),
                'parts': {'noodle': {'d': path(pile.intersection(Polygon([(100, 60), (700, 60), (700, 292), (100, 292)]))), 'at': [400, 200]}}}
random.seed(8)
chips = None
for i in range(13):
    x = 190 + i * 34
    c = affinity.rotate(Polygon([(x - 17, 90 + random.uniform(-40, 70)), (x + 17, 90 + random.uniform(-40, 70)), (x + 17, 420), (x - 17, 420)]), (i - 6) * 3.4 + random.uniform(-5, 5), origin=(x, 420))
    chips = c if chips is None else chips.difference(c.buffer(GAP / 2)).union(c)
bag = shape((160, 300, 1), (280, 336), (400, 346), (520, 336), (640, 300, 1), (590, 590, 1), (210, 590, 1))
D['fries'] = {'viewBox': [100, 30, 600, 566], 'back': path(bag), 'parts': {'chip': {'d': path(chips.difference(bag.buffer(GAP))), 'at': [400, 200]}}}


def dumpling(x, y, k):
    base = shape((-190, 60), (-150, -30), (-60, -96), (0, -106), (60, -96), (150, -30), (190, 60), (100, 92), (0, 98), (-100, 92))
    pleats = [line((a * 1.02, -110 + abs(a) * 0.42), (a * 0.72, -48 + abs(a) * 0.34), w=7) for a in (-120, -80, -40, 0, 40, 80, 120)]
    return affinity.translate(affinity.scale(base.difference(unary_union(pleats)), k, k, origin=(0, 0)), x, y), affinity.translate(affinity.scale(base, k, k, origin=(0, 0)), x, y)


d1, h1 = dumpling(300, 360, 1.05)
d2, h2 = dumpling(500, 230, 0.95)
D['dumpling'] = {'viewBox': [94, 124, 594, 344], 'back': path(d2.difference(h1.buffer(GAP))), 'parts': {'dumpling': {'d': path(d1), 'at': [300, 360]}}}
pod = lambda: limb([(110, 320), (220, 260), (340, 240), (470, 260), (590, 310), (680, 300)], [10, 84, 96, 96, 70, 8])
beans = unary_union([ell(x, y, 38, 34) for x, y in [(236, 262), (350, 246), (466, 266)]])
p1 = pod()
D['edamame'] = {'viewBox': [90, 170, 610, 340], 'back': path(unary_union([p1.difference(beans.buffer(GAP)), affinity.translate(affinity.rotate(pod(), -12), 10, 130).difference(p1.buffer(GAP))])), 'parts': {'bean': {'d': path(beans), 'at': [350, 246]}}}
fronds = []
for x, h, lean in [(230, 300, -40), (330, 410, 20), (440, 460, -24), (550, 380, 36), (640, 260, 10)]:
    fronds.append(limb([(x, 520), (x + lean, 520 - h * 0.3), (x - lean, 520 - h * 0.62), (x + lean * 1.2, 520 - h)], [26, 62, 58, 8]))
sea = None
for f in fronds:
    sea = f if sea is None else sea.difference(f.buffer(GAP)).union(f)
D['seaweed'] = {'viewBox': [150, 40, 560, 500], 'back': path(ell(435, 520, 270, 14)), 'parts': {'leaf': {'d': path(sea.difference(ell(435, 520, 270, 14).buffer(GAP / 2)).intersection(Polygon([(0, 0), (900, 0), (900, 520), (0, 520)]))), 'at': [440, 300]}}}
cap = shape((150, 300), (190, 190), (300, 110), (420, 96), (540, 130), (630, 220), (650, 306), (540, 330), (400, 336), (250, 330))
star = unary_union([line((330, 190), (450, 230), w=14, smooth=False), line((420, 170), (360, 254), w=14, smooth=False), line((500, 200), (560, 260), w=12, smooth=False)])
D['mushroom'] = {'viewBox': [140, 86, 520, 460], 'back': path(shape((330, 350, 1), (470, 350, 1), (458, 440), (480, 520), (400, 540), (320, 520), (342, 440))), 'parts': {'cap': {'d': path(cap.difference(star)), 'at': [400, 280]}}}

# ---------------------------------------------------------------- anything else
front = Polygon([(110, 230), (420, 300), (420, 560), (110, 480)])
side = Polygon([(430, 300), (700, 226), (700, 474), (430, 560)])
lid = Polygon([(114, 220), (390, 150), (696, 216), (425, 290)])
D['box'] = {'viewBox': [104, 144, 602, 422], 'back': path(side), 'rest': path(front), 'parts': {'box': {'d': path(lid), 'at': [400, 220]}}}

# Names on legs, where the leg is widest. A cut on two legs is named on the hind one. The last number is the size.
LEGS = {
    'cow': {'shank': [(845, 434)]},
    'pig': {'knuckle': [(806, 442, 0.95)]},
    'lamb': {'shank': [(745, 434, 0.85)]},
    'chicken': {'drumstick': [(463, 465, 0.84)]},
}
MOVED = {'bream': {'body': (400, 372)}, 'lamb': {'shoulder': (386, 368)}, 'chicken': {'back': (650, 330)}}
# Where "whole" goes: on the head or the neck.
WHOLE = {
    'salmon': (156, 262), 'cod': (156, 268), 'tuna': (160, 272), 'bream': (156, 292), 'zander': (184, 262),
    'flatfish': (160, 302), 'herring': (166, 272), 'shrimp': (128, 320), 'squid': None, 'crab': None, 'lobster': (390, 300),
    'chicken': (264, 184), 'duck': (254, 186),
}
for k, moved in MOVED.items():
    for n, at in moved.items():
        D[k]['parts'][n]['at'] = list(at)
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
        k: {'viewBox': d['viewBox'], 'layers': [x for x in ('back', 'rest', 'marks') if d.get(x)], 'parts': {n: p['at'] for n, p in d['parts'].items()},
            **({'whole': WHOLE[k]} if WHOLE.get(k) else {}),
            **({'legs': LEGS[k]} if k in LEGS else {})}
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
