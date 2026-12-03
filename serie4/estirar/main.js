// NO LO SABÍAS — «Estirar antes de correr no evita lesiones»
// Pope et al., Med Sci Sports Exerc 2000: 1.538 reclutas australianos, 12 semanas; estiramientos previos sin efecto en el riesgo de lesión.
// Estiramiento estático >60 s por músculo: pérdida aguda de fuerza/potencia (Behm et al. 2016). Calentamiento dinámico recomendado.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene);
const stage = makeStage(3); scene.add(stage);
const man = makeMannequin(); scene.add(man); const J = man.userData.J;
// pelotón de reclutas (dos grupos)
const squad = new THREE.Group(); squad.position.set(0, 0, -40); scene.add(squad); const recruits = [];
for (let g = 0; g < 2; g++) for (let i = 0; i < 12; i++) { const m = makeMannequin({ color: g ? 0x8aa0bf : 0x7d8f6a, accent: g ? 0xc8743f : 0x5a6a3a }); m.scale.setScalar(.8); m.position.set((g ? 1 : -1) * (1.2 + (i % 4) * .7), 0, -(i / 4 | 0) * 1.1); squad.add(m); recruits.push({ m, g, i }); }
const sqStage = makeStage(5); sqStage.position.set(0, 0, -41); scene.add(sqStage);
// muelle
const spring = new THREE.Group(); spring.position.set(30, 1.2, 0); scene.add(spring);
const springMesh = (() => { const pts = []; for (let i = 0; i <= 400; i++) { const u = i / 400; pts.push(V3(Math.cos(u * Math.PI * 16) * .35, u * 2 - 1, Math.sin(u * Math.PI * 16) * .35)); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 800, .04, 10), new THREE.MeshStandardMaterial({ color: 0xd98a52, metalness: .8, roughness: .25, emissive: 0x3a1806 })); })(); spring.add(springMesh);
const ball = new THREE.Mesh(new THREE.SphereGeometry(.25, 32, 20), new THREE.MeshStandardMaterial({ color: 0xdfe7f2, roughness: .3 })); spring.add(ball);
const spStage = makeStage(1.5); spStage.position.set(30, 0, 0); scene.add(spStage);
const PS = new Particles(3000, { size: .05, seed: 4 }); scene.add(PS.obj);

