import json, struct, sys, numpy as np
d = json.load(open('models/atlas.json')); bufs = {}
def chunk(i):
    if i not in bufs: bufs[i] = open(f'models/body-{i}.bin', 'rb').read()
    return bufs[i]
def mesh(p):
    b = chunk(p['chunk'])
    pos = np.frombuffer(b, np.float32, p['vertexCount'] * 3, p['positions']).reshape(-1, 3)
    nor = np.frombuffer(b, np.int16, p['vertexCount'] * 3, p['normals']).reshape(-1, 3).astype(np.float32) / 32767
    return pos, nor, np.frombuffer(b, np.uint32, p['indexCount'], p['indices'])
out, ids = sys.argv[1], sys.argv[2:]
P, N, I, o = [], [], [], 0
for p in d['parts']:
    if p['id'] in ids:
        a, b, c = mesh(p); P.append(a); N.append(b); I.append(c + o); o += len(a)
P, N, I = np.concatenate(P), np.concatenate(N), np.concatenate(I)
with open(f'assets/{out}.bin', 'wb') as f:
    f.write(struct.pack('<II', len(P), len(I))); f.write(P.astype(np.float32).tobytes()); f.write(N.astype(np.float32).tobytes()); f.write(I.astype(np.uint32).tobytes())
print(out, len(P), P.min(0), P.max(0))
