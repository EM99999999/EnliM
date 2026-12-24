# Repaints statues before rig.mjs turns them into game models: fur marks, glowing cracks, new colours. Every dot of the picture knows where on the body it sits.
# python3 tools/skins.py <folder with the glb files> [names]        writes <folder>/x-<name>.glb
# python3 tools/skins.py <folder> view out.png <glb name> ...       front, side and back with a ruler, to read positions off
import sys, os, io, json, struct, numpy as np, cv2
from PIL import Image
from numba import njit

def read(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); o = 28 + n; P = j['meshes'][0]['primitives'][0]; T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = j['accessors'][i]; b = j['bufferViews'][a['bufferView']]; k = N[a['type']]; r = np.frombuffer(d, T[a['componentType']], a['count'] * k, o + b.get('byteOffset', 0) + a.get('byteOffset', 0)); return r.reshape(-1, k).copy() if k > 1 else r.copy()
    def img(t):
        if t is None: return None
        b = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; s = o + b.get('byteOffset', 0); return Image.open(io.BytesIO(d[s:s + b['byteLength']]))
    m = j['materials'][P.get('material', 0)]; q = m['pbrMetallicRoughness']; A = P['attributes']
    return dict(p=acc(A['POSITION']).astype(np.float64), n=acc(A['NORMAL']).astype(np.float64), u=acc(A['TEXCOORD_0']).astype(np.float64), i=acc(P['indices']).astype(np.int64).reshape(-1, 3), c=img(q.get('baseColorTexture')), m=img(q.get('metallicRoughnessTexture')), nr=img(m.get('normalTexture')))
def write(f, p, n, u, i, c, m, nr):
    B, V = [], []
    def put(b, target=None):
        o = sum(map(len, B)); b += b'\0' * (-len(b) % 4); B.append(b); v = {'buffer': 0, 'byteOffset': o, 'byteLength': len(b)}; v.update({'target': target} if target else {}); V.append(v); return len(V) - 1
    p, n, u, i = p.astype(np.float32), n.astype(np.float32), u.astype(np.float32), i.astype(np.uint32).reshape(-1); a = [put(p.tobytes(), 34962), put(n.tobytes(), 34962), put(u.tobytes(), 34962), put(i.tobytes(), 34963)]
    acc = [dict(bufferView=a[0], componentType=5126, count=len(p), type='VEC3', min=p.min(0).tolist(), max=p.max(0).tolist()), dict(bufferView=a[1], componentType=5126, count=len(p), type='VEC3'), dict(bufferView=a[2], componentType=5126, count=len(p), type='VEC2'), dict(bufferView=a[3], componentType=5125, count=len(i), type='SCALAR')]; ims, tx = [], []
    for x in (c, m, nr):
        if x is None: tx.append(None); continue
        x = x if isinstance(x, Image.Image) else Image.fromarray(x); b = io.BytesIO(); x.convert('RGB').save(b, 'PNG', compress_level=1); ims.append({'bufferView': put(b.getvalue()), 'mimeType': 'image/png'}); tx.append(len(ims) - 1)
    mat = {'pbrMetallicRoughness': {}, 'doubleSided': True}
    if tx[0] is not None: mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': tx[0]}
    if tx[1] is not None: mat['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': tx[1]}
    if tx[2] is not None: mat['normalTexture'] = {'index': tx[2]}
    j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}], 'materials': [mat], 'textures': [{'source': k} for k in range(len(ims))], 'images': ims, 'accessors': acc, 'bufferViews': V, 'buffers': [{'byteLength': sum(map(len, B))}]}
    J = json.dumps(j).encode(); J += b' ' * (-len(J) % 4); b = b''.join(B); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(b)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(b), b'BIN\0') + b)
@njit(cache=True)
def fill(q, tri, W, H, z):  # draws triangles into a sheet, the highest z wins
    T = np.full((H, W), -1, np.int32); A = np.zeros((H, W), np.float32); B = np.zeros((H, W), np.float32); D = np.full((H, W), -1e9, np.float32)
    for t in range(tri.shape[0]):
        a, b, c = tri[t]; ax, ay = q[a]; bx, by = q[b]; cx, cy = q[c]; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(d) < 1e-12: continue
        for y in range(max(0, int(np.floor(min(ay, by, cy) - .5))), min(H - 1, int(np.ceil(max(ay, by, cy) + .5))) + 1):
            for x in range(max(0, int(np.floor(min(ax, bx, cx) - .5))), min(W - 1, int(np.ceil(max(ax, bx, cx) + .5))) + 1):
                px = x + .5; py = y + .5; v = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / d; w = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / d; u = 1 - v - w
                if u < -1e-4 or v < -1e-4 or w < -1e-4: continue
                Z = z[a] * u + z[b] * v + z[c] * w
                if Z > D[y, x]: D[y, x] = Z; T[y, x] = t; A[y, x] = v; B[y, x] = w
    return T, A, B
def lerp(at, tri, T, A, B): m = T >= 0; t = tri[T[m]]; a = A[m][:, None]; b = B[m][:, None]; return at[t[:, 0]] * (1 - a - b) + at[t[:, 1]] * a + at[t[:, 2]] * b
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

class Skin:  # x, y, z: position in the statue's own units with the feet at 0. nx, ny, nz: which way it faces. c: colour. glow, metal, rough: what else a dot can do
    def __init__(s, g, W=1024):
        s.g = g; s.W = W; q = g['u'] * W; T, A, B = fill(q, g['i'], W, W, np.zeros(len(q))); s.k = T >= 0; p = lerp(g['p'], g['i'], T, A, B); n = lerp(g['n'], g['i'], T, A, B); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; s.x, s.y, s.z = p.T; s.y = s.y - g['p'][:, 1].min(); s.nx, s.ny, s.nz = n.T
        im = np.asarray(g['c'].convert('RGB').resize((W, W), Image.LANCZOS), np.float32) / 255; s.full = im; s.c = im[s.k].copy(); s.r, s.gr, s.b = s.c.T.copy(); s.l = s.c @ [.3, .59, .11]; s.sat = s.c.max(1) - s.c.min(1); mr = np.asarray(g['m'].convert('RGB').resize((W, W), Image.LANCZOS), np.float32) / 255 if g['m'] else np.dstack([np.zeros((W, W)), np.full((W, W), .85), np.zeros((W, W))]); s.rough, s.metal = mr[s.k][:, 1].copy(), mr[s.k][:, 2].copy(); s.glow = np.zeros(len(s.x))
    def mix(s, c, k): k = np.clip(k, 0, 1)[:, None]; s.c = s.c * (1 - k) + np.asarray(c, np.float32) * k; return s
    def shade(s, k): s.c = s.c * np.asarray(k)[:, None]; return s
    def near(s, pts, side=None):  # distance to a line through these points; side 1 or -1 only counts that half, 0 mirrors
        X = np.stack([np.abs(s.x) if side == 0 else s.x, s.y, s.z], 1); best = np.full(len(s.x), 9.); along = np.zeros(len(s.x)); P = np.asarray(pts, float); n = len(P) - 1
        for i in range(n): a, d = P[i], P[i + 1] - P[i]; t = np.clip(((X - a) @ d) / (d @ d), 0, 1); e = np.linalg.norm(X - a - t[:, None] * d, axis=1); m = e < best; best[m] = e[m]; along[m] = (i + t[m]) / n
        return best, along
    def line(s, pts, w, side=0, c=None, glow=0, soft=.35, taper=True):  # a brush stroke on the skin
        d, t = s.near(pts, side); W = w * (np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .6 if taper else 1); k = 1 - ss(W * (1 - soft), W * (1 + soft) + 1e-4, d); k = k * (W > w * .12)
        if c is not None: s.mix(c, k)
        s.glow = np.maximum(s.glow, k * glow); return k
    def cells(s, f, seed=0):  # distance to the nearest crack of a broken surface, and the number of the piece
        P = np.stack([s.x, s.y, s.z], 1) * f; I = np.floor(P); d1 = np.full(len(P), 9.); d2 = d1.copy(); idn = np.zeros(len(P))
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for c in (-1, 0, 1): q = I + [a, b, c]; h = np.sin(q @ np.array([127.1, 311.7, 74.7]) + seed) * 43758.5453; j = np.stack([h % 1, (h * 7.13) % 1, (h * 13.7) % 1], 1); e = np.linalg.norm(q + .15 + j * .7 - P, axis=1); m = e < d1; d2 = np.where(m, d1, np.minimum(d2, e)); d1 = np.where(m, e, d1); idn = np.where(m, h % 1, idn)
        return d2 - d1, idn
    def noise(s, f, seed=0):
        P = np.stack([s.x, s.y, s.z], 1) * f; I = np.floor(P); F = P - I; F = F * F * (3 - 2 * F); o = np.zeros(len(P))
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): o += ((np.sin((I + [a, b, c]) @ np.array([127.1, 311.7, 74.7]) + seed) * 43758.5453) % 1) * (F[:, 0] if a else 1 - F[:, 0]) * (F[:, 1] if b else 1 - F[:, 1]) * (F[:, 2] if c else 1 - F[:, 2])
        return o
    def out(s, f):
        def sheet(v, bg): im = np.zeros((s.W, s.W, v.shape[1] if v.ndim > 1 else 1), np.float32) + bg; im[s.k] = v if v.ndim > 1 else v[:, None]; k = s.k.astype(np.float32); w = cv2.GaussianBlur(k, (0, 0), 3) + 1e-4; b = cv2.GaussianBlur(im * k[..., None], (0, 0), 3); b = b if b.ndim > 2 else b[..., None]; return np.where(s.k[..., None], im, np.where(w[..., None] > .01, b / w[..., None], bg))
        c = np.uint8(np.clip(sheet(np.clip(s.c, 0, 1), .2), 0, 1) * 255); m = np.uint8(np.clip(np.dstack([sheet(s.glow, 0), sheet(s.rough, .85), sheet(s.metal, 0)]), 0, 1) * 255); g = s.g; write(f, g['p'], g['n'], g['u'], g['i'], Image.fromarray(c), Image.fromarray(m), g['nr'])

