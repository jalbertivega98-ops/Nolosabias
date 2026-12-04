// NO LO SABÍAS — «Si tu perro te sigue al baño, eres su base segura» (perros 3D)
// Topál et al. 1998 (J Comp Psychol, Univ. Eötvös Loránd, Budapest): adaptación de la «Situación Extraña» de Ainsworth con 51 perros; conducta de apego al dueño y efecto de base segura.
// Refuerzo: el dueño es la fuente de comida, paseos y caricias. Razas de pastoreo y compañía seleccionadas para trabajar cerca de las personas. Ansiedad por separación: tratable (etología/veterinario).
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH, person } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike, heart, makeBall } from '../../perros3d/render/extras.js';
import { sec, flashes, check, tell } from '../../lib/b4.js';

const KEYS = ['hook', 'attach', 'learn', 'breed', 'anx', 'you', 'brand'];
// piernas de pie (vaqueros) que caminan
function makeWalker(col = 0x2e4c78) { const g = new THREE.Group(); const jean = new THREE.MeshStandardMaterial({ color: col, roughness: .85, envMap: ENV, envMapIntensity: .3 }); const shoe = new THREE.MeshStandardMaterial({ color: 0xd8dce4, roughness: .6 });
  const legs = [-1, 1].map(s => { const hip = new THREE.Group(); hip.position.set(s * 2.2, 22, 0); g.add(hip); const th = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 11, 16), jean); th.position.y = -5.5; hip.add(th);
    const kn = new THREE.Group(); kn.position.y = -11; hip.add(kn); const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, .9, 10.5, 16), jean); sh.position.y = -5.25; kn.add(sh);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 5.2), shoe); ft.position.set(0, -10.6, 1.4); kn.add(ft); return { hip, kn }; });
  const hips = new THREE.Mesh(new THREE.BoxGeometry(7.4, 6, 4), jean); hips.position.y = 24; g.add(hips); g.userData.legs = legs; scene.add(g); return g; }
function walk(w, ph, amp = 1) { w.userData.legs.forEach((l, i) => { const s = Math.sin(ph + i * Math.PI); l.hip.rotation.x = -s * .45 * amp; l.kn.rotation.x = Math.max(0, Math.cos(ph + i * Math.PI)) * .7 * amp; }); }
const owner = makeWalker(); const stranger = makeWalker(0x5a3a2a);
// puerta del baño
const door = new THREE.Group(); scene.add(door); { const fr = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: .6 }); for (const [w, h, x, y] of [[2, 44, -10, 22], [2, 44, 10, 22], [22, 2, 0, 44]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), fr); b.position.set(x, y, 0); door.add(b); }
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(18, 42, .8), new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: .5 })); leaf.geometry.translate(9, 0, 0); leaf.position.set(-9, 21, 0); door.add(leaf); door.userData.leaf = leaf;
  const glowIn = new THREE.Mesh(new THREE.PlaneGeometry(18, 42), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.1) })); glowIn.position.set(0, 21, -1); door.add(glowIn); }
