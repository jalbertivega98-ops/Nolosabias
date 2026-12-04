// NO LO SABÍAS — «Los calambres no son por falta de potasio»
// Schwellnus et al. 2011 (Br J Sports Med): 210 triatletas Ironman; los que tuvieron calambres no estaban más deshidratados ni con menos electrolitos; sí habían corrido más rápido de lo previsto.
// Teoría neuromuscular (control alterado por fatiga). Miller et al. 2010 (Med Sci Sports Exerc): el jugo de pepinillo acortó calambres provocados (~85 s), antes de absorberse: reflejo orofaríngeo.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, COP, RED, GREEN, BLUE } from '../../lib/b4.js';

const KEYS = ['hook', 'iron', 'nerve', 'pickle', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .02, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const M = makeMannequin(); scene.add(M); const J = M.userData.J;
// gemelo en rayos X (pierna derecha)
const calfMat = xray([2.0, .45, .3]); const calf = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .14, 8, 16), calfMat); calf.position.set(0, -.16, -.03); J.rKnee.add(calf);
const nerveMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.7, .4), transparent: true });
const nerve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.01, .1, -.04), V3(.02, -.05, -.07), V3(0, -.2, -.07), V3(-.01, -.32, -.05)]), 40, .006, 6), nerveMat); J.rKnee.add(nerve);
// plátano
const banana = new THREE.Group(); { const c = new THREE.CatmullRomCurve3([V3(-.35, .1, 0), V3(-.15, -.04, 0), V3(.15, -.04, 0), V3(.35, .1, 0)]); const g = new THREE.TubeGeometry(c, 40, .07, 16); const p = g.attributes.position;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2d04a, roughness: .55 })); banana.add(m); const tip = new THREE.Mesh(new THREE.CylinderGeometry(.02, .03, .08, 8), new THREE.MeshStandardMaterial({ color: 0x5a4020 })); tip.position.set(.38, .13, 0); tip.rotation.z = -.8; banana.add(tip); }
scene.add(banana);
// bote de pepinillos
const jar = new THREE.Group(); { const gl = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .5, 40), new THREE.MeshPhysicalMaterial({ color: 0xbfe8b0, roughness: .05, transmission: .8, transparent: true, opacity: .45 })); jar.add(gl);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .4, 40), new THREE.MeshStandardMaterial({ color: 0x9ac24a, transparent: true, opacity: .55, emissive: 0x2a4010 })); liq.position.y = -.04; jar.add(liq);
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .2, 6, 12), new THREE.MeshStandardMaterial({ color: 0x4a7a20, roughness: .7 })); p.position.set(Math.cos(i * 1.3) * .1, -.04, Math.sin(i * 1.3) * .1); p.rotation.z = .2 * Math.sin(i * 3); jar.add(p); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .06, 40), new THREE.MeshStandardMaterial({ color: 0xc8402a, metalness: .5, roughness: .4 })); lid.position.y = .28; jar.add(lid); }
scene.add(jar); const bench = new THREE.Mesh(new THREE.BoxGeometry(.55, .5, .45), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: .7 })); bench.position.set(0, .25, -.08); scene.add(bench); const jl = new THREE.PointLight(0xfff0d0, 3, 4, 1.5); jl.position.set(.6, 1.8, 1.2); scene.add(jl);
const cramp = (k) => ({ y: -.42 * k, hipF: [1.5 * k, 1.5 * k], knee: [1.5 * k, lerp(1.5, .1, k) * k], ank: [0, -.6 * k], spF: .35 * k, shF: [.6 * k, 1.1 * k], elb: [.4, .2 * k], hdF: .25 * k, jaw: .1 * k });
const stretch = { y: -.42, hipF: [1.5, 1.5], knee: [1.5, .05], ank: [0, .5], spF: .55, shF: [.6, 1.3], elb: [.4, .05], hdF: .2 };

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  banana.visible = jar.visible = false; bench.visible = false; calf.visible = nerve.visible = false; M.visible = true; calf.scale.set(1, 1, 1); calfMat.uniforms.uA.value = 1;
  if (k === 'hook') {
    M.visible = false; banana.visible = true; banana.position.set(0, 1.1, 0); banana.rotation.set(.35, .6 * Math.sin(t * .9), .1); camOrbit(V3(0, 1.05, 0), lerp(3.4, 3.0, lt / span), 0, .1, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('FALTA DE POTASIO', 300, smooth(0, .2, t), smooth(1.2, 1.7, lt)); stamp('EL PLÁTANO NO LOS ARREGLA', W / 2, 1520, smooth(2.2, 2.5, lt), -.05, RED, 44); });
  } else if (k === 'iron') {
    setPose(M, gait(t * 1.4, 1)); camOrbit(V3(0, .95, 0), 5.4, .8 + lt * .04, .1, 35);
    hud.push(() => { card('2011 · SUDÁFRICA', '+200 TRIATLETAS IRONMAN', null, smooth(.1, .4, lt), 360); const a = smooth(span * .45, span * .55, lt); txt('CON CALAMBRES VS SIN CALAMBRES', W / 2, 1330, 28, { spacing: 3, alpha: a, fill: COP });
      hbars([['SALES EN SANGRE', .7, BLUE, 'IGUAL'], ['HIDRATACIÓN', .74, BLUE, 'IGUAL']], 1450, a, smooth(span * .5, span * .8, lt), 130); });
  } else if (k === 'nerve') {
    const c = smooth(span * .35, span * .5, lt); bench.visible = c > .05; setPose(M, cramp(c)); calf.visible = nerve.visible = true; calf.scale.set(1 + .3 * c, 1 - .2 * c, 1 + .3 * c); calfMat.uniforms.uCol.value.setRGB(2, lerp(.8, .3, c), .3);
    nerveMat.opacity = c > 0 ? .5 + .5 * Math.sin(t * 40) : .8; camOrbit(V3(0, lerp(.95, .55, c), lerp(0, .25, c)), lerp(5.2, 4.0, c), 1.1, lerp(.1, .3, c), 35);
    hud.push(() => { two(null, '¿QUÉ TENÍAN?', 'HABÍAN IDO MÁS RÁPIDO', smooth(.1, .4, lt), 290, 54); callout(calf.getWorldPosition(V3()), 120, 330, 'MÚSCULO CANSADO', 'PIERDE EL CONTROL', smooth(span * .4, span * .5, lt), RED);
      // interruptor atascado
      const a = smooth(span * .6, span * .7, lt); if (a > .01) { g2.save(); g2.globalAlpha = a; g2.translate(W / 2 + 230, 1640); g2.fillStyle = 'rgba(8,14,26,.9)'; g2.strokeStyle = COP; g2.lineWidth = 4; g2.beginPath(); g2.roundRect(-70, -110, 140, 220, 24); g2.fill(); g2.stroke();
        g2.fillStyle = RED; g2.shadowColor = RED; g2.shadowBlur = 20; g2.beginPath(); g2.roundRect(-40, -80 + 4 * Math.sin(t * 30), 80, 90, 16); g2.fill(); g2.restore(); txt('ON', W / 2 + 230, 1605, 30, { font: 'Montserrat', weight: 800, alpha: a, fill: '#05070c', shadow: 0 });
        txt('INTERRUPTOR', W / 2 - 120, 1610, 40, { font: 'Montserrat', weight: 800, alpha: a }); txt('ATASCADO', W / 2 - 120, 1670, 40, { font: 'Montserrat', weight: 800, alpha: a, fill: RED }); } });
  } else if (k === 'pickle') {
    M.visible = false; jar.visible = true; jar.position.set(0, 1.0, 0); jar.rotation.y = t * .5; camOrbit(V3(0, 1.0, 0), lerp(2.6, 2.2, lt / span), .2, .15, 35);
    hud.push(() => { two('LO MÁS RARO', 'EL JUGO DE PEPINILLOS', 'LO CORTA', smooth(.1, .4, lt), 290, 54); const a = smooth(span * .22, span * .3, lt);
      const s = Math.min(85, Math.floor(85 * smooth(span * .25, span * .55, lt))); txt('≈ ' + s + ' S', W / 2, 1450, 110, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(200, 880, 1450, .5) });
      txt('ANTES DE LLEGAR A LA SANGRE', W / 2, 1560, 38, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .62, lt) }); txt('UN REFLEJO DESDE LA BOCA', W / 2, 1640, 38, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .82, lt), fill: GREEN }); });
  } else if (k === 'fix') {
    const s = smooth(0, span * .3, lt) * (1 - smooth(span * .5, span * .6, lt)); bench.visible = s > .01; setPose(M, s > .01 ? mixPose(cramp(0), stretch, s) : gait(t * 1.3, .8)); calf.visible = s > .2; calfMat.uniforms.uA.value = .6;
    camOrbit(V3(0, .8, 0), 5, 1.0 - lt * .04, .12, 35);
    hud.push(() => { two(null, '¿QUÉ FUNCIONA?', null, smooth(.1, .3, lt), 290, 60); check(true, 'ESTIRAR SUAVE EL MÚSCULO', 1420, smooth(span * .1, span * .2, lt)); check(true, 'ENTRENAR A RITMO DE CARRERA', 1500, smooth(span * .45, span * .55, lt));
      txt('EL PLÁTANO, MEJOR DE POSTRE', W / 2, 1640, 42, { font: 'Montserrat', weight: 800, alpha: smooth(span * .75, span * .85, lt), fill: '#f2d04a' }); });
  } else if (k === 'you') {
    setPose(M, cramp(1)); calf.visible = true; bench.visible = true; camOrbit(V3(0, .55, .25), 4.2, 1.1 - lt * .05, .3, 35);
    hud.push(() => { ask('¿DÓNDE TE DAN', 'A TI LOS CALAMBRES?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { setPose(M, gait(t * .6, 0)); camOrbit(V3(0, .95, 0), 5.6 + lt * .3, .9, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(2.6); coverText('LOS CALAMBRES', 'NO SON POTASIO', 'y el plátano no los arregla'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
