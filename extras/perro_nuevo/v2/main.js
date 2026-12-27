// Propuestas de perro nuevo: cachorro de dibujos (proporciones nuevas) con pelo o liso tipo Pixar, en el salón.
import { THREE, W, H, V3, g2, camera, composer, renderer, finish } from '../../lib/core.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { buildBody } from '../../perros3d/render/body2.js';
import { GOLDEN } from '../../perros3d/render/dog.js';
import { buildRoom } from '../../lame2/render/set.js';
const Q = new URLSearchParams(location.search); const SH = +(Q.get('sh') || 12);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const sc = new THREE.Scene(); sc.environment = ENV; buildRoom(sc, ENV);
const bokeh = new BokehPass(sc, camera, { focus: 40, aperture: .0025, maxblur: .008 }); composer.insertPass(bokeh, 2);
const PUP = { ...GOLDEN, eyeR: .225, snoutLen: .8, snoutR: [.52, .36], fur: [.9, .6, .28], furLight: [1, .9, .7], furDark: [.62, .34, .14], iris: [.62, .36, .14] };
const PROP = { kx: 1.12, kL: .6, kN: .55, kz: .76, headScale: 2.3 };
function catch_(D, B) { for (const piv of D.head.eyes) { const s = new THREE.Mesh(new THREE.SphereGeometry(B.eyeR * .17, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.5) })); s.position.set(-.06, .08, B.eyeR * .93); piv.add(s);
  const s2 = s.clone(); s2.scale.setScalar(.45); s2.position.set(.07, -.07, B.eyeR * .96); piv.add(s2); } }
function light(D) { D.fur.uKey.value.set(-.8, .55, .25).normalize(); D.fur.uKeyC.value.setRGB(1.35, 1.08, .82); D.fur.uFillC.value.setRGB(.5, .42, .42); D.fur.uAmb.value.setRGB(.16, .12, .1); D.fur.uRimC.value.setRGB(1.5, 1.05, .6); }
function mkFur() { const D = buildBody(PUP, { shells: SH, env: ENV, furLen: .11, dens: 70, ...PROP }); sc.add(D.root); catch_(D, PUP); light(D); D.furMeshes[0].castShadow = true; return D; }
function mkSmooth() { const D = buildBody(PUP, { shells: 6, env: ENV, furLen: .05, dens: 90, ...PROP }); sc.add(D.root); catch_(D, PUP); light(D);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .62, sheen: 1, sheenColor: new THREE.Color(1, .85, .6), sheenRoughness: .45, envMapIntensity: .6 });
  const lin = new Set(); D.root.traverse(o => { if (o.isMesh && o.material && o.material.type === 'ShaderMaterial' && o.material.uniforms.uLayer) { const ca = o.geometry.attributes.color; if (ca && !lin.has(ca)) { lin.add(ca); for (let i = 0; i < ca.array.length; i++) ca.array[i] = Math.pow(ca.array[i], 2.2) * .9; ca.needsUpdate = true; } const L = o.material.uniforms.uLayer.value; if (L === 0) { o.material = mat; o.castShadow = o.receiveShadow = true; } else o.visible = false; } });
  return D; }
const V = { fur: mkFur(), smooth: mkSmooth() };
const lick = (ph) => { const s = Math.max(0, Math.sin(ph)); return { headPitch: -.3 * s, pant: { ph: ph * 2 }, ear: .3 + .2 * s }; };
function look(px, py, pz, tx, ty, tz, fov = 30) { camera.fov = fov; camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); }
const SHOTS = {
  sit(D) { D.root.position.set(0, 0, 0); D.root.rotation.set(0, .35, 0); D.pose({ sit: 1, ...lick(0), headPitch: .05, tail: { ph: 2, amp: .7, up: .5 } }); const b = new THREE.Box3().setFromObject(D.root); const h = b.max.y;
    look(Math.sin(.6) * 40, h * .55, Math.cos(.6) * 40, 0, h * .5, 0); bokeh.uniforms.focus.value = 40; },
  face2(D) { D.root.updateMatrixWorld(true); const p = D.head.head.getWorldPosition(new THREE.Vector3()); look(p.x - 5, p.y + 1, p.z + 20, p.x, p.y - .5, p.z, 30); },
  face(D) { D.root.position.set(0, 0, 0); D.root.rotation.set(0, .1, 0); D.pose({ sit: 1, ...lick(1.5), headYaw: -.15, tail: { ph: 2, amp: .6, up: .4 } }); D.root.updateMatrixWorld(true);
    const p = D.head.head.getWorldPosition(new THREE.Vector3()); look(p.x - 5, p.y + 1, p.z + 20, p.x, p.y - .5, p.z, 30); bokeh.uniforms.focus.value = 21; },
  down(D) { D.root.position.set(0, 0, 0); D.root.rotation.set(0, .35, 0); D.pose({ down: 1, pant: { ph: 1 }, ear: .35, headYaw: .2 }); const b = new THREE.Box3().setFromObject(D.root);
    look(Math.sin(.55) * 34, b.max.y * .6, Math.cos(.55) * 34, 0, b.max.y * .45, 0, 32); bokeh.uniforms.focus.value = 34; },
};
function snap(D) { D.root.position.y = 0; D.root.updateMatrixWorld(true); let mn = 1e9; D.body.traverse(o => { if (o.isMesh && o.visible) { const p = o.geometry.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); mn = Math.min(mn, v.y); } } }); D.root.position.y = -mn; D.shadow.position.y = mn + .02; }
window.renderShot = (v, shot) => { for (const k in V) V[k].root.visible = k === v; SHOTS[shot](V[v]); snap(V[v]); if (shot === 'face') SHOTS.face2(V[v]); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sc.updateMatrixWorld(true);
  g2.clearRect(0, 0, W, H); finish(sc, { t: 1, bloom: .25, grain: .02 }); return true; };
window.ready = true;
