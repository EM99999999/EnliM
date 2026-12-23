# Paints the tiling textures the models don't cover: forest floor, weathered stone, grass tufts, bamboo leaves, shrubs.  python3 tools/paint.py
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../www/models/'); R = np.random.default_rng(7); N = 1024
def noise(n, f, o=5, p=.5):  # tiling cloud noise
    k = np.fft.fftfreq(n) * n; kx, ky = np.meshgrid(k, k); r = np.hypot(kx, ky); s = np.where(r >= f, np.maximum(r, 1) ** -(1 + p * 1.6), 0); s[r > f * 2 ** o] = 0
    z = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * s).real; z -= z.mean(); return z / z.std()
def blur(a, s): k = np.fft.fftfreq(a.shape[0]); x, y = np.meshgrid(k, k); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (x * x + y * y))).real
def normal(h, k): return (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k
def save(n, a, h, k, q=88): x, y = normal(h, k); l = np.sqrt(x * x + y * y + 1); Image.fromarray(np.clip(np.stack([a, x / l * .5 + .5, y / l * .5 + .5], 2) * 255, 0, 255).astype('uint8')).save(O + n, quality=q, method=6); print(n, os.path.getsize(O + n) // 1024, 'KB')
# forest floor: thousands of overlapping fallen leaves, stalks and pebbles, each layer shading the one below
H = Image.new('F', (N, N), 0); A = Image.new('F', (N, N), .35); dh = ImageDraw.Draw(H); da = ImageDraw.Draw(A)
def every(f, x, y, m):
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            if -m < x + ox < N + m and -m < y + oy < N + m: f(x + ox, y + oy)
for i in range(9000):
    t = i / 9000; x, y = R.random(2) * N; a = R.random() * 6.283; kind = R.random(); v = .2 + .55 * R.random() ** 1.3
    if kind < .52: L, w = R.uniform(10, 26), R.uniform(2.5, 6)
    elif kind < .9: L, w = R.uniform(16, 44), R.uniform(.7, 1.6)
    else: L = w = R.uniform(2, 7); v = .45 + .4 * R.random()
    c, s = np.cos(a), np.sin(a); bend = R.uniform(-.3, .3) * L; P = [(-1, 0), (-.5, .75), (0, 1), (.5, .7), (1, 0), (.5, -.7), (0, -1), (-.5, -.75)]
    def leaf(X, Y): pts = [(X + (u * L) * c - (q * w + bend * u * u) * s, Y + (u * L) * s + (q * w + bend * u * u) * c) for u, q in P]; sh = [(p[0] + 2.2, p[1] + 2.6) for p in pts]; da.polygon(sh, fill=.1); da.polygon(pts, fill=v); dh.polygon(pts, fill=.5 + t * .5 + v * .3); (kind < .52) and da.line([pts[0], pts[4]], fill=v * .72)
    every(leaf, x, y, 60)
h, a = np.array(H), np.array(A); soft = noise(N, 3, 7); h = blur(h, .9) + soft * .07; a = blur(a, .55) * (.86 + .14 * noise(N, 2, 6)) + .05 * (h - blur(h, 9)); save('floor.webp', np.clip(a * 1.05, 0, 1), h, 3.2)
# stone: grain, chips, pits, hairline cracks, lichen
f = noise(N, 2, 9, .55); g = noise(N, 40, 5, .2); ridge = 1 - np.abs(noise(N, 3, 6, .7)); crack = np.clip((ridge - .985) / .015, 0, 1); pit = np.clip(noise(N, 26, 3, .3) - 1.7, 0, 1); chips = np.round(noise(N, 5, 4, .6) * 2.2) / 2.2
h = f * .16 + g * .035 - blur(crack, .8) * .5 - blur(pit, 1) * .6 + blur(chips, 1.2) * .16; lich = np.clip(noise(N, 7, 5, .4) - 1.05, 0, .6); a = .5 + f * .085 + g * .055 + blur(chips, 1) * .05 - crack * .22 - pit * .25 + lich * .3; save('slab.webp', np.clip(a, 0, 1), h, 3.4)
# plants on see-through cards
def card(n, w, h, draw, S=3):
    im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); draw(ImageDraw.Draw(im), w * S, h * S); im = im.resize((w, h), Image.LANCZOS); a = np.array(im).astype(float); m = a[..., 3:] / 255; rgb = a[..., :3]
    k = np.array(Image.fromarray(np.uint8(a)).convert('RGBA').filter(ImageFilter.GaussianBlur(6))).astype(float); solid = np.where(m > .02, rgb, k[..., :3] / np.maximum(k[..., 3:] / 255, .02)); mean = (rgb * m).sum((0, 1)) / m.sum(); solid = np.where((m > .02) | (k[..., 3:] > 8), np.clip(solid, 0, 255), mean); Image.fromarray(np.uint8(np.concatenate([solid, a[..., 3:]], 2))).save(O + n, quality=88, method=6, exact=True); print(n, os.path.getsize(O + n) // 1024, 'KB')
def blade(d, x, y, L, lean, w, c0, c1, n=14):
    p = [(x + lean * L * (i / n) ** 1.9, y - L * (i / n) * (1 - .25 * abs(lean) * (i / n))) for i in range(n + 1)]
    for i in range(n):
        k = i / n; q = w * (1 - k ** 1.6) + .8; q2 = w * (1 - ((i + 1) / n) ** 1.6) + .8; c = tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3)); e = tuple(int(v * .78) for v in c)
        d.polygon([(p[i][0] - q, p[i][1]), (p[i][0], p[i][1]), (p[i + 1][0], p[i + 1][1]), (p[i + 1][0] - q2, p[i + 1][1])], fill=e + (255,)); d.polygon([(p[i][0], p[i][1]), (p[i][0] + q, p[i][1]), (p[i + 1][0] + q2, p[i + 1][1]), (p[i + 1][0], p[i + 1][1])], fill=c + (255,))
