// NO LO SABÍAS — «De cada 8 opositores, solo 1 saca plaza» (publicidad de oposaprueba.com, marca propia)
// Fuentes: Interior 10/07/2026 (Guardia Civil: 26.806 aspirantes, 3.240 plazas, edad media 27);
// INAP / Función Pública 25/05/2026 (AGE 23 may 2026: 152.149 admitidos, 17.986 plazas, 65,3 % mujeres, 30 % de 36 a 45 años);
// BOE-A-2026-24839 (26/11/2026: Auxiliar 1.450 plazas libres, error resta 1/3; Administrativo 2.300 libres); plazo 20 días hábiles (~29 dic).
// Promo: oposaprueba.com, primer mes Premium 6,50 € en vez de 12,99 €, sin código, hasta el 25 dic; regalo de 1 o 3 meses.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, easeInOut, V3, g2, camera, txt, copperGrad, drawBrand, coverText, finish, rng, SOFT, fmt } from '../../lib/core.js';
import { sec, flashes, check, box, big, tag, cite, hbars, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'gc', 'age', 'edad', 'truco', 'azar', 'plazo', 'promo', 'oferta', 'you', 'brand'];
const R = rng(31);
const TAU = Math.PI * 2;

// ---------------- escena: pabellón de examen ----------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);
scene.fog = new THREE.Fog(0x0b0d12, 30, 95);
const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x3a2a1c, 1.1); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(-8, 20, 10); scene.add(key);
const rim = new THREE.DirectionalLight(0x9fc4ff, .8); rim.position.set(10, 12, -20); scene.add(rim);

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
// parqué de pabellón con líneas de pista
const floorTex = canvasTex(1024, 1024, (x, w, h) => { const r = rng(5);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 4; i++) { const v = 150 + r() * 40; x.fillStyle = `rgb(${v},${v * .72 | 0},${v * .45 | 0})`; x.fillRect(i * 256 + (j % 2) * 128, j * 32, 256, 31); x.fillRect(i * 256 + (j % 2) * 128 - 1024, j * 32, 256, 31); }
}, [14, 14]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .55, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; floor.position.z = -30; scene.add(floor);
// línea de pista
const lineMat = new THREE.MeshBasicMaterial({ color: 0x2f6fd0 });
for (const z of [-2, -62]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(60, .12), lineMat); l.rotation.x = -Math.PI / 2; l.position.set(0, .005, z + 2); scene.add(l); }
// paredes y gradas
const wallMat = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: .9 });
const back = new THREE.Mesh(new THREE.PlaneGeometry(140, 30), wallMat); back.position.set(0, 15, -78); scene.add(back);
for (const s of [-1, 1]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(140, 30), wallMat); wl.rotation.y = -s * Math.PI / 2; wl.position.set(s * 34, 15, -30); scene.add(wl); }
// focos del techo (emisivos, con bloom)
const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.3) });
const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(3, .2, .6), lampMat, 48); { const m = new THREE.Matrix4(); let i = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) { m.makeTranslation(-25 + a * 10, 24, 6 - b * 11); lamps.setMatrixAt(i++, m); } } scene.add(lamps);

// pupitres y opositores (instancias)
const ROWS = 26, COLS = 20, DX = 2.4, DZ = 2.7, N = ROWS * COLS;
const deskGeo = (() => { const parts = [new THREE.BoxGeometry(1.1, .05, .62).translate(0, .75, 0)];
  for (const [x, z] of [[-.5, -.26], [.5, -.26], [-.5, .26], [.5, .26]]) parts.push(new THREE.BoxGeometry(.04, .75, .04).translate(x, .375, z));
  parts.push(new THREE.BoxGeometry(.46, .04, .44).translate(0, .46, .62)); parts.push(new THREE.BoxGeometry(.46, .5, .04).translate(0, .72, .86));
  for (const [x, z] of [[-.2, .44], [.2, .44], [-.2, .82], [.2, .82]]) parts.push(new THREE.BoxGeometry(.03, .46, .03).translate(x, .23, z));
  return mergeAll(parts); })();
function mergeAll(parts) { const P = [], Nn = []; for (const g of parts) { const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals(); P.push(...ng.attributes.position.array); Nn.push(...ng.attributes.normal.array); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); return o; }
const desks = new THREE.InstancedMesh(deskGeo, new THREE.MeshStandardMaterial({ color: 0xb9a07a, roughness: .7 }), N); scene.add(desks);
// cuerpo sentado: torso, brazos hacia la mesa, cuello
const bodyGeo = mergeAll([new THREE.CapsuleGeometry(.2, .36, 4, 10).translate(0, 1.0, .62), new THREE.BoxGeometry(.1, .1, .42).translate(-.2, .86, .38), new THREE.BoxGeometry(.1, .1, .42).translate(.2, .86, .38),
  new THREE.BoxGeometry(.36, .14, .4).translate(0, .55, .5)]);
