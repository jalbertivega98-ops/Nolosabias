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


// ---------- abdominales assets ----------
const T = x => x + OFF, DUR = 1478 / 30;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const win = (t, a, b, f = .3) => ss(a - f, a, t) * (1 - ss(b, b + f, t));
BGU.uDepth.value = .7;
const rnd = (() => { let s = 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
const SKG = GL[0].geometry, SP = SKG.attributes.position, SN = SKG.attributes.normal;
// fat everywhere under the skin, tagged by region: 0 belly, 1 rest of trunk, 2 arms, 3 left leg, 4 right leg
const FAT = [];
for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i); let reg = -1;
  if (y > .92 && y < 1.17 && Math.abs(x) < .17 && z > -.03 && SN.getZ(i) > -.2) reg = 0;
  else if (y > .85 && y < 1.4 && Math.abs(x) < .17) reg = 1;
  else if (y > 1.12 && y < 1.42 && Math.abs(x) > .17) reg = 2;
  else if (y > .45 && y < .88 && Math.abs(x) < .17) reg = x > 0 ? 3 : 4;
  if (reg < 0) continue; const keep = [1, .22, .3, .3, .3][reg]; if (rnd() > keep) continue;
  FAT.push({ p: new THREE.Vector3(x - SN.getX(i) * .012, y - SN.getY(i) * .012, z - SN.getZ(i) * .012), reg, r: (reg ? .005 : .007) + rnd() * .006 }); }
while (FAT.length > 1700) FAT.splice(Math.floor(rnd() * FAT.length), 1);
const fatMat = wet(0xe3a640, { emissive: 0xff9a00, emissiveIntensity: .1, roughness: .32, transparent: true, opacity: .78 });
const fat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), fatMat, FAT.length); fat.renderOrder = 3; BODY.add(fat);
const DM = new THREE.Object3D();
function setFat(sc, glow) { for (let i = 0; i < FAT.length; i++) { const f = FAT[i]; DM.position.copy(f.p); DM.scale.setScalar(f.r * sc[f.reg]); DM.updateMatrix(); fat.setMatrixAt(i, DM.matrix); } fat.instanceMatrix.needsUpdate = true; fatMat.emissiveIntensity = .1 + glow; }
// abs: rectus abdominis segments (procedural, the dataset has no rectus) + real external obliques
const absMat = wet(0xa82c28, { emissive: 0xff3010, emissiveIntensity: 0, roughness: .42 });
absMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat fib = sin(vWP.x*1500. + sin(vWP.y*60.)*2.); diffuseColor.rgb *= .86 + .14*fib;'); };
function organic(gm, w, h) { const p = gm.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const bx = Math.cos(Math.min(1, Math.abs(x) / (w * .5)) * Math.PI / 2), by = Math.cos(Math.min(1, Math.abs(y) / (h * .5)) * Math.PI / 2);
  if (z > 0) p.setZ(i, z + .006 * bx * by); p.setX(i, x * (1 - .12 * (y / h + .5))); } gm.computeVertexNormals(); return gm; }
const skinZ = (x, y) => { let m = -1; for (let i = 0; i < SP.count; i++) if (Math.abs(SP.getX(i) - x) < .012 && Math.abs(SP.getY(i) - y) < .012 && SN.getZ(i) > 0) m = Math.max(m, SP.getZ(i)); return m; };
const ABS = new THREE.Group(); BODY.add(ABS);
let OG = await load('obl'); OG.deleteAttribute('normal'); OG = mergeVertices(OG, 1e-5); OG.computeVertexNormals();
{ const p = OG.attributes.position, n = OG.attributes.normal; const rows = [1.235, 1.17, 1.10, 1.03, .94];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (n.getZ(i) < .3 || Math.abs(x) > .075 || y < .93 || y > 1.24) continue;
    let r = 0; while (r < 3 && y < rows[r + 1]) r++; const y0 = rows[r], y1 = rows[r + 1]; const v = (y - y1) / (y0 - y1); const u = (Math.abs(x) - .006) / .066;
    if (u < 0) { p.setZ(i, z - .002); continue; } const bump = Math.sin(Math.PI * Math.min(1, Math.max(0, v))) ** .6 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** .6;
    p.setZ(i, z + .011 * bump - .002); } OG.computeVertexNormals(); }
