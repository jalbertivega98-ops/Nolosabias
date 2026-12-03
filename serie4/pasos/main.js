// NO LO SABÍAS — «Los 10.000 pasos salen de un anuncio»
// 1965: Yamasa Tokei lanza el podómetro «manpo-kei» (万歩計, «medidor de 10.000 pasos») tras los JJ. OO. de Tokio 1964.
// Lee et al., JAMA Intern Med 2019 (Women's Health Study, Harvard; 16.741 mujeres, edad media 72): ~4.400 pasos/día ya se asocian a menor mortalidad que ~2.700; el beneficio se estabiliza hacia ~7.500.
// Paluch et al., Lancet Public Health 2022: 15 cohortes, 47.471 adultos; meseta en 6.000–8.000 pasos (≥60 años) y 8.000–10.000 (<60). La cadencia añade beneficio en algunos análisis.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene);
const stage = makeStage(3); scene.add(stage);
const man = makeMannequin(); scene.add(man); const J = man.userData.J;
// reloj inteligente en la muñeca izquierda
const watch = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .06), new THREE.MeshStandardMaterial({ color: 0x111418, metalness: .6, roughness: .3 })); watch.add(b);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(.042, .052), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .8, .4) })); sc.rotation.x = -Math.PI / 2; sc.position.y = .011; watch.add(sc); }
watch.position.set(.035, -.24, 0); watch.rotation.z = Math.PI / 2; J.lEl.add(watch);
// podómetro de 1965
const ped = new THREE.Group(); ped.position.set(30, 1, 0); scene.add(ped);
{ const body = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .22, 64), new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .45, metalness: .1 })); body.rotation.x = Math.PI / 2; ped.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.42, 64), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: .6 })); face.position.z = .115; ped.add(face);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(.012, i % 4 ? .03 : .06, .005), new THREE.MeshBasicMaterial({ color: 0x222222 })); tk.position.set(Math.sin(a) * .37, Math.cos(a) * .37, .118); tk.rotation.z = -a; ped.add(tk); }
  const clip = new THREE.Mesh(new THREE.BoxGeometry(.18, .5, .05), new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: .8, roughness: .3 })); clip.position.set(0, .35, -.14); ped.add(clip); }
const needle = new THREE.Mesh(new THREE.BoxGeometry(.015, .34, .01), new THREE.MeshBasicMaterial({ color: 0xc8301a })); needle.geometry.translate(0, .15, 0); needle.position.z = .125; ped.add(needle);
const pedStage = makeStage(1.5); pedStage.position.set(30, 0, 0); scene.add(pedStage);
const PS = new Particles(3000, { size: .05, seed: 4 }); scene.add(PS.obj);

