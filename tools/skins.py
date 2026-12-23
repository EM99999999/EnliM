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
# --- the nine-tailed fox: slim, white, blue swirls that shine
BLUE = [.10, .46, .98]
def swirl(s, y, z, r, turn, w, side=0, a0=0):  # a spiral on the flank around y, z
    q = np.hypot(s.y - y, s.z - z); a = np.arctan2(s.y - y, (s.z - z) * turn) + a0; f = (q / r * 1.55 - a / 6.2832) % 1; d = np.minimum(f, 1 - f) * r / 1.55; k = (1 - ss(w * .7, w * 1.25, d * (1.4 - .5 * q / r))) * ss(1.02, .96, q / r) * ss(.02, .05, q) * (np.abs(s.nx) > .25); return k
def nine(s):
    s.c = WHITE * (.70 + .36 * np.clip(s.l / .60, .6, 1.1))[:, None]; s.shade(.74 + .26 * ss(.35, .85, s.y + .25 * s.ny)); s.rough[:] = .74; s.metal[:] = 0; K = np.zeros(len(s.x))
    for y, z, r, t, a in [(.80, .34, .165, 1, .4), (.78, -.27, .185, -1, 2.4)]: K = np.maximum(K, swirl(s, y, z, r, t, .017, 0, a))
    g = lambda pts, w: s.line(pts, w, 0)
    for pts, w in [([[.19, .72, .20], [.20, .68, .02], [.19, .74, -.10]], .020), ([[.16, .92, .16], [.17, .90, 0], [.16, .93, -.10]], .014), ([[.17, .90, .50], [.15, 1.0, .58], [.13, 1.06, .66]], .020), ([[.16, .62, .42], [.14, .48, .42], [.15, .34, .40]], .020), ([[.17, .60, -.30], [.15, .46, -.34], [.14, .32, -.42]], .020), ([[.045, 1.06, .84], [.075, 1.13, .78], [.13, 1.20, .73]], .017), ([[0, .98, .90], [0, 1.07, .84], [0, 1.17, .74]], .019), ([[.15, .95, .78], [.18, .98, .70], [.20, 1.05, .62]], .014)]: K = np.maximum(K, g(pts, w))
    ear = ss(1.09, 1.16, s.y) * ss(.05, .09, np.abs(s.x)) * ss(.2, .55, s.nz); s.mix([.34, .52, .86], ear * .8); K = np.maximum(K, ss(1.30, 1.36, s.y) * .9); K = np.maximum(K, ss(.12, .05, s.y) * .75); s.mix(BLUE, K); s.glow = K * .75; s.mix([.12, .5, 1.], ss(-.62, -.78, s.z) * 1.); s.glow = np.maximum(s.glow, ss(-.66, -.84, s.z) * .5)
    d, t = s.near([[.075, 1.0, .85], [.135, 1.022, .78]], 0); s.mix([.05, .05, .12], ss(.040, .030, d)); s.mix([.35, .95, 1.], ss(.026, .018, d)); s.glow = np.maximum(s.glow * (d > .04), ss(.028, .018, d)); s.mix([.05, .05, .08], ss(.04, .028, np.hypot(np.hypot(s.x, s.y - .905), s.z - .955)))
def nine_shape(p):  # a longer neck held high, taller legs. The old tail is cut off later: nine new ones grow there
    y0 = p[:, 1].min(); p[:, 1] -= y0; k = ss(.38, .62, p[:, 2]); p[:, 1] += .16 * k; p[:, 1] = np.where(p[:, 1] < .5, p[:, 1] * 1.16, p[:, 1] + .08); p = grow(p, [0, 1.2, .72], [1.08, 1.08, 1.04], ss(.55, .7, p[:, 2]) * ss(.95, 1.1, p[:, 1])); return p
# name: [statue, paint, new shape]
RECIPES = {
  'kit': ['kit-fox', kit, kit_shape], 'nine': ['swift-fox', nine, nine_shape],
}
if __name__ == '__main__':
    D = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] == 'view': view(D, sys.argv[3], sys.argv[4:], int(os.environ.get('S', 420))); sys.exit()
    for k in sys.argv[2:] or RECIPES:
        f, fn, *geo = RECIPES[k]; s = Skin(read(f'{D}/{f}.glb')); fn(s)
        if geo: bend(s.g, geo[0])
        s.out(f'{D}/x-{k}.glb'); print('painted', k)
