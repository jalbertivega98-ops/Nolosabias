// NO LO SABÍAS — «Cuando tu perro te lame la cara, te saluda como un cachorro de lobo» (perros 3D)
// Los cachorros de lobo lamen la comisura de la boca de los adultos para pedir regurgitación (Mech; Fox 1971); en adultos persiste como saludo/apaciguamiento («active submission», Schenkel 1967).
// Sal del sudor; boca con muchas bacterias (Pasteurella, Capnocytophaga): riesgo bajo en sanos, evitar heridas, bebés e inmunodeprimidos (CDC).
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract, Particles, rng } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH, other } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart } from '../../perros3d/render/extras.js';
import { sec, flashes, check, tell } from '../../lib/b4.js';

const KEYS = ['hook', 'wolf', 'calm', 'salt', 'hygiene', 'you', 'brand'];
const wolf = other(); wolf.root.visible = false; const R = rng(6);
const PS = new Particles(500, { size: .45, seed: 4 }); scene.add(PS.obj); const pts = Array.from({ length: 200 }, () => [R(), R(), R()]);
const lick = (ph, k = 1) => { const s = Math.max(0, Math.sin(ph)); return { headPitch: -.35 * s * k - .1, pant: { ph: ph * 2 }, ear: .3 + .2 * s }; };
function hearts(t, x, y, a) { if (a <= .01) return; for (let i = 0; i < 4; i++) { const u = fract(t * .5 + i / 4); heart(x + Math.sin(u * 6 + i) * 60 + (i - 1.5) * 50, y - u * 260, 1.4 + u, a * Math.sin(u * Math.PI)); } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin();
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .2; U.uC.value.set(0, 0);
  key.intensity = 2.2; dog.root.scale.setScalar(1); dog.root.visible = true; wolf.root.visible = false; wolf.root.scale.setScalar(1);
  if (k === 'hook') {
    place(dog, 0, 0, .1); dog.pose({ sit: 1, ...lick(t * 7), tail: { ph: t * 14, amp: .7, up: .5 } }); orbit(lerp(.25, .1, lt / span), lerp(46, 40, lt / span), 11, 8, 2, 0); fade = 1 - smooth(0, .2, t);
    hud.push(() => { question('¿TE ESTÁ', 'DANDO BESOS?', smooth(0, .2, t), 270); strike(260, 820, 336, smooth(1.3, 1.8, lt), smooth(1.3, 1.5, lt)); hearts(t, W / 2, 1300, 1 - smooth(1.2, 1.8, lt));
      big('TE SALUDA COMO', 1490, smooth(2.2, 2.5, lt), '#fff', 50); big('UN CACHORRO DE LOBO', 1570, smooth(2.8, 3.1, lt), null, 58); });
  } else if (k === 'wolf') {
    wolf.root.visible = true; place(wolf, 0, 0, 0); wolf.pose({ headPitch: .25, ear: .2, tail: { ph: t * 3, amp: .2, up: .3 } });
    place(dog, .5, 14.5, Math.PI); dog.root.scale.setScalar(.6); dog.pose({ ...lick(t * 8), headPitch: -.5 - .3 * Math.max(0, Math.sin(t * 8)), crouch: .4, tail: { ph: t * 16, amp: .7, up: .4 } });
    orbit(1.45, 74, 13, 7, 6, 0); expo = .9;
    hud.push(() => { question('LOS CACHORROS DE LOBO', 'LAMEN LA BOCA DEL ADULTO', smooth(.1, .4, lt), 270); big('ASÍ PIDEN COMIDA', 1470, smooth(span * .3, span * .38, lt), '#fff', 52);
      big('Y SE QUEDA COMO SALUDO', 1560, smooth(span * .6, span * .68, lt), null, 50); txt('«ERES IMPORTANTE PARA MÍ»', W / 2, 1650, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: '#ff7a8a' }); });
  } else if (k === 'calm') {
    wolf.root.visible = true; place(wolf, -7, 0, Math.PI / 2); wolf.pose({ sit: 1, headPitch: .2, headYaw: .2, ear: .6, tail: { ph: t * 2, amp: .1 } });
    place(dog, 9, 1, -Math.PI / 2); dog.pose({ ...lick(t * 6, .7), crouch: .2, tail: { ph: t * 10, amp: .5, up: 0 } }); orbit(.1, 92, 14, 8, 0, 1);
    hud.push(() => { question('TAMBIÉN SIRVE', 'PARA CALMAR', smooth(.1, .4, lt), 270); txt('«TRANQUILO, VENGO EN PAZ»', W / 2, 1520, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .35, span * .45, lt), fill: BLUE }); });
  } else if (k === 'salt') {
    place(dog, 0, 0, .1); dog.pose({ sit: 1, ...lick(t * 7), tail: { ph: t * 12, amp: .6, up: .4 } }); orbit(.2, 40, 11, 9, 2, 0);
    dog.root.updateMatrixWorld(true); const m = wp(dog.dogHead); for (const [a, b, c] of pts.slice(0, 80)) { const u = fract(t * .6 + a); PS.push(m.x + (b - .5) * 10, m.y + 3 + u * 4, m.z + 6 + (c - .5) * 3, 1.6 * (1 - u), 1.6 * (1 - u), 1.7 * (1 - u)); }
    hud.push(() => { question('Y ADEMÁS…', 'SABES SALADO', smooth(.1, .4, lt), 270); big('LA SAL DEL SUDOR', 1500, smooth(span * .3, span * .4, lt), '#fff', 52); txt('Y A ÉL LE ENCANTA', W / 2, 1590, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt), fill: COP }); });
  } else if (k === 'hygiene') {
    place(dog, 0, 0, .2); dog.pose({ sit: 1, pant: { ph: t * 6 }, ear: .3, tail: { ph: t * 6, amp: .3 } }); orbit(.35, 38, 10, 9, 2, 0); expo = .9;
    dog.root.updateMatrixWorld(true); const m = wp(dog.dogHead); for (const [a, b, c] of pts) { const r = 3 + a * 4, ph = t * (1 + b) + c * 20; PS.push(m.x + Math.cos(ph) * r, m.y - 1 + Math.sin(t * 2 + a * 9) * 1.5, m.z + 4 + Math.sin(ph) * r * .5, .3, 1.5 * smooth(span * .2, span * .3, lt), .5); }
    hud.push(() => { question('¿ES HIGIÉNICO?', 'EN SANOS, RIESGO BAJO', smooth(.1, .4, lt), 270); label('PERO SU BOCA ESTÁ LLENA DE BACTERIAS', W / 2, 1320, smooth(span * .2, span * .3, lt), GREEN, 26);
      item(false, 'HERIDAS', 1440, smooth(span * .45, span * .52, lt)); item(false, 'LA CARA DE LOS BEBÉS', 1520, smooth(span * .58, span * .65, lt)); item(false, 'PERSONAS CON DEFENSAS BAJAS', 1600, smooth(span * .72, span * .8, lt)); });
  } else if (k === 'you') {
    place(dog, 0, 0, .1); dog.pose({ sit: 1, ...lick(t * 7), tail: { ph: t * 14, amp: .7, up: .5 } }); orbit(.2 - lt * .05, 44, 11, 8, 2, 0);
    hud.push(() => { question('¿TU PERRO', 'ES DE LAMETONES?', smooth(.05, .3, lt), 280); hearts(t, W / 2, 1350, smooth(.2, .5, lt)); tell(smooth(.6, .9, lt), 1580); });
  } else { place(dog, 0, 0, .1); dog.pose({ sit: 1, ear: .4, pant: { ph: t * 5 } }); orbit(.2 + lt * .03, 40 + lt * 2, 11, 8, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(3.2); coverText('NO SON BESOS', 'ES UN SALUDO DE LOBO', 'por qué tu perro te lame la cara'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
