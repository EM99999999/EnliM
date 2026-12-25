"""Puts the film together: pictures + words + grain + music.
python3 ad/finish.py <pictures of one format> <titles> <music.wav> <out.mp4> [small.mp4 small-width]
python3 ad/finish.py <pictures> <titles> - <folder> stills 10,60,130    (single frames, to have a look)
Settings: CRF (lower = better and bigger), PRESET, PART (frames to export, for a test: 112-142)"""
import json, os, subprocess, sys
import cv2, numpy as np

pics, words, music, out = sys.argv[1:5]; rest = sys.argv[5:]
P = json.load(open(f'{words}/words.json')); W, H, tall, LEN = P['W'], P['H'], P['tall'], P['len']
load = lambda n, k: cv2.imread(f'{words}/{n}-{k}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
layers = {}
def title(w, k):
    n = w['frames'][min(k, len(w['frames']) - 1)]['name']
    if n not in layers:
        if len(layers) > 3: layers.clear()
        a = load(n, 'face'); layers[n] = (load(n, 'shadow')[:, :, 3:], load(n, 'light')[:, :, :3], a[:, :, :3] * a[:, :, 3:], a[:, :, 3:])
    return layers[n]
def put(img, w, f):
    """The words jump a little on the beat and grow slowly. They never blink: together with the cuts the picture would flash too often"""
    t = f - w['on']; q = w['frames'][min(t, len(w['frames']) - 1)]; z = 1 + .15 * np.exp(-t / 2.0) + .0011 * t; hot = .85 + .5 * np.exp(-t / 3.5) + .25 * np.exp(-(f % 14) / 4)
    sh, li, fa, al = title(w, t); h, wd = sh.shape[:2]; cy = H * ((w.get('hi') or .27) if tall else .80); x0, y0 = W / 2 - z * wd / 2, cy - z * q['y']; X0, Y0 = max(0, int(x0)), max(0, int(y0)); X1, Y1 = min(W, int(x0 + z * wd) + 1), min(H, int(y0 + z * h) + 1)
    M = np.float32([[z, 0, x0 - X0], [0, z, y0 - Y0]]); warp = lambda a: cv2.warpAffine(a, M, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR).reshape(Y1 - Y0, X1 - X0, -1)
    r = img[Y0:Y1, X0:X1].astype(np.float32) / 255; r *= 1 - .72 * warp(sh); g = warp(li) * hot; r = 1 - (1 - r) * np.clip(1 - g, 0, 1); r = r * (1 - warp(al)) + warp(fa); img[Y0:Y1, X0:X1] = np.clip(r * 255 + .5, 0, 255).astype(np.uint8)
# Places where beams and rings would blink more than three times a second: there the light may rise only slowly. (shot, tall): x0, y0, x1, y1 of the picture
CALM = {('boss', True): (0, .66, 1, 1), ('boss', False): (0, .6, 1, 1), ('build', False): (.1, .55, .7, 1)}; glow = {}
def calm(img, s, k):
    box = CALM.get((s['shot'], tall))
    if not box: return img
    if s['shot'] not in glow:
        gw, gh = W // 40, H // 40; L = []
        for i in range(s['len']):
            q = cv2.imread(f"{pics}/{s['shot']}/{i:04d}.png", cv2.IMREAD_REDUCED_COLOR_8); q = cv2.resize(q, (gw, gh), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; L.append(cv2.GaussianBlur((q ** 2.2) @ np.float32([.0722, .7152, .2126]), (0, 0), gw / 24))
        L = np.stack(L); n = len(L); t = np.arange(n); w = np.exp(-(t[:, None] - t[None]) ** 2 / 72); w /= w.sum(1, keepdims=True); slow = np.tensordot(w, L, 1)
        y, x = np.mgrid[0:gh, 0:gw]; x, y = (x + .5) / gw, (y + .5) / gh; edge = lambda a, b, v: np.clip((v - a) / .08 + (a <= 0), 0, 1) * np.clip((b - v) / .08 + (b >= 1), 0, 1); m = edge(box[0], box[2], x) * edge(box[1], box[3], y)
        glow[s['shot']] = (1 + m * (np.clip((slow + .01) / (L + .01), .3, 1) ** (1 / 2.2) - 1)).astype(np.float32)
    g = cv2.resize(glow[s['shot']][k], (W, H), interpolation=cv2.INTER_LINEAR); return np.clip(img * g[:, :, None] + .5, 0, 255).astype(np.uint8)
rng = np.random.default_rng(3); tiles = []
def grain(img, f, s=1.3):
    if not tiles:
        for _ in range(3): n = cv2.GaussianBlur(rng.standard_normal((H + 40, W + 40)).astype(np.float32), (0, 0), .55 * max(1, min(W, H) / 1080)); n *= s / n.std(); tiles.append((np.clip(np.round(n), 0, 9).astype(np.uint8), np.clip(np.round(-n), 0, 9).astype(np.uint8)))
    a, b = tiles[f % 3]; x, y = (f * 13) % 40, (f * 29) % 40; m = lambda t: cv2.merge([t[y:y + H, x:x + W]] * 3); return cv2.subtract(cv2.add(img, m(a)), m(b))
def frame(f):
    s = next(c for c in P['cut'] if c['at'] <= f < c['at'] + c['len']); img = cv2.imread(f"{pics}/{s['shot']}/{f - s['at']:04d}.png")
    if img is None: raise SystemExit(f"missing picture: {s['shot']} {f - s['at']}")
    if img.shape[:2] != (H, W): raise SystemExit(f"wrong size: {s['shot']} {f - s['at']} {img.shape}")
    img = calm(img, s, f - s['at'])
    for w in P['words']:
        if w['on'] <= f < w['off']: put(img, w, f)
    return grain(img, f)
if rest and rest[0] == 'stills':
    os.makedirs(out, exist_ok=True)
    for f in map(int, rest[1].split(',')): cv2.imwrite(f'{out}/{f:04d}.png', frame(f))
    raise SystemExit
A, Z = map(int, os.environ.get('PART', f'0-{LEN}').split('-')); CRF, PRE = os.environ.get('CRF', '20'), os.environ.get('PRESET', 'slow'); tag = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']; enc = lambda level, cap, crf=CRF: ['-c:v', 'libx264', '-preset', PRE, '-crf', crf, '-maxrate', f'{cap}M', '-bufsize', f'{cap * 2}M', '-profile:v', 'high', '-level', level, '-pix_fmt', 'yuv420p', '-g', '30', '-bf', '2', '-aq-mode', '3', *tag, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', str((Z - A) / 30)]
EXACT = 'flags=lanczos+accurate_rnd+full_chroma_inp'; conv = f'scale=out_color_matrix=bt709:out_range=tv:{EXACT}'; cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-ss', str(A / 30), '-i', music]
if len(rest) == 2: sw = int(rest[1]); sh = round(sw * H / W); cmd += ['-filter_complex', f'[0:v]split[a][b];[a]{conv},format=yuv420p[v];[b]scale={sw}:{sh}:out_color_matrix=bt709:out_range=tv:{EXACT},format=yuv420p[s]', '-map', '[v]', '-map', '1:a', *enc('5.1', 60), out, '-map', '[s]', '-map', '1:a', *enc('4.2', 14, str(int(CRF) - 1)), rest[0]]
else: cmd += ['-vf', conv, '-map', '0:v', '-map', '1:a', *enc('5.1', 60), out]
pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
for f in range(A, Z):
    pipe.stdin.write(frame(f).tobytes())
    if f % 100 == 99: print(f + 1, 'of', LEN, flush=True)
pipe.stdin.close(); raise SystemExit(pipe.wait())
