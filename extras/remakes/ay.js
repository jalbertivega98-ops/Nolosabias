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


// ---------- ayunas assets ----------
const T = x => x + OFF, DUR = 1370 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const SKG = GL[0].geometry, SP = SKG.attributes.position, SN = SKG.attributes.normal; const FATP = [];
for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i);
  if (y > .9 && y < 1.15 && z > -.02 && Math.abs(x) < .2 && SN.getZ(i) > -.2) FATP.push(new THREE.Vector3(x - SN.getX(i) * .014, y - SN.getY(i) * .014, z - SN.getZ(i) * .014)); }
while (FATP.length > 800) FATP.splice(Math.floor(rnd() * FATP.length), 1);
const fatMat = wet(0xe3a640, { emissive: 0xff9a00, emissiveIntensity: .1, roughness: .32, transparent: true, opacity: .72 });
const fat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), fatMat, FATP.length); BODY.add(fat);
const FATR = FATP.map(() => .006 + rnd() * .006); const DM = new THREE.Object3D();
function setFat(k, glow) { for (let i = 0; i < FATP.length; i++) { DM.position.copy(FATP[i]); DM.scale.setScalar(FATR[i] * k); DM.updateMatrix(); fat.setMatrixAt(i, DM.matrix); } fat.instanceMatrix.needsUpdate = true; fatMat.emissiveIntensity = .1 + glow; }
let LG = await load('legs'); LG.deleteAttribute('normal'); LG = mergeVertices(LG, 1e-5); LG.computeVertexNormals();
const legMat = wet(0xa82a26, { emissive: 0xff3010, emissiveIntensity: 0 }); const legs = new THREE.Mesh(LG, legMat); BODY.add(legs);
// fuel particles: 0 = fat (gold), 1 = sugar/glycogen (cyan-white)
const NP = 8000; const PG = new THREE.BufferGeometry(); const PPOS = new Float32Array(NP * 3), PA = new Float32Array(NP), PC = new Float32Array(NP * 3), PS = new Float32Array(NP);
PG.setAttribute('position', new THREE.BufferAttribute(PPOS, 3)); PG.setAttribute('aA', new THREE.BufferAttribute(PA, 1)); PG.setAttribute('aC', new THREE.BufferAttribute(PC, 3)); PG.setAttribute('aS', new THREE.BufferAttribute(PS, 1));
const pts = new THREE.Points(PG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float aA; attribute vec3 aC; attribute float aS; varying float vA; varying vec3 vC; void main(){ vA=aA; vC=aC; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aS*3200./-mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); float a = smoothstep(.5,.0,r); a = a*a; gl_FragColor = vec4(vC*(1.+1.5*smoothstep(.25,0.,r)), a*vA); }' }));
pts.renderOrder = 5; pts.frustumCulled = false; BODY.add(pts);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z); const PAR = [];
for (let i = 0; i < NP; i++) { const type = i % 2; const side = rnd() < .5 ? -1 : 1; const s = -2 + rnd() * (DUR + 2); const d = 1.5 + rnd() * .5; let path;
  const end = V3(side * (.09 + rnd() * .04), .45 + rnd() * .4, .02 + rnd() * .02);
  if (type === 0) { const f = FATP[Math.floor(rnd() * FATP.length)]; path = [f, V3(f.x * .5, .93, .02), V3(side * .08, .86, .02), end]; }
  else path = [V3(-.09 + rnd() * .09, 1.1 + rnd() * .06, .02 + rnd() * .04), V3(-.02, 1.0, .0), V3(side * .07, .88, .01), end];
  PAR.push({ type, s, d, c: new THREE.CatmullRomCurve3(path), sz: .014 + rnd() * .007 }); PC.set(type ? [.45, .85, 1.0] : [1.0, .72, .2], i * 3); }
const TMP = new THREE.Vector3();
function setPts(t, rate) { for (let i = 0; i < NP; i++) { const p = PAR[i]; const k = (t - p.s) / p.d; if (k <= 0 || k >= 1) { PA[i] = 0; continue; }
  p.c.getPoint(k, TMP); PPOS.set([TMP.x, TMP.y, TMP.z], i * 3); const r = rate(p.type, p.s); PA[i] = Math.min(1, k * 8, (1 - k) * 5) * (i % 100 < r * 100 ? 1 : 0); PS[i] = p.sz; }
 PG.attributes.position.needsUpdate = PG.attributes.aA.needsUpdate = PG.attributes.aS.needsUpdate = true; }
