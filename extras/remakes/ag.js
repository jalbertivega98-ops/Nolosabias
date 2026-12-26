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


// ---------- agujetas assets ----------
const T = x => x + OFF, DUR = 1500 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
let QG = await load('quad'); QG.deleteAttribute('normal'); QG = mergeVertices(QG, 1e-5); QG.computeVertexNormals();
QG.computeBoundingBox(); const QC = QG.boundingBox.getCenter(new THREE.Vector3()); QG.translate(-QC.x, -QC.y, -QC.z);
const QU = { uFib: { value: 1 } };
const quadMat = wet(0xb4342e, { emissive: 0xff2a10, emissiveIntensity: 0 });
quadMat.onBeforeCompile = sh => { sh.uniforms.uFib = QU.uFib;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform float uFib;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fib = sin(vOP.x*1400. + sin(vOP.y*40.)*3.) * sin(vOP.z*1400. + vOP.y*30.); diffuseColor.rgb *= 1. - uFib*.18*smoothstep(-.2,.9,fib);'); };
const quad = new THREE.Mesh(QG, quadMat); quad.position.copy(QC); BODY.add(quad);
const QP = QG.attributes.position, QN = QG.attributes.normal;
// sample points on the visible (front/side) surface of the quad
const SURF = []; for (let i = 0; i < QP.count; i++) { const y = QP.getY(i) + QC.y; if (y > .48 && y < .9 && (QN.getZ(i) > -.1 || QN.getX(i) > .3)) SURF.push(i); }
const pick = () => SURF[Math.floor(rnd() * SURF.length)];
const DM = new THREE.Object3D();
// lactic acid "crystals" (the myth)
const NCR = 220; const crMat = new THREE.MeshPhysicalMaterial({ color: 0xf2f6ff, roughness: .05, transmission: .2, clearcoat: 1, emissive: 0xc8e0ff, emissiveIntensity: .35, transparent: true });
const crys = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), crMat, NCR); crys.renderOrder = 3; quad.add(crys);
const CRP = [], CRR = [], CRQ = []; for (let i = 0; i < NCR; i++) { const k = pick(); CRP.push(new THREE.Vector3(QP.getX(k) + QN.getX(k) * .002, QP.getY(k), QP.getZ(k) + QN.getZ(k) * .002)); CRR.push(.003 + rnd() * .004); CRQ.push(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)); }
function setCrys(k, a) { crMat.opacity = a; crys.visible = a > .01; for (let i = 0; i < NCR; i++) { DM.position.copy(CRP[i]); DM.rotation.copy(CRQ[i]); DM.scale.set(CRR[i] * k, CRR[i] * k * 2.2, CRR[i] * k); DM.updateMatrix(); crys.setMatrixAt(i, DM.matrix); } crys.instanceMatrix.needsUpdate = true; }
// micro-tears: glowing slivers along the fibres
const NT = 160; const tearMat = new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const tears = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0011, .0013, 1, 6), tearMat, NT); tears.renderOrder = 4; quad.add(tears);
const TP = [], TL = [], TS = []; for (let i = 0; i < NT; i++) { const k = pick(); TP.push(new THREE.Vector3(QP.getX(k) + QN.getX(k) * .0015, QP.getY(k), QP.getZ(k) + QN.getZ(k) * .0015)); TL.push(.008 + rnd() * .018); TS.push(rnd()); }
function setTears(k, a, pulse) { tearMat.opacity = a; tears.visible = a > .01; for (let i = 0; i < NT; i++) { const on = ss(TS[i] * .8, TS[i] * .8 + .2, k); DM.position.copy(TP[i]); DM.rotation.set(0, 0, (TS[i] - .5) * .3); DM.scale.set(1 + pulse, TL[i] * on + 1e-5, 1 + pulse); DM.updateMatrix(); tears.setMatrixAt(i, DM.matrix); } tears.instanceMatrix.needsUpdate = true; }
// repair cells travelling from the femoral artery to the tears
const NC = 90; const cellMat = wet(0xeee8ff, { emissive: 0xb8a8ff, emissiveIntensity: .6, transparent: true });
const cells = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0032, 2), cellMat, NC); cells.renderOrder = 5; BODY.add(cells);
const CP = []; for (let i = 0; i < NC; i++) { const j = Math.floor(rnd() * NT); const tgt = TP[j].clone().add(QC); const y0 = .86 - rnd() * .05;
  CP.push({ c: new THREE.CatmullRomCurve3([new THREE.Vector3(.055, y0 + .05, .02), new THREE.Vector3(.058, y0, .025), new THREE.Vector3((.058 + tgt.x) / 2, (y0 + tgt.y) / 2, tgt.z + .02), tgt.clone().addScaledVector(new THREE.Vector3(0, 0, 1), .002)]), s: rnd() * 1.6, d: 1.4 + rnd() * .6 }); }
