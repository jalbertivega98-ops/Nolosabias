// NO LO SABÍAS — «Crujirte los nudillos no da artrosis»
// Kawchuk et al. 2015 (PLoS One, Univ. de Alberta): resonancia en tiempo real; el chasquido coincide con la formación de una cavidad (burbuja) en el líquido sinovial. Periodo refractario ~20 min.
// Unger 1998 (Arthritis Rheum): >60 años crujiendo solo la mano izquierda, al menos 2 veces/día; sin artrosis en ninguna. Ig Nobel de Medicina 2009. deWeber et al. 2011 (J Am Board Fam Med): sin asociación con artrosis.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'sound', 'wait', 'unger', 'studies', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .02);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
// mano articulada (palma hacia abajo, dedos hacia +z)
function makeHand(col = 0xd9a07a, mirror = 1) {
  const skin = new THREE.MeshStandardMaterial({ color: col, roughness: .5, metalness: .05 }); const jm = new THREE.MeshStandardMaterial({ color: 0xc8743f, emissive: 0xc8743f, emissiveIntensity: .25, roughness: .35 });
  const g = new THREE.Group(); const palm = new THREE.Mesh(new THREE.BoxGeometry(.9, .26, .95, 4, 2, 4), skin); palm.geometry.translate(0, 0, .0); g.add(palm);
  const fingers = []; const pops = [];
  [[-.33, .92, .085], [-.11, 1, .09], [.11, .96, .088], [.31, .8, .078]].forEach(([x, L, r]) => { let parent = g; const segs = [];
    const base = new THREE.Group(); base.position.set(x * mirror, 0, .47); g.add(base); parent = base; const knuck = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 18, 12), jm); base.add(knuck);
    for (let i = 0; i < 3; i++) { const l = [.4, .26, .2][i] * L; const j = i ? new THREE.Group() : base; if (i) { j.position.z = [.4, .26, .2][i - 1] * L; parent.add(j); }
      const c = new THREE.Mesh(new THREE.CapsuleGeometry(r * (1 - i * .1), l - r, 6, 12), skin); c.rotation.x = Math.PI / 2; c.position.z = l / 2; j.add(c); segs.push(j); parent = j; }
    const pop = glowSprite([2.2, 2.2, 2.4], .0); pop.material.depthTest = false; pop.position.set(0, .05, 0); base.add(pop); pops.push(pop); fingers.push(segs); });
  const th = new THREE.Group(); th.position.set(.5 * mirror, -.02, -.05); th.rotation.y = .7 * mirror; g.add(th); { const c = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .45, 6, 12), skin); c.rotation.x = Math.PI / 2; c.position.z = .28; th.add(c); }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.33, .36, 1.6, 24), skin); arm.rotation.x = Math.PI / 2; arm.position.z = -1.2; g.add(arm);
  g.userData = { fingers, pops, skin }; scene.add(g); return g;
}
const L = makeHand(0xd9a07a, -1), Rh = makeHand(0xd9a07a, 1);
function curl(h, k, i0 = 0, i1 = 4) { h.userData.fingers.forEach((f, i) => { const kk = i >= i0 && i < i1 ? k : 0; f[0].rotation.x = 1.3 * kk; f[1].rotation.x = 1.5 * kk; f[2].rotation.x = 1.0 * kk; }); }
// esquema 2D de articulación con burbuja
function joint(x, y, s, a, bub, gas) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s);
  g2.fillStyle = 'rgba(120,180,255,.22)'; g2.strokeStyle = BLUE; g2.lineWidth = 4; g2.beginPath(); g2.ellipse(0, 0, 150, 120, 0, 0, 7); g2.fill(); g2.stroke();
  g2.fillStyle = '#efe6d6'; g2.shadowColor = 'rgba(0,0,0,.5)'; g2.shadowBlur = 10; g2.beginPath(); g2.roundRect(-330, -70, 300 - gas * 20, 140, 60); g2.fill(); g2.beginPath(); g2.roundRect(30 + gas * 20, -70, 300, 140, 60); g2.fill();
  if (bub > .01) { g2.shadowColor = '#fff'; g2.shadowBlur = 30; g2.fillStyle = 'rgba(255,255,255,.85)'; g2.beginPath(); g2.arc(0, 0, 34 * bub, 0, 7); g2.fill(); } g2.restore();
  txt('LÍQUIDO', x, y - 150 * s, 26, { spacing: 4, alpha: a, fill: BLUE }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  L.position.set(-.75, 1.0, 0); Rh.position.set(.75, 1.0, 0); L.rotation.set(-1.3, .25, 0); Rh.rotation.set(-1.3, -.25, 0); L.visible = Rh.visible = true; curl(L, 0); curl(Rh, 0);
  [...L.userData.pops, ...Rh.userData.pops].forEach(p => p.scale.setScalar(0));
  const crack = (h, c0, lt) => { const k = smooth(c0, c0 + .4, lt) * (1 - smooth(c0 + .8, c0 + 1.1, lt)); curl(h, k); h.userData.pops.forEach((p, i) => { const pk = win(lt, c0 + .35 + i * .06, c0 + .6 + i * .06, .08); p.scale.setScalar(.5 * pk); }); return smooth(c0 + .35, c0 + .4, lt) * (1 - smooth(c0 + .6, c0 + .7, lt)); };
  if (k === 'hook') {
    Rh.visible = false; L.position.set(0, 1.0, 0); L.rotation.set(-1.3, .5, 0); const p = crack(L, 1.0, lt) + crack(L, 3.2, lt); camOrbit(V3(0, 1.45, 0), lerp(4.2, 3.5, lt / span), .5, .45, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('CRUJIRSE = ARTROSIS', 300, smooth(0, .2, t), smooth(1.6, 2.1, lt)); if (p > .1) txt('¡CRAC!', W / 2 + 200, 760, 70, { font: 'Montserrat', weight: 800, alpha: p, fill: GOLD });
      txt('UN MÉDICO LO PROBÓ EN SUS MANOS', W / 2, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(3.0, 3.3, lt) }); stamp('DURANTE 60 AÑOS', W / 2, 1610, smooth(3.8, 4.1, lt), -.05, COP, 54); });
  } else if (k === 'sound') {
    L.visible = false; Rh.position.set(0, 1.0, 0); Rh.rotation.set(-1.3, -.35, 0); crack(Rh, span * .55, lt); camOrbit(V3(0, 1.45, 0), 4.6, -.3, .5, 35); expo = .8;
    hud.push(() => { two(null, '¿QUÉ ES ESE RUIDO?', null, smooth(.1, .3, lt), 270, 60); const pull = smooth(span * .25, span * .5, lt); const bub = smooth(span * .5, span * .56, lt);
      joint(W / 2, 1460, 1, smooth(span * .1, span * .2, lt), bub * (1 + .1 * Math.sin(t * 20)), pull); txt('AL ESTIRAR, LA PRESIÓN BAJA', W / 2, 1660, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .3, span * .4, lt) });
      txt('Y APARECE UNA BURBUJA DE GAS', W / 2, 1720, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .58, lt), fill: GOLD }); tag('2015 · CANADÁ · RESONANCIA', 380, smooth(span * .7, span * .8, lt)); });
  } else if (k === 'wait') {
    L.visible = false; Rh.position.set(0, 1.0, 0); Rh.rotation.set(-1.3, -.35, 0); curl(Rh, .35 + .1 * Math.sin(t * 6)); camOrbit(V3(0, 1.45, 0), 4.2, -.3 + lt * .05, .45, 35);
    hud.push(() => { two('POR ESO NO PUEDES REPETIRLO', 'HAY QUE ESPERAR', null, smooth(.1, .3, lt), 300, 56); const m = Math.round(20 * smooth(.4, span * .8, lt)); txt(m + ' MIN', W / 2, 1480, 130, { font: 'Montserrat', weight: 800, alpha: smooth(.3, .6, lt), fill: copperGrad(200, 880, 1480, .5) });
      txt('A QUE EL GAS SE VUELVA A DISOLVER', W / 2, 1620, 34, { alpha: smooth(.8, 1.1, lt) }); });
  } else if (k === 'unger') {
    const s = span; crack(L, (lt % 2.2), .0); const c = (lt % 2.2); { const kk = smooth(.2, .6, c) * (1 - smooth(1.0, 1.3, c)); curl(L, kk); L.userData.pops.forEach((p, i) => p.scale.setScalar(.45 * win(c, .55 + i * .05, .8 + i * .05, .08))); }
    camOrbit(V3(0, 1.0, 0), 7.6, 0, .35, 35);
    hud.push(() => { card('DR. DONALD UNGER', 'SOLO LA MANO IZQUIERDA', null, smooth(.1, .4, lt), 340); const a = smooth(s * .2, s * .28, lt);
      txt('2 VECES AL DÍA · 60 AÑOS', W / 2, 1160, 34, { font: 'Montserrat', weight: 800, alpha: a, fill: COP }); const lA = smooth(s * .62, s * .7, lt);
      txt('IZQUIERDA', 300, 1400, 34, { font: 'Montserrat', weight: 800, alpha: a }); txt('DERECHA', 780, 1400, 34, { font: 'Montserrat', weight: 800, alpha: a }); txt('CRUJIDA', 300, 1450, 26, { alpha: a, fill: GOLD, spacing: 3 }); txt('NUNCA', 780, 1450, 26, { alpha: a, fill: BLUE, spacing: 3 });
      txt('✓ SIN ARTROSIS', 300, 1530, 36, { font: 'Montserrat', weight: 800, alpha: lA, fill: GREEN }); txt('✓ SIN ARTROSIS', 780, 1530, 36, { font: 'Montserrat', weight: 800, alpha: lA, fill: GREEN });
      stamp('PREMIO IG NOBEL', W / 2, 1680, smooth(s * .85, s * .9, lt), -.05, GOLD, 50); });
  } else if (k === 'studies') {
    camOrbit(V3(0, 1.0, 0), 7.6, .15 - lt * .03, .35, 35); curl(L, .2); curl(Rh, .2);
    hud.push(() => { two('Y ESTUDIOS CON CIENTOS DE PERSONAS', 'TAMPOCO', null, smooth(.1, .3, lt), 300, 60); txt('ARTROSIS EN LAS MANOS', W / 2, 1350, 28, { spacing: 3, alpha: smooth(.4, .7, lt), fill: COP });
      hbars([['SE CRUJEN', .45, BLUE, '='], ['NO SE CRUJEN', .45, BLUE, '=']], 1460, smooth(.4, .7, lt), smooth(.6, 2, lt), 130); });
  } else if (k === 'fix') {
    L.visible = false; Rh.position.set(0, 1.0, 0); Rh.rotation.set(-1.3, -.35, 0); const sw = smooth(.6, 1.4, lt); Rh.userData.pops[1].material.color.setRGB(2.4, .5, .3); Rh.userData.pops[1].scale.setScalar(.4 * sw * (1 + .2 * Math.sin(t * 8)));
    camOrbit(V3(0, 1.45, 0), 3.6, -.3, .45, 35);
    hud.push(() => { two('ESO SÍ', 'SI CRUJE Y DUELE', 'O SE HINCHA', smooth(.1, .3, lt), 300, 58); stamp('QUE LO VEA UN MÉDICO', W / 2, 1600, smooth(1.0, 1.3, lt), -.05, RED, 42); });
  } else if (k === 'you') {
    Rh.userData.pops[1].material.color.setRGB(2.2, 2.2, 2.4); crack(L, .4, lt); crack(Rh, 1.2, lt); camOrbit(V3(0, 1.0, 0), 7.4, 0, .35, 35);
    hud.push(() => { ask('¿TÚ TE CRUJES', 'LOS NUDILLOS?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { curl(L, .2); curl(Rh, .2); camOrbit(V3(0, 1.0, 0), 7.6 + lt * .3, 0, .35, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .6, expo });
}
function renderCover() { renderFrame(1.5); coverText('CRUJIRTE LOS NUDILLOS', 'NO DA ARTROSIS', 'un médico lo probó 60 años'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
