// NO LO SABÍAS — «Las parejas que discuten no se separan más»
// Gottman y Levenson (Univ. de Washington, Seattle; «Love Lab»): el desprecio (burla, sarcasmo, poner los ojos en blanco) fue el mejor predictor de divorcio
// (Gottman, What Predicts Divorce?, 1994; Gottman y Levenson, J Marriage Fam 2000). Ratio ≈ 5:1 de interacciones positivas/negativas durante el conflicto en parejas estables.
// «Bids» (llamadas de atención): parejas que seguían juntas 6 años después respondían ~86 % de las veces; las divorciadas, ~33 % (Gottman y Driver, 2010s; The Gottman Institute).
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.02, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.03, .03, .06), .03);
const L = studioLights(scene); const lamp = new THREE.PointLight(0xffb070, 3, 6, 1.5); lamp.position.set(-1.6, 1.7, .4); scene.add(lamp);
const stage = makeStage(3); scene.add(stage);
// sofá
const sofa = new THREE.Group(); scene.add(sofa); const fab = new THREE.MeshStandardMaterial({ color: 0x4a5f88, roughness: .85 });
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fab); m.position.set(x, y, z); sofa.add(m); return m; };
box(2.1, .42, .85, 0, .21, 0); box(2.1, .55, .2, 0, .62, -.35); box(.2, .3, .85, -1.1, .55, 0); box(.2, .3, .85, 1.1, .55, 0);
for (const x of [-.5, .5]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.95, .12, .7), new THREE.MeshStandardMaterial({ color: 0x3a4d72, roughness: .9 })); c.position.set(x, .47, .05); sofa.add(c); }
// lámpara de pie
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.6), new THREE.MeshStandardMaterial({ color: 0x222 })); p.position.set(-1.6, .8, -.2); scene.add(p);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.22, .25, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffe2c0, emissive: 0xffb070, emissiveIntensity: .8, side: THREE.DoubleSide })); sh.position.set(-1.6, 1.65, -.2); scene.add(sh); }
const A = makeMannequin(); const B = makeMannequin({ color: 0xc98b6a, accent: 0x8fb4ff }); scene.add(A, B);
A.position.set(-.5, 0, .1); B.position.set(.5, 0, .1);
const bird = glowSprite([1.6, 1.4, .6], .25); scene.add(bird); bird.position.set(1.6, 2.1, 1.6);
const PS = new Particles(800, { size: .05, seed: 3 }); scene.add(PS.obj);

const sit = (turn, extra = {}) => ({ y: -.4, ry: turn, hipF: [1.45, 1.45], knee: [1.45, 1.45], ank: [-.1, -.1], hipA: [.08, .08], shF: [.25, .25], elb: [.9, .9], spF: .05, ...extra });
const argue = (t, turn) => sit(turn, { spF: .2, shF: [.8 + .4 * Math.sin(t * 5), .5], shA: [.3, .2], elb: [1.3 + .3 * Math.sin(t * 5 + 1), 1.2], hdF: .05 * Math.sin(t * 3) });
const eyeRoll = (k, turn) => sit(turn, { hdF: -.35 * k, hdT: .35 * k, hdS: .15 * k, spF: -.1 * k, shF: [.15, .15], shA: [.1, .4 * k], elb: [.4, 1.6 * k] });
// icono de ojo con la pupila subiendo
function eye(x, y, s, a, k) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s); g2.fillStyle = '#f4f1ea'; g2.strokeStyle = '#ff5a40'; g2.lineWidth = 6; g2.shadowColor = '#ff5a40'; g2.shadowBlur = 20;
  g2.beginPath(); g2.moveTo(-90, 0); g2.quadraticCurveTo(0, -80, 90, 0); g2.quadraticCurveTo(0, 80, -90, 0); g2.fill(); g2.stroke(); g2.shadowBlur = 0;
  g2.save(); g2.beginPath(); g2.moveTo(-90, 0); g2.quadraticCurveTo(0, -80, 90, 0); g2.quadraticCurveTo(0, 80, -90, 0); g2.clip();
  const px = Math.sin(k * Math.PI) * 30, py = lerp(5, -48, Math.sin(k * Math.PI / 2)); g2.fillStyle = '#2a3c5c'; g2.beginPath(); g2.arc(px, py, 30, 0, 7); g2.fill(); g2.fillStyle = '#05070c'; g2.beginPath(); g2.arc(px, py, 14, 0, 7); g2.fill(); g2.restore(); g2.restore(); }
