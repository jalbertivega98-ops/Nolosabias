import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, OFF = 0.25; // voice offset in video
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(30, W / H, .01, 80);
const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(1.5, 3, 2.5); scene.add(key);
const rimC = new THREE.DirectionalLight(0x6fc8ff, 2.4); rimC.position.set(-2.5, 1.8, -1.5); scene.add(rimC);
const rimW = new THREE.DirectionalLight(0xffa36b, 1.4); rimW.position.set(2.5, 1.2, -1.8); scene.add(rimW);
scene.add(new THREE.HemisphereLight(0x9ec8ff, 0x1a0e08, .5));
const BGU = { uRed: { value: 0 }, uDepth: { value: 0 }, uT: { value: 0 } };
const bg = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: BGU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uRed; uniform float uDepth; uniform float uT; varying vec3 vP; void main(){ float up = clamp(vP.y*.5+.5,0.,1.); vec3 top = mix(vec3(.10,.42,.62), vec3(.02,.08,.18), uDepth); vec3 bot = mix(vec3(.01,.06,.12), vec3(.0,.01,.03), uDepth); vec3 c = mix(bot, top, pow(up,1.6)); float ray = pow(max(0.,sin(vP.x*9.+uT*.3)*sin(vP.z*7.-uT*.2)),6.)*smoothstep(.2,.9,up)*(1.-uDepth)*.25; c += vec3(.5,.8,1.)*ray; c = mix(c, vec3(.28,.04,.05), uRed*.6); gl_FragColor = vec4(c,1.); }' }));
bg.renderOrder = -10; scene.add(bg);

