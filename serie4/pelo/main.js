// NO LO SABÍAS — «¿Se le cae mucho pelo a tu perro?» (perros 3D)
// Muda regulada por el fotoperiodo (horas de luz); perros de interior con luz artificial mudan de forma continua.
// Folículos compuestos en perros de doble capa: un pelo primario y varios secundarios por poro (hasta ~15); humanos 1–4 por unidad folicular.
// Estrés (veterinario): contracción de los músculos erectores del pelo, liberan pelos en fase telógena.
// Piel y pelo consumen hasta ~25–30 % de la proteína diaria. Señales de alarma: calvas, picor, costras, pelo sin brillo.
// No rapar perros de doble capa (aislamiento térmico y solar; alopecia post-rasurado).
// Hipoalergénicos: Vredegoor et al., J Allergy Clin Immunol 2012: sin diferencia de Can f 1 en el aire/suelo de casas con razas «hipoalergénicas».
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, txt, copperGrad, drawBrand, coverText, finish, fract, rng } from '../../lib/core.js';
import { scene, bg, floor, dog, key, stamp, bands, label, ENV, other } from '../../perros3d/render/stage.js';
import { TAU, COP, RED, GREEN, orbit, look, place, panel, strike, heart, glow } from '../../perros3d/render/extras.js';
import { sec, flashes, check, tell, hbars, box, big, tag, cite } from '../../lib/b4.js';

const KEYS = ['hook', 'muda', 'poro', 'vet', 'alarma', 'tips', 'rapar', 'hipo', 'you', 'brand'];
const R = rng(23);
const husky = other(); husky.root.visible = false;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, envMap: ENV, envMapIntensity: .6, ...o });

