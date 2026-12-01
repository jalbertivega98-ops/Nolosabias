// NO LO SABÍAS — «Tu perro mayor y un cachorro nuevo» (perro senior 3D de hocico canoso + cachorro)
// McCoy et al. 2023 (Evolution, Medicine & Public Health, Dog Aging Project, 21.410 perros): la compañía social (incl. vivir con otros perros) se asocia a mejor salud; efecto ≈5× el de los factores económicos.
// McMillan et al. 2024 (Scientific Reports): los perros pequeños de hocico largo, entre los más longevos (mediana 13,3 años).
// Wrubel, Moon-Fanelli, Maranda & Dodman 2011 (JAVMA, Tufts, 38 parejas): el recién llegado empezó el 70 %; detonantes: comida 46 %, atención del dueño 46 %.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, titleHUD, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH, GOLDEN } from '../../perros3d/render/stage.js';
import { buildBody } from '../../perros3d/render/body.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, bars, heart, item } from '../../perros3d/render/extras.js';

const CUTS = ['senior', 'pack', 'five', 'puppy', 'fights', 'why', 'tips', 'growl', 'you'];
// cachorro: cabeza grande, hocico corto, ojos grandes, color crema; a escala 0,58
const PUPB = { ...GOLDEN, snoutLen: .92, eyeR: .22, fur: [.93, .8, .6], furLight: [.99, .95, .88], furDark: [.72, .52, .32], iris: [.3, .15, .06] };
const pup = buildBody(PUPB, { shells: Math.max(5, SH - 1), env: ENV, headScale: 1.9 }); scene.add(pup.root); furLight(pup, V3(.5, .8, .6));
const PS = .58;
function placeP(x, z, ry = 0, y = 0) { place(pup, x, z, ry); pup.root.scale.setScalar(PS); pup.root.position.y = y; pup.root.visible = true; }
function hideP() { pup.root.visible = false; }
// cama del perro mayor
const bed = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x2c4f7c, roughness: .9, envMap: ENV, envMapIntensity: .3 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6.2, 1.5, 16, 48), m); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.25, .8); rim.position.y = 1.0; g.add(rim);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, .8, 48), new THREE.MeshStandardMaterial({ color: 0xd8c3a0, roughness: 1, envMap: ENV, envMapIntensity: .3 })); pad.scale.z = 1.25; pad.position.y = .4; g.add(pad);
  g.visible = false; scene.add(g); return g; })();
// comederos
function makeBowl(col) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, metalness: .5, roughness: .35, envMap: ENV, envMapIntensity: .9 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, .9, 32, 1, true), m); b.position.y = .45; g.add(b);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .2, 32), new THREE.MeshStandardMaterial({ color: 0x6b3d1e, roughness: .9 })); f.position.y = .7; g.add(f); g.visible = false; scene.add(g); return g; }
const BOWLS = [makeBowl(0xe3a372), makeBowl(0x9fd8ff)];

