// NO LO SABÍAS — «Tu perro casi no ve la pelota roja» (perros 3D)
// Neitz, Geist y Jacobs 1989 (Vis Neurosci): visión dicromática (conos S ≈ 429 nm y L ≈ 555 nm); rojo y verde se confunden.
// Miller y Murphy 1995 (JAVMA): agudeza ≈ 20/75 (lo que tú ves a 22 m, él a ~6 m); tapetum lucidum; gran sensibilidad al movimiento.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, ENV } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, makeBall } from '../../perros3d/render/extras.js';

const CUTS = ['cones', 'ball', 'blue', 'night', 'motion', 'you', 'brand'];
const grassM = new THREE.MeshStandardMaterial({ color: 0x3c8a32, roughness: 1, envMap: ENV, envMapIntensity: .25 });
const grass = new THREE.Mesh(new THREE.CircleGeometry(22, 64), grassM); grass.rotation.x = -Math.PI / 2; grass.position.y = .03; scene.add(grass);
const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(.08, .9, 4), grassM, 1400); { const m = new THREE.Matrix4(); for (let i = 0; i < 1400; i++) { const r = 21 * Math.sqrt(Math.random()), a = Math.random() * TAU; const s = .6 + Math.random() * .8;
  m.makeRotationFromEuler(new THREE.Euler((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5)); m.scale(V3(s, s, s)); m.setPosition(Math.cos(a) * r, .4 * s, Math.sin(a) * r); blades.setMatrixAt(i, m); } } scene.add(blades);
const ball = makeBall(0xd8261c, .95); const ballM = ball.children[0].material;
const C = (h) => new THREE.Color(h);
const HUMAN = { grass: C(0x3c8a32), red: C(0xd8261c) }, DOGV = { grass: C(0x7a7446), red: C(0x7f7238) };
function dogVision(k) { grassM.color.copy(HUMAN.grass).lerp(DOGV.grass, k); ballM.color.copy(HUMAN.red).lerp(DOGV.red, k); ballM.emissive.copy(ballM.color); }
function spectrum(x, y, w, h, a, dogv, lt) { if (a <= .01) return; const gr = g2.createLinearGradient(x, 0, x + w, 0);
  const stops = dogv ? [[0, '#3a3aa8'], [.25, '#7a8ad8'], [.42, '#c8c8c0'], [.6, '#c8b870'], [.8, '#a89848'], [1, '#6a6038']] : [[0, '#6a2ad8'], [.2, '#2a5aff'], [.38, '#2ac8e8'], [.52, '#3ad24a'], [.68, '#f0e02a'], [.82, '#ff8a1a'], [1, '#e8221a']];
  for (const [o, c] of stops) gr.addColorStop(o, c); g2.save(); g2.globalAlpha = a; g2.fillStyle = gr; g2.beginPath(); g2.roundRect(x, y, w * smooth(0, .8, lt), h, 14); g2.fill(); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0;
  key.intensity = 2.2; U.uC.value.set(0, 0); dogVision(0); ball.visible = true; ball.position.set(5, .95, 6); ballM.emissiveIntensity = .08; grass.visible = blades.visible = true;
  if (t < TL.cones) { // gancho: no ve en B/N, pero la pelota roja casi no la ve
    const lt = t; place(dog, -3, -2, .5); dog.pose({ sit: 1, headPitch: .25, headYaw: .35, ear: .4, tail: { ph: t * 9, amp: .5, up: .4 } }); dogVision(smooth(2.6, 3.6, lt));
    orbit(lerp(.7, .55, lt / 5), lerp(56, 50, lt / 5), 13, 7, 2, 1);
    hud.push(() => { question('TU PERRO NO VE', 'EN BLANCO Y NEGRO', smooth(0, .2, t) * (1 - smooth(2.2, 2.5, t)), 280); question('PERO ESTA PELOTA…', 'CASI NO LA VE', smooth(2.5, 2.8, t), 280);
      const s = project(ball.position); ring(s.x, s.y, 70 + 8 * Math.sin(t * 6), RED, smooth(1.2, 1.5, t) * (1 - smooth(3.4, 3.8, t))); label('ASÍ LA VE ÉL', W / 2, 1560, smooth(3.2, 3.5, lt), COP, 28); });
  } else if (t < TL.ball) { // conos: tú 3, él 2
    const lt = t - TL.cones; place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .05, ear: .3, tail: { ph: t * 6, amp: .3, up: .2 } }); ball.visible = false; orbit(lerp(.4, .25, lt / 8), 36, 11, 10, 0, 0); expo = .85;
    hud.push(() => { const a = smooth(0, .3, lt); panel(90, 1150, 900, 560, a * .92); label('TÚ · 3 TIPOS DE CONO', W / 2, 1220, a, '#fff', 26); spectrum(150, 1250, 780, 90, a, false, lt);
      label('ÉL · 2 TIPOS DE CONO', W / 2, 1430, smooth(1.2, 1.5, lt), COP, 26); spectrum(150, 1460, 780, 90, smooth(1.2, 1.5, lt), true, lt - 1.2);
      txt('ROJO Y VERDE → MARRÓN GRISÁCEO', W / 2, 1640, 34, { font: 'Montserrat', weight: 800, alpha: smooth(4, 4.4, lt), fill: COP }); question('VE AZULES', 'Y AMARILLOS', smooth(2.2, 2.5, lt), 280); cite('Neitz, Geist y Jacobs · Visual Neuroscience, 1989', a); });
  } else if (t < TL.blue) { // la pelota roja en el césped: casi invisible, la encuentra con el olfato
    const lt = t - TL.ball, span = TL.blue - TL.ball; const k = smooth(.3, 1.2, lt); dogVision(k); const w = smooth(span * .35, span * .9, lt);
    place(dog, lerp(-6, 3.2, w), lerp(-6, 4.0, w), .75); dog.pose(w > 0 && w < 1 ? { walk: { ph: t * 8, amp: .7 }, headPitch: .55, ear: .2, tail: { ph: t * 7, amp: .3, up: .2 } } : { headPitch: .55, ear: .2, tail: { ph: t * 7, amp: .3, up: .2 } });
    orbit(.95, 58, 16, 6, 1, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('SOBRE EL CÉSPED', 'ES CASI INVISIBLE', a, 280); stamp('LA ENCUENTRA CON EL OLFATO', W / 2, 1560, smooth(span * .55, span * .62, lt), -.05, COP, 46);
      const n = project(wp(dog.head.nose)); for (let i = 0; i < 3; i++) { const u = fract(t * 1.4 + i / 3); ring(n.x, n.y, 20 + u * 70, BLUE, smooth(span * .4, span * .5, lt) * (1 - u) * .8); } });
  } else if (t < TL.night) { // cómprala azul o amarilla
    const lt = t - TL.blue; dogVision(1); ballM.color.set(0x2a6aff); ballM.emissive.set(0x2a6aff); ballM.emissiveIntensity = .3; const w = smooth(.2, 2.4, lt);
    ball.position.set(lerp(-4, 5, w), .95 + Math.abs(Math.sin(w * 9)) * 3 * (1 - w), 6); place(dog, lerp(-9, 1, w), 1, Math.PI / 2 * .8); dog.pose({ walk: { ph: t * 13, amp: 1 - smooth(2.2, 2.6, lt) * .8, gait: 'gallop' }, ear: .5, tail: { ph: t * 14, amp: .6, up: .6 } });
    orbit(.15, 64, 12, 6, 2, -1);
    hud.push(() => { const a = smooth(0, .3, lt); question('CÓMPRALA', 'AZUL O AMARILLA', a, 280); item(true, 'AZUL', 1520, smooth(.6, .9, lt), BLUE); item(true, 'AMARILLA', 1600, smooth(1.0, 1.3, lt), '#f0e02a'); item(false, 'ROJA O NARANJA', 1680, smooth(1.4, 1.7, lt)); });
  } else if (t < TL.motion) { // de noche te gana: tapetum lucidum
    const lt = t - TL.night, span = TL.motion - TL.night; ball.visible = false; grass.visible = blades.visible = false; key.intensity = .35; expo = .55;
    place(dog, 0, 0, .1); dog.pose({ sit: 1, headPitch: .05, headYaw: .08 * Math.sin(lt), ear: .3 }); orbit(.12, lerp(36, 30, lt / span), 12.5, 11, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('DE NOCHE', 'TE GANA', a, 280); const sh = smooth(1.5, 2.2, lt);
      for (const e of dog.head.eyes) { const s = project(wp(e)); glow(s.x, s.y, 90, 'rgba(150,255,190,1)', sh * (.85 + .15 * Math.sin(t * 5))); }
      label('TAPETUM LUCIDUM', W / 2, 1520, smooth(2.2, 2.5, lt), GREEN, 30); txt('UNA CAPA QUE REBOTA LA LUZ', W / 2, 1580, 36, { font: 'Montserrat', weight: 800, alpha: smooth(2.6, 2.9, lt) });
      txt('POR ESO LE BRILLAN LOS OJOS EN LAS FOTOS', W / 2, 1640, 28, { alpha: smooth(span * .6, span * .66, lt), fill: COP, spacing: 1 }); });
  } else if (t < TL.you) { // movimiento sí; de lejos, borroso
    const lt = t - TL.motion, span = TL.you - TL.motion; dogVision(1); ballM.color.set(0xf0d020); ballM.emissive.set(0xf0d020); ballM.emissiveIntensity = .3; ball.position.set(Math.sin(lt * 2.4) * 7, .95, 10);
    place(dog, 0, -4, 0); dog.pose({ crouch: .15, headPitch: .1, headYaw: -Math.sin(lt * 2.4 - .4) * .45, ear: .7, tail: { ph: t * 10, amp: .4, up: .5 } }); orbit(Math.PI - 1.0, 58, 13, 6, 3, 2);
    hud.push(() => { const a = smooth(0, .3, lt); question('EL MOVIMIENTO', 'LO PILLA AL VUELO', a * (1 - smooth(span * .4, span * .46, lt)), 280); question('PERO DE LEJOS', 'VE BORROSO', smooth(span * .46, span * .52, lt), 280);
      const b = smooth(span * .5, span * .6, lt); panel(90, 1330, 900, 360, b * .92); label('LO QUE TÚ VES A…', W / 2, 1390, b, '#fff', 24);
      g2.save(); g2.globalAlpha = b; g2.fillStyle = BLUE; g2.fillRect(160, 1430, 760 * smooth(span * .55, span * .75, lt), 34); g2.fillStyle = COP; g2.fillRect(160, 1560, 760 * 6 / 22 * smooth(span * .7, span * .85, lt), 34); g2.restore();
      txt('TÚ · 22 m', 160, 1505, 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: b }); txt('ÉL LO NECESITA A 6 m', 160, 1635, 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: smooth(span * .72, span * .78, lt), fill: COP });
      cite('Miller y Murphy · JAVMA, 1995', a); });
  } else if (t < TL.brand) { // ¿de qué color es su juguete favorito?
    const lt = t - TL.you; ballM.color.set(0x2a6aff); ballM.emissive.set(0x2a6aff); ballM.emissiveIntensity = .3; ball.position.set(2.6, .95, 5.2);
    place(dog, -1, -1, .3); dog.pose({ down: 1, headPitch: .25, headYaw: .3, ear: .4, tail: { ph: t * 7, amp: .35, up: 0 } }); orbit(lerp(.45, .3, lt / 4), 40, 12, 4, 1, 1); bg.material.uniforms.uWarm.value = .3;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿DE QUÉ COLOR ES', 'SU JUGUETE FAVORITO?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1560, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; ballM.color.set(0x2a6aff); ballM.emissive.set(0x2a6aff); ball.position.set(2.6, .95, 5.2); place(dog, -1, -1, .3); dog.pose({ down: 1, headPitch: .3, ear: .4 });
    orbit(.3 + lt * .03, 40 + lt * 2, 12, 4, 1, 1); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(1.4); coverText('TU PERRO NO VE', 'LA PELOTA ROJA', 'y no es porque vea en blanco y negro'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
