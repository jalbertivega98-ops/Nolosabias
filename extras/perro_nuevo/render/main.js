// Propuesta «después» del perro 3D: mismas escenas de «lame» con perro retocado, salón con luz de ventana, sombras y desenfoque de fondo.
import { THREE, W, H, V3, g2, camera, composer, renderer, txt, copperGrad, finish } from '../../lib/core.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { buildBody } from '../../perros3d/render/body.js';
import { GOLDEN, WOLF } from '../../perros3d/render/dog.js';
import { buildRoom, buildForest } from './set.js';

const Q = new URLSearchParams(location.search); const SH = +(Q.get('sh') || 12);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const pm = new THREE.PMREMGenerator(renderer); const ENV = pm.fromScene(new RoomEnvironment(), .04).texture;
const bokeh = new BokehPass(new THREE.Scene(), camera, { focus: 40, aperture: .0025, maxblur: .008 }); composer.insertPass(bokeh, 2);

const DOG = { ...GOLDEN, eyeR: .225, fur: [.86, .55, .25], furLight: [.99, .87, .64], furDark: [.56, .3, .12] };
const roomScene = new THREE.Scene(); roomScene.environment = ENV; buildRoom(roomScene, ENV);
const forestScene = new THREE.Scene(); forestScene.environment = ENV; const forest = buildForest(forestScene, ENV); forestScene.fog = forest.userData.fog;

function mk(B, sc, opts) { const D = buildBody(B, { shells: SH, env: ENV, furLen: .15, dens: 62, headScale: 1.66, ...opts }); sc.add(D.root);
  D.furMeshes[0].castShadow = true; D.root.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && o !== D.shadow) o.castShadow = o.castShadow || o.material.type !== 'ShaderMaterial'; });
  D.shadow.material.opacity = .8;
  // brillo en los ojos (vida en la mirada)
  for (const piv of D.head.eyes) { const s = new THREE.Mesh(new THREE.SphereGeometry(B.eyeR * .16, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.5) })); s.position.set(-.05, .07, B.eyeR * .93); piv.add(s);
    const s2 = s.clone(); s2.scale.setScalar(.5); s2.position.set(.06, -.06, B.eyeR * .96); piv.add(s2); }
  return D; }
function light(D, k, keyC, fill, amb, rim) { D.fur.uKey.value.copy(k).normalize(); D.fur.uKeyC.value.setRGB(...keyC); D.fur.uFillC.value.setRGB(...fill); D.fur.uAmb.value.setRGB(...amb); D.fur.uRimC.value.setRGB(...rim); }
const dogR = mk(DOG, roomScene); light(dogR, V3(-.8, .55, .25), [1.35, 1.08, .82], [.5, .42, .42], [.16, .12, .1], [1.5, 1.05, .6]);
const dogF = mk(DOG, forestScene); light(dogF, V3(.3, .35, -1), [1.2, .85, .6], [.45, .55, .8], [.14, .15, .2], [2.0, 1.2, .7]);
const wolfF = mk({ ...WOLF, eyeR: .17 }, forestScene); light(wolfF, V3(.3, .35, -1), [1.2, .85, .6], [.45, .55, .8], [.14, .15, .2], [2.0, 1.2, .7]);

function look(px, py, pz, tx, ty, tz, fov = 30) { camera.up.set(0, 1, 0); camera.fov = fov; camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); }
function orbit(az, d, y, ty, tz = 0, tx = 0, fov = 30) { look(tx + Math.sin(az) * d, y, Math.cos(az) * d + tz, tx, ty, tz, fov); }
function place(D, x, z, ry = 0) { D.root.position.set(x, 0, z); D.root.rotation.set(0, ry, 0); }
const lick = (ph, k = 1) => { const s = Math.max(0, Math.sin(ph)); return { headPitch: -.35 * s * k - .1, pant: { ph: ph * 2 }, ear: .3 + .2 * s }; };
function bands(a = .45) { let gr = g2.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, `rgba(2,6,14,${a})`); gr.addColorStop(1, 'rgba(2,6,14,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, 600);
  gr = g2.createLinearGradient(0, H, 0, H - 600); gr.addColorStop(0, `rgba(2,6,14,${a + .1})`); gr.addColorStop(1, 'rgba(2,6,14,0)'); g2.fillStyle = gr; g2.fillRect(0, H - 600, W, 600); }
function question(l1, l2, y = 270) { txt(l1, W / 2, y, 50, { font: 'Montserrat', weight: 800, spacing: 1 }); if (l2) txt(l2, W / 2, y + 66, 60, { font: 'Montserrat', weight: 800, fill: copperGrad(160, 920, y + 66, .5), spacing: 1 }); }

const SHOTS = {
  hook() { place(dogR, 0, 0, .25); dogR.pose({ sit: 1, ...lick(0), headPitch: .05, tail: { ph: 2, amp: .7, up: .5 } }); orbit(.75, 40, 12, 9, 0, 0); bokeh.uniforms.focus.value = 42; return { sc: roomScene, hud: () => question('¿TE ESTÁ', 'DANDO BESOS?') }; },
  wolf() { place(wolfF, 0, -2, -.5); wolfF.pose({ headPitch: .7, ear: .2, tail: { ph: 1, amp: .2, up: .3 } }); place(dogF, -6.0, 8.8, Math.PI - .5); dogF.root.scale.setScalar(.6);
    dogF.pose({ ...lick(1.4), headPitch: -.75, crouch: .4, tail: { ph: 3, amp: .7, up: .4 } }); dogR.root.visible = true; look(50, 9, 42, -2, 7.5, 5, 30); bokeh.uniforms.focus.value = 64; return { sc: forestScene, hud: () => question('LOS CACHORROS DE LOBO', 'LAMEN LA BOCA DEL ADULTO') }; },
  salt() { place(dogR, 0, 0, .1); dogR.pose({ sit: 1, ...lick(1.5), headYaw: -.15, tail: { ph: 2, amp: .6, up: .4 } }); look(-6, 16.5, 22, 0, 15.2, 3, 30); bokeh.uniforms.focus.value = 25; return { sc: roomScene, hud: () => question('Y ADEMÁS…', 'SABES SALADO') }; },
  hero() { place(dogR, 0, 0, .35); dogR.pose({ down: 1, pant: { ph: 1 }, ear: .35, headYaw: .2, tail: { ph: 0, amp: .3 } }); orbit(.55, 38, 6, 4.5, 0, 0, 32); bokeh.uniforms.focus.value = 38; return { sc: roomScene, hud: () => question('¿TU PERRO', 'ES DE LAMETONES?', 280) }; },
};
window.renderShot = (name, hud = 1) => { g2.clearRect(0, 0, W, H); dogR.root.scale.setScalar(1); const s = SHOTS[name](); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.scene = s.sc; bokeh.camera = camera; s.sc.updateMatrixWorld(true); if (hud) { bands(); s.hud(); } finish(s.sc, { t: 1, bloom: .25, expo: 1.0, grain: .02 }); return true; };
window.TL = {}; window.ready = true;
