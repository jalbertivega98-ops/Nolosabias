import { THREE, W, H, g2, camera, composer, renderer, finish, txt, copperGrad } from '../../lib/core.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { buildRoom } from '../../lame2/render/set.js';
import { loadPixDog } from '../../perros3d/render/pixdog.js';
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const sc = new THREE.Scene(); sc.environment = ENV; buildRoom(sc, ENV);
const bokeh = new BokehPass(sc, camera, { focus: 40, aperture: .0025, maxblur: .008 }); composer.insertPass(bokeh, 2);
const D = await loadPixDog('../../models/pixar_dog.glb', { S: 7, env: ENV }); sc.add(D.root); D.setTongueAt(0, 0, 0);
window.D = D;
const P = { stand: {}, sit: { sit: 1, tongue: 1, tail: { ph: 1, amp: .4 } }, down: { down: 1, tongue: 1, headYaw: .2 }, walk: { walk: { ph: 1, amp: 1 }, tail: { ph: 2, amp: .5, up: .2 } }, lick: { sit: 1, lick: 1, headPitch: -.3 } };
function bands(a = .45) { let gr = g2.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, `rgba(2,6,14,${a})`); gr.addColorStop(1, 'rgba(2,6,14,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, 600);
  gr = g2.createLinearGradient(0, H, 0, H - 600); gr.addColorStop(0, `rgba(2,6,14,${a + .1})`); gr.addColorStop(1, 'rgba(2,6,14,0)'); g2.fillStyle = gr; g2.fillRect(0, H - 600, W, 600); }
function question(l1, l2, y = 270) { txt(l1, W / 2, y, 50, { font: 'Montserrat', weight: 800, spacing: 1 }); txt(l2, W / 2, y + 66, 60, { font: 'Montserrat', weight: 800, fill: copperGrad(160, 920, y + 66, .5), spacing: 1 }); }
const look = (px, py, pz, tx, ty, tz, fov = 30) => { camera.fov = fov; camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); };
const FIN = {
  hook() { D.root.rotation.y = .3; D.pose({ sit: 1, headPitch: .05, headYaw: .25, tail: { ph: 1, amp: .5 } }); look(Math.sin(.6) * 34, 6.5, Math.cos(.6) * 34, 0, 6.2, 0); bokeh.uniforms.focus.value = 34; return ['¿TE ESTÁ', 'DANDO BESOS?']; },
  salt() { D.root.rotation.y = .1; D.pose({ sit: 1, lick: 1, headPitch: -.25, headYaw: .15 }); const p = D.bone.head.getWorldPosition(new THREE.Vector3()); look(p.x + 3, p.y + 1.5, p.z + 17, p.x, p.y + .6, p.z + 2, 30); bokeh.uniforms.focus.value = 16; return ['Y ADEMÁS…', 'SABES SALADO']; },
  walk() { D.root.rotation.y = .75; D.pose({ walk: { ph: 1.2, amp: 1 }, headYaw: -.2, tail: { ph: 2, amp: .5, up: .3 } }); look(22, 6, 30, 1, 5.5, 0, 30); bokeh.uniforms.focus.value = 37; return ['TAMBIÉN SIRVE', 'PARA CALMAR']; },
  down() { D.root.rotation.y = .3; D.pose({ down: 1, headYaw: .1, headPitch: .05, tail: { ph: 0, amp: .3 } }); look(Math.sin(.55) * 30, 4.5, Math.cos(.55) * 30, 0, 3.6, 0, 32); bokeh.uniforms.focus.value = 30; return ['¿TU PERRO', 'ES DE LAMETONES?']; },
};
window.renderFinal = (n, hud = 1) => { const q = FIN[n](); camera.aspect = W / H; camera.updateProjectionMatrix(); sc.updateMatrixWorld(true); g2.clearRect(0, 0, W, H); if (+hud) { bands(); question(...q); } finish(sc, { t: 1, bloom: .2, grain: .02 }); return true; };
window.renderShot = (pose, az = .6, side = 0) => { az = +az; D.pose(P[pose]); D.root.rotation.y = 0; const b = new THREE.Box3().setFromObject(D.mesh); const h = b.max.y;
  const d = side ? 30 : 36; camera.fov = 30; camera.position.set(Math.sin(az) * d, h * .55, Math.cos(az) * d); camera.lookAt(0, h * .48, 0); camera.aspect = W / H; camera.updateProjectionMatrix(); bokeh.uniforms.focus.value = d;
  g2.clearRect(0, 0, W, H); finish(sc, { t: 1, bloom: .2, grain: .02 }); return true; };
window.setFT = (v) => { window.FT = +v; return true; };
window.ready = true;
