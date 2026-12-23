# Moss and small plants: the green floor and the cards that stand on it.  python3 tools/moss.py [moss plants leaves]
import numpy as np, cv2, sys, os
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../www/models/'); R = np.random.default_rng(5)
def leaf(L, w, bend=.15, n=7):  # outline of a small leaf that starts at 0,0 and points along +x
    k = np.linspace(0, 1, n); f = w * np.sin(np.pi * k ** .8) ** .8; y = bend * L * k * k; up = np.stack([k * L, y + f], 1); dn = np.stack([k * L, y - f], 1); return up, dn, np.stack([k * L, y], 1)
def turn(P, a): c, s = np.cos(a), np.sin(a); return P @ np.array([[c, s], [-s, c]])
SH = 4; fx = lambda P: np.round(np.asarray(P) * (1 << SH)).astype(np.int32)
def poly(im, P, v): cv2.fillPoly(im, [fx(P)], v, cv2.LINE_AA, SH)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_WRAP) if 0 else tile(a, s)
def tile(a, s): p = int(s * 4) + 2; b = np.pad(a, p, mode='wrap'); return cv2.GaussianBlur(b, (0, 0), s)[p:-p, p:-p]
def moss(N=1024):
    A = np.full((N, N), .07, np.float32); H = np.zeros((N, N), np.float32); T = 5200
    f = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(f, f); r = np.hypot(kx, ky); s = np.where((r > 1.5) & (r < 14), np.maximum(r, 1) ** -1.6, 0); C = np.fft.ifft2(np.fft.fft2(R.standard_normal((N, N))) * s).real; C = C / C.std()   # clumps: where plants stand high
    X = R.random((T * 3, 2)) * N; keep = R.random(T * 3) < np.clip(.62 + .3 * C[X[:, 1].astype(int), X[:, 0].astype(int)], .16, 1); X = X[keep][:T]; T = len(X)
    for i, (x, y) in enumerate(X):
        t = i / T; hi = C[int(y), int(x)]; b = (.17 + .5 * t ** 1.4) * R.uniform(.8, 1.25) * (1 + .1 * hi); kind = R.random(); n = R.integers(5, 9); a0 = R.random() * 6.28
        if kind < .62: L, w = R.uniform(9, 19), .33
        elif kind < .86: L, w, n = R.uniform(6, 11), .5, 3 + R.integers(0, 3)
        else: L, w, n = R.uniform(18, 34), .11, R.integers(4, 8)
        for j in range(n):
            a = a0 + j / n * 6.283 + R.normal(0, .16); l = L * R.uniform(.75, 1.15); up, dn, mid = leaf(l, l * w, R.uniform(-.25, .25)); o = np.array([[x, y]]); up, dn, mid = [turn(q, a) + o for q in (up, dn, mid)]; lit = .82 + .3 * np.cos(a + 2.2); z = .35 + t * .65 + R.uniform(-.08, .08)
            for ox in ((0, N) if x < 40 else (0, -N) if x > N - 40 else (0,)):
                for oy in ((0, N) if y < 40 else (0, -N) if y > N - 40 else (0,)):
                    d = np.array([[ox, oy]]); q = np.concatenate([up, dn[::-1]]) + d; poly(A, q + [[1.6, 2.4]], float(b * .22)); poly(A, np.concatenate([up, mid[::-1]]) + d, float(b * lit * 1.12)); poly(A, np.concatenate([dn, mid[::-1]]) + d, float(b * lit * .84)); poly(H, q, float(z)); cv2.polylines(A, [fx(mid[1:-1] + d)], False, float(b * lit * 1.36), 1, cv2.LINE_AA, SH)
    A = tile(A, .5); h = tile(H, 1.3) + C * .05; low = tile(H, 14); A = A * (.72 + .28 * np.clip((tile(H, 3) - low) * 4 + .8, 0, 1.4)); A = A * np.clip(1 + .13 * tile(C.astype(np.float32), 3), .5, 1.5); nx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * 2.4; ny = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 2.4; l = np.sqrt(nx ** 2 + ny ** 2 + 1)
    im = np.stack([ny / l * .5 + .5, nx / l * .5 + .5, np.clip(A * 1.05, 0, 1)], 2); cv2.imwrite(O + 'moss.webp', np.uint8(np.clip(im, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, 80]); print('moss', os.path.getsize(O + 'moss.webp') // 1024, 'KB', A.mean().round(3), A.std().round(3))
# plants: a sheet of four cards, each drawn as seen from the side and a little from above. red, green, blue and what is empty
def plants(N=1024, S=2):
    W = N // 2 * S; sheet = []
    def blank(): return np.zeros((W, W, 3), np.float32), np.zeros((W, W), np.float32)
    def lf(im, al, x, y, a, L, w, c, bend=.2, vein=True):
        up, dn, mid = leaf(L, L * w, bend, 10); o = np.array([[x, y]]); up, dn, mid = [turn(q, a) + o for q in (up, dn, mid)]; q = np.concatenate([up, dn[::-1]]); c = np.asarray(c, float); up_ = np.sin(a) < 0; k1, k2 = (1.12, .8)
        poly(al, q, 1.); poly(im, np.concatenate([up, mid[::-1]]), tuple(map(float, c * k2))); poly(im, np.concatenate([dn, mid[::-1]]), tuple(map(float, c * k1)))
        if vein: cv2.polylines(im, [fx(mid)], False, tuple(map(float, np.minimum(1, c * 1.35 + .03))), 2 * S // 2, cv2.LINE_AA, SH)
    G = np.array([.20, .60, .28])  # blue, green, red order
    def bush(im, al, n, Lr, w, base, col, spread=1.35, up=.9):  # leaves that fan out from the foot, the back ones dark
        for i in range(n): k = i / n; a = -np.pi / 2 + R.uniform(-spread, spread) * (1 - .12 * k); r = R.uniform(0, .52) * (1 - .35 * k); b = .28 + .78 * k; x = W * .5 + np.cos(a) * W * r * .62; y = W * base + np.sin(a) * W * r * up; lf(im, al, x, y, a + R.normal(0, .3), W * R.uniform(*Lr), w * R.uniform(.85, 1.15), np.clip(col * b * R.uniform(.82, 1.2, 3), 0, 1), R.uniform(-.25, .25))
    im, al = blank(); bush(im, al, 74, (.13, .23), .30, .93, G); sheet.append((im, al))                      # broad little leaves
    im, al = blank()
    for i in range(13):  # fern fronds
        k = i / 13; a = -np.pi / 2 + (R.uniform(-1.05, 1.05)) * (1.05 - .5 * k); L = W * R.uniform(.5, .7) * (1 - .32 * abs(np.cos(a))); b = .3 + .75 * k; c = np.clip(np.array([.18, .60, .30]) * b, 0, 1); P = [(W * .5 + np.cos(a) * L * t + np.sign(np.cos(a)) * 0, W * .95 + np.sin(a) * L * t + L * .28 * t * t * abs(np.cos(a))) for t in np.linspace(0, 1, 22)]
        for j in range(1, 21): t = j / 21; d = np.array(P[j]) - P[j - 1]; q = np.arctan2(d[1], d[0]); l = L * .24 * np.sin(np.pi * (.1 + .88 * t)) ** .8; [lf(im, al, *P[j], q + e * 1.05, l, .17, c * R.uniform(.85, 1.15), e * .25, False) for e in (1, -1)]
        cv2.polylines(im, [fx(P)], False, tuple(map(float, c * .75)), 3 * S // 2, cv2.LINE_AA, SH); cv2.polylines(al, [fx(P)], False, 1., 3 * S // 2, cv2.LINE_AA, SH)
    sheet.append((im, al)); im, al = blank(); bush(im, al, 50, (.09, .16), .33, .95, G * .92, 1.35, .75)     # low leaves with small flowers
    for i in range(13):
        a = R.uniform(-1.05, 1.05); r = R.uniform(.34, .66); x, y = W * (.5 + np.sin(a) * r * .74), W * (.94 - np.cos(a) * r); s = W * R.uniform(.030, .043); cv2.line(im, (int(W * .5 + (x - W * .5) * .4), int(W * .9)), (int(x), int(y)), (.12, .4, .2), 2 * S, cv2.LINE_AA); cv2.line(al, (int(W * .5 + (x - W * .5) * .4), int(W * .9)), (int(x), int(y)), 1., 2 * S, cv2.LINE_AA); q0 = R.random() * 6.3; yel = R.random() < .32
        for p in range(5): q = q0 + p * 1.2566; e = 1 - .12 * (p % 2); lf(im, al, x, y, q, s * 1.45, .42, np.array([.93, .97, 1.]) * e if not yel else np.array([.25, .84, 1.]) * e, 0, False)
        cv2.circle(im, (int(x), int(y)), int(s * .36), (.1, .62, .95) if not yel else (.1, .5, .85), -1, cv2.LINE_AA)
    sheet.append((im, al)); im, al = blank()
    for i in range(62):  # grass
        k = i / 62; x = W * (.5 + R.normal(0, .13)); L = W * R.uniform(.4, .95) * (1.03 - .12 * k); lean = R.normal(0, .34); b = .3 + .75 * k; w = W * R.uniform(.007, .0125); c = np.array([.16, .60, .34]) * b * R.uniform(.85, 1.15); t = np.linspace(0, 1, 12); P = np.stack([x + lean * L * t ** 1.9, W * 1.0 - L * t * (1 - .25 * abs(lean) * t)], 1); q = w * (1 - t ** 1.7) + .5; l_, r_ = P - np.stack([q, q * 0], 1), P + np.stack([q, q * 0], 1); poly(al, np.concatenate([l_, r_[::-1]]), 1.)
        for j in range(11): g = .55 + .75 * t[j]; poly(im, [l_[j], P[j], P[j + 1], l_[j + 1]], tuple(map(float, np.clip(c * g * .8, 0, 1)))); poly(im, [P[j], r_[j], r_[j + 1], P[j + 1]], tuple(map(float, np.clip(c * g * 1.1, 0, 1))))
    sheet.append((im, al)); out = []
    for im, al in sheet:
        im = cv2.resize(im, (N // 2, N // 2), interpolation=cv2.INTER_AREA); al = np.clip(cv2.resize(al, (N // 2, N // 2), interpolation=cv2.INTER_AREA), 0, 1); al[:, :3] = al[:, -3:] = 0; al[:3] = 0; w = cv2.GaussianBlur(al, (0, 0), 7) + 1e-4; soft = cv2.GaussianBlur(im, (0, 0), 7) / w[..., None]; im = np.where(al[..., None] > .02, im / np.maximum(al, .02)[..., None], soft); out.append(np.dstack([im, al]))
    im = np.vstack([np.hstack(out[:2]), np.hstack(out[2:])]); cv2.imwrite(O + 'plants.webp', np.uint8(np.clip(im, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, 82]); print('plants', os.path.getsize(O + 'plants.webp') // 1024, 'KB')
# four single leaves for the bigger plants: broad leaf, fern frond, jungle leaf (all pointing up from the middle of the lower edge) and a lily pad from above
def leaves(N=512, S=4):
    W = N // 2 * S; out = []; yy, xx = np.mgrid[0:W, 0:W].astype(np.float32); u = (xx / W - .5) * 2; v = 1 - yy / W
    def fin(c, al): out.append((np.clip(c, 0, 1).astype(np.float32), al.astype(np.float32)))
    def col(b, g, r, k): return np.stack([b * k, g * k, r * k], 2)
    # broad: heart shaped with curved veins
    t = np.clip((v - .03) / .95, 0, 1); w = .80 * np.maximum(0, np.sin(np.pi * t ** .62)) ** .75 * (1 - .12 * t); q = np.abs(u) / np.maximum(w, 1e-3); al = np.clip((w - np.abs(u)) * W * .25, 0, 1) * (v > .03) * (v < .98); vein = np.abs(((t * 1.25 - np.abs(u) * .62 + .06 * np.abs(u) ** 2) * 9) % 1 - .5) * 2; k = .62 + .34 * (1 - vein ** 2.2) - .16 * np.clip(q, 0, 1) ** 3 + .1 * t; k += .55 * np.exp(-(np.abs(u) / (.026 * (1.15 - t))) ** 2) ; k *= np.where(u > 0, 1.06, .88); k = np.where(q > .93, k * 1.22, k); fin(col(.20, .62, .30, k), al)
    # fern frond
    im, al = np.zeros((W, W, 3), np.float32), np.zeros((W, W), np.float32); n = 19
    for j in range(n):
        t = (j + .5) / n; l = W * .40 * np.sin(np.pi * (.12 + .86 * t ** .9)) ** .85; y = W * (1 - .02 - .95 * t)
        for e in (1, -1):
            a = -np.pi / 2 + e * (1.18 - .35 * t); up, dn, mid = leaf(l, l * .045 + 11, -e * .16, 12); o = np.array([[W * .5, y]]); up, dn, mid = [turn(z, a) + o for z in (up, dn, mid)]; b = (.72 + .4 * t) * (1.05 if e > 0 else .85) * R.uniform(.9, 1.1); c = np.array([.18, .62, .32]) * b; poly(al, np.concatenate([up, dn[::-1]]), 1.); poly(im, np.concatenate([up, mid[::-1]]), tuple(map(float, c * 1.12))); poly(im, np.concatenate([dn, mid[::-1]]), tuple(map(float, c * .82)))
    cv2.line(im, (W // 2, W - 2), (W // 2, int(W * .05)), (.2, .5, .34), 5 * S // 2, cv2.LINE_AA); cv2.line(al, (W // 2, W - 2), (W // 2, int(W * .05)), 1., 5 * S // 2, cv2.LINE_AA); fin(im, al)
    # jungle leaf: wide, cut between the ribs
    t = np.clip((v - .02) / .96, 0, 1); w = .92 * np.maximum(0, np.sin(np.pi * t ** .66)) ** .7; rib = (t * 1.5 - np.abs(u) * .55) * 6; f = np.abs(rib % 1 - .5) * 2; slit = np.clip((np.abs(u) / np.maximum(w, 1e-3) - .42) / .58, 0, 1); al = np.clip((w - np.abs(u)) * W * .25, 0, 1) * (v > .02) * np.clip((f - (.02 + .34 * slit ** 1.5) * (slit > 0) ) * 14, 0, 1); k = .60 + .30 * f - .15 * np.clip(np.abs(u) / np.maximum(w, 1e-3), 0, 1) ** 2 + .6 * np.exp(-(np.abs(u) / .028) ** 2) + .28 * np.exp(-((1 - f) / .12) ** 2); k *= np.where(u > 0, 1.05, .85); fin(col(.20, .58, .24, k), al)
    # lily pad
    r = np.hypot(u, v * 2 - 1); a = np.arctan2(u, v * 2 - 1); al = np.clip((.95 + .015 * np.sin(a * 9) - r) * W * .25, 0, 1) * (1 - np.clip((.30 - np.abs(a)) * r * 60, 0, 1) * (np.abs(a) < .32)); vein = np.abs((a * 11 / 6.2832) % 1 - .5) * 2; k = .66 + .16 * vein - .16 * r + .30 * np.exp(-((1 - vein) / .10) ** 2) * (1 - r * .6) + .34 * np.exp(-((r - .91) / .035) ** 2); fin(col(.24, .60, .34, k), al)
    done = []
    for im, al in out:
        im = cv2.resize(im * al[..., None], (N // 2, N // 2), interpolation=cv2.INTER_AREA); al = np.clip(cv2.resize(al, (N // 2, N // 2), interpolation=cv2.INTER_AREA), 0, 1); w = cv2.GaussianBlur(al, (0, 0), 5) + 1e-4; soft = cv2.GaussianBlur(im, (0, 0), 5) / w[..., None]; im = np.where(al[..., None] > .02, im / np.maximum(al, .02)[..., None], soft); done.append(np.dstack([im, al]))
    im = np.vstack([np.hstack(done[:2]), np.hstack(done[2:])]); cv2.imwrite(O + 'leaves.webp', np.uint8(np.clip(im, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, 84]); print('leaves', os.path.getsize(O + 'leaves.webp') // 1024, 'KB')
# snow: soft drifts blown one way, small lumps, a few grains that catch the light
def snow(N=512):
    f = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(f, f); r = np.hypot(kx, ky); g = np.fft.fft2(R.standard_normal((N, N)))
    def band(lo, hi, p, sx=1.): q = np.hypot(kx * sx, ky); w = np.where((q > lo) & (q < hi), np.maximum(q, 1) ** p, 0); c = np.fft.ifft2(g * w).real; return (c / c.std()).astype(np.float32)
    big = band(1.5, 7, -1.3, 1.7); drift = 1 - np.abs(np.tanh(band(3, 20, -1.2, 2.2) * .9)); lump = np.maximum(0, band(14, 60, -.7)) ** 1.3; h = big * .55 + drift * .85 + lump * .22 + band(60, 200, 0) * .018; h = tile(h.astype(np.float32), .8)
    nx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * 2.2; ny = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 2.2; l = np.sqrt(nx ** 2 + ny ** 2 + 1); A = .50 + .085 * big + .16 * (drift - .5) + .05 * lump + .16 * (ny / l) + .10 * (nx / l); spark = R.random((N, N)) > .9965; A = np.clip(A, .1, .86); A = np.maximum(A, tile(spark.astype(np.float32), .55) * 2.2 * .9)
    im = np.stack([ny / l * .5 + .5, nx / l * .5 + .5, np.clip(A, 0, 1)], 2); cv2.imwrite(O + 'snow.webp', np.uint8(np.clip(im, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, 82]); print('snow', os.path.getsize(O + 'snow.webp') // 1024, 'KB', A.mean().round(3), A.std().round(3))
A = dict(moss=moss, plants=plants, leaves=leaves, snow=snow)
for k in sys.argv[1:] or A: A[k]()