def view(D, out, names, S=420):  # front, side (looking at the left side), back. ruler every .1
    rows = []
    for n in names:
        g = read(f'{D}/{n}.glb'); p = g['p'].copy(); p[:, 1] -= p[:, 1].min(); im = np.asarray(g['c'].convert('RGB'), np.float32); H = p[:, 1].max(); ext = max(H, np.abs(p[:, 0]).max() * 2, np.abs(p[:, 2]).max() * 2) * 1.06; k = S / ext; row = []
        for ax, sg, dz in ((0, 1, p[:, 2]), (2, -1, p[:, 0]), (0, -1, -p[:, 2]), (0, 1, p[:, 1])):
            top = len(row) == 3; q = np.stack([S / 2 + p[:, ax] * sg * k, S / 2 + p[:, 2] * k if top else S - 8 - p[:, 1] * k], 1); T, A, B = fill(q, g['i'], S, S, dz); m = T >= 0; u = lerp(g['u'], g['i'], T, A, B); no = lerp(g['n'], g['i'], T, A, B); lit = .55 + .45 * np.clip(no @ np.array([.3, .7, .5 if ax == 0 else 0]), 0, 1); o = np.full((S, S, 3), 70, np.float32); o[m] = im[np.clip((u[:, 1] % 1 * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((u[:, 0] % 1 * im.shape[1]).astype(int), 0, im.shape[1] - 1)] * lit[:, None]; o = np.ascontiguousarray(np.uint8(np.clip(o, 0, 255)))
            for t in np.arange(-20, 40) / 10:
                y = int(S / 2 + t * k if top else S - 8 - t * k); x = int(S / 2 + t * k * sg)
                if 0 <= y < S: cv2.line(o, (0, y), (S, y), (255, 255, 0) if round(t * 10) % 5 == 0 else (120, 120, 60), 1); cv2.putText(o, f'{t:.1f}', (0, y - 1), 0, .34, (255, 255, 255), 1)
                if 0 <= x < S: cv2.line(o, (x, 0), (x, S), (0, 255, 255) if round(t * 10) % 5 == 0 else (60, 120, 120), 1); cv2.putText(o, f'{t:.1f}', (x + 1, 10), 0, .34, (255, 255, 255), 1)
            row.append(o)
        rows.append(np.hstack(row)); print(n, 'height', H.round(3), 'x', p[:, 0].min().round(3), p[:, 0].max().round(3), 'z', p[:, 2].min().round(3), p[:, 2].max().round(3))
    Image.fromarray(np.vstack(rows)).save(out)

def bend(g, f):  # moves the points of a statue and works out the light again
    k = np.round(g['p'] * 5000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); t = g['i']
    def light(p): n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); N = np.zeros((inv.max() + 1, 3)); [np.add.at(N, inv[t[:, c]], n) for c in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
    old = light(g['p']); o = np.zeros_like(old); np.add.at(o, inv, g['n']); p = f(g['p'].copy()); N = light(p); g['n'] = np.where((np.sum(old * o, 1) < 0)[:, None], -N, N)[inv]; g['p'] = p; return g
def grow(p, c, k, w):  # makes the part where w is 1 bigger around c
    return p + (p - np.asarray(c)) * (np.asarray(k) - 1) * w[:, None]
def rot(p, c, a, w, ax=0):  # turns a part around c by up to a
    q = p - np.asarray(c); s, k = np.sin(a * w), np.cos(a * w); i, j = [(1, 2), (2, 0), (0, 1)][ax]; o = q.copy(); o[:, i] = q[:, i] * k - q[:, j] * s; o[:, j] = q[:, i] * s + q[:, j] * k; return o + np.asarray(c)
RED = [.80, .06, .07]
WHITE = np.array([.93, .93, .97])

# --- the fox pack: white fur, red marks. The game turns the red to blue or grey
def kit(s):
    s.c = WHITE * (.62 + .50 * np.clip(s.l / .66, .55, 1.1))[:, None]; up = s.y; ear = ss(1.20, 1.28, up) * ss(.06, .10, np.abs(s.x)); s.mix(np.array(RED) * .95, ear * ss(.15, .5, s.nz) * .96); s.mix([.42, .02, .04], ear * ss(.15, .5, s.nz) * ss(.045, .0, s.near([[.20, 1.28, .70], [.30, 1.52, .74]], 0)[0])); s.mix(RED, ss(1.50, 1.60, up))
    s.mix(RED, ss(.24, .12, up) * .95); s.mix(RED, ss(-.70, -.76, s.z + .04 * np.sin(up * 40))); s.shade(.80 + .2 * ss(.45, .9, up + .3 * s.nz))
    s.line([[.045, 1.20, .84], [.07, 1.27, .78], [.13, 1.33, .70]], .026, 0, RED, .5); s.line([[0, 1.15, .90], [0, 1.24, .82], [0, 1.33, .74]], .024, 0, RED, .5); s.line([[.15, 1.09, .80], [.20, 1.12, .70], [.23, 1.19, .60]], .020, 0, RED, .4); s.line([[.13, 1.05, .82], [.18, 1.05, .72], [.21, 1.09, .62]], .015, 0, RED, .4)
    s.line([[.17, .92, .44], [.215, .82, .34], [.225, .70, .30], [.21, .62, .36]], .036, 0, RED, .5); s.line([[.20, .92, .30], [.225, .84, .22], [.225, .76, .20]], .024, 0, RED, .5); s.line([[.17, .94, -.10], [.215, .84, -.20], [.23, .70, -.22], [.21, .58, -.16]], .036, 0, RED, .5); s.line([[.19, .92, -.26], [.215, .82, -.33], [.21, .72, -.35]], .024, 0, RED, .5)
    d, t = s.near([[.075, 1.135, .85], [.135, 1.165, .77]], 0); s.mix([.10, .02, .04], ss(.052, .040, d)); s.mix([.25, .9, 1.], ss(.030, .022, d)); s.glow = np.maximum(s.glow * (d > .05), ss(.032, .022, d) * 1.); s.mix([.06, .03, .05], ss(.045, .03, np.hypot(np.hypot(s.x, s.y - 1.04), s.z - .95))); s.rough[:] = .82; s.metal[:] = 0
def kit_shape(p):
    y0 = p[:, 1].min(); p[:, 1] -= y0; p = grow(p, [0, 1.02, .55], [1.42, 1.36, 1.24], ss(.42, .62, p[:, 2] + .4 * (p[:, 1] - 1))); w = ss(-.42, -.62, p[:, 2]); ax = .78 - (-.42 - p[:, 2]) * .95; q = p.copy(); f = 1 + 1.0 * w * ss(-1.0, -.86, p[:, 2]); q[:, 0] *= f; q[:, 1] = ax + (p[:, 1] - ax) * f; p = np.where(w[:, None] > 0, q, p); return rot(p, [0, .82, -.42], 1.25, ss(-.36, -.70, p[:, 2]))
# --- a wild fox as you would meet it at dusk: strands of fur, a dark back, muddy legs, amber eyes
def fur(s, f, along, seed=0):  # streaks that run along one direction
    P = np.stack([s.x, s.y, s.z], 1); k = np.full(3, float(f)); k[along] = f * .14; w = (s.noise(7, seed + 5) - .5) * .09; x, y, z = s.x, s.y, s.z; s.x, s.y, s.z = (P + w[:, None]) .T * k[:, None]; o = s.noise(1, seed) * .62 + s.noise(2.1, seed + 9) * .38; s.x, s.y, s.z = x, y, z; return o
def hair(s, F, m=1.):  # the same strands as bumps, so the light plays on them
    H = np.zeros((s.W, s.W), np.float32); H[s.k] = F; k = s.k.astype(np.float32); far = cv2.GaussianBlur(H, (0, 0), 4) / (cv2.GaussianBlur(k, (0, 0), 4) + 1e-4); H = np.where(s.k, H, far); H = cv2.GaussianBlur(H, (0, 0), .8); edge = cv2.erode(k, np.ones((5, 5), np.uint8)); edge = cv2.GaussianBlur(edge, (0, 0), 1.5) * k; gx = cv2.Sobel(H, cv2.CV_32F, 1, 0) * .55 * m * edge; gy = cv2.Sobel(H, cv2.CV_32F, 0, 1) * .55 * m * edge; n0 = np.asarray(s.g['nr'].convert('RGB').resize((s.W, s.W), Image.LANCZOS), np.float32) / 127.5 - 1 if s.g['nr'] is not None else np.dstack([H * 0, H * 0, H * 0 + 1]); n0 = n0 + np.dstack([-gx, gy, H * 0]); n0 /= np.linalg.norm(n0, axis=2, keepdims=True); s.g['nr'] = Image.fromarray(np.uint8(np.clip(n0 * .5 + .5, 0, 1) * 255))
def wfox(s):
    leg = ss(.52, .40, s.y); face = ss(.62, .72, s.z); F = fur(s, 64, 2, 3) * (1 - leg) + fur(s, 64, 1, 4) * leg; F = F * (1 - face) + fur(s, 96, 2, 6) * face; pale = ss(.30, .50, s.l) * ss(.42, .2, s.sat); dark = ss(.10, .04, s.l); g = s.noise(5, 2)
    s.c = s.c * [.86, .80, .80] + [.02, .02, .012]; s.shade(.80 + .22 * g); back = ss(.25, .95, s.ny) * ss(.55, .8, s.y) * (1 - face * .8); s.mix([.13, .070, .045], back * (.30 + .45 * ss(.35, .65, F)))
    s.shade((.50 + .92 * F) * (1 - .10 * dark)); s.mix([.30, .27, .23], dark * ss(.52, .85, F) * .35); s.mix([.62, .50, .38], pale * ss(.7, .25, F) * .5); s.mix([.20, .155, .105], ss(.20, .02, s.y) * (.35 + .4 * g)); tip = ss(-.74, -.82, s.z + .05 * F); s.mix(np.array([.86, .81, .74]) * 1., tip * (.55 + .4 * F))
    d, _ = s.near([[.088, 1.168, .83], [.112, 1.182, .775]], 0); s.mix([.05, .025, .02], ss(.040, .026, d)); s.mix([1., .58, .13], ss(.023, .015, d)); s.glow = np.maximum(s.glow * 0, ss(.023, .015, d)); s.mix([.03, .015, .01], ss(.0075, .004, np.hypot(s.x - np.sign(s.x) * .100, (s.y - 1.172) * .5)) * (d < .02)); s.rough[:] = .86; s.metal[:] = 0; wet = (s.z > .90) * (s.y < 1.13) * dark; s.rough[wet > .3] = .35
    hair(s, F * (1 - .7 * (d < .04)))
def wfox_shape(p):  # a full tail carried straight out behind, a little leaner in the body
    p[:, 1] -= p[:, 1].min(); w = ss(-.44, -.62, p[:, 2]); ax = .77 - (-.44 - p[:, 2]) * .93; f = 1 + .95 * w * np.sin(np.pi * np.clip((-.40 - p[:, 2]) / .60, 0, 1)) ** .7; p[:, 0] *= f; p[:, 1] = np.where(w > 0, ax + (p[:, 1] - ax) * f, p[:, 1]); p = rot(p, [0, .80, -.42], .50, w, 0); body = ss(.45, .2, p[:, 2]) * ss(-.5, -.25, p[:, 2]) * ss(.4, .55, p[:, 1]); p[:, 0] *= 1 - .10 * body; return p
# --- the nine-tailed fox: slim, white, blue swirls that shine
BLUE = [.10, .46, .98]
def swirl(s, y, z, r, turn, w, side=0, a0=0):  # a spiral on the flank around y, z
    q = np.hypot(s.y - y, s.z - z); a = np.arctan2(s.y - y, (s.z - z) * turn) + a0; f = (q / r * 1.55 - a / 6.2832) % 1; d = np.minimum(f, 1 - f) * r / 1.55; k = (1 - ss(w * .7, w * 1.25, d * (1.4 - .5 * q / r))) * ss(1.02, .96, q / r) * ss(.02, .05, q) * (np.abs(s.nx) > .25); return k
def nine(s):
    s.c = WHITE * (.70 + .36 * np.clip(s.l / .60, .6, 1.1))[:, None]; s.shade(.74 + .26 * ss(.35, .85, s.y + .25 * s.ny)); leg = ss(.52, .40, s.y); face = ss(.62, .72, s.z); F = fur(s, 74, 2, 3) * (1 - leg) + fur(s, 74, 1, 4) * leg; F = F * (1 - face) + fur(s, 110, 2, 6) * face; s.shade(.50 + .86 * F); s.mix([.62, .60, .60], ss(.6, .2, F) * .35); hair(s, F, .9); s.rough[:] = .82; s.metal[:] = 0; K = np.zeros(len(s.x))
    for y, z, r, t, a in [(.80, .34, .165, 1, .4), (.78, -.27, .185, -1, 2.4)]: K = np.maximum(K, swirl(s, y, z, r, t, .017, 0, a))
    g = lambda pts, w: s.line(pts, w, 0)
    for pts, w in [([[.19, .72, .20], [.20, .68, .02], [.19, .74, -.10]], .020), ([[.16, .92, .16], [.17, .90, 0], [.16, .93, -.10]], .014), ([[.17, .90, .50], [.15, 1.0, .58], [.13, 1.06, .66]], .020), ([[.16, .62, .42], [.14, .48, .42], [.15, .34, .40]], .020), ([[.17, .60, -.30], [.15, .46, -.34], [.14, .32, -.42]], .020), ([[.045, 1.06, .84], [.075, 1.13, .78], [.13, 1.20, .73]], .017), ([[0, .98, .90], [0, 1.07, .84], [0, 1.17, .74]], .019), ([[.15, .95, .78], [.18, .98, .70], [.20, 1.05, .62]], .014)]: K = np.maximum(K, g(pts, w))
    ear = ss(1.09, 1.16, s.y) * ss(.05, .09, np.abs(s.x)) * ss(.2, .55, s.nz); s.mix([.34, .52, .86], ear * .8); K = np.maximum(K, ss(1.30, 1.36, s.y) * .9); K = np.maximum(K, ss(.12, .05, s.y) * .75); s.mix(BLUE, K); s.glow = K * .75; s.mix([.12, .5, 1.], ss(-.62, -.78, s.z) * 1.); s.glow = np.maximum(s.glow, ss(-.66, -.84, s.z) * .5)
    d, t = s.near([[.075, 1.0, .85], [.135, 1.022, .78]], 0); s.mix([.05, .05, .12], ss(.040, .030, d)); s.mix([.35, .95, 1.], ss(.026, .018, d)); s.glow = np.maximum(s.glow * (d > .04), ss(.028, .018, d)); s.mix([.05, .05, .08], ss(.04, .028, np.hypot(np.hypot(s.x, s.y - .905), s.z - .955)))
def nine_shape(p):  # a longer neck held high, taller legs. The old tail is cut off later: nine new ones grow there
    y0 = p[:, 1].min(); p[:, 1] -= y0; k = ss(.38, .62, p[:, 2]); p[:, 1] += .16 * k; p[:, 1] = np.where(p[:, 1] < .5, p[:, 1] * 1.16, p[:, 1] + .08); p = grow(p, [0, 1.2, .72], [1.08, 1.08, 1.04], ss(.55, .7, p[:, 2]) * ss(.95, 1.1, p[:, 1])); return p
# --- the spiders: black and violet shells, red light in the cracks. The game turns the red to other colours
VIO = np.array([.115, .075, .19])
def shell(s, base, lo, hi, gloss=.38):  # keeps the light and dark of the statue, takes its colour away
    q = np.clip((s.l - np.percentile(s.l, 4)) / (np.percentile(s.l, 96) - np.percentile(s.l, 4) + 1e-6), 0, 1); s.c = np.asarray(base)[None] * (lo + (hi - lo) * q)[:, None]; s.rough[:] = gloss; s.metal[:] = 0; return q
def tara(s):  # the small ones: joints and tips red, eyes that shine, a mark on the back
    q = shell(s, VIO, .75, 1.75, .42); leg = ss(.34, .46, np.abs(s.x)); band = np.clip((s.r - s.b) * 3.2, 0, 1); s.mix(np.array(RED) * .9, leg * band * .85); s.mix([.55, .03, .05], ss(.16, .02, s.y) * .9); back = (s.y > .62) & (s.z < -.05)
    hyp = np.hypot(s.x, (s.z + .42) * .8); m = np.maximum(ss(.10, .075, np.abs(np.abs(s.x) - .16 - .10 * np.sin(s.z * 9))) * ss(.40, .34, hyp), ss(.055, .035, np.abs(s.x)) * ss(.5, .4, hyp)) * back * ss(.3, .7, s.ny); s.mix(RED, m * .95); s.glow = np.maximum(s.glow, m * .55)
    for *ey, R in ([.062, .685, .50, .052], [.142, .655, .40, .042], [.085, .765, .34, .036]): d = np.sqrt((np.abs(s.x) - ey[0]) ** 2 + (s.y - ey[1]) ** 2 + ((s.z - ey[2]) * .7) ** 2); s.mix([.05, .01, .03], ss(R * 1.5, R * 1.1, d)); s.mix([1., .12, .08], ss(R, R * .75, d)); s.glow = np.maximum(s.glow, ss(R * 1.05, R * .75, d))
def tara_shape(p):
    y0 = p[:, 1].min(); p[:, 1] -= y0; return grow(p, [0, .82, -.42], [1.12, 1.12, 1.1], ss(-.06, -.2, p[:, 2]) * ss(.5, .62, p[:, 1]) * ss(.45, .36, np.abs(p[:, 0])))
def widow(s):  # the queen: a round black body full of glowing cracks, red joints and claws
    q = shell(s, VIO * .62, .7, 2.0, .3); ball = np.hypot(np.hypot(s.x, s.y - 1.42), s.z + .16); on = ss(.56, .53, ball) * (s.y > 1.0); s.c = np.where(on[:, None] > .5, np.array([.052, .032, .085]) * (.8 + .75 * ss(1.0, 1.9, s.y + .2 * s.nz))[:, None], s.c)
    s.x += (s.noise(9, 3) - .5) * .05; s.y += (s.noise(9, 7) - .5) * .05; d1, _ = s.cells(3.1, 4); d2, i2 = s.cells(7.2, 9); w = ss(.35, .7, s.noise(2.4, 5)); k = np.maximum(ss(.075, .02, d1) * (.35 + .65 * w), ss(.07, .015, d2) * ss(.55, .75, s.noise(3.3, 8)) * .8) * on; s.mix([.24, .015, .03], ss(.20, .03, d1) * on * .75); s.mix([1., .10, .06], k); s.mix([1., .55, .30], ss(.6, 1., k) * .5); s.glow = np.maximum(s.glow, k)
    red = np.clip((s.r - np.maximum(s.gr, s.b)) * 2.6, 0, 1) * (1 - on); s.mix([.95, .06, .05], red); s.glow = np.maximum(s.glow, red * .8); tip = ss(.34, .02, s.y) * (1 - on); s.mix([.72, .035, .05], tip * .85); s.glow = np.maximum(s.glow, tip * .25); top = ss(.82, 1.0, s.y) * ss(.34, .5, np.abs(s.x)) * (1 - on); s.mix([.75, .04, .05], top * .55); s.glow = np.maximum(s.glow, top * .3)
def widow_shape(p):  # the body comes down behind the head, the legs reach out
    y0 = p[:, 1].min(); p[:, 1] -= y0; b = np.linalg.norm(p - np.array([0, 1.42, -.16]), axis=1); on = (b < .53) & (p[:, 1] > .96); q = p.copy(); q[on] = (p[on] - [0, 1.42, -.16]) * [1.12, 1.02, 1.2] + [0, 1.14, -.60]; f = ss(.18, .75, np.hypot(p[:, 0], p[:, 2])) * (~on); q[:, 0] *= 1 + .30 * f; q[:, 2] *= 1 + .26 * f; q[:, 1] = np.where(on, q[:, 1], q[:, 1] * .92); return q
def brood(s):  # the armoured one
    r = np.clip((s.r - np.maximum(s.gr, s.b)) * 3.4, 0, 1); shell(s, VIO * 1.1, .55, 2.1, .4); s.mix([1., .09, .07], r); s.glow = r * .95
    for ey in ([.045, .57, .60], [.10, .60, .56], [.05, .64, .56], [.14, .55, .57]): d = np.sqrt((np.abs(s.x) - ey[0]) ** 2 + (s.y - ey[1]) ** 2 + (s.z - ey[2]) ** 2); s.mix([1., .25, .12], ss(.034, .02, d)); s.glow = np.maximum(s.glow, ss(.036, .02, d))
def jump(s):  # the fat one: violet stripes, big eyes
    q = shell(s, VIO * 1.05, .6, 1.6, .45); w = ss(.30, .62, s.l) * (s.y > .15); s.mix([.62, .10, .95], w * .9); s.glow = w * .22; s.mix([.5, .03, .1], ss(.2, .04, s.y) * .8)
    for ey, R in (([.085, 1.0, .60], .088), ([.24, 1.02, .50], .055)): d = np.sqrt((np.abs(s.x) - ey[0]) ** 2 + (s.y - ey[1]) ** 2 + ((s.z - ey[2]) * .6) ** 2); s.mix([.03, .01, .04], ss(R * 1.35, R * 1.1, d)); s.mix([1., .14, .08], ss(R, R * .8, d)); s.mix([1., .75, .4], ss(R * .5, R * .3, d)); s.glow = np.maximum(s.glow * (d > R * 1.2), ss(R * 1.02, R * .8, d))
def sac(s):  # the egg: white silk with violet shade in the hollows
    q = np.clip((s.l - np.percentile(s.l, 5)) / (np.percentile(s.l, 95) - np.percentile(s.l, 5)), 0, 1); tan = np.clip((s.r - s.b) * 2.4 * (s.l > .28), 0, 1); s.c = np.array([.80, .76, .92])[None] * (.42 + .3 * ss(.3, 1.6, s.y))[:, None]; s.mix([.98, .97, 1.], tan); s.shade(.66 + .34 * ss(.2, .9, s.y)); s.mix([.62, .34, .95], ss(.45, .9, s.noise(4, 3)) * (1 - tan) * .55); s.glow = (1 - tan) * .20; s.rough[:] = .62; s.metal[:] = 0
# --- the frozen clan: every metal turns to ice
def ramp(s, q, *stops):  # colours along q from 0 to 1
    q = np.clip(q, 0, 1) * (len(stops) - 1); i = np.minimum(q.astype(int), len(stops) - 2); f = (q - i)[:, None]; S = np.asarray(stops, float); s.c = S[i] * (1 - f) + S[i + 1] * f; return s
def level(s, a=3, b=97): lo, hi = np.percentile(s.l, a), np.percentile(s.l, b); return np.clip((s.l - lo) / (hi - lo + 1e-6), 0, 1)
def frost(s, y0, y1, f=7, k=.8):  # snow that has settled on everything that faces up, and rime near the ground
    n = s.noise(f, 2) * .6 + s.noise(f * 2.3, 5) * .4; up = ss(.55, .85, s.ny + (n - .5) * .8); low = ss(y1, y0, s.y + (n - .5) * .5); w = np.maximum(up, low) * k; s.mix([.90, .95, 1.], w); s.rough = np.where(w > .3, .75, s.rough); return w
ICE = [[.035, .075, .19], [.10, .24, .52], [.34, .62, .92], [.86, .95, 1.]]
def dots(s, pts, r, c=[.45, .95, 1.], z=1., glow=1, both=True):  # eyes that burn, on both sides
    for x, y, zz in pts: d = np.sqrt(((np.abs(s.x) if both else s.x) - x) ** 2 + (s.y - y) ** 2 + ((s.z - zz) * z) ** 2); s.mix([.02, .03, .07], ss(r * 1.7, r * 1.2, d)); s.mix(c, ss(r, r * .7, d)); s.glow = np.maximum(s.glow * (d > r * 1.5), ss(r * 1.05, r * .7, d) * glow)
def isam(s):
    red = np.clip((s.r - s.b) * 2.2, 0, 1); gold = (s.r > .5) & (s.gr > .42) & (s.b < s.gr * .75) & (s.y > 1.6); skin = (s.r > .55) & (s.gr > .42) & (s.b > .3); d, i = s.cells(5.5, 3); q = .16 + red * (.34 + .28 * i + .5 * (s.l - .2)) + .10 * s.ny + .12 * ss(.05, .0, d); ramp(s, q, *ICE); s.mix([.55, .74, .92], skin * .9); s.mix([.75, .95, 1.], gold * 1.); s.glow = gold * .55; s.metal[:] = red * .25; s.rough[:] = .42; frost(s, -.1, .35, 9, .75); dots(s, [[.043, 1.672, .16]], .026, z=.5)
def isam_shape(p): p[:, 1] -= p[:, 1].min(); return p
def iknight(s):
    red = (s.r > .45) & (s.gr < .3) & (s.b < .35); blue = np.clip((s.b - s.r) * 2.2, 0, 1); q = level(s); ramp(s, .12 + q * .74 - blue * .10 + s.ny * .08, *ICE); s.mix([.93, .97, 1.], red * (.55 + .45 * q)); s.glow = red * .22; s.metal[:] = .35 * (~red); s.rough[:] = .36; frost(s, -.1, .3, 8, .7); dots(s, [[.055, 1.515, .02]], .034, z=.45)
def iknight_shape(p): p[:, 1] -= p[:, 1].min(); p[:, 2] += .2; return p
def igolem(s):
    moss = np.clip((s.gr - np.maximum(s.r, s.b)) * 7, 0, 1); run = np.clip((np.minimum(s.gr, s.b) - s.r) * 3.2 - .25, 0, 1); q = level(s, 3, 92); ramp(s, .12 + q * .70 + s.ny * .09, *ICE); s.mix([.94, .98, 1.], moss * .95); s.rough[:] = .34; s.metal[:] = 0; frost(s, -.2, .3, 6, .85); s.mix([.55, .97, 1.], run); s.glow = run * 1.
def gasha(s):  # the ice warrior: steel gone blue, a cloak of frost, a star on the shield
    red = np.clip((s.r - np.maximum(s.gr, s.b)) * 5 - .15, 0, 1) * (s.l < .42); bone = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .3, 0, 1) * (s.l > .28); eye = np.clip((s.b - s.r) * 2.6 - .3, 0, 1) * (s.y > 1.6); q = level(s, 2, 97); ramp(s, .10 + q * .72 + s.ny * .06, *ICE); s.metal[:] = .72; s.rough[:] = .30
    s.mix([.70, .84, .95], bone * .85); s.metal *= 1 - bone; cloth = np.array([.045, .13, .40])[None] * (.65 + .8 * q)[:, None]; k = red[:, None]; s.c = s.c * (1 - k) + cloth * k; s.metal *= 1 - red; s.rough = np.where(red > .4, .86, s.rough); n = s.noise(7, 4); s.mix([.80, .92, 1.], red * ss(.95, .25, s.y + (n - .5) * .5) * .8); frost(s, -.2, .22, 9, .45)
    s.mix([.5, .97, 1.], eye); s.glow = eye
def gasha_shape(p): p[:, 1] -= p[:, 1].min(); return p
def fir(s):
    n = s.noise(4, 3) * .6 + s.noise(11, 6) * .4; up = ss(-.25, .45, s.ny + (n - .5) * .7); q = level(s); ramp(s, .3 + q * .45 + (n - .5) * .35, [.035, .11, .20], [.07, .21, .33], [.13, .33, .46]); s.mix([.80, .90, 1.], up * .96); wood = ((np.abs(s.x) < .1) & (np.abs(s.z) < .1) & (s.y < .22)).astype(float); s.mix([.10, .07, .07], wood); s.rough[:] = .9; s.metal[:] = 0
# --- the burning castle
EMBER = [[.055, .008, .008], [.42, .035, .02], [.95, .26, .03], [1., .72, .22]]
def imp(s):  # red skin, burning wings, eyes like lamps
    q = level(s); dark = ss(.16, .07, s.l); wing = (np.abs(s.x) > .17) * (s.y > .70) * (s.z < .16); yel = ((s.r > .45) & (s.gr > .42) & (s.b < .4) & (s.z > .3)).astype(float); teeth = ((np.minimum(s.r, s.gr) > .5) & (s.b > .38) & (s.z > .3)).astype(float); ramp(s, .10 + q * .62 + s.ny * .06, *EMBER[:3], [1., .55, .22]); mem = wing * ss(.30, .62, q); s.mix([.09, .02, .03], wing * (1 - mem) * .85); s.mix([1., .30, .04], mem * .85); s.mix([.045, .03, .04], dark); s.mix([.95, .88, .70], teeth); s.mix([1., .85, .25], yel); s.glow = np.maximum(mem * .45, yel); s.rough[:] = .55; s.metal[:] = 0
def fbat(s):
    q = level(s); wing = ss(.17, .24, np.abs(s.x)); ramp(s, .08 + q * .5, [.06, .01, .02], [.34, .03, .035], [.70, .13, .05]); fin = s.noise(9, 5); mem = wing * ss(.28, .66, q + (fin - .5) * .25); s.mix([.08, .012, .02], wing * (1 - mem) * .8); s.mix([1., .32, .05], mem * .9); s.glow = mem * .42; s.rough[:] = .6; s.metal[:] = 0; dots(s, [[.052, .535, .345]], .034, [1., .72, .18])
def lgolem(s):  # black rock, fire between the stones
    moss = np.clip((s.gr - np.maximum(s.r, s.b)) * 7, 0, 1); run = np.clip((np.minimum(s.gr, s.b) - s.r) * 3.2 - .25, 0, 1); q = level(s, 2, 94); ramp(s, .08 + q * .70 + s.ny * .12, [.035, .012, .012], [.16, .046, .034], [.38, .115, .070], [.70, .28, .15]); n = s.noise(5, 3); d, i = s.cells(3.4, 6); heat = np.clip(ss(.40, .13, q + (n - .5) * .16) + run * 1.2 + ss(.085, .02, d) * ss(.36, .52, s.noise(2.2, 5)), 0, 1) * (1 - moss * .7); s.mix([.95, .22, .02], heat); s.mix([1., .74, .22], ss(.55, 1., heat)); s.glow = heat; s.rough[:] = .8; s.metal[:] = 0
def cowl(s):  # a hooded robe in three masks: red is the cloth, green the seams. The game dyes them (see dye in actors.js)
    gold = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .1, 0, 1); q = level(s, 3, 90); n = s.noise(9, 2) * .6 + s.noise(22, 5) * .4; v = np.clip(.40 + q * .34 + (n - .5) * .20 + s.ny * .12, .12, .95) * (1 - ss(.50, .0, s.y + (n - .5) * .4) * .35); inside = ((np.abs(s.x) < .15) & (s.y > 1.5) & (s.y < 1.82) & (s.nz > .2) & (s.z < .16)).astype(float) * (1 - gold); s.c = np.stack([v * (1 - gold) * (1 - inside), gold * (.55 + .4 * q), gold * 0], 1); s.metal[:] = gold * .5; s.rough[:] = .88 - gold * .4; s.glow = gold * .5