const headGeo = new THREE.SphereGeometry(.125, 16, 12).translate(0, 1.43, .58);
const hairGeo = new THREE.SphereGeometry(.135, 16, 10, 0, TAU, 0, Math.PI * .55).translate(0, 1.45, .6);
const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: .8 }), N); scene.add(bodies);
const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: .6 }), N); scene.add(heads);
const hairs = new THREE.InstancedMesh(hairGeo, new THREE.MeshStandardMaterial({ roughness: .9 }), N); scene.add(hairs);
const papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(.24, .32).rotateX(-Math.PI / 2).translate(0, .78, .02), new THREE.MeshBasicMaterial({ color: 0xd8dde4 }), N); scene.add(papers);
const SHIRT = [[.15, .2, .35], [.55, .12, .12], [.12, .3, .2], [.75, .72, .68], [.1, .1, .12], [.35, .45, .6], [.6, .45, .25], [.42, .2, .45], [.85, .55, .2], [.2, .45, .5]];
const SKIN = [[.95, .76, .62], [.82, .6, .45], [.6, .42, .3], [.98, .84, .72], [.45, .3, .2]];
const HAIR = [[.08, .06, .05], [.25, .15, .08], [.5, .35, .18], [.75, .6, .35], [.15, .12, .1]];
const S = [];
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = S.length; const x = (c - (COLS - 1) / 2) * DX, z = -r * DZ;
    const me = r === 0 && c === COLS / 2; // la mesa de «tú»: sin persona (la cámara está sentada ahí)
    const st = { x, z, r, c, win: !me && R() < 1 / 8, sh: SHIRT[(R() * SHIRT.length) | 0], sk: SKIN[(R() * SKIN.length) | 0], hr: HAIR[(R() * HAIR.length) | 0], ph: R() * 6, me };
    S.push(st); p.set(x, 0, z); q.setFromAxisAngle(V3(0, 1, 0), (R() - .5) * .08); m.compose(p, q, s); desks.setMatrixAt(i, m); papers.setMatrixAt(i, m);
  } }
const ME = S.findIndex(s => s.me); const MEP = V3(S[ME].x, 0, S[ME].z);
// haces de luz sobre los que sacan plaza
const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .62, .32), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const WIN = S.filter(s => s.win);
const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .5, 7, 16, 1, true).translate(0, 5.0, .58), beamMat, WIN.length); scene.add(beams);
{ const m = new THREE.Matrix4(); WIN.forEach((s, i) => { m.makeTranslation(s.x, 0, s.z); beams.setMatrixAt(i, m); }); }
const glowMat = new THREE.SpriteMaterial({ map: SOFT, color: new THREE.Color(1, .7, .4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const glows = WIN.map(s => { const sp = new THREE.Sprite(glowMat); sp.position.set(s.x, 1.5, s.z + .58); sp.scale.setScalar(1.6); scene.add(sp); return sp; });
// hoja de examen propia (primer plano) + bolígrafo
const sheetTex = canvasTex(768, 1024, (x, w, h) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d2a44'; x.font = '800 34px Montserrat'; x.fillText('HOJA DE RESPUESTAS', 40, 70); x.fillRect(40, 88, w - 80, 4);
  x.font = '600 20px Inter'; x.fillStyle = '#56607a'; x.fillText('Marque una sola respuesta · los errores penalizan', 40, 125);
  for (let q = 0; q < 20; q++) { const y = 175 + q * 41; x.fillStyle = '#1d2a44'; x.font = '700 20px Inter'; x.fillText(String(q + 1).padStart(2, '0'), 44, y + 7);
    for (let o = 0; o < 4; o++) { const cx = 130 + o * 62; x.strokeStyle = '#7a86a0'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, y, 20, 14, 0, 0, TAU); x.stroke(); x.fillStyle = '#7a86a0'; x.font = '600 16px Inter'; x.textAlign = 'center'; x.fillText('ABCD'[o], cx, y + 6); x.textAlign = 'left';
      if (q < 9 && o === (q * 7 + 3) % 4) { x.fillStyle = '#1d2a44'; x.beginPath(); x.ellipse(cx, y, 18, 12, 0, 0, TAU); x.fill(); } } }
  for (let q = 0; q < 20; q++) { x.fillStyle = '#c9cfdb'; x.fillRect(420, 168 + q * 41, 300, 3); } });
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.3, .4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: sheetTex, roughness: .85 })); sheet.position.set(MEP.x - .06, .781, MEP.z + .04); sheet.rotation.y = .06; scene.add(sheet);
const pen = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .15, 10), new THREE.MeshStandardMaterial({ color: 0x1a3fa8, roughness: .3, metalness: .2 })); b.rotation.z = Math.PI / 2; pen.add(b);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.006, .02, 10), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: .8, roughness: .2 })); tip.rotation.z = Math.PI / 2; tip.position.x = .085; pen.add(tip); }
pen.position.set(MEP.x + .14, .79, MEP.z - .02); pen.rotation.y = -.5; scene.add(pen);

