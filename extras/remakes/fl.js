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

// ---------- extra assets ----------
const PER = await load('perit'); PER.computeVertexNormals();
const PU = { uA: { value: 0 }, uIrr: { value: 0 }, uP: { value: new THREE.Vector3(-.085, 1.12, .075) }, uT: { value: 0 } };
const perMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: PU,
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform float uA; uniform float uIrr; uniform vec3 uP; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = 1.-abs(dot(normalize(vN), normalize(vV))); float d = distance(vW.xy, uP.xy); float hot = 1.6*uIrr*exp(-d*d/.0018)*(.75+.25*sin(uT*9.)); float sp = uIrr*.6*pow(max(0., sin(vW.y*90.+uT*6.)*sin(vW.x*70.-uT*5.)), 12.); vec3 c = mix(vec3(1.,.8,.45), vec3(1.,.15,.1), clamp(hot*1.4+sp,0.,1.)); gl_FragColor = vec4(c*(1.+2.2*pow(f,2.)+hot*2.5), uA*(.16+.75*pow(f,2.)+hot*.85+sp)); }' });
const perit = new THREE.Mesh(PER, perMat); perit.renderOrder = 3; BODY.add(perit); GL.push(perit);
// scrolling track floor
const FU = { uT: { value: 0 }, uSpd: { value: 1 } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: FU,
  vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uT; uniform float uSpd; varying vec2 vU; void main(){ float r = length(vU); float lane = smoothstep(.012,.0,abs(abs(vU.x)-.45)); float dash = step(.5, fract(vU.y*2.+uT)); float a = (lane*.6 + dash*lane*.0 + .25*smoothstep(.02,0.,abs(fract(vU.y*1.5+uT)-.5)-.48))*smoothstep(2.6,.4,r); gl_FragColor = vec4(vec3(.9,.6,.4), a*.5); }' }));
floor.rotation.x = -Math.PI / 2; floor.position.y = .002; scene.add(floor); GL.push(floor);
BGU.uDepth.value = .62;
// ---------- timeline ----------
const T = x => x + OFF, DUR = 1494 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
const SP = M.spleen.position.clone(), PP = PU.uP.value.clone(), AB = new THREE.Vector3(0, 1.08, .02);
const CK = [
  [0, [1.0, 1.15, 3.5], [0, .98, 0], 32],
  [T(1.4), [.55, 1.25, 1.9], [0, 1.18, 0], 32],
  [T(3.0), [.55, 1.18, 1.6], [0, 1.12, 0], 32],
  [T(4.5), [.32, 1.15, .95], [AB.x, AB.y, AB.z], 32],
  [T(6.7), [.9, 1.1, 3.2], [0, 1.0, 0], 32],
  [T(9.6), [1.3, 1.05, 2.6], [0, 1.0, 0], 32],
  [T(14.8), [.75, 1.12, .8], [AB.x, AB.y, AB.z], 32],
  [T(21.0), [-.55, 1.15, .85], [AB.x, AB.y, AB.z], 32],
  [T(22.0), [-.35, 1.15, .55], [PP.x, PP.y, PP.z], 30],
  [T(24.6), [-.25, 1.12, .52], [PP.x, PP.y, PP.z], 30],
  [T(25.4), [.3, 1.15, .75], [0, 1.1, 0], 32],
  [T(29.3), [.4, 1.13, .8], [0, 1.1, 0], 32],
  [T(30.0), [-.9, 1.1, 3.2], [0, 1.0, 0], 32],
  [T(34.6), [-.7, 1.1, 3.0], [0, 1.0, 0], 32],
  [T(35.6), [1.6, 1.1, 1.6], [0, 1.0, 0], 32],
  [T(42.6), [1.7, 1.1, 1.0], [0, 1.0, 0], 32],
  [T(43.2), [.8, 1.15, 3.2], [0, 1.0, 0], 32],
  [DUR, [0, 1.05, 3.8], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
function camAt(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t); const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .02; p.y += Math.sin(t * .27) * .01; camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q); }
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

// running bob with lagged organs
let vel = 0, pos = 0, lastT = -1;
const ORG = ['gut', 'liver', 'spleen', 'kidney', 'pancreas'].map(k => [M[k], M[k].position.clone()]);
function frame(t) {
  camAt(t); BGU.uT.value = t; PU.uT.value = t;
  // run intensity: strong when talking about sacudida, slows when "bajar el ritmo", stops at lean
  const run = (1 - ss(T(35.8), T(36.6), t) * .75) * (1 - ss(T(38.3), T(38.9), t) * .25) * (1 - ss(T(43.0), T(44.0), t)) * (.75 + .35 * win(t, T(9.7), T(21.5), .6));
  const f = 2.8; const bob = run * .022 * Math.abs(Math.sin(t * Math.PI * f));
  BODY.position.y = bob; BODY.rotation.z = run * .015 * Math.sin(t * Math.PI * f);
  // lean forward + press
  const lean = win(t, T(38.4), T(42.6), .5); BODY.rotation.x = .22 * lean; BODY.position.z = -.0 * lean;
  // organs lag (spring)
  const dt = 1 / 30; if (lastT < 0 || t < lastT) { pos = 0; vel = 0; } const steps = Math.max(1, Math.round((t - Math.max(0, lastT)) / dt)); for (let s = 0; s < Math.min(steps, 200); s++) { const target = 0; const tt = t - (steps - 1 - s) * dt; const b2 = run * .022 * Math.abs(Math.sin(tt * Math.PI * f)); const acc = (b2 - pos) * 180 - vel * 9; vel += acc * dt; pos += vel * dt; } lastT = t;
  const amp = 1.6 + 1.5 * win(t, T(9.7), T(21.5), .6);
  ORG.forEach(([m, p0], i) => m.position.set(p0.x, p0.y + (pos - bob) * amp * (1 + i * .15), p0.z));
  FU.uT.value = t * 1.6 * run; FU.uSpd.value = run;
  // peritoneum
  const per = win(t, T(3.3), T(6.5), .4) + win(t, T(15.0), T(25.0), .5) + .6 * win(t, T(37.0), T(38.5), .3);
  PU.uA.value = Math.min(1, per); PU.uIrr.value = Math.min(1, win(t, T(19.1), T(24.9), .4) + win(t, T(37.0), T(38.4), .3));
  // highlights
  MAT.spleen.emissiveIntensity = 1.2 * win(t, T(0.9), T(1.7), .15);
  const lungsOn = win(t, T(1.6), T(2.8), .15) + win(t, T(39.4), T(40.8), .3); [M.lungL, M.lungR].forEach(m => { m.material.emissive.set(0x60c0ff); m.material.emissiveIntensity = .8 * lungsOn; m.scale.setScalar(1 + .08 * win(t, T(39.4), T(40.8), .3) * Math.sin((t - T(39.4)) * 2.5)); });
  MAT.gut.emissiveIntensity = 1.1 * win(t, T(24.9), T(29.2), .4) * (.7 + .3 * Math.sin(t * 5)) + .9 * win(t, T(40.9), T(42.6), .3);
  const inside = 1 - win(t, T(3.2), T(6.5), .6) - win(t, T(14.8), T(29.3), .6) - win(t, T(36.8), T(38.6), .5);
  MAT.bone.opacity = .08 + .92 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  MAT.gut.opacity = 1; CLIP.constant = 10;
  composer.render();

  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.85), .12); txt('EL FLATO', W / 2, y0 - 50, 110, { a, fill: COP, glow: 8 }); txt('NO ES EL BAZO', W / 2, y0 + 55, 70, { a: a * ss(T(.4), T(.6), t) }); txt('NI TE FALTA EL AIRE', W / 2, y0 + 135, 54, { a: a * ss(T(1.6), T(1.8), t), weight: 700, font: 'Inter' });
    const s = point(SP.clone().add(BODY.position), win(t, T(0.9), T(1.75), .12), RED, 46); if (s) cross(s[0], s[1], 26, win(t, T(1.1), T(1.75), .1)); }
  { const a = win(t, T(2.95), T(6.6), .2); txt('LO QUE DUELE:', W / 2, y0 - 40, 60, { a, fill: COP, spacing: 2 }); txt('LA TELA QUE RECUBRE', W / 2, y0 + 45, 66, { a: a * ss(T(4.5), T(4.8), t), fill: YEL, glow: 8 }); txt('tu barriga por dentro', W / 2, y0 + 125, 48, { a: a * ss(T(5.5), T(5.8), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(6.8), T(9.6), .2); txt('7 DE CADA 10', W / 2, y0 - 30, 110, { a, fill: COP, glow: 8 }); txt('corredores, en el último año', W / 2, y0 + 70, 46, { a, weight: 600, font: 'Inter' });
    box(120, 1290, 840, 450, a); people(240, 1380, a, ss(T(7.0), T(8.4), t)); }
  { const a = win(t, T(9.7), T(14.7), .2); txt('NO SOLO CORRIENDO', W / 2, y0 - 40, 70, { a, fill: COP });
    ['🏃 correr', '🏊 nadar', '🏇 montar a caballo'].forEach((s, i) => txt(s, W / 2, 1380 + i * 100, 56, { a: a * ss(T([10.1, 11.1, 11.8][i]), T([10.1, 11.1, 11.8][i] + .25), t), weight: 700, font: 'Inter' }));
    txt('el tronco se sacude', W / 2, y0 + 55, 54, { a: a * ss(T(13.4), T(13.7), t), weight: 700, font: 'Inter', fill: YEL }); }
  { const a = win(t, T(15.0), T(21.5), .2); txt('LA EXPLICACIÓN CON MÁS APOYO', W / 2, y0 - 60, 40, { a, fill: COP, weight: 700, font: 'Inter', spacing: 2 }); txt('EL PERITONEO', W / 2, y0 + 20, 104, { a: a * ss(T(16.7), T(17.0), t), fill: YEL, glow: 12 });
    txt('la membrana que tapiza el abdomen', W / 2, y0 + 110, 42, { a: a * ss(T(17.5), T(17.8), t), weight: 600, font: 'Inter' });
    box(W / 2 - 330, 1450, 660, 170, a * ss(T(19.1), T(19.4), t), 'rgba(30,6,6,.65)', 'rgba(255,90,70,.8)'); txt('roce + bamboleo', W / 2, 1510, 56, { a: a * ss(T(19.1), T(19.4), t), fill: '#ff8a70' }); txt('= irritación', W / 2, 1575, 40, { a: a * ss(T(19.6), T(19.9), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(21.6), T(24.9), .2); txt('UN PUNTO CONCRETO', W / 2, y0 - 30, 74, { a, fill: RED, glow: 8 }); txt('casi siempre bajo las costillas', W / 2, y0 + 60, 46, { a: a * ss(T(23.2), T(23.5), t), weight: 600, font: 'Inter' });
    point(PP.clone().add(BODY.position), a, RED, 44 + 8 * Math.sin(t * 9)); }
  { const a = win(t, T(24.95), T(29.3), .2); txt('COMER O BEBER MUCHO', W / 2, y0 - 40, 66, { a, fill: COP }); txt('ANTES LO EMPEORA', W / 2, y0 + 45, 66, { a, fill: RED });
    box(W / 2 - 330, 1430, 660, 180, a * ss(T(27.0), T(27.3), t)); txt('🧃 zumos y bebidas', W / 2, 1495, 52, { a: a * ss(T(27.0), T(27.3), t), weight: 700, font: 'Inter' }); txt('muy azucaradas', W / 2, 1560, 46, { a: a * ss(T(28.3), T(28.6), t), weight: 600, font: 'Inter', fill: YEL }); }
  { const a = win(t, T(29.6), T(34.6), .2); txt('CURIOSAMENTE…', W / 2, y0 - 50, 56, { a, fill: COP, spacing: 2 }); txt('CUANTO MÁS JOVEN,', W / 2, y0 + 30, 70, { a: a * ss(T(30.4), T(30.7), t) }); txt('MÁS TE DA', W / 2, y0 + 110, 80, { a: a * ss(T(31.5), T(31.8), t), fill: YEL, glow: 8 });
    const b = a * ss(T(32.4), T(32.7), t); box(120, 1300, 840, 420, b); if (b > .01) { g.save(); g.globalAlpha = b; g.strokeStyle = COP; g.lineWidth = 8; g.shadowColor = COP; g.shadowBlur = 14; g.beginPath(); const k = ss(T(32.6), T(34.0), t);
      for (let i = 0; i <= 60 * k; i++) { const u = i / 60; const X = 200 + u * 680, Y = 1380 + 260 * (1 - Math.exp(-u * 2.2)) / (1 - Math.exp(-2.2)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore();
      txt('edad y entrenamiento →', W / 2, 1690, 36, { a: b, weight: 600, font: 'Inter' }); txt('flato', 230, 1340, 34, { a: b, weight: 700, font: 'Inter', fill: COP, align: 'left' }); } }
  { const a = win(t, T(35.0), T(42.8), .2); txt('¿QUÉ HACER?', W / 2, y0 - 30, 96, { a, fill: COP, glow: 8 }); box(90, 1250, 900, 500, a);
    [['Baja el ritmo', 35.8], ['Aprieta donde duele', 36.9], ['Inclínate hacia delante', 38.4], ['Respira hondo', 39.5], ['Sin comilonas 2 h antes', 40.9]].forEach(([s, ti], i) => check(160, 1330 + i * 90, s, a * ss(T(ti), T(ti + .25), t))); }
  { const a = win(t, T(43.0), T(46.3), .15); txt('¿A TI TE DA FLATO?', W / 2, y0 - 30, 80, { a }); txt('¿corriendo o nadando?', W / 2, y0 + 60, 52, { a: a * ss(T(44.1), T(44.4), t), weight: 700, font: 'Inter', fill: COP }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(45.4), T(45.7), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(46.4), T(46.9), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(47.3), T(47.6), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
