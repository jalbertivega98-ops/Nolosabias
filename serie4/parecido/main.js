// NO LO SABÍAS — «Las parejas no se van pareciendo con los años»
// Zajonc et al. 1987 (Motivation and Emotion): jueces veían más parecido tras 25 años de matrimonio. Tea-makorn y Kosinski 2020 (Scientific Reports, Stanford):
// 517 parejas, fotos al inicio y tras 20–69 años; jueces humanos y reconocimiento facial: más parecidas que al azar desde el principio, sin aumento con el tiempo. Emparejamiento selectivo.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'myth', 'redo', 'result', 'why', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.02, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.03, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const A = makeMannequin({ color: 0xc98b6a, accent: 0x8fb4ff }); const B = makeMannequin({ color: 0xc28a70, accent: 0x9fbcff }); scene.add(A, B);
const C = makeMannequin({ color: 0x6a7fa8 }); const D = makeMannequin({ color: 0xd8b070, accent: 0x5ee08a }); scene.add(C, D);
const heart = glowSprite([2.2, .6, .7], .5); scene.add(heart);
// marco de foto 2D con dos caras simplificadas
function face(x, y, s, a, hue, age) { g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s); g2.fillStyle = `hsl(${hue},45%,${lerp(62, 70, age)}%)`; g2.beginPath(); g2.ellipse(0, 0, 50, 64, 0, 0, 7); g2.fill();
  g2.fillStyle = age > .5 ? '#ddd' : '#3a2a20'; g2.beginPath(); g2.ellipse(0, -44, 54, 30, 0, Math.PI, 0); g2.fill(); g2.fillStyle = '#1a1410'; g2.beginPath(); g2.arc(-18, -6, 6, 0, 7); g2.arc(18, -6, 6, 0, 7); g2.fill();
  g2.strokeStyle = '#7a3a30'; g2.lineWidth = 4; g2.beginPath(); g2.arc(0, 22, 16, .2, Math.PI - .2); g2.stroke(); if (age > .5) { g2.strokeStyle = 'rgba(80,40,30,.35)'; g2.lineWidth = 2; for (const yy of [-28, -22]) { g2.beginPath(); g2.moveTo(-22, yy); g2.lineTo(22, yy); g2.stroke(); } } g2.restore(); }