function walkOnSpot(t, speed = 1, run = 0) { setPose(man, gait(t * speed, run)); stage.userData.grid.position.z = -fract(t * speed * .7) * (6 / 24) * 4; }
function curve(x0, x1, y0, y1, f, upto, a, col) { g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 9; g2.shadowColor = col; g2.shadowBlur = 16; g2.beginPath();
  for (let s = 0; s <= upto; s += 100) { const p = [lerp(x0, x1, s / 12000), lerp(y0, y1, f(s))]; s ? g2.lineTo(...p) : g2.moveTo(...p); } g2.stroke(); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1;
  for (const c of ['japan', 'stuck', 'science', 'plateau', 'meta', 'pace', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  man.visible = stage.visible = true; ped.visible = pedStage.visible = false; watch.visible = false; PS.begin(); const hud = [];

  if (t < TL.japan) {
    walkOnSpot(t, .95); camOrbit(V3(0, 1, 0), lerp(4, 5, smooth(0, 4, t)), .7 - t * .05, .12, 35); fade = 1 - smooth(0, .25, t);
    const steps = Math.round(lerp(0, 10000, easeOut(smooth(0, 2.2, t))));
    hud.push(() => { counter('PASOS AL DÍA', fmt(steps), '', 330, smooth(0, .2, t), 140); mythCross('SALEN DE UN ESTUDIO', 1430, smooth(1.4, 1.7, t), smooth(2.1, 2.6, t)); stamp('UN ANUNCIO', W / 2, 1560, smooth(2.9, 3.2, t), -.06, '#ff5a40', 80); });
  } else if (t < TL.stuck) { // Japón 1965, manpo-kei
    const lt = t - TL.japan, span = TL.stuck - TL.japan; man.visible = stage.visible = false; ped.visible = pedStage.visible = true; needle.rotation.z = -lt * 2.2; ped.rotation.y = Math.sin(lt * .5) * .3;
    camOrbit(V3(30, 1, 0), lerp(3.4, 2.6, smooth(0, span, lt)), .2, .1, 35);
    hud.push(() => { two('JAPÓN · 1965', 'DESPUÉS DE', 'LOS JUEGOS DE TOKIO', win(lt, .05, span * .32), 330);
      const a = smooth(span * .3, span * .36, lt); txt('万歩計', W / 2, 330, 150, { font: 'serif', weight: 800, alpha: a * (1 - smooth(span * .72, span * .78, lt)), fill: copperGrad(250, 830, 330, .5) });
      txt('MANPO-KEI', W / 2, 470, 44, { font: 'Montserrat', weight: 800, spacing: 6, alpha: a * (1 - smooth(span * .72, span * .78, lt)) });
      txt('«MEDIDOR DE 10.000 PASOS»', W / 2, 1480, 42, { font: 'Montserrat', weight: 800, alpha: win(lt, span * .4, span * .74), fill: '#e3a372' });
      const b = smooth(span * .76, span * .82, lt); if (b > .01) { txt('万', W / 2 - 170, 340, 230, { font: 'serif', alpha: b }); txt('=', W / 2, 340, 120, { weight: 300, alpha: b }); walker(W / 2 + 180, 340, b, lt); }
      txt('el número sonaba redondo', W / 2, 1480, 40, { weight: 300, alpha: smooth(span * .55, span * .6, lt) * (1 - smooth(span * .74, span * .78, lt)) * 0 }); });
  } else if (t < TL.science) { // 60 años después, tu reloj
    const lt = t - TL.stuck; walkOnSpot(t, .95); watch.visible = true; setPose(man, mixPose(gait(t * .95), { shF: [.9, 0], elb: [1.7, .3], shT: [.6, 0], hdF: .45, hdT: .2 }, smooth(0, .8, lt)));
    camOrbit(V3(0, 1.3, 0), lerp(2.8, 2.2, smooth(0, 3, lt)), .9, .15, 35);
    hud.push(() => { two(null, '60 AÑOS DESPUÉS', 'TU RELOJ TE LO PIDE', smooth(.2, .5, lt), 300); counter('OBJETIVO', '10.000', 'pasos', 1520, smooth(.6, 1, lt), 90); });
  } else if (t < TL.plateau) { // Harvard 2019
    const lt = t - TL.science, span = TL.plateau - TL.science; walkOnSpot(t, .8); camOrbit(V3(0, 1, 0), 5.6, .5 + lt * .03, .15, 35); expo = .5;
    hud.push(() => { card('2019 · HARVARD', '+16.000 MUJERES MAYORES', 'Lee et al. · JAMA Internal Medicine', smooth(.6, 1, lt) * (1 - smooth(span * .45, span * .5, lt)), 420);
      const a = smooth(span * .48, span * .55, lt); bars(a, [['2.700', .35, '#7f8aa0', 'pasos/día'], ['4.400', .72, '#e3a372', 'pasos/día']], lt - span * .5);
      txt('YA VIVÍAN MÁS', W / 2, 1560, 54, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: copperGrad(200, 880, 1560, .5) }); });
  } else if (t < TL.meta) { // meseta a 7.500
    const lt = t - TL.plateau, span = TL.meta - TL.plateau; walkOnSpot(t, .8); camOrbit(V3(0, 1, 0), 5.6, .6 + lt * .03, .15, 35); expo = .45;
    hud.push(() => { const a = smooth(.1, .4, lt); const x0 = 130, x1 = 950, y0 = 1250, y1 = 760; axes(x0, x1, y0, y1, a);
      const f = s => 1 - Math.exp(-s / 2600); curve(x0, x1, y0, y1, f, lerp(0, 12000, smooth(.2, span * .8, lt)), a, '#e3a372');
      const xp = lerp(x0, x1, 7500 / 12000); g2.save(); g2.globalAlpha = smooth(span * .5, span * .6, lt); g2.setLineDash([12, 10]); g2.strokeStyle = '#fff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(xp, y0); g2.lineTo(xp, y1 - 40); g2.stroke(); g2.restore();
      txt('7.500', xp, y1 - 70, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .6, lt) }); two(null, 'A PARTIR DE AQUÍ', 'YA NO SUBE', smooth(span * .5, span * .6, lt), 380); txt('BENEFICIO', x0, y1 - 30, 24, { align: 'left', spacing: 5, alpha: a * .7 }); });
  } else if (t < TL.pace) { // metaanálisis 2022
    const lt = t - TL.meta, span = TL.pace - TL.meta; walkOnSpot(t, .85); camOrbit(V3(0, 1, 0), 5.2, .3 + lt * .03, .12, 35); expo = .5;
    hud.push(() => { card('2022 · 15 ESTUDIOS', 'CASI 50.000 PERSONAS', 'Paluch et al. · The Lancet Public Health', win(lt, .3, span * .38), 420);
      range(1260, '+60 AÑOS', 6000, 8000, smooth(span * .4, span * .5, lt)); range(1470, '−60 AÑOS', 8000, 10000, smooth(span * .62, span * .72, lt));
      two(null, 'PUNTO ÓPTIMO', null, smooth(span * .38, span * .45, lt), 420); });
  } else if (t < TL.you) { // ritmo
    const lt = t - TL.pace; walkOnSpot(t, 1.45, .35); camOrbit(V3(0, 1, 0), 4.6, .9 + lt * .05, .1, 35);
    for (let i = 0; i < 1500; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + t * 1.4); PS.push((s[q + 1] - .5) * 1.2, .2 + s[q + 2] * 1.6, lerp(.4, -2.5, age), 1.4 * (1 - age), .7 * (1 - age), .3 * (1 - age)); } PS.mat.size = .03;
    hud.push(() => { two(null, 'Y A BUEN RITMO', 'SUMA TODAVÍA MÁS', smooth(.1, .4, lt), 300); });
  } else if (t < TL.brand) { const lt = t - TL.you; walkOnSpot(t, .9); watch.visible = true; camOrbit(V3(0, 1, 0), 4.4, .4 + lt * .05, .12, 35);
    hud.push(() => { two(null, '¿CUÁNTOS PASOS', 'DAS TÚ AL DÍA?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; walkOnSpot(t, .9); camOrbit(V3(0, 1, 0), 6 + lt * .3, .5, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function walker(x, y, a, t) { g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#ffe2c0'; g2.lineWidth = 16; g2.lineCap = 'round'; g2.shadowColor = '#e3a372'; g2.shadowBlur = 20; const s = Math.sin(t * 6) * .5;
  g2.beginPath(); g2.arc(x, y - 95, 22, 0, 7); g2.stroke(); g2.beginPath(); g2.moveTo(x, y - 65); g2.lineTo(x, y + 10); g2.moveTo(x, y + 10); g2.lineTo(x + 50 * Math.sin(s + .5), y + 95); g2.moveTo(x, y + 10); g2.lineTo(x - 50 * Math.sin(s + .5), y + 95);
  g2.moveTo(x, y - 45); g2.lineTo(x + 45 * Math.sin(-s + .4), y + 20); g2.moveTo(x, y - 45); g2.lineTo(x - 45 * Math.sin(-s + .4), y + 20); g2.stroke(); g2.restore(); }
function axes(x0, x1, y0, y1, a) { g2.save(); g2.globalAlpha = a; g2.strokeStyle = 'rgba(255,255,255,.5)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x0, y1 - 40); g2.lineTo(x0, y0); g2.lineTo(x1, y0); g2.stroke(); g2.restore();
  [0, 4000, 8000, 12000].forEach(s => txt(fmt(s), lerp(x0, x1, s / 12000), y0 + 36, 24, { weight: 300, alpha: a * .8 })); txt('PASOS AL DÍA', x1, y0 + 80, 22, { align: 'right', spacing: 5, alpha: a * .7 }); }
function bars(a, items, lt) { if (a <= .01) return; items.forEach(([v, h, col, u], i) => { const x = 330 + i * 420, base = 1430, hh = 560 * h * easeOut(smooth(0, .8, lt - i * .4));
  g2.save(); g2.globalAlpha = a; g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 20; g2.fillRect(x - 110, base - hh, 220, hh); g2.restore();
  txt(v, x, base - hh - 50, 60, { font: 'Montserrat', weight: 800, alpha: a * smooth(0, .3, lt - i * .4) }); txt(u, x, base + 40, 26, { weight: 300, alpha: a * .8 }); }); }
function range(y, label, a0, a1, a) { if (a <= .01) return; const x0 = 140, x1 = 940, X = s => lerp(x0, x1, s / 12000);
  txt(label, x0, y - 60, 34, { align: 'left', font: 'Montserrat', weight: 800, alpha: a });
  g2.save(); g2.globalAlpha = a * .2; g2.fillStyle = '#fff'; g2.fillRect(x0, y, x1 - x0, 30); g2.globalAlpha = a; g2.fillStyle = '#e3a372'; g2.shadowColor = '#e3a372'; g2.shadowBlur = 18;
  g2.fillRect(X(a0), y, (X(a1) - X(a0)) * easeOut(a), 30); g2.restore(); txt(`${fmt(a0)}–${fmt(a1)}`, x1, y - 60, 40, { align: 'right', font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(600, 940, y - 60, .5) }); }
function renderCover() { renderFrame(2.4); coverText('LOS 10.000 PASOS', 'SON UN ANUNCIO', 'lo que dice la ciencia de verdad'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