const obl = new THREE.Mesh(OG, absMat); BODY.add(obl); ABS.add(obl.clone()); ABS.children[0].visible = false;
let LG = await load('legsL'); LG.deleteAttribute('normal'); LG = mergeVertices(LG, 1e-5); LG.computeVertexNormals(); const legMat = wet(0xa82a26, { emissive: 0xff5020, emissiveIntensity: 0, transparent: true, opacity: 0 }); const legL = new THREE.Mesh(LG, legMat); BODY.add(legL);
// particles: fat leaving from everywhere towards the bloodstream
const NP = 3000; const PG = new THREE.BufferGeometry(); const PPOS = new Float32Array(NP * 3), PA = new Float32Array(NP), PS = new Float32Array(NP);
PG.setAttribute('position', new THREE.BufferAttribute(PPOS, 3)); PG.setAttribute('aA', new THREE.BufferAttribute(PA, 1)); PG.setAttribute('aS', new THREE.BufferAttribute(PS, 1));
const pts = new THREE.Points(PG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float aA; attribute float aS; varying float vA; void main(){ vA=aA; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aS*3200./-mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); float a = smoothstep(.5,.0,r); a=a*a; gl_FragColor = vec4(vec3(1.,.75,.25)*(1.+1.5*smoothstep(.25,0.,r)), a*vA); }' }));
pts.renderOrder = 5; pts.frustumCulled = false; BODY.add(pts);
const PAR = []; for (let i = 0; i < NP; i++) { const f = FAT[Math.floor(rnd() * FAT.length)]; const hc = M.heart.position;
  PAR.push({ reg: f.reg, s: -1 + rnd() * (DUR + 1), d: 1.4 + rnd() * .6, c: new THREE.CatmullRomCurve3([f.p, f.p.clone().lerp(hc, .35).add(new THREE.Vector3(0, 0, -.02)), hc.clone().add(new THREE.Vector3((rnd() - .5) * .03, (rnd() - .5) * .03, 0))]), sz: .009 + rnd() * .006 }); }
const TMP = new THREE.Vector3();
function setPts(t, rate) { for (let i = 0; i < NP; i++) { const p = PAR[i]; const k = (t - p.s) / p.d; if (k <= 0 || k >= 1) { PA[i] = 0; continue; } const r = rate(p.reg, p.s); if (i % 100 >= r * 100) { PA[i] = 0; continue; }
  p.c.getPoint(k, TMP); PPOS.set([TMP.x, TMP.y, TMP.z], i * 3); PA[i] = Math.min(1, k * 8, (1 - k) * 4) * .9; PS[i] = p.sz; }
  PG.attributes.position.needsUpdate = PG.attributes.aA.needsUpdate = PG.attributes.aS.needsUpdate = true; }
