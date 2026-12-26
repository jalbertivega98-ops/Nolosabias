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


// ---------- estirar assets ----------
const T = x => x + OFF, DUR = 1556 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const ld = async (n, c, o = {}) => { let gq = await load(n); gq.deleteAttribute('normal'); gq = mergeVertices(gq, 1e-5); gq.computeVertexNormals(); gq.computeBoundingBox(); const cc = gq.boundingBox.getCenter(new THREE.Vector3()); gq.translate(-cc.x, -cc.y, -cc.z); const m = new THREE.Mesh(gq, wet(c, o)); m.position.copy(cc); BODY.add(m); return m; };
const legs = await ld('legs', 0xa82c28, { emissive: 0xff6020, emissiveIntensity: 0 });
const hams = await ld('hams', 0xa82c28, { emissive: 0xff6020, emissiveIntensity: 0 });
// Achilles "spring": helix tubes at both heels
const SPU = { uA: { value: 0 }, uT: { value: 0 }, uE: { value: 1 } };
const springMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: SPU,
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uA; uniform float uT; uniform float uE; varying vec2 vU; void main(){ float p = pow(max(0., sin(vU.x*20. - uT*8.)), 4.)*uE; vec3 c = mix(vec3(1.,.75,.35), vec3(.4,1.,.6), uE); gl_FragColor = vec4(c*(.7+2.*p), uA*(.55+.45*p)); }' });
const springs = [-1, 1].map(sx => { class H extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * Math.PI * 2 * 7; return o.set(Math.cos(a) * .011, -u * .17, Math.sin(a) * .011); } }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new H(), 400, .0022, 8), springMat); m.position.set(sx * .052, .235, -.068); m.renderOrder = 6; BODY.add(m); return m; });
// ---------- camera ----------
const CK = [
  [0, [.0, .75, 2.6], [0, .6, 0], 32],
  [T(5.6), [.4, .8, 2.4], [0, .62, 0], 32],
  [T(6.6), [.0, 1.0, 3.7], [0, .93, 0], 32],
  [T(17.5), [-.3, 1.0, 3.5], [0, .93, 0], 32],
  [T(18.6), [.75, .62, -1.0], [.07, .58, -.04], 32],
  [T(24.2), [.8, .6, -.95], [.07, .58, -.04], 32],
  [T(25.2), [.42, .2, -.42], [.05, .15, -.07], 28],
  [T(30.3), [.45, .2, -.45], [.05, .15, -.07], 28],
  [T(31.2), [.5, .85, 2.6], [0, .72, 0], 32],
  [T(39.4), [.45, .85, 2.5], [0, .72, 0], 32],
  [T(40.2), [-.6, 1.0, 3.2], [0, .93, 0], 32],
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
function thermo(x, y, a, k) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#f4f7fb'; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 26, y - 230, 52, 240, 26); g.stroke(); g.beginPath(); g.arc(x, y + 30, 42, 0, 7); g.stroke();
  const col = k > .5 ? '#ff7a3a' : CY; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 18; g.beginPath(); g.arc(x, y + 30, 32, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 14, y - 220 * k, 28, 220 * k + 20, 14); g.fill(); g.restore(); }