// estado de los opositores: hl = 0 normal, 1 = solo 1 de cada 8 iluminado
function crowd(t, hl, look = 0) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), c = new THREE.Color();
  const grey = [.13, .14, .16];
  S.forEach((st, i) => { if (st.me) { m.makeScale(0, 0, 0); bodies.setMatrixAt(i, m); heads.setMatrixAt(i, m); hairs.setMatrixAt(i, m); return; }
    const bob = Math.sin(t * 1.3 + st.ph) * .012; const yaw = Math.sin(t * .5 + st.ph * 2) * .12 + look * (st.ph - 3) * .1;
    q.setFromEuler(e.set(.12 + Math.sin(t * .7 + st.ph) * .04, yaw * .3, 0)); p.set(st.x, bob, st.z); m.compose(p, q, s); bodies.setMatrixAt(i, m);
    q.setFromEuler(e.set(.25 + Math.sin(t * .9 + st.ph) * .06, yaw, 0)); m.compose(p, q, s); heads.setMatrixAt(i, m); hairs.setMatrixAt(i, m);
    const k = st.win ? 0 : hl * .85; const boost = st.win ? 1 + hl * .5 : 1;
    const mix = (a) => c.setRGB(lerp(a[0], grey[0], k) * boost, lerp(a[1], grey[1], k) * boost, lerp(a[2], grey[2], k) * boost);
    if (st.win && hl > 0) { c.setRGB(lerp(st.sh[0], 1.25, hl), lerp(st.sh[1], .72, hl), lerp(st.sh[2], .38, hl)); bodies.setColorAt(i, c); } else bodies.setColorAt(i, mix(st.sh));
    heads.setColorAt(i, mix(st.sk)); hairs.setColorAt(i, mix(st.hr)); });
  for (const im of [bodies, heads, hairs]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  beamMat.opacity = .07 * hl; glowMat.opacity = .85 * hl; beams.visible = glows[0].visible = hl > .01; glows.forEach(g => g.visible = hl > .01);
}

// cámara
const cpos = new THREE.CatmullRomCurve3([V3(0, 1.42, .36), V3(0, 1.9, 1.9), V3(0, 4.2, 5.5), V3(0, 8.5, 9), V3(3, 14, 13), V3(8, 21, 16)].map(v => v.add(MEP)));
const clook = new THREE.CatmullRomCurve3([V3(-.04, .78, -.04), V3(0, .9, -3), V3(0, .8, -9), V3(0, .4, -15), V3(0, 0, -20), V3(0, 0, -26)].map(v => v.add(MEP)));
const CT = [1.0, 2.8, 4.8, 7.6, 11.5, 16.4];
function pathAt(t) { if (t <= CT[0]) return 0; let i = 0; while (i < CT.length - 2 && t > CT[i + 1]) i++; const f = clamp((t - CT[i]) / (CT[i + 1] - CT[i])); const u = (i + (i === 0 ? f * f * (3 - 2 * f) * .5 + f * .5 : f)) / (CT.length - 1); return u; }
function setCam(p, l, fov = 40) { camera.position.copy(p); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(l); }
function orbitCam(az, dist, h, ty, tz, fov = 36) { setCam(V3(Math.sin(az) * dist, h, tz + Math.cos(az) * dist), V3(0, ty, tz), fov); }

// ---------- HUD helpers ----------
function strike(x0, x1, y, k, a, col = RED) { if (a <= .01 || k <= 0) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 8; g2.lineCap = 'round'; g2.shadowColor = col; g2.shadowBlur = 12; g2.beginPath(); g2.moveTo(x0, y); g2.lineTo(lerp(x0, x1, easeOut(clamp(k))), y + (x1 - x0) * .04 * k); g2.stroke(); g2.restore(); }
function stamp(s, x, y, a, rot = -.06, col = RED, size = 64) { if (a <= .01) return; const sc = lerp(1.6, 1, easeOut(clamp(a))); g2.save(); g2.translate(x, y); g2.rotate(rot); g2.scale(sc, sc); g2.globalAlpha = clamp(a); g2.font = `800 ${size}px Montserrat`; const w = g2.measureText(s).width + 60;
  g2.strokeStyle = col; g2.lineWidth = 7; g2.beginPath(); g2.roundRect(-w / 2, -size * .75, w, size * 1.5, 16); g2.stroke(); g2.fillStyle = col; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.shadowColor = 'rgba(0,0,0,.6)'; g2.shadowBlur = 14; g2.fillText(s, 0, 4); g2.restore(); }
