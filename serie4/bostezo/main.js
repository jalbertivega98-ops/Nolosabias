// NO LO SABÍAS — «Si tu perro bosteza cuando le riñes» (perros 3D)
// Bostezo como señal de estrés/calma: Beerda et al. 1998; Rugaas (señales de calma). Lamerse el hocico, apartar la mirada, orejas atrás.
// Joly-Mascheroni, Senju y Shepherd 2008 (Biology Letters, Londres): 21 de 29 perros bostezaron al ver bostezar a una persona.
// Romero, Konno y Hasegawa 2013 (PLOS ONE, Tokio): más contagio con el bostezo del dueño que con el de un desconocido.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, person } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, bars } from '../../perros3d/render/extras.js';

const CUTS = ['stress', 'calm', 'contagious', 'owner', 'tip', 'you', 'brand'];
// bostezo: cabeza arriba, lengua fuera; k 0..1
const yawnK = (lt, a, d = 1.6) => Math.sin(Math.PI * clamp((lt - a) / d, 0, 1)) ** .7;
function poseY(k, base = {}) { return { sit: 1, ...base, headPitch: (base.headPitch || 0) * (1 - k) - .5 * k, ear: (base.ear ?? 0) * (1 - k) - .3 * k, pant: k > .12 ? { ph: Math.PI / 2 } : base.pant }; }
function bubble(x, y, s, a, col = RED) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.fillStyle = 'rgba(10,20,36,.9)'; g2.strokeStyle = col; g2.lineWidth = 5; g2.shadowColor = col; g2.shadowBlur = 16;
  g2.beginPath(); g2.roundRect(x - 120, y - 60, 240, 110, 30); g2.moveTo(x - 20, y + 50); g2.lineTo(x - 50, y + 95); g2.lineTo(x + 10, y + 50); g2.fill(); g2.stroke(); g2.restore(); txt(s, x, y + 16, 54, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); }
