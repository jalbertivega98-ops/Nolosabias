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
BGU.uDepth.value = .62;
const CG = await load('calf'); CG.computeBoundingBox(); const CC = CG.boundingBox.getCenter(new THREE.Vector3()); CG.translate(-CC.x, -CC.y, -CC.z);
const calfMat = wet(0xb0302c, { emissive: 0xff2010, emissiveIntensity: 0 });
const calf = new THREE.Mesh(CG, calfMat); calf.position.copy(CC); BODY.add(calf);
const TG = await load('tongue'); const tongueMat = wet(0xd8707a, { emissive: 0x70ff90, emissiveIntensity: 0 }); const tongue = new THREE.Mesh(TG, tongueMat); BODY.add(tongue);
// procedural nerve: tongue -> brainstem -> spinal cord -> sciatic -> calf
const npts = [[0, 1.53, .03], [0, 1.52, -.03], [0, 1.42, -.06], [0, 1.2, -.08], [0, 1.0, -.07], [.06, .93, -.08], [.08, .8, -.07], [.075, .6, -.06], [.07, .45, -.06], [.07, .35, -.065]].map(a => new THREE.Vector3(...a));
const curve = new THREE.CatmullRomCurve3(npts);
const NU = { uA: { value: 0 }, uT: { value: 0 }, uHead: { value: 0 }, uCol: { value: new THREE.Color(0xffd060) } };
const nerveMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, .0028, 8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: NU,
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uA; uniform float uT; uniform float uHead; uniform vec3 uCol; varying vec2 vU; void main(){ float pulse = pow(max(0., sin((vU.x*30. - uT*14.))), 8.); float head = exp(-pow((vU.x-uHead)*18.,2.)); gl_FragColor = vec4(uCol*(.6+2.5*pulse+4.*head), uA*(.35+.65*pulse+head)); }' }));
nerveMesh.renderOrder = 4; BODY.add(nerveMesh);
// ---------- timeline ----------
const T = x => x + OFF, DUR = 1380 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
const CK = [
  [0, [.9, 1.0, -3.2], [0, .9, 0], 32],
  [T(1.2), [.55, .55, -1.4], [CC.x, CC.y + .1, CC.z], 32],
  [T(4.2), [1.2, 1.1, 3.3], [0, 1.0, 0], 32],
  [T(15.9), [.9, 1.05, 3.0], [0, 1.0, 0], 32],
  [T(17.4), [-.9, 1.0, -2.2], [.04, .8, -.05], 32],
  [T(20.0), [.6, .6, -1.1], [CC.x, CC.y + .05, CC.z], 32],
  [T(23.1), [.45, .45, -.75], [CC.x, CC.y, CC.z], 30],
  [T(24.0), [.25, 1.6, .55], [0, 1.53, .04], 30],
  [T(29.0), [.18, 1.58, .45], [0, 1.53, .04], 30],
  [T(30.6), [-.9, 1.0, -2.6], [.03, .95, -.05], 32],
  [T(32.6), [.55, .5, -1.0], [CC.x, CC.y, CC.z], 32],
  [T(39.4), [.7, .55, -.9], [CC.x, CC.y, CC.z], 32],
  [T(40.2), [-.6, 1.1, 3.3], [0, 1.0, 0], 32],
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


function tube(x, y, a, lvl, label, col) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(220,240,255,.8)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 40, y - 230, 80, 250, 36); g.stroke();
  g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.roundRect(x - 32, y + 12 - 230 * lvl, 64, 230 * lvl, 30); g.fill(); g.restore(); txt(label, x, y + 60, 34, { a, weight: 700, font: 'Inter' }); }
function gaugeS(x, y, r, a, v) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 16; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x, y, r, Math.PI, 2 * Math.PI); g.stroke();
  g.strokeStyle = COP; g.shadowColor = COP; g.shadowBlur = 14; g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI * (1 + v)); g.stroke(); const an = Math.PI * (1 + v); g.strokeStyle = WHITE; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * r * .8, y + Math.sin(an) * r * .8); g.stroke(); g.restore(); }
function sw(x, y, a, on) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 60, y - 110, 120, 220, 24); g.fill(); g.stroke();
  g.fillStyle = on ? RED : GRN; g.shadowColor = g.fillStyle; g.shadowBlur = 20; g.beginPath(); g.roundRect(x - 40, on ? y - 90 : y + 10, 80, 80, 16); g.fill(); g.restore(); }