function photo(x, y, a, age, lab, h1 = 25, h2 = 30) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.fillStyle = '#f4efe4'; g2.shadowColor = 'rgba(0,0,0,.6)'; g2.shadowBlur = 20; g2.fillRect(x - 200, y - 130, 400, 300); g2.shadowBlur = 0;
  g2.fillStyle = age > .5 ? '#6a6050' : '#3a5a7a'; g2.fillRect(x - 180, y - 110, 360, 220); g2.restore(); face(x - 75, y, 1, a, h1, age); face(x + 75, y, 1, a, h2, age); txt(lab, x, y + 140, 30, { font: 'Montserrat', weight: 800, alpha: a, fill: '#2a2420', shadow: 0 }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  C.visible = D.visible = false; heart.visible = false; A.position.set(-.35, 0, 0); B.position.set(.35, 0, 0);
  const hold = (s) => ({ ry: s * .25, shF: [s > 0 ? .1 : .35, s > 0 ? .35 : .1], shA: [s > 0 ? .08 : .3, s > 0 ? .3 : .08], elb: [.3, .3], hdT: s * .2, hdS: -s * .05 * Math.sin(t) });
  setPose(A, hold(1)); setPose(B, hold(-1));
  if (k === 'hook') {
    heart.visible = true; heart.position.set(0, 1.75 + .05 * Math.sin(t * 3), .3); camOrbit(V3(0, 1.1, 0), lerp(5.2, 4.6, lt / span), .2, .12, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('CON LOS AÑOS SE PARECEN', 300, smooth(0, .2, t), smooth(2.2, 2.7, lt)); txt('YA SE PARECÍAN', W / 2, 1500, 56, { font: 'Montserrat', weight: 800, alpha: smooth(3.4, 3.7, lt) });
      stamp('AL EMPEZAR', W / 2, 1620, smooth(4.0, 4.3, lt), -.05, COP, 60); });
  } else if (k === 'myth') {
    camOrbit(V3(0, 1.1, 0), 5.6, -.3 + lt * .04, .15, 35); expo = .7;
    hud.push(() => { card('ESTUDIO DE 1987', 'FOTOS DE PAREJAS', null, smooth(.1, .4, lt), 330); photo(310, 1430, smooth(.6, 1, lt), 0, 'RECIÉN CASADOS', 22, 32); photo(770, 1430, smooth(span * .45, span * .55, lt), 1, '25 AÑOS DESPUÉS', 22, 32);
      txt('«MÁS PARECIDOS»', 770, 1690, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt), fill: GOLD }); });
  } else if (k === 'redo') {
    C.visible = D.visible = true; const r = smooth(0, span * .5, lt); A.position.set(-1.05, 0, -.6); B.position.set(-.5, 0, -.6); C.position.set(.5, 0, -.6); D.position.set(1.05, 0, -.6);
    setPose(C, hold(1)); setPose(D, hold(-1)); camOrbit(V3(0, 1.0, -.6), lerp(7, 8, r), .1, .15, 35); expo = .85;
    hud.push(() => { card('2020 · STANFORD', 'MÁS DE 500 PAREJAS', 'DE JÓVENES Y TRAS 20–69 AÑOS', smooth(.1, .4, lt), 330); const a = smooth(span * .55, span * .65, lt);
      txt('LAS COMPARARON', W / 2, 1420, 40, { font: 'Montserrat', weight: 800, alpha: a }); txt('PERSONAS  +  ALGORITMO FACIAL', W / 2, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .8, lt), fill: BLUE }); });
  } else if (k === 'result') {
    camOrbit(V3(0, 1.1, 0), 5.4, .15 - lt * .03, .15, 35);
    hud.push(() => { two('RESULTADO', 'AL PRINCIPIO, YA MÁS PARECIDOS', 'QUE DOS DESCONOCIDOS', smooth(.1, .4, lt), 300, 46); txt('PARECIDO', W / 2, 1330, 28, { spacing: 4, alpha: smooth(.5, .8, lt), fill: COP });
      hbars([['DESCONOCIDOS', .3, 'rgba(255,255,255,.6)', ''], ['RECIÉN CASADOS', .55, GREEN, ''], ['DÉCADAS DESPUÉS', .55, GREEN, '=']], 1440, smooth(.5, .8, lt), smooth(.8, span * .6, lt), 110);
      stamp('NADA MÁS', W / 2, 1790, smooth(span * .7, span * .75, lt), -.05, RED, 50); });
  } else if (k === 'why') {
    heart.visible = true; heart.position.set(0, 1.75, .3); camOrbit(V3(0, 1.1, 0), 5.0, .3 + lt * .03, .12, 35);
    hud.push(() => { two('NO OS VAIS PARECIENDO', 'ELEGIMOS CARAS', 'PARECIDAS A LA NUESTRA', smooth(.1, .4, lt), 290, 52); ['EDAD', 'ESTUDIOS', 'AFICIONES'].forEach((s, i) => txt(s, 220 + i * 320, 1560, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.5 + i * .1), span * (.5 + i * .1) + .3, lt), fill: GOLD }));
      txt('Y TAMBIÉN PARECIDA EN…', W / 2, 1470, 30, { spacing: 2, alpha: smooth(span * .45, span * .5, lt) }); });
  } else if (k === 'you') {
    heart.visible = true; heart.position.set(0, 1.75 + .05 * Math.sin(t * 3), .3); camOrbit(V3(0, 1.1, 0), 5.0, -.2 + lt * .04, .12, 35);
    hud.push(() => { ask('¿TU PAREJA Y TÚ', 'OS PARECÉIS?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt), 1560, 'ETIQUETA A UNA PAREJA QUE SE PAREZCA ↓'); });
  } else { camOrbit(V3(0, 1.1, 0), 5.4 + lt * .3, .2, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(4.4); coverText('LAS PAREJAS', 'NO SE VAN PARECIENDO', 'ya se parecían al empezar'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