const QUAD = { hipF: [0, -.35], knee: [0, 2.4], shF: [0, -.6], elb: [.1, .4], shA: [.5, .15], spF: .05 }; // estira cuádriceps derecho
const HAM = { spF: 1.05, hipF: [.15, .15], knee: [0, 0], shF: [1.3, 1.3], elb: [.1, .1], hdF: .2, y: -.02 };
function hop(t, h) { const k = Math.abs(Math.sin(t * Math.PI * 1.4)); return { y: k * h, knee: [.4 - k * .4, .4 - k * .4], hipF: [.3 - k * .3, .3 - k * .3], shF: [k * 1.5, k * 1.5], elb: [.3, .3], ank: [-k * .4, -k * .4] }; }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1;
  for (const c of ['army', 'result', 'force', 'why', 'warm', 'after', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  man.visible = stage.visible = true; squad.visible = sqStage.visible = spring.visible = spStage.visible = false; man.position.set(0, 0, 0); PS.begin(); const hud = [];

  if (t < TL.army) {
    setPose(man, mixPose(QUAD, HAM, smooth(2.5, 3.6, t))); camOrbit(V3(0, 1, 0), lerp(3.6, 4.4, smooth(0, 5, t)), 1.1 - t * .06, .1, 35); fade = 1 - smooth(0, .25, t);
    hud.push(() => { mythCross('TE PROTEGE DE LESIONES', 300, smooth(0, .2, t), smooth(1.3, 1.9, t)); two(null, 'Y SI LO AGUANTAS MUCHO…', 'TE QUITA FUERZA', smooth(3.4, 3.8, t), 1430, 46); });
  } else if (t < TL.result) { // reclutas
    const lt = t - TL.army, span = TL.result - TL.army; man.visible = stage.visible = false; squad.visible = sqStage.visible = true;
    recruits.forEach(({ m, g, i }) => setPose(m, g === 0 && lt > span * .5 ? mixPose(QUAD, HAM, .5 + .5 * Math.sin(lt * 1.2 + i)) : gait(lt * .9 + i * .13, .2)));
    camOrbit(V3(0, .8, -41.5), lerp(10, 8.5, smooth(0, span, lt)), .25, .32, 35);
    hud.push(() => { card('AÑO 2000 · AUSTRALIA', '+1.500 RECLUTAS · 12 SEMANAS', 'Pope et al. · Medicine & Science in Sports & Exercise', win(lt, .2, span * .5), 360);
      txt('ESTIRABAN', W / 2 - 230, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt), fill: '#b9c98a' }); txt('NO ESTIRABAN', W / 2 + 230, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .8, lt), fill: copperGrad(600, 960, 1500, .5) }); });
  } else if (t < TL.force) { // mismas lesiones
    const lt = t - TL.result; man.visible = stage.visible = false; squad.visible = sqStage.visible = true; recruits.forEach(({ m, i }) => setPose(m, gait(lt * .9 + i * .13, .2)));
    camOrbit(V3(0, .8, -41.5), 8.5, .25 + lt * .03, .32, 35); expo = .5;
    hud.push(() => { two(null, '¿RESULTADO?', null, smooth(0, .3, lt), 360); const a = smooth(.6, 1, lt); eqBars(a, lt - .6); stamp('IGUALES', W / 2, 1600, smooth(2.2, 2.5, lt), -.06, '#ffe2c0', 70); });
  } else if (t < TL.why) { // aguantar >1 min quita fuerza
    const lt = t - TL.force, span = TL.why - TL.force; const holding = lt < span * .5;
    setPose(man, holding ? HAM : hop(lt, .22 * (lt < span * .78 ? .6 : 1) )); camOrbit(V3(0, 1, 0), 4.6, .9 + lt * .04, .1, 35);
    hud.push(() => { two(null, 'AGUANTAR', 'MÁS DE UN MINUTO', win(lt, .1, span * .5), 300); const s = Math.min(60, Math.round(lerp(0, 60, smooth(.3, span * .48, lt))));
      counter('ESTIRAMIENTO', s + '', 's', 1500, win(lt, .2, span * .5), 120);
      two(null, 'SALTAS MENOS', 'ESPRINTAS PEOR', smooth(span * .52, span * .6, lt), 300); });
  } else if (t < TL.warm) { // el muelle
    const lt = t - TL.why, span = TL.warm - TL.why; man.visible = stage.visible = false; spring.visible = spStage.visible = true;
    const loose = smooth(span * .45, span * .55, lt); const ph = Math.sin(lt * 4); const amp = lerp(.45, .12, loose);
    springMesh.scale.y = 1 + Math.min(0, ph) * .45; ball.position.y = 1.25 + Math.max(0, ph) * amp * 3 + Math.min(0, ph) * .45;
    springMesh.material.color.setRGB(lerp(.85, .5, loose), lerp(.54, .45, loose), lerp(.32, .4, loose));
    camOrbit(V3(30, 1.5, 0), 5.4, .4 + lt * .05, .1, 35);
    hud.push(() => { two(null, 'MÚSCULO Y TENDÓN', 'SON UN MUELLE', smooth(.1, .4, lt), 300); txt(loose > .5 ? 'FLOJO: DEVUELVE MENOS' : 'TENSO: DEVUELVE ENERGÍA', W / 2, 1500, 44, { font: 'Montserrat', weight: 800, alpha: smooth(.8, 1.1, lt), fill: loose > .5 ? '#7fd4ff' : copperGrad(200, 880, 1500, .5) }); });
  } else if (t < TL.after) { // calentamiento dinámico
    const lt = t - TL.warm, span = TL.after - TL.warm; const ph = lt * 1.6; const which = Math.min(3, Math.floor(lt / (span / 4)));
    const p = which === 0 ? gait(ph * .7, .5) : which === 1 ? { ...gait(ph, .8), hipF: [Math.max(0, Math.sin(ph * 6.28)) * 1.6, Math.max(0, -Math.sin(ph * 6.28)) * 1.6], knee: [Math.max(0, Math.sin(ph * 6.28)) * 1.8, Math.max(0, -Math.sin(ph * 6.28)) * 1.8] }
      : which === 2 ? { hipF: [.9, -.4], knee: [.9, .6], spF: .05, y: -.18, shF: [-.3, .4], elb: [.4, .4] } : hop(lt, .25);
    setPose(man, p); camOrbit(V3(0, 1, 0), 4.6, .8 + lt * .04, .12, 35);
    for (let i = 0; i < 800; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + t * .5); const a = s[q + 1] * 6.28, r = .3 + age * .6; const f = (1 - age) * .5; PS.push(Math.cos(a) * r * .5, .4 + s[q + 2] * 1.2 + age * .5, Math.sin(a) * r * .3, 1.6 * f, .6 * f, .2 * f); } PS.mat.size = .05;
    hud.push(() => { two(null, '¿QUÉ SÍ FUNCIONA?', 'CALENTAR EN MOVIMIENTO', smooth(0, .3, lt), 300, 46); const lab = ['TROTE SUAVE', 'RODILLAS ARRIBA', 'ZANCADAS', 'SALTITOS'][which]; txt(lab, W / 2, 1500, 56, { font: 'Montserrat', weight: 800, alpha: smooth(.3, .5, lt), fill: copperGrad(200, 880, 1500, .5) }); });
  } else if (t < TL.you) { // en otro momento
    const lt = t - TL.after; setPose(man, mixPose(HAM, QUAD, smooth(2, 3, lt))); camOrbit(V3(0, 1, 0), 4.4, .5 + lt * .04, .1, 35);
    hud.push(() => { two(null, '¿Y LOS ESTIRAMIENTOS', 'DE SIEMPRE?', win(lt, .05, 2.2), 300); txt('✓ FLEXIBILIDAD CON EL TIEMPO', W / 2, 1420, 42, { font: 'Montserrat', weight: 800, alpha: smooth(2.4, 2.7, lt), fill: '#9fe0a0' });
      txt('✗ NO SON UN ESCUDO', W / 2, 1520, 42, { font: 'Montserrat', weight: 800, alpha: smooth(4, 4.3, lt), fill: '#ff7a5a' }); two(null, 'MEJOR EN OTRO MOMENTO', null, smooth(2.2, 2.5, lt), 300); });
  } else if (t < TL.brand) { const lt = t - TL.you; setPose(man, gait(lt * .8, .4)); camOrbit(V3(0, 1, 0), 4.4, .4 + lt * .05, .1, 35);
    hud.push(() => { two(null, '¿TÚ ESTIRAS', 'ANTES O DESPUÉS?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; setPose(man, gait(lt * .8, .4)); camOrbit(V3(0, 1, 0), 6 + lt * .3, .5, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function eqBars(a, lt) { if (a <= .01) return; [['ESTIRABAN', '#b9c98a'], ['NO ESTIRABAN', '#e3a372']].forEach(([s, col], i) => { const x = 330 + i * 420, base = 1400, hh = 420 * easeOut(smooth(0, .9, lt - i * .2));
  g2.save(); g2.globalAlpha = a; g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 20; g2.fillRect(x - 110, base - hh, 220, hh); g2.restore(); txt(s, x, base + 40, 28, { font: 'Montserrat', weight: 800, alpha: a }); });
  txt('LESIONES', W / 2, 900, 30, { spacing: 7, alpha: a * .8, fill: '#e3a372' }); }
function renderCover() { renderFrame(1.0); coverText('ESTIRAR ANTES', 'NO TE PROTEGE', 'lo que sí funciona al correr'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