const TMP = new THREE.Vector3();
function setCells(t, t0, a) { cellMat.opacity = a; cells.visible = a > .01; for (let i = 0; i < NC; i++) { const p = CP[i]; const k = Math.min(1, Math.max(0, (t - t0 - p.s) / p.d)); p.c.getPoint(ss(0, 1, k), TMP); DM.position.copy(TMP); DM.rotation.set(0, 0, 0); DM.scale.setScalar(k > 0 ? 1 + .15 * Math.sin(t * 9 + i) : 1e-4); DM.updateMatrix(); cells.setMatrixAt(i, DM.matrix); } cells.instanceMatrix.needsUpdate = true; }
// sensitive nerve fibres over the muscle
const NU = { uA: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xffd060) } };
const nerveShader = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: NU,
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uA; uniform float uT; uniform vec3 uCol; varying vec2 vU; void main(){ float pulse = pow(max(0., sin((vU.x*14. - uT*9.))), 6.); gl_FragColor = vec4(uCol*(.6+2.6*pulse), uA*(.35+.65*pulse)); }' });
const cen = new THREE.Vector3(QC.x, 0, QC.z);
for (let L = 0; L < 7; L++) { const ang = -.9 + L * .42 + (rnd() - .5) * .1; const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)); const pts = [];
  for (let y = .9; y > .5; y -= .04) { let best = -1, bd = -9; for (let i = 0; i < QP.count; i++) { if (Math.abs(QP.getY(i) + QC.y - y) > .012) continue; const v = new THREE.Vector3(QP.getX(i), 0, QP.getZ(i)); const d = v.normalize().dot(dir); if (d > bd) { bd = d; best = i; } }
    if (best >= 0) pts.push(new THREE.Vector3(QP.getX(best) + QN.getX(best) * .003 + QC.x + Math.sin(y * 60 + L) * .003, QP.getY(best) + QC.y, QP.getZ(best) + QN.getZ(best) * .003 + QC.z)); }
  if (pts.length > 3) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .0011, 6), nerveShader); m.renderOrder = 4; BODY.add(m); } }
// ---------- camera ----------
const CK = [
  [0, [.55, .85, 1.6], [.1, .72, 0], 30],
  [T(2.4), [.45, .8, 1.3], [.1, .7, 0], 30],
  [T(5.0), [.33, .72, .85], [.11, .68, .02], 30],
  [T(8.0), [.3, .71, .8], [.11, .68, .02], 30],
  [T(9.0), [.7, .9, 2.0], [.05, .75, 0], 32],
  [T(11.8), [.65, .9, 1.9], [.05, .75, 0], 32],
  [T(13.34), [.24, .69, .52], [.11, .67, .03], 28],
  [T(14.29), [.24, .69, .5], [.11, .67, .03], 28],
  [T(15.57), [.5, .68, .38], [.11, .67, .0], 30],
  [T(20.31), [.48, .7, .36], [.11, .68, .0], 30],
  [T(21.13), [.28, .79, .58], [.09, .74, .03], 28],
  [T(24.97), [.3, .74, .62], [.1, .7, .02], 28],
  [T(25.73), [.6, .85, 1.7], [.07, .72, 0], 32],
  [T(32.79), [.5, .85, 1.5], [.07, .72, 0], 32],
  [T(33.62), [.3, .74, .8], [.11, .68, .02], 30],
  [T(38.43), [.34, .74, .9], [.11, .68, .02], 30],
  [T(39.70), [-.5, .98, 2.9], [0, .88, 0], 32],
  [T(43.70), [-.4, 1.0, 3.1], [0, .9, 0], 32],
  [T(44.73), [.0, 1.02, 3.6], [0, .95, 0], 32],
  [DUR, [0, 1.05, 3.9], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
function camAt(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t); const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .012; p.y += Math.sin(t * .27) * .006; camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q); }
// ---------- HUD ----------
const hud = document.createElement('canvas'); hud.width = W; hud.height = H; const g = hud.getContext('2d');
const out = document.createElement('canvas'); out.width = W; out.height = H; const o2 = out.getContext('2d');
await document.fonts.load('800 60px Montserrat'); await document.fonts.load('600 40px Inter');
const COP = '#e3a372', RED = '#ff3b45', WHITE = '#f4f7fb', CY = '#7fe0ff', GRN = '#5fe39a', YEL = '#ffd27a';
function txt(s, x, y, size, { weight = 800, font = 'Montserrat', fill = WHITE, a = 1, align = 'center', glow = 0, spacing = 0 } = {}) {
  if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill;
  if (spacing) g.letterSpacing = spacing + 'px'; g.shadowColor = glow ? fill : 'rgba(0,0,0,.65)'; g.shadowBlur = glow || 18; g.fillText(s, x, y); g.restore(); }
