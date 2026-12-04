// NO LO SABÍAS — «En Nochevieja, casi la mitad de los perros lo pasan fatal» (perros 3D)
// Blackwell, Bradshaw y Casey 2013 (Appl Anim Behav Sci): encuesta a 3.897 dueños en Reino Unido; 49 % refería miedo a ruidos, sobre todo fuegos artificiales.
// Audición canina ~67 Hz–45 kHz (humana ~20 Hz–20 kHz). Consolar no refuerza el miedo (AVSAB; Mills). Tratamientos preventivos con el veterinario (p. ej., dexmedetomidina oromucosa, desensibilización).
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract, Particles, rng } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart } from '../../perros3d/render/extras.js';
import { sec, flashes, check, hbars, tell } from '../../lib/b4.js';

const KEYS = ['hook', 'ear', 'data', 'signs', 'tip', 'vet', 'you', 'brand'];
const R = rng(12); const sx = (R() - .5); const PS = new Particles(2600, { size: 4.5, seed: 5, fog: false }); scene.add(PS.obj);
const bursts = Array.from({ length: 9 }, (_, i) => ({ x: (R() - .5) * 110, y: 24 + R() * 24, z: -80 - R() * 40, t0: R() * 3, col: [[2.4, .8, .4], [.5, 1.4, 2.4], [2.2, 2, .6], [1.8, .6, 2]][i % 4], seeds: Array.from({ length: 160 }, () => [R() * TAU, R() * 2 - 1, .6 + R() * .4]) }));
// manta / refugio
const blanket = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a3a3a, roughness: .95, side: THREE.DoubleSide })); blanket.scale.set(13, 9, 15); scene.add(blanket);
const box = new THREE.Mesh(new THREE.BoxGeometry(30, 18, 32), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: .9, side: THREE.BackSide })); box.position.set(0, 9, -2); scene.add(box);
function fireworks(t, k) { if (k <= .01) return 0; let flash = 0; for (const b of bursts) { const u = fract((t + b.t0) / 3.2); const r = 30 * easeOut(Math.min(1, u * 1.4)); const f = (1 - u) ** 1.6 * k; flash = Math.max(flash, (u < .08 ? (1 - u / .08) * .12 : 0) * k);
  for (const [a, c, s] of b.seeds) { const cc = Math.sqrt(1 - c * c); PS.push(b.x + Math.cos(a) * cc * r * s, b.y + c * r * s - u * u * 18, b.z + Math.sin(a) * cc * r * s, b.col[0] * f, b.col[1] * f, b.col[2] * f); } } return flash; }
