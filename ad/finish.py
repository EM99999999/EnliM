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
    """The words jump a little on the beat and grow slowly. Words that stay longer blink once like a neon tube; quick ones must not, or the picture flashes too often"""
    t = f - w['on']; q = w['frames'][min(t, len(w['frames']) - 1)]; on = .45 if t == 1 and w['off'] - w['on'] > 40 else 1; z = 1 + .15 * np.exp(-t / 2.0) + .0011 * t; hot = .85 + .9 * np.exp(-t / 3.5) + .25 * np.exp(-(f % 14) / 4)
    sh, li, fa, al = title(w, t); h, wd = sh.shape[:2]; cy = H * ((w.get('hi') or .27) if tall else .80); x0, y0 = W / 2 - z * wd / 2, cy - z * q['y']; X0, Y0 = max(0, int(x0)), max(0, int(y0)); X1, Y1 = min(W, int(x0 + z * wd) + 1), min(H, int(y0 + z * h) + 1)
    M = np.float32([[z, 0, x0 - X0], [0, z, y0 - Y0]]); warp = lambda a: cv2.warpAffine(a, M, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR).reshape(Y1 - Y0, X1 - X0, -1)
    r = img[Y0:Y1, X0:X1].astype(np.float32) / 255; r *= 1 - .72 * warp(sh); g = warp(li) * hot * on; r = 1 - (1 - r) * np.clip(1 - g, 0, 1); k = .12 + .88 * on; a = warp(al) * k; r = r * (1 - a) + warp(fa) * k; img[Y0:Y1, X0:X1] = np.clip(r * 255 + .5, 0, 255).astype(np.uint8)
rng = np.random.default_rng(3); tiles = []
def grain(img, f, s=1.3):
    if not tiles:
        for _ in range(3): n = cv2.GaussianBlur(rng.standard_normal((H + 40, W + 40)).astype(np.float32), (0, 0), .55 * max(1, min(W, H) / 1080)); n *= s / n.std(); tiles.append((np.clip(np.round(n), 0, 9).astype(np.uint8), np.clip(np.round(-n), 0, 9).astype(np.uint8)))
    a, b = tiles[f % 3]; x, y = (f * 13) % 40, (f * 29) % 40; m = lambda t: cv2.merge([t[y:y + H, x:x + W]] * 3); return cv2.subtract(cv2.add(img, m(a)), m(b))
def frame(f):
    s = next(c for c in P['cut'] if c['at'] <= f < c['at'] + c['len']); img = cv2.imread(f"{pics}/{s['shot']}/{f - s['at']:04d}.png")
    if img is None: raise SystemExit(f"missing picture: {s['shot']} {f - s['at']}")
    if img.shape[:2] != (H, W): raise SystemExit(f"wrong size: {s['shot']} {f - s['at']} {img.shape}")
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
