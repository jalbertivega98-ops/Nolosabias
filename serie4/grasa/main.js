// NO LO SABÍAS — «La grasa sale por la boca»
// Meerman y Brown (UNSW Sídney), BMJ 2014: oxidar 10 kg de grasa humana requiere 29 kg de O2 y produce 28 kg de CO2 y 11 kg de H2O;
// de la masa de grasa, 8,4 kg salen como CO2 (pulmones) y 1,6 kg como agua (orina, sudor, aliento, lágrimas…).
// El sudor es agua para refrigerar; el peso perdido sudando se recupera al beber. Hiperventilar no oxida más grasa: provoca mareo (hipocapnia).
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, rng, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, bigStat, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene);
const stage = makeStage(3); scene.add(stage);
const man = makeMannequin(); scene.add(man); const J = man.userData.J;
const lungs = new THREE.Group(); J.chest.add(lungs); const lungMat = xray([.5, .9, 1.8]);
for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), lungMat); l.scale.set(.075, .14, .07); l.position.set(s * .08, -.12, .01); lungs.add(l); }
const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), xray([1.8, 1.4, .3])); belly.scale.set(.15, .1, .1); belly.position.set(0, .1, .03); J.spine.add(belly);
// faja de plástico
const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.2, .19, .26, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: .35, roughness: .1, side: THREE.DoubleSide })); wrap.scale.z = .66; wrap.position.y = .17; J.spine.add(wrap);
// bloque de grasa (10 kg) en el laboratorio
const lab = new THREE.Group(); lab.position.set(40, 0, 0); scene.add(lab); const labStage = makeStage(2); lab.add(labStage);
const fat = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), new THREE.MeshPhysicalMaterial({ color: 0xffd36a, roughness: .35, transmission: .3, thickness: .5, emissive: 0x7a4a08, emissiveIntensity: .35 })); fat.position.y = .9; lab.add(fat);
const PS = new Particles(12000, { size: .06, seed: 9 }); scene.add(PS.obj);
const CO2 = [.55, .75, 1.2], H2O = [.3, .75, 1.9], FAT = [1.8, 1.3, .35];
const mouth = () => J.head.localToWorld(V3(0, .04, .12));

