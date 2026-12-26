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


// ---------- digestion assets ----------
const T = x => x + OFF, DUR = 1636 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
const rnd = (() => { let s = 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const ld = async (n, c, o = {}) => { let gq = await load(n); gq.deleteAttribute('normal'); gq = mergeVertices(gq, 1e-5); gq.computeVertexNormals(); const m = new THREE.Mesh(gq, wet(c, o)); BODY.add(m); return m; };
const stom = await ld('stomach', 0xd88870, { emissive: 0xff4030, emissiveIntensity: 0 });
const arms = await ld('arms', 0xa82c28, { emissive: 0x30ff80, emissiveIntensity: 0, transparent: true, opacity: 0 });
// blood to the stomach + bubbles from the mouth
const NP = 2400; const PG = new THREE.BufferGeometry(); const PPOS = new Float32Array(NP * 3), PA = new Float32Array(NP), PC = new Float32Array(NP * 3), PS = new Float32Array(NP);
PG.setAttribute('position', new THREE.BufferAttribute(PPOS, 3)); PG.setAttribute('aA', new THREE.BufferAttribute(PA, 1)); PG.setAttribute('aC', new THREE.BufferAttribute(PC, 3)); PG.setAttribute('aS', new THREE.BufferAttribute(PS, 1));
const pts = new THREE.Points(PG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float aA; attribute vec3 aC; attribute float aS; varying float vA; varying vec3 vC; void main(){ vA=aA; vC=aC; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aS*3200./-mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); float a = smoothstep(.5,.0,r); a=a*a; gl_FragColor = vec4(vC*(1.+1.5*smoothstep(.25,0.,r)), a*vA); }' }));
pts.renderOrder = 5; pts.frustumCulled = false; BODY.add(pts);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z); const PAR = []; const HP = M.heart.position;
for (let i = 0; i < NP; i++) { const r = rnd(); let p;
  if (i < 1600) { const end = V3(.02 + (rnd() - .5) * .07, 1.15 + rnd() * .07, .03 + rnd() * .04); p = { type: 0, s: T(15.0) + rnd() * 6.5, d: 1.2 + rnd() * .4, c: new THREE.CatmullRomCurve3([HP.clone(), V3(.0, 1.2, -.01), V3(.01, 1.15, .0), end]), sz: .008 + rnd() * .004 }; PC.set([1, .25, .22], i * 3); }
  else { const x0 = (rnd() - .5) * .03; p = { type: 1, s: (i < 2000 ? T(26.3) + rnd() * 1.2 : T(-1) + rnd() * 52), d: 2 + rnd() * 1.5, c: new THREE.CatmullRomCurve3([V3(x0, 1.515, .09), V3(x0 + (rnd() - .5) * .06, 1.6, .14), V3(x0 + (rnd() - .5) * .15, 1.9, .2)]), sz: .006 + rnd() * .01 }; PC.set([.6, .85, 1], i * 3); }
  PAR.push(p); }
const TMP = new THREE.Vector3();
function setPts(t) { for (let i = 0; i < NP; i++) { const p = PAR[i]; const k = (t - p.s) / p.d; if (k <= 0 || k >= 1 || (p.type === 1 && i >= 2000 && i % 6)) { PA[i] = 0; continue; }
  p.c.getPoint(k, TMP); PPOS.set([TMP.x, TMP.y, TMP.z], i * 3); PA[i] = Math.min(1, k * 8, (1 - k) * 4) * (p.type ? .6 : .9); PS[i] = p.sz; }
  PG.attributes.position.needsUpdate = PG.attributes.aA.needsUpdate = PG.attributes.aS.needsUpdate = true; }
const MARK = { nuca: V3(0, 1.52, -.075), cara: V3(0, 1.58, .1), mL: V3(.25, .84, .0), mR: V3(-.25, .84, .0) };
// ---------- camera ----------
const CK = [
  [0, [.0, 1.05, 3.6], [0, .97, 0], 32],
  [T(4.6), [.4, 1.05, 3.3], [0, .97, 0], 32],
  [T(8.2), [-.4, 1.05, 3.2], [0, .97, 0], 32],
  [T(15.0), [-.4, 1.05, 3.1], [0, .97, 0], 32],
  [T(15.9), [.35, 1.22, 1.05], [.02, 1.18, .02], 30],
  [T(18.0), [.4, 1.22, 1.1], [.02, 1.18, .02], 30],
  [T(18.9), [.0, 1.2, 1.9], [0, 1.15, 0], 32],
  [T(21.5), [.0, 1.2, 1.85], [0, 1.15, 0], 32],
  [T(22.4), [.7, 1.1, 2.8], [0, 1.0, 0], 32],
  [T(25.6), [.6, 1.3, 1.6], [0, 1.3, 0], 32],
  [T(29.1), [.4, 1.38, 1.1], [0, 1.35, .02], 30],
  [T(30.2), [.18, 1.32, .75], [.02, 1.3, .02], 30],
  [T(33.6), [.2, 1.32, .78], [.02, 1.3, .02], 30],
  [T(34.6), [.0, 1.05, 3.6], [0, .97, 0], 32],
  [T(41.3), [.3, 1.05, 3.4], [0, .97, 0], 32],
  [T(42.4), [.9, 1.25, 2.2], [0, 1.15, 0], 32],
  [T(45.6), [.85, 1.25, 2.1], [0, 1.15, 0], 32],
  [T(46.4), [.3, 1.6, .75], [0, 1.6, 0], 30],
  [T(48.1), [.3, 1.6, .8], [0, 1.6, 0], 30],
  [T(48.9), [-.4, 1.05, 3.2], [0, .97, 0], 32],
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
function ecg(x, y, w, h, a, t, bad) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = bad > .5 ? RED : GRN; g.shadowColor = g.strokeStyle; g.shadowBlur = 14; g.lineWidth = 6; g.beginPath();
  for (let i = 0; i <= 300; i++) { const u = i / 300; const tt = t * 1.0 - (1 - u) * 3; const rate = 1.2 - .7 * bad; const ph = (tt * rate + bad * .35 * Math.sin(tt * 2.3)) % 1; const beat = ph < 0 ? ph + 1 : ph;
    let v = .08 * Math.sin(beat * 6.28) * .2; if (beat > .3 && beat < .34) v = -.25; else if (beat > .34 && beat < .38) v = 1; else if (beat > .38 && beat < .42) v = -.4; else if (beat > .55 && beat < .7) v += .2 * Math.sin((beat - .55) / .15 * Math.PI);
    if (bad > .5 && Math.floor(tt * rate) % 3 === 1) v *= .1; const X = x + u * w, Y = y + h / 2 - v * h * .45; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore(); }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  const cold = ss(T(21.7), T(23.0), t) * (1 - ss(T(35.6), T(36.4), t)) + win(t, T(40.2), T(41.4), .3);
  BGU.uDepth.value = .35 + .55 * cold; BGU.uRed.value = .35 * win(t, T(35.8), T(40.0), .4);
  BODY.position.y = .01 * Math.sin(t * 1.3); BODY.rotation.z = .01 * Math.sin(t * .9);
  setPts(t);
  stom.material.emissiveIntensity = 1.1 * win(t, T(15.1), T(21.5), .4) * (.7 + .3 * Math.sin(t * 4));
  const armA = win(t, T(18.1), T(21.5), .4); arms.material.opacity = armA; arms.visible = armA > .01; arms.material.depthWrite = armA > .95; arms.material.emissiveIntensity = .25 * armA;
  const gasp = win(t, T(26.3), T(29.2), .25); const lsc = 1 + .1 * gasp + .02 * Math.sin(t * 1.6); M.lungL.scale.setScalar(lsc); M.lungR.scale.setScalar(lsc);
  for (const L of [M.lungL, M.lungR]) { L.material.opacity = .4 + .3 * gasp; }
  const bad = win(t, T(30.3), T(33.6), .3); const rate = 1.2 - .7 * bad; const beat = (t * rate) % 1; M.heart.scale.setScalar(1 + .05 * Math.exp(-beat * 9) * (bad > .5 && Math.floor(t * rate) % 3 === 1 ? .1 : 1)); MAT.heart.emissiveIntensity = .1 + .6 * win(t, T(29.3), T(33.6), .3) * Math.exp(-beat * 6);
  const faint = win(t, T(32.7), T(33.8), .3); renderer.toneMappingExposure = 1.05 * (1 - .5 * faint);
  MAT.gut.opacity = .45; MAT.gut.depthWrite = false;
  const inside = 1 - win(t, T(15.3), T(21.5), .5) - win(t, T(25.4), T(33.8), .5) - win(t, T(46.2), T(48.2), .4); MAT.bone.opacity = .12 + .88 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.0), .12); txt('EL CORTE', W / 2, y0 - 50, 110, { a, fill: COP, glow: 10 }); txt('DE DIGESTIÓN', W / 2, y0 + 40, 80, { a: a * ss(T(.4), T(.6), t) }); txt('NO EXISTE', W / 2, y0 + 125, 92, { a: a * ss(T(1.0), T(1.2), t), fill: RED, glow: 10 }); }
  { const a = win(t, T(2.1), T(4.65), .12); txt('LO PELIGROSO DE VERDAD', W / 2, y0 - 20, 60, { a }); txt('TIENE OTRO NOMBRE', W / 2, y0 + 65, 74, { a: a * ss(T(3.6), T(3.8), t), fill: CY, glow: 8 }); }
  { const a = win(t, T(4.8), T(8.2), .12); txt('"ESPERA DOS HORAS', W / 2, y0 - 30, 74, { a }); txt('DESPUÉS DE COMER"', W / 2, y0 + 55, 74, { a: a * ss(T(7.0), T(7.2), t), fill: COP });
    const b = a * ss(T(6.3), T(6.6), t); box(W / 2 - 230, 1330, 460, 380, b); timerC(W / 2, 1520, 140, b, ss(T(6.5), T(7.9), t), '2 h'); }
  { const a = win(t, T(8.3), T(15.0), .15); txt('LA CRUZ ROJA AMERICANA', W / 2, y0 - 50, 60, { a, fill: RED }); txt('revisó los estudios', W / 2, y0 + 30, 52, { a: a * ss(T(10.3), T(10.6), t), weight: 700, font: 'Inter' });
    txt('SIN PRUEBAS', W / 2, y0 + 120, 92, { a: a * ss(T(12.2), T(12.4), t), fill: GRN, glow: 10 }); txt('de que comer antes de nadar cause ahogamientos', W / 2, 1560, 36, { a: a * ss(T(13.0), T(13.3), t), weight: 700, font: 'Inter' }); txt('📚', W / 2, 1420, 150, { a: a * ss(T(10.3), T(10.6), t) }); }
  { const a = win(t, T(15.1), T(21.6), .15); txt('SÍ, LLEGA MÁS SANGRE', W / 2, y0 - 50, 64, { a }); txt('AL ESTÓMAGO', W / 2, y0 + 30, 84, { a: a * ss(T(16.9), T(17.1), t), fill: '#ff7a6a', glow: 8 });
    const b = a * ss(T(18.1), T(18.4), t); txt('pero no tanta como para…', W / 2, y0 + 115, 46, { a: b, weight: 700, font: 'Inter' }); box(90, 1380, 900, 280, b); txt('✕ dejarte sin fuerza en los brazos', 140, 1470, 42, { a: b * ss(T(19.0), T(19.3), t), align: 'left', weight: 700, font: 'Inter' }); txt('✕ desmayarte', 140, 1570, 42, { a: b * ss(T(20.6), T(20.9), t), align: 'left', weight: 700, font: 'Inter' }); }
  { const a = win(t, T(21.7), T(23.7), .12); txt('EL PELIGRO DE VERDAD', W / 2, y0 - 30, 62, { a }); txt('🥶 EL AGUA FRÍA', W / 2, y0 + 60, 96, { a: a * ss(T(22.9), T(23.1), t), fill: CY, glow: 12 }); }
  { const a = win(t, T(23.8), T(29.2), .15); txt('SI TE TIRAS DE GOLPE', W / 2, y0 - 50, 62, { a }); txt('EL FRÍO DISPARA UN REFLEJO', W / 2, y0 + 30, 54, { a: a * ss(T(24.8), T(25.1), t), fill: CY });
    txt('bocanada sin querer', W / 2, y0 + 110, 52, { a: a * ss(T(26.4), T(26.7), t), weight: 700, font: 'Inter', fill: '#ffb3a8' }); txt('bajo el agua → TRAGAS', W / 2, 1600, 60, { a: a * ss(T(28.9), T(29.1), t), fill: RED, glow: 8 }); }
  { const a = win(t, T(29.3), T(33.7), .15); txt('A LA VEZ, EL CORAZÓN', W / 2, y0 - 50, 62, { a }); txt('FRENA O PIERDE EL RITMO', W / 2, y0 + 30, 62, { a: a * ss(T(30.8), T(31.0), t), fill: RED, glow: 8 }); txt('y hay quien se desmaya', W / 2, y0 + 110, 48, { a: a * ss(T(32.7), T(33.0), t), weight: 700, font: 'Inter' });
    box(90, 1380, 900, 280, a); ecg(130, 1400, 820, 240, a, t, ss(T(30.5), T(31.0), t)); }
  { const a = win(t, T(33.8), T(35.7), .12); txt('LOS MÉDICOS LO LLAMAN', W / 2, y0 - 30, 54, { a }); txt('HIDROCUCIÓN', W / 2, y0 + 60, 110, { a: a * ss(T(34.6), T(34.8), t), fill: CY, glow: 14 }); }
  { const a = win(t, T(35.8), T(41.3), .15); txt('EL RIESGO SUBE', W / 2, y0 - 40, 80, { a, fill: COP }); txt('con mucho calor', W / 2, y0 + 45, 56, { a, weight: 700, font: 'Inter' }); box(90, 1360, 900, 320, a);
    [['☀️', 'horas al sol', 37.9], ['🍽️', 'comida', 38.7], ['🍺', 'alcohol', 39.3], ['🧊', 'agua helada', 40.2]].forEach(([e, l, s], i) => { const b = a * ss(T(s), T(s + .3), t); txt(e, 200 + i * 227, 1470, 90, { a: b }); txt(l, 200 + i * 227, 1580, 34, { a: b, weight: 700, font: 'Inter' }); }); }
  { const a = win(t, T(41.5), T(45.7), .15); txt('LA SOLUCIÓN:', W / 2, y0 - 40, 80, { a, fill: GRN, glow: 8 }); txt('entra poco a poco y mójate…', W / 2, y0 + 45, 50, { a: a * ss(T(42.3), T(42.6), t), weight: 700, font: 'Inter' });
    [['nuca', 43.9], ['cara', 44.5], ['mL', 45.0], ['mR', 45.0]].forEach(([k, s]) => point(MARK[k].clone().applyMatrix4(BODY.matrixWorld), a * ss(T(s), T(s + .25), t), CY, 30));
    box(90, 1460, 900, 180, a * ss(T(43.6), T(43.9), t)); txt('💧 nuca · cara · muñecas', W / 2, 1550, 56, { a: a * ss(T(43.8), T(44.1), t), fill: CY }); }
  { const a = win(t, T(45.8), T(48.1), .12); txt('SI TE MAREAS O', W / 2, y0 - 40, 70, { a }); txt('TE ZUMBAN LOS OÍDOS', W / 2, y0 + 45, 66, { a, fill: COP }); txt('SAL', W / 2, 1520, 150, { a: a * ss(T(47.6), T(47.8), t), fill: RED, glow: 14 }); }
  { const a = win(t, T(48.3), T(50.8), .15); txt('¿A TI TAMBIÉN TE HACÍAN', W / 2, y0 - 40, 60, { a }); txt('ESPERAR DOS HORAS?', W / 2, y0 + 50, 74, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(50.2), T(50.5), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(50.9), T(51.4), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(51.9), T(52.2), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