// ---------- mechones de pelo (instancias) ----------
function tuftGeo() { const parts = []; for (let i = 0; i < 7; i++) { const g = new THREE.CylinderGeometry(.012, .035, .9 + (i % 3) * .2, 4, 3); const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setX(v, p.getX(v) + Math.sin(y * 3 + i) * .08); } g.rotateZ((i - 3) * .22); g.rotateX((i % 2 ? 1 : -1) * .25 * (i % 3)); parts.push(g); }
  const out = new THREE.BufferGeometry(); let n = 0; const P = [], N = [];
  for (const g of parts) { const ng = g.toNonIndexed(); ng.computeVertexNormals(); P.push(...ng.attributes.position.array); N.push(...ng.attributes.normal.array); }
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return out; }
const NT = 420;
const tufts = new THREE.InstancedMesh(tuftGeo(), M(0xffffff, { roughness: .95, envMapIntensity: .15 }), NT); scene.add(tufts);
const TS = Array.from({ length: NT }, () => ({ x: R() - .5, y: R(), z: R() - .5, p: R(), s: .45 + R() * .45, r: [R() * 6, R() * 6, R() * 6], w: R() * 6, c: R() }));
{ const c = new THREE.Color(); TS.forEach((s, i) => { c.setRGB(...(s.c < .5 ? [.78, .55, .3] : s.c < .85 ? [.85, .7, .48] : [.6, .4, .22])).convertSRGBToLinear(); tufts.setColorAt(i, c); }); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
// modo caída continua: n mechones activos, caen desde el lomo y se quedan en el suelo; pile = mechones ya en el suelo
function fallHair(t, { n = 200, cx = 0, cz = 0, rot = 0, span = 9, fall = 3.2, life = 4.5, yTop = 9.5, y0 = 0, pile = 0, colOn = true } = {}) {
  let k = 0;
  for (let i = 0; i < NT; i++) { const s = TS[i]; if (i >= n + pile) { _s.setScalar(0); _m.compose(_p.set(0, -50, 0), _q.identity(), _s); tufts.setMatrixAt(i, _m); continue; }
    let x, y, z, rx, ry, rz;
    if (i < pile) { // ya en el suelo alrededor del perro
      const a = s.r[0], d = 3 + s.y * 6; x = Math.cos(a) * d * 1.3; z = Math.sin(a) * d * 1.5; y = y0 + .05; rx = Math.PI / 2; ry = s.r[1]; rz = 0; }
    else { const age = fract(t / life + s.p) * life; const lz = s.z * span; const lx = s.x * 4.2;
      y = Math.max(y0 + .05, yTop - 1.5 * s.y - age * fall * (.6 + s.w * .1)); const land = y <= y0 + .06;
      x = lx * (1 + age * .12) + Math.sin(age * 2 + s.w) * .4 * (land ? 0 : 1); z = lz + Math.cos(age * 1.7 + s.w) * .3 * (land ? 0 : 1);
      rx = land ? Math.PI / 2 : s.r[0] + age * 2; ry = s.r[1] + age; rz = land ? 0 : s.r[2] + age * 1.5; }
    const c = Math.cos(rot), sn = Math.sin(rot); _p.set(cx + x * c + z * sn, y, cz - x * sn + z * c);
    _q.setFromEuler(_e.set(rx, ry, rz)); _s.setScalar(s.s); _m.compose(_p, _q, _s); tufts.setMatrixAt(i, _m); k++; }
  tufts.instanceMatrix.needsUpdate = true; tufts.visible = k > 0; }
// estallido: mechones que salen del cuerpo en todas direcciones desde t0
function burst(t, t0, { n = 260, cx = 0, cy = 0, cz = 0, base = 0 } = {}) { const age = Math.max(0, t - t0);
  for (let i = 0; i < NT; i++) { const s = TS[i]; if (i >= n) { _s.setScalar(0); _m.compose(_p.set(0, -50, 0), _q.identity(), _s); tufts.setMatrixAt(i, _m); continue; }
    const a = age * (.6 + s.p * .8); const vx = s.x * 9, vz = s.z * 16, vy = 2 + s.y * 5;
    const yy = Math.max(base + .05, cy + 7 + s.y * 3 + vy * a - 6 * a * a); const land = yy <= base + .06;
    _p.set(cx + s.x * 3 + vx * a, yy, cz + s.z * 9 + vz * a); _q.setFromEuler(_e.set(land ? Math.PI / 2 : s.r[0] + a * 5, s.r[1] + a * 3, land ? 0 : s.r[2] + a * 4));
    _s.setScalar(age > 0 ? s.s : 0); _m.compose(_p, _q, _s); tufts.setMatrixAt(i, _m); }
  tufts.instanceMatrix.needsUpdate = true; tufts.visible = age > 0; }

// ---------- lámpara de pie ----------
const lamp = new THREE.Group(); scene.add(lamp);
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
{ const met = M(0x2a2e36, { metalness: .7, roughness: .35 }); const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, .5, 32), met); base.position.y = .25; lamp.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 20, 12), met); pole.position.y = 10; lamp.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.2, 4, 32, 1, true), M(0xf3e6cf, { side: THREE.DoubleSide, roughness: .9, emissive: 0xffc070, emissiveIntensity: .35 })); shade.position.y = 20.5; lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), bulbMat); bulb.position.y = 19.6; lamp.add(bulb); }
const lampLight = new THREE.PointLight(0xffc98a, 0, 60, 1.4); lampLight.position.set(0, 19, 0); lamp.add(lampLight);
// ---------- mesa del veterinario ----------
const table = new THREE.Group(); scene.add(table);
{ const steel = M(0xc9d0da, { metalness: .85, roughness: .25 }); const top = new THREE.Mesh(new THREE.BoxGeometry(16, .7, 9), steel); top.position.y = 6.65; table.add(top);
  for (const [x, z] of [[-7, -3.8], [7, -3.8], [-7, 3.8], [7, 3.8]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 6.3, 10), steel); l.position.set(x, 3.15, z); table.add(l); } }
const TABLE_Y = 7;
// ---------- cepillo (carda) ----------
const brush = new THREE.Group(); scene.add(brush);
{ const wood = M(0x8a5a32, { roughness: .5 }); const hd = new THREE.Mesh(new THREE.BoxGeometry(3.2, .5, 2.2), wood); brush.add(hd);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, 5, 12), wood); h.rotation.x = Math.PI / 2; h.position.set(0, .2, -3.4); brush.add(h);
  const pin = M(0xd8dde4, { metalness: .9, roughness: .3 }); const pg = new THREE.CylinderGeometry(.03, .03, .55, 4);
  const pins = new THREE.InstancedMesh(pg, pin, 96); let j = 0; for (let a = 0; a < 12; a++) for (let b = 0; b < 8; b++) { _m.makeTranslation(-1.45 + a * .265, -.5, -.95 + b * .27); pins.setMatrixAt(j++, _m); } brush.add(pins); }