function age(t, a) { // barra de edad 0-14 años con marcador en 10
  if (a <= .01) return; const x0 = 140, x1 = 940, y = 1400; const k = smooth(0, 1.2, t);
  g2.save(); g2.globalAlpha = a; g2.lineCap = 'round'; g2.strokeStyle = 'rgba(255,255,255,.18)'; g2.lineWidth = 18; g2.beginPath(); g2.moveTo(x0, y); g2.lineTo(x1, y); g2.stroke();
  const xx = (v) => lerp(x0, x1, v / 14); const gr = g2.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#8fe0a0'); gr.addColorStop(.7, '#e3a372'); gr.addColorStop(1, '#ff7a5a');
  g2.strokeStyle = gr; g2.lineWidth = 18; g2.beginPath(); g2.moveTo(x0, y); g2.lineTo(lerp(x0, xx(10), k), y); g2.stroke();
  g2.globalAlpha = a * .45 * smooth(1.6, 2.2, t); g2.setLineDash([2, 22]); g2.lineWidth = 18; g2.strokeStyle = '#e3a372'; g2.beginPath(); g2.moveTo(xx(10.6), y); g2.lineTo(xx(13.6), y); g2.stroke(); g2.restore();
  for (const v of [0, 5, 10, 13]) txt(String(v), xx(v), y + 52, 28, { font: 'Montserrat', weight: 800, alpha: a * (v === 13 ? smooth(1.6, 2.2, t) : 1), fill: v === 10 ? COP : '#fff' });
  ring(lerp(x0, xx(10), k), y, 22, COP, a); txt('AÑOS', W / 2, y + 100, 22, { alpha: a * .7, spacing: 6 });
}
function wiggle(t, s = 1) { return Math.sin(t * 7.1) * .25 * s + Math.sin(t * 3.3) * .15 * s; }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0;
  key.intensity = 2.2; bed.visible = false; BOWLS.forEach(b => b.visible = false); pup.root.visible = true; U.uC.value.set(0, 0);
  if (t < TL.senior) {
    // A · el mayor sentado; entra el cachorro trotando y se sienta a su lado
    const lt = t; const w = easeOut(smooth(.4, 2.6, lt)); const sit = easeInOut(smooth(2.5, 3.1, lt));
    place(dog, -3.2, 0, .18); dog.pose({ sit: 1, headYaw: -.5 * smooth(1.2, 2.0, lt), headPitch: .05, ear: .1 + .4 * smooth(1.2, 1.8, lt), tail: { ph: t * 5, amp: .2, up: .1 } });
    if (sit < .01) { placeP(lerp(18, 4.0, w), lerp(3, 1.2, w), -Math.PI / 2 * (1 - smooth(2.0, 2.6, lt)) - .25 * smooth(2.0, 2.6, lt)); pup.pose({ walk: { ph: lt * 13, amp: 1 - smooth(2.2, 2.6, lt) * .7 }, tail: { ph: t * 16, amp: .7, up: .7 }, ear: .5 }); }
    else { placeP(4.0, 1.2, -.25); pup.pose({ sit, tail: { ph: t * 16, amp: .6, up: .5 }, ear: .5, headYaw: .3, headRoll: .2 * Math.sin(t * 2) }); }
    orbit(lerp(.25, .1, lt / 6), 66, 11, 7.5, 0, .5);
    hud.push(() => { question('TU PERRO TIENE 10 AÑOS', '¿Y UN HERMANITO?', smooth(0, .25, t), 280); stamp('¿VIDA… O LÍO?', W / 2, 1560, smooth(3.0, 3.3, lt), -.05, COP, 52); });
  } else if (t < TL.pack) {
    // B · aún tiene cuerda, pero ya es mayor
    const lt = t - TL.senior; hideP(); place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .05 + .05 * Math.sin(lt), ear: .2, tail: { ph: t * 6, amp: .3, up: .1 } });
    orbit(lerp(.55, .35, lt / 8), lerp(50, 44, lt / 8), 12, 9.5, 1);
    hud.push(() => { const a = smooth(0, .3, lt); label('PERRO PEQUEÑO DE 10 AÑOS', W / 2, 250, a, COP, 26); big('AÚN TIENE CUERDA', 330, a, null, 64);
      panel(90, 1240, 900, 340, a * .9); age(lt - .3, a); stamp('PERO YA ES MAYOR', W / 2, 1680, smooth((TL.pack - TL.senior) - 2.0, (TL.pack - TL.senior) - 1.7, lt), -.04, BLUE, 46);
      cite('McMillan et al. · Scientific Reports, 2024', a); });
  } else if (t < TL.five) {
    // C · Dog Aging Project: vivir con otros perros, mejor salud — paseando juntos
    const lt = t - TL.pack; U.uGrid.value = 1; U.uOff.value.set(0, t * 4.5);
    place(dog, -2.6, 0, 0); dog.pose({ walk: { ph: t * 7.5, amp: .8 }, tail: { ph: t * 8, amp: .4, up: .3 }, ear: .3 });
    placeP(3.6, 1.0, 0); pup.pose({ walk: { ph: t * 12, amp: 1 }, tail: { ph: t * 15, amp: .6, up: .6 }, ear: .5, headYaw: -.2 });
    orbit(lerp(.75, .55, lt / 7), 62, 12, 6.5, 0, .5); bg.material.uniforms.uWarm.value = .15;
    hud.push(() => { const a = smooth(0, .3, lt); label('2023 · DOG AGING PROJECT', W / 2, 250, a, COP, 26); big('+21.000 PERROS', 330, smooth(.5, .8, lt), null, 70);
      txt('CON OTROS PERROS', W / 2, 1500, 46, { font: 'Montserrat', weight: 800, alpha: smooth(2.2, 2.5, lt) }); txt('MEJOR SALUD', W / 2, 1575, 62, { font: 'Montserrat', weight: 800, alpha: smooth(2.8, 3.1, lt), fill: GREEN });
      cite('McCoy et al. · Evolution, Medicine & Public Health, 2023', a); });
  } else if (t < TL.puppy) {
    // D · apoyo social ×5 frente al dinero
    const lt = t - TL.five; place(dog, -2.8, 0, .25); dog.pose({ sit: 1, ear: .3, tail: { ph: t * 8, amp: .35, up: .2 }, headYaw: -.3 }); placeP(3.4, 1.2, -.3); pup.pose({ sit: 1, ear: .5, headYaw: .4, tail: { ph: t * 14, amp: .5, up: .4 } });
    orbit(.2, 70, 10, 3.2, 0, .3); expo = .75;
    hud.push(() => { const a = smooth(0, .3, lt); label('PESO EN SU SALUD', W / 2, 250, a, COP, 26); big('×5', 340, smooth(.3, .6, lt), null, 110);
      panel(90, 1230, 900, 470, a); bars(200, 1590, 680, 300, [1, .2], ['APOYO SOCIAL', 'DINERO DE LA FAMILIA'], a, [GREEN, COP], smooth(.3, 1.6, lt) * 2);
      cite('McCoy et al. · Evolution, Medicine & Public Health, 2023', a); });
  } else if (t < TL.fights) {
    // E · el cachorro no es tranquilo; el mayor, con dolor articular
    const lt = t - TL.puppy; const dur = TL.fights - TL.puppy; const pain = smooth(dur * .55, dur * .55 + .5, lt);
    bed.visible = true; bed.position.set(-2.5, 0, -1); bed.rotation.y = .3;
    place(dog, -2.5 + .5 * (1 - pain), -1 + 1 * (1 - pain), .2 * pain + .2 * (1 - pain)); dog.pose({ down: 1, headPitch: .25, ear: -.6 * (1 - pain) - .2 * pain, tail: { ph: 0, amp: 0, up: -.3 } });
    // cachorro: saltos y reverencias de juego alrededor (o tumbado en la cama)
    const hop = Math.abs(Math.sin(lt * 5.2)); const bow = (Math.sin(lt * 1.7) > .3) ? 1 : 0;
    if (pain < .5) { placeP(5.5 + Math.sin(lt * 1.3) * .6, 5.5, -2.0 + Math.sin(lt * 1.3) * .3, 0); pup.pose({ down: .4 + .4 * bow, bow: .6 * bow, tail: { ph: t * 18, amp: .8, up: .7 }, ear: .6, headYaw: .4 + wiggle(t, .6) }); pup.root.position.y = hop * .9 * (1 - bow); }
    else hideP();
    orbit(lerp(.45, .25, lt / dur), 66, 15, 5.5, 0, 1.5); expo = 1 - .15 * pain;
    hud.push(() => { const a = smooth(0, .3, lt) * (1 - pain); question('UN CACHORRO', 'NO ES TRANQUILO', a, 280);
      item(false, 'LE MUERDE LAS OREJAS', 1330, smooth(.8, 1.1, lt) * (1 - pain)); item(false, 'LE SALTA ENCIMA', 1410, smooth(1.6, 1.9, lt) * (1 - pain)); item(false, 'LE QUITA LA CAMA', 1490, smooth(2.4, 2.7, lt) * (1 - pain));
      if (pain > .01) { question('Y A ESA EDAD…', 'DOLOR ARTICULAR', pain, 280); for (const b of ['RHu', 'RFl', 'LFl']) { const s = project(wp(dog.bone[b])); for (let i = 0; i < 2; i++) { const u = fract(t * 1.1 + i / 2); ring(s.x, s.y, 20 + u * 90, RED, pain * (1 - u)); } glow(s.x, s.y, 70, 'rgba(255,90,70,.8)', pain * .6); }
        stamp('AUNQUE NO SE NOTE', W / 2, 1560, smooth(dur * .55 + 1.4, dur * .55 + 1.7, lt), -.04, RED, 46); } });
  } else if (t < TL.why) {
    // F · peleas: empieza el recién llegado (70 %)
    const lt = t - TL.fights; const st = smooth(.4, 1.2, lt);
    place(dog, -8.5, 0, Math.PI / 2 * .85); dog.pose({ crouch: .25 * st, headPitch: .15 * st, ear: -.5 * st, tail: { ph: 0, amp: 0, up: .5 * st, stiff: 1 } });
    placeP(5.0, 0, -Math.PI / 2 * .85); pup.pose({ crouch: .3 * st, bow: .2 * st, ear: -.3 * st, tail: { ph: 0, amp: 0, up: .6 * st, stiff: 1 } });
    orbit(.75, 66, 11, 7, 0, -1.5); expo = .8; key.intensity = 1.7;
    hud.push(() => { const a = smooth(0, .3, lt); label('TUFTS · 38 PAREJAS QUE SE PELEABAN', W / 2, 250, a, COP, 24); big('70 %', 350, smooth(2.4, 2.7, lt), null, 130);
      txt('EMPEZABA EL RECIÉN LLEGADO', W / 2, 455, 40, { font: 'Montserrat', weight: 800, alpha: smooth(2.8, 3.1, lt), fill: '#fff' });
      const s = project(V3(5.0, 3.2, 0)); ring(s.x, s.y, 120, RED, smooth(2.8, 3.1, lt) * (.6 + .4 * Math.sin(t * 6)));
      cite('Wrubel, Moon-Fanelli, Maranda & Dodman · JAVMA, 2011', a); });
  } else if (t < TL.tips) {
    // G · por qué: comida y tu atención (46 % cada una)
    const lt = t - TL.why; BOWLS[0].visible = true; BOWLS[0].position.set(-.5, 0, 4.5);
    place(dog, -8.0, .5, Math.PI / 2 * .7); dog.pose({ crouch: .2, headPitch: .3, ear: -.5, tail: { ph: 0, amp: 0, up: .4, stiff: 1 } });
    placeP(5.0, .8, -Math.PI / 2 * .7); pup.pose({ crouch: .2, headPitch: .3, ear: -.2, tail: { ph: 0, amp: 0, up: .5, stiff: 1 } });
    orbit(lerp(.6, .75, lt / 5), 72, 9, 1.5, 1, -1.5); expo = .75;
    hud.push(() => { const a = smooth(0, .3, lt); question('¿POR QUÉ', 'SE PELEABAN?', a, 280);
      panel(90, 1230, 900, 470, a); bars(200, 1590, 680, 300, [.46, .46], ['COMIDA · 46 %', 'TU ATENCIÓN · 46 %'], a, [COP, BLUE], smooth(.6, 2.2, lt) * 2);
      cite('Wrubel et al. · JAVMA, 2011', a); });
  } else if (t < TL.growl) {
    // H · cómo presentarlos
    const lt = t - TL.tips; const dur = TL.growl - TL.tips; const walkK = 1 - smooth(dur * .5, dur * .5 + .6, lt);
    if (walkK > .01) { U.uGrid.value = 1; U.uOff.value.set(0, t * 4.5); place(dog, -3, 0, 0); dog.pose({ walk: { ph: t * 7.5, amp: .8 }, tail: { ph: t * 8, amp: .3, up: .3 }, ear: .3 }); placeP(3.6, 1, 0); pup.pose({ walk: { ph: t * 12, amp: 1 }, tail: { ph: t * 14, amp: .5, up: .5 }, ear: .5 }); }
    else { BOWLS[0].visible = BOWLS[1].visible = true; BOWLS[0].position.set(-3.2, 0, 4.2); BOWLS[1].position.set(9.5, 0, 3.5);
      place(dog, -3.2, -.2, 0); dog.pose({ sit: 1, headPitch: .45, ear: .2, tail: { ph: t * 8, amp: .3, up: .2 } }); placeP(9.5, -1.2, -.1); pup.pose({ sit: 1, headPitch: .5, ear: .5, tail: { ph: t * 14, amp: .5, up: .4 } }); }
    orbit(walkK > .01 ? .6 : .12, walkK > .01 ? 64 : 70, 12, walkK > .01 ? 4.0 : 3.5, 0, walkK > .01 ? .3 : 3); bg.material.uniforms.uWarm.value = .15;
    hud.push(() => { const a = smooth(0, .3, lt); label('SI LO TRAES…', W / 2, 250, a, COP, 28);
      item(true, 'TERRENO NEUTRO, PASEANDO', 1480, smooth(.6, .9, lt)); item(true, 'AL MAYOR, TODO PRIMERO', 1560, smooth(dur * .3, dur * .3 + .3, lt));
      item(true, 'COMEDEROS SEPARADOS', 1640, smooth(dur * .62, dur * .62 + .3, lt)); item(true, 'UN RINCÓN SOLO PARA ÉL', 1720, smooth(dur * .8, dur * .8 + .3, lt));
      txt('SALUDO · CORREA · COMIDA', W / 2, 340, 44, { font: 'Montserrat', weight: 800, alpha: smooth(dur * .3 + .3, dur * .3 + .6, lt), fill: copperGrad(160, 920, 340, .5) }); });
  } else if (t < TL.you) {
    // I · gruñido = límites; señales de que lo pasa mal
    const lt = t - TL.growl; const dur = TL.you - TL.growl; const bad = smooth(dur * .42, dur * .42 + .5, lt);
    if (bad < .5) { place(dog, -7.5, 0, Math.PI / 2 * .6); dog.pose({ headPitch: .1, ear: -.3, tail: { ph: 0, amp: 0, up: .3, stiff: 1 }, crouch: .1 }); const back = smooth(.6, 1.6, lt);
      placeP(lerp(3.0, 6.5, back), .4, -Math.PI / 2 * .6); pup.pose({ bow: .5 * (1 - back), down: .3, ear: -.4 * back + .4 * (1 - back), tail: { ph: t * 10, amp: .3, up: .1 } }); orbit(.7, 64, 11, 6.5, 0, -1); }
    else { bed.visible = true; bed.position.set(0, 0, -4); bed.rotation.y = 0; place(dog, 0, -4.2, .2); dog.pose({ down: 1, headPitch: .55, ear: -.9, tail: { ph: 0, amp: 0, up: -.5 } }); hideP(); orbit(.5, 46, 10, 3, -3); expo = .7; key.intensity = 1.3; }
    hud.push(() => { const a = smooth(0, .3, lt) * (1 - bad); question('SI LE GRUÑE…', 'NO LE RIÑAS', a, 280); stamp('LE PONE LÍMITES', W / 2, 1540, smooth(1.4, 1.7, lt) * (1 - bad), -.04, GREEN, 48);
      if (bad > .01) { question('PERO SI…', 'LO PASA MAL', bad, 280); item(false, 'SE ESCONDE', 1330, smooth(dur * .42 + .4, dur * .42 + .7, lt), RED); item(false, 'DEJA DE COMER', 1410, smooth(dur * .42 + 1.0, dur * .42 + 1.3, lt), RED); item(false, 'DEJA DE JUGAR', 1490, smooth(dur * .42 + 1.6, dur * .42 + 1.9, lt), RED); } });
  } else if (t < TL.brand) {
    // J · juntos en la cama
    const lt = t - TL.you; bed.visible = true; bed.position.set(.5, 0, -1); bed.rotation.y = .2; bg.material.uniforms.uWarm.value = .35;
    place(dog, -1.2, -1.5, .5); dog.pose({ down: 1, headPitch: .2, ear: .2, tail: { ph: t * 5, amp: .25, up: 0 } }); placeP(2.6, -.2, -.4); pup.pose({ down: 1, headPitch: .1, headYaw: .3, ear: .3, tail: { ph: t * 8, amp: .3, up: 0 } });
    orbit(lerp(.35, .2, lt / 4), 44, 16, 4, -1, .5);
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿TU PERRO TIENE', 'UN HERMANITO?', a, 280); txt('¿CÓMO SE LLEVAN? CUÉNTANOSLO ↓', W / 2, 1560, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.2, 1.6, lt), fill: COP, spacing: 2 });
      for (let i = 0; i < 4; i++) { const u = fract(t * .35 + i / 4); heart(300 + i * 160, 1150 - u * 250, .8, a * Math.sin(u * Math.PI) * .8); } });
  } else {
    const lt = t - TL.brand; bed.visible = true; bed.position.set(.5, 0, -1); bed.rotation.y = .2; place(dog, -1.2, -1.5, .5); dog.pose({ down: 1, headPitch: .25, ear: .2 }); placeP(2.6, -.2, -.4); pup.pose({ down: 1, headPitch: .2, ear: .3 });
    orbit(.2 + lt * .03, 44 + lt * 2, 16, 4, -1, .5); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3);
  }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(TL.you + 1.5); coverText('TU PERRO MAYOR', 'Y UN CACHORRO', '¿Le alegrará la vida o se la complicará?'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