door.position.set(0, 0, -20);
const ball = makeBall();

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS);
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .25; U.uC.value.set(0, 0);
  key.intensity = 2.2; dog.root.scale.setScalar(1); owner.visible = true; stranger.visible = false; door.visible = true; ball.visible = false; door.userData.leaf.rotation.y = 0; owner.rotation.y = Math.PI;
  if (k === 'hook') {
    // el dueño camina hacia el baño y el perro le sigue
    const u = smooth(0, span * .8, lt); owner.position.set(0, 0, lerp(16, -14, u)); walk(owner, t * 7, 1 - smooth(span * .75, span * .85, lt)); door.userData.leaf.rotation.y = lerp(-1.3, -.2, smooth(span * .7, span, lt));
    place(dog, 2, lerp(36, 2, u), Math.PI); dog.pose({ walk: { ph: t * 9, amp: 1 - smooth(span * .8, span, lt) }, sit: smooth(span * .8, span, lt), headPitch: -.2, ear: .5, tail: { ph: t * 12, amp: .6, up: .4 } });
    orbit(.55, 76, 12, 12, 6, 0); fade = 1 - smooth(0, .2, t);
    hud.push(() => { question('¿TE SIGUE', 'HASTA EL BAÑO?', smooth(0, .2, t), 270); big('NO ES QUE SEA PESADO', 1480, smooth(2.0, 2.3, lt), '#fff', 46); big('ERES SU BASE SEGURA', 1570, smooth(3.0, 3.3, lt), null, 56); });
  } else if (k === 'attach') {
    door.visible = false; const away = smooth(span * .25, span * .32, lt) * (1 - smooth(span * .62, span * .7, lt)); owner.position.set(-6, 0, lerp(-4, -60, away)); owner.rotation.y = 0; walk(owner, 0, 0);
    stranger.visible = away > .5; stranger.position.set(10, 0, -6); walk(stranger, 0, 0); ball.visible = true;
    const play = 1 - away; ball.position.set(8 * Math.sin(t * 2) * play, 1 + Math.abs(Math.sin(t * 4)) * 5 * play, 6); place(dog, lerp(-2, 4, play) + 4 * Math.sin(t * 2) * play, lerp(-8, 8, play), away > .5 ? Math.PI : .3);
    dog.pose(away > .5 ? { sit: 1, headPitch: -.3, ear: .1, tail: { ph: 0, amp: 0, up: -.6 } } : { bow: .6 + .4 * Math.sin(t * 4), ear: .7, tail: { ph: t * 14, amp: .7, up: .5 } });
    orbit(.4, 80, 16, 8, 0, 0); expo = .9;
    hud.push(() => { label('1998 · HUNGRÍA', W / 2, 250, smooth(.1, .4, lt), COP, 28); big('UNA PRUEBA PARA BEBÉS', 330, smooth(.3, .6, lt), null, 58);
      txt(away > .5 ? 'EL DUEÑO SALE · ENTRA UN DESCONOCIDO' : 'CON SU DUEÑO DELANTE', W / 2, 1460, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .1, span * .2, lt) });
      txt(away > .5 ? 'LE BUSCA' : (lt > span * .6 ? 'EXPLORA Y JUEGA MÁS' : ''), W / 2, 1540, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .3, span * .36, lt), fill: away > .5 ? BLUE : GREEN });
      txt('COMO UN NIÑO PEQUEÑO', W / 2, 1620, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .8, span * .86, lt), fill: COP }); });
  } else if (k === 'learn') {
    door.visible = false; owner.position.set(0, 0, -6); owner.rotation.y = 0; walk(owner, 0, 0); place(dog, 0, 12, Math.PI); dog.pose({ sit: 1, headPitch: -.45, ear: .4, tail: { ph: t * 12, amp: .6, up: .3 } }); orbit(.6, 70, 14, 12, 2, 0);
    hud.push(() => { question('Y DE TI VIENEN', 'LAS COSAS BUENAS', smooth(.1, .4, lt), 270); ['🍖 COMIDA', '🦮 PASEOS', '🤲 CARICIAS'].forEach((s, i) => txt(s, W / 2, 1420 + i * 80, 46, { font: 'Montserrat', weight: 800, alpha: smooth(.5 + i * .5, .8 + i * .5, lt) }));
      big('SEGUIRTE LE COMPENSA', 1700, smooth(span * .7, span * .8, lt), null, 44); });
  } else if (k === 'breed') {
    door.visible = false; owner.position.set(-8, 0, -2); owner.rotation.y = Math.PI * .5; const u = (lt * .25) % 1; owner.position.x = lerp(-12, 6, u); walk(owner, t * 7, 1);
    place(dog, owner.position.x - 4, 9, Math.PI * .5); dog.pose({ walk: { ph: t * 9, amp: 1 }, headPitch: -.1, headYaw: -.3, ear: .4, tail: { ph: t * 10, amp: .5, up: .4 } }); orbit(0, 100, 14, 10, 2, -3);
    hud.push(() => { question('ALGUNAS RAZAS', 'LO HACEN MÁS', smooth(.1, .4, lt), 270); big('PASTOREO Y COMPAÑÍA', 1480, smooth(span * .25, span * .35, lt), '#fff', 50); txt('SELECCIONADAS PARA TRABAJAR PEGADAS A NOSOTROS', W / 2, 1560, 30, { alpha: smooth(span * .45, span * .55, lt), fill: COP }); });
  } else if (k === 'anx') {
    owner.visible = false; door.userData.leaf.rotation.y = 0; place(dog, 0, -8, Math.PI); dog.pose({ down: 1, headPitch: .4, ear: .0, tail: { ph: 0, amp: 0, up: -.6 } }); orbit(.4, 72, 12, 3, -10, 0); expo = .85;
    hud.push(() => { question('LO QUE NO', 'ES NORMAL', smooth(.1, .4, lt), 270); label('CADA VEZ QUE TE VAS…', W / 2, 1320, smooth(span * .1, span * .2, lt), COP, 28); item(false, 'LLORA', 1420, smooth(span * .2, span * .28, lt)); item(false, 'DESTROZA COSAS', 1500, smooth(span * .32, span * .4, lt));
      item(false, 'SE HACE PIS', 1580, smooth(span * .44, span * .52, lt)); big('ANSIEDAD POR SEPARACIÓN', 1690, smooth(span * .62, span * .7, lt), RED, 46); txt('TIENE TRATAMIENTO', W / 2, 1760, 36, { font: 'Montserrat', weight: 800, alpha: smooth(span * .8, span * .88, lt), fill: GREEN }); });
  } else if (k === 'you') {
    owner.position.set(0, 0, -12); walk(owner, 0, 0); door.userData.leaf.rotation.y = -.25; place(dog, 3, 2, Math.PI); dog.pose({ sit: 1, headPitch: -.25, headRoll: .2 * Math.sin(t * 2), ear: .5, tail: { ph: t * 10, amp: .5, up: .3 } }); orbit(.5 - lt * .04, 74, 12, 12, -4, 0);
    hud.push(() => { question('¿TU PERRO TE DEJA', 'IR SOLO AL BAÑO?', smooth(.05, .3, lt), 280); tell(smooth(.6, .9, lt), 1580); });
  } else { owner.position.set(0, 0, -12); walk(owner, 0, 0); place(dog, 3, 2, Math.PI); dog.pose({ sit: 1, ear: .4 }); orbit(.5 + lt * .03, 78 + lt * 2, 12, 12, -4, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(4.0); coverText('¿TE SIGUE AL BAÑO?', 'ERES SU BASE SEGURA', 'no es que sea pesado'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