// ---------- camera ----------
const CK = [
  [0, [.0, 1.1, 1.6], [0, 1.08, .05], 32],
  [T(3.2), [.2, 1.1, 1.5], [0, 1.08, .05], 32],
  [T(4.4), [.0, 1.0, 3.6], [0, .93, 0], 32],
  [T(11.9), [.3, 1.0, 3.4], [0, .93, 0], 32],
  [T(12.8), [.35, 1.1, .85], [0, 1.08, .06], 30],
  [T(14.4), [.38, 1.1, .9], [0, 1.08, .06], 30],
  [T(15.3), [-.4, 1.0, 3.4], [0, .92, 0], 32],
  [T(26.4), [.4, 1.0, 3.3], [0, .92, 0], 32],
  [T(27.4), [.9, 1.1, 1.3], [0, 1.08, 0], 32],
  [T(32.2), [.9, 1.1, 1.25], [0, 1.08, 0], 32],
  [T(33.2), [.12, 1.1, 1.2], [0, 1.09, .05], 30],
  [T(35.2), [.16, 1.1, 1.15], [0, 1.09, .05], 30],
  [T(36.2), [-.5, 1.0, 3.2], [0, .93, 0], 32],
  [T(40.1), [-.4, 1.0, 3.2], [0, .93, 0], 32],
  [T(41.0), [.25, 1.1, 1.4], [0, 1.08, .04], 32],
  [T(43.2), [.25, 1.1, 1.45], [0, 1.08, .04], 32],
  [T(44.0), [0, 1.03, 3.6], [0, .97, 0], 32],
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
function cal(x, y, a, k) { if (a <= .01) return; for (let w = 0; w < 6; w++) for (let d = 0; d < 7; d++) { const i = w * 7 + d, on = d < 5 && i / 42 < k; g.save(); g.globalAlpha = a; g.fillStyle = on ? COP : 'rgba(255,255,255,.12)'; if (on) { g.shadowColor = COP; g.shadowBlur = 10; } g.beginPath(); g.roundRect(x + d * 100, y + w * 62, 84, 48, 10); g.fill(); g.restore(); } }
function frame(t) {
  camAt(t); BGU.uT.value = t;
  // fat scale per region over the story
  const lose = ss(T(23.4), T(25.4), t) * (1 - ss(T(26.6), T(27.6), t));
  const reveal = win(t, T(32.6), T(35.3), .5);
  const last = ss(T(41.3), T(42.8), t) * (1 - ss(T(43.3), T(44), t));
  const belly = (1 - .7 * reveal) * (1 - .15 * lose) * (1 - .35 * last + .0), trunk = (1 - .4 * lose) * (1 - .5 * reveal) * (1 - .5 * last), arms = (1 - .5 * lose) * (1 - .55 * last);
  setFat([belly, trunk, arms, 1 - .5 * last, 1 - .1 * lose - .5 * last], .3 * win(t, T(9.2), T(14), .4));
  fatMat.opacity = .78 * (1 - .8 * reveal);
  const crunch = win(t, T(3.5), T(14.0), .4) + win(t, T(26.6), T(32.2), .4) + win(t, T(32.6), T(35.3), .4);
  const pulse = Math.max(0, Math.sin(t * Math.PI * 1.3)); obl.scale.set(1, 1, 1 + .03 * crunch * pulse);
  absMat.emissiveIntensity = .03 + .28 * Math.min(1, crunch) * pulse + .1 * reveal;
  const legA = win(t, T(20.1), T(26.6), .5); legMat.opacity = legA; legL.visible = legA > .01; legMat.depthWrite = legA > .95; legMat.emissiveIntensity = legA * (.3 + .3 * Math.max(0, Math.sin(t * 5)));
  setPts(t, (reg, s) => { const all = win(s, T(14.6), T(19.6), .4) * .9; const leg = win(s, T(23.2), T(26.4), .3) * (reg === 2 || reg === 1 ? .9 : 0); return Math.max(all, leg); });
  MAT.bone.opacity = .2 + .7 * (1 - win(t, T(9.0), T(44), .5)) + .5 * win(t, T(29.8), T(32.2), .3); MAT.bone.depthWrite = MAT.bone.opacity > .9;
  MAT.bone.emissive = MAT.bone.emissive || new THREE.Color(); MAT.bone.emissive.set(0x40ff90); MAT.bone.emissiveIntensity = .25 * win(t, T(29.8), T(32.2), .3);
  MAT.gut.opacity = .5; MAT.gut.depthWrite = false;
  composer.render();
  g.clearRect(0, 0, W, H); if (window.NOHUD) { o2.drawImage(renderer.domElement, 0, 0); return out.toDataURL('image/jpeg', .95); } bands();
  const y0 = 330;
  { const a = win(t, 0, T(3.3), .12); txt('HACER ABDOMINALES', W / 2, y0 - 50, 78, { a, fill: COP, glow: 8 }); txt('NO TE QUITA LA BARRIGA', W / 2, y0 + 35, 62, { a: a * ss(T(.9), T(1.1), t) }); txt('ni un centímetro', W / 2, y0 + 115, 56, { a: a * ss(T(2.1), T(2.4), t), fill: RED, weight: 700, font: 'Inter' }); }
  { const a = win(t, T(3.5), T(9.0), .15); txt('2011 · EE. UU.', W / 2, y0 - 50, 84, { a, fill: COP, glow: 8 }); txt('abdominales 5 días por semana', W / 2, y0 + 35, 48, { a: a * ss(T(6.1), T(6.4), t), weight: 700, font: 'Inter' }); txt('DURANTE 6 SEMANAS', W / 2, y0 + 115, 62, { a: a * ss(T(7.8), T(8.1), t), fill: YEL });
    const b = a * ss(T(5.3), T(5.6), t); box(W / 2 - 390, 1260, 780, 440, b); cal(W / 2 - 340, 1300, b, ss(T(6.6), T(8.5), t)); }
  { const a = win(t, T(9.2), T(12.0), .15); txt('¿LA GRASA DE LA BARRIGA?', W / 2, y0 - 30, 62, { a }); txt('IGUAL', W / 2, y0 + 60, 120, { a: a * ss(T(10.4), T(10.6), t), fill: RED, glow: 10 }); txt('que el grupo que no hizo nada', W / 2, y0 + 150, 46, { a: a * ss(T(10.9), T(11.2), t), weight: 700, font: 'Inter' });
    box(110, 1380, 860, 290, a); const k = .7 * ss(T(9.6), T(10.4), t); bar(170, 1480, 740, a, k, YEL, '💪 con abdominales', ''); bar(170, 1600, 740, a, k, YEL, '🛋️ sin hacer nada', ''); }
  { const a = win(t, T(12.2), T(14.4), .12); txt('LA GRASA NO SE QUEMA', W / 2, y0 - 30, 68, { a, fill: YEL, glow: 6 }); txt('donde mueves el músculo', W / 2, y0 + 55, 56, { a: a * ss(T(13.3), T(13.5), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(14.6), T(19.9), .15); txt('CUANDO GASTAS ENERGÍA', W / 2, y0 - 50, 62, { a }); txt('LA SACA DE TODAS PARTES', W / 2, y0 + 30, 64, { a: a * ss(T(16.1), T(16.3), t), fill: YEL, glow: 8 });
    const b = a * ss(T(17.6), T(17.9), t); box(W / 2 - 330, 1380, 660, 280, b); txt('el orden lo deciden', W / 2, 1460, 44, { a: b, weight: 700, font: 'Inter' }); txt('🧬 genes  +  hormonas', W / 2, 1570, 56, { a: b * ss(T(18.4), T(18.7), t), fill: COP }); }
  { const a = win(t, T(20.1), T(26.5), .15); txt('ENTRENARON', W / 2, y0 - 50, 66, { a }); txt('SOLO UNA PIERNA', W / 2, y0 + 30, 86, { a: a * ss(T(21.0), T(21.2), t), fill: COP, glow: 8 }); txt('durante 12 semanas', W / 2, y0 + 115, 48, { a: a * ss(T(22.1), T(22.4), t), weight: 700, font: 'Inter' });
    const b = a * ss(T(23.4), T(23.7), t); box(110, 1380, 860, 290, b); check(170, 1460, 'grasa en brazos y tronco', b, GRN, 44); txt('✕', 170, 1580, 54, { a: b * ss(T(25.8), T(26.1), t), fill: RED }); txt('en esa pierna', 210, 1582, 44, { a: b * ss(T(25.8), T(26.1), t), align: 'left', weight: 700 }); }
  { const a = win(t, T(26.6), T(32.2), .15); txt('¿PARA QUÉ SIRVEN?', W / 2, y0 - 40, 76, { a, fill: COP }); txt('ABDOMEN FUERTE', W / 2, y0 + 45, 86, { a: a * ss(T(28.5), T(28.7), t), fill: GRN, glow: 8 }); box(90, 1360, 900, 300, a);
    check(160, 1450, 'Protege la espalda', a * ss(T(30.0), T(30.3), t)); check(160, 1560, 'Mejora casi cualquier deporte', a * ss(T(30.8), T(31.1), t)); }
  { const a = win(t, T(32.6), T(35.3), .12); txt('LA TABLETA', W / 2, y0 - 40, 100, { a, fill: COP, glow: 10 }); txt('YA LA TIENES', W / 2, y0 + 50, 80, { a }); txt('está debajo de la grasa', W / 2, y0 + 135, 50, { a: a * ss(T(33.8), T(34.1), t), weight: 700, font: 'Inter', fill: YEL }); }
  { const a = win(t, T(35.4), T(40.1), .15); txt('PARA VERLA:', W / 2, y0 - 30, 86, { a, fill: COP, glow: 8 }); box(90, 1280, 900, 400, a);
    check(160, 1370, 'Comer algo menos de lo que gastas', a * ss(T(36.2), T(36.5), t), GRN, 40); check(160, 1480, 'Fuerza en todo el cuerpo', a * ss(T(37.7), T(38.0), t), GRN, 40); check(160, 1590, 'Dormir bien', a * ss(T(39.4), T(39.7), t), GRN, 40); }
  { const a = win(t, T(40.3), T(43.2), .15); txt('Y PACIENCIA', W / 2, y0 - 30, 86, { a, fill: GRN, glow: 8 }); txt('la barriga suele ser lo último en irse', W / 2, y0 + 55, 44, { a: a * ss(T(41.3), T(41.6), t), weight: 700, font: 'Inter' }); }
  { const a = win(t, T(43.4), T(45.6), .15); txt('¿CUÁNTOS ABDOMINALES', W / 2, y0 - 40, 66, { a }); txt('HACES AL DÍA?', W / 2, y0 + 50, 86, { a, fill: COP, glow: 8 }); txt('cuéntanoslo 👇', W / 2, 1560, 56, { a: a * ss(T(45.0), T(45.3), t), weight: 700, font: 'Inter' }); }
  { const la = ss(T(45.8), T(46.3), t); box(W / 2 - 300, 1270, 600, 380, la * .9, 'rgba(4,8,16,.78)'); logo(W / 2, 1400, la); txt('El mundo tiene más historias', W / 2, y0, 50, { a: ss(T(46.7), T(47.0), t), weight: 600, font: 'Inter' }); }
  txt('Anatomía: BodyParts3D, © DBCLS, CC BY 4.0', W / 2, H - 40, 22, { a: .55, weight: 500, font: 'Inter', fill: 'rgba(220,230,240,.8)' });
  o2.drawImage(renderer.domElement, 0, 0); o2.drawImage(hud, 0, 0);
  return out.toDataURL('image/jpeg', .93);
}
window.frame = frame; window.READY = true;