def hknight(s):  # a knight in black iron: burning edges, a crest of fire, a horned face on the shield
    red = ((s.r > .45) & (s.gr < .3) & (s.b < .35)).astype(float); q = level(s, 2, 97); ramp(s, .10 + q * .66 + s.ny * .06, [.014, .010, .014], [.075, .050, .056], [.24, .155, .155], [.62, .42, .38]); s.metal[:] = .72; s.rough[:] = .36; edge = ss(.62, .92, q) * (1 - red); s.mix([1., .40, .06], edge * .55); s.mix([1., .34, .04], red); s.mix([1., .78, .26], red * ss(.3, .9, q)); s.metal *= 1 - red
    d, i = s.cells(5.2, 8); crack = ss(.05, .012, d) * ss(.44, .60, s.noise(3, 2)) * (1 - red); s.mix([1., .30, .03], crack); s.glow = np.maximum.reduce([red * .7, crack * .95, edge * .30]); dots(s, [[.055, 1.515, .02]], .034, [1., .75, .22], z=.45)
def kuro(s):  # the hell knight: black plates, burning edges, a cloak that still smoulders
    gold = np.clip((s.r - s.b) * 5 - .35, 0, 1) * (s.l > .10); q = level(s, 2, 98); ramp(s, .06 + q * .74 + s.ny * .05, [.012, .010, .014], [.055, .045, .055], [.17, .14, .16], [.50, .43, .46]); s.metal[:] = .78; s.rough[:] = .34; horn = ss(1.76, 1.80, s.y) * ss(.075, .10, np.abs(s.x)); t = np.clip((s.y - 1.78) / .30, 0, 1); s.mix([.30, .06, .015], horn); s.mix([1., .42, .06], horn * t); s.mix([1., .80, .30], horn * ss(.6, 1., t)); s.metal *= 1 - horn
    s.mix([1., .36, .04], gold); n = s.noise(6, 4) * .6 + s.noise(15, 7) * .4; cape = ((s.z < -.02) & (s.y < 1.5)).astype(float) * ss(.05, .02, np.abs(s.metal * 0 + .0)) * ((np.abs(s.x) > .36) | (s.z < -.09) & (s.nz < .3) | (s.z < -.16)); s.mix([.035, .012, .016], cape * .9); s.metal *= 1 - cape; s.rough = np.where(cape > .5, .92, s.rough); hem = cape * ss(.95, .30, s.y + (n - .5) * .55); s.mix([.42, .05, .015], hem * .9); ember = cape * ss(.62, .34, s.y + (n - .5) * .5) * ss(.46, .62, n); s.mix([1., .38, .05], ember)
    d, i = s.cells(6.5, 5); crack = ss(.05, .012, d) * ss(.42, .58, s.noise(3.2, 9)) * (1 - cape) * (s.y < 1.56); s.mix([1., .30, .03], crack); s.glow = np.maximum.reduce([gold * .75, horn * (.25 + .7 * t), ember * .8, crack * .9]); eye = ((np.abs(s.y - 1.676 - np.abs(s.x) * .22) < .012 + np.abs(s.x) * .05) & (np.abs(s.x) < .080) & (np.abs(s.x) > .012) & (s.nz > .15)).astype(float); s.mix([1., .82, .30], eye); s.glow = np.maximum(s.glow, eye)