function count(v, k) { return fmt(Math.round(v * easeOut(clamp(k)))); }
function pubTag(a, big = false) { if (a <= .01) return; const s = big ? 'PUBLICIDAD · MARCA PROPIA' : 'CONTIENE PUBLICIDAD'; g2.save(); g2.font = `800 ${big ? 26 : 20}px Montserrat`; g2.letterSpacing = '3px'; const w = g2.measureText(s).width + 36; g2.restore();
  const x = big ? W / 2 - w / 2 : 70, y = big ? 168 : 168; box(x, y - 22, w, 44, a * .95, 'rgba(0,0,0,.55)', 'rgba(255,255,255,.55)'); txt(s, x + w / 2, y + 1, big ? 26 : 20, { font: 'Montserrat', weight: 800, alpha: a, spacing: 3 }); }
function people8(cx, y, a, k, size = 1) { if (a <= .01) return; for (let i = 0; i < 8; i++) { const x = cx + (i - 3.5) * 92 * size; const win = i === 5; const col = win ? GOLD : `rgba(170,180,200,${lerp(1, .35, k)})`;
    const s = size * (win ? lerp(1, 1.25, k) : 1); g2.save(); g2.globalAlpha = a; g2.fillStyle = col; if (win) { g2.shadowColor = '#ffb060'; g2.shadowBlur = 30 * k; }
    g2.beginPath(); g2.arc(x, y - 44 * s, 19 * s, 0, TAU); g2.fill(); g2.beginPath(); g2.roundRect(x - 26 * s, y - 20 * s, 52 * s, 64 * s, 18 * s); g2.fill(); g2.restore(); } }
// hoja de test en 2D: 4 opciones
function optionRow(y, a, state, label = '') { // state: [0..1 descartada por opción], correct idx
  const L = ['A', 'B', 'C', 'D']; for (let o = 0; o < 4; o++) { const x = 220 + o * 213; const d = state.dis?.[o] || 0; const sel = state.sel?.[o] || 0;
    g2.save(); g2.globalAlpha = a * (1 - d * .7); g2.lineWidth = 5; g2.strokeStyle = sel > .5 ? COP : '#cfd6e6'; g2.fillStyle = sel > .5 ? 'rgba(227,163,114,.35)' : 'rgba(255,255,255,.06)'; g2.beginPath(); g2.roundRect(x - 80, y - 60, 160, 120, 24); g2.fill(); g2.stroke(); g2.restore();
    txt(L[o], x, y + 2, 64, { font: 'Montserrat', weight: 800, alpha: a * (1 - d * .7), fill: sel > .5 ? '#ffe2c0' : '#fff' }); if (d > 0) strike(x - 70, x + 70, y, d, a, RED); }
  if (label) txt(label, W / 2, y - 110, 30, { alpha: a, spacing: 4, fill: COP, font: 'Montserrat', weight: 800 }); }
