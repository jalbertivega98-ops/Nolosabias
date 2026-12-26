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


// ---------- kilos assets ----------
const T = x => x + OFF, DUR = 1590 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const rnd = (() => { let s = 17; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const DM = new THREE.Object3D();
let LG = await load('legs'); LG.deleteAttribute('normal'); LG = mergeVertices(LG, 1e-5); LG.computeVertexNormals(); const legMat = wet(0xa82c28, { emissive: 0x40a0ff, emissiveIntensity: 0, transparent: true, opacity: .9 }); const legs = new THREE.Mesh(LG, legMat); BODY.add(legs);
// belly fat
const SKG = GL[0].geometry, SP = SKG.attributes.position, SN = SKG.attributes.normal; const FATP = [];
for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i); if (y > .92 && y < 1.15 && z > -.02 && Math.abs(x) < .19 && SN.getZ(i) > -.2 && rnd() < .7) FATP.push(new THREE.Vector3(x - SN.getX(i) * .013, y - SN.getY(i) * .013, z - SN.getZ(i) * .013)); }
while (FATP.length > 800) FATP.splice(Math.floor(rnd() * FATP.length), 1);
const fatMat = wet(0xe3a640, { emissive: 0xff9a00, emissiveIntensity: .1, roughness: .32, transparent: true, opacity: .75 }); const fat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), fatMat, FATP.length); fat.renderOrder = 3; BODY.add(fat);
const FATR = FATP.map(() => .006 + rnd() * .006);
function setFat(k, glow) { for (let i = 0; i < FATP.length; i++) { DM.position.copy(FATP[i]); DM.scale.setScalar(FATR[i] * k); DM.updateMatrix(); fat.setMatrixAt(i, DM.matrix); } fat.instanceMatrix.needsUpdate = true; fatMat.emissiveIntensity = .1 + glow; }
// glycogen granules (liver + leg muscles) each carrying water
const LP = M.liver.geometry.attributes.position, QP = LG.attributes.position; const GR = [];
for (let i = 0; i < 260; i++) { const fromLiver = i < 110; const P = fromLiver ? LP : QP; const k = Math.floor(rnd() * P.count); GR.push({ p: new THREE.Vector3(P.getX(k), P.getY(k), P.getZ(k) + .004), liver: fromLiver, s: rnd(), dirs: [0, 1, 2].map(() => new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize()) }); }
const grMat = wet(0x9fe8ff, { emissive: 0x60d0ff, emissiveIntensity: .7, transparent: true }); const grM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0065, 2), grMat, GR.length); grM.renderOrder = 4; BODY.add(grM);
const wMat = new THREE.MeshPhysicalMaterial({ color: 0x2a7bff, roughness: .05, transmission: .3, clearcoat: 1, emissive: 0x1050ff, emissiveIntensity: .5, transparent: true }); const wM = new THREE.InstancedMesh(new THREE.SphereGeometry(.0045, 12, 8), wMat, GR.length * 3); wM.renderOrder = 4; BODY.add(wM);
const BLAD = new THREE.Vector3(0, .87, .04);
function setGly(t, show, leave) { grMat.opacity = show; wMat.opacity = show; grM.visible = wM.visible = show > .01; if (show <= .01) return;
  GR.forEach((g0, i) => { const lk = ss(g0.s * .6, g0.s * .6 + .4, leave); DM.position.copy(g0.p); DM.scale.setScalar(1 - lk); DM.updateMatrix(); grM.setMatrixAt(i, DM.matrix);
    g0.dirs.forEach((d, j) => { const home = g0.p.clone().addScaledVector(d, .011); const pos = home.lerp(BLAD, ss(.0, 1, lk) * 1); pos.y += Math.sin(lk * Math.PI) * .03; DM.position.copy(pos); DM.scale.setScalar(lk > .97 ? 1e-4 : 1); DM.updateMatrix(); wM.setMatrixAt(i * 3 + j, DM.matrix); }); });
  grM.instanceMatrix.needsUpdate = wM.instanceMatrix.needsUpdate = true; }