// ---------- maquinilla ----------
const clip = new THREE.Group(); scene.add(clip);
{ const b = new THREE.Mesh(new THREE.CapsuleGeometry(.9, 4, 8, 16), M(0x3a4352, { metalness: .4, roughness: .4 })); b.rotation.x = Math.PI / 2; clip.add(b);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(2, .5, .8), M(0xd8dde4, { metalness: .9, roughness: .2 })); bl.position.set(0, -.2, 2.9); clip.add(bl);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8fe0a0 })); led.position.set(0, .85, .5); clip.add(led); }

function setScene(o) { lamp.visible = !!o.lamp; table.visible = !!o.table; brush.visible = !!o.brush; clip.visible = !!o.clip; tufts.visible = false; lampLight.intensity = 0; }

// ---------- HUD propios ----------
const MONTHS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
function yearChart(x, y, w, h, a, k, kFlat) { if (a <= .01) return; g2.save(); g2.globalAlpha = a;
  g2.strokeStyle = 'rgba(255,255,255,.3)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x, y + h); g2.lineTo(x + w, y + h); g2.stroke();
  MONTHS.forEach((m, i) => txt(m, x + (i + .5) * w / 12, y + h + 34, 24, { alpha: a * .8, weight: 600 }));
  // horas de luz (Madrid: ~9,3 h en dic → ~15,1 h en jun)
  const L = (u) => 12.2 - 2.9 * Math.cos(2 * Math.PI * (u + .03)); const Y = (v) => y + h - (v - 8) / 8 * h;
  g2.strokeStyle = '#ffd27a'; g2.shadowColor = '#ffd27a'; g2.shadowBlur = 16; g2.lineWidth = 6; g2.beginPath();
  for (let i = 0; i <= 120 * k; i++) { const u = i / 120; const X = x + u * w; i ? g2.lineTo(X, Y(L(u))) : g2.moveTo(X, Y(L(u))); } g2.stroke(); g2.shadowBlur = 0;
  // ventanas de muda: primavera (mar–may) y otoño (sep–nov)
  const mk = smooth(.55, .8, k);
  for (const [a0, a1, s] of [[2.2 / 12, 5 / 12, 'MUDA'], [8.2 / 12, 11 / 12, 'MUDA']]) { g2.fillStyle = `rgba(227,163,114,${.22 * mk})`; g2.fillRect(x + a0 * w, y - 10, (a1 - a0) * w, h + 10);
    txt(s, x + (a0 + a1) / 2 * w, y + 22, 26, { font: 'Montserrat', weight: 800, alpha: a * mk, fill: COP, spacing: 3 }); }
  txt('☀ HORAS DE LUZ', x + 10, y - 36, 26, { align: 'left', font: 'Montserrat', weight: 800, alpha: a * smooth(0, .2, k), fill: '#ffd27a', spacing: 2 });
  if (kFlat > 0) { const yy = Y(12.6); g2.strokeStyle = '#9fd8ff'; g2.shadowColor = '#9fd8ff'; g2.shadowBlur = 16; g2.lineWidth = 6; g2.setLineDash([18, 12]); g2.beginPath(); g2.moveTo(x, yy); g2.lineTo(x + w * kFlat, yy); g2.stroke(); g2.setLineDash([]); g2.shadowBlur = 0;
    txt('💡 EN CASA', x + w - 10, yy - 30, 26, { align: 'right', font: 'Montserrat', weight: 800, alpha: a * smooth(0, .3, kFlat), fill: '#9fd8ff', spacing: 2 }); }
  g2.restore(); }
