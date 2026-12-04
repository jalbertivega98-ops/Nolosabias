// NO LO SABÍAS — «Por cada décimo de 20 € recuperas de media 14»
// Sorteo Extraordinario de Navidad (SELAE): reparte en premios el 70 % de la recaudación; 100.000 números (00000–99999). Primer sorteo: 1812 (Cádiz).
// Gordo: 400.000 € al décimo; gravamen especial del 20 % sobre lo que excede de 40.000 € → 72.000 € → neto 328.000 €. «Aversión al arrepentimiento» (Kahneman y Tversky).
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, rng } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, person, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'pay', 'odds', 'compare', 'prize', 'why', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.03, .015, .03); scene.fog = new THREE.FogExp2(new THREE.Color(.04, .02, .04), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const warm = new THREE.PointLight(0xffc070, 2.5, 8, 1.4); warm.position.set(1.5, 3, 2.5); scene.add(warm);
// bombo dorado de varillas con bolas
const drum = new THREE.Group(); drum.position.y = 1.35; scene.add(drum); const gold = new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: .9, roughness: .25, emissive: 0x140c00 }); drum.scale.setScalar(.8); const ballG = new THREE.Group(); ballG.position.y = 1.35; ballG.scale.setScalar(.8); scene.add(ballG);
for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .018, 8, 80), gold); r.rotation.y = i / 12 * Math.PI; drum.add(r); }
for (const y of [-.6, 0, .6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(1 - y * y), .02, 8, 80), gold); r.rotation.x = Math.PI / 2; r.position.y = y; drum.add(r); }
const axle = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.6, 16), gold); axle.rotation.z = Math.PI / 2; axle.position.y = 1.35; scene.add(axle);
for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.4, 12), gold); leg.position.set(s * 1.25, .68, 0); scene.add(leg); }
const balls = []; { const R = rng(4); const bm = new THREE.MeshStandardMaterial({ color: 0xf3e8c8, roughness: .35, metalness: .1 }); for (let i = 0; i < 90; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), bm); b.userData = [R(), R(), R()]; ballG.add(b); balls.push(b); } }
const PS = new Particles(400, { size: .06, seed: 9 }); scene.add(PS.obj);
// décimo 2D
function decimo(x, y, s, a, num = '00000') { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s); g2.rotate(-.04); g2.fillStyle = '#f6ecd2'; g2.shadowColor = 'rgba(0,0,0,.6)'; g2.shadowBlur = 25; g2.fillRect(-220, -120, 440, 240); g2.shadowBlur = 0;
  g2.strokeStyle = '#b8862a'; g2.lineWidth = 4; g2.strokeRect(-205, -105, 410, 210); g2.fillStyle = '#7a1a1a'; g2.font = '800 22px Montserrat'; g2.textAlign = 'center'; g2.fillText('LOTERÍA NACIONAL · NAVIDAD', 0, -70);
  g2.font = '800 78px Montserrat'; g2.fillStyle = '#2a1a10'; g2.fillText(num, 0, 20); g2.font = '800 30px Montserrat'; g2.fillStyle = '#7a1a1a'; g2.fillText('20 €', 150, 82); g2.restore(); }