function dots(a, k, y) { if (a <= .01) return; for (let i = 0; i < 6; i++) { const on = i / 6 < k; const x = 190 + i * 140; const bad = i === 5; const col = bad ? '#ff5a40' : '#5ee08a';
  g2.save(); g2.globalAlpha = a * (on ? 1 : .2); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = on ? 22 : 0; g2.beginPath(); g2.arc(x, y, 46, 0, 7); g2.fill(); g2.restore();
  txt(bad ? '−' : '+', x, y + 2, 60, { font: 'Montserrat', weight: 800, alpha: a * (on ? 1 : .3), fill: '#05070c', shadow: 0 }); } }
function bars(a, k, y) { if (a <= .01) return; [[.86, '9 DE 10', 'SIGUEN JUNTOS', '#5ee08a', 330], [.33, '3 DE 10', 'SE SEPARARON', '#ff5a40', 750]].forEach(([v, l, s, c, x]) => { const hh = 340 * v * easeOut(k);
  g2.save(); g2.globalAlpha = a; g2.fillStyle = c; g2.shadowColor = c; g2.shadowBlur = 18; g2.fillRect(x - 100, y - hh, 200, hh); g2.restore();
  txt(l, x, y - hh - 45, 52, { font: 'Montserrat', weight: 800, alpha: a * smooth(.05, .25, k) }); txt(s, x, y + 40, 28, { font: 'Montserrat', weight: 800, alpha: a, spacing: 2 }); }); }
