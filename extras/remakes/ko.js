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
const HU = { uR: { value: new THREE.Matrix3() }, uP: { value: new THREE.Vector3(0, 1.5, -.035) }, uY0: { value: 1.44 }, uY1: { value: 1.545 } };
const HEADV = `uniform mat3 uR; uniform vec3 uP; uniform float uY0; uniform float uY1;
vec3 hpos(vec3 p){ float w = smoothstep(uY0, uY1, p.y); return mix(p, uR*(p-uP)+uP, w); }
vec3 hnor(vec3 p, vec3 n){ float w = smoothstep(uY0, uY1, p.y); return normalize(mix(n, uR*n, w)); }
`;
function headify(m, U = HU) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEADV).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = hnor(position, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hpos(position);'); }; m.needsUpdate = true; return m; }
const glassMat = side => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side,
  uniforms: { ...HU, uRim: { value: new THREE.Color(0x9fe3ff) }, uBody: { value: new THREE.Color(0x3b7fb0) }, uA: { value: 1 }, uBack: { value: side === THREE.BackSide ? 1 : 0 } },
  vertexShader: HEADV + `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(hpos(position),1.); vN = normalize(mat3(modelMatrix)*hnor(position, normal)); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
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

const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .4, .5, .85); composer.addPass(bloom);
composer.addPass(new OutputPass());


// ---------- KO assets ----------
const T = x => x + OFF, DUR = 1416 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .72;
for (const k of Object.keys(MAT)) if (k !== 'brain') headify(MAT[k]);
for (const k of ['lungL', 'lungR']) headify(M[k].material);
// brain: own rotation (lags behind the skull)
const BU = { uR: { value: new THREE.Matrix3() }, uP: HU.uP, uY0: { value: -10 }, uY1: { value: -9 } };
M.brain.material = headify(wet(0xe7b2a4, { roughness: .45, emissive: 0xff3040, emissiveIntensity: .05 }), BU);
let NG = await load('neck'); NG.deleteAttribute('normal'); NG = mergeVertices(NG, 1e-5); NG.computeVertexNormals();
const neckMat = headify(wet(0xa82c28, { emissive: 0x30ff80, emissiveIntensity: 0, transparent: true, opacity: 0 })); const neck = new THREE.Mesh(NG, neckMat); BODY.add(neck);
// brainstem "switch" glow
const SW = new THREE.Vector3(0, 1.555, -.03);
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const swSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x60ff90, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, opacity: 0 })); swSprite.scale.setScalar(.05); swSprite.renderOrder = 9; BODY.add(swSprite);
const hitSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb070, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, opacity: 0 })); hitSprite.renderOrder = 9; BODY.add(hitSprite);
const CHIN = new THREE.Vector3(0, 1.475, .075), BROW = new THREE.Vector3(0, 1.64, .1);
// head motion: sum of damped impulses
const HITS = [[9.0, .62, 1], [11.75, .14, 1], [16.0, .7, 1], [31.0, .2, 1]].map(([s, a, d]) => [T(s), a, d]);
function headYaw(t) { let y = 0; for (const [s, a] of HITS) if (t > s) { const u = t - s; y += a * Math.sin(u * 7) * Math.exp(-u * 3.2); } return y; }
function brainLag(t) { let y = 0; for (const [s, a] of HITS) if (t > s + .06) { const u = t - s - .06; y += a * .8 * Math.sin(u * 7) * Math.exp(-u * 2.6); } return y; }
const DUMMY = new THREE.Object3D(); const RM = new THREE.Matrix4();
const rot3 = (yaw, pitch, roll) => { DUMMY.rotation.set(pitch, yaw, roll, 'YXZ'); DUMMY.updateMatrix(); return new THREE.Matrix3().setFromMatrix4(DUMMY.matrix); };
// ---------- camera ----------
const CK = [
  [0, [.35, 1.58, .62], [0, 1.56, .02], 30],
  [T(3.2), [.3, 1.56, .55], [0, 1.53, .03], 30],
  [T(5.0), [.55, 1.52, .25], [0, 1.53, .0], 30],
  [T(8.0), [.55, 1.52, .25], [0, 1.53, .0], 30],
  [T(8.8), [.0, 1.75, .75], [0, 1.56, .0], 30],
  [T(12.3), [.0, 1.75, .75], [0, 1.56, .0], 30],
  [T(13.0), [.38, 1.62, .42], [0, 1.6, -.01], 28],
  [T(18.2), [.4, 1.63, .45], [0, 1.6, -.01], 28],
  [T(19.0), [.42, 1.57, .02], [0, 1.565, -.03], 28],
  [T(23.8), [.42, 1.57, .02], [0, 1.565, -.03], 28],
  [T(24.4), [1.0, 1.35, 2.1], [0, .55, -.35], 38],
  [T(27.9), [1.05, 1.3, 2.0], [0, .5, -.4], 38],
  [T(28.7), [.5, 1.5, .55], [0, 1.47, 0], 32],
  [T(33.8), [.55, 1.5, .5], [0, 1.47, 0], 32],
  [T(34.6), [.0, 1.4, 1.5], [0, 1.35, 0], 32],
  [T(35.8), [.0, 1.4, 1.5], [0, 1.35, 0], 32],
  [T(36.6), [.32, 1.64, .45], [0, 1.61, 0], 30],
  [T(40.4), [.3, 1.64, .48], [0, 1.61, 0], 30],
  [T(41.4), [-.4, 1.1, 3.0], [0, 1.0, 0], 32],
  [DUR, [0, 1.05, 3.8], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
function camAt(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t); const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .01; p.y += Math.sin(t * .27) * .005; camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q); }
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
function lever(a) { if (a <= .01) return; const [x0, y0] = proj(CHIN.clone().applyMatrix4(BODY.matrixWorld)), [x1, y1] = proj(HU.uP.value.clone().applyMatrix4(BODY.matrixWorld)); g.save(); g.globalAlpha = a; g.strokeStyle = COP; g.lineWidth = 10; g.shadowColor = COP; g.shadowBlur = 16; g.setLineDash([22, 14]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); g.fillStyle = COP; g.beginPath(); g.arc(x1, y1, 16, 0, 7); g.fill(); g.beginPath(); g.arc(x0, y0, 12, 0, 7); g.fill();
  g.lineWidth = 7; g.beginPath(); g.arc(x1, y1, Math.hypot(x0 - x1, y0 - y1) * 1.05, Math.atan2(y0 - y1, x0 - x1) - .6, Math.atan2(y0 - y1, x0 - x1) + .6); g.stroke(); g.restore(); }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  const tuck = win(t, T(29.3), T(34.2), .4) * .22; const neckK = 1 - .65 * win(t, T(30.4), T(34.2), .3);
  const yaw = headYaw(t) * neckK, bl = brainLag(t) * neckK;
  HU.uR.value.copy(rot3(yaw, tuck, yaw * .25)); BU.uR.value.copy(rot3(yaw - bl * .35 * win(t, T(12.5), T(18.3), .3) - bl * .12, tuck, yaw * .25));
  // fall like a plank
  const fall = ss(T(24.6), T(25.5), t) * (1 - ss(T(27.95), T(28.6), t)); BODY.rotation.x = -1.48 * (fall * fall); BODY.position.z = -.05 * fall; BODY.updateMatrixWorld();
  for (const L of [M.lungL, M.lungR]) L.material.opacity = .25;
  // brain visibility
  const brainF = win(t, T(12.5), T(23.9), .5) + win(t, T(36.1), T(40.2), .4);
  MAT.bone.opacity = .42 - .3 * Math.min(1, brainF); MAT.bone.depthWrite = false;
  M.brain.material.emissiveIntensity = .05 + .6 * win(t, T(16.0), T(18.2), .3) * Math.abs(bl) * 3 + .5 * win(t, T(36.8), T(40.2), .4) * (.7 + .3 * Math.sin(t * 5));
  const on = win(t, T(19.0), T(22.4), .3), off = ss(T(22.3), T(22.6), t) * (1 - ss(T(23.8), T(24.4), t));
  swSprite.position.copy(SW).sub(HU.uP.value).applyMatrix3(BU.uR.value).add(HU.uP.value); swSprite.material.opacity = on * (.7 + .3 * Math.sin(t * 9)); swSprite.material.color.set(0x60ff90); swSprite.scale.setScalar(.05 + .03 * win(t, T(18.6), T(19.6), .3));
  let hitA = 0, hitP = CHIN; for (const [s] of HITS) { const u = t - s + .05; if (u > 0 && u < .5) { hitA = Math.max(hitA, (1 - u / .5)); hitP = s === T(11.75) ? BROW : CHIN; } }
  hitSprite.position.copy(hitP).sub(HU.uP.value).applyMatrix3(HU.uR.value).add(HU.uP.value); hitSprite.material.opacity = hitA; hitSprite.scale.setScalar(.03 + .12 * (1 - hitA));
  neckMat.opacity = win(t, T(29.4), T(35.8), .4); neck.visible = neckMat.opacity > .01; neckMat.emissiveIntensity = .25 * neckMat.opacity;
  BGU.uRed.value = .5 * win(t, T(36.8), T(40.2), .4);
  renderer.toneMappingExposure = 1.05 * (1 - .55 * off);
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(3.25), .12); txt('PARA DEJAR KO', W / 2, y0 - 50, 96, { a, fill: COP, glow: 8 }); txt('NO HACE FALTA', W / 2, y0 + 40, 64, { a: a * ss(T(1.6), T(1.8), t) }); txt('EL GOLPE MÁS FUERTE', W / 2, y0 + 115, 66, { a: a * ss(T(2.2), T(2.4), t), fill: RED }); }
  { const a = win(t, T(3.3), T(5.95), .12); txt('HACE FALTA EL SITIO JUSTO:', W / 2, y0 - 20, 54, { a }); txt('LA BARBILLA', W / 2, y0 + 70, 110, { a: a * ss(T(4.9), T(5.1), t), fill: COP, glow: 12 }); point(CHIN.clone().applyMatrix4(BODY.matrixWorld), a * ss(T(4.9), T(5.1), t), RED, 46); }
  { const a = win(t, T(6.0), T(8.05), .12); txt('LA MANDÍBULA', W / 2, y0 - 30, 80, { a }); txt('= UNA PALANCA', W / 2, y0 + 60, 90, { a: a * ss(T(7.2), T(7.4), t), fill: COP, glow: 8 }); lever(a * ss(T(6.4), T(6.8), t)); }
  { const a = win(t, T(8.1), T(12.4), .15); txt('GOLPE EN LA PUNTA', W / 2, y0 - 40, 74, { a, fill: COP }); txt('LA CABEZA GIRA DE GOLPE', W / 2, y0 + 45, 58, { a: a * ss(T(9.2), T(9.4), t) });
    box(110, 1400, 860, 280, a * ss(T(9.6), T(9.9), t)); bar(170, 1500, 740, a * ss(T(9.6), T(9.9), t), .9 * ss(T(9.6), T(10.4), t), RED, '🥊 barbilla', 'muchísimo más'); bar(170, 1620, 740, a * ss(T(11.6), T(11.9), t), .15 * ss(T(11.7), T(12.2), t), CY, '🥊 frente', ''); }
  { const a = win(t, T(12.5), T(15.5), .12); txt('EL CEREBRO', W / 2, y0 - 40, 96, { a, fill: '#ffb3a8', glow: 8 }); txt('NO VA ATORNILLADO', W / 2, y0 + 45, 66, { a: a * ss(T(13.0), T(13.2), t) }); txt('flota dentro del cráneo', W / 2, y0 + 125, 52, { a: a * ss(T(14.1), T(14.4), t), weight: 700, font: 'Inter', fill: CY }); }
  { const a = win(t, T(15.6), T(18.2), .12); txt('AL GIRAR TAN RÁPIDO', W / 2, y0 - 30, 66, { a }); txt('SE RETUERCE Y SE ESTIRA', W / 2, y0 + 55, 64, { a: a * ss(T(16.7), T(16.9), t), fill: RED, glow: 8 }); }
  { const a = win(t, T(18.3), T(22.25), .12); txt('EL TIRÓN LLEGA', W / 2, y0 - 50, 66, { a }); txt('A LA BASE DEL CEREBRO', W / 2, y0 + 30, 66, { a, fill: COP }); txt('el interruptor que te mantiene despierto', W / 2, y0 + 110, 40, { a: a * ss(T(20.1), T(20.4), t), weight: 700, font: 'Inter', fill: GRN });
    const b = a * ss(T(20.4), T(20.7), t); box(W / 2 - 280, 1350, 560, 320, b); sw(W / 2 - 120, 1510, b, false); txt('DESPIERTO', W / 2 + 100, 1510, 52, { a: b, fill: GRN }); }
  { const a = win(t, T(22.3), T(24.0), .1); txt('SE APAGA', W / 2, y0 - 20, 110, { a, fill: RED, glow: 12 }); txt('y caes', W / 2, y0 + 75, 66, { a: a * ss(T(22.7), T(22.9), t), weight: 700, font: 'Inter' });
    box(W / 2 - 280, 1350, 560, 320, a); sw(W / 2 - 120, 1510, a, true); txt('APAGADO', W / 2 + 100, 1510, 52, { a, fill: RED }); }
  { const a = win(t, T(24.1), T(27.95), .15); txt('CAE RÍGIDO', W / 2, y0 - 40, 100, { a, fill: COP, glow: 8 }); txt('como un tablón', W / 2, y0 + 50, 60, { a: a * ss(T(26.0), T(26.2), t), weight: 700, font: 'Inter' }); txt('aunque el golpe pareciera flojo', W / 2, y0 + 130, 46, { a: a * ss(T(26.8), T(27.1), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(28.0), T(34.0), .15); txt('¿LA DEFENSA?', W / 2, y0 - 40, 80, { a, fill: COP }); box(90, 1360, 900, 300, a);
    check(160, 1450, 'Barbilla abajo', a * ss(T(29.4), T(29.7), t)); check(160, 1560, 'Cuello fuerte → la cabeza gira menos', a * ss(T(30.5), T(30.8), t), GRN, 40); }
  { const a = win(t, T(34.0), T(35.8), .12); txt('POR ESO LOS BOXEADORES', W / 2, y0 - 30, 60, { a }); txt('LO ENTRENAN TANTO', W / 2, y0 + 55, 76, { a, fill: GRN, glow: 8 }); }
  { const a = win(t, T(36.1), T(40.3), .15); txt('⚠️ CADA KO ES UNA', W / 2, y0 - 40, 64, { a }); txt('CONMOCIÓN CEREBRAL', W / 2, y0 + 45, 74, { a: a * ss(T(37.7), T(37.9), t), fill: RED, glow: 10 }); txt('no se cura con una ducha', W / 2, y0 + 130, 52, { a: a * ss(T(39.1), T(39.4), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(40.9), T(43.2), .15); txt('¿HAS VISTO ALGUNA VEZ', W / 2, y0 - 40, 64, { a }); txt('UN KO EN DIRECTO?', W / 2, y0 + 50, 80, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(42.8), T(43.1), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(43.7), T(44.2), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(44.6), T(44.9), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
