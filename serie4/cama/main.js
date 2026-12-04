// NO LO SABÍAS — «Dormir con tu perro no te quita el sueño» (perros 3D)
// Patel et al. 2017 (Mayo Clinic Proceedings): 40 adultos y sus perros con actímetros 7 noches; perro en el dormitorio: eficiencia de sueño ~83 %; perro encima de la cama: ~80 %.
// Hoffman et al. 2018 (Anthrozoös, Canisius College, Buffalo, Nueva York): 962 mujeres; el perro en la cama se asoció a más sensación de seguridad y comodidad que la pareja humana o un gato.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart } from '../../perros3d/render/extras.js';
import { sec, flashes, hbars, check, tell } from '../../lib/b4.js';

const KEYS = ['hook', 'mayo', 'women', 'dog', 'tip', 'you', 'brand'];
// cama de matrimonio (unidades del perro: ~13 de alto)
const bed = new THREE.Group(); scene.add(bed); const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: .6, envMap: ENV, envMapIntensity: .3 });
const sheet = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: .9 }); const duvet = new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: .85 });
const bx = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); bed.add(b); return b; };
bx(34, 4, 44, 0, 3, 0, wood); bx(32, 3, 42, 0, 6.5, 0, sheet); bx(34, 16, 2, 0, 8, -22, wood); bx(12, 2.4, 7, -8, 9, -17, sheet); bx(12, 2.4, 7, 8, 9, -17, sheet);
const duv = bx(33, 1.6, 26, 0, 8.6, 6, duvet); const lump = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), duvet); lump.scale.set(5, 2.6, 13); lump.position.set(-8, 9, -2); bed.add(lump);
const head = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: .8 })); head.position.set(-8, 10.4, -15.5); bed.add(head);
// cama de perro al lado
const cush = new THREE.Group(); scene.add(cush); { const r = new THREE.Mesh(new THREE.TorusGeometry(8, 2.4, 16, 40), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: .9 })); r.rotation.x = Math.PI / 2; r.position.y = 2; cush.add(r);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.6, 40), new THREE.MeshStandardMaterial({ color: 0xc8a888, roughness: .95 })); c.position.y = 1; cush.add(c); } cush.position.set(30, 0, 4);
const sensor = new THREE.Mesh(new THREE.TorusGeometry(1.6, .35, 10, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 1.4, 2.2) })); scene.add(sensor);
function zzz(t, a) { if (a <= .01) return; const p = project(wp(dog.dogHead)); for (let i = 0; i < 3; i++) { const u = fract(t * .4 + i / 3); txt('Z', p.x + 40 + u * 90, p.y - 60 - u * 160, 40 + u * 30, { font: 'Montserrat', weight: 800, alpha: a * Math.sin(u * Math.PI), fill: BLUE }); } }
function cycles(a, k) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; for (const [y, per, col, l] of [[1440, 300, COP, 'TÚ'], [1620, 70, BLUE, 'ÉL']]) { g2.strokeStyle = col; g2.lineWidth = 7; g2.shadowColor = col; g2.shadowBlur = 14; g2.beginPath();
    for (let x = 0; x <= 760 * k; x += 4) { const yy = y + 40 * Math.sin(x / per * Math.PI * 2); x ? g2.lineTo(200 + x, yy) : g2.moveTo(200 + x, yy); } g2.stroke(); txt(l, 140, y, 38, { font: 'Montserrat', weight: 800, fill: col, alpha: 1, shadow: 0 }); } g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .25;
  key.intensity = 2.2; dog.root.scale.setScalar(1); bed.visible = true; cush.visible = false; sensor.visible = false; U.uC.value.set(0, 0);
  const onBed = () => { place(dog, 4, 2, -.9); dog.root.position.y = 8.2; dog.pose({ down: 1, headPitch: .35, headRoll: .2, ear: .1, tail: { ph: t * 2, amp: .05 } }); };
  if (k === 'hook') {
    onBed(); orbit(lerp(.75, .55, lt / span), 58, 30, 10, 2, 4); fade = 1 - smooth(0, .2, t);
    hud.push(() => { question('¿DORMIR CON TU PERRO', 'TE QUITA EL SUEÑO?', smooth(0, .2, t), 270); strike(180, 900, 336, smooth(1.6, 2.1, lt), smooth(1.6, 1.8, lt)); zzz(t, smooth(.5, 1, lt));
      big('MÁS TRANQUILIDAD', 1500, smooth(2.6, 2.9, lt), null, 58); txt('QUE CON TU PAREJA', W / 2, 1580, 46, { font: 'Montserrat', weight: 800, alpha: smooth(3.4, 3.7, lt), fill: '#ff7a8a' }); });
  } else if (k === 'mayo') {
    const inBed = smooth(span * .5, span * .6, lt); if (inBed > .5) onBed(); else { place(dog, 22, 16, -1.2); dog.root.position.y = 0; dog.pose({ down: 1, headPitch: .3, ear: .1 }); }
    sensor.visible = true; dog.root.updateMatrixWorld(true); sensor.position.copy(wp(dog.dogHead)).add(V3(0, -3, 0)); sensor.rotation.set(1.2, 0, 0);
    orbit(.9, 84, 36, 8, 2, 14); expo = .9;
    hud.push(() => { label('2017 · CLÍNICA MAYO', W / 2, 250, smooth(.1, .4, lt), COP, 28); big('SENSORES · 1 SEMANA', 330, smooth(.3, .6, lt), null, 56); const a = smooth(span * .3, span * .4, lt);
      txt('CALIDAD DEL SUEÑO', W / 2, 1360, 26, { spacing: 4, alpha: a, fill: COP }); hbars([['PERRO EN EL DORMITORIO', .83, GREEN, '83 %'], ['ENCIMA DE LA CAMA', .8, '#ffd27a', '80 %']], 1470, a, smooth(span * .35, span * .8, lt), 130);
      cite('Patel et al. · Mayo Clinic Proceedings, 2017', a); });
  } else if (k === 'women') {
    onBed(); orbit(.35 + lt * .03, 64, 28, 7, 0, 0);
    hud.push(() => { label('2018 · NUEVA YORK', W / 2, 250, smooth(.1, .4, lt), COP, 28); big('CASI 1.000 MUJERES', 330, smooth(.3, .6, lt), null, 60); const a = smooth(span * .3, span * .4, lt);
      txt('SEGURIDAD Y TRANQUILIDAD', W / 2, 1360, 26, { spacing: 4, alpha: a, fill: COP }); hbars([['CON SU PERRO', .85, GREEN, '🐶'], ['CON SU PAREJA', .6, '#ff7a8a', ''], ['CON UN GATO', .45, BLUE, '']], 1470, a, smooth(span * .35, span * .8, lt), 110);
      cite('Hoffman et al. · Anthrozoös, 2018', a); });
  } else if (k === 'dog') {
    onBed(); const wake = inBed(lt, span * .62, span * .8); dog.pose({ down: 1, headPitch: lerp(.35, -.1, wake), headRoll: lerp(.2, 0, wake), ear: lerp(.1, .8, wake), tail: { ph: t * 2, amp: .05 } }); orbit(.6, 50, 22, 9, 0, 3);
    hud.push(() => { question('ÉL DUERME', '12–14 HORAS AL DÍA', smooth(.1, .4, lt), 270); zzz(t, 1 - wake); cycles(smooth(span * .25, span * .35, lt), smooth(span * .25, span * .6, lt));
      txt('CICLOS DE SUEÑO MÁS CORTOS', W / 2, 1760, 30, { spacing: 2, alpha: smooth(span * .35, span * .45, lt) }); if (wake > .3) stamp('¡CUALQUIER RUIDO!', W / 2, 1300, wake, -.05, '#ffd27a', 46); });
  } else if (k === 'tip') {
    cush.visible = true; place(dog, 30, 4, -1.6); dog.pose({ down: 1, headPitch: .2, ear: .2, tail: { ph: t * 3, amp: .1 } }); orbit(.95, 92, 38, 6, 0, 12);
    hud.push(() => { question('¿ALERGIA, ASMA', 'O SE MUEVE MUCHO?', smooth(.1, .4, lt), 270); check(true, 'SU CAMA AL LADO DE LA TUYA', 1480, smooth(span * .4, span * .5, lt), 36); txt('CERCA, PERO NO ENCIMA', W / 2, 1600, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt), fill: COP }); });
  } else if (k === 'you') {
    onBed(); dog.pose({ down: 1, headPitch: -.05, ear: .5, tail: { ph: t * 8, amp: .4 } }); orbit(.5 - lt * .04, 60, 26, 7, 0, 0);
    hud.push(() => { question('¿TU PERRO', 'DUERME CONTIGO?', smooth(.05, .3, lt), 280); tell(smooth(.6, .9, lt), 1580); });
  } else { const lt2 = lt; onBed(); orbit(.5 + lt2 * .03, 66 + lt2 * 2, 28, 7, 0, 0); expo = .85; fade = Math.min(.72, lt2 * .6); hud.push(() => drawBrand(lt2 - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function inBed(t, a, b) { return smooth(a, a + .3, t) * (1 - smooth(b - .3, b, t)); }
function renderCover() { renderFrame(3.0); coverText('DORMIR CON TU PERRO', 'NO TE QUITA EL SUEÑO', 'y da más tranquilidad que la pareja'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
