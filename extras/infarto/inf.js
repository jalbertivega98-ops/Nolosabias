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
const BGU = { uRed: { value: 0 } };
const bg = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: BGU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uRed; varying vec3 vP; void main(){ float h = clamp(1.-abs(vP.y+.05)*1.6, 0., 1.); vec3 a = mix(vec3(.06,.14,.24), vec3(.28,.04,.05), uRed); vec3 c = mix(vec3(.008,.02,.04), a, h*h); gl_FragColor = vec4(c,1.); }' }));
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
  liver: wet(0x6a1d17), gut: wet(0xc26a5a, { emissive: 0xff7a20, emissiveIntensity: 0 }), kidney: wet(0x7e2520), spleen: wet(0x5b1826), pancreas: wet(0xd9a86c),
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
const M = {}, GL = [];
for (const n of 'skin,bone,heart,liver,gut,kidney,spleen,pancreas,adrenal,brain,lungL,lungR,bronchi,artery,vein,nerve'.split(',')) {
  let g = await load(n);
  if (n === 'skin') { g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5); g.computeVertexNormals();
    for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, glassMat(s)); m.renderOrder = s === THREE.BackSide ? 1 : 2; scene.add(m); GL.push(m); } continue; }
  if (n === 'heart') { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); const m = new THREE.Mesh(g, MAT.heart); m.position.copy(c); scene.add(m); M.heart = m; continue; }
  if (n.startsWith('lung')) g.computeVertexNormals();
  const m = new THREE.Mesh(g, MAT[n]); if (n.startsWith('lung')) { scene.add(m); GL.push(m); } else scene.add(m); M[n] = m;
}
const HC = M.heart.position.clone();

renderer.localClippingEnabled = true;
const CLIP = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
for (const k of ['artery', 'vein', 'bone', 'nerve', 'lungL', 'bronchi']) MAT[k].clippingPlanes = [CLIP];
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: .05, distanceFallOff: 1, thickness: 1, scale: 1.1 }); ao.blendIntensity = .9;
const aoR = ao.render.bind(ao); ao.render = (...a) => { GL.forEach(o => o.visible = false); aoR(...a); GL.forEach(o => o.visible = true); };
if (!Q.get('noao')) composer.addPass(ao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .4, .5, .85); composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- timeline (voice times + OFF) ----------
const T = x => x + OFF;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
// camera keys: [t, pos, target, fov]
const CK = [
  [0, [1.1, 1.2, 4.2], [0, 1.0, 0], 32],
  [T(3.6), [.55, 1.33, 1.9], [0, 1.25, 0], 32],
  [T(6.4), [.2, 1.32, .62], [HC.x, HC.y, HC.z], 30],
  [T(10.6), [-.32, 1.36, .5], [HC.x, HC.y, HC.z], 30],
  [T(16.6), [.25, 1.34, .45], [HC.x, HC.y, HC.z], 30],
  [T(18.4), [-.3, 1.14, .62], [0, 1.08, 0], 32],
  [T(22.2), [-.2, 1.12, .7], [0, 1.1, 0], 32],
  [T(23.6), [.55, 1.1, 1.4], [0, 1.15, 0], 34],
  [T(25.3), [.35, 1.68, .55], [0, 1.62, 0], 30],
  [T(28.4), [.28, 1.67, .5], [0, 1.62, 0], 30],
  [T(29.7), [.5, 1.28, -1.05], [0, 1.15, -.03], 30],
  [T(31.5), [.9, 1.3, 2.4], [0, 1.15, 0], 32],
  [T(36.4), [.6, 1.4, 1.3], [.06, 1.35, 0], 32],
  [T(43.0), [.25, 1.33, .6], [HC.x, HC.y, HC.z], 30],
  [T(46.4), [.3, 1.3, .75], [HC.x, HC.y, HC.z], 30],
  [T(50), [1.1, 1.2, 4.2], [0, 1.0, 0], 32],
];
const V = a => new THREE.Vector3(...a);
function camAt(t) {
  let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [a, b] = [CK[i], CK[i + 1]]; const k = ss(a[0], b[0], t);
  const p = V(a[1]).lerp(V(b[1]), k), q = V(a[2]).lerp(V(b[2]), k);
  // gentle drift
  p.x += Math.sin(t * .35) * .02; p.y += Math.sin(t * .27) * .01;
  camera.position.copy(p); camera.fov = a[3] + (b[3] - a[3]) * k; camera.updateProjectionMatrix(); camera.lookAt(q);
}

