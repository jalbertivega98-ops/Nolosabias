// NO LO SABÍAS — «Un F1 podría ir por el techo»
// Carga aerodinámica: alerones = perfiles invertidos; el suelo con canales Venturi acelera el aire bajo el coche y baja la presión (efecto suelo).
// Cifra divulgativa habitual: por encima de ~150–200 km/h la carga supera el peso (coche + piloto ~800 kg). Curvas rápidas: >5 g laterales.
// Cabeza + casco ~7 kg → >30 kg de carga lateral en el cuello. Pérdida de líquidos en carreras calurosas: hasta ~3 kg.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt, project, callout, arrowXY } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, counter, xray } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .02);
studioLights(scene);
// ---------------- coche (longitud ~5,5 m; morro hacia +z)
const car = new THREE.Group(); scene.add(car);
const paint = new THREE.MeshStandardMaterial({ color: 0x3a5f9e, roughness: .32, metalness: .1, emissive: 0x0a1428 }), copper = new THREE.MeshStandardMaterial({ color: 0xd98a52, roughness: .35, metalness: .2, emissive: 0x5a2a0a });
const carbon = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: .5, metalness: .1 }), tyre = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .7 });
const box = (w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; car.add(b); return b; };
{ const body = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 3.2, 8, 20), paint); body.rotation.x = Math.PI / 2; body.scale.set(.8, .7, 1); body.position.set(0, .45, -.1); car.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.22, 1.6, 20), paint); nose.rotation.x = Math.PI / 2; nose.position.set(0, .33, 2.25); car.add(nose);
  for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.CapsuleGeometry(.25, 1.3, 6, 14), paint); sp.rotation.x = Math.PI / 2; sp.scale.set(.9, .7, .9); sp.position.set(s * .5, .36, -.3); car.add(sp); }
  const engCover = new THREE.Mesh(new THREE.ConeGeometry(.28, 1.6, 4), paint); engCover.rotation.set(-Math.PI / 2, Math.PI / 4, 0); engCover.position.set(0, .72, -1.2); car.add(engCover);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.32, .035, 8, 30, Math.PI), carbon); halo.rotation.set(-Math.PI / 2 + .25, 0, 0); halo.position.set(0, .78, .45); car.add(halo);
  box(.06, .2, .06, carbon, 0, .82, .75); }
const fw = box(1.9, .05, .45, copper, 0, .12, 2.85, -.18); // alerón delantero
const rw = box(1.0, .07, .45, copper, 0, 1.0, -2.25, -.25); box(.04, .6, .5, carbon, .5, .82, -2.25); box(.04, .6, .5, carbon, -.5, .82, -2.25); // alerón trasero
const floorM = box(1.5, .04, 3.2, carbon, 0, .08, -.2);
const wheels = []; for (const [x, z, r, w] of [[.85, 1.75, .33, .32], [-.85, 1.75, .33, .32], [.85, -1.65, .35, .42], [-.85, -1.65, .35, .42]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28), tyre); wh.rotation.z = Math.PI / 2; wh.position.set(x, r, z); car.add(wh); wheels.push(wh); }
const helmet = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffe2c0, roughness: .3, metalness: .2, emissive: 0x6a3a10, emissiveIntensity: .4 })); helmet.position.set(0, .78, .25); car.add(helmet);
// ---------------- túnel
const tunnel = new THREE.Group(); scene.add(tunnel); { const tm = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: .8, side: THREE.BackSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 400, 48, 1, true), tm); tube.rotation.x = Math.PI / 2; tube.position.y = 2; tunnel.add(tube);
  for (let i = 0; i < 40; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, .9) })); l.position.set(i % 2 ? 2.8 : -2.8, 4.9, -200 + i * 10); l.rotation.z = i % 2 ? .78 : -.78; tunnel.add(l); } }
