import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(30, W / H, .002, 40);
const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(1.0, 2.5, -2.5); scene.add(key);
const rimC = new THREE.DirectionalLight(0x6fc8ff, 2.4); rimC.position.set(-2.5, 1.8, 1.5); scene.add(rimC);
const rimW = new THREE.DirectionalLight(0xffa36b, 1.4); rimW.position.set(2.5, 1.2, 1.8); scene.add(rimW);
scene.add(new THREE.HemisphereLight(0x9ec8ff, 0x1a0e08, .5));
const BGU = { uRed: { value: 0 }, uMri: { value: 0 } };
const bg = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: BGU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uRed; varying vec3 vP; void main(){ float h = clamp(1.-abs(vP.y+.05)*1.6, 0., 1.); vec3 a = mix(vec3(.06,.14,.24), vec3(.28,.04,.05), uRed); vec3 c = mix(vec3(.008,.02,.04), a, h*h); gl_FragColor = vec4(c,1.); }' }));
bg.renderOrder = -10; scene.add(bg);

const SK = await (await fetch('hand/skel.json')).json();
async function load(name) {
  const b = await (await fetch(`hand/${name}.bin`)).arrayBuffer();
  const [nv, ni] = new Uint32Array(b, 0, 2); const g = new THREE.BufferGeometry(); let o = 8;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, nv * 3), 3)); o += nv * 12;
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, o, nv * 3), 3)); o += nv * 12;
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, ni), 1)); o += ni * 4;
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o, nv * 4), 4)); o += nv * 4;
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(b.slice(o, o + nv * 16)), 4)); return g;
}
const wet = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .38, clearcoat: .8, clearcoatRoughness: .25, sheen: .4, sheenColor: new THREE.Color(color).offsetHSL(0, -.2, .25), sheenRoughness: .5, envMapIntensity: .9, ...o });
const MAT = {
  bone: new THREE.MeshPhysicalMaterial({ color: 0xc9b79c, roughness: .55, clearcoat: .3, clearcoatRoughness: .45, sheen: .25, sheenColor: new THREE.Color(0xe8dcc8), envMapIntensity: .6, emissive: 0xff7a30, emissiveIntensity: 0 }),
  artery: wet(0xc8141c, { emissive: 0xff1010, emissiveIntensity: .15 }),
  vein: wet(0x2848b0, { emissive: 0x050f40, emissiveIntensity: .5 }),
  muscle: wet(0x9a2a26, { transparent: true, opacity: .25, depthWrite: false, roughness: .5 }),
};
const glassMat = side => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side,
  uniforms: { uRim: { value: new THREE.Color(0x9fe3ff) }, uBody: { value: new THREE.Color(0x3b7fb0) }, uA: { value: 1 }, uBack: { value: side === THREE.BackSide ? 1 : 0 } },
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN; varying vec3 vV; void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix*vec4(transformed,1.); vN = normalize(mat3(modelMatrix)*objectNormal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uRim; uniform vec3 uBody; uniform float uA; uniform float uBack; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 n = normalize(vN); if(uBack>.5) n=-n; float f = 1.-abs(dot(n, normalize(vV))); float rim = pow(f, 2.6); float soft = pow(f, 1.2);
      vec3 L = normalize(vec3(.5,.8,-.6)); float spec = pow(max(dot(reflect(-L,n), normalize(vV)),0.), 40.);
      vec3 col = uBody*(.35+.5*soft) + uRim*rim*1.4 + vec3(1.)*spec*.5; float a = (uBack>.5 ? .05 : .07) + rim*.75 + spec*.3; gl_FragColor = vec4(col, a*uA); }` });
const GSKIN = [glassMat(THREE.BackSide), glassMat(THREE.FrontSide)];
const G = {}; for (const n of ['bone', 'artery', 'vein', 'muscle', Q.get('oldskin') ? 'skin' : 'skin2']) G[n] = await load(n);
G.skin = G.skin || G.skin2;
const GL = [];
const RX = .72;
function mirrorGeo(g0) { const g = g0.clone(); const p = g.attributes.position.array.slice(), n = g.attributes.normal.array.slice(); for (let i = 0; i < p.length; i += 3) { p[i] = RX - p[i]; n[i] = -n[i]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); const ix = g.index.array.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; }
const GR = {}; for (const k of Object.keys(G)) GR[k] = mirrorGeo(G[k]);
function makeHand(mirror, px = 0) {
  const grp = new THREE.Group(); grp.position.x = px; const GG = mirror ? GR : G; const PV = b => mirror && b.parent >= 0 ? [RX - b.pivot[0], b.pivot[1], b.pivot[2]] : b.pivot; scene.add(grp);
  const bones = SK.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
  SK.forEach((b, i) => { if (b.parent < 0) { grp.add(bones[i]); bones[i].position.set(0, 0, 0); } else { bones[b.parent].add(bones[i]); const pp = PV(SK[b.parent]), bp = PV(b); bones[i].position.set(bp[0] - pp[0], bp[1] - pp[1], bp[2] - pp[2]); } });
  grp.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones); const meshes = {};
  const add = (g, m, ro = 0) => { const s = new THREE.SkinnedMesh(g, m); s.frustumCulled = false; s.renderOrder = ro; grp.add(s); s.bind(skel, new THREE.Matrix4()); return s; };
  for (const n of ['bone', 'artery', 'vein', 'muscle']) meshes[n] = add(GG[n], MAT[n]);
  meshes.muscle.visible = !!Q.get('muscle');
  meshes.skinB = add(GG.skin, GSKIN[0], 1); meshes.skinF = add(GG.skin, GSKIN[1], 2); GL.push(meshes.skinB, meshes.skinF, meshes.muscle);
  return { grp, bones, meshes, rest: bones.map(b => b.position.clone()) };
}
const HL = makeHand(false), HR = makeHand(true, 0);
const PIV = i => new THREE.Vector3(...SK[i].pivot);
const IDX = SK.findIndex(b => b.name === 'index1');

// joint capsule + bubble at index MCP
const J = new THREE.Group(); const jp = PIV(IDX), jd = new THREE.Vector3(...SK[IDX].dir);
HL.bones[IDX - 1].add(J); J.position.copy(jp).sub(PIV(IDX - 1)); J.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), jd);
const capU = { uA: { value: 0 }, uHot: { value: 0 } };
const capsule = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: capU,
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform float uA; uniform float uHot; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.-abs(dot(normalize(vN), normalize(vV))); vec3 c = mix(vec3(.25,.85,1.), vec3(1.,.3,.15), uHot); gl_FragColor = vec4(c*(.6+1.6*pow(f,2.)), uA*(.12+.7*pow(f,2.5))); }' }));
capsule.scale.set(.0085, .007, .0085); capsule.renderOrder = 3; J.add(capsule);
const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transmission: 0, metalness: 0, clearcoat: 1, emissive: 0xbfefff, emissiveIntensity: .6, transparent: true, opacity: .95 });
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), bubMat); bubble.scale.setScalar(0); J.add(bubble);
const mini = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bubMat); m.scale.setScalar(0); J.add(m); mini.push(m); }

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: .006, distanceFallOff: 1, thickness: 1, scale: 1.1 }); ao.blendIntensity = .8;
const aoR = ao.render.bind(ao); ao.render = (...a) => { const v = GL.map(o => o.visible); GL.forEach(o => o.visible = false); J.visible = false; aoR(...a); GL.forEach((o, i) => o.visible = v[i]); J.visible = true; };
if (!Q.get('noao')) composer.addPass(ao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .45, .5, .82); composer.addPass(bloom);
composer.addPass(new OutputPass());

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
// pose: flex[finger] (rad at MCP, PIP, DIP), pull (m) on index MCP
const AX = new THREE.Vector3(1, 0, 0);
function pose(H, { flex = [0, 0, 0, 0, 0], pull = 0, curl = 1 } = {}) {
  H.bones.forEach((b, i) => { b.position.copy(H.rest[i]); b.quaternion.identity(); });
  const fingers = ['index', 'middle', 'ring', 'little'];
  fingers.forEach((f, k) => { const a = flex[k + 1]; for (let j = 1; j <= 3; j++) { const i = SK.findIndex(b => b.name === f + j); H.bones[i].quaternion.setFromAxisAngle(AX, -a * (j === 1 ? 1 : .8 * curl)); } });
  if (pull) H.bones[IDX].position.addScaledVector(jd, pull);
}
// knuckle glow sprites (left hand MCPs)
const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const x = gc.getContext('2d'); const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,220,170,.8)'); r.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }
const GT = new THREE.CanvasTexture(gc);
const KN = ['index1', 'middle1', 'ring1', 'little1'].map(n => { const i = SK.findIndex(b => b.name === n); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, blending: THREE.AdditiveBlending, depthTest: false, transparent: true, opacity: 0 }));
  sp.scale.setScalar(.03); HL.bones[i - 1].add(sp); sp.position.copy(PIV(i)).sub(PIV(i - 1)).add(new THREE.Vector3(0, 0, -.006)); sp.renderOrder = 5; return sp; });

const OFF = 0.25, T = x => x + OFF;
const DUR = 1492 / 30;

const HC = new THREE.Vector3(.262, .815, .03), JW = () => J.getWorldPosition(new THREE.Vector3());
// camera keys [t, pos, target, fov]  (camera.up = -Y: fingers point up on screen)
const CK = [
  [0, [.262, .80, -.36], [.262, .815, .03], 30],
  [T(2.3), [.31, .79, -.40], [.262, .822, .03], 30],
  [T(5.4), [.20, .80, -.42], [.262, .822, .03], 30],
  [T(7.0), [.31, .79, -.085], 'J', 30],
  [T(9.8), [.335, .792, -.06], 'J', 28],
  [T(13.2), [.345, .80, -.05], 'J', 26],
  [T(13.6), [.36, .80, -.02], 'J', 24],
  [T(18.2), [.35, .795, -.03], 'J', 24],
  [T(18.9), [.32, .79, -.065], 'J', 28],
  [T(23.2), [.30, .79, -.075], 'J', 28],
  [T(24.4), [.36, .885, -1.32], [.36, .885, .03], 30],
  [T(31.8), [.36, .885, -1.26], [.36, .885, .03], 30],
  [T(35.9), [.36, .885, -1.24], [.36, .885, .03], 30],
  [T(36.6), [.20, .81, -.42], [.262, .825, .03], 30],
  [T(40.3), [.31, .80, -.40], [.262, .825, .03], 30],
  [T(41.0), [.31, .79, -.09], 'J', 30],
  [T(43.6), [.33, .79, -.08], 'J', 30],
  [T(44.2), [.262, .80, -.40], [.262, .825, .03], 30],
  [DUR, [.262, .80, -.46], [.262, .825, .03], 30],
];
const V = a => a === 'J' ? JW() : new THREE.Vector3(...a);
function camAt(t) {
  let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t);
  const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  p.x += Math.sin(t * .35) * .004; p.y += Math.sin(t * .27) * .003;
  camera.up.set(0, -1, 0); camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q);
}
// ---------- HUD ----------
const hud = document.createElement('canvas'); hud.width = W; hud.height = H; const g = hud.getContext('2d');
const out = document.createElement('canvas'); out.width = W; out.height = H; const o2 = out.getContext('2d');
await document.fonts.load('800 60px Montserrat'); await document.fonts.load('600 40px Inter');
const COP = '#e3a372', RED = '#ff3b45', WHITE = '#f4f7fb', CY = '#7fe0ff', GRN = '#5fe39a';
function txt(s, x, y, size, { weight = 800, font = 'Montserrat', fill = WHITE, a = 1, align = 'center', glow = 0, spacing = 0 } = {}) {
  if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill;
  if (spacing) g.letterSpacing = spacing + 'px'; g.shadowColor = glow ? fill : 'rgba(0,0,0,.65)'; g.shadowBlur = glow || 18; g.fillText(s, x, y); g.restore();
}
function box(x, y, w, h, a, col = 'rgba(6,12,22,.62)', stroke = 'rgba(227,163,114,.55)') { if (a <= .01) return; g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.strokeStyle = stroke; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.stroke(); g.restore(); }
function bands() { const gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(2,6,14,.7)'); gr.addColorStop(1, 'rgba(2,6,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 560);
  const gb = g.createLinearGradient(0, H - 520, 0, H); gb.addColorStop(0, 'rgba(2,6,14,0)'); gb.addColorStop(1, 'rgba(2,6,14,.6)'); g.fillStyle = gb; g.fillRect(0, H - 520, W, 520); }
function logo(x, y, a, s = 1) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = COP; g.lineWidth = 8 * s; g.shadowColor = COP; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, 70 * s, 0, 7); g.stroke(); g.fillStyle = COP; g.beginPath(); g.arc(x + 70 * s * Math.cos(-.8), y + 70 * s * Math.sin(-.8), 12 * s, 0, 7); g.fill(); g.restore();
  txt('¿NO LO SABÍAS?', x, y + 140 * s, 64 * s, { a, fill: WHITE, spacing: 4 }); }
function check(x, y, s, a, col = GRN, size = 46) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill();
  g.strokeStyle = '#06121c'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x - 2, y + 8); g.lineTo(x + 10, y - 8); g.stroke(); g.restore(); txt(s, x + 40, y + 2, size, { align: 'left', a, weight: 700 }); }
function gauge(x, y, r, a, v) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 16; g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x, y, r, Math.PI, 2 * Math.PI); g.stroke();
  const gr = g.createLinearGradient(x - r, y, x + r, y); gr.addColorStop(0, CY); gr.addColorStop(1, RED); g.strokeStyle = gr; g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI * (1 + v)); g.stroke();
  const an = Math.PI * (1 + v); g.strokeStyle = WHITE; g.lineWidth = 8; g.shadowColor = CY; g.shadowBlur = 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * r * .8, y + Math.sin(an) * r * .8); g.stroke(); g.restore(); }
function timer(x, y, r, a, k) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = COP; g.shadowColor = COP; g.shadowBlur = 18; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - k)); g.stroke(); g.restore();
  const m = Math.ceil(20 * (1 - k)); txt(m + ' min', x, y + 4, 64, { a }); }
function dots(x, y, a, k) { if (a <= .01) return; g.save(); g.globalAlpha = a; const cols = 18, n = 215; for (let i = 0; i < n; i++) { const c = i % cols, rI = Math.floor(i / cols); const on = i / n < k;
  g.fillStyle = on ? (i % 5 === 0 ? COP : 'rgba(200,225,245,.75)') : 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x + c * 44, y + rI * 44, 12, 0, 7); g.fill(); } g.restore(); }
function bar2(x, y, a, k) { if (a <= .01) return; const H0 = 300; [[.181, 'SE CRUJEN', COP], [.215, 'NO SE CRUJEN', 'rgba(200,225,245,.9)']].forEach(([v, s, c], i) => { const hh = H0 * v / .25 * k, X = x + i * 300;
  g.save(); g.globalAlpha = a; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.beginPath(); g.roundRect(X, y - hh, 170, hh, 10); g.fill(); g.restore();
  txt(Math.floor(v * 100 * k) + ' %', X + 85, y - hh - 40, 56, { a }); txt(s, X + 85, y + 40, 32, { a, weight: 700, font: 'Inter' }); }); }

const R = { last: -1 };
function frame(t) {
  camAt(t);
  // ---- poses
  const fist = ss(T(-.2), T(.45), t) * (1 - ss(T(1.3), T(2.2), t));
  // Unger: left hand cracks repeatedly
  let ung = 0; if (t > T(25.6) && t < T(31.4)) { const p = ((t - T(25.6)) / 1.15) % 1; ung = ss(0, .35, p) * (1 - ss(.55, .9, p)); }
  const fl = 1.25 * Math.max(fist, ung);
  const pull = .0028 * (win(t, T(10.0), T(12.5), .5) + .0 * 0) + .0028 * win(t, T(16.6), T(17.6), .4);
  pose(HL, { flex: [0, fl, fl * .97, fl * .94, fl * .9], pull });
  pose(HR, {}); HR.grp.visible = t > T(23.9) && t < T(36.3);
  // ---- knuckle flashes
  const flash = (t0) => Math.exp(-Math.max(0, t - t0) * 7) * (t >= t0 ? 1 : 0);
  KN.forEach((sp, i) => { let a = flash(T(.42 + i * .13)); if (ung > 0 || (t > T(25.6) && t < T(31.6))) { const p = ((t - T(25.6)) / 1.15) % 1; a = Math.max(a, Math.exp(-Math.max(0, p - .33) * 14) * (p > .33 ? 1 : 0)); }
    sp.material.opacity = Math.min(1, a); sp.scale.setScalar(.022 + .012 * a); sp.material.color.set(0xffffff); });
  // ---- joint capsule / bubble
  const inJ = win(t, T(6.9), T(23.4), .6), red = win(t, T(40.9), T(43.8), .4);
  capU.uA.value = Math.max(inJ, red); capU.uHot.value = red;
  const sw = 1 + .35 * red * (1 + .1 * Math.sin(t * 8)); capsule.scale.set(.0085 * sw, .007 * sw, .0085 * sw);
  // bubble 1: forms at "burbuja" (12.34), visible until MRI replay reset (13.5); MRI replay forms at 17.46; dissolves 20.7-23.3
  let br = 0; const b1 = T(12.3), b2 = T(17.45);
  if (t > b1 && t < T(13.5)) br = .0046 * ss(b1, b1 + .12, t) * (1 + .25 * Math.exp(-(t - b1) * 10));
  if (t > b2) br = .0046 * ss(b2, b2 + .12, t) * (1 + .25 * Math.exp(-(t - b2) * 10)) * (1 - ss(T(20.6), T(23.2), t));
  br *= inJ > .01 ? 1 : 0; bubble.scale.setScalar(br); bubble.position.set(0, -.0005, 0);
  const dis = ss(T(20.6), T(23.2), t) * win(t, T(20.4), T(23.5), .2);
  mini.forEach((m, i) => { const an = i * 2.4, rr = .0025 + .0035 * ss(T(20.6), T(23.2), t); m.position.set(Math.cos(an) * rr, -.0005 + Math.sin(i * 1.7) * .002, Math.sin(an) * rr); m.scale.setScalar(.0013 * dis * (1 - .6 * ss(T(22.5), T(23.3), t))); });
  const mri = win(t, T(13.5), T(18.3), .25);
  bubMat.color.set(mri > .5 ? 0x050505 : 0xffffff); bubMat.emissive.set(mri > .5 ? 0x000000 : 0xbfefff);
  // healthy tint / red bg
  const heal = win(t, T(32.4), T(35.9), .3);
  GSKIN.forEach(m => { m.uniforms.uRim.value.setRGB(.62 - .25 * heal, .89, 1 - .45 * heal); m.uniforms.uBody.value.setRGB(.23 - .05 * heal, .5 + .12 * heal, .69 - .25 * heal); });
  BGU.uRed.value = red * .8;
  MAT.bone.emissiveIntensity = 0;
  composer.render();

  // ---- HUD / composite
  g.clearRect(0, 0, W, H);
  if (mri > .01) { o2.filter = 'none'; o2.drawImage(renderer.domElement, 0, 0); o2.globalAlpha = mri; o2.filter = 'grayscale(1) contrast(1.7) brightness(.95)'; o2.drawImage(renderer.domElement, 0, 0); o2.filter = 'none'; o2.globalAlpha = 1;
    o2.save(); o2.globalAlpha = .12 * mri; o2.fillStyle = '#000'; const off = (t * 120) % 8; for (let y = off; y < H; y += 8) o2.fillRect(0, y, W, 3); o2.restore(); }
  else o2.drawImage(renderer.domElement, 0, 0);
  if (window.NOHUD) return out.toDataURL('image/jpeg', .95);
  bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.25), .12); txt('CRUJIRTE LOS NUDILLOS', W / 2, y0 - 40, 70, { a });
    const b = a * ss(T(1.55), T(1.75), t); txt('NO DA ARTROSIS', W / 2, y0 + 55, 96, { a: b, fill: GRN, glow: 10 }); }
  { const a = win(t, T(2.35), T(5.8), .2); txt('UN MÉDICO LO PROBÓ', W / 2, y0 - 50, 62, { a, fill: COP }); txt('EN SUS PROPIAS MANOS', W / 2, y0 + 30, 62, { a });
    const n = Math.round(60 * ss(T(4.3), T(5.1), t)); box(W / 2 - 230, 1440, 460, 170, a * ss(T(4.2), T(4.5), t)); txt(n + ' AÑOS', W / 2, 1525, 92, { a: a * ss(T(4.2), T(4.5), t), fill: COP, glow: 8 }); }
  { const a = win(t, T(5.95), T(7.6), .15); txt('PRIMERO:', W / 2, y0 - 50, 54, { a, fill: COP, spacing: 3 }); txt('¿QUÉ ES EL RUIDO?', W / 2, y0 + 40, 84, { a: a * ss(T(6.55), T(6.75), t) }); }
  { const a = win(t, T(7.7), T(9.85), .2); txt('LÍQUIDO SINOVIAL', W / 2, y0, 80, { a, fill: CY, glow: 10 }); txt('dentro de cada articulación', W / 2, y0 + 85, 44, { a, weight: 600, font: 'Inter' }); }
  { const a = win(t, T(9.9), T(13.4), .2); txt('AL ESTIRAR…', W / 2, y0 - 40, 70, { a, fill: COP }); box(W / 2 - 230, 1330, 460, 300, a);
    const v = .78 - .7 * ss(T(10.6), T(11.5), t); gauge(W / 2, 1530, 150, a, v); txt('PRESIÓN ↓', W / 2, 1585, 46, { a: a * ss(T(10.6), T(10.9), t), fill: CY });
    txt('BURBUJA DE GAS', W / 2, y0 + 55, 84, { a: a * ss(T(12.25), T(12.45), t), fill: WHITE, glow: 14 }); }
  { const a = win(t, T(12.3), T(13.3), .05) * Math.exp(-(t - T(12.3)) * 2.5); txt('¡CLAC!', W / 2, 1080, 150, { a: a * 1.4, fill: WHITE, glow: 30 }); }
  { const a = mri; if (a > .01) { g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; const L = 70; for (const [x, y, sx, sy] of [[90, 560, 1, 1], [990, 560, -1, 1], [90, 1560, 1, -1], [990, 1560, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); } g.restore();
      txt('● REC  RESONANCIA MAGNÉTICA', 110, 610, 34, { a, align: 'left', font: 'Inter', weight: 700, fill: RED }); }
    txt('2015 · CANADÁ', W / 2, y0 - 40, 78, { a, fill: COP }); txt('lo grabaron en directo', W / 2, y0 + 45, 46, { a, weight: 600, font: 'Inter' });
    txt('el chasquido = la burbuja', W / 2, 1640, 52, { a: a * ss(T(16.3), T(16.6), t), weight: 700, font: 'Inter' }); txt('Kawchuk et al., PLOS ONE 2015', W / 2, 1720, 30, { a: a * .8, weight: 600, font: 'Inter', fill: 'rgba(230,240,250,.8)' }); }
  { const a = win(t, T(18.9), T(23.5), .2); txt('¿OTRA VEZ? AÚN NO', W / 2, y0 - 30, 74, { a, fill: COP }); box(W / 2 - 200, 1330, 400, 380, a * ss(T(20.6), T(20.9), t));
    timer(W / 2, 1520, 140, a * ss(T(20.6), T(20.9), t), ss(T(21.5), T(23.3), t)); txt('el gas se vuelve a disolver', W / 2, y0 + 60, 44, { a: a * ss(T(22.2), T(22.5), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(23.75), T(24.6), .15); txt('¿Y LA ARTROSIS?', W / 2, y0, 96, { a, fill: COP, glow: 8 }); }
  { const a = win(t, T(24.65), T(36.1), .2); txt('DR. DONALD UNGER', W / 2, y0 - 60, 70, { a, fill: COP });
    txt('el experimento de 60 años', W / 2, y0 + 20, 44, { a: a * (1 - ss(T(32), T(32.3), t)), weight: 600, font: 'Inter' });
    const L = a * ss(T(26.8), T(27.1), t), Rr = a * ss(T(30.4), T(30.7), t);
    box(70, 1300, 440, 330, L); txt('IZQUIERDA', 290, 1355, 44, { a: L, fill: COP }); txt('2 veces al día', 290, 1415, 34, { a: L, weight: 600, font: 'Inter' });
    const n = Math.round(36500 * ss(T(27.8), T(31.2), t) / 100) * 100; txt(n.toLocaleString('es-ES') + '+', 290, 1500, 70, { a: L * ss(T(27.7), T(27.9), t) }); txt('crujidos', 290, 1570, 34, { a: L * ss(T(27.7), T(27.9), t), weight: 600, font: 'Inter' });
    box(570, 1300, 440, 330, Rr); txt('DERECHA', 790, 1355, 44, { a: Rr, fill: CY }); txt('nunca', 790, 1415, 34, { a: Rr, weight: 600, font: 'Inter' }); txt('0', 790, 1500, 90, { a: Rr }); txt('crujidos', 790, 1570, 34, { a: Rr, weight: 600, font: 'Inter' });
    const h = a * ss(T(32.6), T(32.9), t); txt('NINGUNA TIENE ARTROSIS', W / 2, y0 + 40, 66, { a: h * (1 - ss(T(34.4), T(34.6), t)), fill: GRN, glow: 10 }); check(150, 1700, 'sin artrosis', h * ss(T(33.2), T(33.4), t), GRN, 40); check(650, 1700, 'sin artrosis', h * ss(T(33.4), T(33.6), t), GRN, 40);
    const ig = win(t, T(34.55), T(36.1), .15); box(W / 2 - 330, 400, 660, 150, ig, 'rgba(20,14,4,.8)', 'rgba(255,200,90,.8)'); txt('🏆 PREMIO IG NOBEL', W / 2, 450, 52, { a: ig, fill: '#ffd36a', glow: 10 }); txt('Medicina · 2009', W / 2, 510, 36, { a: ig, weight: 600, font: 'Inter' }); }
  { const a = win(t, T(36.2), T(40.1), .2); txt('Y LOS ESTUDIOS…', W / 2, y0 - 40, 70, { a, fill: COP }); box(110, 1180, 860, 560, a);
    dots(160, 1240, a * (1 - ss(T(37.9), T(38.2), t)), ss(T(36.6), T(37.6), t)); txt('215 personas', W / 2, 1640, 46, { a: a * (1 - ss(T(37.9), T(38.2), t)), weight: 700, font: 'Inter' });
    const b = a * ss(T(38.0), T(38.3), t); txt('ARTROSIS EN LA MANO', W / 2, 1240, 42, { a: b, weight: 700, font: 'Inter', fill: COP }); bar2(W / 2 - 235, 1620, b, ss(T(38.3), T(39.2), t));
    txt('no hay más en los que se crujen', W / 2, y0 + 50, 44, { a: a * ss(T(38.6), T(38.9), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(40.2), T(43.7), .2); txt('⚠ ESO SÍ', W / 2, y0 - 50, 70, { a, fill: RED, glow: 8 });
    txt('si cruje y DUELE', W / 2, y0 + 40, 58, { a: a * ss(T(41.5), T(41.7), t) }); txt('o se HINCHA', W / 2, y0 + 110, 58, { a: a * ss(T(42.1), T(42.3), t) });
    box(W / 2 - 300, 1480, 600, 150, a * ss(T(42.7), T(42.9), t), 'rgba(30,4,8,.7)', 'rgba(255,59,69,.8)'); txt('→ AL MÉDICO', W / 2, 1555, 70, { a: a * ss(T(42.7), T(42.9), t), fill: RED, glow: 10 }); }
  { const a = win(t, T(43.85), T(46.0), .15); txt('¿TÚ TE CRUJES', W / 2, y0 - 40, 84, { a }); txt('LOS NUDILLOS?', W / 2, y0 + 55, 84, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(45.1), T(45.4), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(46.05), T(46.5), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(47), T(47.3), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.HR = HR; window.HL = HL; window.CAM = camera; window.THREE = THREE;
window.READY = true;
