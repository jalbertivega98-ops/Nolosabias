// NO LO SABÍAS — «Si las patas de tu perro huelen a palomitas, es normal» (perros 3D)
// «Frito feet»: bacterias y levaduras comensales de la piel (Pseudomonas, Proteus, Malassezia) metabolizan sudor y restos y liberan compuestos volátiles con olor a maíz tostado.
// Los perros tienen glándulas sudoríparas ecrinas casi solo en las almohadillas (huellas húmedas por estrés); glándulas odoríferas interdigitales: marcaje al rascar el suelo.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract, Particles, rng } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart } from '../../perros3d/render/extras.js';
import { sec, flashes, check, tell } from '../../lib/b4.js';

const KEYS = ['hook', 'bact', 'sweat', 'mark', 'vet', 'tip', 'you', 'brand'];
const R = rng(8);
// palomitas
const popG = new THREE.IcosahedronGeometry(1, 2); { const p = popG.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)); const n = 1 + .35 * Math.sin(v.x * 5) * Math.cos(v.y * 4 + v.z * 3); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); } popG.computeVertexNormals(); }
const popM = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: .8, emissive: 0x9a8058 });
const pops = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(popG, popM); m.scale.setScalar(.9 + R() * .5); m.userData = [R(), R(), R(), R()]; scene.add(m); return m; });
// mesa del veterinario y huellas
const table = new THREE.Mesh(new THREE.BoxGeometry(36, 2, 22), new THREE.MeshStandardMaterial({ color: 0xb8c4cc, metalness: .7, roughness: .25, envMap: ENV })); table.position.set(0, 9, 0); scene.add(table);
const legsT = []; for (const [x, z] of [[-16, -9], [16, -9], [-16, 9], [16, 9]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 8, 10), table.material); l.position.set(x, 4, z); scene.add(l); legsT.push(l); }
const printM = new THREE.MeshBasicMaterial({ color: 0x0a1018, transparent: true, opacity: .0 });
const prints = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); const pad = new THREE.Mesh(new THREE.CircleGeometry(.9, 20), printM); pad.scale.y = .8; g.add(pad); for (let j = 0; j < 4; j++) { const toe = new THREE.Mesh(new THREE.CircleGeometry(.38, 14), printM); toe.position.set((j - 1.5) * .55, 1.05 - Math.abs(j - 1.5) * .25, 0); g.add(toe); } g.rotation.x = -Math.PI / 2; g.position.set(-10 + (i % 4) * 5.5, 10.02, (i < 4 ? -3 : 3) + (i % 2) * 1.5); scene.add(g); prints.push(g); }
const PS = new Particles(700, { size: .5, seed: 4 }); scene.add(PS.obj); const bugs = Array.from({ length: 160 }, () => [R(), R(), R()]);
const rain = Array.from({ length: 300 }, () => [R(), R(), R()]);

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin();
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .2; U.uC.value.set(0, 0);
  key.intensity = 2.2; dog.root.scale.setScalar(1); pops.forEach(p => p.visible = false); table.visible = false; legsT.forEach(l => l.visible = false); prints.forEach(p => p.visible = false); printM.opacity = 0;
  const paw = () => { dog.root.updateMatrixWorld(true); return wp(dog.bone.LFp); };
  if (k === 'hook') {
    place(dog, 0, 0, .25); dog.pose({ sit: 1, headPitch: .25, headYaw: .2 * Math.sin(t * 1.3), ear: .4, tail: { ph: t * 10, amp: .5, up: .4 } }); orbit(lerp(.35, .2, lt / span), lerp(50, 44, lt / span), 9, 7, 2, 0);
    const P = paw(); pops.forEach((p, i) => { const [a, b, c, d] = p.userData; const u = fract(t * .25 + a); p.visible = true; p.position.set(P.x + (b - .5) * 14 + Math.sin(u * 7 + d * 9) * 1.5, 1 + u * 18, P.z + 3 + (c - .5) * 6); p.rotation.set(t * b, t * c, 0); p.scale.setScalar((.7 + d * .5) * Math.min(1, u * 8)); });
    fade = 1 - smooth(0, .2, t);
    hud.push(() => { question('¿SUS PATAS HUELEN', 'A PALOMITAS?', smooth(0, .2, t), 270); stamp('TRANQUILO: ES NORMAL', W / 2, 1560, smooth(2.6, 2.9, lt), -.05, GREEN, 52); });
  } else if (k === 'bact') {
    place(dog, 0, 0, .25); dog.pose({ sit: 1, headPitch: .3, ear: .3, tail: { ph: t * 6, amp: .3 } }); const P = paw(); orbit(.5 + lt * .03, lerp(26, 16, smooth(0, span * .6, lt)), P.y + 4, P.y + 1, P.z, P.x);
    for (const [a, b, c] of bugs) { const r = 1 + a * 3, ph = t * (1 + b * 2) + c * 30; PS.push(P.x + Math.cos(ph) * r, P.y + (b - .3) * 2.5 + Math.sin(t * 3 + a * 9) * .3, P.z + Math.sin(ph) * r + 1, .3, 1.6 * smooth(.3, 1, lt), .5); }
    hud.push(() => { question('BACTERIAS', 'DE SU PROPIA PIEL', smooth(.1, .4, lt), 270); txt('SUDOR + SUCIEDAD ENTRE LOS DEDOS', W / 2, 1500, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .35, span * .45, lt) });
      txt('→ OLOR A MAÍZ TOSTADO', W / 2, 1580, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt), fill: '#ffd27a' }); });
  } else if (k === 'sweat') {
    table.visible = true; legsT.forEach(l => l.visible = true); place(dog, 0, 0, Math.PI / 2); dog.root.position.y = 10; dog.pose({ crouch: .3, headPitch: .2, ear: .9, tail: { ph: t * 3, amp: .1, up: -.6 } });
    prints.forEach(p => p.visible = true); printM.opacity = .7 * smooth(span * .45, span * .7, lt); orbit(.55, 74, 36, 12, 0, 0); expo = .95;
    hud.push(() => { question('SUDAN CASI SOLO', 'POR LAS ALMOHADILLAS', smooth(.1, .4, lt), 270); label('NERVIOSO EN EL VETERINARIO', W / 2, 1480, smooth(span * .4, span * .5, lt), COP, 28);
      big('HUELLAS HÚMEDAS', 1560, smooth(span * .55, span * .65, lt), BLUE, 56); });
  } else if (k === 'mark') {
    place(dog, 0, 0, -.5); const sc = Math.sin(t * 9); dog.pose({ walk: { ph: t * 9, amp: .5 }, headPitch: -.1, ear: .3, tail: { ph: t * 5, amp: .3, up: .6 } }); orbit(1.0, 62, 14, 6, 0, 0); U.uGrid.value = .6;
    const P = paw(); for (let i = 0; i < 120; i++) { const [a, b, c] = bugs[i]; const u = fract(t * .5 + a); PS.push(P.x + (b - .5) * 8 - u * 6, .4 + u * 4, P.z + (c - .5) * 6, 1.6 * (1 - u), 1.0 * (1 - u), .4 * (1 - u)); }
    hud.push(() => { question('ENTRE LOS DEDOS', 'GLÁNDULAS DE OLOR', smooth(.1, .4, lt), 270); txt('CUANDO RASCA EL SUELO…', W / 2, 1480, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .35, span * .45, lt) });
      stamp('DEJA SU FIRMA', W / 2, 1590, smooth(span * .6, span * .66, lt), -.05, COP, 56); });
  } else if (k === 'vet') {
    place(dog, 0, 0, .3); dog.pose({ down: 1, headPitch: .5, headYaw: -.4, ear: .1, tail: { ph: t * 2, amp: .05 } }); orbit(.4, 42, 14, 4, 2, 0); expo = .9;
    hud.push(() => { question('¿CUÁNDO', 'PREOCUPARSE?', smooth(.1, .4, lt), 270); item(false, 'OLOR MUY FUERTE O AGRIO', 1380, smooth(span * .15, span * .22, lt)); item(false, 'SE LAME LAS PATAS SIN PARAR', 1460, smooth(span * .35, span * .42, lt));
      item(false, 'ROJEZ O HINCHAZÓN', 1540, smooth(span * .55, span * .62, lt)); big('PUEDE SER UNA INFECCIÓN', 1660, smooth(span * .75, span * .82, lt), RED, 48); });
  } else if (k === 'tip') {
    place(dog, 0, 0, .3); dog.pose({ shake: { ph: t * 14, amp: smooth(0, .5, lt) * (1 - smooth(span * .6, span * .8, lt)) }, ear: .3, tail: { ph: t * 5, amp: .3 } }); orbit(.6, 52, 12, 6, 0, 0);
    for (const [a, b, c] of rain) { const u = fract(t * 1.5 + a); PS.push((b - .5) * 60, 40 - u * 40, (c - .5) * 40, .5, .7, 1.0); }
    hud.push(() => { question('DESPUÉS DE PASEAR', 'CON LLUVIA', smooth(.1, .4, lt), 270); check(true, 'SÉCALE BIEN ENTRE LOS DEDOS', 1520, smooth(span * .3, span * .4, lt), 36); });
  } else if (k === 'you') {
    place(dog, 0, 0, .25); dog.pose({ sit: 1, headPitch: .1, headRoll: .2, ear: .5, tail: { ph: t * 12, amp: .6, up: .4 } }); orbit(.3 - lt * .04, 48, 10, 7, 0, 0);
    hud.push(() => { question('¿A QUÉ LE HUELEN', 'LAS PATAS A TU PERRO?', smooth(.05, .3, lt), 280); tell(smooth(.6, .9, lt), 1580); });
  } else { place(dog, 0, 0, .25); dog.pose({ sit: 1, ear: .4 }); orbit(.3 + lt * .03, 44 + lt * 2, 10, 6, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(3.0); coverText('¿SUS PATAS HUELEN', 'A PALOMITAS?', 'tranquilo: es normal'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