async function load(name) {
  const b = await (await fetch(`assets/${name}.bin`)).arrayBuffer();
  const [nv, ni] = new Uint32Array(b, 0, 2); const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 8, nv * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, 8 + nv * 12, nv * 3), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + nv * 24, ni), 1)); return g;
}
const wet = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .38, clearcoat: .8, clearcoatRoughness: .25, sheen: .4, sheenColor: new THREE.Color(color).offsetHSL(0, -.2, .25), sheenRoughness: .5, envMapIntensity: .9, ...o });
const MAT = {
  bone: new THREE.MeshPhysicalMaterial({ color: 0xb9a990, roughness: .6, clearcoat: .2, clearcoatRoughness: .5, sheen: .2, sheenColor: new THREE.Color(0xd8ccb8), envMapIntensity: .55, transparent: true }),
  heart: wet(0xa3121c, { emissive: 0xff1020, emissiveIntensity: .1 }),
  liver: wet(0x6a1d17), gut: wet(0xc26a5a, { emissive: 0xff7a20, emissiveIntensity: 0, transparent: true }), kidney: wet(0x7e2520), spleen: wet(0x7a1f33, { emissive: 0xff3050, emissiveIntensity: 0 }), pancreas: wet(0xd9a86c),
  adrenal: wet(0xe0a040, { emissive: 0xffb020, emissiveIntensity: 0 }),
  brain: wet(0xe7b2a4, { roughness: .45, emissive: 0xffd0a0, emissiveIntensity: .05 }),
  bronchi: wet(0xf0d2c2, { roughness: .5 }),
  lungL: wet(0xd97a80, { transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, roughness: .5 }),
  artery: wet(0xc8141c, { emissive: 0xff1010, emissiveIntensity: .12 }),
  vein: wet(0x2848b0, { emissive: 0x050f40, emissiveIntensity: .5 }),
  nerve: wet(0xf3d36a, { emissive: 0x5a4000, emissiveIntensity: .4 }),
};
MAT.lungR = MAT.lungL;
const glassMat = side => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side,
  uniforms: { uRim: { value: new THREE.Color(0x9fe3ff) }, uBody: { value: new THREE.Color(0x3b7fb0) }, uA: { value: 1 }, uBack: { value: side === THREE.BackSide ? 1 : 0 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uRim; uniform vec3 uBody; uniform float uA; uniform float uBack; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 n = normalize(vN); if(uBack>.5) n=-n; float f = 1.-abs(dot(n, normalize(vV))); float rim = pow(f, 2.6); float soft = pow(f, 1.2);
      vec3 L = normalize(vec3(.5,.8,.6)); float spec = pow(max(dot(reflect(-L,n), normalize(vV)),0.), 40.);
      vec3 col = uBody*(.35+.5*soft) + uRim*rim*1.4 + vec3(1.)*spec*.5; float a = (uBack>.5 ? .05 : .07) + rim*.75 + spec*.3; gl_FragColor = vec4(col, a*uA); }` });
const M = {}, GL = []; const BODY = new THREE.Group(); scene.add(BODY);
for (const n of 'skin,bone,heart,liver,gut,kidney,spleen,pancreas,adrenal,brain,lungL,lungR,bronchi,artery,vein,nerve'.split(',')) {
  let g = await load(n);
  if (n === 'skin') { g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5); g.computeVertexNormals();
    for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, glassMat(s)); m.renderOrder = s === THREE.BackSide ? 1 : 2; BODY.add(m); GL.push(m); } continue; }
  if (n === 'heart') { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); const m = new THREE.Mesh(g, MAT.heart); m.position.copy(c); BODY.add(m); M.heart = m; continue; }
  if (n.startsWith('lung')) g.computeVertexNormals();
  let cc = null; if (n === 'spleen' || n.startsWith('lung')) { g.computeBoundingBox(); cc = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-cc.x, -cc.y, -cc.z); }
  const m = new THREE.Mesh(g, n.startsWith('lung') ? MAT[n].clone() : MAT[n]); if (cc) m.position.copy(cc); if (n.startsWith('lung')) { BODY.add(m); GL.push(m); } else BODY.add(m); M[n] = m;
}
const HC = M.heart.position.clone();

renderer.localClippingEnabled = true;
const CLIP = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
for (const k of ['artery', 'vein', 'bone', 'nerve', 'bronchi']) MAT[k].clippingPlanes = [CLIP];
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: .05, distanceFallOff: 1, thickness: 1, scale: 1.1 }); ao.blendIntensity = .9;
const aoR = ao.render.bind(ao); ao.render = (...a) => { GL.forEach(o => o.visible = false); aoR(...a); GL.forEach(o => o.visible = true); };
if (!Q.get('noao')) composer.addPass(ao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .4, .5, .85); composer.addPass(bloom);
composer.addPass(new OutputPass());


// ---------- grasa assets ----------
const T = x => x + OFF, DUR = 1446 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
// belly fat: lobules just under the skin
const SKG = GL[0].geometry, SP = SKG.attributes.position, SN = SKG.attributes.normal; const FATP = [];
for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i);
  if (y > .9 && y < 1.17 && z > -.02 && Math.abs(x) < .2 && SN.getZ(i) > -.2) FATP.push(new THREE.Vector3(x - SN.getX(i) * .014, y - SN.getY(i) * .014, z - SN.getZ(i) * .014)); }
while (FATP.length > 1100) FATP.splice(Math.floor(rnd() * FATP.length), 1);
const fatMat = wet(0xe3a640, { emissive: 0xff9a00, emissiveIntensity: .12, roughness: .32, transparent: true, opacity: .78 });
const fat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), fatMat, FATP.length); BODY.add(fat);
const FATR = FATP.map(() => .007 + rnd() * .007); const DM = new THREE.Object3D();
function setFat(k, glow) { for (let i = 0; i < FATP.length; i++) { DM.position.copy(FATP[i]); DM.scale.setScalar(FATR[i] * k); DM.updateMatrix(); fat.setMatrixAt(i, DM.matrix); } fat.instanceMatrix.needsUpdate = true; fatMat.emissiveIntensity = .1 + glow * .6; }
// muscles (for the energy part)
const MUSG = await load('muscle'); const musMat = wet(0xa8262a, { emissive: 0xff2a10, emissiveIntensity: 0, transparent: true, opacity: 0 }); const mus = new THREE.Mesh(MUSG, musMat); mus.visible = false; BODY.add(mus);
// triglyceride molecule
const MOL = new THREE.Vector3(.02, 1.05, .22); const atoms = { C: [], O: [], H: [] }; const S = .0085;
for (let c = 0; c < 3; c++) { const y0 = (1 - c) * .026; atoms.C.push([-.012 - .06, y0, 0]); atoms.O.push([-.003 - .06, y0 + .004, .004]); atoms.O.push([.003 - .06, y0 - .008, 0]);
  for (let k = 0; k < 13; k++) { const x = .006 - .06 + k * S, y = y0 + (k % 2 ? .0045 : -.0045); atoms.C.push([x, y, 0]); atoms.H.push([x, y + (k % 2 ? .006 : -.006), .004]); atoms.H.push([x, y, -.0065]); } atoms.H.push([-.018 - .06, y0 + .005, .004]); }
const atomMesh = {}, ATC = { C: 0x4a4f58, O: 0xe0302a, H: 0xeef2f6 }, ATR = { C: .0052, O: .0056, H: .0034 };
const OX = []; atoms.C.forEach(() => OX.push(0, 1));
for (const k of ['C', 'O', 'H']) { const n = atoms[k].length + (k === 'O' ? OX.length : 0);
  atomMesh[k] = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(ATR[k], 2), new THREE.MeshPhysicalMaterial({ color: ATC[k], roughness: .3, clearcoat: 1, emissive: ATC[k], emissiveIntensity: .15, transparent: true }), n); atomMesh[k].position.copy(MOL); atomMesh[k].renderOrder = 6; scene.add(atomMesh[k]); }
const DIR = atoms.C.map(() => new THREE.Vector3(rnd() - .5, rnd() * .8 - .2, rnd() - .3).normalize());
const HDIR = atoms.H.map(() => new THREE.Vector3(rnd() - .5, rnd() - .7, rnd() - .3).normalize());
const OIN = OX.map(() => new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize());
function setMol(t, a, arrive, brk) { for (const k of ['C', 'O', 'H']) atomMesh[k].material.opacity = a, atomMesh[k].visible = a > .01; if (a <= .01) return;
  const spin = t * .25; const R = new THREE.Matrix4().makeRotationY(Math.sin(spin) * .5);
  const put = (mesh, i, v, s = 1) => { DM.position.copy(v).applyMatrix4(R); DM.scale.setScalar(s); DM.updateMatrix(); mesh.setMatrixAt(i, DM.matrix); };
  atoms.C.forEach((p, i) => put(atomMesh.C, i, new THREE.Vector3(...p).addScaledVector(DIR[i], brk * .16)));
  atoms.O.forEach((p, i) => put(atomMesh.O, i, new THREE.Vector3(...p).addScaledVector(DIR[i % DIR.length], brk * .12)));
  atoms.H.forEach((p, i) => put(atomMesh.H, i, new THREE.Vector3(...p).addScaledVector(HDIR[i], brk * .14)));
  OX.forEach((side, j) => { const i = j >> 1; const c = new THREE.Vector3(...atoms.C[i]); const bond = new THREE.Vector3(0, 0, side ? .0105 : -.0105);
    const tgt = c.clone().add(bond).addScaledVector(DIR[i], brk * .16); const st = tgt.clone().addScaledVector(OIN[j], .09); const k = ss(i * .006, i * .006 + .5, arrive);
    put(atomMesh.O, atoms.O.length + j, st.lerp(tgt, k), k > .01 ? 1 : 0.001); });
  for (const k of ['C', 'O', 'H']) atomMesh[k].instanceMatrix.needsUpdate = true; }
// particles: 0 = CO2 (breath), 1 = water, 2 = sweat drop
const NP = 2600; const PG = new THREE.BufferGeometry(); const PPOS = new Float32Array(NP * 3), PA = new Float32Array(NP), PC = new Float32Array(NP * 3), PS = new Float32Array(NP);
PG.setAttribute('position', new THREE.BufferAttribute(PPOS, 3)); PG.setAttribute('aA', new THREE.BufferAttribute(PA, 1)); PG.setAttribute('aC', new THREE.BufferAttribute(PC, 3)); PG.setAttribute('aS', new THREE.BufferAttribute(PS, 1));
const pts = new THREE.Points(PG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float aA; attribute vec3 aC; attribute float aS; varying float vA; varying vec3 vC; void main(){ vA=aA; vC=aC; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aS*3200./-mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); float a = smoothstep(.5,.0,r); a = a*a; gl_FragColor = vec4(vC*(1.+1.5*smoothstep(.25,0.,r)), a*vA); }' }));
pts.renderOrder = 5; pts.frustumCulled = false; BODY.add(pts);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PAR = [];
const SKV = []; for (let i = 0; i < SP.count; i += 3) { const y = SP.getY(i), z = SP.getZ(i); if (((y > 1.0 && y < 1.4) || (y > 1.58 && y < 1.68)) && SN.getZ(i) > .3) SKV.push(V3(SP.getX(i), y, z + .004)); }
for (let i = 0; i < NP; i++) { const r = rnd(); let type, s, d, path;
  if (i < 1700) { type = 0; const f = FATP[Math.floor(rnd() * FATP.length)]; const side = rnd() < .5 ? -1 : 1;
    s = i < 120 ? T(2.6) + rnd() * 1.1 - 1.2 : T(20.6) + rnd() * 12.0; d = i < 120 ? 1.6 : 2.4 + rnd() * .6;
    path = i < 120 ? [V3(0, 1.45, .0), V3(0, 1.49, .04), V3(0, 1.515, .09), V3((rnd() - .5) * .08, 1.52 + (rnd() - .4) * .05, .32), V3((rnd() - .5) * .2, 1.56 + rnd() * .1, .55)]
      : [f, V3(f.x * .4, 1.06, .0), V3(.01, 1.2, -.01), V3(.03, 1.28, .02), V3(side * .08, 1.32 + rnd() * .05, rnd() * .04), V3(0, 1.44, .0), V3(0, 1.49, .04), V3(0, 1.515, .09), V3((rnd() - .5) * .1, 1.52 + (rnd() - .4) * .06, .35), V3((rnd() - .5) * .25, 1.58 + rnd() * .12, .6)]; }
  else if (i < 2200) { type = 1; const f = FATP[Math.floor(rnd() * FATP.length)]; s = T(25.0) + rnd() * 4.3; d = 1.8 + rnd() * .5; const k = rnd(), side = rnd() < .5 ? -1 : 1;
    if (k < .45) path = [f, V3(side * .05, 1.02, -.02), V3(side * .06, .98, -.03), V3(side * .02, .9, .02), V3(0, .86, .04)];
    else if (k < .8) { const q = f.clone(); q.z += .03; path = [f, q, V3(q.x, q.y - .04, q.z + .01), V3(q.x, q.y - .15, q.z + .01)]; }
    else path = [f, V3(0, 1.25, .02), V3(side * .02, 1.5, .05), V3(side * .032, 1.61, .085), V3(side * .036, 1.58, .095), V3(side * .04, 1.53, .095)]; }
  else { type = 2; const q = SKV[Math.floor(rnd() * SKV.length)]; s = T(-.6) + rnd() * 8.8; d = 1.3 + rnd() * .5; path = [q, V3(q.x, q.y - .02, q.z + .002), V3(q.x, q.y - .12, q.z + .006)]; }
  PAR.push({ type, s, d, c: new THREE.CatmullRomCurve3(path), sz: type === 0 ? .007 + rnd() * .005 : type === 1 ? .006 : .006 + rnd() * .004 });
  const col = type === 0 ? [.85, .82, 1.0] : type === 1 ? [.25, .62, 1.0] : [.55, .85, 1.0]; PC.set(col, i * 3); }
const TMP = new THREE.Vector3();
function setPts(t, gate) { for (let i = 0; i < NP; i++) { const p = PAR[i]; const k = (t - p.s) / p.d; if (k <= 0 || k >= 1) { PA[i] = 0; continue; }
  p.c.getPoint(p.type === 2 ? k * k : k, TMP); PPOS.set([TMP.x, TMP.y, TMP.z], i * 3); PA[i] = Math.min(1, k * 8, (1 - k) * 4) * (gate[p.type] ?? 1) * (p.type === 0 ? .8 : 1); PS[i] = p.sz * (p.type === 0 ? 1 + 2.2 * Math.max(0, k - .75) : 1); }
  PG.attributes.position.needsUpdate = PG.attributes.aA.needsUpdate = PG.attributes.aS.needsUpdate = true; }
// ---------- timeline ----------
const CK = [
  [0, [.0, 1.0, 3.6], [0, .95, 0], 32],
  [T(2.4), [.15, 1.02, 2.9], [0, 1.0, 0], 32],
  [T(3.0), [.28, 1.55, .72], [0, 1.585, .05], 30],
  [T(3.9), [.3, 1.54, .7], [0, 1.585, .05], 30],
  [T(4.8), [.8, 1.1, 2.9], [0, 1.0, 0], 32],
  [T(11.2), [.7, 1.08, 2.4], [0, 1.0, 0], 32],
  [T(12.6), [.32, 1.06, .95], [0, 1.03, .06], 30],
  [T(13.8), [.25, 1.07, .9], [0, 1.03, .08], 30],
  [T(15.4), [.12, 1.07, .74], [MOL.x, MOL.y, MOL.z], 30],
  [T(20.2), [.08, 1.06, .7], [MOL.x, MOL.y, MOL.z], 30],
  [T(21.6), [.25, 1.28, 1.75], [0, 1.26, 0], 32],
  [T(24.6), [.2, 1.28, 1.6], [0, 1.26, 0], 32],
  [T(25.6), [.7, 1.2, 2.3], [0, 1.18, 0], 32],
  [T(29.2), [.6, 1.2, 2.2], [0, 1.18, 0], 32],
  [T(30.2), [1.15, 1.45, .75], [0, 1.42, .12], 30],
  [T(32.9), [1.05, 1.45, .8], [0, 1.42, .12], 30],
  [T(33.8), [.0, 1.32, 1.25], [0, 1.32, 0], 32],
  [T(36.6), [.1, 1.32, 1.15], [0, 1.32, 0], 32],
  [T(37.6), [.9, 1.0, 3.3], [0, .92, 0], 32],
  [T(41.9), [.6, 1.0, 3.2], [0, .92, 0], 32],
  [T(42.6), [-.6, 1.05, 3.3], [0, 1.0, 0], 32],
  [DUR, [0, 1.05, 3.8], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
let ROLL = 0;
function camAt(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t); const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .015; p.y += Math.sin(t * .27) * .008; camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q); camera.rotateZ(ROLL); }
// ---------- HUD ----------
const hud = document.createElement('canvas'); hud.width = W; hud.height = H; const g = hud.getContext('2d');
const out = document.createElement('canvas'); out.width = W; out.height = H; const o2 = out.getContext('2d');
await document.fonts.load('800 60px Montserrat'); await document.fonts.load('600 40px Inter');
const COP = '#e3a372', RED = '#ff3b45', WHITE = '#f4f7fb', CY = '#7fe0ff', GRN = '#5fe39a', YEL = '#ffd27a';
function txt(s, x, y, size, { weight = 800, font = 'Montserrat', fill = WHITE, a = 1, align = 'center', glow = 0, spacing = 0 } = {}) {
  if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill;
  if (spacing) g.letterSpacing = spacing + 'px'; g.shadowColor = glow ? fill : 'rgba(0,0,0,.65)'; g.shadowBlur = glow || 18; g.fillText(s, x, y); g.restore(); }
function box(x, y, w, h, a, col = 'rgba(4,10,20,.62)', stroke = 'rgba(227,163,114,.55)') { if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.strokeStyle = stroke; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.stroke(); g.restore(); }
function bands() { const gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(1,6,14,.7)'); gr.addColorStop(1, 'rgba(1,6,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 560);
  const gb = g.createLinearGradient(0, H - 520, 0, H); gb.addColorStop(0, 'rgba(1,6,14,0)'); gb.addColorStop(1, 'rgba(1,6,14,.6)'); g.fillStyle = gb; g.fillRect(0, H - 520, W, 520); }
function logo(x, y, a, s = 1) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = COP; g.lineWidth = 8 * s; g.shadowColor = COP; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, 70 * s, 0, 7); g.stroke(); g.fillStyle = COP; g.beginPath(); g.arc(x + 70 * s * Math.cos(-.8), y + 70 * s * Math.sin(-.8), 12 * s, 0, 7); g.fill(); g.restore();
  txt('¿NO LO SABÍAS?', x, y + 140 * s, 64 * s, { a, fill: WHITE, spacing: 4 }); }
function cross(x, y, r, a) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = RED; g.lineWidth = 12; g.lineCap = 'round'; g.shadowColor = RED; g.shadowBlur = 16; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); g.restore(); }
function check(x, y, s, a, col = GRN, size = 44) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill();
  g.strokeStyle = '#06121c'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x - 2, y + 8); g.lineTo(x + 10, y - 8); g.stroke(); g.restore(); txt(s, x + 40, y + 2, size, { align: 'left', a, weight: 700 }); }
function people(x, y, a, k) { if (a <= .01) return; for (let i = 0; i < 10; i++) { const on = i < 7 && k > i / 7 * .9; g.save(); g.globalAlpha = a; g.fillStyle = on ? COP : 'rgba(255,255,255,.18)'; if (on) { g.shadowColor = COP; g.shadowBlur = 14; }
  const X = x + (i % 5) * 150, Y = y + Math.floor(i / 5) * 190; g.beginPath(); g.arc(X, Y, 26, 0, 7); g.fill(); g.beginPath(); g.roundRect(X - 30, Y + 36, 60, 90, 22); g.fill(); g.restore(); } }
function proj(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }
function point(v, a, col, r = 30) { if (a <= .01) return; const [x, y] = proj(v); g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.restore(); return [x, y]; }


function tube(x, y, a, lvl, label, col) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(220,240,255,.8)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 40, y - 230, 80, 250, 36); g.stroke();
  g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.roundRect(x - 32, y + 12 - 230 * lvl, 64, 230 * lvl, 30); g.fill(); g.restore(); txt(label, x, y + 60, 34, { a, weight: 700, font: 'Inter' }); }
function gaugeS(x, y, r, a, v) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 16; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x, y, r, Math.PI, 2 * Math.PI); g.stroke();
  g.strokeStyle = COP; g.shadowColor = COP; g.shadowBlur = 14; g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI * (1 + v)); g.stroke(); const an = Math.PI * (1 + v); g.strokeStyle = WHITE; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * r * .8, y + Math.sin(an) * r * .8); g.stroke(); g.restore(); }
function sw(x, y, a, on) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 60, y - 110, 120, 220, 24); g.fill(); g.stroke();
  g.fillStyle = on ? RED : GRN; g.shadowColor = g.fillStyle; g.shadowBlur = 20; g.beginPath(); g.roundRect(x - 40, on ? y - 90 : y + 10, 80, 80, 16); g.fill(); g.restore(); }
function timerC(x, y, r, a, k, label) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = GRN; g.shadowColor = GRN; g.shadowBlur = 18; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); g.stroke(); g.restore(); txt(label, x, y + 4, 58, { a }); }
function bar(x, y, w, a, k, col, label, val) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x, y, w, 46, 23); g.fill();
  g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.roundRect(x, y, Math.max(46, w * k), 46, 23); g.fill(); g.restore();
  txt(label, x, y - 36, 38, { a, align: 'left', weight: 700, font: 'Inter' }); txt(val, x + w, y - 36, 44, { a, align: 'right', fill: col }); }
function arrow(x0, y0, x1, y1, a, col = COP) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 10; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 14;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const an = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1 + 8 * Math.cos(an), y1 + 8 * Math.sin(an)); g.lineTo(x1 - 34 * Math.cos(an - .5), y1 - 34 * Math.sin(an - .5)); g.lineTo(x1 - 34 * Math.cos(an + .5), y1 - 34 * Math.sin(an + .5)); g.fill(); g.restore(); }
function frame(t) {
  ROLL = .06 * win(t, T(35.6), T(36.9), .3) * Math.sin(t * 5);
  camAt(t); BGU.uT.value = t;
  // fat: shrinks as it is burnt
  const burn = ss(T(20.5), T(32.5), t) * .35 + ss(T(37.5), T(41.5), t) * .15;
  setFat(1 - burn, .5 * win(t, T(11.4), T(17.5), .5) + .9 * win(t, T(17.8), T(20.6), .3) + .4 * win(t, T(37.2), T(41.8), .4) * (.6 + .4 * Math.sin(t * 8)));
  fatMat.opacity = .78 * (1 - .85 * win(t, T(14.6), T(20.4), .6));
  // molecule
  setMol(t, win(t, T(14.4), T(21.6), .6), ss(T(19.3), T(20.5), t), ss(T(20.4), T(22.0), t));
  // breathing
  const fast = win(t, T(33.1), T(36.9), .4), rate = .28 + 1.1 * fast + .2 * win(t, T(37.5), T(42), .5); window._ph = (window._ph ?? 0); const ph = t * 2 * Math.PI * (.28) + fast * Math.sin(t * 2 * Math.PI * 1.35) * 2.2;
  const br = 1 + (.035 + .06 * fast) * Math.sin(ph);
  M.lungL.scale.setScalar(br); M.lungR.scale.setScalar(br);
  for (const L of [M.lungL, M.lungR]) { L.material.opacity = .45 + .3 * win(t, T(20.9), T(36.9), .6); L.material.emissive = L.material.emissive || new THREE.Color(); L.material.emissive.set(0xff6070); L.material.emissiveIntensity = .15 + .35 * fast; }
  // particles
  setPts(t, [1, 1, 1 - ss(T(8.4), T(9.0), t)]);
  // muscles in the energy part
  const ma = win(t, T(36.9), T(41.9), .6); mus.visible = ma > .01; musMat.opacity = ma; musMat.depthWrite = ma > .95; musMat.emissiveIntensity = ma * (.25 + .2 * Math.sin(t * 7));
  const inside = 1 - win(t, T(11.4), T(36.9), .6);
  MAT.bone.opacity = .12 + .7 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  MAT.gut.opacity = 1 - .7 * win(t, T(11.4), T(29.5), .6); MAT.gut.depthWrite = MAT.gut.opacity > .95;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.7), .12); txt('LA GRASA', W / 2, y0 - 50, 110, { a, fill: YEL, glow: 10 }); txt('NO SE VA', W / 2, y0 + 45, 70, { a: a * ss(T(1.3), T(1.5), t) }); txt('CON EL SUDOR', W / 2, y0 + 120, 70, { a: a * ss(T(1.9), T(2.1), t), fill: CY, glow: 6 }); }
  { const a = win(t, T(2.85), T(3.95), .12); txt('SALE POR', W / 2, y0 - 20, 80, { a }); txt('LA BOCA', W / 2, y0 + 75, 120, { a, fill: COP, glow: 12 }); }
  { const a = win(t, T(4.05), T(8.6), .15); txt('SUDAR =', W / 2, y0 - 50, 70, { a }); txt('SOLO AGUA', W / 2, y0 + 35, 96, { a, fill: CY, glow: 8 }); txt('para refrigerarte', W / 2, y0 + 120, 46, { a: a * ss(T(5.1), T(5.4), t), weight: 600, font: 'Inter' });
    const b = a * ss(T(6.1), T(6.4), t); box(W / 2 - 330, 1380, 660, 280, b); txt('💧 −1 litro sudando', W / 2, 1470, 46, { a: b, weight: 700, font: 'Inter' }); txt('🥤 +1 litro bebiendo', W / 2, 1560, 46, { a: b * ss(T(7.6), T(7.9), t), weight: 700, font: 'Inter', fill: GRN }); }
  { const a = win(t, T(8.7), T(11.3), .15); txt('FAJAS Y PLÁSTICOS', W / 2, y0 - 20, 76, { a, fill: COP }); txt('no queman nada', W / 2, y0 + 70, 56, { a: a * ss(T(10.1), T(10.4), t), weight: 700, font: 'Inter' }); cross(W / 2, 1480, 120, a * ss(T(10.4), T(10.6), t)); }
  { const a = win(t, T(11.4), T(13.35), .15); txt('¿ENTONCES', W / 2, y0 - 30, 72, { a }); txt('ADÓNDE VA?', W / 2, y0 + 60, 100, { a: a * ss(T(12.1), T(12.3), t), fill: YEL, glow: 10 }); }
  { const a = win(t, T(13.4), T(17.6), .15); txt('2014 · SÍDNEY', W / 2, y0 - 50, 76, { a, fill: COP }); txt('dos científicos hicieron la cuenta', W / 2, y0 + 35, 44, { a: a * ss(T(14.4), T(14.7), t), weight: 600, font: 'Inter' });
    txt('ÁTOMO A ÁTOMO', W / 2, y0 + 120, 66, { a: a * ss(T(16.4), T(16.7), t), fill: YEL, glow: 8 }); }
  { const a = win(t, T(17.7), T(20.65), .15); txt('10 KG DE GRASA', W / 2, y0 - 40, 86, { a, fill: YEL, glow: 8 }); txt('+ OXÍGENO', W / 2, y0 + 50, 80, { a: a * ss(T(19.9), T(20.2), t), fill: RED, glow: 8 });
    const b = a * ss(T(18.6), T(18.9), t); box(W / 2 - 300, 1500, 600, 170, b); txt('triglicérido  C₅₅H₁₀₄O₆', W / 2, 1585, 42, { a: b, weight: 700, font: 'Inter', fill: YEL }); }
  { const a = win(t, T(20.9), T(24.8), .15); txt('8,4 KG', W / 2, y0 - 40, 130, { a, fill: '#d8d0ff', glow: 12 }); txt('salen como CO₂ al respirar', W / 2, y0 + 65, 50, { a: a * ss(T(22.4), T(22.7), t), weight: 700, font: 'Inter' });
    const b = a; box(110, 1430, 860, 230, b); bar(170, 1560, 740, b, .84 * ss(T(21.0), T(22.4), t), '#b8a8ff', 'CO₂ por la boca', Math.round(84 * ss(T(21.0), T(22.4), t)) + ' %'); }
  { const a = win(t, T(24.9), T(29.35), .15); txt('1,6 KG', W / 2, y0 - 40, 130, { a, fill: '#59a8ff', glow: 12 }); txt('se convierte en agua', W / 2, y0 + 65, 50, { a: a * ss(T(26.4), T(26.7), t), weight: 700, font: 'Inter' });
    box(110, 1330, 860, 330, a); bar(170, 1440, 740, a, .84, '#b8a8ff', 'CO₂', '84 %'); bar(170, 1580, 740, a, .16 * ss(T(25.2), T(26.2), t), '#59a8ff', 'agua', '16 %');
    const w = ['sudor', 'orina', 'lágrimas'], ws = [27.4, 28.0, 28.6]; w.forEach((s, i) => txt(s, 250 + i * 290, 1260, 44, { a: a * ss(T(ws[i]), T(ws[i] + .25), t), weight: 700, font: 'Inter', fill: '#9fd0ff' })); }
  { const a = win(t, T(29.4), T(32.95), .15); txt('LA GRASA SE VA', W / 2, y0 - 40, 86, { a, fill: YEL, glow: 8 }); txt('CON EL AIRE', W / 2, y0 + 55, 92, { a: a * ss(T(31.4), T(31.6), t), fill: '#d8d0ff', glow: 10 }); txt('que expulsas', W / 2, y0 + 140, 50, { a: a * ss(T(32.0), T(32.2), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(33.05), T(36.85), .15); txt('¿RESPIRAR MÁS RÁPIDO', W / 2, y0 - 40, 68, { a }); txt('PARA ADELGAZAR?', W / 2, y0 + 45, 74, { a, fill: COP });
    const b = a * ss(T(34.95), T(35.15), t); cross(W / 2, 1450, 110, b); txt('NO FUNCIONA', W / 2, 1640, 76, { a: b, fill: RED, glow: 8 }); txt('solo te mareas 😵‍💫', W / 2, y0 + 135, 50, { a: a * ss(T(35.8), T(36.0), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(36.9), T(41.95), .15); txt('QUEMAS GRASA', W / 2, y0 - 40, 86, { a, fill: YEL, glow: 8 }); txt('cuando gastas energía', W / 2, y0 + 50, 52, { a: a * ss(T(37.9), T(38.2), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(39.2), T(39.5), t); box(90, 1360, 900, 300, b); txt('⚡ ENERGÍA', 300, 1470, 50, { a: b, fill: COP }); arrow(470, 1470, 600, 1470, b); txt('RESPIRAR 🫁', 790, 1470, 50, { a: b, fill: '#d8d0ff' });
    txt('causa', 300, 1570, 40, { a: b * ss(T(40.3), T(40.6), t), weight: 700, font: 'Inter', fill: GRN }); txt('consecuencia', 790, 1570, 40, { a: b * ss(T(40.3), T(40.6), t), weight: 700, font: 'Inter', fill: '#d8d0ff' }); }
  { const a = win(t, T(42.2), T(44.5), .15); txt('¿SABÍAS ADÓNDE', W / 2, y0 - 40, 80, { a }); txt('IBA LA GRASA?', W / 2, y0 + 50, 86, { a, fill: YEL, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(43.7), T(44.0), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(44.6), T(45.1), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(45.5), T(45.8), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
