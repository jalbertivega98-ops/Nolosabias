// NO LO SABÍAS — «Bailar bachata con alguien hace que confíes más en esa persona»
// Tarr, Launay, Cohen y Dunbar, Biology Letters 2015 (Oxford): bailar sincronizados eleva el umbral de dolor (endorfinas) y la cercanía social.
// Tarr et al., Evol Hum Behav 2016: la sincronía en el baile favorece el vínculo incluso entre desconocidos.
// Verghese et al., NEJM 2003 (Bronx Aging Study, Nueva York, 469 mayores de 75): bailar con frecuencia fue la única actividad física asociada a menor riesgo de demencia.
// Bachata: paso básico 1-2-3-toque, 5-6-7-toque. UNESCO, diciembre de 2019: «la música y el baile de la bachata dominicana», patrimonio cultural inmaterial.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.03, .015, .04); scene.fog = new THREE.FogExp2(new THREE.Color(.04, .02, .05), .03);
const L = studioLights(scene); const spot = new THREE.SpotLight(0xffb070, 6, 20, .5, .6); spot.position.set(0, 7, 2); scene.add(spot); scene.add(spot.target);
const stage = makeStage(3); scene.add(stage);
const lead = makeMannequin(); const fol = makeMannequin({ color: 0xc98b6a, accent: 0x8fb4ff }); scene.add(lead, fol);
const crowd = []; for (let i = 0; i < 6; i++) { const m = makeMannequin({ color: i < 3 ? 0x9aaecb : 0x6c7890 }); scene.add(m); crowd.push(m); }
const heart = glowSprite([2.4, .6, .5], .8); scene.add(heart);
const brainL = glowSprite([2, 1.1, .5], .45), brainF = glowSprite([2, 1.1, .5], .45); lead.userData.J.head.add(brainL); fol.userData.J.head.add(brainF); brainL.position.y = brainF.position.y = .12;
const PS = new Particles(2500, { size: .05, seed: 6 }); scene.add(PS.obj);

const BEAT = 60 / 128; // ~128 bpm
// paso básico lateral: 3 pasos + toque. Devuelve desplazamiento x y fase de cadera
function basic(t) { const b = t / BEAT, bar = Math.floor(b / 8), i = b % 8, dir = 1; const seg = Math.floor(i), f = i - seg;
  const pos = [0, 1, 2, 2, 2, 1, 0, 0]; const nxt = [1, 2, 2, 2, 1, 0, 0, 0]; const x = lerp(pos[seg], nxt[seg], easeInOut(f)) * .22 - .22;
  const tap = (seg === 3 || seg === 7) ? Math.sin(f * Math.PI) : 0; return { x, tap, side: seg < 4 ? 1 : -1, beat: seg, f }; }
function dancePose(t, role, ph = 0) { const s = basic(t + ph); const hip = Math.sin((t + ph) / BEAT * Math.PI) * .12; const leftTap = s.beat === 3, rightTap = s.beat === 7;
  const knees = [.18 + (leftTap ? .5 * s.tap : 0) + Math.abs(hip) * .5, .18 + (rightTap ? .5 * s.tap : 0) + Math.abs(-hip) * .5];
  const base = { y: -.04 - Math.abs(hip) * .05, rz: hip * .4, spS: -hip * .8, hipF: [knees[0] * .4, knees[1] * .4], hipA: [.06 + (leftTap ? .15 * s.tap : 0), .06 + (rightTap ? .15 * s.tap : 0)], knee: knees, ank: [.1, .1], hdF: .05 };
  if (role === 'lead') return { ...base, shF: [.7, .9], shA: [.55, .2], shT: [0, -.9], elb: [1.5, 1.4] };
  if (role === 'fol') return { ...base, shF: [.9, .7], shA: [.3, .55], shT: [.9, 0], elb: [1.3, 1.5] };
  return { ...base, shF: [.5 + hip, .5 - hip], shA: [.5, .5], elb: [1.6, 1.6], hdT: hip }; }