// teléfono con la web (maqueta propia)
function phone(cx, cy, a, t, lt) { if (a <= .01) return; const w = 520, h = 900, x = cx - w / 2, y = cy - h / 2; g2.save(); g2.globalAlpha = a;
  g2.fillStyle = '#0d1016'; g2.shadowColor = 'rgba(0,0,0,.7)'; g2.shadowBlur = 50; g2.beginPath(); g2.roundRect(x, y, w, h, 64); g2.fill(); g2.shadowBlur = 0;
  g2.fillStyle = '#f5f6fa'; g2.beginPath(); g2.roundRect(x + 18, y + 18, w - 36, h - 36, 48); g2.fill();
  g2.fillStyle = '#1b2b55'; g2.beginPath(); g2.roundRect(x + 18, y + 18, w - 36, 150, [48, 48, 0, 0]); g2.fill(); g2.restore();
  txt('oposaprueba.com', cx, y + 75, 34, { font: 'Montserrat', weight: 800, alpha: a, shadow: 0 }); txt('SIMULACRO · AUXILIAR DEL ESTADO', cx, y + 128, 18, { alpha: a * .85, spacing: 2, fill: '#ffd27a', shadow: 0 });
  // barra de tiempo
  const tk = clamp(lt / 9); g2.save(); g2.globalAlpha = a; g2.fillStyle = '#dde2ee'; g2.fillRect(x + 50, y + 200, w - 100, 12); g2.fillStyle = '#2f6fd0'; g2.fillRect(x + 50, y + 200, (w - 100) * (1 - tk * .4), 12); g2.restore();
  txt('Pregunta 37 de 110', x + 50, y + 250, 22, { align: 'left', alpha: a, fill: '#56607a', shadow: 0 }); txt('⏱ ' + (88 - Math.floor(lt * 2)) + ':' + String(59 - Math.floor(lt * 7) % 60).padStart(2, '0'), x + w - 50, y + 250, 22, { align: 'right', alpha: a, fill: '#56607a', shadow: 0 });
  ['Según la Constitución, la iniciativa', 'legislativa corresponde a:'].forEach((s, i) => txt(s, x + 50, y + 310 + i * 36, 25, { align: 'left', alpha: a, fill: '#1d2a44', weight: 700, shadow: 0 }));
  const opts = ['El Gobierno, el Congreso y el Senado', 'Solo al Gobierno', 'Solo a las Cortes Generales', 'Al Rey'];
  const pick = smooth(3.2, 3.5, lt);
  opts.forEach((s, i) => { const yy = y + 410 + i * 96; const ok = i === 0 && pick > 0; g2.save(); g2.globalAlpha = a; g2.fillStyle = ok ? `rgba(94,224,138,${.25 * pick})` : '#ffffff'; g2.strokeStyle = ok ? GREEN : '#cfd6e6'; g2.lineWidth = 3; g2.beginPath(); g2.roundRect(x + 44, yy, w - 88, 76, 18); g2.fill(); g2.stroke(); g2.restore();
    txt('ABCD'[i], x + 82, yy + 38, 24, { font: 'Montserrat', weight: 800, alpha: a, fill: ok ? '#1f9a52' : '#56607a', shadow: 0 }); txt(s, x + 112, yy + 38, 20, { align: 'left', alpha: a, fill: '#1d2a44', shadow: 0 }); });
  txt(pick > 0 ? '✓ Correcta · art. 87 CE' : '', cx, y + 820, 22, { alpha: a * pick, fill: '#1f9a52', weight: 700, shadow: 0 });
}
function calendar(cx, cy, a, k) { if (a <= .01) return; const w = 560, h = 470, x = cx - w / 2, y = cy - h / 2; box(x, y, w, h, a, 'rgba(245,246,250,.96)', null);
  g2.save(); g2.globalAlpha = a; g2.fillStyle = '#c23b2c'; g2.beginPath(); g2.roundRect(x, y, w, 90, [26, 26, 0, 0]); g2.fill(); g2.restore();
  txt('DICIEMBRE 2026', cx, y + 47, 34, { font: 'Montserrat', weight: 800, alpha: a, shadow: 0, spacing: 3 });
  const start = 1; // 1 dic 2026 = martes
  for (let d = 1; d <= 31; d++) { const idx = d - 1 + start; const col = idx % 7, row = Math.floor(idx / 7); const xx = x + 52 + col * 76, yy = y + 140 + row * 64;
    const past = d <= 17 ? smooth(0, .5, k - (d - 1) * .015) : 0; const hot = d === 25 || d === 29;
    txt(String(d), xx, yy, 28, { font: 'Montserrat', weight: 800, alpha: a * (1 - past * .65), fill: hot ? '#c23b2c' : '#1d2a44', shadow: 0 });
    if (hot) { g2.save(); g2.globalAlpha = a * smooth(.4, .7, k); g2.strokeStyle = '#c23b2c'; g2.lineWidth = 4; g2.beginPath(); g2.arc(xx, yy, 28, 0, TAU); g2.stroke(); g2.restore(); } } }