function waves(x, y, a, t, n = 4, col = '#ffd27a') { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 6; g2.shadowColor = col; g2.shadowBlur = 14; for (let i = 0; i < n; i++) { const u = fract(t * .8 + i / n); g2.globalAlpha = a * (1 - u); g2.beginPath(); g2.arc(x, y, 30 + u * 260, -.6, .6); g2.stroke(); } g2.restore(); }
const scared = (t) => ({ crouch: .7, headPitch: .35, headYaw: .15 * Math.sin(t * 9), ear: 0, tail: { ph: 0, amp: 0, up: -.8 }, bones: { pelvis: .02 * Math.sin(t * 40) } });

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const { k, lt, span } = sec(t, KEYS); let flash = flashes(t, KEYS); PS.begin();
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0; U.uC.value.set(0, 0);
  key.intensity = 2.0; dog.root.scale.setScalar(1); blanket.visible = false; box.visible = false; let fw = 1;
  if (k === 'hook') {
    place(dog, 0, 0, .3); dog.pose(scared(t)); orbit(lerp(.3, .15, lt / span), lerp(48, 40, lt / span), 8, 9, 0, 0); fade = 1 - smooth(0, .2, t);
    hud.push(() => { question('NOCHEVIEJA', 'CASI LA MITAD LO PASA FATAL', smooth(0, .2, t), 270); big('NO ES EXAGERACIÓN', 1500, smooth(2.4, 2.7, lt), '#fff', 48); stamp('ES SU OÍDO', W / 2, 1600, smooth(3.4, 3.7, lt), -.05, '#ffd27a', 60); });
  } else if (k === 'ear') {
    place(dog, 0, 0, Math.PI / 2); dog.pose({ ...scared(t), headYaw: .3 }); dog.root.updateMatrixWorld(true); const h = wp(dog.dogHead); orbit(1.4, 36, h.y + 3, h.y, h.z, h.x); fw = .6;
    hud.push(() => { question('OYE MÁS AGUDO', 'Y MÁS LEJOS QUE TÚ', smooth(.1, .4, lt), 270); const p = project(wp(dog.dogHead)); waves(p.x - 60, p.y, smooth(.3, .6, lt), t);
      hbars([['TÚ', .44, COP, '20.000 HZ'], ['TU PERRO', 1, '#ffd27a', '45.000 HZ']], 1420, smooth(span * .15, span * .25, lt), smooth(span * .2, span * .5, lt), 120);
      txt('SIN SABER DE DÓNDE VIENE', W / 2, 1640, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .68, lt) }); txt('NI CUÁNDO VA A PARAR', W / 2, 1700, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: RED }); });
  } else if (k === 'data') {
    place(dog, 0, 0, .3); dog.pose(scared(t)); orbit(.5, 60, 14, 8, 0, 0); fw = .7;
    hud.push(() => { label('2013 · REINO UNIDO', W / 2, 250, smooth(.1, .4, lt), COP, 28); big('CASI 4.000 DUEÑOS', 330, smooth(.3, .6, lt), null, 58); const a = smooth(span * .35, span * .45, lt);
      g2.save(); g2.globalAlpha = a; for (let i = 0; i < 10; i++) { const x = 150 + i * 87; const on = i < 5 && smooth(span * .4 + i * .15, span * .45 + i * .15, lt) > .5; g2.fillStyle = on ? '#ff7a5a' : 'rgba(255,255,255,.3)'; g2.beginPath(); g2.ellipse(x, 1480, 26, 20, 0, 0, 7); g2.fill(); for (const [dx, dy] of [[-22, -30], [-7, -38], [8, -38], [23, -30]]) { g2.beginPath(); g2.arc(x + dx, 1480 + dy, 9, 0, 7); g2.fill(); } } g2.restore();
      big('LA MITAD: MIEDO A LOS RUIDOS', 1580, a, '#fff', 44); txt('SOBRE TODO A LOS FUEGOS ARTIFICIALES', W / 2, 1650, 32, { font: 'Montserrat', weight: 800, alpha: smooth(span * .65, span * .72, lt), fill: '#ffd27a' }); });
  } else if (k === 'signs') {
    place(dog, 0, 0, .5); dog.pose(scared(t)); orbit(.8, 44, 10, 7, 0, 0); fw = .8;
    hud.push(() => { question('FÍJATE', 'EN LAS SEÑALES', smooth(.1, .4, lt), 270); ['TIEMBLA', 'JADEA SIN CALOR', 'SE ESCONDE', 'BABEA', 'QUIERE ESCAPAR'].forEach((s, i) => item(false, s, 1360 + i * 74, smooth(.4 + i * .4, .7 + i * .4, lt), '#ffd27a')); });
  } else if (k === 'tip') {
    const ref = smooth(span * .55, span * .65, lt); blanket.visible = ref > .5; blanket.position.set(0, 0, -6); blanket.scale.set(12, 9, 9);
    place(dog, 0, 0, .3); dog.pose(ref > .5 ? { down: 1, headPitch: .25, ear: .2, tail: { ph: 0, amp: 0 } } : { ...scared(t), crouch: .4 }); if (ref > .5) dog.root.position.y = 0;
    orbit(.35, 56, 14, 8, 0, 0); fw = lerp(.5, .1, smooth(span * .2, span * .4, lt)); bg.material.uniforms.uWarm.value = .4;
    hud.push(() => { question('¿QUÉ HACER?', null, smooth(.1, .4, lt), 270); check(true, 'PASEO ANTES DE QUE EMPIECEN', 1360, smooth(span * .08, span * .15, lt), 34); check(true, 'VENTANAS Y PERSIANAS CERRADAS', 1440, smooth(span * .22, span * .3, lt), 34);
      check(true, 'MÚSICA O LA TELE', 1520, smooth(span * .38, span * .45, lt), 34); check(true, 'UN REFUGIO CON SU MANTA', 1600, smooth(span * .55, span * .62, lt), 34);
      txt('¿BUSCA TU COMPAÑÍA? DÁSELA', W / 2, 1700, 38, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: GREEN }); txt('CONSOLARLE NO REFUERZA EL MIEDO', W / 2, 1760, 28, { alpha: smooth(span * .85, span * .9, lt) }); });
  } else if (k === 'vet') {
    place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .1, ear: .3, tail: { ph: t * 4, amp: .2 } }); orbit(.3, 46, 10, 7, 0, 0); fw = .2;
    hud.push(() => { question('SI LO PASA MUY MAL', 'CADA AÑO', smooth(.1, .4, lt), 270); big('HABLA ANTES CON TU VETERINARIO', 1500, smooth(.8, 1.1, lt), '#fff', 40); stamp('HAY TRATAMIENTOS', W / 2, 1600, smooth(1.6, 1.9, lt), -.05, GREEN, 50); });
  } else if (k === 'you') {
    place(dog, 0, 0, .3); dog.pose({ ...scared(t), crouch: .4 }); orbit(.2 - lt * .04, 50, 10, 8, 0, 0); fw = .6;
    hud.push(() => { question('¿CÓMO LO PASA TU PERRO', 'CON LOS PETARDOS?', smooth(.05, .3, lt), 280); tell(smooth(.6, .9, lt), 1580); });
  } else { place(dog, 0, 0, .3); dog.pose({ sit: 1, ear: .3 }); orbit(.2 + lt * .03, 54 + lt * 2, 12, 8, 0, 0); fw = .3; expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  flash = Math.max(flash, fireworks(t, fw));
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .45, expo, grain: .03 });
}
function renderCover() { renderFrame(3.6); coverText('PETARDOS:', 'LA MITAD DE LOS PERROS SUFRE', 'qué hacer en Nochevieja'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