// poro: piel en corte con pelos saliendo (n pelos en abanico)
function pore(x, y, n, a, k, col, lbl, sub) { if (a <= .01) return; g2.save(); g2.globalAlpha = a;
  g2.fillStyle = 'rgba(232,170,150,.85)'; g2.beginPath(); g2.roundRect(x - 150, y, 300, 70, 18); g2.fill();
  g2.fillStyle = 'rgba(190,120,110,.9)'; g2.beginPath(); g2.ellipse(x, y + 4, 22, 9, 0, 0, 7); g2.fill();
  const m = Math.round(n * clamp(k)); g2.strokeStyle = col; g2.lineCap = 'round'; g2.shadowColor = col; g2.shadowBlur = 8;
  for (let i = 0; i < m; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0; const ang = u * 1.5; const L = i === Math.floor(n / 2) ? 230 : 160 + (i * 37 % 50); g2.lineWidth = i === Math.floor(n / 2) ? 7 : 4;
    g2.beginPath(); g2.moveTo(x, y + 2); g2.quadraticCurveTo(x + Math.sin(ang) * L * .5, y - Math.cos(ang) * L * .6, x + Math.sin(ang) * L * .8 + 12, y - Math.cos(ang) * L); g2.stroke(); }
  g2.restore(); txt(lbl, x, y + 120, 36, { font: 'Montserrat', weight: 800, alpha: a }); txt(sub, x, y + 170, 30, { alpha: a, fill: col, weight: 600 }); }
// capas del pelo (rapar): pelo de guarda + subpelo y flechas de calor/sol rebotando
function coat(x, y, a, k, shaved) { if (a <= .01) return; g2.save(); g2.globalAlpha = a;
  g2.fillStyle = 'rgba(232,170,150,.9)'; g2.fillRect(x - 380, y + 120, 760, 50); txt('PIEL', x + 330, y + 154, 24, { align: 'right', font: 'Montserrat', weight: 800, alpha: a, fill: '#6a2a20' });
  const hk = 1 - shaved;
  for (let i = 0; i < 46; i++) { const xx = x - 370 + i * 16.4; g2.strokeStyle = 'rgba(245,214,160,.9)'; g2.lineWidth = 4; g2.beginPath(); g2.moveTo(xx, y + 120); g2.quadraticCurveTo(xx + 8, y + 120 - 40 * hk, xx + 14, y + 120 - 70 * hk); g2.stroke(); }
  for (let i = 0; i < 24; i++) { const xx = x - 365 + i * 31.5; g2.strokeStyle = '#d99a52'; g2.lineWidth = 7; g2.beginPath(); g2.moveTo(xx, y + 120); g2.quadraticCurveTo(xx + 20, y + 120 - 90 * hk, xx + 50, y + 120 - 150 * hk); g2.stroke(); }
  if (hk > .5) { txt('PELO DE GUARDA', x - 380, y - 70, 24, { align: 'left', font: 'Montserrat', weight: 800, alpha: a * hk, fill: '#ffd27a', spacing: 2 }); txt('SUBPELO', x - 380, y + 60, 24, { align: 'left', font: 'Montserrat', weight: 800, alpha: a * hk, fill: '#fff', spacing: 2 }); }
  // rayos de sol
  for (let i = 0; i < 4; i++) { const sx = x - 260 + i * 170; const top = y - 330; const stop = shaved > .5 ? y + 120 : y - 50 + (i % 2) * 20; const kk = fract(k * 1.3 + i * .25);
    g2.strokeStyle = shaved > .5 ? RED : '#ffd27a'; g2.shadowColor = g2.strokeStyle; g2.shadowBlur = 14; g2.lineWidth = 7; g2.beginPath(); g2.moveTo(sx, top); g2.lineTo(sx + (stop - top) * .35, stop); g2.stroke();
    if (shaved <= .5) { g2.beginPath(); g2.moveTo(sx + (stop - top) * .35, stop); g2.lineTo(sx + (stop - top) * .35 + 60, stop - 110); g2.stroke(); }
    else glowDotR(sx + (stop - top) * .35, stop, 50 + 20 * Math.sin(k * 20 + i), a); }
  g2.restore(); }