// ---------- camera ----------
const CK = [
  [0, [.0, 1.0, 3.6], [0, .92, 0], 32],
  [T(4.6), [.4, 1.0, 3.1], [0, .9, 0], 32],
  [T(5.6), [.35, 1.0, 1.75], [0, .95, .02], 32],
  [T(8.6), [.3, 1.0, 1.7], [0, .95, .02], 32],
  [T(9.8), [-.5, 1.05, 2.0], [0, .98, 0], 32],
  [T(12.3), [-.5, 1.05, 2.0], [0, .98, 0], 32],
  [T(13.2), [.0, 1.05, 3.7], [0, .95, 0], 32],
  [T(22.4), [.3, 1.05, 3.5], [0, .95, 0], 32],
  [T(23.4), [.3, 1.05, 1.6], [0, 1.0, .03], 32],
  [T(26.4), [.3, 1.03, 1.55], [0, 1.0, .03], 32],
  [T(27.4), [.75, .9, 2.4], [0, .8, 0], 32],
  [T(31.9), [.7, .9, 2.3], [0, .8, 0], 32],
  [T(32.8), [-.6, 1.05, 3.2], [0, .95, 0], 32],
  [T(39.2), [-.5, 1.05, 3.1], [0, .95, 0], 32],
  [DUR, [0, 1.05, 3.8], [0, 1.0, 0], 32],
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
function scale(x, y, a, tilt) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.strokeStyle = '#f4f7fb'; g.fillStyle = '#f4f7fb'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 170); g.moveTo(-90, 170); g.lineTo(90, 170); g.stroke(); g.rotate(tilt); g.beginPath(); g.moveTo(-260, 0); g.lineTo(260, 0); g.stroke();
  for (const [sx, col, l] of [[-230, COP, '🍽️ comes'], [230, GRN, '🔥 gastas']]) { g.save(); g.translate(sx, 0); g.rotate(-tilt); g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, 90); g.moveTo(0, 0); g.lineTo(70, 90); g.stroke(); g.fillStyle = col; g.beginPath(); g.ellipse(0, 95, 90, 16, 0, 0, 7); g.fill();
    g.font = '700 40px Inter'; g.textAlign = 'center'; g.fillStyle = '#f4f7fb'; g.fillText(l, 0, 160); g.restore(); }
  g.restore(); }
