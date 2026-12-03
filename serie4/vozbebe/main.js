// NO LO SABÍAS — «Hablarle a tu perro con voz de bebé funciona» (perros 3D)
// Ben-Aderet et al. 2017 (Proc R Soc B, Lyon/Saint-Étienne): habla dirigida a perros más aguda; los cachorros reaccionan mucho más.
// Benjamin y Slocombe 2018 (Animal Cognition, York): los adultos prefieren al hablante con tono y contenido dirigidos a perros.
// Gergely et al. 2023 (Communications Biology, ELTE Budapest): fMRI en perros despiertos; la corteza auditiva responde más al habla dirigida a perros.
// Andics et al. 2016 (Science): procesan por separado entonación y significado de palabras.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, person, brain, furLight, ENV, SH, GOLDEN } from '../../perros3d/render/stage.js';
import { buildBody } from '../../perros3d/render/body.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item } from '../../perros3d/render/extras.js';

const CUTS = ['study', 'puppies', 'adults', 'brain', 'words', 'you', 'brand'];
const PUPB = { ...GOLDEN, snoutLen: .92, eyeR: .22, fur: [.93, .8, .6], furLight: [.99, .95, .88], furDark: [.72, .52, .32], iris: [.3, .15, .06] };
const pup = buildBody(PUPB, { shells: Math.max(5, SH - 1), env: ENV, headScale: 1.9 }); scene.add(pup.root); furLight(pup, V3(.5, .8, .6));
const tilt = (t, f = 1) => .35 * Math.sin(t * 1.3 * f) * (Math.abs(Math.sin(t * 1.3 * f)) > .3 ? 1 : .6);
function bubble(s, x, y, a, col = COP, size = 40) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.font = `800 ${size}px Montserrat`; const w = g2.measureText(s).width + 60; g2.fillStyle = 'rgba(10,20,36,.9)'; g2.strokeStyle = col; g2.lineWidth = 5; g2.shadowColor = col; g2.shadowBlur = 16;
  g2.beginPath(); g2.roundRect(x - w / 2, y - 50, w, 95, 30); g2.moveTo(x - 40, y + 45); g2.lineTo(x - 70, y + 85); g2.lineTo(x - 5, y + 45); g2.fill(); g2.stroke(); g2.restore(); txt(s, x, y + 14, size, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); }