function frame(t) {
  camAt(t); BGU.uT.value = t; SPU.uT.value = t;
  const move = win(t, T(31.9), T(39.4), .5); BODY.position.y = .012 * Math.abs(Math.sin(t * Math.PI * 1.5)) * move;
  const hold = win(t, T(18.7), T(24.3), .5); hams.scale.set(1 - .05 * hold, 1 + .1 * hold, 1 - .05 * hold);
  const warm = win(t, T(36.6), T(39.4), .4);
  for (const m of [legs, hams]) m.material.emissive.set(warm > .05 ? 0xff6020 : 0x3080ff);
  hams.material.emissiveIntensity = warm * .6 + hold * .25 * (.5 + .5 * Math.sin(t * 2)); legs.material.emissiveIntensity = warm * .6 + .12 * move * Math.abs(Math.sin(t * 4.7));
  const sp = win(t, T(24.6), T(30.6), .4); SPU.uA.value = sp; springs.forEach(s => s.visible = sp > .01);
  const loose = ss(T(27.8), T(28.6), t); SPU.uE.value = 1 - .7 * loose;
  const bounce = Math.sin(t * 6) * (1 - .6 * loose); springs.forEach(s => s.scale.set(1 + .1 * loose, 1 + .12 * bounce * (1 - loose) + .15 * loose, 1 + .1 * loose));
  const inside = 1 - win(t, T(18.6), T(30.6), .5); MAT.bone.opacity = .15 + .85 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(2.7), .12); txt('ESTIRAR ANTES DE CORRER', W / 2, y0 - 50, 62, { a, fill: COP, glow: 8 }); txt('NO TE PROTEGE', W / 2, y0 + 35, 80, { a: a * ss(T(.9), T(1.1), t) }); txt('DE LAS LESIONES', W / 2, y0 + 115, 70, { a: a * ss(T(1.8), T(2.0), t), fill: RED }); txt('🛡️', W / 2, 1460, 170, { a }); cross(W / 2, 1460, 110, a * ss(T(1.9), T(2.1), t)); }
  { const a = win(t, T(2.8), T(5.6), .12); txt('Y SI LO AGUANTAS MUCHO', W / 2, y0 - 20, 60, { a }); txt('TE QUITA FUERZA', W / 2, y0 + 65, 90, { a: a * ss(T(4.5), T(4.7), t), fill: RED, glow: 10 }); }
  { const a = win(t, T(5.9), T(10.9), .15); txt('2000 · AUSTRALIA', W / 2, y0 - 50, 80, { a, fill: COP, glow: 8 }); txt('+1.500 reclutas del ejército', W / 2, y0 + 35, 52, { a: a * ss(T(7.7), T(8.0), t), weight: 700, font: 'Inter' }); txt('12 SEMANAS', W / 2, y0 + 120, 72, { a: a * ss(T(9.9), T(10.2), t), fill: YEL }); }
  { const a = win(t, T(11.1), T(14.5), .12); box(90, 1330, 900, 340, a); txt('🧘 la mitad estiraba', W / 2, 1430, 54, { a: a * ss(T(11.3), T(11.6), t), weight: 700, font: 'Inter' }); txt('🏃 la otra mitad, no', W / 2, 1560, 54, { a: a * ss(T(13.3), T(13.6), t), weight: 700, font: 'Inter' }); txt('ANTES DE CADA SESIÓN', W / 2, y0, 66, { a, fill: COP }); }
  { const a = win(t, T(14.7), T(17.6), .12); txt('¿RESULTADO?', W / 2, y0 - 40, 70, { a }); txt('LAS MISMAS LESIONES', W / 2, y0 + 50, 74, { a: a * ss(T(15.7), T(15.9), t), fill: RED, glow: 8 });
    box(110, 1380, 860, 290, a); const k = .45 * ss(T(15.8), T(16.6), t); bar(170, 1480, 740, a, k, RED, '🧘 estiraban', ''); bar(170, 1600, 740, a, k, RED, '🏃 no estiraban', ''); }
  { const a = win(t, T(17.8), T(24.4), .15); txt('Y HAY MÁS:', W / 2, y0 - 50, 66, { a, fill: COP }); txt('+1 MINUTO ESTIRANDO', W / 2, y0 + 30, 74, { a: a * ss(T(18.8), T(19.1), t) }); txt('deja el músculo flojo un rato', W / 2, y0 + 110, 48, { a: a * ss(T(20.6), T(20.9), t), weight: 700, font: 'Inter', fill: CY });
    const b = a * ss(T(22.5), T(22.8), t); box(90, 1380, 900, 280, b); txt('↓ saltas menos', W / 2, 1470, 52, { a: b, weight: 700, font: 'Inter', fill: RED }); txt('↓ esprintas peor', W / 2, 1570, 52, { a: b * ss(T(23.4), T(23.7), t), weight: 700, font: 'Inter', fill: RED }); }
  { const a = win(t, T(24.6), T(30.6), .15); txt('MÚSCULO + TENDÓN', W / 2, y0 - 40, 74, { a }); txt('= UN MUELLE', W / 2, y0 + 50, 96, { a: a * ss(T(26.7), T(26.9), t), fill: GRN, glow: 10 });
    txt('si lo aflojas, te devuelve menos energía', W / 2, y0 + 135, 42, { a: a * ss(T(27.8), T(28.1), t), weight: 700, font: 'Inter' }); box(110, 1480, 860, 190, a); bar(170, 1590, 740, a, .85 - .5 * ss(T(29.3), T(30.0), t), (t < T(29.4) ? GRN : YEL), '⚡ energía devuelta', ''); }
  { const a = win(t, T(30.9), T(36.6), .15); txt('¿QUÉ SÍ FUNCIONA?', W / 2, y0 - 40, 76, { a, fill: COP, glow: 8 }); txt('calentar en movimiento', W / 2, y0 + 45, 56, { a: a * ss(T(32.0), T(32.3), t), weight: 700, font: 'Inter', fill: GRN }); box(90, 1250, 900, 450, a);
    check(160, 1330, 'Trotar suave', a * ss(T(33.5), T(33.8), t)); check(160, 1430, 'Rodillas arriba', a * ss(T(34.3), T(34.6), t)); check(160, 1530, 'Zancadas', a * ss(T(35.2), T(35.5), t)); check(160, 1630, 'Saltitos', a * ss(T(35.8), T(36.1), t)); }
  { const a = win(t, T(36.7), T(39.5), .12); txt('SUBE LA TEMPERATURA', W / 2, y0 - 30, 70, { a, fill: '#ff8a4a', glow: 8 }); txt('y prepara el músculo para el gesto', W / 2, y0 + 55, 44, { a: a * ss(T(38.2), T(38.5), t), weight: 700, font: 'Inter' }); box(W / 2 - 150, 1250, 300, 420, a); thermo(W / 2, 1560, a, .25 + .65 * ss(T(36.9), T(38.0), t)); }
  { const a = win(t, T(39.6), T(45.4), .15); txt('¿Y LOS ESTIRAMIENTOS?', W / 2, y0 - 40, 66, { a }); txt('MEJOR EN OTRO MOMENTO', W / 2, y0 + 45, 66, { a: a * ss(T(41.0), T(41.3), t), fill: COP });
    txt('con el tiempo: + flexibilidad', W / 2, y0 + 125, 48, { a: a * ss(T(42.3), T(42.6), t), weight: 700, font: 'Inter', fill: GRN }); txt('🛡️', W / 2, 1460, 170, { a: a * ss(T(43.9), T(44.2), t) }); cross(W / 2, 1460, 110, a * ss(T(44.6), T(44.8), t)); txt('no son un escudo', W / 2, 1640, 50, { a: a * ss(T(44.3), T(44.6), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(45.6), T(47.9), .15); txt('¿TÚ ESTIRAS', W / 2, y0 - 40, 86, { a }); txt('ANTES O DESPUÉS?', W / 2, y0 + 50, 80, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(47.3), T(47.6), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(48.3), T(48.8), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(49.2), T(49.5), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