// ---------- camera ----------
const CK = [
  [0, [.0, 1.0, 3.6], [0, .93, 0], 32],
  [T(3.6), [.3, 1.0, 3.3], [0, .93, 0], 32],
  [T(4.6), [-.35, 1.12, 1.15], [-.05, 1.1, .03], 30],
  [T(9.6), [-.38, 1.1, 1.2], [-.05, 1.08, .03], 30],
  [T(10.6), [.4, .95, 2.4], [0, .85, 0], 32],
  [T(15.3), [.35, .95, 2.4], [0, .85, 0], 32],
  [T(16.3), [.3, 1.08, 1.3], [0, 1.03, .05], 32],
  [T(23.4), [.35, 1.08, 1.35], [0, 1.03, .05], 32],
  [T(24.4), [.0, 1.0, 3.6], [0, .93, 0], 32],
  [T(30.2), [-.3, 1.0, 3.5], [0, .93, 0], 32],
  [T(31.2), [.6, .75, 2.0], [0, .65, 0], 32],
  [T(35.6), [.55, .75, 2.0], [0, .65, 0], 32],
  [T(36.6), [-.5, 1.05, 3.3], [0, .97, 0], 32],
  [DUR, [0, 1.05, 3.9], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
function camAt(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t); const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .015; p.y += Math.sin(t * .27) * .008; camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q); }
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
  txt(label, x, y - 36, 38, { a, align: 'left', weight: 700, font: 'Inter' }); if (val) txt(val, x + w, y - 36, 42, { a, align: 'right', fill: col }); }
