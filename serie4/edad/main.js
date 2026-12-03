// NO LO SABÍAS — «La edad de tu perro no se multiplica por 7» (perros 3D)
// Wang et al. 2020, Cell Systems (UC San Diego): reloj epigenético de metilación en 104 labradores; edad humana ≈ 16·ln(edad perro) + 31.
// Tamaño: los perros grandes envejecen antes (Kraus et al. 2013, Am Nat). Revisión anual desde los 7 años: AAHA Senior Care Guidelines.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH, GOLDEN } from '../../perros3d/render/stage.js';
import { buildBody } from '../../perros3d/render/body.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart } from '../../perros3d/render/extras.js';

const CUTS = ['seven', 'study', 'fast', 'slow', 'size', 'tip', 'you', 'brand'];
const PUPB = { ...GOLDEN, snoutLen: .92, eyeR: .22, fur: [.93, .8, .6], furLight: [.99, .95, .88], furDark: [.72, .52, .32], iris: [.3, .15, .06] };
const pup = buildBody(PUPB, { shells: Math.max(5, SH - 1), env: ENV, headScale: 1.9 }); scene.add(pup.root); furLight(pup, V3(.5, .8, .6));
function placeP(x, z, ry = 0, s = .58) { place(pup, x, z, ry); pup.root.scale.setScalar(s); pup.root.visible = true; }
const human = (d) => 16 * Math.log(Math.max(d, .05)) + 31;
// gráfica edad perro → edad humana (curva logarítmica frente a la recta ×7)
function chart(a, upTo, t, showSeven) { if (a <= .01) return; const x0 = 170, x1 = 930, y0 = 1700, y1 = 1180; const X = d => lerp(x0, x1, d / 14), Y = h => lerp(y0, y1, h / 100);
  panel(90, 1110, 900, 680, a * .92); g2.save(); g2.globalAlpha = a; g2.strokeStyle = 'rgba(255,255,255,.2)'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(x0, y1); g2.lineTo(x0, y0); g2.lineTo(x1, y0); g2.stroke();
  if (showSeven > .01) { g2.globalAlpha = a * showSeven * .8; g2.setLineDash([10, 12]); g2.strokeStyle = RED; g2.lineWidth = 5; g2.beginPath(); g2.moveTo(X(0), Y(0)); g2.lineTo(X(14), Y(98)); g2.stroke(); g2.setLineDash([]); }
  g2.globalAlpha = a; g2.strokeStyle = COP; g2.lineWidth = 9; g2.shadowColor = COP; g2.shadowBlur = 18; g2.beginPath(); let first = true;
  for (let d = .1; d <= upTo; d += .05) { const x = X(d), y = Y(Math.max(0, human(d))); first ? g2.moveTo(x, y) : g2.lineTo(x, y); first = false; } g2.stroke(); g2.restore();
  if (upTo > .2) { const x = X(upTo), y = Y(human(upTo)); ring(x, y, 16, COP, a); txt(Math.round(human(upTo)) + ' años', x + (upTo > 10 ? -40 : 30), y - 40, 34, { font: 'Montserrat', weight: 800, alpha: a, align: upTo > 10 ? 'right' : 'left' }); }
  for (const v of [1, 2, 7, 12]) txt(String(v), X(v), y0 + 40, 26, { font: 'Montserrat', weight: 800, alpha: a * .8 });
  txt('AÑOS DEL PERRO', W / 2, y0 + 78, 20, { alpha: a * .6, spacing: 5 }); if (showSeven > .01) txt('×7', X(12.5), Y(93) - 20, 34, { font: 'Montserrat', weight: 800, alpha: a * showSeven, fill: RED }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0;
  key.intensity = 2.2; pup.root.visible = false; dog.root.visible = true; dog.root.scale.setScalar(1); U.uC.value.set(0, 0);
  if (t < TL.seven) { // gancho: cachorro de 1 año = adulto de 30
    const lt = t; place(dog, 30, 0, 0); dog.root.visible = false; placeP(0, 0, .35); pup.pose({ sit: 1, headYaw: .2 * Math.sin(t * 1.5), headRoll: .15, ear: .5, tail: { ph: t * 16, amp: .6, up: .5 } });
    orbit(lerp(.5, .3, lt / 5), lerp(40, 34, lt / 5), 7, 4, 0, 0);
    hud.push(() => { question('¿EDAD DE PERRO', '×7?', smooth(0, .2, t), 280); strike(330, 750, 350, smooth(1.0, 1.5, t), smooth(1.0, 1.2, t));
      big('1 AÑO', 1450, smooth(1.8, 2.1, t), '#fff', 70); stamp('= 30 HUMANOS', W / 2, 1560, smooth(2.6, 2.9, t), -.05, COP, 64); });
  } else if (t < TL.study) { // la regla del 7
    const lt = t - TL.seven; place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .05, ear: .2, tail: { ph: t * 6, amp: .3, up: .1 } }); orbit(lerp(.6, .4, lt / 8), 52, 12, 8, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); label('LA REGLA DEL 7', W / 2, 250, a, COP, 28); big('80 AÑOS ÷ 11 ≈ 7', 330, smooth(.4, .7, lt), null, 58);
      txt('PERO NO ENVEJECEN', W / 2, 1480, 46, { font: 'Montserrat', weight: 800, alpha: smooth((TL.study - TL.seven) * .55, (TL.study - TL.seven) * .62, lt) }); txt('AL MISMO RITMO', W / 2, 1550, 58, { font: 'Montserrat', weight: 800, alpha: smooth((TL.study - TL.seven) * .62, (TL.study - TL.seven) * .7, lt), fill: RED }); });
  } else if (t < TL.fast) { // estudio UC San Diego: ADN de 104 labradores
    const lt = t - TL.study; place(dog, 0, 0, .2); dog.pose({ sit: 1, headPitch: .1, headYaw: -.15, ear: .3, tail: { ph: t * 6, amp: .25, up: .1 } }); orbit(.25 + lt * .03, 50, 11, 8.5, 0, 0); expo = .85;
    hud.push(() => { const a = smooth(0, .3, lt); label('2020 · UC SAN DIEGO', W / 2, 250, a, COP, 26); big('104 LABRADORES', 330, smooth(.4, .7, lt), null, 66);
      // doble hélice 2D
      g2.save(); g2.globalAlpha = smooth(.8, 1.2, lt); for (let i = 0; i < 26; i++) { const y = 1250 + i * 20; const ph = i * .45 + t * 2; const xa = W / 2 + Math.sin(ph) * 120, xb = W / 2 - Math.sin(ph) * 120;
        g2.strokeStyle = 'rgba(159,216,255,.35)'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(xa, y); g2.lineTo(xb, y); g2.stroke(); g2.fillStyle = BLUE; g2.beginPath(); g2.arc(xa, y, 7, 0, 7); g2.fill(); g2.fillStyle = COP; g2.beginPath(); g2.arc(xb, y, 7, 0, 7); g2.fill();
        if (i % 5 === 2) { g2.fillStyle = '#fff'; g2.shadowColor = '#fff'; g2.shadowBlur = 14; g2.beginPath(); g2.arc(xa, y, 5, 0, 7); g2.fill(); g2.shadowBlur = 0; } } g2.restore();
      txt('MARCAS DE LA EDAD EN EL ADN', W / 2, 1830 - 70, 30, { font: 'Montserrat', weight: 800, alpha: smooth(1.4, 1.8, lt), fill: BLUE }); cite('Wang et al. · Cell Systems, 2020', a); });
  } else if (t < TL.slow) { // el primer año es una carrera
    const lt = t - TL.fast; dog.root.visible = false; U.uGrid.value = 1; U.uOff.value.set(0, t * 7); placeP(0, 0, 0, .55); pup.pose({ walk: { ph: t * 14, amp: 1, gait: 'gallop' }, tail: { ph: t * 16, amp: .6, up: .6 }, ear: .6 });
    orbit(.9, 44, 6, -.5, 0, 0); const up = lerp(.1, 2, smooth(.5, (TL.slow - TL.fast) * .85, lt));
    hud.push(() => { const a = smooth(0, .3, lt); question('EL PRIMER AÑO', 'ES UNA CARRERA', a, 280); chart(a, up, t, 0); cite('Wang et al. · Cell Systems, 2020', a); });
  } else if (t < TL.size) { // después frena
    const lt = t - TL.slow; U.uGrid.value = 1; U.uOff.value.set(0, t * 3); place(dog, 0, 0, 0); dog.pose({ walk: { ph: t * 6, amp: .7 }, tail: { ph: t * 5, amp: .25, up: .1 }, ear: .2, headPitch: .1 });
    orbit(.85, 62, 9, 1, 0, 0); const up = lerp(2, 12, smooth(.3, (TL.size - TL.slow) * .85, lt));
    hud.push(() => { const a = smooth(0, .3, lt); question('DESPUÉS', 'FRENA', a, 280); chart(1, up, t, smooth(1.5, 2.0, lt)); });
  } else if (t < TL.tip) { // tamaño: grande envejece antes
    const lt = t - TL.size; place(dog, -5.5, 0, .5); dog.root.scale.setScalar(1.25); dog.pose({ sit: 1, headPitch: .1, ear: .1, tail: { ph: t * 5, amp: .2, up: 0 } });
    placeP(6.5, 2, -.4, .5); pup.pose({ sit: 1, ear: .6, headYaw: .3, headRoll: .2 * Math.sin(t * 2), tail: { ph: t * 16, amp: .6, up: .6 } }); orbit(.1, 64, 12, 6.5, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('EL TAMAÑO', 'IMPORTA', a, 280); label('GRANDE · 7 AÑOS', 300, 1440, smooth(.8, 1.1, lt), RED, 24); txt('YA ES MAYOR', 300, 1500, 44, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.3, lt), fill: RED });
      label('PEQUEÑO · 7 AÑOS', 780, 1440, smooth(2.0, 2.3, lt), GREEN, 24); txt('EN FORMA', 780, 1500, 44, { font: 'Montserrat', weight: 800, alpha: smooth(2.2, 2.5, lt), fill: GREEN }); });
  } else if (t < TL.you) { // consejo: veterinario anual desde los 7
    const lt = t - TL.tip; place(dog, 0, 0, .25); dog.pose({ sit: 1, headPitch: .15 + .05 * Math.sin(lt * 2), ear: .3, tail: { ph: t * 7, amp: .35, up: .2 } }); orbit(lerp(.4, .2, lt / 5), 46, 11, 8, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); label('A PARTIR DE LOS 7', W / 2, 250, a, COP, 28); big('VETERINARIO', 330, smooth(.3, .6, lt), null, 66);
      item(true, 'UNA REVISIÓN AL AÑO', 1500, smooth(.8, 1.1, lt)); item(true, 'ANÁLISIS DE SANGRE', 1580, smooth(1.4, 1.7, lt)); item(true, 'DIENTES Y ARTICULACIONES', 1660, smooth(2.0, 2.3, lt)); });
  } else if (t < TL.brand) { // ¿cuántos años tiene tu perro?
    const lt = t - TL.you; place(dog, -3, -1, .4); dog.pose({ down: 1, headPitch: .1, ear: .3, tail: { ph: t * 6, amp: .3, up: 0 } }); placeP(5, 2, -.4, .58); pup.pose({ down: 1, headYaw: .3, ear: .5, tail: { ph: t * 10, amp: .4, up: 0 } });
    orbit(lerp(.35, .2, lt / 4), 50, 13, 4, 0, 1); bg.material.uniforms.uWarm.value = .3;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿CUÁNTOS AÑOS', 'TIENE TU PERRO?', a, 280); txt('¿Y EN AÑOS HUMANOS? CUÉNTANOSLO ↓', W / 2, 1560, 32, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 2 }); });
  } else { const lt = t - TL.brand; place(dog, -3, -1, .4); dog.pose({ down: 1, headPitch: .15, ear: .3 }); placeP(5, 2, -.4, .58); pup.pose({ down: 1, ear: .5 });
    orbit(.2 + lt * .03, 50 + lt * 2, 13, 4, 0, 1); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(2.9); coverText('LA EDAD DE TU PERRO', 'NO ES ×7', 'con un año ya es como un adulto de 30'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