function glowDotR(x, y, r, a) { glow(x, y, r, 'rgba(255,90,64,.9)', a); }
function chips(list, y, a0, span, lt, col = '#fff') { // fila de etiquetas que aparecen una a una
  const wsum = list.reduce((s, w) => s + w.length * 22 + 60, 0) + (list.length - 1) * 18; let x = W / 2 - wsum / 2;
  list.forEach((s, i) => { const w = s.length * 22 + 60; const a = smooth(a0 + i * .07 * span, a0 + i * .07 * span + .25, lt); if (a > .01) { box(x, y - 40, w, 70, a, 'rgba(255,90,64,.18)', 'rgba(255,90,64,.8)'); txt(s, x + w / 2, y + 6, 30, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); } x += w + 18; }); }
function donut(x, y, r, k, a, col, val, sub) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.lineWidth = 30; g2.strokeStyle = 'rgba(255,255,255,.12)'; g2.beginPath(); g2.arc(x, y, r, 0, TAU); g2.stroke();
  g2.strokeStyle = col; g2.shadowColor = col; g2.shadowBlur = 24; g2.lineCap = 'round'; g2.beginPath(); g2.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); g2.stroke(); g2.restore();
  txt(val, x, y + 4, 72, { font: 'Montserrat', weight: 800, alpha: a, fill: '#fff' }); txt(sub, x, y + r + 66, 28, { alpha: a, spacing: 3, fill: col, font: 'Montserrat', weight: 800 }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); const u = lt / span;
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; U.uC.value.set(0, 0); bg.material.uniforms.uWarm.value = .3;
  key.intensity = 2.2; key.color.set(0xffe0c0); dog.root.visible = true; husky.root.visible = false; dog.root.scale.setScalar(1); setScene({});
  lamp.position.set(-11, 0, -4);
  if (k === 'hook') {
    setScene({ lamp: 1 }); const on = smooth(span * .66, span * .72, lt); bulbMat.color.setRGB(lerp(.25, 1, on), lerp(.22, .9, on), lerp(.2, .66, on)); lampLight.intensity = on * 900;
    place(dog, 0, 0, .35); dog.pose({ shake: { ph: t * 22, amp: smooth(.1, .4, lt) * (1 - smooth(1.6, 2.1, lt)) }, ear: .3, pant: { ph: t * 6 }, tail: { ph: t * 10, amp: .4, up: .3 } });
    if (lt < 2.2) burst(t, .25, { n: 300 }); else fallHair(t, { n: 120, pile: 160, rot: .35 });
    orbit(lerp(.45, .25, u), lerp(46, 40, u), 9, 6, 0, -1); bg.material.uniforms.uWarm.value = .3 + on * .5;
    hud.push(() => { big('¿SE LE CAE MUCHO PELO', 270, smooth(0, .2, t), '#fff', 58); big('A TU PERRO?', 345, smooth(0, .2, t), copperGrad(160, 920, 345, .5), 74);
      const a2 = smooth(span * .38, span * .45, lt); txt('❄ EL FRÍO', W / 2, 1440, 56, { font: 'Montserrat', weight: 800, alpha: a2, fill: '#9fd8ff' }); strike(340, 740, 1430, smooth(span * .5, span * .6, lt), a2);
      big('ES LA LUZ DE TU SALÓN', 1560, smooth(span * .68, span * .76, lt), COP, 56); });
  } else if (k === 'muda') {
    setScene({ lamp: 1 }); bulbMat.color.setRGB(1, .9, .66); lampLight.intensity = 700; bg.material.uniforms.uWarm.value = .7;
    place(dog, 1, 0, -.4); dog.pose({ down: 1, headYaw: Math.sin(t * .8) * .2, ear: .2, tail: { ph: t * 3, amp: .2 } }); fallHair(t, { n: 80, pile: 140, rot: -.4, yTop: 6.5, fall: 1.6, cx: 1 });
    orbit(lerp(-.2, .15, u), lerp(52, 46, u), 13, 5, 0, -2); expo = .95;
    hud.push(() => { tag('LA MUDA LA MARCA LA LUZ', 250, smooth(.05, .3, lt)); big('NO LA TEMPERATURA', 320, smooth(.15, .4, lt), '#fff', 54);
      const a = smooth(span * .08, span * .15, lt); box(70, 1180, 940, 560, a); yearChart(130, 1290, 820, 300, a, smooth(span * .1, span * .45, lt), smooth(span * .62, span * .8, lt));
      big('= MUDA TODO EL AÑO', 1700, smooth(span * .84, span * .9, lt), '#9fd8ff', 46); });
  } else if (k === 'poro') {
    dog.root.visible = false; husky.root.visible = true; place(husky, 0, 0, -.6 + u * .5); husky.pose({ walk: { ph: t * 5, amp: .25 }, ear: 0, pant: { ph: t * 6 }, tail: { ph: t * 4, amp: .3, up: .9 } });
    fallHair(t, { n: 90, pile: 120, rot: -.6 + u * .5, fall: 2 }); orbit(lerp(.5, .3, u), 46, 9, 6.5, 0, 0); key.color.set(0xe8f0ff); bg.material.uniforms.uWarm.value = 0;
    hud.push(() => { tag('HUSKY · GOLDEN · PASTOR ALEMÁN', 250, smooth(.05, .3, lt)); big('DOBLE CAPA', 330, smooth(.1, .35, lt), copperGrad(160, 920, 330, .5), 72);
      const a = smooth(span * .3, span * .38, lt); box(60, 1170, 960, 560, a);
      pore(300, 1450, 15, a, smooth(span * .35, span * .65, lt), '#ffd27a', 'SU PORO', 'hasta 15 pelos');
      pore(780, 1450, 3, smooth(span * .72, span * .8, lt), 1, '#9fd8ff', 'TU PORO', 'de 1 a 4');
      txt('POR CADA PORO', W / 2, 1240, 28, { alpha: a, spacing: 4, fill: COP, font: 'Montserrat', weight: 800 }); });
  } else if (k === 'vet') {
    setScene({ table: 1 }); key.color.set(0xeaf2ff); bg.material.uniforms.uWarm.value = 0; key.intensity = 2.4;
    place(dog, 0, 0, .5); dog.root.position.y = TABLE_Y; const tense = smooth(.3, 1, lt);
    dog.pose({ crouch: tense * .5, headPitch: .25 * tense, ear: -1.2 * tense, tail: { ph: t * 2, amp: .08, up: -.6 * tense }, shake: { ph: t * 40, amp: .05 * tense } });
    burst(t, span * .38 + TL.vet, { n: 320, cy: TABLE_Y, base: 0 }); if (lt < span * .38) fallHair(t, { n: 40, y0: TABLE_Y, yTop: TABLE_Y + 8, cx: 0, rot: .5 });
    orbit(lerp(.55, .4, u), lerp(52, 48, u), 15, 10, 0, 0); expo = .95;
    hud.push(() => { big('EN EL VETERINARIO', 270, smooth(.05, .3, lt), '#fff', 56); big('SUELTA PELO A PUÑADOS', 345, smooth(.1, .35, lt), copperGrad(160, 920, 345, .5), 54);
      stamp('ESTRÉS', W / 2, 1420, smooth(span * .3, span * .36, lt), -.06, RED, 64);
      const a = smooth(span * .5, span * .58, lt); txt('los músculos de la piel se contraen', W / 2, 1560, 34, { alpha: a, weight: 600 });
      big('Y SUELTAN EL PELO MUERTO', 1640, smooth(span * .68, span * .76, lt), COP, 48); });
  } else if (k === 'alarma') {
    place(dog, 0, 0, -.3); bg.material.uniforms.uWarm.value = 0; key.color.set(0xffc0b0);
    // se rasca con la pata trasera: cabeza girada y cuerpo sentado
    const sc = Math.sin(t * 18); dog.pose({ sit: 1, headYaw: -.6, headRoll: -.3, ear: .1, bones: { RHu: -.9 + sc * .25, RHl: -1.2 + sc * .3 } }); fallHair(t, { n: 60, pile: 110, rot: -.3, fall: 2 });
    orbit(lerp(-.3, -.1, u), 50, 10, 8, 0, 0); expo = .85;
    hud.push(() => { const r1 = 1 - smooth(span * .4, span * .45, lt);
      big('OJO SI VES ESTO', 270, smooth(.05, .3, lt), RED, 60);
      box(70, 1170, 940, 540, smooth(span * .03, span * .08, lt) * r1);
      [['CALVAS', .05], ['PICOR', .1], ['COSTRAS', .15], ['PELO SIN BRILLO', .2]].forEach(([s, d], i) => check(false, s, 1270 + i * 110, smooth(span * d, span * (d + .04), lt) * r1, 46));
      const a2 = smooth(span * .45, span * .5, lt);
      big('YA NO ES MUDA', 350, smooth(span * .25, span * .3, lt), '#fff', 56);
      chips(['ALERGIA', 'PULGAS', 'SARNA'], 1200, span * .46, span, lt); chips(['TIROIDES', 'DIETA'], 1290, span * .52, span, lt);
      const a3 = smooth(span * .62, span * .68, lt); donut(W / 2, 1490, 95, .3 * easeOut(smooth(span * .64, span * .8, lt)), a3 * (1 - smooth(span * .92, span * .96, lt)), COP, Math.round(30 * easeOut(smooth(span * .64, span * .8, lt))) + '%', 'DE SU PROTEÍNA → PIEL Y PELO');
      stamp('AL VETERINARIO', W / 2, 1520, smooth(span * .93, span * .97, lt), -.05, RED, 56); });
  } else if (k === 'tips') {
    setScene({ brush: 1 }); place(dog, 0, 0, Math.PI / 2 - .7); dog.pose({ ear: .4, pant: { ph: t * 5 }, headPitch: -.1, tail: { ph: t * 12, amp: .5, up: .4 } });
    const bz = Math.sin(lt * 4.2) * 2.8 - 2; const bp = V3(0, 0, bz).applyAxisAngle(V3(0, 1, 0), Math.PI / 2 - .7); brush.position.set(bp.x, 9.4 + Math.abs(Math.cos(lt * 4.2)) * .5, bp.z); brush.rotation.set(0, Math.PI / 2 - .7 + Math.PI, 0);
    fallHair(t, { n: 120, pile: 140, rot: Math.PI / 2 - .7, fall: 2.6, life: 3 });
    orbit(lerp(.25, .1, u), lerp(54, 50, u), 13, 6.5, 0, 0);
    hud.push(() => { big('¿QUÉ HACER?', 280, smooth(.05, .3, lt), copperGrad(160, 920, 280, .5), 72); box(70, 1210, 940, 470, smooth(span * .05, span * .12, lt));
      check(true, 'CEPILLADO DIARIO EN MUDA', 1310, smooth(span * .08, span * .15, lt), 40); txt('con carda o rastrillo', 195, 1362, 30, { align: 'left', weight: 300, alpha: smooth(span * .2, span * .28, lt) });
      check(false, 'BAÑOS FRECUENTES', 1480, smooth(span * .5, span * .58, lt), 40); txt('el champú le quita la grasa protectora', 195, 1532, 30, { align: 'left', weight: 300, alpha: smooth(span * .62, span * .7, lt), fill: COP }); });
  } else if (k === 'rapar') {
    setScene({ clip: 1 }); place(dog, 0, 0, .6); const sc = smooth(0, .4, u); dog.pose({ ear: -.6, headPitch: .15, tail: { ph: t * 2, amp: .1, up: -.3 } });
    clip.position.set(lerp(10, 4.2, sc), 7.5 + Math.sin(t * 30) * .05, 3.5); clip.rotation.set(.2, -1.4, .4); key.color.set(0xfff0d8);
    orbit(lerp(.15, .3, u), 48, 9, 7, 0, 0); expo = .9;
    hud.push(() => { stamp('NUNCA LO RAPES', W / 2, 300, smooth(.05, .25, lt), -.05, RED, 60); tag('Y MENOS EN VERANO', 400, smooth(.2, .45, lt), '#fff', 30);
      const a = smooth(span * .22, span * .3, lt); box(70, 1150, 940, 600, a); coat(W / 2, 1480, a, lt * .6, smooth(span * .72, span * .8, lt));
      const s1 = smooth(span * .3, span * .38, lt) * (1 - smooth(span * .7, span * .74, lt)); txt('AÍSLA DEL CALOR Y DEL SOL', W / 2, 1700, 38, { font: 'Montserrat', weight: 800, alpha: s1, fill: GREEN });
      txt('Y PUEDE NO VOLVER A CRECER IGUAL', W / 2, 1700, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .78, span * .84, lt), fill: RED }); });
  } else if (k === 'hipo') {
    place(dog, 0, 0, .2); dog.pose({ sit: 1, ear: .3, headRoll: Math.sin(t * 1.4) * .15, pant: { ph: t * 6 }, tail: { ph: t * 10, amp: .5, up: .4 } });
    orbit(lerp(-.25, .05, u), lerp(48, 44, u), 10, 8.5, 0, -1); bg.material.uniforms.uWarm.value = .2;
    hud.push(() => { big('PERROS HIPOALERGÉNICOS', 280, smooth(.05, .3, lt), '#fff', 52); stamp('NO EXISTEN', W / 2, 400, smooth(span * .12, span * .17, lt), -.05, RED, 58);
      const a = smooth(span * .22, span * .3, lt); const r2 = 1 - smooth(span * .6, span * .64, lt); box(70, 1180, 940, 520, Math.max(a * r2, smooth(span * .62, span * .66, lt)));
      txt('LO QUE DA ALERGIA', W / 2, 1270, 34, { font: 'Montserrat', weight: 800, alpha: a * r2, fill: COP, spacing: 2 });
      check(false, 'EL PELO', 1380, smooth(span * .3, span * .36, lt) * r2, 44); check(true, 'UNA PROTEÍNA (Can f 1)', 1500, smooth(span * .4, span * .46, lt) * r2, 44);
      txt('de su saliva y su piel', 195, 1555, 30, { align: 'left', weight: 300, alpha: smooth(span * .46, span * .52, lt) * r2 });
      const a2 = smooth(span * .64, span * .7, lt); txt('ALÉRGENO EN CASA', W / 2, 1270, 34, { font: 'Montserrat', weight: 800, alpha: a2, fill: COP, spacing: 2 });
      hbars([['RAZAS «HIPOALERGÉNICAS»', .93, COP, ''], ['OTRAS RAZAS', .9, '#9fd8ff', '']], 1400, a2, smooth(span * .66, span * .85, lt), 130);
      big('= LO MISMO', 1640, smooth(span * .84, span * .9, lt), GREEN, 50);
      cite('Vredegoor et al., J Allergy Clin Immunol (2012)', smooth(span * .66, span * .8, lt)); });
  } else if (k === 'you') {
    place(dog, 0, 0, .1); dog.pose({ sit: 1, ear: .5, pant: { ph: t * 6 }, headRoll: Math.sin(t * 2) * .15, tail: { ph: t * 16, amp: .7, up: .5 } }); fallHair(t, { n: 40, pile: 150, rot: .1, fall: 2 }); orbit(.2 - lt * .05, 44, 9, 8, 0, -1);
    hud.push(() => { big('¿CUÁNTO PELO', 270, smooth(.05, .3, lt), '#fff', 64); big('SUELTA EL TUYO?', 350, smooth(.05, .3, lt), copperGrad(160, 920, 350, .5), 68);
      for (let i = 0; i < 4; i++) { const v = fract(t * .5 + i / 4); heart(W / 2 + (i - 1.5) * 90 + Math.sin(v * 6 + i) * 40, 1350 - v * 240, 1.3 + v, smooth(.2, .5, lt) * Math.sin(v * Math.PI)); }
      tell(smooth(.4, .8, lt), 1580); });
  } else { place(dog, 0, 0, .1); dog.pose({ sit: 1, ear: .4, pant: { ph: t * 5 } }); fallHair(t, { n: 30, pile: 150, rot: .1, fall: 2 }); orbit(.2 + lt * .03, 40 + lt * 2, 8, 5.5, 0, -1); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  if (tufts.visible === undefined) tufts.visible = false;
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .45, expo, grain: .03 });
}
function renderCover() { renderFrame(TL.hook + 2.6); coverText('¿SE LE CAE MUCHO', 'PELO A TU PERRO?', 'no es culpa del frío'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