const DAYS = [0, .9, .2, 1.3, .4, -.3, .8, -.2, .6, -.6, .5, 1.0, -.5, .1].map((v, i) => 80 - i * .07 + v * .6);
function scaleChart(x, y, w, h, a, k, avg) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
  const Y = v => y + h - (v - 78.6) / 2.4 * h, X = i => x + i / 13 * w; const n = Math.floor(14 * k);
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(X(i), Y(DAYS[i])) : g.moveTo(X(i), Y(DAYS[i])); g.stroke();
  for (let i = 0; i < n; i++) { g.fillStyle = YEL; g.beginPath(); g.arc(X(i), Y(DAYS[i]), 10, 0, 7); g.fill(); }
  if (avg > .01) { g.globalAlpha = a * avg; g.strokeStyle = GRN; g.lineWidth = 10; g.shadowColor = GRN; g.shadowBlur = 16; const m1 = DAYS.slice(0, 7).reduce((p, c) => p + c) / 7, m2 = DAYS.slice(7).reduce((p, c) => p + c) / 7; g.beginPath(); g.moveTo(X(0), Y(m1)); g.lineTo(X(6), Y(m1)); g.moveTo(X(7), Y(m2)); g.lineTo(X(13), Y(m2)); g.stroke(); }
  g.restore(); txt('kg', x - 30, y + 10, 30, { a, weight: 600, font: 'Inter' }); }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  const glyShow = win(t, T(3.9), T(15.4), .5); const leave = ss(T(10.6), T(14.6), t); setGly(t, glyShow, leave);
  MAT.liver.emissive = MAT.liver.emissive || new THREE.Color(); MAT.liver.emissive.set(0x40a0ff); MAT.liver.emissiveIntensity = .35 * win(t, T(3.9), T(9.8), .4);
  legMat.emissiveIntensity = .3 * win(t, T(3.9), T(9.8), .4);
  const burnFat = ss(T(23.7), T(30.1), t) * .15; setFat(1 - burnFat, .5 * win(t, T(15.5), T(23.5), .4)); fatMat.opacity = .75 * (1 - .9 * win(t, T(3.9), T(15.2), .5)); fat.visible = fatMat.opacity > .02;
  const hard = win(t, T(30.3), T(35.7), .4); const shrink = ss(T(31.6), T(33.4), t) * hard; legs.scale.set(1 - .08 * shrink, 1, 1 - .08 * shrink); legs.position.set(0, 0, 0);
  legMat.emissive.set(hard > .1 ? 0xff2020 : 0x40a0ff); if (hard > .1) legMat.emissiveIntensity = .35 * shrink;
  renderer.toneMappingExposure = 1.05 * (1 - .25 * ss(T(33.7), T(34.8), t) * hard);
  const inside = 1 - win(t, T(3.9), T(23.5), .5); MAT.bone.opacity = .15 + .85 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  MAT.gut.opacity = .4; MAT.gut.depthWrite = false;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(3.5), .12); txt('¿−3 KG LA PRIMERA', W / 2, y0 - 50, 74, { a }); txt('SEMANA DE DIETA?', W / 2, y0 + 35, 74, { a, fill: COP, glow: 8 }); txt('CASI NADA ES GRASA', W / 2, y0 + 120, 66, { a: a * ss(T(2.5), T(2.7), t), fill: RED, glow: 8 }); }
  { const a = win(t, T(3.9), T(7.25), .12); txt('TU CUERPO GUARDA AZÚCAR', W / 2, y0 - 50, 58, { a }); txt('en músculos e hígado', W / 2, y0 + 25, 50, { a, weight: 700, font: 'Inter' }); txt('EL GLUCÓGENO', W / 2, y0 + 110, 86, { a: a * ss(T(6.3), T(6.5), t), fill: CY, glow: 10 }); }
  { const a = win(t, T(7.3), T(9.85), .12); txt('CADA GRAMO VA PEGADO A', W / 2, y0 - 20, 58, { a }); txt('3 GRAMOS DE AGUA', W / 2, y0 + 65, 84, { a: a * ss(T(8.5), T(8.7), t), fill: '#59a8ff', glow: 10 });
    box(W / 2 - 330, 1380, 660, 260, a); txt('🍬 1 g', W / 2 - 160, 1510, 64, { a, fill: CY }); txt('+', W / 2, 1510, 64, { a }); txt('💧💧💧 3 g', W / 2 + 170, 1510, 56, { a: a * ss(T(8.6), T(8.9), t), fill: '#59a8ff' }); }
  { const a = win(t, T(9.9), T(15.3), .15); txt('AL COMER MENOS', W / 2, y0 - 50, 66, { a }); txt('gastas esa reserva… y el agua se va', W / 2, y0 + 30, 46, { a: a * ss(T(10.8), T(11.1), t), weight: 700, font: 'Inter', fill: '#59a8ff' });
    txt('HASTA 2 KG', W / 2, y0 + 120, 92, { a: a * ss(T(13.5), T(13.7), t), fill: COP, glow: 10 }); txt('en pocos días', W / 2, 1600, 54, { a: a * ss(T(14.3), T(14.6), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(15.5), T(19.2), .12); txt('¿Y LA GRASA?', W / 2, y0 - 40, 76, { a }); txt('1 KG = 7.700 kcal', W / 2, y0 + 50, 86, { a: a * ss(T(17.2), T(17.5), t), fill: YEL, glow: 10 }); }
  { const a = win(t, T(19.3), T(23.6), .12); txt('PARA QUEMARLO EN UNA SEMANA', W / 2, y0 - 40, 52, { a }); txt('−1.100 kcal', W / 2, y0 + 50, 110, { a: a * ss(T(21.2), T(21.5), t), fill: RED, glow: 12 }); txt('cada día', W / 2, y0 + 140, 56, { a: a * ss(T(22.5), T(22.8), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(23.7), T(30.2), .15); txt('LOS MÉDICOS DICEN', W / 2, y0 - 50, 62, { a }); txt('½ A 1 KG POR SEMANA', W / 2, y0 + 35, 80, { a: a * ss(T(24.9), T(25.2), t), fill: GRN, glow: 10 });
    const b = a * ss(T(26.9), T(27.2), t); box(90, 1380, 900, 280, b); txt('−500 kcal al día', W / 2, 1470, 60, { a: b, fill: COP }); txt('≈ medio kilo a la semana', W / 2, 1570, 48, { a: b * ss(T(28.4), T(28.7), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(30.3), T(35.7), .15); txt('¿Y SI APRIETAS MÁS?', W / 2, y0 - 50, 66, { a, fill: COP }); txt('pierdes más músculo', W / 2, y0 + 30, 56, { a: a * ss(T(32.5), T(32.8), t), weight: 700, font: 'Inter', fill: RED });
    txt('y tu cuerpo gasta menos para defenderse', W / 2, y0 + 110, 42, { a: a * ss(T(33.7), T(34.0), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(35.8), T(46.8), .15); txt(t < T(42.0) ? 'LA BÁSCULA ENGAÑA' : 'EL TRUCO:', W / 2, y0 - 50, 80, { a, fill: t < T(42.0) ? RED : GRN, glow: 8 });
    txt(t < T(42.0) ? '±1 kg de un día a otro' : 'misma hora · media de la semana', W / 2, y0 + 35, 50, { a: a * (t < T(42.0) ? ss(T(37.5), T(37.8), t) : ss(T(42.9), T(43.2), t)), weight: 700, font: 'Inter' });
    txt(t < T(42.0) ? '🧂 sal · 💧 agua · 🍝 última comida' : 'no el número de un día', W / 2, y0 + 110, 44, { a: a * (t < T(42.0) ? ss(T(40.0), T(40.3), t) : ss(T(45.8), T(46.1), t)), weight: 600, font: 'Inter' });
    box(70, 1200, 940, 520, a); scaleChart(150, 1260, 800, 380, a, ss(T(36.2), T(39.5), t), ss(T(44.4), T(45.4), t)); }
  { const a = win(t, T(47.1), T(49.4), .15); txt('¿CUÁNTO BAJASTE', W / 2, y0 - 40, 80, { a }); txt('LA PRIMERA SEMANA?', W / 2, y0 + 50, 74, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(48.8), T(49.1), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(49.6), T(50.1), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(50.5), T(50.8), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