def kuro_shape(p):  # bigger horns
    q = p.copy(); w = ss(1.70, 1.76, p[:, 1]) * ss(.062, .09, np.abs(p[:, 0])); c = np.stack([np.sign(p[:, 0]) * .07, np.full(len(p), 1.73), np.full(len(p), .09)], 1); q += (p - c) * .75 * w[:, None]; q[:, 2] -= .06; return q
# --- the valley of the shadow wizard
DUSK = [[.012, .006, .030], [.075, .035, .165], [.23, .115, .43], [.56, .37, .82]]
def karasu(s):  # a robe the colour of the night, pale seams, and a hem that burns away in violet
    gold = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .1, 0, 1); q = level(s, 3, 90); n = s.noise(8, 2) * .6 + s.noise(19, 6) * .4; ramp(s, .20 + q * .42 + (n - .5) * .16 + s.ny * .12, *DUSK); s.mix([.36, .25, .60], gold); s.metal[:] = gold * .6; s.rough[:] = .86 - gold * .45; k = s.y + (n - .5) * .62; hem = ss(.62, .10, k) * (1 - gold); s.mix([.34, .03, .52], hem * .9); ember = ss(.36, .08, k) * ss(.40, .60, n) * (1 - gold); s.mix([1., .30, .95], ember); cuff = ss(.30, .42, np.abs(s.x)) * ss(1.16, .86, s.y) * (1 - gold) * .8; s.mix([.34, .03, .52], cuff)
    rune = ((np.abs(s.x) < .20) & (np.abs(s.x) > .055) & (s.nz > .3) & (s.y < .62) & (s.y > .10)).astype(float) * ss(.030, .012, np.abs(np.abs(s.x) - .125 - .055 * np.sin(s.y * 24))); s.mix([.95, .50, 1.], rune); inside = ((np.abs(s.x) < .15) & (s.y > 1.5) & (s.y < 1.82) & (s.nz > .2) & (s.z < .16)).astype(float) * (1 - gold); s.mix([.006, .003, .014], inside); s.glow = np.maximum.reduce([gold * .12, ember * .9, rune * .5]) * (1 - inside)
