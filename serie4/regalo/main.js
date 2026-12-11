// NO LO SABÍAS — «¿Regalar un cachorro por Navidad?» (perros 3D)
// ASPCA 2013 (Weiss et al., Animals 3:995): 222 personas que recibieron un perro o gato como regalo; 86 % seguía en casa; 96 % dijo que el regalo aumentó o no cambió el apego.
// Fundación Affinity «Él nunca lo haría» 2025 (datos 2024): >173.000 perros recogidos; motivos: pérdida de interés 14 %, mudanza 12 %, fin de la caza 11 %, comportamiento 10 %; 52 % de los perros adoptados.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, txt, copperGrad, drawBrand, coverText, finish, fract, rng } from '../../lib/core.js';
import { scene, bg, floor, dog, key, stamp, bands, label, ENV, other } from '../../perros3d/render/stage.js';
import { TAU, COP, RED, GREEN, orbit, look, place, panel, strike, heart } from '../../perros3d/render/extras.js';
import { sec, flashes, check, tell, hbars, box, big, tag, cite, person } from '../../lib/b4.js';

const KEYS = ['hook', 'study', 'why', 'key', 'tips', 'calm', 'you', 'brand'];
const R = rng(11);
const adult = other(); adult.root.visible = false;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, envMap: ENV, envMapIntensity: .6, ...o });
// árbol de Navidad
const tree = new THREE.Group(); scene.add(tree);
{ const g = M(0x1f6b45, { roughness: .8 }); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(8 - i * 1.7, 8, 28), g); c.position.y = 6 + i * 4.6; tree.add(c); }
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 3, 12), M(0x5a3a22)); tr.position.y = 1.5; tree.add(tr);
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(1.4), new THREE.MeshBasicMaterial({ color: 0xffd27a })); st.position.y = 26.2; tree.add(st);
  for (let i = 0; i < 70; i++) { const h = R() * 21 + 3; const rr = (8 - (h - 2) / 4.6 * 1.7) * (1 - fract((h - 2) / 4.6) * .9) * .97 + .3; const a = R() * TAU;
    const b = new THREE.Mesh(new THREE.SphereGeometry(.38, 10, 8), new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff6a4a, 0xe3a372, 0x9fd8ff][i % 4] })); b.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr); b.userData.ph = R() * 6; tree.add(b); } }
const bulbs = tree.children.filter(o => o.userData.ph !== undefined);
// caja de regalo
function makeGift(c = 0xb8322a, s = 5) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), M(c, { roughness: .45 })); b.position.y = s * .4; g.add(b);
  const rb = M(0xe3a372, { metalness: .6, roughness: .3 }); const lid = new THREE.Group(); lid.position.y = s * .8; g.add(lid);
  const l = new THREE.Mesh(new THREE.BoxGeometry(s * 1.06, s * .18, s * 1.06), M(c, { roughness: .45 })); lid.add(l);
  for (const r of [0, Math.PI / 2]) { const st = new THREE.Mesh(new THREE.BoxGeometry(s * .16, s * .84 + .02, s * 1.02), rb); st.rotation.y = r; st.position.y = -s * .4 + .01; lid.add(st); const st2 = new THREE.Mesh(new THREE.BoxGeometry(s * .16, s * .2, s * 1.08), rb); st2.rotation.y = r; lid.add(st2); }
  for (const sd of [-1, 1]) { const bw = new THREE.Mesh(new THREE.TorusGeometry(s * .17, s * .05, 10, 24), rb); bw.position.set(sd * s * .16, s * .2, 0); bw.rotation.set(0, Math.PI / 2, sd * .5); bw.scale.set(1, .7, 1); lid.add(bw); }
  g.userData.lid = lid; scene.add(g); return g; }
const gift = makeGift(0xb8322a, 4.4), gift2 = makeGift(0x2e5c9a, 3.6), gift3 = makeGift(0x3a8a5a, 3);
// correa (enrollada) sobre una caja
const leash = new THREE.Group(); scene.add(leash);
{ const m = M(0xd8402e, { roughness: .5 }); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.5 - i * .12, .16, 8, 40), m); t.rotation.x = Math.PI / 2; t.position.y = i * .3; leash.add(t); }
  const h = new THREE.Mesh(new THREE.TorusGeometry(.6, .15, 8, 20), M(0xc0c6cf, { metalness: .9, roughness: .3 })); h.position.set(1.7, .3, 0); h.rotation.y = .4; leash.add(h); }