// ---------- HUD ----------
const hud = document.createElement('canvas'); hud.width = W; hud.height = H; const g = hud.getContext('2d');
const out = document.createElement('canvas'); out.width = W; out.height = H; const o2 = out.getContext('2d');
await document.fonts.load('800 60px Montserrat'); await document.fonts.load('600 40px Inter');
const COP = '#e3a372', RED = '#ff3b45', WHITE = '#f4f7fb';
function txt(s, x, y, size, { weight = 800, font = 'Montserrat', fill = WHITE, a = 1, align = 'center', glow = 0, spacing = 0 } = {}) {
  if (a <= .01) return; g.save(); g.globalAlpha = a; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill;
  if (spacing) g.letterSpacing = spacing + 'px'; g.shadowColor = glow ? fill : 'rgba(0,0,0,.65)'; g.shadowBlur = glow || 18; g.fillText(s, x, y); g.restore();
}
function box(x, y, w, h, a, col = 'rgba(6,12,22,.62)', stroke = 'rgba(227,163,114,.55)') { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = col; g.strokeStyle = stroke; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.stroke(); g.restore(); }
function bands() { const gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(2,6,14,.7)'); gr.addColorStop(1, 'rgba(2,6,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 560);
  const gb = g.createLinearGradient(0, H - 520, 0, H); gb.addColorStop(0, 'rgba(2,6,14,0)'); gb.addColorStop(1, 'rgba(2,6,14,.6)'); g.fillStyle = gb; g.fillRect(0, H - 520, W, 520); }
function clock(x, y, r, a, hh = 22, mm = 0) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = COP; g.lineWidth = 7; g.shadowColor = COP; g.shadowBlur = 18;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; g.beginPath(); g.moveTo(x + Math.sin(an) * r * .82, y - Math.cos(an) * r * .82); g.lineTo(x + Math.sin(an) * r * .92, y - Math.cos(an) * r * .92); g.stroke(); }
  const ah = ((hh % 12) + mm / 60) / 12 * 6.283, am = mm / 60 * 6.283; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(ah) * r * .5, y - Math.cos(ah) * r * .5); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(am) * r * .75, y - Math.cos(am) * r * .75); g.stroke(); g.restore(); }
function ecg(x, y, w, h, t, bpm, a) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = RED; g.lineWidth = 6; g.shadowColor = RED; g.shadowBlur = 18; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= 200; i++) { const u = i / 200; const ph = ((t * bpm / 60) - u * 2.2) % 1; const p = (ph + 1) % 1;
    let v = 0; if (p < .04) v = -.15 * Math.sin(p / .04 * 3.14); else if (p < .08) v = 1 * Math.sin((p - .04) / .04 * 3.14); else if (p < .12) v = -.35 * Math.sin((p - .08) / .04 * 3.14); else if (p > .3 && p < .42) v = .22 * Math.sin((p - .3) / .12 * 3.14);
    const X = x + u * w, Y = y - v * h; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore(); }
function bars(x, y, w, h, a, k) { if (a <= .01) return; g.save(); g.globalAlpha = a; const n = 24, bw = w / n;
  const val = i => .45 + .12 * Math.sin(i * .7) + (i === 22 ? .55 : i === 21 || i === 23 ? .22 : 0) + (i === 8 ? .12 : 0);
  for (let i = 0; i < n; i++) { const hh = h * Math.min(1, val(i) / 1.05) * ss(i / n * .6, i / n * .6 + .4, k); g.fillStyle = i === 22 ? RED : 'rgba(160,200,235,.55)'; if (i === 22) { g.shadowColor = RED; g.shadowBlur = 24; } else g.shadowBlur = 0;
    g.beginPath(); g.roundRect(x + i * bw + 3, y - hh, bw - 6, hh, 5); g.fill(); }
  g.shadowBlur = 0; g.font = '600 28px Inter'; g.fillStyle = 'rgba(230,240,250,.8)'; g.textAlign = 'center'; for (const hr of [0, 6, 12, 18, 22]) g.fillText(hr + 'h', x + (hr + .5) * bw, y + 34); g.restore(); }
function check(x, y, s, a, on) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = on ? RED : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.restore();
  txt(s, x + 40, y + 2, 46, { align: 'left', a, weight: 700 }); }