def wings(s):  # crow feathers: violet along the bones, almost black at the ends, a thin light on every edge
    q = level(s, 2, 96); n = s.noise(14, 3); t = np.clip((np.abs(s.x) - .2) / .75, 0, 1); ramp(s, .16 + q * .62 + (n - .5) * .10, *DUSK); top = ss(.10, .0, 1.56 - .42 * t ** 1.5 - s.y); s.mix([.42, .26, .70], top * .6); tip = ss(1.16, .92, s.y + .10 * t); s.mix([.05, .012, .11], tip * .5); edge = ss(.70, .95, q); s.mix([.72, .36, 1.], edge * .7); s.glow = edge * .35; s.rough[:] = .7; s.metal[:] = 0
def wstaff(s):
    orb = ((s.r > s.gr + .12) & (s.b > s.gr + .12)).astype(float); q = level(s, 2, 97); ramp(s, .10 + q * .72, [.016, .010, .030], [.085, .055, .14], [.24, .17, .36], [.60, .48, .80]); s.metal[:] = .75; s.rough[:] = .38; blue = ((s.b > s.r + .06) & (orb < .5)).astype(float); s.mix([.85, .30, 1.], blue); r = np.hypot(np.hypot(s.x, s.z), s.y - 1.58) / .20; s.mix([.95, .22, .95], orb); s.mix([1., .80, 1.], orb * ss(.6, 1., s.ny * .5 + .5 + s.noise(9, 2) * .3)); s.metal *= 1 - orb; s.glow = np.maximum(orb, blue)
