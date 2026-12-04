// NO LO SABÍAS — «El flato no es el bazo»
// Morton y Callister (Sports Med 2015, «Exercise-related transient abdominal pain»): ~70 % de corredores lo sufrió en el último año; también natación, equitación.
// Hipótesis con más apoyo: irritación del peritoneo parietal (roce/fricción y distensión). Más frecuente en jóvenes; empeora con comida y bebidas hipertónicas (zumos).
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';
import { sec, flashes, check, ask, tell, big, tag, person, COP, RED, GREEN, BLUE } from '../../lib/b4.js';

const KEYS = ['hook', 'who', 'theory', 'food', 'young', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const M = makeMannequin(); scene.add(M); const J = M.userData.J; M.userData.mat.transparent = true;
// membrana (peritoneo) y órganos en rayos X
const memMat = xray([.5, 1.1, 2.0]); const mem = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), memMat); mem.scale.set(.17, .22, .11); mem.position.y = .16; J.spine.add(mem);
const orgs = [[[1.6, .5, .35], [.07, .055, .06], [-.06, .29, .02]], [[1.4, .9, .3], [.06, .05, .05], [.07, .27, .02]], [[1.3, .45, .55], [.11, .07, .07], [0, .1, .02]]].map(([c, s, p]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), xray(c)); m.scale.set(...s); m.position.set(...p); m.userData.p = p; J.spine.add(m); return m; });
const pain = glowSprite([2.4, .5, .3], .25); pain.material.depthTest = false; pain.position.set(-.1, .33, .08); J.spine.add(pain);
const PS = new Particles(300, { size: .05, seed: 2 }); scene.add(PS.obj);