function box(x, y, w, h, a, col = 'rgba(4,10,20,.62)', stroke = 'rgba(227,163,114,.55)') { if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.strokeStyle = stroke; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.stroke(); g.restore(); }
function bands() { const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, 'rgba(1,6,14,.9)'); gr.addColorStop(.6, 'rgba(1,6,14,.6)'); gr.addColorStop(1, 'rgba(1,6,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 720);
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
function graph(x, y, w, h, a, k, kl) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
  g.font = '600 32px Inter'; g.fillStyle = 'rgba(230,240,250,.85)'; g.textAlign = 'center'; ['0 h', '24 h', '48 h', '72 h'].forEach((s, i) => g.fillText(s, x + i * w / 3, y + h + 44));
  const curve = (col, f, kk, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); for (let i = 0; i <= 200 * kk; i++) { const u = i / 200; const yy = y + h - f(u) * h; i ? g.lineTo(x + u * w, yy) : g.moveTo(x + u * w, yy); } g.stroke(); };
  curve(CY, u => .85 * Math.exp(-u * 72 / 1.0 * .9) + .02, kl, 6);
  curve(RED, u => { const hh = u * 72; return .95 * Math.pow(hh / 48, 2.2) * Math.exp(2.2 * (1 - hh / 48)); }, k, 9);
  g.restore(); }
