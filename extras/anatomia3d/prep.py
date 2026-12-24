import json, struct, numpy as np, os, re
from scipy import ndimage
from skimage import measure
A = 'models/'
d = json.load(open(A + 'atlas.json'))
bufs = {}
def chunk(i):
    if i not in bufs: bufs[i] = open(A + f'body-{i}.bin', 'rb').read()
    return bufs[i]
def mesh(p):
    b = chunk(p['chunk'])
    pos = np.frombuffer(b, np.float32, p['vertexCount'] * 3, p['positions']).reshape(-1, 3)
    nor = np.frombuffer(b, np.int16, p['vertexCount'] * 3, p['normals']).reshape(-1, 3)
    idx = np.frombuffer(b, np.uint32, p['indexCount'], p['indices'])
    return pos, nor, idx

DIG = ['stomach', 'colon', 'jejunum', 'ileum', 'duodenum', 'rectum', 'esophagus', 'appendix', 'ileocecal']
def group(p):
    n = p['name'].lower(); s = p['system']; y = p['bounds'][1][1]
    if p['id'] == 'FJ2810': return 'skin'
    if s == 'integumentary': return None
    if 'hepatovenous segment' in n or 'caudate lobe of liver' == n: return 'liver'
    if s == 'skeletal': return 'bone'
    if s == 'muscular': return 'muscle'
    if s == 'cardiac' and y < 1.45: return 'heart'
    if s == 'cardiac': return None
    if s == 'respiratory' and ('bronch' in n or n == 'trachea'): return 'bronchi'
    if s == 'urinary': return 'kidney'
    if 'adrenal' in n: return 'adrenal'
    if n == 'spleen': return 'spleen'
    if n in ('pancreas', 'gallbladder'): return 'pancreas'
    if s == 'digestive' and any(k in n for k in DIG): return 'gut'
    if s == 'arterial': return 'artery'
    if s == 'venous': return 'vein'
    if s == 'nervous':
        if 'nerve' in n or 'plexus' in n or 'ganglion' in n or 'tentorium' in n: return 'nerve'
        if y > 1.45: return 'brain'
        return 'nerve'
    if s == 'sensory' and y > 1.5 and any(k in n for k in ['sclera', 'cornea', 'iris', 'lens', 'vitreous']): return 'eye'
    return None

G = {}
for p in d['parts']:
    g = group(p)
    if g: G.setdefault(g, []).append(p)

os.makedirs('assets', exist_ok=True)
def write(name, pos, nor, idx):
    pos = np.asarray(pos, np.float32); nor = np.asarray(nor, np.float32); idx = np.asarray(idx, np.uint32)
    with open(f'assets/{name}.bin', 'wb') as f:
        f.write(struct.pack('<II', len(pos), len(idx))); f.write(pos.tobytes()); f.write(nor.tobytes()); f.write(idx.tobytes())
    print(name, len(pos), len(idx) // 3)

for g, ps in G.items():
    P, N, I, off = [], [], [], 0
    for p in ps:
        pos, nor, idx = mesh(p)
        P.append(pos); N.append(nor.astype(np.float32) / 32767); I.append(idx + off); off += len(pos)
    write(g, np.concatenate(P), np.concatenate(N), np.concatenate(I))

# lungs: smooth implicit volume around bronchial trees, clipped by ribs' inner space
br = np.concatenate([mesh(p)[0] for p in G['bronchi'] if 'trachea' not in p['name'].lower()])
for side, sel in (('lungL', br[:, 0] > 0.012), ('lungR', br[:, 0] < -0.012)):
    pts = br[sel]
    lo = pts.min(0) - .05; hi = pts.max(0) + .05; h = .004
    shape = np.ceil((hi - lo) / h).astype(int) + 1
    vol = np.zeros(shape, np.float32)
    ij = np.round((pts - lo) / h).astype(int)
    np.add.at(vol, tuple(ij.T), 1)
    vol = ndimage.gaussian_filter(vol, 4.0)
    vol = ndimage.binary_closing(vol > vol.max() * .004, iterations=3).astype(np.float32)
    vol = ndimage.binary_fill_holes(vol).astype(np.float32)
    vol = ndimage.gaussian_filter(vol, 2.5)
    v, f, n, _ = measure.marching_cubes(vol, .5, step_size=1)
    v = v * h + lo
    write(side, v, -n, f[:, ::-1].reshape(-1))
json.dump({g: len(ps) for g, ps in G.items()}, open('assets/groups.json', 'w'))