function timerC(x, y, r, a, k, label) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = GRN; g.shadowColor = GRN; g.shadowBlur = 18; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); g.stroke(); g.restore(); txt(label, x, y + 4, 58, { a }); }
function frame(t) {
  camAt(t); BGU.uT.value = t; NU.uT.value = t;
  // cramp states
  const cramp = Math.min(1, win(t, T(-.3), T(3.9), .4) + win(t, T(16.6), T(30.6), .5)) * (1 - ss(T(29.8), T(30.8), t) * win(t, T(16), T(32), .1));
  const relax = ss(T(29.8), T(30.8), t) * (1 - ss(T(40), T(41), t)), stretch = win(t, T(34.2), T(35.6), .4);
  const jit = cramp * (Math.sin(t * 47) * .5 + Math.sin(t * 31) * .5) * .012;
  calf.scale.set(1 + .09 * cramp + jit, 1 - .1 * cramp + .05 * stretch, 1 + .12 * cramp - jit);
  calfMat.emissiveIntensity = cramp * (.7 + .3 * Math.sin(t * 20)) + .4 * win(t, T(34.3), T(36.2), .3) * 0;
  calfMat.emissive.set(stretch > .1 ? 0x40ff90 : 0xff2010); if (stretch > .1) calfMat.emissiveIntensity = .5 * stretch;
  // nerve signal
  const nerveA = win(t, T(17.6), T(23.2), .5) + win(t, T(29.3), T(33.2), .4);
  NU.uA.value = Math.min(1, nerveA); NU.uCol.value.set(t > T(29) ? 0x70ff90 : 0xffd060);
  NU.uHead.value = t > T(29) ? ss(T(29.5), T(30.8), t) : -1;
  tongueMat.emissiveIntensity = 1.4 * win(t, T(24.5), T(31.0), .4) * (.7 + .3 * Math.sin(t * 6));
  // blood glow during study
  MAT.artery.emissiveIntensity = .12 + .6 * win(t, T(5.5), T(13.2), .5); MAT.vein.emissiveIntensity = .5 + .6 * win(t, T(5.5), T(13.2), .5);
  const inside = 1 - win(t, T(0.9), T(3.9), .5) - win(t, T(16.6), T(23.3), .6) - win(t, T(29.3), T(39.5), .6) - win(t, T(24.0), T(29.2), .5);
  MAT.bone.opacity = .1 + .9 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9; CLIP.constant = 10;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.15), .12); txt('LOS CALAMBRES', W / 2, y0 - 50, 92, { a, fill: COP, glow: 8 }); txt('NO SON POR', W / 2, y0 + 40, 62, { a: a * ss(T(.9), T(1.1), t) }); txt('FALTA DE POTASIO', W / 2, y0 + 115, 72, { a: a * ss(T(1.3), T(1.5), t), fill: RED, glow: 8 }); }
  { const a = win(t, T(2.2), T(4.3), .15); txt('🍌', W / 2, 1450, 190, { a }); cross(W / 2, 1450, 110, a * ss(T(3.0), T(3.2), t)); txt('un plátano no lo arregla', W / 2, y0, 56, { a, weight: 700, font: 'Inter' }); }
  { const a = win(t, T(4.4), T(13.5), .2); txt('2011 · SUDÁFRICA', W / 2, y0 - 50, 70, { a, fill: COP }); txt('+200 triatletas de Ironman', W / 2, y0 + 35, 48, { a: a * ss(T(5.6), T(5.9), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(8.6), T(8.9), t); box(90, 1180, 900, 560, b); txt('CON calambres  vs  SIN calambres', W / 2, 1240, 36, { a: b, weight: 700, font: 'Inter', fill: COP });
    tube(240, 1600, b, .6 * ss(T(9.0), T(9.8), t), 'sales', CY); tube(400, 1600, b, .6 * ss(T(9.0), T(9.8), t), 'sales', 'rgba(200,225,245,.85)');
    tube(680, 1600, b * ss(T(10.6), T(10.9), t), .7 * ss(T(10.8), T(11.6), t), 'agua', CY); tube(840, 1600, b * ss(T(10.6), T(10.9), t), .7 * ss(T(10.8), T(11.6), t), 'agua', 'rgba(200,225,245,.85)');
    txt('= IGUAL', W / 2, y0 + 120, 74, { a: a * ss(T(12.0), T(12.3), t), fill: GRN, glow: 8 }); }
  { const a = win(t, T(13.8), T(16.5), .15); txt('¿QUÉ TENÍAN?', W / 2, y0 - 40, 84, { a, fill: COP }); txt('IBAN MÁS RÁPIDO', W / 2, y0 + 50, 80, { a: a * ss(T(14.6), T(14.9), t), fill: RED, glow: 8 }); txt('de lo que solían', W / 2, y0 + 130, 48, { a: a * ss(T(15.2), T(15.5), t), weight: 600, font: 'Inter' });
    box(W / 2 - 240, 1360, 480, 280, a); gaugeS(W / 2, 1580, 170, a, .35 + .55 * ss(T(14.3), T(15.6), t)); }
  { const a = win(t, T(16.5), T(23.3), .2); txt('LA TEORÍA CON MÁS APOYO', W / 2, y0 - 60, 40, { a, fill: COP, weight: 700, font: 'Inter', spacing: 2 }); txt('EL MÚSCULO CANSADO', W / 2, y0 + 15, 70, { a: a * ss(T(17.6), T(17.9), t) });
    txt('pierde el control de los nervios', W / 2, y0 + 100, 46, { a: a * ss(T(18.9), T(19.2), t), weight: 600, font: 'Inter', fill: '#ffd060' });
    const b = a * ss(T(21.4), T(21.7), t); box(W / 2 - 300, 1340, 600, 330, b); sw(W / 2 - 140, 1505, b, true); txt('interruptor', W / 2 + 90, 1470, 44, { a: b, weight: 700, font: 'Inter' }); txt('ATASCADO', W / 2 + 90, 1540, 52, { a: b, fill: RED }); }
  { const a = win(t, T(23.4), T(29.2), .2); txt('LO MÁS RARO:', W / 2, y0 - 50, 56, { a, fill: COP, spacing: 2 }); txt('JUGO DE PEPINILLOS', W / 2, y0 + 35, 78, { a: a * ss(T(24.2), T(24.5), t), fill: GRN, glow: 10 });
    const b = a * ss(T(25.5), T(25.8), t); box(W / 2 - 230, 1330, 460, 380, b); timerC(W / 2, 1520, 140, b, ss(T(25.8), T(27.2), t), Math.round(85 * ss(T(25.8), T(27.2), t)) + ' s');
    txt('más rápido de lo que llega a la sangre', W / 2, y0 + 120, 40, { a: a * ss(T(27.6), T(27.9), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(29.3), T(33.2), .2); txt('EL SABOR ÁCIDO', W / 2, y0 - 40, 76, { a, fill: GRN }); txt('dispara un reflejo que lo apaga', W / 2, y0 + 50, 46, { a, weight: 600, font: 'Inter' });
    const b = a * ss(T(31.9), T(32.2), t); box(W / 2 - 300, 1340, 600, 330, b); sw(W / 2 - 140, 1505, b, false); txt('interruptor', W / 2 + 90, 1470, 44, { a: b, weight: 700, font: 'Inter' }); txt('APAGADO', W / 2 + 90, 1540, 52, { a: b, fill: GRN }); }
  { const a = win(t, T(33.3), T(39.8), .2); txt('¿QUÉ FUNCIONA?', W / 2, y0 - 30, 86, { a, fill: COP, glow: 8 }); box(90, 1330, 900, 360, a);
    check(160, 1420, 'Estirar suave el músculo', a * ss(T(34.2), T(34.5), t)); check(160, 1510, 'Entrenar a ritmo de carrera', a * ss(T(35.9), T(36.2), t)); check(160, 1600, '🍌 El plátano, de postre', a * ss(T(38.1), T(38.4), t), COP); }
  { const a = win(t, T(40.0), T(42.3), .15); txt('¿DÓNDE TE DAN', W / 2, y0 - 40, 84, { a }); txt('A TI LOS CALAMBRES?', W / 2, y0 + 50, 74, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(41.2), T(41.5), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(42.4), T(42.9), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(43.8), T(44.1), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
