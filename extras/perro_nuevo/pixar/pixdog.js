// Perro «Pixar» (malla generada en Higgsfield/Meshy, 27 dic 2026) con esqueleto propio y pesos automáticos por cápsulas.
// Unidades: las del modelo alineado (alto ≈ 1.6) × S. Mira hacia +z, suelo en y = 0. Su izquierda es +x.
import { THREE } from '../../lib/core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const YAW = 34.3 * Math.PI / 180; const HEADYAW0 = -.6; // la malla trae la cabeza girada a su izquierda
// huesos: [nombre, padre, posición (unidades del modelo alineado), radio de influencia]
function bonesFor(px) {
  const B = [
    ['root', null, [0, .78, -.1], 0],
    ['pelvis', 'root', [0, .8, -.4], .3], ['chest', 'root', [0, .8, .12], .32],
    ['neck', 'chest', [0, .95, .38], .2], ['head', 'neck', [0, 1.22, .55], .32],
    ['t0', 'pelvis', [0, .95, -.6], .07], ['t1', 't0', [0, 1.0, -.82], .07], ['t2', 't1', [0, 1.03, -1.02], .07], ['t3', 't2', [0, 1.06, -1.22], 0],
  ];
  for (const [n, f] of [['LF', 1], ['RF', 1], ['LH', 0], ['RH', 0]]) { const x = px[n]; const p = f ? 'chest' : 'pelvis';
    if (f) B.push([n + 'u', p, [x * .9, .72, .4], .11], [n + 'l', n + 'u', [x, .4, .5], .07], [n + 'p', n + 'l', [x, .13, .55], .07], [n + 'e', n + 'p', [x, .03, .66], 0]);
    else B.push([n + 'u', p, [x * .9, .76, -.42], .14], [n + 'l', n + 'u', [x, .42, -.33], .08], [n + 'p', n + 'l', [x, .17, -.5], .07], [n + 'e', n + 'p', [x, .03, -.38], 0]); }
  return B;
}
function segDist(p, a, b) { const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2]; const l2 = abx * abx + aby * aby + abz * abz || 1e-9;
  let t = ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - aby * t, p[2] - a[2] - abz * t); }