function bars2(x, y, a, k1, k2) { if (a <= .01) return; g.save(); g.globalAlpha = a; [[k1, RED, '1ª vez'], [k2, GRN, '2ª vez']].forEach(([k, col, l], i) => { const bx = x + i * 260, h = 260 * k; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.roundRect(bx, y - h, 140, Math.max(h, 6), 18); g.fill(); g.shadowBlur = 0; g.font = '700 38px Inter'; g.fillStyle = '#f4f7fb'; g.textAlign = 'center'; g.fillText(l, bx + 70, y + 50); }); g.restore(); }
function frame(t) {
  camAt(t); BGU.uT.value = t; NU.uT.value = t;
  const crA = 1 - ss(T(7.0), T(8.2), t); setCrys(1 - .85 * ss(T(5.6), T(8.0), t), crA * (1 - ss(T(8.2), T(8.5), t)));
  const tearK = ss(T(12.78), T(14.08), t) * .5 + ss(T(18.60), T(20.04), t) * .5; const tearA = win(t, T(12.45), T(32.89), .5) * (1 - .6 * ss(T(27.34), T(28.40), t));
  setTears(tearK, tearA * (.75 + .25 * Math.sin(t * 7)), .6 * win(t, T(18.60), T(20.40), .3));
  setCells(t, T(20.40), win(t, T(20.40), T(27.43), .5));
  const infl = win(t, T(22.40), T(27.43), .6);
  const stretch = win(t, T(14.20), T(20.22), .6);
  quad.scale.set(1 + .05 * infl - .02 * stretch, 1 + .06 * stretch, 1 + .06 * infl - .02 * stretch);
  quadMat.emissive.set(t > T(32.89) ? 0x10ff70 : 0xff2a10);
  quadMat.emissiveIntensity = .55 * infl * (.75 + .25 * Math.sin(t * 4)) + .1 * tearA + .16 * win(t, T(33.10), T(38.33), .5);
  NU.uA.value = Math.min(1, win(t, T(23.14), T(27.43), .5) * 1.0); NU.uCol.value.set(0xffd060);
  const inside = 1 - win(t, T(4.8), T(8.3), .5) - win(t, T(12.12), T(25.39), .5) - win(t, T(33.27), T(38.52), .5);
  MAT.bone.opacity = .15 + .85 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.45), .12); txt('LAS AGUJETAS', W / 2, y0 - 50, 104, { a, fill: COP, glow: 8 }); txt('NO SON CRISTALES', W / 2, y0 + 40, 66, { a: a * ss(T(.9), T(1.1), t) }); txt('DE ÁCIDO LÁCTICO', W / 2, y0 + 115, 66, { a: a * ss(T(1.5), T(1.7), t), fill: CY, glow: 6 }); cross(W / 2, 1480, 100, a * ss(T(1.9), T(2.1), t)); }
  { const a = win(t, T(2.5), T(4.8), .15); txt('Y EL AGUA CON AZÚCAR', W / 2, y0 - 20, 66, { a }); txt('NO SIRVE PARA NADA', W / 2, y0 + 65, 66, { a: a * ss(T(3.6), T(3.8), t), fill: RED, glow: 8 }); txt('🥛', W / 2, 1460, 170, { a }); cross(W / 2, 1460, 105, a * ss(T(3.8), T(4.0), t)); }
  { const a = win(t, T(5.0), T(8.2), .15); txt('¿ÁCIDO LÁCTICO?', W / 2, y0 - 40, 80, { a, fill: CY }); txt('tu cuerpo lo limpia', W / 2, y0 + 45, 52, { a: a * ss(T(5.8), T(6.1), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(6.4), T(6.7), t); box(W / 2 - 230, 1330, 460, 380, b); timerC(W / 2, 1520, 140, b, ss(T(6.6), T(7.8), t), Math.round(60 * ss(T(6.6), T(7.8), t)) + ' min'); txt('EN UNA HORA', W / 2, y0 + 125, 62, { a: a * ss(T(6.8), T(7.0), t), fill: GRN, glow: 6 }); }
  { const a = win(t, T(8.3), T(11.7), .15); txt('PERO LAS AGUJETAS', W / 2, y0 - 40, 66, { a }); txt('LLEGAN AL DÍA SIGUIENTE', W / 2, y0 + 40, 58, { a: a * ss(T(8.8), T(9.0), t), fill: COP }); txt('y duelen más a los 2 días', W / 2, y0 + 120, 48, { a: a * ss(T(10.2), T(10.5), t), weight: 700, font: 'Inter', fill: RED });
    box(90, 1240, 900, 470, a); graph(170, 1290, 740, 300, a, ss(T(8.6), T(11.2), t), ss(T(8.3), T(8.9), t)); txt('ácido láctico', 250, 1300, 34, { a, weight: 700, font: 'Inter', fill: CY, align: 'left' }); txt('dolor', 720, 1300, 34, { a: a * ss(T(9.5), T(9.8), t), weight: 700, font: 'Inter', fill: RED }); }
  { const a = win(t, T(11.88), T(14.14), .12); txt('¿ENTONCES QUÉ SON?', W / 2, y0 - 30, 66, { a }); txt('MICRORROTURAS', W / 2, y0 + 60, 92, { a: a * ss(T(13.10), T(13.34), t), fill: '#ff6a5a', glow: 16 }); }
  { const a = win(t, T(14.20), T(20.22), .15); txt('EL MÚSCULO FRENA UN PESO', W / 2, y0 - 50, 54, { a }); txt('MIENTRAS SE ESTIRA', W / 2, y0 + 25, 66, { a: a * ss(T(15.48), T(15.67), t), fill: COP });
    const b = a * ss(T(16.40), T(16.73), t); box(90, 1360, 900, 300, b); txt('🏋️ bajar la mancuerna', W / 2, 1450, 50, { a: b, weight: 700, font: 'Inter' }); txt('⛰️ correr cuesta abajo', W / 2, 1560, 50, { a: b * ss(T(17.60), T(17.81), t), weight: 700, font: 'Inter' });
    txt('sus fibras se desgarran por dentro', W / 2, y0 + 110, 46, { a: a * ss(T(18.60), T(18.87), t), weight: 700, font: 'Inter', fill: RED }); }
  { const a = win(t, T(20.49), T(25.19), .15); txt('TU CUERPO MANDA', W / 2, y0 - 50, 66, { a }); txt('CÉLULAS A REPARAR', W / 2, y0 + 30, 70, { a, fill: '#c8bcff', glow: 8 });
    txt('🔥 la zona se inflama', W / 2, 1450, 52, { a: a * ss(T(22.40), T(22.56), t), weight: 700, font: 'Inter', fill: '#ff8a6a' }); txt('⚡ nervios hipersensibles', W / 2, 1550, 52, { a: a * ss(T(23.30), T(23.63), t), weight: 700, font: 'Inter', fill: YEL }); }
  { const a = win(t, T(25.30), T(27.43), .15); txt('POR ESO DUELE', W / 2, y0 - 30, 80, { a, fill: COP }); txt('al moverte, no en reposo', W / 2, y0 + 55, 54, { a, weight: 700, font: 'Inter' });
    box(110, 1350, 860, 300, a); txt('🚶 moverte', 320, 1450, 50, { a, weight: 700, font: 'Inter' }); txt('😖', 320, 1560, 80, { a: a * ss(T(26.07), T(26.32), t) }); txt('🛋️ reposo', 760, 1450, 50, { a, weight: 700, font: 'Inter' }); txt('🙂', 760, 1560, 80, { a: a * ss(T(26.75), T(27.00), t) }); }
  { const a = win(t, T(27.60), T(32.89), .15); txt('¿Y EL AGUA CON AZÚCAR?', W / 2, y0 - 40, 62, { a, fill: COP }); txt('un mito de la época de los cristales', W / 2, y0 + 40, 42, { a: a * ss(T(28.86), T(29.20), t), weight: 600, font: 'Inter' });
    txt('el azúcar no llega a ninguna microrrotura', W / 2, y0 + 110, 40, { a: a * ss(T(30.80), T(31.11), t), weight: 700, font: 'Inter', fill: RED }); txt('🥛', W / 2, 1460, 170, { a }); cross(W / 2, 1460, 105, a * ss(T(31.22), T(31.43), t)); }
  { const a = win(t, T(33.10), T(38.52), .15); txt('LO BUENO:', W / 2, y0 - 50, 60, { a, fill: COP }); txt('EL MÚSCULO APRENDE', W / 2, y0 + 30, 74, { a: a * ss(T(33.80), T(34.12), t), fill: GRN, glow: 8 });
    const b = a * ss(T(35.10), T(35.31), t); box(W / 2 - 300, 1260, 600, 440, b); bars2(W / 2 - 200, 1600, b, ss(T(35.17), T(35.87), t), .15 * ss(T(36.50), T(37.42), t)); txt('agujetas', W / 2, 1310, 34, { a: b, weight: 600, font: 'Inter' });
    txt('la 2ª vez casi no tendrás', W / 2, y0 + 110, 46, { a: a * ss(T(36.50), T(36.78), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(38.70), T(43.70), .15); txt('¿LO QUE SÍ AYUDA?', W / 2, y0 - 30, 76, { a, fill: COP, glow: 8 }); box(90, 1240, 900, 450, a);
    check(160, 1320, 'Moverte suave', a * ss(T(39.70), T(40.20), t)); check(160, 1410, 'Dormir', a * ss(T(40.70), T(41.06), t)); check(160, 1500, 'Darle tiempo', a * ss(T(41.30), T(41.75), t)); check(160, 1590, 'Subir la carga poco a poco', a * ss(T(42.20), T(42.50), t)); }
  { const a = win(t, T(43.90), T(46.46), .15); txt('¿QUÉ EJERCICIO', W / 2, y0 - 40, 80, { a }); txt('TE DEJA MÁS AGUJETAS?', W / 2, y0 + 50, 66, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(45.70), T(45.91), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(46.60), T(46.95), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(47.50), T(47.86), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