def eyebat(s):  # one eye, two wings
    red = np.clip((s.r - s.gr) * 4 - .3, 0, 1); white = ((s.r > .62) & (s.gr > .5) & (s.z > .45)).astype(float); iris = np.hypot(s.x, s.y - .79); front = (s.z > .55).astype(float); q = level(s, 2, 97); ramp(s, .22 + q * .42 + s.ny * .20, [.06, .008, .12], [.30, .035, .40], [.72, .11, .66], [1., .50, .90]); n = s.noise(7, 3); s.mix([.09, .012, .16], ss(.55, .75, n) * .6); wing = ss(.52, .58, np.abs(s.x)); s.mix([1., .22, .82], wing * ss(.35, .8, q)); s.glow = wing * ss(.35, .8, q) * .5; s.mix([1., .84, .96], white); vein = white * ss(.055, .0, np.abs(s.noise(6, 8) - .5)) * ss(.24, .36, iris); s.mix([.95, .10, .45], vein); on = front * ss(.225, .205, iris); s.mix([1., .30, .72], on); s.mix([1., .86, .42], front * ss(.17, .10, iris)); s.mix([.03, .0, .04], front * ss(.085, .070, np.hypot(s.x * 1.9, (s.y - .79) * .72))); s.glow = np.maximum(s.glow, on * .9 * (np.hypot(s.x * 1.9, (s.y - .79) * .72) > .078) + white * .12); s.rough[:] = .5; s.metal[:] = 0
def eyebat_shape(p): return p
def smage(s):  # a dead mage in violet
    bone = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .25, 0, 1) * (s.l > .26); wood = ((s.x < -.32) & (np.hypot(s.x + .42, s.z - .40) < .20)).astype(float) * (1 - bone); gem = np.clip((s.b - s.r) * 3 - .7, 0, 1) * (s.x < -.3) * (s.y > 1.25); q = level(s, 3, 95); n = s.noise(9, 2); ramp(s, .16 + q * .56 + (n - .5) * .12 + s.ny * .08, *DUSK); hem = ss(.55, .10, s.y + (n - .5) * .45) * (1 - wood); s.mix([.42, .05, .55], hem * .85); s.mix([.20, .12, .16], wood * .8); s.mix([.92, .84, .92], bone); s.mix([1., .30, .92], gem); s.mix([1., .80, 1.], gem * ss(.5, 1., q)); s.rough[:] = .85; s.metal[:] = 0; s.glow = np.maximum(gem, hem * ss(.5, .7, n) * .5); dots(s, [[.048, 1.605, .125]], .030, [1., .35, .85])
def warlock(s):  # the one who leads them: skulls on the shoulders, a horned skull on the staff
    bone = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .12, 0, 1) * (s.l > .16); skin = ((s.y > 1.45) & (s.y < 1.70) & (np.abs(s.x) < .08) & (s.z > .05)).astype(float); green = np.clip((s.gr - np.maximum(s.r, s.b)) * 4 - .2, 0, 1); q = level(s, 3, 95); n = s.noise(9, 2); ramp(s, .18 + q * .58 + (n - .5) * .12 + s.ny * .08, *DUSK); sash = np.clip((s.r - s.gr) * 9 - .1, 0, 1) * (1 - bone) * (s.z > .02) * (np.abs(s.x) < .16); s.mix([.50, .05, .50], sash); hem = ss(.75, .35, s.y + (n - .5) * .4) * ss(.20, .30, s.y) * (s.z < .1) * .8; s.mix([.40, .05, .55], hem * .8); s.mix([.90, .80, .94], bone); s.mix([.42, .28, .50], bone * ss(.6, .25, q)); s.mix([.62, .50, .80], skin * .8); s.mix([1., .35, .95], green); s.rough[:] = .8; s.metal[:] = 0; s.glow = np.maximum(green, hem * ss(.5, .7, n) * .6); dots(s, [[-.355, 1.69, .37], [-.44, 1.69, .37]], .032, [1., .35, .95], both=False); dots(s, [[.032, 1.60, .125]], .022, [1., .45, .95])
# --- the jungle of the giant snake
SEA = [[.004, .030, .036], [.018, .150, .165], [.055, .420, .390], [.300, .820, .620]]
def orochi(s):  # teal scales with light edges, a ribbed cream belly, a dark crown, a red mouth
    sat = np.max([s.r, s.gr, s.b], 0) - np.min([s.r, s.gr, s.b], 0); front = (s.z > -.05); belly = ss(.30, .46, s.l) * (sat < .30) * ss(.62, .40, np.abs(s.x)) * front; red = np.clip((s.r - s.gr * 1.02) * 9 - .2, 0, 1) * (s.y > .95) * (s.y < 1.36) * (s.z > .2); red = np.maximum(red, ((np.abs(s.x) < .085) & (s.z > .47) & (s.y < 1.24) & (s.y > .9)).astype(float)); belly = belly * (1 - red); crown = ((s.y > 1.60) | ((s.y > 1.28) & (np.abs(s.x) > .19))) * (s.l < .16) * 1.; q = level(s, 3, 96); d, i = s.cells(15, 4); n = s.noise(5, 2)
    v = .20 + q * .46 + (i - .5) * .10 + (n - .5) * .16 + s.ny * .14; ramp(s, v, *SEA); s.mix([.36, .82, .60], ss(.10, .02, d) * .16 * (1 - belly)); s.mix([.75, .74, .46], belly); s.mix([.22, .36, .20], belly * ss(.55, .20, q)); s.mix([.96, .95, .74], belly * ss(.62, .9, q)); s.mix([.012, .055, .07], crown * .8); s.mix([.42, .86, .60], crown * ss(1.72, 1.90, s.y) * .75)
    s.mix([.80, .06, .07], red); s.mix([.30, .012, .03], red * ss(.45, .2, q) * (s.z < .5)); tooth = (s.l > .58) * (sat < .22) * (s.y > .98) * (s.y < 1.40) * (s.z > .34); s.mix([1., .97, .84], tooth * 1.); s.rough[:] = .42 + belly * .16; s.metal[:] = .12 * (1 - belly) * (1 - red); s.glow = red * .25; dots(s, [[.115, 1.405, .60]], .058, [.86, 1., .12], .9)
