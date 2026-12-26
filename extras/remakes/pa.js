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


// ---------- pasos assets ----------
const T = x => x + OFF, DUR = 1590 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .68;
const FU = { uT: { value: 0 } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: FU,
  vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ float r = length(vU); float lane = smoothstep(.012,.0,abs(abs(vU.x)-.45)); float a = (lane*.6 + .25*smoothstep(.02,0.,abs(fract(vU.y*1.5+uT)-.5)-.48))*smoothstep(2.6,.4,r); gl_FragColor = vec4(vec3(.9,.6,.4), a*.5); }' }));
floor.rotation.x = -Math.PI / 2; floor.position.y = .002; scene.add(floor); GL.push(floor);
const legM = {}; for (const s of ['L', 'R']) { let gq = await load('legs' + s); gq.deleteAttribute('normal'); gq = mergeVertices(gq, 1e-5); gq.computeVertexNormals(); legM[s] = wet(0xa82a26, { emissive: 0xff5020, emissiveIntensity: 0 }); BODY.add(new THREE.Mesh(gq, legM[s])); }
// step rings on the floor
const ringMat = s => new THREE.MeshBasicMaterial({ color: 0xe3a372, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const rings = ['L', 'R'].map((s, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(.04, .05, 48), ringMat()); m.rotation.x = -Math.PI / 2; m.position.set(i ? -.08 : .08, .004, .03); scene.add(m); return m; });
// ---------- camera ----------
const CK = [
  [0, [.0, 1.0, 3.7], [0, .92, 0], 32],
  [T(2.6), [.3, .95, 3.2], [0, .88, 0], 32],
  [T(4.4), [.9, .8, 2.6], [0, .78, 0], 32],
  [T(12.6), [.7, .8, 2.4], [0, .78, 0], 32],
  [T(13.6), [-.6, 1.0, 3.0], [0, .9, 0], 32],
  [T(20.8), [-.4, 1.0, 3.2], [0, .9, 0], 32],
  [T(22.0), [.25, 1.32, 1.05], [.02, 1.3, 0], 30],
  [T(25.8), [.3, 1.32, 1.1], [.02, 1.3, 0], 30],
  [T(26.8), [.0, 1.0, 3.7], [0, .92, 0], 32],
  [T(37.6), [.3, 1.0, 3.5], [0, .92, 0], 32],
  [T(38.6), [.8, .55, 1.7], [0, .5, 0], 32],
  [T(43.3), [.75, .55, 1.65], [0, .5, 0], 32],
  [T(44.3), [-.9, .95, 2.6], [0, .85, 0], 32],
  [T(47.0), [-.7, .98, 2.8], [0, .88, 0], 32],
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
const nf = n => Math.round(n).toLocaleString('es-ES').replace(/,/g, '.').replace(/(\d)(?=(\d{3})+$)/g, '$1.');
function ring(x, y, r, a, k, label, sub) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 26; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = GRN; g.shadowColor = GRN; g.shadowBlur = 18; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * k); g.stroke(); g.restore(); txt(label, x, y - 10, 70, { a }); txt(sub, x, y + 55, 34, { a, weight: 600, font: 'Inter' }); }
function mgraph(x, y, w, h, a, k, mk) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
  g.font = '600 30px Inter'; g.fillStyle = 'rgba(230,240,250,.85)'; g.textAlign = 'center'; [2000, 4000, 6000, 8000, 10000].forEach(s => g.fillText(nf(s), x + (s - 2000) / 8000 * w, y + h + 42));
  g.save(); g.translate(x - 30, y + h / 2); g.rotate(-Math.PI / 2); g.fillText('riesgo de muerte', 0, 0); g.restore();
  const f = s => s < 7500 ? .9 - .62 * (1 - Math.exp(-(s - 2000) / 1800)) / (1 - Math.exp(-5500 / 1800)) : .28;
  g.strokeStyle = RED; g.lineWidth = 9; g.shadowColor = RED; g.shadowBlur = 14; g.beginPath(); for (let i = 0; i <= 200 * k; i++) { const s = 2000 + i / 200 * 8000; const yy = y + h - f(s) * h; i ? g.lineTo(x + (s - 2000) / 8000 * w, yy) : g.moveTo(x, yy); } g.stroke();
  for (const [s, al, col] of mk) { if (al <= .01) continue; const px = x + (s - 2000) / 8000 * w, py = y + h - f(s) * h; g.globalAlpha = a * al; g.fillStyle = col; g.shadowColor = col; g.beginPath(); g.arc(px, py, 16, 0, 7); g.fill(); g.font = '800 36px Montserrat'; g.fillText(nf(s), px, py - 34); }
  g.restore(); }
