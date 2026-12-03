// NO LO SABÍAS — «El portero que no se tira para más penaltis»
// Bar-Eli et al., J Econ Psychol 2007: 286 penaltis de ligas y campeonatos de élite. Porteros: se tiran en el 93,7 %.
// Tiros: 28,7 % al centro. Paradas: quedándose en el centro 33,3 % frente a 14,2 % (izquierda) y 12,6 % (derecha). «Sesgo de acción».
// Un disparo a ~100 km/h recorre 11 m en ~0,4 s; ver la trayectoria y lanzarse lleva más tiempo, por eso el portero anticipa.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, easeIn, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt, project } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .015);
studioLights(scene);
// césped
const grass = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#123a22' : '#164828'; x.fillRect(0, i * 64, 64, 64); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: grass, roughness: .9 })); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
const lineM = new THREE.MeshBasicMaterial({ color: 0xdfe6ee }); const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineM); m.rotation.x = -Math.PI / 2; m.position.set(x, .01, z); scene.add(m); };
line(18, .12, 0, 0); line(.12, 5.5, -9, 2.75); line(.12, 5.5, 9, 2.75); line(18, .12, 0, 5.5); line(40.3, .12, 0, 16.5); { const s = new THREE.Mesh(new THREE.CircleGeometry(.15, 20), lineM); s.rotation.x = -Math.PI / 2; s.position.set(0, .012, 11); scene.add(s); }
// portería (7,32 × 2,44)
const goal = new THREE.Group(); scene.add(goal); { const pm = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: .3, emissive: 0x333333 });
  for (const x of [-3.66, 3.66]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.44, 16), pm); p.position.set(x, 1.22, 0); goal.add(p); }
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 7.44, 16), pm); cb.rotation.z = Math.PI / 2; cb.position.set(0, 2.44, 0); goal.add(cb);
  const net = new THREE.Mesh(new THREE.BoxGeometry(7.32, 2.44, 2, 36, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8fa3c0, wireframe: true, transparent: true, opacity: .25 })); net.position.set(0, 1.22, -1); goal.add(net); }
const keeper = makeMannequin({ color: 0xd98a52, accent: 0x1b2a48 }); scene.add(keeper);
const kicker = makeMannequin(); scene.add(kicker);
const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.11, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, flatShading: true })); scene.add(ball);
const trail = new Particles(600, { size: .12, seed: 2 }); scene.add(trail.obj);