export async function loadPixDog(url, { S = 7, env } = {}) {
  const g = await new GLTFLoader().loadAsync(url); let src; g.scene.traverse(m => { if (m.isMesh) src = m; });
  const geo = src.geometry.clone(); geo.applyMatrix4(new THREE.Matrix4().makeRotationY(YAW));
  const pos = geo.attributes.position, n = pos.count; let ymin = 1e9; for (let i = 0; i < n; i++) ymin = Math.min(ymin, pos.getY(i));
  let sx = 0, c = 0; for (let i = 0; i < n; i++) if (pos.getY(i) - ymin < .3) { sx += pos.getX(i); c++; } const cx = sx / c;
  geo.translate(-cx, -ymin, 0);
  // x de cada pata (media de los vértices del pie por cuadrante)
  const acc = { LF: [0, 0], RF: [0, 0], LH: [0, 0], RH: [0, 0] };
  for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y > .12) continue; const x = pos.getX(i), z = pos.getZ(i); const k = (x > 0 ? 'L' : 'R') + (z > .05 ? 'F' : 'H'); acc[k][0] += x; acc[k][1]++; }
  const px = Object.fromEntries(Object.entries(acc).map(([k, [s, m]]) => [k, s / m]));
  const BD = bonesFor(px); const idx = {}; BD.forEach((b, i) => idx[b[0]] = i);
  // pesos
  const P = pos.array; const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); const tmp = new Float32Array(BD.length); const p = [0, 0, 0];
  const segs = BD.map(([nm, par, a, r]) => { const kids = BD.filter(b => b[1] === nm); const end = kids.length === 1 ? kids[0][2] : (nm === 'root' ? a : (nm === 'head' ? [0, 1.35, 1.0] : kids.length ? kids[0][2] : a)); return { nm, a, b: nm === 'chest' ? [0, .85, .38] : nm === 'pelvis' ? [0, .8, -.6] : end, r, leg: /^(L|R)(F|H)/.test(nm) ? nm.slice(0, 2) : null }; });
  for (let i = 0; i < n; i++) { p[0] = P[i * 3]; p[1] = P[i * 3 + 1]; p[2] = P[i * 3 + 2]; tmp.fill(0);
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; const hw = sm(.86, 1.14, p[1]) * sm(.3, .52, p[2]);
    if (hw >= 1) { tmp[idx.head] = 1; }
    else for (let k = 0; k < segs.length; k++) { const s = segs[k]; if (!s.r) continue;
      if (s.leg) { const side = s.leg[0] === 'L' ? 1 : -1, front = s.leg[1] === 'F'; if (p[0] * side < -.02) continue; if (front !== (p[2] > .05)) continue; if (p[1] > .8) continue; }
      if ((s.nm === 'head') && p[2] < .3) continue;
      const d = Math.max(0, segDist(p, s.a, s.b) - s.r); tmp[k] = Math.exp(-d * 45); }
    if (hw > 0 && hw < 1) { let m = 0; for (let k = 0; k < tmp.length; k++) m = Math.max(m, tmp[k]); for (let k = 0; k < tmp.length; k++) tmp[k] *= (1 - hw) / (m || 1); tmp[idx.head] = Math.max(tmp[idx.head], hw); }
    const ord = [...tmp.keys()].sort((a, b) => tmp[b] - tmp[a]).slice(0, 4); let sum = 0; for (const o of ord) sum += tmp[o]; if (sum < 1e-6) { ord[0] = idx.root; tmp[idx.root] = 1; sum = 1; }
    for (let k = 0; k < 4; k++) { si[i * 4 + k] = ord[k]; sw[i * 4 + k] = tmp[ord[k]] / sum; } }
  geo.scale(S, S, S);
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bones = BD.map(([nm]) => { const b = new THREE.Bone(); b.name = nm; return b; });
  BD.forEach(([nm, par, a], i) => { const b = bones[i]; if (par) { const pa = BD[idx[par]][2]; b.position.set((a[0] - pa[0]) * S, (a[1] - pa[1]) * S, (a[2] - pa[2]) * S); bones[idx[par]].add(b); } else b.position.set(a[0] * S, a[1] * S, a[2] * S); b.userData.rest = b.position.clone(); });
  const mat = src.material; if (env) { mat.envMap = env; mat.envMapIntensity = .55; } mat.color.setRGB(.98, .9, .8);
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones));
  const root = new THREE.Group(); root.add(mesh);
  const bone = Object.fromEntries(bones.map(b => [b.name, b]));
  // lengua (para lamer/jadear), colgada del hueso de la cabeza
  const tongue = new THREE.Group(); { const tm = new THREE.MeshPhysicalMaterial({ color: 0xe0707e, roughness: .35, clearcoat: .6, clearcoatRoughness: .25, envMap: env, envMapIntensity: .5 });
    const t1 = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), tm); t1.scale.set(.42, .1, .7); t1.position.set(0, -.25, .5); t1.rotation.x = 1.0; tongue.add(t1); }
  tongue.visible = false; const tHold = new THREE.Group(); tHold.rotation.y = HEADYAW0 * -1; tHold.position.set(.31 * S, -.1 * S, .43 * S); tHold.add(tongue); bone.head.add(tHold);
  const contact = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.scale.set(.9 * S, 2.1 * S, 1); root.add(m); return m; })();

  // IK de dos huesos en el plano sagital: lleva la articulación «p» de la pata n al punto del mundo T y deja la mano/pie con su orientación de reposo
  const V = THREE.Vector3; const len = (a, b) => Math.hypot(a.y - b.y, a.z - b.z);
  function ik(n, T, bend, foot = 0) { const u = bone[n + 'u'], l = bone[n + 'l'], pp = bone[n + 'p'];
    u.parent.updateMatrixWorld(true); const t = u.parent.worldToLocal(T.clone()); const H = u.position;
    const L1 = l.userData.rest.length(), L2 = pp.userData.rest.length();
    const r1 = Math.atan2(l.userData.rest.z, l.userData.rest.y), r2 = Math.atan2(pp.userData.rest.z, pp.userData.rest.y);
    const dy = t.y - H.y, dz = t.z - H.z; let d = Math.hypot(dy, dz); d = Math.min(d, (L1 + L2) * .999); const ft = Math.atan2(dz, dy);
    const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); const f1 = ft + bend * a;
    const ky = H.y + L1 * Math.cos(f1), kz = H.z + L1 * Math.sin(f1); const f2 = Math.atan2(t.z - kz, t.y - ky);
    u.rotation.x = f1 - r1; l.rotation.x = f2 - f1 - (r2 - r1);
    let acc = 0; for (let o = pp.parent; o && o.isBone; o = o.parent) acc += o.rotation.x; pp.rotation.x = -acc + foot; }
  const PAW = {}; for (const n of ['LF', 'RF', 'LH', 'RH']) { const b = bone[n + 'p']; b.parent.updateMatrixWorld(true); }
  function reset() { for (const b of bones) { b.rotation.set(0, 0, 0); b.position.copy(b.userData.rest); } }
  const R = (n, x = 0, y = 0, z = 0) => { bone[n].rotation.x += x; bone[n].rotation.y += y; bone[n].rotation.z += z; };
  // pose: sit, down, walk{ph,amp}, tail{ph,amp,up}, headPitch (+ = abajo), headYaw, headRoll, tongue (0..1), lick (0..1)
  function pose(p = {}) { reset(); const rt = bone.root;
    const tgt = {}; // objetivos de IK (en unidades del modelo, mundo local del perro)
    if (p.sit) { const k = p.sit; rt.position.y -= .2 * S * k; rt.position.z -= .1 * S * k; R('root', -.72 * k); R('pelvis', -.3 * k); R('chest', .1 * k); R('neck', .3 * k); R('t0', .9 * k);
      for (const s of ['L', 'R']) { const x = px[s + 'F']; tgt[s + 'F'] = [x, .13, .56, -1]; tgt[s + 'H'] = [px[s + 'H'] * 1.3, .08, -.25, 1, -.9]; } }
    if (p.down) { const k = p.down; rt.position.y -= .4 * S * k; R('neck', -.05 * k); R('t0', .5 * k);
      for (const s of ['L', 'R']) { tgt[s + 'F'] = [px[s + 'F'], .07, .95, -1]; tgt[s + 'H'] = [px[s + 'H'] * 1.4, .07, .05, 1, -.86]; } }
    if (p.walk) { const { ph, amp = 1 } = p.walk; const off = { LF: 0, RH: 0, RF: Math.PI, LH: Math.PI };
      for (const n of Object.keys(off)) { const q = ph + off[n]; const s = Math.sin(q), c = Math.cos(q); const lift = Math.max(0, c) * amp; R(n + 'u', -.38 * s * amp); if (n[1] === 'F') { R(n + 'l', lift * .8); R(n + 'p', -lift * .5); } else { R(n + 'l', -lift * .6); R(n + 'p', lift * .7); } }
      rt.position.y += Math.abs(Math.sin(ph * 2)) * .012 * S * amp; R('neck', Math.sin(ph * 2) * .03 * amp); }
    { const { ph = 0, amp = 0, up = 0 } = p.tail || {}; for (let i = 0; i < 3; i++) { R('t' + i, -up * (i ? .1 : .5), Math.sin(ph - i * .6) * amp * (i ? .5 : .8)); } }
    for (const n in tgt) { const [x, y, z, bd, ft = 0] = tgt[n]; root.updateMatrixWorld(true); ik(n, mesh.localToWorld(new V(x * S, y * S, z * S)), bd, ft); }
    R('head', p.headPitch || 0, (p.headYaw || 0) + HEADYAW0, p.headRoll || 0); if (p.headYaw) R('neck', 0, p.headYaw * .4);
    tongue.visible = !!(p.tongue || p.lick); const tk = p.lick ? .6 + .6 * p.lick : (p.tongue || 0); tongue.scale.set(1, 1, tk); tongue.rotation.x = p.lick ? -.5 * p.lick : 0;
    root.updateMatrixWorld(true); }
  function setTongueAt(x, y, z, s = 1) { tongue.position.set(x, y, z); tongue.children[0].scale.multiplyScalar(s); }
  pose({});
  return { root, mesh, bone, pose, tongue, setTongueAt, contact, S };
}
