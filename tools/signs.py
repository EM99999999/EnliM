# The carved signs in the middle of every map: relief, inlay and light in one picture.  python3 tools/signs.py [names]
import numpy as np, cv2, sys, os
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../www/models/'); N = 512; S = 4; M = N * S
def curve(P, n=14):  # points -> smooth closed outline; a point with a third value 1 stays sharp
    P = [tuple(p) + (0,) * (3 - len(p)) for p in P]; out = []; k = len(P)
    for i in range(k):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % k], P[(i + 2) % k]; m1 = (0, 0) if b[2] else ((c[0] - a[0]) / 2, (c[1] - a[1]) / 2); m2 = (0, 0) if c[2] else ((d[0] - b[0]) / 2, (d[1] - b[1]) / 2)
        for t in np.linspace(0, 1, n, endpoint=False): h = (2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t); out.append(tuple(h[0] * b[q] + h[1] * m1[q] + h[2] * c[q] + h[3] * m2[q] for q in (0, 1)))
    return out
px = lambda P: np.round((np.array(P, float) * [.5, -.5] + .5) * M).astype(np.int32)
class Sheet:
    def __init__(s): s.m = np.zeros((M, M), np.uint8)
    def fill(s, P, v=255, mir=False, smooth=True):
        for f in ([1, -1] if mir else [1]): Q = [(p[0] * f,) + tuple(p[1:]) for p in P]; cv2.fillPoly(s.m, [px(curve(Q) if smooth else [q[:2] for q in Q])], v)
    def line(s, P, w, v=255, closed=False): cv2.polylines(s.m, [px(P)], closed, v, max(1, int(w * M / 2)), cv2.LINE_AA)
    def ring(s, r, w, v=255, c=(0, 0)): cv2.circle(s.m, tuple(int(v) for v in px([c])[0]), int(r * M / 2), v, max(1, int(w * M / 2)), cv2.LINE_AA)
    def dot(s, x, y, r, v=255): cv2.circle(s.m, tuple(int(v) for v in px([(x, y)])[0]), int(r * M / 2), v, -1, cv2.LINE_AA)
    def horn(s, P, w0, w1=0, v=255, mir=False, sharp=1):  # a stroke that narrows along the way
        Q = np.array(curve(P + P[-2:0:-1])[:14 * (len(P) - 1) + 1] if len(P) > 2 else P, float); k = np.linspace(0, 1, len(Q)); d = np.gradient(Q, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); w = (w0 + (w1 - w0) * k ** sharp)[:, None]; poly = np.concatenate([Q + n * w, (Q - n * w)[::-1]])
        for f in ([1, -1] if mir else [1]): cv2.fillPoly(s.m, [px(poly * [f, 1])], v)
    def get(s): return cv2.resize(s.m, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def spin(P, a): c, s = np.cos(a), np.sin(a); return [(p[0] * c + p[1] * s, -p[0] * s + p[1] * c) + tuple(p[2:]) for p in P]
def save(name, inlay, light=None, cut=None, bev=9, q=90):
    a = inlay; d = cv2.distanceTransform((a > .5).astype(np.uint8), cv2.DIST_L2, 5); h = np.clip(d / bev, 0, 1); h = 1 - (1 - h) ** 2; h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.0)
    if cut is not None: h = h - cv2.GaussianBlur(cut, (0, 0), 1.2) * .5
    L = np.zeros_like(a) if light is None else light; im = np.stack([L, a, np.clip(h * .5 + .5, 0, 1)], 2); f = f'{O}sign-{name}.webp'; cv2.imwrite(f, np.uint8(np.clip(im, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, os.path.getsize(f) // 1024, 'KB')  # B light, G inlay, R relief in memory order

def fox():
    s = Sheet(); s.ring(.93, .035)
    for i in range(9): a = (i + .5) * 2 * np.pi / 9; s.horn(spin([(0, .735), (.04, .80), (.01, .885)], a), .032, .002)      # nine little flames for nine tails
    s.fill([(0, .20), (.10, .34, 1), (.24, .52), (.44, .66, 1), (.47, .40), (.40, .16), (.52, -.02, 1), (.37, -.07), (.41, -.23, 1), (.24, -.24), (.13, -.42), (.055, -.60), (0, -.655, 1)], mir=True); s.fill([(-.02, .22, 1), (.02, .22, 1), (.02, -.6, 1), (-.02, -.6, 1)], smooth=False)
    k = Sheet(); k.fill([(.22, .37, 1), (.37, .52, 1), (.385, .34), (.31, .21, 1)], mir=True); k.fill([(.09, -.03, 1), (.20, .09), (.34, .125, 1), (.27, -.02), (.16, -.075)], mir=True); k.fill([(-.045, -.50), (0, -.48), (.045, -.50), (0, -.56)]); k.horn([(.0, .13), (0, .25), (0, .37)], .032, .001); k.horn([(.085, .15), (.115, .24), (.10, .33)], .021, .001, mir=True); k.horn([(.20, -.13), (.27, -.12), (.345, -.145)], .017, .001, mir=True); k.horn([(.17, -.2), (.23, -.205), (.29, -.235)], .014, .001, mir=True)
    m = s.get() * (1 - k.get()); save('fox', m, k.get() * s.get())
def spider():
    s = Sheet(); n = 16; R = np.random.default_rng(3); L = [(.98 if i % 2 == 0 else .9) * R.uniform(.93, 1) for i in range(n)]; A = [i * 2 * np.pi / n + R.uniform(-.05, .05) for i in range(n)]
    for a, l in zip(A, L): s.horn([(0, 0), (np.sin(a) * l * .5, np.cos(a) * l * .5), (np.sin(a) * l, np.cos(a) * l)], .011, .006)
    for j, r in enumerate([.1, .175, .26, .35, .445, .545, .65, .76, .86]):
        for i in range(n):
            a, b = A[i], A[(i + 1) % n] + (2 * np.pi if i == n - 1 else 0); r1, r2 = r * R.uniform(.97, 1.03), r * R.uniform(.97, 1.03)
            if j > 5 and R.random() < .13: continue
            m = (a + b) / 2; q = [(np.sin(a) * r1, np.cos(a) * r1), (np.sin(m) * r * .885, np.cos(m) * r * .885), (np.sin(b) * r2, np.cos(b) * r2)]; t = np.linspace(0, 1, 9)[:, None]; q = np.array(q); s.line((1 - t) ** 2 * q[0] + 2 * t * (1 - t) * q[1] + t * t * q[2], .0085 if j < 6 else .007)
    s.dot(0, 0, .035); m = s.get(); g = cv2.GaussianBlur(m, (0, 0), 5); save('spider', m, np.clip(m * .8 + g * .8, 0, 1), bev=3)
def ice():
    s = Sheet(); s.ring(.93, .03)
    for i in range(8):
        a = i * np.pi / 4; big = i % 2 == 0; l = .84 if big else .6; w = .115 if big else .085; s.fill(spin([(0, l, 1), (w, .27, 1), (0, .13, 1), (-w, .27, 1)], a), smooth=False)
        if big:
            for f in (1, -1): s.horn(spin([(0, .42), (.10 * f, .53), (.19 * f, .60)], a), .026, .006); s.horn(spin([(0, .58), (.07 * f, .66), (.125 * f, .71)], a), .02, .004)
    k = Sheet()
    for i in range(8): a = i * np.pi / 4; big = i % 2 == 0; k.line(spin([(0, .2), (0, .76 if big else .54)], a), .012)
    c = Sheet(); c.fill(spin([(np.sin(i * np.pi / 3) * .115, np.cos(i * np.pi / 3) * .115, 1) for i in range(6)], 0), smooth=False); m = np.maximum(s.get() - k.get(), c.get()); save('ice', m, np.clip(c.get() + k.get() * s.get(), 0, 1))
def knight():
    s = Sheet(); s.ring(.93, .035); s.ring(.80, .012)
    s.fill([(0, .30), (.13, .40), (.20, .33), (.24, .20, 1), (.36, .27), (.47, .43), (.46, .68, 1), (.63, .47), (.62, .22), (.46, .05), (.40, -.02, 1), (.43, -.17), (.33, -.33), (.345, -.50, 1), (.20, -.44), (.11, -.62), (0, -.70, 1)], mir=True); s.fill([(-.03, .28, 1), (.03, .28, 1), (.03, -.6, 1), (-.03, -.6, 1)], smooth=False); s.fill([(0, .72, 1), (.07, .55), (.09, .44), (0, .33, 1)], mir=True)
    k = Sheet(); k.fill([(.075, -.02, 1), (.20, .06), (.34, .125, 1), (.31, -.03), (.18, -.085)], mir=True); k.fill([(0, -.115, 1), (.045, -.20), (.02, -.235), (0, -.215)], mir=True)
    k.fill([(0, -.31), (.12, -.29), (.25, -.255, 1), (.215, -.345), (.18, -.32, 1), (.155, -.44, 1), (.12, -.345, 1), (.07, -.35), (.045, -.40, 1), (.02, -.35), (0, -.35)], mir=True); k.horn([(.0, .12), (0, .2), (0, .29)], .025, .001); k.horn([(.1, .17), (.15, .23), (.17, .32)], .02, .001, mir=True)
    for i in range(12): a = i * np.pi / 6; k.dot(np.sin(a) * .865, np.cos(a) * .865, .017)
    save('knight', s.get() * (1 - k.get()), k.get())
def shadow():
    s = Sheet(); s.ring(.95, .022); s.ring(.74, .018); s.ring(.36, .014)
    for f in (0, np.pi): s.line(spin([(np.sin(i * 2 * np.pi / 3) * .74, np.cos(i * 2 * np.pi / 3) * .74) for i in range(3)], f), .022, closed=True)
    R = np.random.default_rng(11); W = Sheet()
    for i in range(12):  # made-up letters between the rings
        a = i * np.pi / 6 + .26; P = [(-.035, -.05), (-.035, .05), (.035, .05), (.035, -.05), (0, 0), (0, .06), (0, -.06)]; o = R.permutation(7)[:4]; f = lambda p: spin([(p[0] * 1.1, .845 + p[1])], a)[0]; W.line([f(P[j]) for j in o], .013); W.dot(*f((.05, -.055)), .009)
    for i in range(6): a = i * np.pi / 3; s.dot(np.sin(a) * .74, np.cos(a) * .74, .05); s.dot(np.sin(a) * .74, np.cos(a) * .74, .028, 0)
    s.fill([(-.26, 0, 1), (0, .135), (.26, 0, 1), (0, -.135)]); s.dot(0, 0, .085, 0); s.dot(0, 0, .042); m = np.maximum(s.get(), W.get()); g = cv2.GaussianBlur(m, (0, 0), 6); save('shadow', m, np.clip(m * .9 + g * .9, 0, 1), bev=4)
def snake():
    s = Sheet(); s.ring(.93, .035); s.ring(.80, .012)
    t = np.linspace(0, 1, 90); path = np.array(curve([(.30, .36), (.10, .56), (-.22, .50), (-.33, .26), (-.10, .05), (.18, -.08), (.30, -.32), (.08, -.54), (-.24, -.48), (-.36, -.28), (-.44, -.42), (-.60, -.30)] + [(-.60, -.30)])[:14 * 11 + 1]); k = np.linspace(0, 1, len(path)); w = np.interp(k, [0, .08, .35, .7, 1], [.075, .085, .115, .09, .004]); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); cv2.fillPoly(s.m, [px(np.concatenate([path + n * w[:, None], (path - n * w[:, None])[::-1]]))], 255)
    s.fill([(.16, .46), (.20, .60), (.36, .64), (.50, .52), (.64, .36, 1), (.55, .25), (.40, .22), (.24, .30)]); s.horn([(.60, .33), (.68, .27), (.735, .285)], .014, .008); s.horn([(.655, .285), (.70, .24), (.70, .20)], .012, .003)
    K = Sheet(); K.fill([(.36, .47, 1), (.42, .54), (.51, .46, 1), (.43, .45)]); K.horn([(.60, .315), (.50, .305), (.38, .33)], .012, .004)
    for i in range(16, len(path) - 14, 7): c = path[i]; u = w[i] * .62; K.line([c - n[i] * u - d[i] * u * .55, c, c + n[i] * u - d[i] * u * .55], .012)
    save('snake', s.get() * (1 - K.get()), K.get() * s.get())
def claw():
    s = Sheet(); s.ring(.93, .035)
    for x, l, w in ((-.36, .52, .085), (0, .68, .105), (.36, .52, .085)):
        P = np.array([(x + .17 * f + .06 * np.sin(f * 3.1), l * f) for f in np.linspace(1, -1, 26)]); k = np.linspace(0, 1, 26); W = w * np.sin(np.pi * np.clip(k * .97 + .02, 0, 1)) ** .75 * (1.15 - .5 * k); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1); R = np.random.default_rng(int(x * 9) + 7); j1, j2 = (1 + .22 * R.standard_normal((2, 26)))
        cv2.fillPoly(s.m, [px(np.concatenate([P + n * (W * j1)[:, None], (P - n * (W * j2)[:, None])[::-1]]))], 255)
        for i in (5, 11, 17): q = P[i]; s.fill([tuple(q + n[i] * W[i] * .8), tuple(q + n[i] * (W[i] + .075) - d[i] * .1) + (1,), tuple(q + n[i] * W[i] * .8 + d[i] * .06)]) if i % 2 else s.fill([tuple(q - n[i] * W[i] * .8), tuple(q - n[i] * (W[i] + .07) - d[i] * .1) + (1,), tuple(q - n[i] * W[i] * .8 + d[i] * .06)])
    m = s.get(); g = cv2.GaussianBlur(m, (0, 0), 7); save('claw', m, np.clip(m * .9 + g * .5, 0, 1), bev=12)
def dragon():
    s = Sheet(); s.ring(.93, .035); s.ring(.80, .012)
    # a dragon's head from the side, horns swept back, mouth open, with flames for a mane
    s.fill([(-.62, .02, 1), (-.60, .13), (-.47, .20), (-.36, .24), (-.24, .37), (-.10, .40), (.02, .33), (.16, .20), (.30, .10), (.40, -.06), (.42, -.30), (.34, -.58), (.14, -.66), (.06, -.50), (-.06, -.38), (-.20, -.36), (-.36, -.40), (-.52, -.36, 1), (-.50, -.27), (-.36, -.24), (-.22, -.17), (-.16, -.07), (-.28, -.05), (-.40, -.075, 1), (-.42, -.01), (-.50, -.065, 1), (-.53, .0)])
    s.horn([(-.03, .34), (.18, .50), (.46, .56), (.66, .44)], .075, .002); s.horn([(.13, .22), (.32, .32), (.52, .30), (.64, .18)], .055, .002); s.horn([(.30, .06), (.46, .12), (.60, .04), (.64, -.08)], .05, .002); s.horn([(.40, -.14), (.54, -.12), (.62, -.24), (.60, -.36)], .05, .002); s.horn([(.40, -.36), (.50, -.38), (.545, -.50), (.48, -.60)], .045, .002); s.horn([(-.50, .17), (-.54, .28), (-.48, .38)], .03, .001); s.horn([(-.17, -.36), (-.16, -.50), (-.26, -.60)], .035, .001)
    k = Sheet(); k.fill([(-.26, .14, 1), (-.13, .245), (.0, .23, 1), (-.08, .13), (-.18, .10)]); k.dot(-.515, .10, .018); k.horn([(-.14, -.03), (.06, .02), (.16, -.12), (.12, -.30)], .018, .002); k.horn([(.08, .10), (.24, .0), (.28, -.2), (.22, -.42)], .016, .002)
    for x, y in ((-.42, -.30), (-.32, -.28)): k.fill([(x - .03, y - .02, 1), (x + .005, y + .07, 1), (x + .03, y - .01, 1)], smooth=False)
    save('dragon', s.get() * (1 - k.get()), k.get() * s.get())
ALL = dict(fox=fox, spider=spider, ice=ice, knight=knight, shadow=shadow, snake=snake, claw=claw, dragon=dragon)
for k in sys.argv[1:] or ALL: ALL[k]()