def tuft(d, W, H):
    for i in range(74): k = i / 74; b = .5 + .5 * k; blade(d, W * (.5 + R.normal(0, .15)), H * 1.01, H * R.uniform(.35, .97) * (1.04 - .15 * k), R.normal(0, .3), W * R.uniform(.006, .0125), [int(v * b) for v in (52, 60, 38)], [int(v * b * R.uniform(.8, 1.1)) for v in (205, 222, 150)])
card('tuft.webp', 512, 512, tuft)
def one(d, x, y, a, L, w, c, n=12):  # a long pointed leaf with a midrib
    s, q = np.sin(a), np.cos(a); f = lambda k: w * np.sin(np.pi * min(1, k * 1.0) ** .62) * (1 - k * .15); pt = lambda k, o: (x + s * L * k + q * o, y - q * L * k + s * o + L * .22 * k * k); up = [pt(i / n, f(i / n)) for i in range(n + 1)]; dn = [pt(i / n, -f(i / n)) for i in range(n + 1)]; mid = [pt(i / n, 0) for i in range(n + 1)]
    d.polygon(up + mid[::-1], fill=tuple(int(v) for v in c) + (255,)); d.polygon(dn + mid[::-1], fill=tuple(int(v * .76) for v in c) + (255,)); d.line(mid, fill=tuple(int(min(255, v * 1.25)) for v in c) + (255,), width=3)
def spray(d, W, H):
    for i in range(9): a = R.uniform(-1.1, 1.1); d.line([(W * .5, H * .96), (W * .5 + np.sin(a) * W * .4, H * .96 - np.cos(a) * H * .62)], fill=(92, 96, 50, 255), width=5)
    for i in range(62): k = i / 62; a = R.uniform(-1.25, 1.25); r = R.uniform(.12, .62); b = .45 + .55 * k; one(d, W * .5 + np.sin(a) * W * r * .62, H * .9 - np.cos(a) * H * r * .9, a + R.normal(0, .75), H * R.uniform(.16, .3), W * R.uniform(.012, .022), np.array([150, 178, 82]) * b * R.uniform(.8, 1.15, 3))
card('spray.webp', 512, 512, spray)
def shrub(d, W, H):
    for i in range(420):
        k = i / 420; a = R.random() * 6.283; r = np.sqrt(R.random()) * .4; b = .3 + .7 * k; one(d, W * (.5 + np.cos(a) * r), H * (.52 + np.sin(a) * r), R.random() * 6.283, H * R.uniform(.05, .095), W * R.uniform(.016, .026), np.array([92, 132, 62]) * b * R.uniform(.8, 1.2, 3), 8)
card('shrub.webp', 512, 512, shrub)
def bloom(d, W, H):  # clusters of small petals, pale so the game can tint them red or pink
    for i in range(16): a = R.uniform(-1.2, 1.2); d.line([(W * .5, H * .9), (W * .5 + np.sin(a) * W * .36, H * .9 - np.cos(a) * H * .7)], fill=(70, 50, 44, 255), width=6)
    for i in range(330):
        k = i / 330; a = R.random() * 6.283; r = np.sqrt(R.random()) * .44; x, y = W * (.5 + np.cos(a) * r), H * (.5 + np.sin(a) * r); b = .5 + .5 * k; s = W * R.uniform(.014, .03); t = R.random() * 6.283
        for p in range(5): q = t + p * 1.2566; one(d, x, y, q, s * 1.5, s * .55, np.array([255, 238, 240]) * b * R.uniform(.88, 1.0), 5)
        d.ellipse([x - s * .22, y - s * .22, x + s * .22, y + s * .22], fill=tuple(int(v * b) for v in (235, 170, 120)) + (255,))
card('bloom.webp', 512, 512, bloom)
# clouds for the sky, tiling sideways
c = noise(N, 2, 8, .75); d2 = noise(N, 3, 8, .7); Image.fromarray(np.uint8(np.clip(np.stack([c * .17 + .5, d2 * .17 + .5, noise(N, 1, 4, .8) * .17 + .5], 2), 0, 1) * 255)).resize((512, 512), Image.LANCZOS).save(O + 'cloud.webp', quality=80); print('cloud', os.path.getsize(O + 'cloud.webp') // 1024, 'KB')