function battery(x, y, a, k) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#f4f7fb'; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 150, y - 60, 280, 120, 18); g.stroke(); g.fillStyle = '#f4f7fb'; g.fillRect(x + 134, y - 22, 18, 44);
  const col = k > .5 ? GRN : k > .25 ? YEL : RED; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.roundRect(x - 138, y - 48, 256 * k, 96, 10); g.fill(); g.restore(); }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  const running = 1 - win(t, T(8.7), T(12.4), .4) - .55 * win(t, T(26.5), T(32.0), .4), hz = 1.45 - .4 * win(t, T(26.5), T(32.0), .4);
  BODY.position.y = .012 * Math.abs(Math.sin(t * Math.PI * hz)) * Math.max(0, running); BODY.rotation.z = .006 * Math.sin(t * Math.PI * hz) * running;
  // fuel use: fat vs sugar
  const fatR = (s) => .35 + .55 * win(s, T(4.9), T(8.7), .5) - .25 * win(s, T(8.7), T(12.4), .4) - .2 * win(s, T(26.5), T(32), .5);
  const sugR = (s) => .4 - .3 * win(s, T(4.9), T(8.7), .5) + .5 * win(s, T(8.7), T(12.4), .4) - .25 * win(s, T(26.5), T(32), .5);
  setPts(t, (ty, s) => Math.max(0, Math.min(1, ty ? sugR(s) : fatR(s))));
  setFat(1 - .12 * ss(T(12.6), T(22.3), t), .5 * win(t, T(4.9), T(8.7), .4) + .4 * win(t, T(20.9), T(22.4), .3));
  MAT.liver.emissive = MAT.liver.emissive || new THREE.Color(); MAT.liver.emissive.set(0x40a0ff); MAT.liver.emissiveIntensity = .5 * win(t, T(8.7), T(12.4), .4);
  legMat.emissiveIntensity = .03 + .1 * Math.max(0, running) * (.7 + .3 * Math.sin(t * 6));
  MAT.gut.opacity = .35; MAT.gut.depthWrite = false;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.35), .12); txt('ENTRENAR EN AYUNAS', W / 2, y0 - 50, 74, { a, fill: COP, glow: 8 }); txt('NO TE HACE PERDER', W / 2, y0 + 35, 64, { a: a * ss(T(.9), T(1.1), t) }); txt('MÁS GRASA', W / 2, y0 + 115, 92, { a: a * ss(T(1.6), T(1.8), t), fill: YEL, glow: 10 }); }
  { const a = win(t, T(2.4), T(4.6), .15); txt('aunque durante el entreno', W / 2, y0 - 20, 50, { a, weight: 700, font: 'Inter' }); txt('SÍ QUEMES MÁS', W / 2, y0 + 60, 86, { a: a * ss(T(3.5), T(3.7), t), fill: GRN, glow: 8 }); }
  { const a = win(t, T(4.9), T(8.6), .15); txt('SIN DESAYUNAR', W / 2, y0 - 40, 80, { a, fill: COP }); txt('tu cuerpo tira más de grasa', W / 2, y0 + 45, 48, { a: a * ss(T(6.4), T(6.7), t), weight: 700, font: 'Inter' });
    box(110, 1380, 860, 290, a); bar(170, 1480, 740, a, .45 + .4 * ss(T(6.8), T(7.8), t), YEL, '🧈 grasa', ''); bar(170, 1600, 740, a, .45 - .25 * ss(T(6.8), T(7.8), t), CY, '🍬 azúcar', ''); }
  { const a = win(t, T(8.7), T(12.4), .15); txt('PERO LUEGO', W / 2, y0 - 40, 70, { a }); txt('COMPENSA', W / 2, y0 + 45, 100, { a, fill: RED, glow: 10 }); txt('el resto del día: + azúcar, − grasa', W / 2, y0 + 135, 42, { a: a * ss(T(9.9), T(10.2), t), weight: 700, font: 'Inter' });
    box(110, 1380, 860, 290, a); bar(170, 1480, 740, a, .85 - .5 * ss(T(10.6), T(11.8), t), YEL, '🧈 grasa', ''); bar(170, 1600, 740, a, .2 + .55 * ss(T(10.6), T(11.8), t), CY, '🍬 azúcar', ''); }
  { const a = win(t, T(12.6), T(20.85), .15); txt('2014 · NUEVA YORK', W / 2, y0 - 50, 72, { a, fill: COP }); txt('mismo cardio, misma dieta', W / 2, y0 + 35, 50, { a: a * ss(T(15.4), T(15.7), t), weight: 700, font: 'Inter' }); txt('4 SEMANAS', W / 2, y0 + 115, 70, { a: a * ss(T(17.3), T(17.6), t), fill: YEL });
    const b = a * ss(T(14.6), T(14.9), t); box(90, 1330, 900, 360, b); txt('🌅', 300, 1470, 120, { a: b * ss(T(18.6), T(18.9), t) }); txt('en ayunas', 300, 1600, 44, { a: b * ss(T(18.6), T(18.9), t), weight: 700, font: 'Inter' }); txt('🍳', 780, 1470, 120, { a: b * ss(T(19.5), T(19.8), t) }); txt('después de comer', 780, 1600, 44, { a: b * ss(T(19.5), T(19.8), t), weight: 700, font: 'Inter' }); txt('VS', W / 2, 1490, 60, { a: b, fill: COP }); }
  { const a = win(t, T(20.9), T(22.5), .12); txt('¿LA GRASA PERDIDA?', W / 2, y0 - 30, 70, { a }); txt('LA MISMA', W / 2, y0 + 65, 110, { a: a * ss(T(21.9), T(22.1), t), fill: GRN, glow: 10 });
    box(110, 1380, 860, 290, a); const k = .62 * ss(T(21.2), T(22.0), t); bar(170, 1480, 740, a, k, YEL, '🌅 ayunas', ''); bar(170, 1600, 740, a, k, YEL, '🍳 comido', ''); }
  { const a = win(t, T(22.6), T(26.4), .15); txt('LO QUE MANDA ES', W / 2, y0 - 40, 64, { a }); txt('EL BALANCE DEL DÍA', W / 2, y0 + 45, 78, { a, fill: COP, glow: 8 });
    box(110, 1270, 860, 420, a); scale(W / 2, 1360, a * ss(T(24.8), T(25.1), t), .12 * Math.sin(t * 2.2) * (1 - ss(T(25.6), T(26.2), t))); }
  { const a = win(t, T(26.5), T(32.0), .15); txt('Y EN AYUNAS', W / 2, y0 - 40, 70, { a }); txt('MUCHOS RINDEN PEOR', W / 2, y0 + 45, 74, { a: a * ss(T(27.8), T(28.1), t), fill: RED, glow: 8 }); txt('si vas flojo, gastas menos', W / 2, y0 + 130, 48, { a: a * ss(T(30.5), T(30.8), t), weight: 700, font: 'Inter' });
    box(W / 2 - 260, 1380, 520, 260, a); battery(W / 2, 1510, a, 1 - .78 * ss(T(28.0), T(30.4), t)); }
  { const a = win(t, T(32.3), T(39.0), .15); txt('¿ENTONCES?', W / 2, y0 - 40, 70, { a, fill: COP }); txt('entrena cuando mejor te siente', W / 2, y0 + 40, 50, { a: a * ss(T(33.2), T(33.5), t), weight: 700, font: 'Inter' }); box(90, 1330, 900, 330, a);
    check(160, 1420, 'Te gusta en ayunas → adelante', a * ss(T(34.9), T(35.2), t), GRN, 42); check(160, 1540, 'Te mareas → come algo antes 🍌', a * ss(T(36.6), T(36.9), t), COP, 42); }
  { const a = win(t, T(39.3), T(41.9), .15); txt('¿TÚ ENTRENAS', W / 2, y0 - 40, 84, { a }); txt('EN AYUNAS O DESAYUNADO?', W / 2, y0 + 50, 62, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(41.2), T(41.5), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(42.2), T(42.7), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(43.1), T(43.4), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