function couple(t, x0 = 0, rot = 0) { const s = basic(t); const g = s.x * Math.cos(rot);
  lead.position.set(x0 + g, 0, .26); fol.position.set(x0 + g, 0, -.26); setPose(lead, { ...dancePose(t, 'lead'), ry: Math.PI }); setPose(fol, { ...dancePose(t, 'fol'), ry: 0 });
  heart.position.set(x0 + g, 1.35, 0); }
function bars2(a, v1, v2, l1, l2, y, k) { if (a <= .01) return; [[v1, l1, '#e3a372', 300], [v2, l2, '#7f8aa0', 780]].forEach(([v, l, c, x]) => { const hh = 220 * v * easeOut(k);
  g2.save(); g2.globalAlpha = a; g2.fillStyle = c; g2.shadowColor = c; g2.shadowBlur = 18; g2.fillRect(x - 90, y - hh, 180, hh); g2.restore(); txt(l, x, y + 40, 28, { font: 'Montserrat', weight: 800, alpha: a }); }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; let flash = 0, fade = 0, expo = 1, bloomS = .6;
  for (const c of ['sync', 'pain', 'steps', 'brain', 'origin', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  const hud = []; PS.begin(); lead.visible = fol.visible = true; crowd.forEach(m => m.visible = false); heart.visible = false; brainL.visible = brainF.visible = false; spot.target.position.set(0, 0, 0);

  if (t < TL.sync) { // gancho
    const lt = t; couple(t); heart.visible = true; heart.material.opacity = .5 + .4 * Math.sin(t * 6); camOrbit(V3(lead.position.x * .7, 1.0, 0), lerp(5.6, 4.8, smooth(0, 4, lt)), .9 - lt * .06, .12, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { two(null, 'BAILAR BACHATA CON ALGUIEN', 'TE HACE CONFIAR MÁS EN ÉL', smooth(0, .2, t), 290, 46); stamp('NO ES POR LO ROMÁNTICO', W / 2, 1600, smooth(2.6, 2.9, lt), -.05, '#ff6a8a', 50); });
  } else if (t < TL.pain) { // Oxford 2015, sincronía
    const lt = t - TL.sync, span = TL.pain - TL.sync; lead.visible = fol.visible = false; crowd.forEach((m, i) => { m.visible = true; const sync = i < 3; const x = (sync ? -1.15 : 1.15) + ((i % 3) - 1) * .5; const z = (i % 3 === 1) ? -.5 : 0;
      const ph = sync ? 0 : [0, .37, .81][i % 3] * 3; m.position.set(x + basic(t + ph).x, 0, z); setPose(m, { ...dancePose(t * (sync ? 1 : [1, .83, 1.17][i % 3]), 'solo', ph), ry: 0 }); });
    camOrbit(V3(0, .5, 0), 8.4, .0 + lt * .02, .1, 35); expo = .9; spot.target.position.set(-1.6, 0, 0);
    hud.push(() => { card('2015 · OXFORD', 'GRUPOS DE CHAVALES BAILANDO', 'Tarr et al. · Biology Letters', win(lt, .2, span * .45), 400);
      txt('A LA VEZ', 300, 1330, 34, { font: 'Montserrat', weight: 800, alpha: smooth(.8, 1.1, lt), fill: '#e3a372' }); txt('CADA UNO A SU AIRE', 790, 1330, 30, { font: 'Montserrat', weight: 800, alpha: smooth(1.1, 1.4, lt) });
      const a = smooth(span * .45, span * .55, lt); bars2(a, 1, .45, 'MÁS UNIDOS', 'MENOS', 1700, smooth(span * .5, span * .8, lt)); two(null, null, 'SE SENTÍAN MÁS UNIDOS', a, 330); });
  } else if (t < TL.steps) { // endorfinas y dolor
    const lt = t - TL.pain, span = TL.steps - TL.pain; couple(t); brainL.visible = brainF.visible = true; const pl = .6 + .4 * Math.sin(lt * 5); brainL.material.opacity = brainF.material.opacity = pl * smooth(.3, .8, lt);
    for (let i = 0; i < 600; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + lt * .4); const a = s[q + 1] * 6.283, r = .1 + age * 1.3; const hz = s[q + 2] > .5 ? .26 : -.26;
      PS.push(lead.position.x + Math.cos(a) * r, 1.75 + age * .7 + Math.sin(a) * r * .4, hz + Math.sin(a) * .3, 1.8 * (1 - age), 1 * (1 - age), .4 * (1 - age)); }
    camOrbit(V3(lead.position.x, 1.15, 0), 4.6, .9 - lt * .05, .2, 35);
    hud.push(() => { two(null, 'Y AGUANTABAN', 'MÁS DOLOR', smooth(.1, .4, lt), 290, 60); card('ENDORFINAS', 'LAS MISMAS DEL DEPORTE', null, smooth(span * .35, span * .45, lt), 1560); });
  } else if (t < TL.brain) { // el paso básico
    const lt = t - TL.steps, span = TL.brain - TL.steps; couple(t); camOrbit(V3(lead.position.x, 1.45, 0), 5.6, .35 + Math.sin(lt * .3) * .2, .25, 35); const s = basic(t);
    hud.push(() => { const a = smooth(.1, .4, lt); txt('EL PASO BÁSICO', W / 2, 260, 26, { spacing: 8, alpha: a * .8, fill: '#e3a372' });
      ['1', '2', '3', 'TOQUE', '5', '6', '7', 'TOQUE'].forEach((c, i) => { const on = i === s.beat; const x = 150 + (i % 4) * 240, y = 360 + Math.floor(i / 4) * 110;
        txt(c, x, y, on ? 74 : 54, { font: 'Montserrat', weight: 800, alpha: a * (on ? 1 : .35), fill: on ? copperGrad(x - 100, x + 100, y, .5) : '#fff' }); });
      callout(lead.userData.J.lHand.getWorldPosition(V3()), 180, 160, 'LA PRESIÓN DE LA MANO', 'uno guía, el otro lee', smooth(span * .45, span * .55, lt));
      stamp('LOS DOS A LA VEZ', W / 2, 1640, smooth(span * .72, span * .8, lt), -.05, '#e3a372', 52); });
  } else if (t < TL.origin) { // demencia
    const lt = t - TL.brain, span = TL.origin - TL.brain; couple(t * .85); brainL.visible = brainF.visible = true; brainL.material.opacity = brainF.material.opacity = .8; camOrbit(V3(lead.position.x, 1.1, 0), 4.2, 1.2 - lt * .05, .1, 35); expo = .8;
    hud.push(() => { card('NUEVA YORK · CIENTOS DE MAYORES', 'BAILAR A MENUDO', 'Verghese et al. · NEJM', win(lt, .2, span, .3), 380);
      txt('LA ÚNICA ACTIVIDAD FÍSICA', W / 2, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .4, span * .5, lt) });
      txt('ASOCIADA A MENOS DEMENCIA', W / 2, 1570, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .6, lt), fill: copperGrad(160, 920, 1570, .5) }); });
  } else if (t < TL.you) { // origen y UNESCO
    const lt = t - TL.origin, span = TL.you - TL.origin; couple(t); heart.visible = true; heart.material.opacity = .5; camOrbit(V3(lead.position.x, 1, 0), 5.4, -.4 + lt * .06, .3, 35); spot.color.setRGB(1, .6, .35);
    hud.push(() => { two('NACIÓ EN LOS BARRIOS DE', 'REPÚBLICA', 'DOMINICANA', smooth(.1, .4, lt), 300, 64);
      card('UNESCO · 2019', 'PATRIMONIO DE LA HUMANIDAD', null, smooth(span * .45, span * .55, lt), 1560); });
  } else if (t < TL.brand) { const lt = t - TL.you; couple(t); camOrbit(V3(lead.position.x, 1, 0), 4.4, .6 - lt * .1, .15, 35);
    hud.push(() => { two(null, '¿BACHATA, SALSA', 'O KIZOMBA?', smooth(.05, .3, lt), 320, 62); txt('Cuéntanoslo 👇', W / 2, 1560, 44, { weight: 600, alpha: smooth(.4, .7, lt) }); });
  } else { const lt = t - TL.brand; couple(t); camOrbit(V3(0, 1, 0), 6 + lt * .3, .4, .2, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(2.2); coverText('BAILAR BACHATA', 'TE HACE CONFIAR', 'lo que pasa en tu cerebro'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