function xr(k) { M.userData.mat.opacity = lerp(1, .25, k); M.userData.mat.depthWrite = k < .5; mem.visible = orgs[0].visible = orgs[1].visible = orgs[2].visible = k > .01; memMat.uniforms.uA.value = k; orgs.forEach(o => o.material.uniforms.uA.value = k); }
const stitch = (k) => ({ spF: .5 * k, shF: [.3, .2], shA: [.15, .5 * k], elb: [.4, 2.0 * k], shT: [0, .8 * k], hdF: .2 * k });

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin(); xr(0); pain.visible = false;
  const run = gait(t * 1.45, 1); const bob = Math.sin(t * 1.45 * Math.PI * 4);
  orgs.forEach(o => o.position.set(o.userData.p[0], o.userData.p[1] + bob * .012, o.userData.p[2]));
  if (k === 'hook') {
    const st = smooth(2.4, 3, lt); setPose(M, mixPose(run, stitch(1), st)); xr(smooth(3.2, 3.8, lt)); pain.visible = lt > 3.6; pain.scale.setScalar(.2 + .08 * Math.sin(t * 9));
    camOrbit(V3(0, 1.0, 0), lerp(5.2, 3.4, smooth(2.5, 5, lt)), .55, .1, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('EL BAZO', 300, smooth(0, .2, t), smooth(.8, 1.2, lt)); mythCross('TE FALTA EL AIRE', 380, smooth(1.2, 1.4, lt), smooth(1.8, 2.2, lt));
      callout(mem.getWorldPosition(V3()), 160, 330, 'LA TELA QUE RECUBRE', 'TU BARRIGA POR DENTRO', smooth(4.0, 4.4, lt), BLUE); });
  } else if (k === 'who') {
    setPose(M, run); camOrbit(V3(0, .95, 0), 5.6, .9 + lt * .05, .1, 35);
    hud.push(() => { const a = smooth(.1, .4, lt); txt('CORREDORES · ÚLTIMO AÑO', W / 2, 250, 26, { spacing: 6, alpha: a, fill: COP }); txt('7 DE CADA 10', W / 2, 330, 86, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(180, 900, 330, .5) });
      for (let i = 0; i < 10; i++) person(150 + i * 87, 1500, 1.6, smooth(.3 + i * .08, .5 + i * .08, lt), i < 7 ? '#ff7a5a' : 'rgba(255,255,255,.35)');
      ['CORRIENDO', 'NADANDO', 'A CABALLO'].forEach((s, i) => txt(s, 200 + i * 340, 1640, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.45 + i * .1), span * (.45 + i * .1) + .3, lt) })); });
  } else if (k === 'theory') {
    setPose(M, run); xr(smooth(0, .6, lt)); const hit = Math.max(0, bob); pain.visible = lt > span * .55; pain.scale.setScalar(.15 + .15 * hit);
    memMat.uniforms.uCol.value.setRGB(lerp(.5, 2.2, hit * smooth(span * .4, span * .5, lt)), lerp(1.1, .6, hit * smooth(span * .4, span * .5, lt)), lerp(2, .4, hit * smooth(span * .4, span * .5, lt)));
    camOrbit(V3(0, 1.15, 0), lerp(3.2, 2.3, smooth(0, span, lt)), .35 - lt * .02, .05, 35);
    hud.push(() => { two('LA EXPLICACIÓN CON MÁS APOYO', 'EL PERITONEO', 'SE IRRITA CON EL ROCE', smooth(.1, .4, lt), 290, 52);
      callout(orgs[2].getWorldPosition(V3()), -170, 320, 'LOS ÓRGANOS', 'SE BAMBOLEAN', smooth(span * .25, span * .32, lt), '#ffb070');
      callout(pain.getWorldPosition(V3()), 140, -280, 'BAJO LAS COSTILLAS', 'UN PUNTO CONCRETO', smooth(span * .62, span * .7, lt), RED); });
  } else if (k === 'food') {
    setPose(M, run); xr(1); orgs[2].scale.set(.11 * lerp(1, 1.5, smooth(0, 1.2, lt)), .07 * lerp(1, 1.4, smooth(0, 1.2, lt)), .07 * lerp(1, 1.4, smooth(0, 1.2, lt))); pain.visible = true; pain.scale.setScalar(.25 + .1 * Math.max(0, bob));
    camOrbit(V3(0, 1.1, 0), 2.6, .2, .05, 35);
    hud.push(() => { two(null, 'COMER O BEBER MUCHO ANTES', 'LO EMPEORA', smooth(.1, .3, lt), 290, 50); stamp('ZUMOS · BEBIDAS AZUCARADAS', W / 2, 1560, smooth(.8, 1.0, lt), -.05, RED, 40); });
  } else if (k === 'young') {
    orgs[2].scale.set(.11, .07, .07); setPose(M, run); camOrbit(V3(0, .95, 0), 5.4, .45 + lt * .04, .1, 35);
    hud.push(() => { two('CURIOSAMENTE', 'CUANTO MÁS JOVEN', 'MÁS TE DA', smooth(.1, .4, lt), 290, 56); const k2 = smooth(span * .4, span * .8, lt);
      g2.save(); g2.globalAlpha = smooth(.4, .8, lt); const x0 = 150, x1 = 930, y0 = 1700, y1 = 1380; g2.strokeStyle = 'rgba(255,255,255,.3)'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(x0, y1); g2.lineTo(x0, y0); g2.lineTo(x1, y0); g2.stroke();
      g2.strokeStyle = '#ff7a5a'; g2.lineWidth = 9; g2.shadowColor = '#ff7a5a'; g2.shadowBlur = 16; g2.beginPath(); for (let u = 0; u <= k2; u += .01) { const x = lerp(x0, x1, u), y = lerp(y1 + 20, y0 - 40, Math.pow(u, .6)); u ? g2.lineTo(x, y) : g2.moveTo(x, y); } g2.stroke(); g2.restore();
      txt('EDAD Y ENTRENAMIENTO →', W / 2, 1750, 26, { spacing: 4, alpha: smooth(.4, .8, lt) * .8 }); txt('FLATO', 110, 1360, 26, { align: 'left', spacing: 4, alpha: smooth(.4, .8, lt) * .8, fill: '#ff7a5a' }); });
  } else if (k === 'fix') {
    const p1 = smooth(span * .1, span * .3, lt), p2 = smooth(span * .4, span * .55, lt);
    setPose(M, mixPose(mixPose(gait(t * lerp(1.45, .8, p1), lerp(1, 0, p1)), stitch(1), p2), { spF: .7, shF: [.4, .3], shA: [.15, .5], elb: [.4, 2], shT: [0, .8], hdF: .3 }, smooth(span * .6, span * .75, lt)));
    xr(.35); pain.visible = true; pain.scale.setScalar(lerp(.25, .08, smooth(span * .6, span, lt))); camOrbit(V3(0, .95, 0), 4.8, .7, .08, 35);
    hud.push(() => { two(null, '¿QUÉ HACER?', null, smooth(.1, .3, lt), 290, 60); check(true, 'BAJA EL RITMO', 1400, smooth(span * .1, span * .18, lt)); check(true, 'APRIETA DONDE DUELE', 1480, smooth(span * .35, span * .43, lt));
      check(true, 'INCLÍNATE Y RESPIRA HONDO', 1560, smooth(span * .55, span * .63, lt)); check(false, 'COMILONAS 2 H ANTES', 1640, smooth(span * .78, span * .86, lt)); });
  } else if (k === 'you') {
    setPose(M, run); camOrbit(V3(0, .95, 0), 5.4, .9 - lt * .05, .1, 35);
    hud.push(() => { ask('¿A TI TE DA FLATO?', '¿CORRIENDO O NADANDO?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { setPose(M, gait(t * .6, 0)); camOrbit(V3(0, .95, 0), 5.6 + lt * .3, .9, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(4.6); coverText('EL FLATO', 'NO ES EL BAZO', 'esto es lo que te duele'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