const confetti = new THREE.Group(); scene.add(confetti);
for (let i = 0; i < 60; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.35, .6), new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff6a4a, 0x9fd8ff, 0xe3a372][i % 4], side: THREE.DoubleSide })); p.userData.s = [R(), R(), R()]; confetti.add(p); }

function setScene(o) { tree.visible = !!o.tree; gift.visible = !!o.gift; gift2.visible = gift3.visible = !!o.gifts; leash.visible = !!o.leash; confetti.visible = !!o.confetti; }
function twinkle(t, k = 1) { for (const b of bulbs) { const v = .55 + .45 * Math.sin(t * 3 + b.userData.ph); b.material.color.setScalar(1); b.scale.setScalar(.8 + .5 * v * k); } }
function puppy(s = .6) { dog.root.scale.setScalar(s); }
function donut(x, y, r, k, a, col, val, sub) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.lineWidth = 34; g2.strokeStyle = 'rgba(255,255,255,.12)'; g2.beginPath(); g2.arc(x, y, r, 0, TAU); g2.stroke();
  g2.strokeStyle = col; g2.shadowColor = col; g2.shadowBlur = 24; g2.lineCap = 'round'; g2.beginPath(); g2.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); g2.stroke(); g2.restore();
  txt(val, x, y - 8, 92, { font: 'Montserrat', weight: 800, alpha: a, fill: '#fff' }); txt(sub, x, y + 62, 26, { alpha: a, spacing: 3, fill: col }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); const u = lt / span;
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; U.uC.value.set(0, 0); bg.material.uniforms.uWarm.value = .35;
  key.intensity = 2.2; dog.root.visible = true; adult.root.visible = false; puppy(1); setScene({}); twinkle(t); gift.userData.lid.position.y = 3.52; gift.userData.lid.rotation.set(0, 0, 0);
  tree.position.set(-13, 0, -10); gift.position.set(8, 0, 1); gift.rotation.y = -.3; gift2.position.set(-6, 0, -2); gift2.rotation.y = .5; gift3.position.set(-2.5, 0, 2.5); gift3.rotation.y = .2;
  if (k === 'hook') {
    setScene({ tree: 1, gift: 1, gifts: 1, confetti: 1 }); puppy(.6);
    // la tapa salta y el cachorro asoma de la caja
    const pop = smooth(.15, .7, lt); gift.position.set(3, 0, 0); gift.userData.lid.position.y = 3.52 + pop * 5; gift.userData.lid.rotation.set(pop * .6, 0, pop * .4);
    place(dog, 3, 0, 0); dog.root.position.y = lerp(-3, 1.2, easeOut(smooth(.25, .9, lt))); dog.pose({ sit: 1, ear: .5, headYaw: Math.sin(t * 2) * .2, pant: { ph: t * 6 }, tail: { ph: t * 14, amp: .6, up: .5 } });
    confetti.children.forEach((p, i) => { const [a, b, c] = p.userData.s; const ft = Math.max(0, lt - .5); p.position.set(3 + (a - .5) * 16 * Math.min(1, ft * 2), 6 + ft * (8 * b + 4) - ft * ft * 5, (c - .5) * 10); p.rotation.set(ft * 6 * a, ft * 5 * b, 0); p.visible = ft > 0; });
    orbit(lerp(.35, .15, u), lerp(52, 44, u), 10, 6, 0, -1); fade = 1 - smooth(0, .2, t);
    hud.push(() => { big('¿REGALAR UN CACHORRO', 280, smooth(0, .2, t), '#fff', 58); big('POR NAVIDAD?', 350, smooth(0, .2, t), copperGrad(160, 920, 350, .5), 70);
      txt('«ES MALA IDEA»', W / 2, 1450, 54, { font: 'Montserrat', weight: 800, alpha: smooth(span * .3, span * .38, lt), fill: '#fff' }); strike(330, 750, 1450, smooth(span * .62, span * .72, lt), smooth(span * .62, span * .66, lt));
      big('LOS DATOS DICEN OTRA COSA', 1560, smooth(span * .72, span * .8, lt), COP, 50); });
  } else if (k === 'study') {
    setScene({ tree: 1, gifts: 1 }); puppy(.6); place(dog, 0, 0, .3); dog.pose({ down: 1, headYaw: Math.sin(t * 1.5) * .2, ear: .4, tail: { ph: t * 10, amp: .5 } });
    orbit(lerp(-.3, -.1, u), 40, 7, 1.5, 0, 0); expo = .9;
    hud.push(() => { tag('ASPCA · EE. UU.', 250, smooth(.05, .3, lt)); big('222 PERSONAS', 330, smooth(.1, .35, lt), '#fff', 62); txt('que recibieron un perro o un gato como regalo', W / 2, 400, 32, { alpha: smooth(.2, .45, lt), weight: 300 });
      const a2 = smooth(span * .3, span * .38, lt); panel(150, 1180, 780, 520, a2 * .85); donut(W / 2, 1400, 140, .86 * easeOut(smooth(span * .32, span * .55, lt)), a2, GREEN, Math.round(86 * easeOut(smooth(span * .32, span * .55, lt))) + '%', 'SIGUE CON ÉL');
      txt('96 % LO QUIERE IGUAL O MÁS', W / 2, 1640, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .78, lt), fill: COP });
      cite('ASPCA (Weiss et al., Animals, 2013)', smooth(.3, .6, lt)); });
  } else if (k === 'why') {
    adult.root.visible = true; dog.root.visible = false; bg.material.uniforms.uWarm.value = 0; key.intensity = 1.6;
    place(adult, 0, lerp(-6, 4, u), 0); adult.pose({ walk: { ph: t * 4, amp: .5 }, headPitch: .35, ear: 0, tail: { ph: t * 2, amp: .1, up: -.4 } });
    orbit(.5, 58, 9, 7, lerp(-6, 4, u) * .7, 0); expo = .8;
    hud.push(() => { big('¿POR QUÉ SE ABANDONAN?', 280, smooth(.05, .3, lt), '#fff', 56);
      big('+173.000', 400, smooth(span * .12, span * .2, lt), copperGrad(160, 920, 400, .5), 110); tag('PERROS RECOGIDOS EN ESPAÑA EN UN AÑO', 480, smooth(span * .18, span * .26, lt), '#fff', 26);
      const a3 = smooth(span * .5, span * .58, lt); box(90, 1220, 900, 560, a3);
      hbars([['PERDER EL INTERÉS', .14 / .14, RED, '14 %'], ['MUDANZA', .12 / .14, COP, '12 %'], ['FIN DE LA CAZA', .11 / .14, COP, '11 %'], ['COMPORTAMIENTO', .10 / .14, COP, '10 %']], 1330, a3, smooth(span * .55, span * .85, lt), 110);
      label('NAVIDAD NO ESTÁ EN EL PODIO', W / 2, 1745, smooth(span * .82, span * .9, lt), GREEN, 26);
      cite('Fundación Affinity, «Él nunca lo haría» 2025 (datos 2024)', smooth(.3, .6, lt)); });
  } else if (k === 'key') {
    setScene({ tree: 1, gift: 1 }); puppy(.6); gift.position.set(5, 0, -1); place(dog, -1, 2, .4); dog.pose({ sit: 1, headYaw: -.3 + Math.sin(t) * .1, headPitch: .1, ear: .6, pant: { ph: t * 5 }, tail: { ph: t * 12, amp: .5, up: .4 } });
    orbit(lerp(.1, -.1, u), lerp(46, 40, u), 8, 5, 1, 1);
    hud.push(() => { big('LA CLAVE NO ES LA FECHA', 290, smooth(.05, .3, lt), '#fff', 54);
      txt('ES QUE LO HAYA ELEGIDO', W / 2, 1420, 54, { font: 'Montserrat', weight: 800, alpha: smooth(span * .2, span * .3, lt) }); big('QUIEN LO VA A CUIDAR', 1500, smooth(span * .28, span * .38, lt), copperGrad(160, 920, 1500, .5), 60);
      stamp('NADA DE SORPRESAS', W / 2, 1660, smooth(span * .62, span * .68, lt), -.05, RED, 46); });
  } else if (k === 'tips') {
    puppy(.6); setScene({}); const x = lerp(-8, 8, u); place(dog, x, 0, Math.PI / 2); dog.pose({ walk: { ph: t * 9, amp: .8 }, ear: .5, pant: { ph: t * 8 }, tail: { ph: t * 14, amp: .6, up: .5 } });
    U.uGrid.value = 1; U.uOff.value.set(-t * 4, 0); orbit(0, 46, 6, 3, 0, x);
    hud.push(() => { big('TRES CONSEJOS', 280, smooth(.05, .3, lt), copperGrad(160, 920, 280, .5), 66); box(70, 1190, 940, 520, smooth(span * .1, span * .18, lt));
      check(true, 'QUE LO CONOZCA ANTES', 1290, smooth(span * .14, span * .22, lt), 40);
      check(true, '8 SEMANAS CON SU MADRE', 1430, smooth(span * .3, span * .38, lt), 40); txt('como mínimo', 195, 1480, 28, { align: 'left', weight: 300, alpha: smooth(span * .34, span * .42, lt) });
      check(true, 'PIENSA EN ADOPTAR', 1590, smooth(span * .55, span * .63, lt), 40); txt('solo la mitad encuentra hogar', 195, 1640, 28, { align: 'left', weight: 300, alpha: smooth(span * .7, span * .78, lt), fill: COP }); });
  } else if (k === 'calm') {
    setScene({ tree: 1, gifts: 1, leash: 1 }); dog.root.visible = u > .62; leash.position.set(-2.5, 3.3, 2.5);
    if (u <= .62) { orbit(lerp(.3, .1, u / .62), lerp(58, 48, u / .62), 12, 8, -3, -5); twinkle(t * 3, 1.5); }
    else { puppy(.6); place(dog, 2, 4, -.2); dog.pose({ down: 1, headPitch: -.1, ear: .2, tail: { ph: t * 3, amp: .2 } }); orbit(.15, 36, 7, 3.5, 4, 1); expo = .9; }
    hud.push(() => { big('EN NAVIDAD, LA CASA', 270, smooth(.05, .3, lt), '#fff', 54); big('ES UN CAOS', 345, smooth(.1, .35, lt), RED, 66);
      const a = 1 - smooth(span * .58, span * .64, lt);
      ['VISITAS', 'RUIDO', 'COMIDA POR EL SUELO'].forEach((s, i) => txt(s, W / 2, 1380 + i * 80, 44, { font: 'Montserrat', weight: 800, alpha: a * smooth(span * (.1 + i * .08), span * (.16 + i * .08), lt) }));
      const b = smooth(span * .62, span * .7, lt); big('LA CORREA, BAJO EL ÁRBOL', 1560, b, COP, 52); big('EL PERRO, CUANDO HAYA CALMA', 1640, smooth(span * .78, span * .86, lt), '#fff', 50); });
  } else if (k === 'you') {
    setScene({ tree: 1, gifts: 1 }); puppy(.6); place(dog, 0, 0, .1); dog.pose({ sit: 1, ear: .5, pant: { ph: t * 6 }, headRoll: Math.sin(t * 2) * .15, tail: { ph: t * 16, amp: .7, up: .5 } }); orbit(.2 - lt * .05, 40, 8, 5.5, 0, -1);
    hud.push(() => { big('¿TU PERRO', 270, smooth(.05, .3, lt), '#fff', 62); big('FUE UN REGALO?', 350, smooth(.05, .3, lt), copperGrad(160, 920, 350, .5), 70);
      for (let i = 0; i < 4; i++) { const v = fract(t * .5 + i / 4); heart(W / 2 + (i - 1.5) * 90 + Math.sin(v * 6 + i) * 40, 1350 - v * 240, 1.3 + v, smooth(.2, .5, lt) * Math.sin(v * Math.PI)); }
      tell(smooth(.6, .9, lt), 1580); });
  } else { setScene({ tree: 1, gifts: 1 }); puppy(.6); place(dog, 0, 0, .1); dog.pose({ sit: 1, ear: .4, pant: { ph: t * 5 } }); orbit(.2 + lt * .03, 40 + lt * 2, 8, 5.5, 0, -1); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  // el tamaño del perro cambia la sombra; mantener sombra coherente
  dog.shadow.scale.setScalar(1);
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .45, expo, grain: .03 });
}
function renderCover() { renderFrame(TL.study - .4); coverText('¿REGALAR UN', 'CACHORRO?', 'lo que dicen los datos'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
