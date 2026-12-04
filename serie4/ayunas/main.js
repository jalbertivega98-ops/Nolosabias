// NO LO SABÍAS — «Entrenar en ayunas no te hace perder más grasa»
// Schoenfeld et al. 2014 (J Int Soc Sports Nutr, CUNY Lehman College, Nueva York): 4 semanas de cardio en ayunas vs tras comer, dieta hipocalórica igual; pérdida de grasa similar.
// Más oxidación de grasa durante el ejercicio en ayunas, compensada después (Iwayama et al. 2015; revisión Hackett y Hagstrom 2017). Rendimiento peor en esfuerzos largos (Aird et al. 2018, meta-análisis).
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'during', 'study', 'balance', 'perf', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const A = makeMannequin(); const B = makeMannequin({ color: 0x7f8aa0, accent: 0x5a7fb0 }); scene.add(A, B);
// balanza de platos (comes / gastas)
const bal = new THREE.Group(); scene.add(bal); bal.scale.setScalar(.8); const bl = new THREE.PointLight(0xffe0b0, 4, 6, 1.2); bl.position.set(0, 2.6, 1.5); bal.add(bl); const metal = new THREE.MeshStandardMaterial({ color: 0xc8a060, metalness: .8, roughness: .3 });
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 1.6, 16), metal); p.position.y = .8; bal.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(.3, .35, .08, 32), metal); b.position.y = .04; bal.add(b); }
const beam = new THREE.Group(); beam.position.y = 1.6; bal.add(beam); { const m = new THREE.Mesh(new THREE.BoxGeometry(2, .05, .05), metal); beam.add(m); }
const pans = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .95; beam.add(g); const pan = new THREE.Mesh(new THREE.CylinderGeometry(.35, .25, .06, 32), metal); pan.position.y = -.6; g.add(pan);
  for (const a of [0, 2.1, 4.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .62, 6), metal); w.position.set(Math.cos(a) * .25, -.3, Math.sin(a) * .25); w.rotation.z = -Math.cos(a) * .4; w.rotation.x = Math.sin(a) * .4; g.add(w); } return g; });
const foods = [glowSprite([1.8, 1.1, .4], .5), glowSprite([.4, 1.2, 2], .5)]; foods.forEach((f, i) => { f.position.y = -.4; pans[i].add(f); });
// indicador de combustible (grasa vs azúcar)
function fuel(y, fat, a, l) { if (a <= .01) return; txt(l, W / 2, y - 60, 26, { spacing: 4, alpha: a, fill: COP }); g2.save(); g2.globalAlpha = a; const x0 = 120, w = 840;
  g2.fillStyle = '#ffb070'; g2.shadowColor = '#ffb070'; g2.shadowBlur = 14; g2.fillRect(x0, y - 18, w * fat, 40); g2.fillStyle = BLUE; g2.shadowColor = BLUE; g2.fillRect(x0 + w * fat, y - 18, w * (1 - fat), 40); g2.restore();
  txt('GRASA ' + Math.round(fat * 100) + '%', x0, y + 55, 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: a, fill: '#ffb070' }); txt('AZÚCAR ' + Math.round((1 - fat) * 100) + '%', x0 + w, y + 55, 30, { align: 'right', font: 'Montserrat', weight: 800, alpha: a, fill: BLUE }); }
