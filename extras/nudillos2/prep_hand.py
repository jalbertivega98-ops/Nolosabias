# Left hand (+ distal forearm) from BodyParts3D as skinned meshes with a finger skeleton.
import json, struct, numpy as np, re
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
from scipy.sparse import coo_matrix
A = 'models/'; d = json.load(open(A + 'atlas.json')); bufs = {}
def chunk(i):
    if i not in bufs: bufs[i] = open(A + f'body-{i}.bin', 'rb').read()
    return bufs[i]
def mesh(p):
    b = chunk(p['chunk'])
    pos = np.frombuffer(b, np.float32, p['vertexCount'] * 3, p['positions']).reshape(-1, 3).copy()
    nor = np.frombuffer(b, np.int16, p['vertexCount'] * 3, p['normals']).reshape(-1, 3).astype(np.float32) / 32767
    idx = np.frombuffer(b, np.uint32, p['indexCount'], p['indices']).reshape(-1, 3).copy()
    return pos, nor, idx
YMAX = 1.0
def crop(pos, nor, idx, keep):
    t = idx[keep[idx].all(1)]
    u, inv = np.unique(t, return_inverse=True)
    return pos[u], nor[u], inv.reshape(-1, 3)
BYN = {p['name']: p for p in d['parts']}
F = [('thumb', ['Left first metacarpal bone', 'Proximal phalanx of left thumb', 'Distal phalanx of left thumb'])]
for f, mc in (('index', 'second'), ('middle', 'third'), ('ring', 'fourth'), ('little', 'fifth')):
    F.append((f, [f'Left {mc} metacarpal bone', f'Proximal phalanx of left {f} finger', f'Middle phalanx of left {f} finger', f'Distal phalanx of left {f} finger']))
BONES = [{'name': 'base', 'parent': -1, 'pivot': [0, 0, 0]}]
geo = {}
for f, chain in F:
    par = 0
    for k, n in enumerate(chain):
        p, nr, ix = mesh(BYN[n]); geo[len(BONES)] = (p, nr, ix)
        BONES.append({'name': f'{f}{k}', 'parent': par, 'part': n}); par = len(BONES) - 1
# base = other left-hand/forearm skeletal parts
def lefthand(p):
    b0, b1 = np.array(p['bounds'][0]), np.array(p['bounds'][1])
    return b0[1] < YMAX and b0[0] > 0.17 and b1[1] > 0.7 and b0[1] > 0.6
used = {b.get('part') for b in BONES}
base = [p for p in d['parts'] if p['system'] == 'skeletal' and lefthand(p) and p['name'] not in used and 'left' in p['name'].lower()]
print('base bones', [p['name'] for p in base])
P, N, I, o = [], [], [], 0
for p in base:
    a, b, c = mesh(p); a, b, c = crop(a, b, c, a[:, 1] < YMAX); P.append(a); N.append(b); I.append(c + o); o += len(a)
geo[0] = (np.concatenate(P), np.concatenate(N), np.concatenate(I))
trees = {i: cKDTree(g[0]) for i, g in geo.items()}
# pivots: contact between child and parent
for i, b in enumerate(BONES):
    if i == 0: continue
    dd, _ = trees[b['parent']].query(geo[i][0]); m = dd < dd.min() + .002
    b['pivot'] = geo[i][0][m].mean(0).tolist()
    # axis: from pivot to far end of the bone (finger direction)
    far = geo[i][0][np.argmax(np.linalg.norm(geo[i][0] - b['pivot'], axis=1))]
    b['dir'] = ((far - b['pivot']) / np.linalg.norm(far - b['pivot'])).tolist()
def weights(pos):
    D = np.stack([trees[i].query(pos)[0] for i in range(len(BONES))], 1)
    w = np.exp(-(D - D.min(1, keepdims=True)) / .0025)
    top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True)
    return top.astype(np.uint8), tw.astype(np.float32)