function pie(x, y, r, a, k) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; const e = -Math.PI / 2 + Math.PI * 2 * .7 * easeOut(k); g2.fillStyle = GREEN; g2.shadowColor = GREEN; g2.shadowBlur = 18; g2.beginPath(); g2.moveTo(x, y); g2.arc(x, y, r, -Math.PI / 2, e); g2.fill();
  g2.fillStyle = RED; g2.shadowColor = RED; g2.beginPath(); g2.moveTo(x, y); g2.arc(x, y, r, e, Math.PI * 1.5); g2.fill(); g2.restore();
  txt('70 %', x + r * .3, y + r * .15, 64, { font: 'Montserrat', weight: 800, alpha: a * smooth(.5, 1, k), fill: '#05070c', shadow: 0 }); txt('30 %', x - r * .5, y - r * .4, 40, { font: 'Montserrat', weight: 800, alpha: a * smooth(.5, 1, k), fill: '#fff' }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin();
  drum.rotation.x = t * 1.2; balls.forEach((b, i) => { const [p, q, r] = b.userData; const ph = t * (1.5 + q) + p * 20; const rr = .55 + .35 * r; b.position.set(Math.cos(ph) * rr * .9, -.45 + .4 * Math.abs(Math.sin(ph * .7 + q * 5)) - .2 * r, Math.sin(ph) * rr * .5); });
  let az = .3 + t * .04, dist = 6.6, ty = 1.2;
  if (k === 'hook') {
    dist = lerp(6.0, 6.8, lt / span); fade = 1 - smooth(0, .2, t);
    hud.push(() => { decimo(W / 2, 1450, 1.2, smooth(0, .2, t)); const v = lt < 2.4 ? 20 : Math.round(lerp(20, 14, smooth(2.4, 3.4, lt))); txt('PAGAS', W / 2, 250, 28, { spacing: 6, alpha: smooth(0, .2, t), fill: COP });
      txt(v + ' €', W / 2, 340, 120, { font: 'Montserrat', weight: 800, alpha: smooth(0, .2, t), fill: v < 20 ? copperGrad(200, 880, 340, .5) : '#fff' }); txt('DE MEDIA RECUPERAS', W / 2, 440, 32, { font: 'Montserrat', weight: 800, alpha: smooth(2.4, 2.8, lt) }); });
  } else if (k === 'pay') {
    az = -.3 + lt * .05; dist = 7;
    hud.push(() => { two(null, 'LA LOTERÍA DE NAVIDAD', 'REPARTE EL 70 %', smooth(.1, .4, lt), 290, 54); pie(W / 2, 1460, 190, smooth(.4, .8, lt), smooth(.6, 2.2, lt));
      txt('PREMIOS', 260, 1700, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.5, 2, lt), fill: GREEN }); txt('PARA EL ESTADO', 800, 1700, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt), fill: RED }); });
  } else if (k === 'odds') {
    az = .5; dist = lerp(6.8, 6.0, smooth(0, span, lt)); const R = rng(3);
    hud.push(() => { two('¿Y EL GORDO?', '100.000 NÚMEROS', null, smooth(.1, .4, lt), 300, 70); const a = smooth(.5, 1, lt); g2.save(); g2.globalAlpha = a * .6; g2.fillStyle = '#bfb6a0';
      for (let i = 0; i < 2400; i++) { const x = 110 + (i % 60) * 14.3, y = 1270 + Math.floor(i / 60) * 14; g2.fillRect(x, y, 7, 7); } g2.restore(); const p = .5 + .5 * Math.sin(t * 8);
      g2.save(); g2.globalAlpha = a; g2.fillStyle = GOLD; g2.shadowColor = GOLD; g2.shadowBlur = 20 + 20 * p; g2.fillRect(110 + 37 * 14.3 - 2, 1270 + 22 * 14 - 2, 11, 11); g2.restore();
      txt('1 ENTRE 100.000', W / 2, 1880 - 80, 56, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .6, lt), fill: GOLD }); });
  } else if (k === 'compare') {
    az = .1 + lt * .03; dist = 7;
    hud.push(() => { two('UN DÉCIMO CADA AÑO', 'TE TOCARÍA UNA VEZ', 'CADA 100.000 AÑOS', smooth(.1, .4, lt), 280, 52); const a = smooth(span * .4, span * .5, lt); const kk = smooth(span * .45, span * .8, lt);
      hbars([['DESDE EL PRIMER SORTEO (1812)', .00214 * 30, COP, '214 AÑOS'], ['LO QUE NECESITARÍAS', 1, GOLD, '100.000 AÑOS']], 1450, a, kk, 150); });
  } else if (k === 'prize') {
    az = -.2; dist = 7;
    hud.push(() => { tag('EL GORDO · POR DÉCIMO', 250, smooth(.1, .4, lt)); const tax = smooth(span * .45, span * .6, lt); const v = String(Math.round(lerp(400000, 328000, tax) / 1000) * 1000).replace(/(\d)(?=(\d{3})+$)/g, '$1.');
      txt(v + ' €', W / 2, 340, 100, { font: 'Montserrat', weight: 800, alpha: smooth(.1, .4, lt), fill: copperGrad(160, 920, 340, .5) });
      card('HACIENDA SE QUEDA EL 20 %', 'DE LO QUE PASA DE 40.000 €', null, smooth(span * .25, span * .35, lt), 1440); txt('− 72.000 €', W / 2, 1640, 64, { font: 'Montserrat', weight: 800, alpha: smooth(span * .45, span * .55, lt), fill: RED }); });
  } else if (k === 'why') {
    az = .4 + lt * .04; dist = 7; expo = .8;
    hud.push(() => { two('¿POR QUÉ JUGAMOS?', 'LO QUE MÁS DUELE', 'NO ES PERDER', smooth(.1, .4, lt), 280, 54); const a = smooth(span * .4, span * .5, lt);
      for (let i = 0; i < 8; i++) person(220 + i * 90, 1480, 1.6, a, i === 7 ? 'rgba(255,255,255,.35)' : GREEN); txt('¡NOS HA TOCADO!', 535, 1380, 36, { font: 'Montserrat', weight: 800, alpha: a, fill: GREEN });
      txt('…Y TÚ NO LLEVAS', W / 2, 1640, 52, { font: 'Montserrat', weight: 800, alpha: smooth(span * .65, span * .75, lt), fill: RED }); });
  } else if (k === 'you') {
    az = .2 - lt * .05; dist = 6.6; hud.push(() => { ask('¿CUÁNTO JUEGAS', 'TÚ ESTE AÑO?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { dist = 7 + lt * .3; expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camOrbit(V3(0, ty, 0), dist, az, .12, 35);
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .4, expo });
}
function renderCover() { renderFrame(3.6); coverText('PAGAS 20 €', 'RECUPERAS 14', 'las cuentas del Gordo'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
