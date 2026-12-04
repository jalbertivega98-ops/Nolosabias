// NO LO SABÍAS — «Hacer abdominales no te quita la barriga»
// Vispute et al. 2011 (J Strength Cond Res): 6 semanas de abdominales 5 días/semana, sin cambios en grasa abdominal frente a control.
// Ramírez-Campillo et al. 2013 (J Strength Cond Res): 12 semanas entrenando solo una pierna; la grasa bajó en brazos y tronco, no en la pierna entrenada.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, rng } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, COP, RED, GREEN, BLUE } from '../../lib/b4.js';

const KEYS = ['hook', 'study', 'why', 'leg', 'abs', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const A = makeMannequin(); const B = makeMannequin({ color: 0x7f8aa0, accent: 0x5a7fb0 }); scene.add(A, B);
// capa de grasa (rayos X naranja) en la cintura
function fat(m) { const mat = xray([1.7, .7, .25]); const f = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); f.scale.set(.25, .2, .18); f.position.y = .12; m.userData.J.spine.add(f); return f; }
const fA = fat(A), fB = fat(B);
// tableta: 6 bloques bajo la grasa
const packMat = new THREE.MeshStandardMaterial({ color: 0xff8a6a, emissive: 0xc83a2a, emissiveIntensity: .8, roughness: .4 });
const pack = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.065, .055, .03), packMat); b.position.set((i % 2 - .5) * .075, .05 + Math.floor(i / 2) * .065, .1); pack.add(b); } A.userData.J.spine.add(pack);
// manchas de grasa por el cuerpo (para «sale de todas partes»)
const spots = []; { const J = A.userData.J; for (const [p, o] of [[J.lSh, [0, -.15, 0]], [J.rSh, [0, -.15, 0]], [J.lHip, [0, -.2, .02]], [J.rHip, [0, -.2, .02]], [J.chest, [0, -.05, .1]], [J.spine, [0, .12, .12]]]) { const s = glowSprite([1.8, .8, .3], .25); s.material.depthTest = false; s.position.set(...o); p.add(s); spots.push(s); } }
const PS = new Particles(900, { size: .07, seed: 5 }); scene.add(PS.obj);
const R = rng(11); const seeds = Array.from({ length: 120 }, () => [R(), R(), R()]);