def cobra(s):  # three masks: red is the back, green the belly and the marks on the hood, blue the eyes and the tongue
    pale = np.clip((s.l - .24) * 3.6, 0, 1); tongue = ((np.abs(s.x) < .05) & (s.z > .76)).astype(float); q = level(s, 2, 92); d, i = s.cells(17, 3); n = s.noise(5, 2); front = (s.nz > .15) * ss(.17, .13, np.abs(s.x)) * (s.y < 1.5) * (s.z > .05); hood = (s.nz > .1) * (s.y > .62) * (s.y < 1.52) * (s.z > -.1); ring = np.clip((s.l - .24) * 3.6, 0, 1) * (s.y > .95) * (s.y < 1.4) * (np.abs(s.x) > .2); band = pale * (s.y < .5); pale = np.maximum.reduce([front * .9, ring, band, pale * (s.y > 1.42) * (s.nz > 0) * (s.y < 1.58)]); v = np.clip(.44 + q * .40 + (i - .5) * .18 + (n - .5) * .24 + s.ny * .16 + ss(.09, .02, d) * .12 + hood * .12, .14, 1.); rib = .62 + .38 * ss(.10, .32, np.abs((s.y * 15) % 1 - .5) * 2 - .1); e = ss(.062, .044, np.sqrt((np.abs(s.x) - .135) ** 2 + (s.y - 1.615) ** 2 + ((s.z - .55) * .8) ** 2)); s.c = np.stack([v * (1 - pale) * (1 - e), pale * (.55 + .4 * q) * np.where(front, rib, 1.) * (1 - e) * (1 - tongue), np.maximum(e, tongue)], 1); s.glow = np.maximum(e, tongue * .6); s.rough[:] = .42; s.metal[:] = .08
def asp(s):  # the same three masks on a thick coiled snake
    pale = np.clip((s.l - .20) * 4.4, 0, 1) * (s.ny < .35); tongue = np.clip((s.r - s.gr) * 5 - .5, 0, 1) * (s.z > .7); q = level(s, 3, 95); d, i = s.cells(11, 3); a = np.arctan2(s.x, s.z); band = ss(.10, .34, np.abs(((a * 2.6 + s.y * 2.2) % 1) - .5) - .06); v = np.clip(.44 + q * .40 + (i - .5) * .18 + s.ny * .18 - band * .30 + ss(.08, .02, d) * .12, .08, 1.); e = ss(.075, .055, np.sqrt((np.abs(s.x) - .205) ** 2 + (s.y - 1.69) ** 2 + ((s.z - .52) * .7) ** 2)); s.c = np.stack([v * (1 - pale) * (1 - e), pale * (.5 + .45 * q) * (1 - e) + (1 - band) * .16 * (1 - pale), np.maximum(e, tongue)], 1); s.glow = np.maximum(e, tongue * .5); s.rough[:] = .45; s.metal[:] = .05
def lizard(s):  # a warrior of the lizard folk: bright scales, a dark bronze harness, venom on the spear
    green = np.clip((s.gr - np.maximum(s.r, s.b)) * 7 - .25, 0, 1); red = np.clip((s.r - s.gr) * 5 - .25, 0, 1) * (1 - green); steel = ((np.abs(s.r - s.b) < .07) & (s.l > .30) & (s.x > .55)).astype(float); q = level(s, 3, 96); d, i = s.cells(13, 5); n = s.noise(6, 2); base = s.c.copy(); ramp(s, .16 + q * .55 + (i - .5) * .10 + (n - .5) * .14 + s.ny * .10, [.006, .03, .008], [.045, .17, .02], [.20, .50, .05], [.70, .86, .22]); keep = 1 - np.maximum(green, 0); s.c = s.c * green[:, None] + base * keep[:, None]; belly = green * (s.nz > .2) * (np.abs(s.x) < .20) * ss(.30, .55, q); s.mix([.78, .82, .42], belly * .6); s.mix([.40, .13, .025], red * .9); s.mix([.85, .48, .12], red * ss(.62, .95, q)); s.metal[:] = red * .6; s.rough[:] = .55 - red * .15; s.mix([.62, 1., .20], steel); s.glow = steel * .9; dots(s, [[.085, 1.70, .50]], .036, [1., .72, .10])
def scorp(s):  # purple plates, gold between them, a sting full of venom
    q = level(s, 3, 97); n = s.noise(7, 2); dark = ss(.42, .16, q); ramp(s, .10 + q * .66 + (n - .5) * .14 + s.ny * .16, [.022, .006, .045], [.125, .03, .24], [.38, .10, .62], [.80, .48, .98]); s.mix([.95, .55, .06], dark * ss(.2, .6, n) * .75); claw = (np.abs(s.x) > .55) * (s.z > .25); s.mix([.62, .16, .80], claw * ss(.4, .9, q) * .5); tip = ss(.62, .80, s.z) * (s.y > 1.2) + ss(1.62, 1.50, s.y) * (s.y > 1.35) * (s.z > .16); tip = np.clip(tip, 0, 1); s.mix([.70, 1., .12], tip); s.glow = np.maximum(tip, dark * ss(.4, .8, n) * .18); s.rough[:] = .34; s.metal[:] = .30; dots(s, [[.07, .575, .40]], .040, [1., .80, .10])
def ruins(s):  # old stone, moss wherever it can lie, darker below
    wood = ((s.r > s.b + .10) & (s.l > .40)).astype(float); leaf = np.clip((s.gr - np.maximum(s.r, s.b)) * 9 - .3, 0, 1); q = level(s, 3, 96); n = s.noise(5, 2) * .6 + s.noise(13, 6) * .4; ramp(s, .14 + q * .62 + (n - .5) * .16, [.03, .035, .03], [.15, .16, .13], [.36, .35, .28], [.70, .68, .54]); s.mix([.20, .13, .07], wood * .85); moss = ss(.30, .75, s.ny + (n - .5) * 1.1) * .85; s.mix([.13, .27, .035], moss); s.mix([.42, .62, .10], moss * ss(.55, .85, q) * .5); s.mix([.10, .36, .04], leaf); s.rough[:] = .92; s.metal[:] = 0; s.glow = leaf * 0
# --- the peak of the demon claws
FELL = [[.010, .007, .028], [.055, .034, .150], [.200, .135, .430], [.560, .470, .900]]
def raiga(s):  # violet hide, a glowing chest, wings of dark skin with magenta between the bones
    q = level(s, 3, 97); n = s.noise(9, 3); wing = ((np.abs(s.x) > .24) & (s.y > 1.) & (s.z < .02)).astype(float); ramp(s, .26 + q * .58 + (n - .5) * .12 + s.ny * .10, *FELL); mem = wing * ss(.26, .55, q + (n - .5) * .2); s.mix([.03, .012, .06], wing * (1 - mem) * .8); s.mix([.78, .04, .46], mem * .9); s.mix([.30, .02, .34], mem * ss(.5, .95, np.abs(s.x)) * .7); horn = (s.y > 1.50) * (np.abs(s.x) < .32) * (s.l < .10) * (s.z > .0); s.mix([.30, .24, .42], horn * .9); s.mix([.85, .55, .90], horn * ss(.5, .9, q)); cloth = (s.y < .98) * (s.y > .3) * (np.abs(s.x) < .27) * (s.l < .045); s.mix([.05, .02, .09], cloth * .8)
    vein = (s.nz > .15) * (np.abs(s.x) < .24) * (s.y > .98) * (s.y < 1.40) * ss(.20, .05, q); s.mix([.42, .05, .40], (s.nz > .1) * (np.abs(s.x) < .24) * (s.y > .98) * (s.y < 1.42) * .45); s.mix([1., .12, .62], vein); s.glow = np.maximum(mem * .22, vein); s.rough[:] = .5; s.metal[:] = .1; dots(s, [[.045, 1.565, .30]], .026, [1., .45, .85])
def mauler(s):  # a beast that is mostly claws
    q = level(s, 2, 98); n = s.noise(6, 4); white = ((np.minimum(np.minimum(s.r, s.gr), s.b) > .30)).astype(float); yel = ((s.r > .5) & (s.b < .35)).astype(float); claw = white * (s.y < .55) * (np.abs(s.x) > .5); tooth = white * (s.y > .9); fin = white * (s.z < 0); ramp(s, .34 + q * .42 + (n - .5) * .24 + s.ny * .18, *FELL); s.mix([.42, .05, .34], ss(.55, .15, s.y) * ss(.4, .7, n) * .5); hand = ss(.55, .85, np.abs(s.x)) * (1 - claw) * ss(.75, .3, s.y); s.mix([.30, .03, .16], hand * .7); t = np.clip((.36 - s.y) / .34, 0, 1); s.mix([.30, .02, .07], claw); s.mix([1., .16, .16], claw * t); s.mix([1., .74, .66], claw * ss(.75, 1., t)); s.mix([.95, .88, .80], tooth); s.mix([.80, .12, .38], fin); s.mix([1., .16, .30], yel); s.glow = np.maximum.reduce([yel, claw * t * .45, fin * .3]); s.rough[:] = .55 - claw * .2; s.metal[:] = .05