// ---------------- pista / suelo de estudio
const stage = makeStage(4); scene.add(stage);
// ---------------- cabeza con casco (cuello)
const headSet = new THREE.Group(); headSet.position.set(40, 0, 0); scene.add(headSet); const man = makeMannequin(); headSet.add(man); const J = man.userData.J;
const helm2 = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 18), helmet.material); helm2.position.y = .1; helm2.scale.set(1, 1.05, 1.08); J.head.add(helm2);
const neckGlow = glowSprite([2.2, .7, .3], .5); J.neck.add(neckGlow);
const PS = new Particles(14000, { size: .04, seed: 6 }); scene.add(PS.obj);
const AIR = [.5, .85, 1.8], LOW = [1.8, .7, .3];
const flow = (t, n, z0, z1, yFn, xFn, col, speed = 1.2, seedOff = 0) => { for (let i = 0; i < n; i++) { const s = PS.seed, q = ((i + seedOff) % 14000) * 4; const u = fract(s[q] + t * speed); const z = lerp(z0, z1, u);
  const r = [s[q + 3], s[q + 1], s[q + 2]]; const p = car.localToWorld(V3(xFn(r, u), yFn(r, u, z), z)); const f = Math.sin(u * Math.PI); PS.push(p.x, p.y, p.z, col[0] * f, col[1] * f, col[2] * f); } };

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 800;
  let bloomS = .6, flash = 0, fade = 0, expo = 1;
  for (const c of ['wing', 'floor', 'weight', 'g', 'neck', 'sweat', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  car.visible = true; tunnel.visible = false; stage.visible = true; headSet.visible = false; car.position.set(0, 0, 0); car.rotation.set(0, 0, 0); scene.fog.density = .02; PS.begin(); PS.mat.size = .04; const hud = [];
  wheels.forEach(w => w.rotation.x = t * 40);

  if (t < TL.wing) { // boca abajo en el techo del túnel
    tunnel.visible = true; stage.visible = false; car.rotation.z = Math.PI; car.position.set(0, 5.95 - .01, -t * 70 % 200 + 60); scene.fog.density = .035;
    camera.position.set(1.8, 3.2, car.position.z + 6.5 - t * .4); camera.lookAt(car.position.x, 5.2, car.position.z - 1); camera.fov = 40; camera.up.set(0, 1, 0);
    flow(t, 3000, 4, -5, (s, u) => .1 + (s[1] - .5) * .9, (s) => (s[0] - .5) * 2, AIR, 2.5);
    fade = 1 - smooth(0, .25, t); bloomS = .8;
    hud.push(() => { two(null, 'PEGADO AL TECHO', 'BOCA ABAJO', smooth(.1, .4, t), 1450, 64); counter('VELOCIDAD', '280', 'km/h', 330, smooth(.5, .8, t), 100); });
  } else if (t < TL.floor) { // alerones = alas al revés
    const lt = t - TL.wing; camOrbit(V3(0, .4, .8), 8.5, .6, .14, 35);
    for (let i = 0; i < 4000; i++) { const s = PS.seed, q = i * 4; const u = fract(s[q] + t * 1.1); const z = lerp(6, -4, u); const y0 = -.2 + s[q + 1] * 1.6; let y = y0;
      const dz = z - 2.85; const near = Math.exp(-Math.pow((y0 - .15) / .35, 2)); if (dz < 0) y = y0 + near * .5 * smooth(0, -1.5, dz); const p = V3((s[q + 2] - .5) * 1.8, y, z); const f = Math.sin(u * Math.PI) * .9; PS.push(p.x, p.y, p.z, AIR[0] * f, AIR[1] * f, AIR[2] * f); }
    hud.push(() => { two(null, 'ALAS DE AVIÓN', 'AL REVÉS', smooth(.1, .4, lt), 300); const p = project(V3(0, .12, 2.85)); arrowXY(p.x, p.y - 60, p.x, p.y + 260, smooth(1.4, 2.2, lt), '#ff8a5a', 18);
      txt('LO APLASTAN CONTRA EL SUELO', W / 2, 1520, 40, { font: 'Montserrat', weight: 800, alpha: smooth(2.4, 2.8, lt), fill: copperGrad(160, 920, 1520, .5) }); });
  } else if (t < TL.weight) { // suelo Venturi
    const lt = t - TL.floor, span = TL.weight - TL.floor; car.rotation.z = lerp(0, -.25, smooth(0, 2, lt)); car.position.y = lerp(0, 1.2, smooth(0, 2, lt));
    camOrbit(V3(0, .9, 0), 10, .9 + lt * .04, -.12 + lt * .005, 38);
    flow(t, 6000, 4, -4, (s, u) => -.05 + (s[1] - .5) * .06, (s, u) => (s[2] - .5) * 1.4 * (1 - Math.sin(u * Math.PI) * .45), LOW, 2.2);
    hud.push(() => { two(null, 'EL TRUCO VA DEBAJO', 'UN SUELO-EMBUDO', win(lt, .1, span * .45), 300); two(null, 'EL AIRE ACELERA', 'LA PRESIÓN BAJA', smooth(span * .45, span * .55, lt), 300);
      stamp('SUCCIONADO', W / 2, 1520, smooth(span * .75, span * .82, lt), -.06, '#ff8a5a', 80); });
  } else if (t < TL.g) { // fuerza > peso a 200 km/h
    const lt = t - TL.weight, span = TL.g - TL.weight; const v = Math.round(lerp(0, 300, smooth(.3, span * .7, lt))); const df = (v / 200) ** 2;
    camOrbit(V3(0, .5, 0), 15, Math.PI / 2 + .25, .12, 35); flow(t, 2500, 5, -5, (s, u) => .3 + (s[1]) * 1.2, s => (s[2] - .5) * 2, AIR, 1 + v / 150);
    hud.push(() => { counter('VELOCIDAD', v + '', 'km/h', 330, smooth(.1, .4, lt), 110); const p = project(V3(0, .5, 0)); const sc = 260;
      arrowXY(p.x - 120, p.y - 300, p.x - 120, p.y - 300 + sc, smooth(.3, .8, lt), '#7fd4ff', 16); txt('PESO', p.x - 120, p.y - 340, 32, { font: 'Montserrat', weight: 800, alpha: smooth(.3, .8, lt), fill: '#7fd4ff' });
      arrowXY(p.x + 120, p.y - 300, p.x + 120, p.y - 300 + sc * Math.min(df, 1.6), smooth(.3, .8, lt) * (df > .02 ? 1 : 0), '#ff8a5a', 16); txt('CARGA AERO', p.x + 120, p.y - 340, 32, { font: 'Montserrat', weight: 800, alpha: smooth(.3, .8, lt), fill: '#ff8a5a' });
      if (v >= 200) stamp('CARGA > PESO', W / 2, 1520, smooth(0, .3, lt - span * .55), -.06, '#ffe2c0', 70); txt('en teoría, ya podría ir por el techo', W / 2, 1640, 38, { weight: 300, alpha: smooth(span * .75, span * .85, lt) }); });
  } else if (t < TL.neck) { // curva rápida, 5 g
    const lt = t - TL.g, span = TL.neck - TL.g; const R = 14, a = lt * .55; car.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); car.rotation.y = -a; stage.userData.ring.scale.setScalar(R / 4);
    camOrbit(car.position.clone(), 17, -a + .9, .75, 40); flow(t, 1200, 3, -4, (s) => .3 + s[1] * .6, s => (s[2] - .5) * 1.6, AIR, 2);
    const gval = Math.min(5.2, 5.2 * smooth(.3, span * .5, lt));
    hud.push(() => { two(null, 'CURVAS A MÁS DE 200', 'SIN SALIR VOLANDO', win(lt, .1, span * .48), 300); counter('FUERZA LATERAL', gval.toFixed(1).replace('.', ','), 'g', 1500, smooth(span * .4, span * .5, lt), 130);
      txt('más de 5 veces su peso', W / 2, 1640, 38, { weight: 300, alpha: smooth(span * .55, span * .65, lt) }); });
  } else if (t < TL.sweat) { // cuello
    const lt = t - TL.neck, span = TL.sweat - TL.neck; car.visible = false; stage.visible = false; headSet.visible = true; const g = smooth(span * .4, span * .55, lt);
    setPose(man, { hdS: g * .35, spS: -g * .05 }); neckGlow.scale.setScalar(.15 + g * .35); camOrbit(V3(40, 1.62, 0), 1.6, .15, .05, 35);
    hud.push(() => { counter('CABEZA + CASCO', '7', 'kg', 330, smooth(.1, .4, lt), 110); const k = Math.round(lerp(7, 35, g)); counter('EN UNA CURVA RÁPIDA', '+' + Math.max(7, k) + '', 'kg', 1520, smooth(span * .4, span * .5, lt), 110);
      txt('por eso lo entrenan con arneses', W / 2, 1650, 36, { weight: 300, alpha: smooth(span * .75, span * .85, lt) }); });
  } else if (t < TL.you) { // sudor
    const lt = t - TL.sweat; car.visible = false; stage.visible = false; headSet.visible = true; setPose(man, { hdF: .15 }); camOrbit(V3(40, 1.4, 0), 2.4, .3, .05, 35);
    for (let i = 0; i < 300; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + lt * .8); const p = J.head.localToWorld(V3((s[q + 1] - .5) * .3, .1 - age * .9, .1 + (s[q + 2] - .5) * .2)); PS.push(p.x, p.y, p.z, AIR[0], AIR[1], AIR[2]); } PS.mat.size = .03;
    hud.push(() => { counter('EN UNA CARRERA CON CALOR', '−3', 'kg', 330, smooth(.1, .4, lt), 120); txt('casi todo sudor', W / 2, 1500, 40, { weight: 300, alpha: smooth(.8, 1.1, lt) }); });
  } else if (t < TL.brand) { const lt = t - TL.you; camOrbit(V3(0, .5, 0), 11, .7 + lt * .1, .25, 35);
    hud.push(() => { two(null, '¿QUIÉN ES', 'TU PILOTO?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; camOrbit(V3(0, .5, 0), 12 + lt * .4, .9, .25, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function q2(s) { return 1; }
function renderCover() { renderFrame(1.6); coverText('UN F1 PODRÍA', 'IR POR EL TECHO', 'boca abajo, en un túnel'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