function dotGrid(a, n, tot, k, col) { if (a <= .01) return; const cols = 8; for (let i = 0; i < tot; i++) { const x = 205 + (i % cols) * 95, y = 1300 + Math.floor(i / cols) * 95; const on = i < n * k;
  g2.save(); g2.globalAlpha = a * (on ? 1 : .3); g2.fillStyle = on ? col : 'rgba(255,255,255,.45)'; if (on) { g2.shadowColor = col; g2.shadowBlur = 14; } g2.beginPath(); g2.arc(x, y, 28, 0, TAU); g2.fill();
  g2.fillStyle = 'rgba(2,6,14,.85)'; g2.beginPath(); g2.ellipse(x, y + 8, 9, on ? 12 : 3, 0, 0, TAU); g2.fill(); g2.restore(); } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0;
  key.intensity = 2.2; U.uC.value.set(0, 0);
  if (t < TL.stress) { // gancho: le riñes y bosteza
    const lt = t; const k = yawnK(lt, 1.7); place(dog, 0, 0, .15); dog.pose(poseY(k, { headPitch: .2, ear: -.7, tail: { ph: 0, amp: 0, up: -.4 }, crouch: .1 })); orbit(lerp(.35, .25, lt / 5), lerp(52, 46, lt / 5), 12, 7, 0, 0);
    hud.push(() => { bubble(800, 520, 1, smooth(.1, .3, t) * (1 - smooth(1.6, 1.9, t))); question('SI BOSTEZA', 'CUANDO LE RIÑES…', smooth(0, .2, t), 280); txt('NO TIENE SUEÑO', W / 2, 1500, 52, { font: 'Montserrat', weight: 800, alpha: smooth(2.4, 2.7, t) }); stamp('NI PASA DE TI', W / 2, 1600, smooth(3.4, 3.7, lt), -.05, COP, 56); });
  } else if (t < TL.calm) { // bostezan cuando están tensos
    const lt = t - TL.stress, span = TL.calm - TL.stress; const k = yawnK(lt, span * .62); place(dog, 0, 0, .3); dog.pose(poseY(k, { crouch: .25, headPitch: .25, ear: -.6, tail: { ph: 0, amp: 0, up: -.5 } })); orbit(.55, 46, 12, 6.5, 0, 0); expo = .85;
    hud.push(() => { const a = smooth(0, .3, lt); question('BOSTEZAN CUANDO', 'ESTÁN TENSOS', a, 280); ['EN EL VETERINARIO', 'EN EL COCHE', 'SI ALGUIEN LES HABLA ENFADADO'].forEach((s, i) => item(true, s, 1460 + i * 80, smooth(.6 + i * span * .2, .9 + i * span * .2, lt), COP)); });
  } else if (t < TL.contagious) { // señales de calma
    const lt = t - TL.calm, span = TL.contagious - TL.calm; const st = lt < span * .45 ? 0 : lt < span * .7 ? 1 : 2;
    place(dog, 0, 0, .1); dog.pose({ sit: 1, headPitch: .15, headYaw: st === 1 ? .7 : 0, ear: st === 2 ? -1 : -.3, pant: st === 0 && fract(lt * 1.2) < .3 ? { ph: lt * 20 } : null, tail: { ph: 0, amp: 0, up: -.3 } });
    orbit(.15, 40, 13, 9.5, 0, 0); expo = .9;
    hud.push(() => { const a = smooth(0, .3, lt); question('ES SU FORMA DE', 'BAJAR LA TENSIÓN', a, 280); ['LAMERSE EL HOCICO', 'APARTAR LA MIRADA', 'OREJAS HACIA ATRÁS'].forEach((s, i) => item(true, s, 1480 + i * 80, smooth([span * .3, span * .45, span * .7][i], [span * .3, span * .45, span * .7][i] + .3, lt), BLUE)); });
  } else if (t < TL.owner) { // contagio: 21 de 29
    const lt = t - TL.contagious, span = TL.owner - TL.contagious; const k = yawnK(lt, span * .55, 1.8); place(dog, 2, 0, -.3); dog.pose(poseY(k, { headPitch: .05, ear: .2, tail: { ph: t * 5, amp: .2, up: 0 } })); orbit(.1, 52, 12, 8, 0, -2);
    hud.push(() => { const a = smooth(0, .3, lt); label('2008 · LONDRES', W / 2, 250, a, COP, 26); big('SE CONTAGIAN', 335, smooth(.3, .6, lt), null, 64);
      person(170, 760, .8, smooth(.6, .9, lt)); const pk = yawnK(lt, span * .25, 1.4); g2.save(); g2.globalAlpha = smooth(.6, .9, lt); g2.fillStyle = '#000'; g2.beginPath(); g2.ellipse(170, 760 - 96 + 8, 10, 4 + 14 * pk, 0, 0, TAU); g2.fill(); g2.restore();
      panel(150, 1230, 780, 420, smooth(1.2, 1.5, lt) * .9); dotGrid(smooth(1.2, 1.5, lt), 21, 29, smooth(1.6, span * .8, lt), COP); big('21 DE 29 PERROS', 1720, smooth(span * .6, span * .7, lt), null, 54); cite('Joly-Mascheroni et al. · Biology Letters, 2008', a); });
  } else if (t < TL.tip) { // más con su dueño
    const lt = t - TL.owner; place(dog, 0, 0, .2); dog.pose({ sit: 1, headPitch: .05, ear: .4, tail: { ph: t * 8, amp: .45, up: .3 } }); orbit(.45, 58, 12, 5, 0, 0); bg.material.uniforms.uWarm.value = .25;
    hud.push(() => { const a = smooth(0, .3, lt); label('2013 · JAPÓN', W / 2, 250, a, COP, 26); big('MÁS CON SU DUEÑO', 335, smooth(.3, .6, lt), null, 60); panel(90, 1200, 900, 480, smooth(.8, 1.1, lt) * .92);
      bars(200, 1560, 680, 300, [1, .45], ['SU DUEÑO', 'UN DESCONOCIDO'], smooth(.8, 1.1, lt), [COP, BLUE], smooth(1.0, 2.6, lt) * 2); cite('Romero, Konno y Hasegawa · PLOS ONE, 2013', a); });
  } else if (t < TL.you) { // si le riñes y bosteza, para
    const lt = t - TL.tip; place(dog, 0, 0, .1); dog.pose({ sit: 1, headPitch: .15 - .15 * smooth(1, 2.5, lt), ear: lerp(-.6, .3, smooth(1, 2.5, lt)), tail: { ph: t * 6, amp: .3 * smooth(1, 2.5, lt), up: 0 } }); orbit(.3, 52, 12, 7, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('SI LE RIÑES Y BOSTEZA', 'PARA', a, 280); stamp('EL MENSAJE YA HA LLEGADO', W / 2, 1560, smooth(1.4, 1.7, lt), -.05, GREEN, 48); });
  } else if (t < TL.brand) { // ¿has probado a bostezar?
    const lt = t - TL.you; const k = yawnK(lt, 1.2, 1.6); place(dog, 0, 0, 0); dog.pose(poseY(k, { headPitch: .05, ear: .3, tail: { ph: t * 6, amp: .3, up: .1 } })); orbit(lerp(.2, .05, lt / 3), lerp(46, 40, lt / 3), 13, 8.5, 0, 0); bg.material.uniforms.uWarm.value = .35;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿HAS PROBADO A BOSTEZAR', 'DELANTE DE TU PERRO?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1600, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; place(dog, 0, 0, 0); dog.pose({ down: 1, headPitch: .2, ear: .3 }); orbit(lt * .05, 34 + lt * 3, 13, 6, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(2.5); coverText('SI TU PERRO BOSTEZA', 'CUANDO LE RIÑES', 'no es sueño: te está diciendo algo'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