function rec(a, t) { if (a <= .01) return; g2.save(); g2.globalAlpha = a * .9; g2.strokeStyle = '#fff'; g2.lineWidth = 4; const m = 70, l = 70;
  for (const [x, y, sx, sy] of [[m, 200, 1, 1], [W - m, 200, -1, 1], [m, H - 200, 1, -1], [W - m, H - 200, -1, -1]]) { g2.beginPath(); g2.moveTo(x, y + sy * l); g2.lineTo(x, y); g2.lineTo(x + sx * l, y); g2.stroke(); }
  if (fract(t) < .6) { g2.fillStyle = '#ff3a30'; g2.beginPath(); g2.arc(120, 260, 14, 0, 7); g2.fill(); } g2.restore(); txt('REC', 150, 262, 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: a });
  const s = Math.floor(t * 30); txt(`00:${String(Math.floor(s / 1800) + 12).padStart(2, '0')}:${String(Math.floor(s / 30) % 60).padStart(2, '0')}:${String(s % 30).padStart(2, '0')}`, W - 120, 262, 28, { align: 'right', weight: 300, alpha: a }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; let flash = 0, fade = 0, expo = 1, bloomS = .55, ca;
  for (const c of ['lab', 'contempt', 'ratio', 'bids', 'tip', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  const hud = []; PS.begin(); bird.visible = false; setPose(A, sit(.35)); setPose(B, sit(-.35));

  if (t < TL.lab) { // gancho
    const lt = t, span = TL.lab - TL.lab; const k = smooth(3.4, 4.2, lt) * (1 - smooth(5.6, 6.3, lt)); setPose(A, lt < 3.2 ? argue(t, .45) : eyeRoll(k, .2)); setPose(B, argue(t + 1, -.45));
    camOrbit(V3(0, .75, .1), lerp(5.6, 4.9, smooth(0, 6, lt)), .15, .3, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('DISCUTIR SEPARA', 320, smooth(0, .2, t), smooth(1.4, 1.9, lt)); txt('LO QUE ANUNCIA UNA RUPTURA', W / 2, 430, 40, { font: 'Montserrat', weight: 800, alpha: smooth(2.2, 2.5, lt), fill: '#e3a372' });
      eye(W / 2, 1480, 1.3, smooth(3.4, 3.7, lt), smooth(3.6, 4.4, lt)); stamp('OJOS EN BLANCO', W / 2, 1660, smooth(4.6, 4.9, lt), -.05, '#ff5a40', 60); });
  } else if (t < TL.contempt) { // laboratorio
    const lt = t - TL.lab, span = TL.contempt - TL.lab; setPose(A, argue(t, .45)); setPose(B, argue(t + 2, -.45)); camOrbit(V3(0, .75, .1), 5.6, -.25 + lt * .03, .32, 35); expo = .9;
    hud.push(() => { rec(smooth(0, .3, lt), t); card('JOHN GOTTMAN · SEATTLE', 'CIENTOS DE PAREJAS DISCUTIENDO', null, smooth(.3, .6, lt), 480); txt('Y LAS SIGUIÓ DURANTE AÑOS', W / 2, 1560, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .6, lt), fill: copperGrad(200, 880, 1560, .5) }); });
  } else if (t < TL.ratio) { // el desprecio
    const lt = t - TL.contempt, span = TL.ratio - TL.contempt; const k = win(lt, span * .55, span * .95, .4); setPose(A, eyeRoll(k, .2)); setPose(B, argue(t, -.45)); camOrbit(V3(-.3, .95, .1), 4.2, .5 - lt * .03, .25, 35);
    hud.push(() => { two(null, 'DISCUTIR ERA NORMAL', 'LO PELIGROSO: EL DESPRECIO', smooth(.1, .4, lt), 290, 48);
      ['LA BURLA', 'EL SARCASMO', 'LOS OJOS EN BLANCO'].forEach((s, i) => txt(s, W / 2, 1380 + i * 80, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.2 + i * .14), span * (.2 + i * .14) + .3, lt), fill: i === 2 ? '#ff6a4a' : '#fff' }));
      stamp('LA SEÑAL QUE MÁS ANUNCIABA UN DIVORCIO', W / 2, 1680, smooth(span * .7, span * .76, lt), -.04, '#ff5a40', 32); });
  } else if (t < TL.bids) { // 5 a 1
    const lt = t - TL.ratio, span = TL.bids - TL.ratio; setPose(A, sit(.35, { shF: [.6, .25], shA: [.6, .1], elb: [.6, .9], hdT: .15 })); setPose(B, sit(-.35, { hdT: -.2, hdF: .1 * Math.sin(t * 4) }));
    camOrbit(V3(0, .7, .1), 5.4, .1 + lt * .03, .3, 35); expo = .9;
    hud.push(() => { two('PAREJAS ESTABLES · EN PLENA PELEA', '5 GESTOS BUENOS', 'POR CADA MALO', smooth(.1, .4, lt), 300, 56); dots(smooth(.6, 1, lt), smooth(.8, span * .5, lt), 1430);
      ['UNA BROMA', 'UNA CARICIA', 'DARLE LA RAZÓN EN ALGO'].forEach((s, i) => txt(s, W / 2, 1570 + i * 62, 36, { weight: 600, alpha: smooth(span * (.45 + i * .12), span * (.45 + i * .12) + .3, lt), fill: '#5ee08a' })); });
  } else if (t < TL.tip) { // llamadas de atención
    const lt = t - TL.bids, span = TL.bids === TL.tip ? 1 : TL.tip - TL.bids; bird.visible = true; bird.position.set(1.6 + Math.sin(t * 2) * .2, 2.1 + Math.sin(t * 5) * .05, 1.4);
    const pt = win(lt, span * .08, span * .45, .4), look = smooth(span * .2, span * .3, lt) * (1 - smooth(span * .45, span * .52, lt));
    setPose(B, sit(-.35, { shF: [.4, lerp(.25, 2.3, pt)], shA: [.1, lerp(.1, .5, pt)], elb: [.9, lerp(.9, .1, pt)], hdT: -.6 * pt, hdF: -.25 * pt }));
    setPose(A, sit(.35, { hdT: lerp(.3, -.5, look), hdF: -.25 * look })); camOrbit(V3(0, .95, .1), lerp(5, 7, smooth(span * .45, span * .55, lt)), -.15 + lt * .02, .28, 35); expo = lerp(1, .35, smooth(span * .45, span * .55, lt));
    hud.push(() => { const a = 1 - smooth(span * .45, span * .5, lt); two('Y FUERA DE LAS PELEAS', 'LO QUE CONTABA', 'ERA LO PEQUEÑO', smooth(.1, .4, lt) * a, 280, 50);
      const p = project(B.userData.J.head.getWorldPosition(V3())); const ba = win(lt, span * .1, span * .45); if (ba > .01) { g2.save(); g2.globalAlpha = ba; g2.fillStyle = 'rgba(244,241,234,.95)'; g2.beginPath(); g2.roundRect(p.x - 410, p.y - 260, 380, 110, 30); g2.moveTo(p.x - 70, p.y - 150); g2.lineTo(p.x - 40, p.y - 90); g2.lineTo(p.x - 120, p.y - 150); g2.fill(); g2.restore();
        txt('«¡Mira qué pájaro!»', p.x - 220, p.y - 205, 38, { font: 'Montserrat', weight: 800, alpha: ba, fill: '#0b1424', shadow: 0 }); }
      stamp('ESO SUMA', W / 2, 1600, smooth(span * .28, span * .32, lt) * a, -.06, '#5ee08a', 64);
      const b = smooth(span * .5, span * .56, lt); txt('6 AÑOS DESPUÉS · RESPONDÍAN A LA LLAMADA', W / 2, 330, 30, { spacing: 2, alpha: b * .9, fill: '#e3a372' }); bars(b, smooth(span * .56, span * .9, lt), 1500); });
  } else if (t < TL.you) { // consejo
    const lt = t - TL.tip; setPose(A, sit(.4, { hdT: .25, shF: [.6, .25], shA: [.6, .1], elb: [.6, .9] })); setPose(B, sit(-.4, { hdT: -.25, hdS: .1 })); camOrbit(V3(0, .8, .1), 5, .2 - lt * .04, .28, 35);
    hud.push(() => { mythCross('NO DISCUTIR NUNCA', 320, smooth(.1, .4, lt), smooth(.9, 1.4, lt)); txt('NO DESPRECIES', W / 2, 1480, 60, { font: 'Montserrat', weight: 800, alpha: smooth(1.8, 2.1, lt) });
      txt('Y RESPONDE CUANDO TE LLAMA', W / 2, 1570, 46, { font: 'Montserrat', weight: 800, alpha: smooth(3, 3.3, lt), fill: copperGrad(160, 920, 1570, .5) }); });
  } else if (t < TL.brand) { const lt = t - TL.you; setPose(A, sit(.4, { hdT: .25, shF: [.6, .25], shA: [.6, .1], elb: [.6, .9] })); setPose(B, sit(-.4, { hdT: -.25, hdS: .1 })); camOrbit(V3(0, .8, .1), 5.2, -.2 + lt * .05, .3, 35);
    hud.push(() => { two(null, '¿QUÉ PEQUEÑO GESTO', 'DE TU PAREJA TE GANA?', smooth(.05, .3, lt), 320, 52); txt('Cuéntanoslo 👇', W / 2, 1560, 44, { weight: 600, alpha: smooth(.4, .7, lt) }); });
  } else { const lt = t - TL.brand; setPose(A, sit(.4, { hdT: .25, shF: [.6, .25], shA: [.6, .1], elb: [.6, .9] })); setPose(B, sit(-.4, { hdT: -.25, hdS: .1 })); camOrbit(V3(0, .9, .1), 5.5 + lt * .3, .3, .2, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(4.3); coverText('DISCUTIR NO SEPARA', 'ESTE GESTO SÍ', 'lo que predice una ruptura'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