function logo(x, y, a, s = 1) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = COP; g.lineWidth = 8 * s; g.shadowColor = COP; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, 70 * s, 0, 7); g.stroke(); g.fillStyle = COP; g.beginPath(); g.arc(x + 70 * s * Math.cos(-.8), y + 70 * s * Math.sin(-.8), 12 * s, 0, 7); g.fill(); g.restore();
  txt('¿NO LO SABÍAS?', x, y + 140 * s, 64 * s, { a, fill: WHITE, spacing: 4 }); }

const BEAT = t => t < T(16.9) ? 72 : t < T(25) ? 88 : t < T(31.6) ? 112 : t < T(36.6) ? 80 : t < T(46.2) ? 128 : 76;
let phase = 0, lastT = 0;
function beatPhase(t) { // integrate bpm so phase is continuous
  const dt = 1 / 30; while (lastT < t) { phase += BEAT(lastT) / 60 * dt; lastT += dt; } return phase % 1; }
function frame(t) {
  camAt(t);
  const ph = beatPhase(t), pulse = Math.exp(-ph * 9) + .5 * Math.exp(-Math.max(0, ph - .18) * 12) * (ph > .18 ? 1 : 0);
  // heart
  const heartFocus = win(t, T(3.8), T(16.8), .6) + win(t, T(36.6), T(48), .6);
  M.heart.scale.setScalar(1 + .045 * pulse);
  MAT.heart.emissiveIntensity = .08 + (.25 + .9 * heartFocus) * pulse * (.4 + .6 * heartFocus);
  // gut glow (cena)
  MAT.gut.emissiveIntensity = .9 * win(t, T(17.6), T(22.2), .5) * (.7 + .3 * Math.sin(t * 4));
  // arteries (sal + alcohol, emociones aprietan)
  const art = win(t, T(22.4), T(31.4), .4); MAT.artery.emissiveIntensity = .12 + art * (.6 + .5 * pulse) + win(t, T(39.3), T(41), .3) * .9;
  // brain + adrenals (emociones)
  MAT.brain.emissiveIntensity = .05 + .5 * win(t, T(25), T(29), .4) * (.7 + .3 * Math.sin(t * 9));
  MAT.adrenal.emissiveIntensity = 2.2 * win(t, T(28.9), T(31.4), .3);
  // bones fade when looking inside
  const inside = 1 - win(t, T(3.9), T(16.7), .8) - win(t, T(17.5), T(22.3), .6) - win(t, T(42.6), T(47), .6) - win(t, T(25.2), T(31.3), .5);
  MAT.bone.opacity = .05 + .95 * Math.max(0, inside); MAT.lungL.opacity = .08 + .34 * Math.max(0, inside); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  BGU.uRed.value = win(t, T(36.8), T(46.3), .4) * (.5 + .5 * pulse);
  const hf = win(t, T(3.9), T(16.8), .4) + win(t, T(42.8), T(48), .4); CLIP.constant = hf > .5 ? .07 : 10;
  composer.render();

  // HUD
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  // hook
  txt('LA HORA CON MÁS', W / 2, y0 - 50, 72, { a: win(t, 0, T(3.7), .15) });
  txt('INFARTOS DEL AÑO', W / 2, y0 + 40, 84, { a: win(t, 0, T(3.7), .15), fill: RED, glow: 10 });
  { const a = win(t, T(2.3), T(3.7), .15); box(W / 2 - 250, 1420, 500, 120, a); txt('LUNES · 8:00', W / 2, 1482, 52, { a }); if (a > .01) { g.save(); g.globalAlpha = a * ss(T(3.1), T(3.4), t); g.strokeStyle = RED; g.lineWidth = 10; g.beginPath(); g.moveTo(W / 2 - 220, 1520); g.lineTo(W / 2 + 220, 1444); g.stroke(); g.restore(); } }
  { const a = win(t, T(3.8), T(6.6), .2); txt('NOCHEBUENA', W / 2, y0 - 40, 92, { a, fill: COP, glow: 8 }); clock(W / 2, 1500, 120, a); txt('22:00', W / 2, 1690, 64, { a }); }
  { const a = win(t, T(6.7), T(10.9), .2); txt('SUECIA · 16 AÑOS', W / 2, y0 - 60, 48, { a, fill: COP, spacing: 3 });
    const n = Math.round(283014 * ss(T(7.6), T(9.2), t)); txt(n.toLocaleString('es-ES'), W / 2, y0 + 30, 118, { a }); txt('INFARTOS ANALIZADOS', W / 2, y0 + 120, 40, { a, weight: 600, font: 'Inter', spacing: 3 }); }
  { const a = win(t, T(11), T(16.7), .2); txt('NOCHEBUENA', W / 2, y0 - 70, 50, { a, fill: COP, spacing: 3 }); txt('+37 %', W / 2, y0 + 30, 150, { a: a * ss(T(13.4), T(13.8), t), fill: RED, glow: 12 }); txt('DE RIESGO DE INFARTO', W / 2, y0 + 135, 42, { a: a * ss(T(13.4), T(13.8), t), weight: 600, font: 'Inter', spacing: 2 });
    const b = win(t, T(14.5), T(16.7), .2); box(110, 1330, 860, 360, b); bars(160, 1600, 760, 230, b, ss(T(14.5), T(15.6), t)); txt('PICO: 22:00', W / 2, 1385, 40, { a: b * ss(T(15.6), T(16), t), fill: RED }); }
  { const a = win(t, T(16.9), T(17.5), .15); txt('¿POR QUÉ?', W / 2, y0, 110, { a, fill: COP, glow: 8 }); }
  { const a = win(t, T(17.6), T(22.3), .2); txt('1 · LA CENA', W / 2, y0 - 30, 84, { a, fill: COP }); txt('el corazón bombea más', W / 2, y0 + 60, 46, { a: a * ss(T(19.9), T(20.3), t), weight: 600, font: 'Inter' }); }
  { const a = win(t, T(22.4), T(25), .2); txt('2 · SAL Y ALCOHOL', W / 2, y0 - 30, 78, { a, fill: COP }); txt('TENSIÓN ↑', W / 2, y0 + 70, 70, { a: a * ss(T(24.2), T(24.5), t), fill: RED, glow: 8 }); }
  { const a = win(t, T(25.1), T(31.5), .2); txt('3 · EMOCIONES', W / 2, y0 - 30, 84, { a, fill: COP }); txt('nervios · estrés · discusiones', W / 2, y0 + 60, 44, { a: a * ss(T(26.2), T(26.6), t), weight: 600, font: 'Inter' });
    txt('ADRENALINA', W / 2, 1560, 90, { a: a * ss(T(29.4), T(29.8), t), fill: '#ffc040', glow: 14 }); }
  { const a = win(t, T(31.7), T(36.5), .2); txt('MÁS RIESGO', W / 2, y0 - 30, 84, { a, fill: COP }); box(140, 1320, 800, 330, a);
    check(230, 1400, '+75 años', a * ss(T(32.9), T(33.2), t), 1); check(230, 1490, 'Diabetes', a * ss(T(34.8), T(35.1), t), 1); check(230, 1580, 'Problemas de corazón', a * ss(T(35.5), T(35.8), t), 1); }
  { const a = win(t, T(36.6), T(43), .2); txt('SI ALGUIEN EN LA MESA…', W / 2, y0 - 40, 62, { a, fill: COP }); box(110, 1230, 860, 520, a, 'rgba(30,4,8,.6)', 'rgba(255,59,69,.7)');
    const it = [['Presión en el pecho', 38.2], ['Dolor al brazo', 40.1], ['…o a la mandíbula', 40.6], ['Sudor frío', 41.4], ['Le falta el aire', 42.4]];
    it.forEach(([s, ti], i) => check(200, 1320 + i * 92, s, a * ss(T(ti), T(ti + .25), t), 1)); }
  { const a = win(t, T(43), T(46.3), .15); const fl = .75 + .25 * Math.sin(t * 14); txt('LLAMA AL', W / 2, y0 - 50, 64, { a }); txt('112', W / 2, y0 + 110, 230, { a: a * fl, fill: RED, glow: 24 }); txt('no esperes a que acabe la cena', W / 2, 1560, 46, { a: a * ss(T(45.1), T(45.4), t), weight: 600, font: 'Inter' }); }
  { const a = ss(T(46.5), T(46.9), t); txt('COMPÁRTELO', W / 2, y0 - 30, 92, { a, fill: COP, glow: 8 }); txt('con quien cene contigo esta noche', W / 2, y0 + 65, 44, { a, weight: 600, font: 'Inter' }); { const la = ss(T(47.6), T(48.2), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); } }
  // ECG strip during heart parts
  ecg(140, 1180, 800, 70, t, BEAT(t), .8 * (win(t, T(6.7), T(10.9), .3) + win(t, T(25.1), T(31.4), .3)));

  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame;
window.cover = () => { const d = frame(T(14.0)); return d; };
window.READY = true;