function clock(x, y, r, h, a) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#fff'; g2.lineWidth = 5; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.stroke(); g2.lineCap = 'round';
  const ang = (h % 12) / 12 * Math.PI * 2 - Math.PI / 2, am = (h % 1) * Math.PI * 2 - Math.PI / 2; g2.lineWidth = 7; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.cos(ang) * r * .5, y + Math.sin(ang) * r * .5); g2.stroke();
  g2.lineWidth = 4; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.cos(am) * r * .8, y + Math.sin(am) * r * .8); g2.stroke(); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  A.visible = true; B.visible = false; bal.visible = false; A.position.set(0, 0, 0); B.position.set(0, 0, 0);
  if (k === 'hook') {
    setPose(A, gait(t * 1.4, 1)); camOrbit(V3(0, .95, 0), lerp(5.4, 4.8, lt / span), .7 + lt * .04, .1, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('EN AYUNAS = MÁS GRASA PERDIDA', 300, smooth(0, .2, t), smooth(1.4, 1.9, lt)); txt('AUNQUE AL ENTRENAR', W / 2, 1500, 44, { font: 'Montserrat', weight: 800, alpha: smooth(2.4, 2.7, lt) });
      stamp('SÍ QUEMES MÁS', W / 2, 1610, smooth(3.0, 3.3, lt), -.05, COP, 58); });
  } else if (k === 'during') {
    const after = smooth(span * .45, span * .55, lt); setPose(A, after > .5 ? { shA: [.2, .2], hdT: .2 * Math.sin(t) } : gait(t * 1.4, 1)); camOrbit(V3(0, .95, 0), 5.4, .5 + lt * .04, .1, 35);
    hud.push(() => { const a = 1 - after; fuel(1480, lerp(.35, .6, smooth(.3, 2, lt)), smooth(.2, .5, lt) * a, 'CORRIENDO SIN DESAYUNAR'); fuel(1480, lerp(.6, .3, smooth(span * .55, span * .8, lt)), after, 'EL RESTO DEL DÍA');
      two(null, after > .5 ? 'LUEGO COMPENSA' : 'MIENTRAS CORRES', after > .5 ? 'MÁS AZÚCAR, MENOS GRASA' : 'TIRAS MÁS DE GRASA', 1, 290, 54); clock(W / 2, 700, 0, 0, 0); });
  } else if (k === 'study') {
    B.visible = true; A.position.set(-.6, 0, 0); B.position.set(.6, 0, 0); setPose(A, gait(t * 1.4, 1)); setPose(B, gait(t * 1.4 + .3, 1)); camOrbit(V3(0, .95, 0), 6.2, .25, .12, 35);
    hud.push(() => { card('2014 · NUEVA YORK', 'MISMO CARDIO · MISMA DIETA', '4 SEMANAS', smooth(.1, .4, lt), 360); txt('EN AYUNAS', 330, 1360, 30, { font: 'Montserrat', weight: 800, alpha: smooth(.6, .9, lt) }); txt('DESPUÉS DE COMER', 750, 1360, 30, { font: 'Montserrat', weight: 800, alpha: smooth(.6, .9, lt) });
      const a = smooth(span * .6, span * .7, lt); txt('GRASA PERDIDA', W / 2, 1480, 28, { spacing: 4, alpha: a, fill: COP }); stamp('LA MISMA', W / 2, 1600, smooth(span * .7, span * .75, lt), -.05, GREEN, 70); });
  } else if (k === 'balance') {
    A.visible = false; bal.visible = true; const tilt = .12 * Math.sin(lt * 1.6) * (1 - smooth(span * .6, span, lt)); beam.rotation.z = tilt; pans.forEach(p => p.rotation.z = -tilt);
    camOrbit(V3(0, 1.0, 0), 7.6, .1, .12, 35);
    hud.push(() => { two('LO QUE MANDA', 'EL BALANCE', 'DEL DÍA ENTERO', smooth(.1, .4, lt), 290, 58); const p0 = project(pans[0].localToWorld(V3(0, -.75, 0))), p1 = project(pans[1].localToWorld(V3(0, -.75, 0)));
      txt('LO QUE COMES', p0.x, p0.y + 60, 34, { font: 'Montserrat', weight: 800, alpha: smooth(.5, .8, lt), fill: '#ffb070' }); txt('LO QUE GASTAS', p1.x, p1.y + 60, 34, { font: 'Montserrat', weight: 800, alpha: smooth(.8, 1.1, lt), fill: BLUE }); });
  } else if (k === 'perf') {
    const slow = smooth(.5, span * .7, lt); setPose(A, mixPose(gait(t * lerp(1.4, .9, slow), lerp(1, .2, slow)), { spF: .4, hdF: .3, shA: [.1, .1] }, slow * .5)); camOrbit(V3(0, .95, 0), 5.2, 1.0 - lt * .04, .1, 35); expo = lerp(1, .8, slow);
    hud.push(() => { two('EN ENTRENOS INTENSOS O LARGOS', 'MUCHOS RINDEN PEOR', null, smooth(.1, .4, lt), 300, 54); const lv = lerp(1, .18, slow);
      g2.save(); g2.globalAlpha = smooth(.3, .6, lt); g2.strokeStyle = '#fff'; g2.lineWidth = 6; g2.beginPath(); g2.roundRect(W / 2 - 160, 1440, 300, 120, 18); g2.stroke(); g2.fillRect(W / 2 + 145, 1475, 22, 50);
      const c = lv < .3 ? RED : GREEN; g2.fillStyle = c; g2.shadowColor = c; g2.shadowBlur = 16; g2.fillRect(W / 2 - 145, 1455, 270 * lv, 90); g2.restore();
      txt('VAS FLOJO → GASTAS MENOS', W / 2, 1660, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt), fill: RED }); });
  } else if (k === 'fix') {
    setPose(A, gait(t * 1.3, .9)); camOrbit(V3(0, .95, 0), 5.4, .6 - lt * .04, .1, 35);
    hud.push(() => { two(null, 'ENTRENA CUANDO', 'MEJOR TE SIENTE', smooth(.1, .4, lt), 290, 58); check(true, '¿TE GUSTA EN AYUNAS? ADELANTE', 1440, smooth(span * .3, span * .4, lt), 34);
      check(false, '¿MAREOS O SIN FUERZA? COME ALGO', 1530, smooth(span * .6, span * .7, lt), 34); });
  } else if (k === 'you') {
    setPose(A, gait(t * 1.4, 1)); camOrbit(V3(0, .95, 0), 5.4, .8 - lt * .05, .1, 35);
    hud.push(() => { ask('¿EN AYUNAS', 'O DESAYUNADO?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { setPose(A, gait(t * .6, 0)); camOrbit(V3(0, .95, 0), 5.6 + lt * .3, .9, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(3.4); coverText('ENTRENAR EN AYUNAS', 'NO QUEMA MÁS GRASA', 'aunque al entrenar sí lo parezca'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
