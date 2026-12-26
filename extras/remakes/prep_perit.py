import struct, numpy as np
from scipy import ndimage
from skimage import measure
def rd(n):
    b = open(f'assets/{n}.bin', 'rb').read(); nv, ni = struct.unpack('<II', b[:8])
    p = np.frombuffer(b, np.float32, nv * 3, 8).reshape(-1, 3); i = np.frombuffer(b, np.uint32, ni, 8 + nv * 24).reshape(-1, 3); return p, i
pts = []
for n in ('gut', 'liver', 'spleen', 'pancreas'):
    p, i = rd(n); tri = p[i]; tri = tri[(tri[:, :, 1].min(1) > .85)]
    for w in ([1/3]*3, [1, 0, 0], [.5, .5, 0]): pts.append(np.einsum('k,nkd->nd', np.array(w, np.float32), tri))
pts = np.concatenate(pts); h = .003; R = .012
lo = pts.min(0) - .03; hi = pts.max(0) + .03; sh = np.ceil((hi - lo) / h).astype(int) + 1
occ = np.zeros(sh, bool); occ[tuple(np.round((pts - lo) / h).astype(int).T)] = True
vol = ndimage.binary_fill_holes(ndimage.distance_transform_edt(~occ) * h < R)
vol = ndimage.binary_closing(vol, iterations=4); vol = ndimage.binary_fill_holes(vol)
vol = ndimage.gaussian_filter(vol.astype(np.float32), 2.0)
v, f, nrm, _ = measure.marching_cubes(vol, .5); v = v * h + lo
with open('assets/perit.bin', 'wb') as fo:
    fo.write(struct.pack('<II', len(v), f.size)); fo.write(v.astype(np.float32).tobytes()); fo.write((-nrm).astype(np.float32).tobytes()); fo.write(f[:, ::-1].astype(np.uint32).tobytes())
print(len(v), v.min(0), v.max(0))