const READY = { hipF: [.35, .35], knee: [.6, .6], spF: .35, shA: [.6, .6], shF: [.4, .4], elb: [.4, .4], y: -.12, hdF: -.3 };
function dive(k, side) { return { ...READY, y: lerp(-.12, -.25, k), rz: -side * lerp(0, 1.35, easeOut(k)), shA: [lerp(.6, 2.7, k), lerp(.6, 2.7, k)], shF: [.2, .2], elb: [.1, .1], hipF: [.1, .1], knee: [.2, .2], spF: lerp(.35, 0, k) }; }
function placeKeeper(k, side) { setPose(keeper, dive(k, side)); keeper.position.set(side * lerp(0, 2.2, easeOut(k)), lerp(0, .5, Math.sin(k * Math.PI) * .8), .3); keeper.rotation.y = Math.PI; }
function kickPose(k) { return k < .7 ? gait(k * 1.6, .5) : { hipF: [lerp(-.6, 1.2, smooth(.7, 1, k)), .1], knee: [lerp(1.2, .1, smooth(.7, 1, k)), .3], shA: [.6, .6], spF: -.1 }; }
function placeKicker(k) { setPose(kicker, kickPose(k)); kicker.position.set(-.6 + k * .45, 0, lerp(14, 11.6, smooth(0, .75, k))); kicker.rotation.y = Math.PI + .3; }
function ballAt(u, tx, ty, chip = 0) { const p = V3(lerp(0, tx, u), .11 + lerp(0, ty, u) + chip * Math.sin(u * Math.PI) * 1.6, lerp(11, -.3, u)); ball.position.copy(p); ball.rotation.set(u * 20, u * 9, 0); return p; }
function drawTrail(u, tx, ty, chip = 0) { for (let i = 0; i < 80; i++) { const v = u - i * .006; if (v < 0) break; const p = V3(lerp(0, tx, v), .11 + lerp(0, ty, v) + chip * Math.sin(v * Math.PI) * 1.6, lerp(11, -.3, v)); const f = (1 - i / 80) * .8; trail.push(p.x, p.y, p.z, 1.8 * f, .9 * f, .4 * f); } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1.2;
  for (const c of ['time', 'guess', 'study', 'center', 'bias', 'pro', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  trail.begin(); kicker.visible = false; placeKeeper(0, 1); placeKicker(1); ballAt(0, 0, 0); const hud = [];

  if (t < TL.time) { // quieto en el centro, para
    const u = smooth(.4, 1.1, t); placeKeeper(0, 1); setPose(keeper, { ...READY, shF: [lerp(.4, 1.3, u), lerp(.4, 1.3, u)] }); const p = ballAt(Math.min(u, .97), 0, .9); drawTrail(Math.min(u, .97), 0, .9);
    camOrbit(V3(0, 1.2, 1), lerp(7, 6, smooth(0, 4, t)), Math.PI + .25 - t * .04, .12, 38); camera.position.z = 9; camera.lookAt(0, 1.1, 0); fade = 1 - smooth(0, .2, t);
    hud.push(() => { two('EL PORTERO QUE SE QUEDA', 'QUIETO EN EL CENTRO', 'PARA MÁS PENALTIS', smooth(0, .25, t), 300, 54); stamp('Y CASI NINGUNO LO HACE', W / 2, 1520, smooth(2.6, 2.9, t), -.05, '#ffe2c0', 50); });
  } else if (t < TL.guess) { // menos de medio segundo
    const lt = t - TL.time, span = TL.guess - TL.time; const u = fract(lt / 2.4); const k = smooth(.25, .4, u); kicker.visible = true; placeKicker(.75 + k * .25); const bu = smooth(.4, .55, u); ballAt(bu, 2.6, 1.6); drawTrail(bu, 2.6, 1.6);
    camera.position.set(12, 7, 7); camera.lookAt(0, .6, 5.2); camera.fov = 50;
    hud.push(() => { counter('11 METROS EN', '0,4', 's', 330, smooth(.1, .4, lt), 130); rb(1380, 'EL BALÓN', .4, '#ff8a5a', smooth(span * .3, span * .4, lt)); rb(1530, 'VER Y LANZARSE', .7, '#7fd4ff', smooth(span * .45, span * .55, lt)); });
  } else if (t < TL.study) { // adivina: se tira antes
    const lt = t - TL.guess; const k = smooth(.2, 2.6, lt); kicker.visible = true; placeKicker(.6 + k * .4); placeKeeper(smooth(.9, 2.2, lt) * .8, 1);
    camOrbit(V3(0, 1, 3), 8, Math.PI - .05, .15, 40); camera.position.set(0, 1.8, -5); camera.lookAt(0, 1, 6);
    hud.push(() => { two(null, 'NO REACCIONA', 'ADIVINA', smooth(.1, .4, lt), 300, 60); txt('se tira antes de que el balón salga', W / 2, 1520, 38, { weight: 300, alpha: smooth(1.5, 1.8, lt) }); });
  } else if (t < TL.center) { // estudio 2007
    const lt = t - TL.study, span = TL.center - TL.study; const u = fract(lt / 2.2); placeKeeper(smooth(.1, .5, u), Math.floor(lt / 2.2) % 2 ? -1 : 1);
    camera.position.set(0, 2.5, 12); camera.lookAt(0, 1, 0); camera.fov = 38; expo = .55;
    hud.push(() => { card('2007 · ISRAEL', '286 PENALTIS DE ÉLITE', 'Bar-Eli et al. · Journal of Economic Psychology', win(lt, .2, span * .5), 380); bigStat('SE TIRARON A UN LADO', '94 %', 1450, smooth(span * .55, span * .62, lt)); });
  } else if (t < TL.bias) { // un tercio al centro; paradas
    const lt = t - TL.center, span = TL.bias - TL.center; placeKeeper(0, 1); setPose(keeper, READY); const u = smooth(.3, .9, fract(lt / 2.5)); ballAt(u * .97, 0, .6); drawTrail(u * .97, 0, .6);
    camera.position.set(0, 2.2, 13); camera.lookAt(0, 1, 0); camera.fov = 38; expo = .6;
    hud.push(() => { two(null, 'CASI UN TERCIO', 'IBA AL CENTRO', win(lt, .1, span * .4), 330); txt('PARADAS', W / 2, 1180, 28, { spacing: 7, alpha: smooth(span * .4, span * .45, lt), fill: '#e3a372' });
      [['IZQUIERDA', .142], ['CENTRO', .333], ['DERECHA', .126]].forEach(([s, v], i) => { const a = smooth(span * (.42 + i * .08), span * (.5 + i * .08), lt); const x = 240 + i * 300, base = 1600, hh = 900 * v * easeOut(a);
        g2.save(); g2.globalAlpha = a; g2.fillStyle = i === 1 ? '#e3a372' : '#7f8aa0'; g2.shadowColor = g2.fillStyle; g2.shadowBlur = 18; g2.fillRect(x - 90, base - hh, 180, hh); g2.restore();
        txt(Math.round(v * 100) + ' %', x, base - hh - 40, 46, { font: 'Montserrat', weight: 800, alpha: a }); txt(s, x, base + 36, 24, { font: 'Montserrat', weight: 800, alpha: a }); }); });
  } else if (t < TL.pro) { // sesgo de acción
    const lt = t - TL.bias, span = TL.pro - TL.bias; const first = lt < span * .5; const u = smooth(.2, .8, fract(lt / (span * .5)));
    if (first) { setPose(keeper, READY); keeper.position.set(0, 0, .3); keeper.rotation.y = Math.PI; ballAt(u * .97, 2.8, 1.6); drawTrail(u * .97, 2.8, 1.6); } else { placeKeeper(u, -1); ballAt(u * .97, 2.8, 1.6); drawTrail(u * .97, 2.8, 1.6); }
    camera.position.set(0, 2, 12); camera.lookAt(0, 1, 0); camera.fov = 38;
    hud.push(() => { two(null, '¿POR QUÉ SE TIRAN?', null, smooth(0, .2, lt) * (1 - smooth(1.4, 1.6, lt)), 300); if (first) stamp('PASMAROTE', W / 2, 330, smooth(span * .3, span * .36, lt), -.06, '#ff5a40', 80);
      else stamp('LO HA INTENTADO', W / 2, 330, smooth(span * .75, span * .8, lt) * (1 - smooth(span * .88, span * .92, lt)), -.06, '#ffe2c0', 64);
      two(null, 'SE LLAMA', 'SESGO DE ACCIÓN', smooth(span * .88, span * .92, lt), 1460, 56); });
  } else if (t < TL.you) { // panenka
    const lt = t - TL.pro; const k = smooth(0, 1.2, lt); kicker.visible = true; placeKicker(.6 + k * .4); const kd = smooth(1, 1.7, lt); placeKeeper(kd, 1); const u = smooth(1.15, 2.6, lt); ballAt(u * .97, 0, 1.1, 1); drawTrail(u * .97, 0, 1.1, 1);
    camera.position.set(-6, 2.4, 9); camera.lookAt(0, 1.2, 3); camera.fov = 40; bloomS = .7;
    hud.push(() => { two(null, 'LOS MÁS FRÍOS', 'LA PICAN AL CENTRO', smooth(.1, .4, lt), 300); stamp('PANENKA', W / 2, 1520, smooth(2.4, 2.7, lt), -.06, '#ffe2c0', 90); });
  } else if (t < TL.brand) { const lt = t - TL.you; setPose(keeper, READY); keeper.position.set(0, 0, .3); keeper.rotation.y = Math.PI; camera.position.set(Math.sin(lt * .1) * 2, 2.2, 10); camera.lookAt(0, 1.2, 0); camera.fov = 38;
    hud.push(() => { two(null, '¿EL MEJOR PENALTI', 'QUE HAS VISTO?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; camera.position.set(0, 3, 13 + lt * .5); camera.lookAt(0, 1.2, 0); camera.fov = 38; expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  trail.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function rb(y, label, sec, col, a) { if (a <= .01) return; txt(label, 140, y - 40, 32, { align: 'left', font: 'Montserrat', weight: 800, alpha: a }); txt(sec.toFixed(1).replace('.', ',') + ' s', 940, y - 40, 36, { align: 'right', font: 'Montserrat', weight: 800, alpha: a, fill: col });
  g2.save(); g2.globalAlpha = a * .2; g2.fillStyle = '#fff'; g2.fillRect(140, y, 800, 30); g2.globalAlpha = a; g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 18; g2.fillRect(140, y, 800 * sec / .8 * easeOut(a), 30); g2.restore(); }
function renderCover() { renderFrame(1.0); coverText('EL PORTERO QUE', 'NO SE TIRA', 'para más penaltis'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