// ---------- fotograma ----------
function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS.slice(0, -1)) * .6; const { k, lt, span } = sec(t, KEYS); const u = lt / span;
  const hud = []; let fade = 0, expo = 1, hl = 0, look = 0; scene.fog.near = 30; scene.fog.far = 95; sheet.visible = pen.visible = true;
  if (['hook', 'gc', 'age'].includes(k)) {
    const pu = pathAt(t); setCam(cpos.getPoint(pu), clook.getPoint(pu), lerp(42, 36, smooth(0, 6, t)));
    hl = smooth(TL.gc - 3.4, TL.gc - 2.2, t);
    if (k === 'hook') hud.push(() => { pubTag(smooth(.0, .3, t) * .9);
      big('CUANDO TE SIENTAS', 300, smooth(0, .25, t), '#fff', 64); big('EN EL EXAMEN…', 380, smooth(.15, .4, t), copperGrad(160, 920, 380, .5), 70);
      const a2 = smooth(span * .45, span * .55, lt); people8(W / 2, 1470, a2, smooth(span * .62, span * .78, lt));
      big('SOLO 1 DE CADA 8', 1610, smooth(span * .72, span * .8, lt), GOLD, 62); tag('SACA PLAZA', 1690, smooth(span * .78, span * .86, lt), '#fff', 34); });
    if (k === 'gc') hud.push(() => { tag('GUARDIA CIVIL · 2026', 270, smooth(.05, .3, lt), COP, 30);
      const a = smooth(.1, .4, lt); box(90, 1180, 900, 470, a);
      txt(count(26806, smooth(.2, 2.2, lt)), W / 2, 1290, 104, { font: 'Montserrat', weight: 800, alpha: a, fill: '#fff' }); txt('ASPIRANTES', W / 2, 1375, 30, { alpha: a, spacing: 6, fill: '#cfd6e6', font: 'Montserrat', weight: 800 });
      const a2 = smooth(span * .55, span * .65, lt); txt(count(3240, smooth(span * .55, span * .85, lt)), W / 2, 1500, 104, { font: 'Montserrat', weight: 800, alpha: a2, fill: copperGrad(200, 880, 1500, .5) }); txt('PLAZAS', W / 2, 1585, 30, { alpha: a2, spacing: 6, fill: COP, font: 'Montserrat', weight: 800 });
      cite('Ministerio del Interior, 10/07/2026', a); });
    if (k === 'age') hud.push(() => { tag('ADMINISTRACIÓN DEL ESTADO', 250, smooth(.05, .3, lt), COP, 28); big('EL MISMO SÁBADO', 320, smooth(.1, .35, lt), '#fff', 58);
      const a = smooth(.1, .4, lt); box(90, 1180, 900, 470, a);
      txt(count(152149, smooth(span * .2, span * .55, lt)), W / 2, 1290, 104, { font: 'Montserrat', weight: 800, alpha: a, fill: '#fff' }); txt('PERSONAS · 23 MAYO 2026', W / 2, 1375, 28, { alpha: a, spacing: 5, fill: '#cfd6e6', font: 'Montserrat', weight: 800 });
      const a2 = smooth(span * .62, span * .72, lt); txt(count(17986, smooth(span * .62, span * .9, lt)), W / 2, 1500, 104, { font: 'Montserrat', weight: 800, alpha: a2, fill: copperGrad(200, 880, 1500, .5) }); txt('PLAZAS  →  OTRA VEZ 1 DE CADA 8', W / 2, 1585, 28, { alpha: a2, spacing: 3, fill: COP, font: 'Montserrat', weight: 800 });
      cite('Función Pública / INAP, 25/05/2026', a); });
  } else if (k === 'edad') {
    orbitCam(lerp(.35, .05, u), 26, 20, 0, -24, 36); hl = 1 - smooth(0, 1, lt); look = smooth(.5, 2, lt);
    hud.push(() => { big('EL OPOSITOR TÍPICO', 280, smooth(.05, .3, lt), '#fff', 58); big('NO TIENE 20 AÑOS', 360, smooth(.15, .4, lt), copperGrad(160, 920, 360, .5), 62);
      const a = smooth(span * .15, span * .25, lt); box(70, 1130, 940, 590, a); txt('EDAD DE LOS OPOSITORES AL ESTADO', W / 2, 1200, 26, { alpha: a, spacing: 3, fill: COP, font: 'Montserrat', weight: 800 });
      const bars = [['18–25', .32], ['26–35', .8], ['36–45', 1], ['46–55', .78], ['+55', .28]]; const kk = smooth(span * .3, span * .7, lt);
      bars.forEach(([l, v], i) => { const x = 170 + i * 185, base = 1600, hh = 300 * v * easeOut(kk); const top = i === 2; g2.save(); g2.globalAlpha = a; g2.fillStyle = top ? COP : 'rgba(159,200,255,.55)'; if (top) { g2.shadowColor = COP; g2.shadowBlur = 24; } g2.fillRect(x - 55, base - hh, 110, hh); g2.restore();
        txt(l, x, base + 40, 28, { font: 'Montserrat', weight: 800, alpha: a, fill: top ? '#ffe2c0' : '#cfd6e6' }); if (top) txt('30 %', x, base - hh - 36, 40, { font: 'Montserrat', weight: 800, alpha: a * smooth(span * .6, span * .75, lt), fill: '#ffe2c0' }); });
      big('Y 2 DE CADA 3 SON MUJERES', 1060, smooth(span * .8, span * .88, lt), '#fff', 40); cite('', 0); });
  } else if (k === 'truco' || k === 'azar') {
    sheet.visible = true; const dz = k === 'truco' ? u : 1 + u; setCam(V3(MEP.x - .06 + Math.sin(t * .3) * .01, lerp(1.32, 1.22, dz / 2), MEP.z + .2 - dz * .03), V3(MEP.x - .06, .78, MEP.z - .02), 40); scene.fog.near = 2; scene.fog.far = 14; expo = .8;
    hud.push(() => { const a = smooth(.0, .3, lt); { const gr = g2.createLinearGradient(0, 0, 0, 1100); gr.addColorStop(0, 'rgba(2,6,14,.9)'); gr.addColorStop(.55, 'rgba(2,6,14,.75)'); gr.addColorStop(1, 'rgba(2,6,14,.35)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); }
      if (k === 'truco') { tag('EL TRUCO', 270, a, COP, 32); big('CADA FALLO', 350, smooth(.1, .35, lt), '#fff', 64); big('RESTA ⅓ DE ACIERTO', 430, smooth(.3, .55, lt), copperGrad(160, 920, 430, .5), 62);
        box(80, 1160, 920, 520, smooth(span * .3, span * .4, lt), 'rgba(4,9,20,.85)');
        const a2 = smooth(span * .35, span * .45, lt); check(true, 'ACIERTO', 1290, a2, 50); txt('+1', 900, 1290, 60, { align: 'right', font: 'Montserrat', weight: 800, alpha: a2, fill: GREEN });
        const a3 = smooth(span * .5, span * .6, lt); check(false, 'FALLO', 1420, a3, 50); txt('−0,33', 900, 1420, 60, { align: 'right', font: 'Montserrat', weight: 800, alpha: a3, fill: RED });
        const a4 = smooth(span * .65, span * .75, lt); txt('—', 140, 1550, 50, { align: 'left', font: 'Montserrat', weight: 800, alpha: a4, fill: '#cfd6e6' }); txt('EN BLANCO', 195, 1550, 50, { align: 'left', font: 'Montserrat', weight: 800, alpha: a4 }); txt('0', 900, 1550, 60, { align: 'right', font: 'Montserrat', weight: 800, alpha: a4, fill: '#cfd6e6' });
        cite('Bases BOE 26/11/2026 · Cuerpo General Auxiliar', a2); }
      else { const blind = 1 - smooth(span * .4, span * .46, lt); const a2 = smooth(span * .46, span * .52, lt);
        big('A CIEGAS', 300, a * blind, '#fff', 66); big('= 0 DE MEDIA', 380, smooth(.3, .6, lt) * blind, '#cfd6e6', 58);
        big('DESCARTAS UNA', 300, a2, '#fff', 62); big('Y ARRIESGAS', 380, smooth(span * .55, span * .62, lt), copperGrad(160, 920, 380, .5), 66);
        box(60, 1140, 960, 560, a, 'rgba(4,9,20,.85)');
        optionRow(1330, a, { dis: [0, 0, smooth(span * .48, span * .56, lt), 0] }, blind > .5 ? '4 OPCIONES · 1 BUENA' : '3 OPCIONES · 1 BUENA');
        txt('¼ × (+1)  +  ¾ × (−⅓)  =  0', W / 2, 1520, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .1, span * .2, lt) * blind, fill: '#cfd6e6' });
        txt('⅓ × (+1)  +  ⅔ × (−⅓)  =  +0,11', W / 2, 1520, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .68, lt), fill: GREEN });
        stamp('SALE A CUENTA', W / 2, 1630, smooth(span * .82, span * .9, lt), -.04, GREEN, 46); } });
  } else if (k === 'plazo') {
    orbitCam(lerp(-.55, -.25, u), 30, lerp(11, 14, u), 0, -18, 38); hl = smooth(.2, 1.4, lt) * .6;
    hud.push(() => { tag('AHORA MISMO · ESTADO', 270, smooth(.05, .3, lt), COP, 28); big('3.750 PLAZAS ABIERTAS', 350, smooth(.1, .35, lt), '#fff', 58);
      const a = smooth(span * .1, span * .2, lt) * (1 - smooth(span * .52, span * .58, lt)); box(90, 1180, 900, 440, a);
      hbars([['AUXILIAR ADMINISTRATIVO', 1450 / 2300, BLUE, '1.450'], ['ADMINISTRATIVO', 1, COP, '2.300']], 1330, a, smooth(span * .15, span * .45, lt), 150);
      txt('turno libre · BOE 26/11/2026', W / 2, 1580, 26, { weight: 300, alpha: a });
      const a2 = smooth(span * .56, span * .64, lt); calendar(W / 2, 1400, a2, smooth(span * .6, span * .9, lt));
      txt('INSCRIPCIÓN HASTA FINALES DE DICIEMBRE', W / 2, 1700, 32, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .78, lt), fill: GOLD }); });
  } else if (k === 'promo' || k === 'oferta') {
    orbitCam(.2 + t * .012, 34, 18, 0, -20, 38); expo = .55; hl = .35;
    hud.push(() => { pubTag(smooth(0, .3, lt), true);
      if (k === 'promo') { big('OPOSAPRUEBA.COM', 270, smooth(.05, .3, lt), copperGrad(160, 920, 270, .5), 66); tag('NUESTRA WEB', 340, smooth(.15, .4, lt), '#fff', 30);
        const ph = smooth(span * .05, span * .15, lt) * (1 - smooth(span * .93, span * .99, lt));
        const chips = ['POLICÍA NACIONAL', 'GUARDIA CIVIL', 'MOSSOS', 'BOMBERS', 'JUSTICIA', 'ESTADO']; const ca = (i) => smooth(span * (.32 + i * .035), span * (.36 + i * .035), lt) * (1 - smooth(span * .6, span * .66, lt));
        chips.forEach((s, i) => { const x = i % 2 ? 790 : 290, y = 520 + Math.floor(i / 2) * 92; g2.save(); g2.font = '800 30px Montserrat'; const w = g2.measureText(s).width + 50; g2.restore(); box(x - w / 2, y - 34, w, 68, ca(i), 'rgba(227,163,114,.18)', 'rgba(227,163,114,.9)'); txt(s, x, y + 2, 30, { font: 'Montserrat', weight: 800, alpha: ca(i) }); });
        phone(W / 2, lerp(1300, 1200, smooth(span * .6, span * .7, lt)), ph, t, Math.max(0, lt - span * .55));
        const a3 = smooth(span * .66, span * .72, lt); big('TEST DE TODO EL TEMARIO', 520, a3 * (1 - smooth(span * .93, span * .99, lt)), '#fff', 46); big('+ SIMULACROS CON PENALIZACIÓN REAL', 590, smooth(span * .76, span * .82, lt) * (1 - smooth(span * .93, span * .99, lt)), COP, 38); }
      else { const a = smooth(.0, .25, lt);
        stamp('−50 %', W / 2, 420, smooth(.05, .3, lt), -.06, GOLD, 150);
        box(110, 1080, 860, 560, a, 'rgba(4,9,20,.88)');
        txt('1.ER MES DE PREMIUM', W / 2, 1170, 40, { font: 'Montserrat', weight: 800, alpha: a, spacing: 3 });
        txt('12,99 €', W / 2 - 190, 1300, 64, { font: 'Montserrat', weight: 800, alpha: a, fill: '#9aa3b5' }); strike(W / 2 - 320, W / 2 - 60, 1300, smooth(span * .12, span * .2, lt), a);
        txt('6,50 €', W / 2 + 170, 1300, 96, { font: 'Montserrat', weight: 800, alpha: smooth(span * .15, span * .25, lt), fill: copperGrad(560, 980, 1300, .5) });
        check(true, 'SIN CÓDIGO', 1430, smooth(span * .3, span * .38, lt), 42); check(true, 'HASTA EL 25 DE DICIEMBRE', 1520, smooth(span * .38, span * .46, lt), 42);
        txt('🎁', 160, 1610, 46, { alpha: smooth(span * .6, span * .68, lt) }); txt('TAMBIÉN PARA REGALAR', 215, 1610, 42, { align: 'left', font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .68, lt), fill: GOLD });
        txt('oposaprueba.com', W / 2, 1720, 44, { font: 'Montserrat', weight: 800, alpha: a, fill: '#fff' }); txt('después, 12,99 €/mes · cancelas cuando quieras', W / 2, 1775, 22, { weight: 300, alpha: a * .8 }); } });
  } else if (k === 'you') {
    orbitCam(.1, lerp(26, 30, u), lerp(16, 22, u), 0, -18, 38); hl = smooth(0, .8, lt); look = 1;
    hud.push(() => { big('¿Y TÚ', 300, smooth(.05, .3, lt), '#fff', 72); big('A QUÉ OPOSITAS?', 385, smooth(.1, .35, lt), copperGrad(160, 920, 385, .5), 70);
      txt('CUÉNTANOSLO ↓', W / 2, 1580, 40, { font: 'Montserrat', weight: 800, alpha: smooth(.4, .8, lt), fill: COP, spacing: 3 }); });
  } else { orbitCam(.1, 30 + lt * 2, 22, 0, -18, 38); hl = 1; expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  crowd(t, hl, look);
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .5, expo, grain: .03 });
}
function renderCover() { renderFrame(TL.gc - .4); coverText('DE CADA 8,', 'SOLO 1 SACA PLAZA', 'lo que no sabías de las oposiciones'); }
window.renderCover = () => { renderCover(); return true; };
window.dbg = () => ({ cam: camera.position.toArray(), sheet: sheet.position.toArray(), dir: camera.getWorldDirection(V3(0,0,0)).toArray(), me: MEP.toArray() });
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