def write(name, pos, nor, idx, si, sw):
    with open(f'hand/{name}.bin', 'wb') as f:
        f.write(struct.pack('<II', len(pos), idx.size)); f.write(pos.astype(np.float32).tobytes()); f.write(nor.astype(np.float32).tobytes())
        f.write(idx.astype(np.uint32).tobytes()); f.write(si.tobytes()); f.write(sw.tobytes())
    print(name, len(pos), len(idx))
# bones: rigid
P, N, I, S, o = [], [], [], [], 0
for i, (a, b, c) in geo.items():
    P.append(a); N.append(b); I.append(c + o); o += len(a); s = np.zeros((len(a), 4), np.uint8); s[:, 0] = i; S.append(s)
S = np.concatenate(S); Wt = np.zeros((len(S), 4), np.float32); Wt[:, 0] = 1
write('bone', np.concatenate(P), np.concatenate(N), np.concatenate(I), S, Wt)
# soft tissue groups
def soft(name, sel):
    P, N, I, o = [], [], [], 0
    for p in d['parts']:
        if not sel(p): continue
        a, b, c = mesh(p); a, b, c = crop(a, b, c, (a[:, 1] < YMAX) & (a[:, 0] > 0.17))
        if len(c) == 0: continue
        P.append(a); N.append(b); I.append(c + o); o += len(a)
    pos, nor, idx = np.concatenate(P), np.concatenate(N), np.concatenate(I)
    if name == 'skin':  # keep largest connected component (hand+forearm)
        n = len(pos); e = np.concatenate([idx[:, [0, 1]], idx[:, [1, 2]]])
        _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False)
        big = np.bincount(lab).argmax(); pos, nor, idx = crop(pos, nor, idx, lab == big)
    si, sw = weights(pos); write(name, pos, nor, idx, si, sw)
L = lambda p: 'left' in p['name'].lower() and lefthand(p) or (p['bounds'][0][0] > 0.19 and lefthand(p) and 'right' not in p['name'].lower())
soft('skin', lambda p: p['id'] == 'FJ2810')
soft('artery', lambda p: p['system'] == 'arterial' and L(p))
soft('vein', lambda p: p['system'] == 'venous' and L(p))

soft('muscle', lambda p: p['system'] == 'muscular' and L(p))
json.dump(BONES, open('hand/skel.json', 'w'), indent=1)

# ---- smooth implicit skin: envelope at R around bones + muscles + vessels
from scipy import ndimage
from skimage import measure
pts = []
for name in ('bone', 'muscle', 'artery', 'vein'):
    b = open(f'hand/{name}.bin', 'rb').read(); nv, ni = struct.unpack('<II', b[:8])
    pos = np.frombuffer(b, np.float32, nv * 3, 8).reshape(-1, 3); idx = np.frombuffer(b, np.uint32, ni, 8 + nv * 24).reshape(-1, 3)
    tri = pos[idx]
    if name != 'bone': tri = tri[tri[:, :, 1].max(1) < YMAX - .005]
    for w in ([1/3, 1/3, 1/3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1, 0, 0], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7]):
        pts.append(np.einsum('k,nkd->nd', np.array(w, np.float32), tri))
pts = np.concatenate(pts); h = .0008; R = .0042
lo = pts.min(0) - .012; hi = pts.max(0) + .012; shape = np.ceil((hi - lo) / h).astype(int) + 1
occ = np.zeros(shape, bool); ij = np.round((pts - lo) / h).astype(int); occ[tuple(ij.T)] = True
dist = ndimage.distance_transform_edt(~occ) * h
vol = ndimage.binary_fill_holes(dist < R)
vol = ndimage.gaussian_filter(vol.astype(np.float32), 1.6)
v, f, n, _ = measure.marching_cubes(vol, .5, step_size=1)
v = v * h + lo; f = f[:, ::-1]
keep = v[:, 1] < YMAX - .012
pos, nor, idx = crop(v.astype(np.float32), -n.astype(np.float32), f.astype(np.uint32), keep)
print('implicit skin verts', len(pos))
si, sw = weights(pos); write('skin2', pos, nor, idx, si, sw)