function range(x, y, w, a, k0, k1, col, label) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x, y, w, 50, 25); g.fill(); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.roundRect(x + w * k0, y, w * (k1 - k0), 50, 25); g.fill(); g.restore(); txt(label, x, y - 36, 38, { a, align: 'left', weight: 700, font: 'Inter' }); }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  const fast = ss(T(44.6), T(45.4), t) * (1 - ss(T(47.0), T(47.6), t)); const hz = .95 + .45 * fast;
  // integrated walking phase so speed changes do not jump
  const ph = t * .95 + .45 * Math.max(0, Math.min(t, T(47.3)) - T(45.0)); const ang = ph * Math.PI;
  BODY.position.y = .007 * Math.abs(Math.sin(ang)); BODY.rotation.y = .03 * Math.sin(ang); FU.uT.value = ph * .9;
  const sL = Math.max(0, Math.sin(ang)), sR = Math.max(0, -Math.sin(ang)); legM.L.emissiveIntensity = .05 + .5 * sL * sL; legM.R.emissiveIntensity = .05 + .5 * sR * sR;
  rings.forEach((r, i) => { const p = ((ph + (i ? .5 : 0)) % 1); r.scale.setScalar(1 + p * 2.2); r.material.opacity = .7 * (1 - p); });
  const beat = (t * (1.15 + .4 * fast)) % 1; const hb = 1 + .05 * Math.exp(-beat * 10) + .03 * Math.exp(-Math.max(0, beat - .25) * 10) * (beat > .25);
  M.heart.scale.setScalar(hb); MAT.heart.emissiveIntensity = .1 + .5 * win(t, T(21.0), T(34.0), .5) * Math.exp(-beat * 6);
  const inside = 1 - win(t, T(21.5), T(26.2), .5); MAT.bone.opacity = .15 + .8 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.6), .12); txt('LOS 10.000 PASOS', W / 2, y0 - 50, 92, { a, fill: GRN, glow: 10 }); txt('NO SALEN DE', W / 2, y0 + 40, 64, { a: a * ss(T(1.0), T(1.2), t) }); txt('NINGÚN ESTUDIO', W / 2, y0 + 115, 74, { a: a * ss(T(1.7), T(1.9), t), fill: COP }); }
  { const a = win(t, T(2.7), T(4.4), .12); txt('SALEN DE', W / 2, y0 - 20, 76, { a }); txt('UN ANUNCIO', W / 2, y0 + 75, 110, { a: a * ss(T(3.3), T(3.5), t), fill: RED, glow: 10 }); txt('📺', W / 2, 1460, 170, { a: a * ss(T(3.3), T(3.5), t) }); }
  { const a = win(t, T(4.5), T(8.35), .15); txt('JAPÓN, 1965', W / 2, y0 - 40, 96, { a, fill: COP, glow: 8 }); txt('después de los Juegos de Tokio', W / 2, y0 + 50, 48, { a: a * ss(T(6.9), T(7.2), t), weight: 700, font: 'Inter' }); txt('🗾', W / 2, 1460, 170, { a }); }
  { const a = win(t, T(8.4), T(12.6), .15); txt('UN PODÓMETRO', W / 2, y0 - 50, 76, { a }); txt('MANPO-KEI', W / 2, y0 + 40, 96, { a: a * ss(T(9.8), T(10.1), t), fill: COP, glow: 8 }); txt('= medidor de 10.000 pasos', W / 2, y0 + 125, 50, { a: a * ss(T(11.0), T(11.3), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(9.6), T(9.9), t); box(W / 2 - 300, 1330, 600, 340, b); txt('万歩計', W / 2, 1500, 150, { a: b, font: 'WenQuanYi Zen Hei', weight: 400, fill: '#f4f7fb' }); }
  { const a = win(t, T(12.7), T(16.8), .15); txt('UN NÚMERO REDONDO', W / 2, y0 - 40, 70, { a }); txt('y el símbolo del 10.000…', W / 2, y0 + 45, 52, { a: a * ss(T(14.1), T(14.4), t), weight: 700, font: 'Inter' }); txt('PARECE UNA PERSONA CAMINANDO', W / 2, y0 + 125, 48, { a: a * ss(T(15.4), T(15.7), t), fill: GRN, glow: 6 });
    const b = a * ss(T(14.2), T(14.5), t); box(W / 2 - 230, 1280, 460, 420, b); txt('万', W / 2, 1490, 300, { a: b, font: 'WenQuanYi Zen Hei', weight: 400, fill: COP, glow: 14 }); txt('🚶', W / 2 + 170, 1630, 90, { a: b * ss(T(15.7), T(16.0), t) }); }
  { const a = win(t, T(16.9), T(20.9), .15); txt('60 AÑOS DESPUÉS', W / 2, y0 - 40, 80, { a, fill: COP }); txt('tu reloj todavía te lo pide ⌚', W / 2, y0 + 50, 50, { a: a * ss(T(19.4), T(19.7), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(17.4), T(17.7), t); const k = ss(T(17.6), T(20.3), t); box(W / 2 - 260, 1260, 520, 460, b); ring(W / 2, 1490, 170, b, .25 + .75 * k, nf(2500 + 7500 * k), 'de 10.000 pasos'); }
  { const a = win(t, T(21.0), T(26.0), .15); txt('¿Y QUÉ DICE LA CIENCIA?', W / 2, y0 - 50, 62, { a }); txt('2019 · HARVARD', W / 2, y0 + 35, 84, { a: a * ss(T(22.4), T(22.7), t), fill: COP, glow: 8 }); txt('+16.000 mujeres mayores', W / 2, y0 + 120, 52, { a: a * ss(T(24.5), T(24.8), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(26.2), T(34.0), .15); const t1 = ss(T(26.6), T(27.2), t), t2 = ss(T(29.7), T(30.1), t), t3 = ss(T(31.5), T(31.9), t);
    txt(t < T(30.9) ? 'CON 4.400 PASOS' : 'A PARTIR DE 7.500', W / 2, y0 - 40, 80, { a, fill: t < T(30.9) ? GRN : COP, glow: 8 }); txt(t < T(30.9) ? 'vivían más que con 2.700' : 'el beneficio deja de subir', W / 2, y0 + 50, 52, { a: a * (t < T(30.9) ? ss(T(28.4), T(28.7), t) : ss(T(32.6), T(32.9), t)), weight: 700, font: 'Inter' });
    box(70, 1150, 940, 590, a); mgraph(170, 1240, 780, 380, a, ss(T(26.3), T(27.4), t) * .55 + ss(T(31.0), T(32.0), t) * .45, [[4400, t1, GRN], [2700, t2, RED], [7500, t3, COP]]); }
  { const a = win(t, T(34.1), T(37.7), .15); txt('2022', W / 2, y0 - 50, 96, { a, fill: COP, glow: 8 }); txt('15 estudios · casi 50.000 personas', W / 2, y0 + 45, 50, { a: a * ss(T(35.2), T(35.5), t), weight: 700, font: 'Inter' }); txt('📊', W / 2, 1460, 170, { a }); }
  { const a = win(t, T(37.8), T(43.35), .15); txt('PUNTO ÓPTIMO', W / 2, y0 - 40, 96, { a, fill: GRN, glow: 10 }); box(90, 1300, 900, 400, a); const s = n => (n - 2000) / 10000;
    range(150, 1420, 780, a * ss(T(38.7), T(39.0), t), s(6000), s(8000), COP, 'más de 60 años: 6.000–8.000'); range(150, 1590, 780, a * ss(T(41.3), T(41.6), t), s(8000), s(10000), GRN, 'más jóvenes: 8.000–10.000'); }
  { const a = win(t, T(43.5), T(46.8), .15); txt('Y NO SOLO CUENTAN', W / 2, y0 - 40, 70, { a }); txt('LOS PASOS', W / 2, y0 + 45, 92, { a, fill: COP }); txt('⚡ caminar a buen ritmo suma más', W / 2, y0 + 135, 48, { a: a * ss(T(44.9), T(45.2), t), weight: 700, font: 'Inter', fill: GRN }); }
  { const a = win(t, T(47.1), T(49.3), .15); txt('¿CUÁNTOS PASOS', W / 2, y0 - 40, 84, { a }); txt('DAS TÚ AL DÍA?', W / 2, y0 + 50, 84, { a, fill: GRN, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(48.7), T(49.0), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(49.5), T(50.0), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(50.4), T(50.7), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