function wave(x, y, w, h, a, f, amp, col, t) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 6; g2.shadowColor = col; g2.shadowBlur = 14; g2.beginPath();
  for (let i = 0; i <= 200; i++) { const u = i / 200; const env = Math.sin(u * Math.PI); const v = Math.sin(u * f * TAU - t * 6) * amp * env; i ? g2.lineTo(x + u * w, y + v * h) : g2.moveTo(x + u * w, y + v * h); } g2.stroke(); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .2;
  key.intensity = 2.2; U.uC.value.set(0, 0); dog.root.visible = true; pup.root.visible = false;
  if (t < TL.study) { // gancho: inclinación de cabeza al oír la voz
    const lt = t; place(dog, 0, 0, .1); dog.pose({ sit: 1, headPitch: .05, headRoll: tilt(t), ear: .6, tail: { ph: t * 12, amp: .6, up: .5 } }); orbit(lerp(.25, .1, lt / 4), lerp(46, 40, lt / 4), 12, 8, 0, 0);
    hud.push(() => { bubble('¿QUIÉN ES UN BUEN CHICO?', W / 2, 1330, smooth(.1, .3, t), '#ff9ad0', 38); question('VOZ DE BEBÉ', null, smooth(0, .2, t), 280); stamp('NO ES RIDÍCULO', W / 2, 1520, smooth(1.6, 1.9, lt), -.05, COP, 56); stamp('FUNCIONA', W / 2, 1650, smooth(2.6, 2.9, lt), .04, GREEN, 70); });
  } else if (t < TL.puppies) { // 2017 Francia: más aguda y más despacio
    const lt = t - TL.study, span = TL.puppies - TL.study; place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .05, headRoll: tilt(t) * .5, ear: .4, tail: { ph: t * 8, amp: .4, up: .3 } }); orbit(.5, 58, 12, 4.5, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); label('2017 · FRANCIA', W / 2, 250, a, COP, 26); big('GRABARON A GENTE', 335, smooth(.3, .6, lt), null, 56); panel(90, 1180, 900, 560, smooth(.6, .9, lt) * .92);
      label('VOZ NORMAL', W / 2, 1240, smooth(.6, .9, lt), '#fff', 24); wave(150, 1320, 780, 50, smooth(.6, .9, lt), 7, 1, BLUE, t);
      label('VOZ PARA PERROS', W / 2, 1440, smooth(span * .4, span * .46, lt), '#ff9ad0', 24); wave(150, 1540, 780, 80, smooth(span * .4, span * .46, lt), 14, 1, '#ff9ad0', t * .6);
      item(true, 'MÁS AGUDA', 1660, smooth(span * .55, span * .6, lt), '#ff9ad0'); txt('✓ MÁS DESPACIO', 560, 1660, 36, { align: 'left', font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .75, lt), fill: '#ff9ad0' }); cite('Ben-Aderet et al. · Proc. R. Soc. B, 2017', a); });
  } else if (t < TL.adults) { // cachorros: reaccionan muchísimo más
    const lt = t - TL.puppies; dog.root.visible = false; place(pup, 0, 0, .2); pup.root.scale.setScalar(.6); pup.root.visible = true; const bow = fract(lt * .7) < .5 ? 1 : 0;
    pup.pose({ bow: .7 * bow, headRoll: tilt(t, 1.5), ear: .7, tail: { ph: t * 18, amp: .8, up: .8 } }); pup.root.position.y = Math.abs(Math.sin(lt * 5)) * .6 * (1 - bow); orbit(.4, 32, 7, 3, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('LOS CACHORROS', 'REACCIONABAN MUCHO MÁS', a, 280); for (let i = 0; i < 5; i++) { const u = fract(t * .5 + i / 5); glow(300 + i * 120, 1500 - u * 300, 30, 'rgba(255,154,208,1)', a * Math.sin(u * Math.PI)); } });
  } else if (t < TL.brain) { // 2018 York: los adultos eligen a quien habla así
    const lt = t - TL.adults, span = TL.brain - TL.adults; const w = smooth(span * .35, span * .75, lt); place(dog, lerp(0, -5, w), lerp(0, 4, w), lerp(0, -.6, w));
    dog.pose(w > .02 && w < .98 ? { walk: { ph: t * 9, amp: .8 }, tail: { ph: t * 12, amp: .6, up: .5 }, ear: .4 } : { sit: w >= .98 ? 1 : 0, headRoll: tilt(t) * .5, ear: .5, tail: { ph: t * 12, amp: .5, up: .4 } }); orbit(.0, 62, 13, 5, 2, 0);
    hud.push(() => { const a = smooth(0, .3, lt); label('2018 · UNIVERSIDAD DE YORK', W / 2, 250, a, COP, 26); big('¿Y LOS ADULTOS?', 335, smooth(.3, .6, lt), null, 60);
      person(260, 1500, 1, smooth(.5, .8, lt), '#ff9ad0'); person(820, 1500, 1, smooth(.5, .8, lt), BLUE); bubble('¿QUIÉN ES UN BUEN CHICO?', 330, 1280, smooth(.8, 1.1, lt), '#ff9ad0', 26); bubble('HOLA.', 820, 1280, smooth(1.0, 1.3, lt), BLUE, 30);
      stamp('SE QUEDABAN CON ESTE', 300, 1700, smooth(span * .8, span * .86, lt), -.05, GREEN, 36); cite('Benjamin y Slocombe · Animal Cognition, 2018', a); });
  } else if (t < TL.words) { // 2023 Hungría: cerebro en escáner
    const lt = t - TL.brain, span = TL.words - TL.brain; place(dog, 0, 0, .3); dog.pose({ down: 1, headPitch: .15, ear: .2, tail: { ph: 0, amp: 0, up: 0 } }); orbit(.5, 44, 11, 5, 0, 0); expo = .8; bg.material.uniforms.uWarm.value = 0;
    hud.push(() => { const a = smooth(0, .3, lt); label('2023 · HUNGRÍA', W / 2, 250, a, COP, 26); big('PERROS EN UN ESCÁNER', 335, smooth(.3, .6, lt), null, 54); panel(150, 1220, 780, 480, smooth(.8, 1.1, lt) * .92);
      const k = smooth(span * .4, span * .55, lt); brain(W / 2, 1440, 1.6, smooth(.8, 1.1, lt), .3 + .7 * k * (.7 + .3 * Math.sin(t * 6)), .3 + .7 * k * (.7 + .3 * Math.sin(t * 6 + 1)), t);
      txt('MÁS ACTIVIDAD CON ESA VOZ', W / 2, 1660, 34, { font: 'Montserrat', weight: 800, alpha: k, fill: '#ff9ad0' }); cite('Gergely et al. · Communications Biology, 2023', a); });
  } else if (t < TL.you) { // tono y palabras
    const lt = t - TL.words, span = TL.you - TL.words; place(dog, 0, 0, .2); dog.pose({ sit: 1, headRoll: tilt(t, .8), headPitch: .05, ear: .5, tail: { ph: t * 9, amp: .45, up: .35 } }); orbit(.35, 58, 12, 4.5, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('¿ENTIENDEN', 'LO QUE DICES?', a, 280); big('EN PARTE', 470, smooth(1.0, 1.3, lt), GREEN, 56);
      item(true, 'EL TONO → CÓMO TE SIENTES', 1500, smooth(span * .35, span * .42, lt), '#ff9ad0'); item(true, 'LAS PALABRAS → QUÉ QUIERES', 1590, smooth(span * .6, span * .67, lt), BLUE); });
  } else if (t < TL.brand) { // ¿le hablas así?
    const lt = t - TL.you; place(dog, 0, 0, 0); dog.pose({ sit: 1, headRoll: tilt(t), headPitch: -.05, ear: .6, tail: { ph: t * 12, amp: .6, up: .5 } }); orbit(lerp(.2, .05, lt / 3), lerp(44, 38, lt / 3), 13, 8, 0, 0); bg.material.uniforms.uWarm.value = .4;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿TÚ TAMBIÉN LE HABLAS', 'ASÍ A TU PERRO?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1600, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; place(dog, 0, 0, 0); dog.pose({ sit: 1, headRoll: tilt(t) * .6, ear: .5 }); orbit(lt * .05, 38 + lt * 3, 13, 7, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(3.0); coverText('VOZ DE BEBÉ', 'A TU PERRO', 'no es ridículo: funciona'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