def gargo(s):  # a winged beast on all fours
    q = level(s, 3, 97); n = s.noise(7, 4); wing = ((np.abs(s.x) > .28 + .36 * np.clip((1.12 - s.y) / .3, 0, 1)) & (s.z < -.05) & (s.y > .55)).astype(float); foot = ss(.20, .08, s.y); ramp(s, .10 + q * .60 + (n - .5) * .16 + s.ny * .12, *FELL); mem = wing * ss(.35, .7, q); s.mix([.70, .035, .40], mem * .85); s.mix([.03, .012, .06], wing * ss(.35, .1, q) * .8); s.mix([.55, .05, .16], foot * .75); s.mix([1., .40, .40], foot * ss(.6, .95, q)); horn = (s.y > 1.40) * (s.z > .35) * (np.abs(s.x) > .10); s.mix([.62, .42, .66], horn * .7); mouth = (np.abs(s.x) < .12) * (s.y > .94) * (s.y < 1.16) * (s.z > .62) * ss(.4, .15, q); s.mix([1., .16, .30], mouth); s.glow = np.maximum(mem * .22, mouth); s.rough[:] = .55; s.metal[:] = .05; dots(s, [[.075, 1.27, .84]], .036, [1., .22, .45])
# --- the lair of the red dragon
RED_ = [[.030, .004, .006], [.200, .016, .014], [.560, .055, .028], [1., .34, .12]]
def ryu(s):  # red scales, orange wings, fire under the belly
    q = level(s, 3, 97); d, i = s.cells(15, 4); n = s.noise(8, 3); wing = ((np.abs(s.x) > .27)).astype(float); horn = ((s.r > .30) & (s.r > s.b * 1.2) & (s.z > .3) & (s.y > .72)).astype(float) * (1 - wing); ramp(s, .44 + q * .50 + (i - .5) * .12 + (n - .5) * .12 + s.ny * .12, *RED_); s.mix([.05, .008, .01], ss(.07, .01, d) * .35 * (1 - wing)); mem = wing * ss(.16, .42, q); s.mix([.09, .010, .014], wing * (1 - mem) * .7); s.mix([.92, .20, .03], mem * .8); s.mix([1., .52, .10], mem * ss(.6, .95, q) * .7)
    belly = (1 - wing) * (np.abs(s.x) < .15) * ss(.0, -.35, s.ny) * (s.y < .85) * (s.y > .1); s.mix([1., .36, .05], belly * ss(.5, .2, d * 4) * .85); s.mix([.10, .05, .045], horn); s.mix([.75, .52, .36], horn * ss(.45, .9, q)); claw = (s.y < .07) * (s.l > .12) + (s.y > .25) * (s.y < .45) * (s.z > .5); s.mix([.09, .05, .05], np.clip(claw, 0, 1) * .8); crack = ss(.03, .008, np.abs(s.noise(5, 9) - .5)) * (1 - wing) * (s.y < .7); s.mix([1., .42, .05], crack * .85); s.glow = np.maximum.reduce([mem * .20, belly * .45, crack * .7]); s.rough[:] = .45; s.metal[:] = .12; dots(s, [[.062, .835, .60]], .030, [1., .85, .2])
def dling(s):
    q = level(s, 3, 97); n = s.noise(9, 3); wing = ss(.17, .22, np.abs(s.x)) * (s.y > .5); pale = ((s.l > .16) & (np.abs(s.x) < .09) & (s.nz > 0)).astype(float); horn = (s.y > .98) * (np.abs(s.x) < .2) * (s.l > .14); ramp(s, .42 + q * .50 + (n - .5) * .16 + s.ny * .10, *RED_); mem = wing * ss(.25, .55, q); s.mix([.10, .01, .015], wing * (1 - mem) * .7); s.mix([1., .34, .05], mem * .8); s.mix([1., .50, .12], pale * .8); s.mix([.85, .70, .50], horn * .9); s.glow = np.maximum(mem * .3, pale * .25); s.rough[:] = .5; s.metal[:] = .05; dots(s, [[.040, .965, .63]], .024, [1., .9, .3])
def kaiju(s):  # dark rock, horns like embers, lava in every crack
    horn = np.clip((np.minimum(s.r, s.gr) - s.b) * 6 + .1, 0, 1) * (s.l > .16) * (s.y > 1.); red = np.clip((s.r - s.b) * 6 - .15, 0, 1) * (1 - horn); q = level(s, 3, 97); d, i = s.cells(8, 5); n = s.noise(6, 2); ramp(s, .12 + q * .52 + (i - .5) * .10 + s.ny * .16, [.018, .012, .016], [.085, .062, .078], [.26, .20, .23], [.62, .50, .50]); crack = ss(.045, .010, d) * ss(.40, .60, n); c = np.maximum(crack, red); s.mix([1., .26, .02], c); s.mix([1., .75, .20], c * ss(.5, 1., red + crack * .5) * .5); t = np.clip((s.l - .16) * 2.4, 0, 1); s.mix([.42, .05, .02], horn); s.mix([1., .42, .08], horn * t); s.glow = np.maximum(c, horn * t * .35); s.rough[:] = .72; s.metal[:] = .05; dots(s, [[.105, 1.435, .62]], .040, [1., .85, .2])
def degg(s):
    gold = np.clip((np.minimum(s.r, s.gr) - s.b) * 5 - .3, 0, 1) * (s.r > s.gr * .8); q = level(s, 3, 97); base = (s.y < .16).astype(float); n = s.noise(3.2, 6); ramp(s, .22 + q * .5 + s.ny * .12, *RED_); crack = gold * ss(.42, .58, n); s.mix([.16, .015, .015], gold * (1 - crack) * .8); s.mix([1., .46, .06], crack); s.mix([.07, .055, .06], base); s.glow = crack * (1 - base); s.rough[:] = .4; s.metal[:] = .1
def dskull(s):
    q = level(s, 3, 97); n = s.noise(5, 3); ramp(s, .16 + q * .62 + (n - .5) * .2 + s.ny * .1, [.05, .03, .03], [.22, .15, .13], [.58, .47, .40], [.92, .84, .74]); hole = ss(.12, .05, np.sqrt((np.abs(s.x) - .235) ** 2 + (s.y - .78) ** 2 + ((s.z - .27) * .8) ** 2)); s.mix([1., .34, .04], hole); mouth = (s.nz < .2) * (np.abs(s.x) < .2) * (s.y < .45) * (s.y > .12) * ss(.45, .2, q); s.mix([1., .30, .03], mouth); s.glow = np.maximum(hole, mouth); s.rough[:] = .8; s.metal[:] = 0
# name: [statue, paint, new shape]
RECIPES = {
  'kit': ['kit-fox', kit, kit_shape], 'wfox': ['red-fox', wfox, wfox_shape], 'nine': ['swift-fox', nine, nine_shape],
  'tara': ['brown-tarantula', tara, tara_shape], 'widow': ['black-widow-spider', widow, widow_shape], 'brood': ['giant-spider-monster', brood], 'jump': ['jumping-spider', jump], 'sac': ['alien-egg-pod', sac],
  'isam': ['low-poly-samurai', isam, isam_shape], 'iknight': ['stylized-knight-character', iknight, iknight_shape], 'igolem': ['stone-golem', igolem], 'gasha': ['armored-skeleton-knight', gasha, gasha_shape], 'fir': ['snow-covered-spruce-tree', fir],
  'imp': ['imp-creature', imp], 'fbat': ['fruit-bat', fbat], 'lgolem': ['stone-golem', lgolem], 'cowl': ['hooded-wizard-robe', cowl], 'ryu': ['black-dragon', ryu], 'dling': ['flying-dragon', dling], 'kaiju': ['giant-kaiju-monster', kaiju], 'degg': ['fantasy-dragon-egg', degg], 'dskull': ['fantasy-dragon-skull', dskull], 'raiga': ['horned-red-demon', raiga], 'mauler': ['low-poly-monster', mauler], 'gargo': ['stone-gargoyle-creature', gargo], 'orochi': ['basilisk-serpent', orochi], 'cobra': ['king-cobra', cobra], 'asp': ['snake', asp], 'lizard': ['lizardfolk-warrior', lizard], 'scorp': ['desert-scorpion', scorp], 'ruins': ['jungle-temple-ruins', ruins], 'karasu': ['hooded-wizard-robe', karasu], 'wings': ['dark-angel-with-black-wings', wings], 'wstaff': ['wizard-staff', wstaff], 'eyebat': ['flying-eyeball-monster', eyebat], 'smage': ['skeleton-mage-character', smage], 'warlock': ['hooded-necromancer-character', warlock], 'hknight': ['stylized-knight-character', hknight, iknight_shape], 'kuro': ['black-armored-knight', kuro, kuro_shape],
}
if __name__ == '__main__':
    D = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] == 'view': view(D, sys.argv[3], sys.argv[4:], int(os.environ.get('S', 420))); sys.exit()
    for k in sys.argv[2:] or RECIPES:
        f, fn, *geo = RECIPES[k]; s = Skin(read(f'{D}/{f}.glb')); fn(s)
        if geo: bend(s.g, geo[0])
        s.out(f'{D}/x-{k}.glb'); print('painted', k)