function breathe(t, rate = .25, depth = 1) { const b = .5 + .5 * Math.sin(t * Math.PI * 2 * rate); lungs.scale.setScalar(1 + b * .25 * depth); return b; }
function exhale(t, n, rate, gain = 1) { const m = mouth(); const dir = J.head.localToWorld(V3(0, -.05, 1)).sub(J.head.localToWorld(V3())).normalize();
  for (let i = 0; i < n; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + t * rate); const sp = .9 + s[q + 1] * .6;
    const p = m.clone().addScaledVector(dir, age * sp).add(V3((s[q + 2] - .5) * age * .7, age * .25 + (s[q + 3] - .5) * age * .5, (s[q + 1] - .5) * age * .4)); const f = (1 - age) * gain; PS.push(p.x, p.y, p.z, CO2[0] * f, CO2[1] * f, CO2[2] * f); } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1;
  for (const c of ['sweat', 'where', 'co2', 'water', 'breath', 'trick', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  man.visible = stage.visible = true; lab.visible = false; wrap.visible = false; lungs.visible = false; belly.visible = false; man.position.set(0, 0, 0);
  setPose(man, {}); PS.begin(); PS.mat.size = .05; const hud = [];

  if (t < TL.sweat) { // gancho: sale por la boca
    setPose(man, { hdF: -.08, shA: [.1, .1] }); lungs.visible = true; belly.visible = true; belly.material.uniforms.uA.value = 1 - smooth(.5, 3, t) * .6; belly.scale.set(.15 - smooth(.5, 3.5, t) * .04, .1, .1);
    breathe(t, .35); exhale(t, 2500, .6, smooth(.3, 1, t) * 1.3); PS.mat.size = .05;
    camOrbit(V3(0, 1.55, 0), lerp(1.6, 2.2, smooth(0, 3.5, t)), .9, .05, 35); fade = 1 - smooth(0, .25, t); bloomS = .8;
    hud.push(() => { mythCross('CON EL SUDOR', 300, smooth(0, .2, t), smooth(1.2, 1.8, t)); two(null, 'LA GRASA SALE', 'POR LA BOCA', smooth(2.3, 2.6, t), 1420, 64); });
  } else if (t < TL.where) { // sudar = agua
    const lt = t - TL.sweat, span = TL.where - TL.sweat; setPose(man, gait(lt * .9, .7)); wrap.visible = lt > span * .55;
    for (let i = 0; i < 260; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + lt * .7); const bone = [J.chest, J.head, J.spine, J.lSh, J.rSh][i % 5]; const p = bone.localToWorld(V3((s[q + 1] - .5) * .25, .1 - age * .5, .12)); PS.push(p.x, p.y, p.z, H2O[0], H2O[1], H2O[2]); }
    PS.mat.size = .035; camOrbit(V3(0, 1.1, 0), 4.6, .4 + lt * .05, .1, 35);
    hud.push(() => { two(null, 'SUDAR ES SOLO AGUA', 'PARA REFRIGERARTE', win(lt, .1, span * .3), 300); two(null, 'LO PIERDES SUDANDO…', '…Y LO RECUPERAS BEBIENDO', win(lt, span * .3, span * .58), 300, 44);
      mythCross('FAJAS Y PLÁSTICOS', 300, smooth(span * .58, span * .62, lt), smooth(span * .75, span * .9, lt)); stamp('NO QUEMAN NADA', W / 2, 1500, smooth(span * .82, span * .9, lt), -.06, '#ff5a40', 70); });
  } else if (t < TL.co2) { // la cuenta, átomo a átomo
    const lt = t - TL.where; man.visible = stage.visible = false; lab.visible = true; fat.visible = true; fat.rotation.y = lt * .3; fat.scale.setScalar(1);
    camOrbit(V3(40, .9, 0), lerp(5, 4, smooth(0, 5, lt)), .5 + lt * .05, .2, 35);
    hud.push(() => { two(null, '¿ADÓNDE VA', 'LA GRASA?', win(lt, .05, 2.4), 300); card('2014 · SÍDNEY', 'LA CUENTA, ÁTOMO A ÁTOMO', 'Meerman y Brown · British Medical Journal', smooth(2.4, 2.8, lt), 1470);
      counter('GRASA', '10', 'kg', 300, smooth(2.8, 3.2, lt) * (1 - smooth(TL.co2 - TL.where - .3, TL.co2 - TL.where, lt)), 110); });
  } else if (t < TL.water) { // 8,4 kg salen como CO2
    const lt = t - TL.co2, span = TL.water - TL.co2; lab.visible = true; man.visible = stage.visible = false; const k = smooth(.8, span * .8, lt); fat.scale.setScalar(Math.max(.001, 1 - k * .84));
    fat.rotation.y = lt * .3;
    for (let i = 0; i < 6000; i++) { const s = PS.seed, q = i * 4; if (s[q + 3] > k) continue; const age = fract(s[q] + lt * .35); const a = s[q + 1] * 6.28;
      PS.push(40 + Math.cos(a) * (.4 + age * 1.6), .9 + age * 4.2, Math.sin(a) * (.4 + age * 1.6), CO2[0] * (1 - age), CO2[1] * (1 - age), CO2[2] * (1 - age)); }
    // oxígeno que entra
    for (let i = 0; i < 1200; i++) { const s = PS.seed, q = (7000 + i) * 4; const age = fract(s[q] + lt * .5); const a = s[q + 1] * 6.28, r = lerp(3, .5, age); PS.push(40 + Math.cos(a) * r, .9 + (s[q + 2] - .5) * 2 * (1 - age), Math.sin(a) * r, .9 * smooth(0, 1, lt), .3, .3); }
    PS.mat.size = .08; camOrbit(V3(40, 1.6, 0), 6.2, .5 + lt * .05, .15, 35); bloomS = .7;
    hud.push(() => { two(null, 'LA ROMPE', 'CON OXÍGENO', win(lt, .05, 1.4), 300); counter('DIÓXIDO DE CARBONO', (8.4 * smooth(1.2, span * .8, lt)).toFixed(1).replace('.', ','), 'kg', 330, smooth(1.2, 1.5, lt), 120);
      txt('SALEN AL RESPIRAR', W / 2, 1500, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt) }); txt('CO₂ ↑', 1, 1, 1, { alpha: 0 }); });
  } else if (t < TL.breath) { // 1,6 kg como agua
    const lt = t - TL.water, span = TL.breath - TL.water; lab.visible = true; man.visible = stage.visible = false; const k = smooth(.3, span * .7, lt); fat.scale.setScalar(Math.max(.001, .16 * (1 - k))); fat.rotation.y = lt * .3;
    for (let i = 0; i < 1500; i++) { const s = PS.seed, q = i * 4; if (s[q + 3] > k) continue; const age = fract(s[q] + lt * .5); const a = s[q + 1] * 6.28; const r = .3 + s[q + 2] * 1.3;
      PS.push(40 + Math.cos(a) * r, .9 - age * .9 + .1, Math.sin(a) * r, H2O[0], H2O[1], H2O[2]); }
    PS.mat.size = .07; camOrbit(V3(40, .9, 0), 4.8, .7 + lt * .05, .25, 35);
    hud.push(() => { counter('AGUA', (1.6 * k).toFixed(1).replace('.', ','), 'kg', 330, smooth(.1, .4, lt), 120); ['SUDOR', 'ORINA', 'LÁGRIMAS'].forEach((s, i) => txt(s, W / 2, 1360 + i * 80, 50, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.35 + i * .15), span * (.35 + i * .15) + .25, lt), fill: '#7fd4ff' })); });
  } else if (t < TL.trick) { // literalmente, con el aire
    const lt = t - TL.breath; setPose(man, { hdF: -.05 }); lungs.visible = true; breathe(lt, .4); exhale(t, 3000, .55, 1.4); PS.mat.size = .06;
    camOrbit(V3(0, 1.5, 0), 2.0, .8 + lt * .06, .05, 35); bloomS = .8;
    hud.push(() => { two(null, 'LITERALMENTE', 'CON EL AIRE QUE EXPULSAS', smooth(.2, .5, lt), 1440, 46); const a = smooth(.3, .6, lt); bigStat('DE TU GRASA', '84 %', 360, a); });
  } else if (t < TL.you) { // respirar rápido no funciona
    const lt = t - TL.trick, span = TL.you - TL.trick; const fast = lt < span * .42;
    setPose(man, fast ? { hdF: .1 + Math.sin(lt * 6) * .05, spS: Math.sin(lt * 2.3) * .08, shA: [.2, .2] } : gait(lt * 1.1, .9)); lungs.visible = true; breathe(lt, fast ? 1.6 : .9);
    exhale(t, fast ? 2500 : 1800, fast ? 1.6 : .9, 1.1); PS.mat.size = .05; if (fast) camera.rotation.z = 0;
    camOrbit(V3(0, 1.3, 0), fast ? 2.6 : 4.6, (fast ? .8 : .3) + lt * .05, .08, 35); if (fast) { camera.up.set(Math.sin(lt * 2) * .06, 1, 0); }
    hud.push(() => { two(null, '¿Y RESPIRAR RÁPIDO', 'PARA ADELGAZAR?', win(lt, .05, span * .22), 300); stamp('NO FUNCIONA', W / 2, 330, win(lt, span * .22, span * .42), -.06, '#ff5a40', 80);
      txt('solo te mareas', W / 2, 1500, 40, { weight: 300, alpha: win(lt, span * .26, span * .42) });
      two(null, 'QUEMAS GRASA', 'CUANDO GASTAS ENERGÍA', win(lt, span * .44, span * .7), 300, 46); two('RESPIRAR FUERTE ES', 'LA CONSECUENCIA', 'NO LA CAUSA', smooth(span * .72, span * .78, lt), 330, 50); });
  } else if (t < TL.brand) { const lt = t - TL.you; setPose(man, { hdF: -.05, shF: [.0, .3], elb: [.15, 1.9] }); lungs.visible = true; breathe(lt, .3); exhale(t, 1500, .5, .8);
    camOrbit(V3(0, 1.2, 0), 4, -.3 + lt * .05, .1, 35);
    hud.push(() => { two(null, '¿SABÍAS ADÓNDE', 'IBA LA GRASA?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; camOrbit(V3(0, 1, 0), 6 + lt * .3, .5, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(1.6); coverText('LA GRASA', 'SALE POR LA BOCA', 'y no con el sudor'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