const lie = (k) => ({ rx: -Math.PI / 2, y: -.86, hipF: [1.0, 1.0], knee: [1.9, 1.9], ank: [.3, .3], spF: lerp(0, .9, k), hdF: lerp(0, .35, k), shF: [lerp(.3, .6, k), lerp(.3, .6, k)], shA: [.9, .9], elb: [2.4, 2.4], shT: [.6, .6] });
const still = { rx: -Math.PI / 2, y: -.86, hipF: [1.0, 1.0], knee: [1.9, 1.9], ank: [.3, .3], shA: [.25, .25], elb: [.2, .2] };

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin();
  B.visible = false; fA.visible = fB.visible = true; fA.material.uniforms.uA.value = 1; fB.material.uniforms.uA.value = 1; pack.visible = false; spots.forEach(s => { s.visible = false; s.scale.setScalar(.25); });
  A.position.set(0, 0, 0); A.rotation.y = 0; B.position.set(0, 0, 0);
  const crunch = .5 - .5 * Math.cos(t * 4.2);
  if (k === 'hook') {
    setPose(A, lie(crunch)); A.position.set(0, 0, .3); camOrbit(V3(0, .4, .05), lerp(3.9, 3.4, lt / span), 1.35 + lt * .03, .32, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('ABDOMINALES = MENOS BARRIGA', 300, smooth(0, .2, t), smooth(1.2, 1.7, lt)); stamp('NI UN CENTÍMETRO', W / 2, 1560, smooth(2.2, 2.5, lt), -.06, RED, 66);
      callout(fA.getWorldPosition(V3()), 150, 300, 'GRASA', 'SIGUE AHÍ', smooth(1.0, 1.4, lt), '#ffb070'); });
  } else if (k === 'study') {
    B.visible = true; A.position.set(-.55, 0, 0); B.position.set(.55, 0, 0); setPose(A, lie(crunch)); setPose(B, still); camOrbit(V3(0, .35, -.15), 4.8, 1.3, .5, 35);
    hud.push(() => { card('2011 · ESTADOS UNIDOS', '5 DÍAS × 6 SEMANAS', null, smooth(.1, .4, lt), 360); const q = smooth(span * .55, span * .65, lt);
      hbars([['CON ABDOMINALES', .62, '#ffb070', '='], ['SIN HACER NADA', .62, '#ffb070', '=']], 1450, q, smooth(span * .6, span * .85, lt));
      txt('GRASA DE LA BARRIGA', W / 2, 1330, 30, { spacing: 4, alpha: q, fill: COP }); });
  } else if (k === 'why') {
    setPose(A, { shA: [.2, .2], hdF: .05 }); fA.material.uniforms.uA.value = .5; spots.forEach((s, i) => { s.visible = true; s.scale.setScalar(.22 + .06 * Math.sin(t * 5 + i)); });
    camOrbit(V3(0, 1.0, 0), lerp(5.2, 4.8, lt / span), .3 - lt * .03, .1, 35);
    // partículas que salen de todo el cuerpo hacia arriba (energía)
    const J = A.userData.J; const src = [J.lSh, J.rSh, J.lHip, J.rHip, J.chest, J.spine];
    for (let i = 0; i < seeds.length; i++) { const [a, b, c] = seeds[i]; const p = src[i % 6].getWorldPosition(V3()); const u = (lt * .5 + a) % 1; { const f = 1 - u; PS.push(p.x + (b - .5) * .3 + Math.sin(u * 6 + c * 9) * .1, p.y + u * 1.4, p.z + (c - .5) * .3, 1.8 * f, .8 * f, .3 * f); } }
    hud.push(() => { two(null, 'NO SE QUEMA', 'DONDE MUEVES EL MÚSCULO', smooth(.1, .4, lt), 290, 52); txt('SE SACA DE TODAS PARTES', W / 2, 1520, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .35, span * .45, lt) });
      txt('Y EL ORDEN LO DECIDEN TUS GENES Y HORMONAS', W / 2, 1600, 30, { alpha: smooth(span * .6, span * .7, lt), fill: COP, spacing: 1 }); });
  } else if (k === 'leg') {
    const ex = .5 - .5 * Math.cos(t * 3.4); setPose(A, { y: -.42, hipF: [1.5, 1.5], knee: [lerp(1.5, .1, ex), 1.5], ank: [0, 0], shA: [.25, .25], elb: [.4, .4] });
    fA.material.uniforms.uA.value = lerp(1, .35, smooth(span * .5, span * .8, lt)); spots.forEach((s, i) => { s.visible = i !== 2; const sh = i !== 2 ? lerp(.26, .1, smooth(span * .5, span * .85, lt)) : .26; s.scale.setScalar(sh); });
    spots[2].visible = true; spots[2].scale.setScalar(.26); camOrbit(V3(0, .75, .1), 4.4, .75, .15, 35);
    hud.push(() => { card('12 SEMANAS', 'SOLO UNA PIERNA', null, smooth(.1, .4, lt), 360); const a = smooth(span * .5, span * .6, lt);
      callout(spots[2].getWorldPosition(V3()), 200, 260, 'PIERNA ENTRENADA', 'LA GRASA, IGUAL', a, RED); callout(spots[0].getWorldPosition(V3()), -150, -230, 'BRAZOS Y TRONCO', 'BAJÓ AQUÍ', smooth(span * .62, span * .72, lt), GREEN); });
  } else if (k === 'abs') {
    setPose(A, { shA: [.2, .2], spF: -.05 }); pack.visible = true; fA.material.uniforms.uA.value = lerp(1, .25, smooth(span * .45, span * .7, lt)); packMat.emissiveIntensity = lerp(.3, 1.2, smooth(span * .45, span * .7, lt));
    camOrbit(V3(0, 1.05, 0), lerp(3.8, 3.0, smooth(0, span * .7, lt)), .15, .05, 35);
    hud.push(() => { two('¿PARA QUÉ SIRVEN?', 'ABDOMEN FUERTE', 'PROTEGE TU ESPALDA', smooth(.1, .4, lt), 290, 54); stamp('LA TABLETA YA LA TIENES', W / 2, 1660, smooth(span * .5, span * .56, lt), -.05, GREEN, 46);
      txt('ESTÁ DEBAJO DE LA GRASA', W / 2, 1780, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: COP }); });
  } else if (k === 'fix') {
    const sq = .5 - .5 * Math.cos(t * 3); setPose(A, { y: -lerp(0, .35, sq), hipF: [lerp(0, 1.3, sq), lerp(0, 1.3, sq)], knee: [lerp(0, 2.1, sq), lerp(0, 2.1, sq)], ank: [lerp(0, -.6, sq), lerp(0, -.6, sq)], spF: lerp(0, .5, sq), shF: [1.4, 1.4], elb: [.2, .2] });
    fA.material.uniforms.uA.value = .6; camOrbit(V3(0, .85, 0), 5, .6 - lt * .04, .12, 35);
    hud.push(() => { two(null, '¿CÓMO SE VE', 'LA TABLETA?', smooth(.1, .4, lt), 290, 56); check(true, 'COMER ALGO MENOS DE LO QUE GASTAS', 1380, smooth(span * .1, span * .18, lt), 32);
      check(true, 'FUERZA EN TODO EL CUERPO', 1460, smooth(span * .3, span * .38, lt), 32); check(true, 'DORMIR BIEN', 1540, smooth(span * .48, span * .56, lt), 32);
      txt('LA BARRIGA, LO ÚLTIMO EN IRSE', W / 2, 1660, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .78, lt), fill: COP }); });
  } else if (k === 'you') {
    setPose(A, lie(crunch)); camOrbit(V3(0, .4, -.15), 3.6, 1.3 - lt * .05, .32, 35);
    hud.push(() => { ask('¿CUÁNTOS ABDOMINALES', 'HACES AL DÍA?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { setPose(A, lie(0)); camOrbit(V3(0, .4, -.15), 3.8 + lt * .3, 1.3, .35, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(2.6); coverText('LOS ABDOMINALES', 'NO QUITAN BARRIGA', 'ni un centímetro'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
