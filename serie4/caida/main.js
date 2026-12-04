// NO LO SABÍAS — «Caer 2 metros puede ser peor que caer 10» (factor de caída en escalada)
// Factor de caída = altura de la caída / longitud de cuerda que la absorbe. Máximo en escalada con cuerda: 2 (caer por debajo de la reunión sin seguro intermedio).
// Cuerda dinámica (UIAA 101 / EN 892): se alarga y disipa energía; la fuerza de choque depende del factor, no de la altura absoluta.
// Cuerda estática (EN 1891) apenas se estira: no apta para escalar de primero.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, easeIn, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .02);
const L = studioLights(scene); L.key.position.set(-4, 8, 6);
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v); }
const fbm = (x, z) => vnoise(x, z) * .5 + vnoise(x * 2.1, z * 2.1) * .25 + vnoise(x * 4.3, z * 4.3) * .125 + vnoise(x * 9.1, z * 9.1) * .07;
const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
function rockWall(w, h, y0) { const g = new THREE.PlaneGeometry(w, h, Math.round(w * 6), Math.round(h * 6)); const p = g.attributes.position; const col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const n = fbm(x * .9 + 3, y * .9); p.setZ(i, (n - .5) * .5); const k = .6 + n * .55; col.push(.42 * k, .37 * k, .33 * k); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, rockMat); m.position.set(0, y0 + h / 2, -.15); return m; }
scene.add(rockWall(16, 72, -2));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: .8 })); ground.rotation.x = -Math.PI / 2; ground.position.z = 10; scene.add(ground);
// chapas (seguros) y reunión
const steel = new THREE.MeshStandardMaterial({ color: 0xc9d2dc, metalness: .9, roughness: .25 });
const copperM = new THREE.MeshStandardMaterial({ color: 0xc8743f, metalness: .4, roughness: .35, emissive: 0xc8743f, emissiveIntensity: .25 });
function bolt(x, y) { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 8, 20), steel); g.add(r);
  const c = new THREE.Mesh(new THREE.TorusGeometry(.06, .01, 8, 20), copperM); c.scale.set(.6, 1.3, 1); c.position.y = -.1; c.rotation.y = Math.PI / 2; g.add(c); g.position.set(x, y, .12); scene.add(g); return g; }
const B1 = bolt(0, 30); bolt(.3, 25); bolt(-.2, 20); bolt(.2, 14); bolt(0, 8); bolt(.2, 3);
const ANC = V3(-.1, 56, .14); const anchor = new THREE.Group(); scene.add(anchor); anchor.position.copy(ANC);
for (const dx of [-.15, .15]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.06, .014, 8, 20), steel); r.position.x = dx; anchor.add(r); }
const ancGlow = glowSprite([2.2, .5, .3], 1.6); anchor.add(ancGlow);
const bolt2 = bolt(.15, 57.6); // primer seguro al salir de la reunión
// escaladores
const climber = makeMannequin(); scene.add(climber); const belayer = makeMannequin({ color: 0x7f8da6 }); scene.add(belayer);
const backGlow = glowSprite([2.2, .5, .3], .9); climber.userData.J.chest.add(backGlow); backGlow.position.z = -.12;
const belGlow = glowSprite([2.2, .5, .3], .9); belayer.userData.J.chest.add(belGlow);
// cuerda: tubo reconstruido cada fotograma
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe8803c, roughness: .6, emissive: 0xe8803c, emissiveIntensity: .35 });
let rope = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat); scene.add(rope);
function setRope(pts, r = .022) { rope.geometry.dispose(); const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); rope.geometry = new THREE.TubeGeometry(c, Math.max(24, pts.length * 12), r, 6); }
const PS = new Particles(1500, { size: .04, seed: 8 }); scene.add(PS.obj);

// poses (mira a la pared: ry = π)
const climbPose = ph => { const s = Math.sin(ph * Math.PI * 2); return { ry: Math.PI, rx: .12, y: -.1, spF: .1, hdF: -.35,
  shF: [2.6 + s * .3, 2.6 - s * .3], shA: [.4, .4], elb: [.5 - s * .3, .5 + s * .3], hipF: [.9 + s * .5, .9 - s * .5], hipA: [.45, .45], knee: [1.2 + s * .5, 1.2 - s * .5], ank: [.3, .3] }; };
const fallPose = k => ({ ry: Math.PI, rx: -.25 * k, y: -.1, spF: -.1, hdF: .2, shF: [1.2 + .8 * k, 1.4 + .6 * k], shA: [.9, .9], elb: [.3, .4], hipF: [.6, .3], hipA: [.3, .3], knee: [.8, .5], ank: [.2, .2] });
const hangPose = { ry: Math.PI, rx: -.15, y: -.15, spF: .15, hdF: -.3, shF: [2.2, .5], shA: [.3, .3], elb: [.4, 1.2], hipF: [1.3, 1.3], hipA: [.3, .3], knee: [1.3, 1.3], ank: [.3, .3] };
const belayStand = { ry: Math.PI - .3, hdF: -.5, shF: [.6, .9], elb: [1.3, 1.5], hipF: [.1, -.1], knee: [.15, .1] };
// coloca el maniquí por la posición de la cadera (arnés)
function placeAt(m, p) { m.position.set(p.x, p.y - .98, p.z); }

// caída con frenada de cuerda: devuelve altura del arnés. y0 inicio, yBolt punto de anclaje, Lrope cuerda entre anclaje y escalador al inicio de la caída medida por debajo del anclaje
function fallY(lt, t0, y0, yLow, stretch) { const tt = lt - t0; if (tt < 0) return { y: y0, k: 0, jerk: 0 };
  const g = 9.8, free = y0 - yLow, tf = Math.sqrt(2 * free / g); if (tt < tf) return { y: y0 - .5 * g * tt * tt, k: tt / tf, jerk: 0 };
  const u = tt - tf; const w = 2 * Math.PI / Math.max(.25, stretch * 1.4), dec = stretch > .5 ? 2.2 : 5; const v0 = g * tf;
  const amp = v0 / w; const y = yLow - amp * Math.exp(-dec * u) * Math.sin(w * u) - stretch * .4 * (1 - Math.exp(-dec * u));
  return { y, k: 1, jerk: Math.exp(-dec * u * 2) }; }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 400; let flash = 0, fade = 0, expo = 1, bloomS = .5;
  for (const c of ['factor', 'rope', 'worst', 'force', 'fix', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  const hud = []; PS.begin(); belayer.visible = false; ancGlow.visible = false; backGlow.visible = belGlow.visible = false; bolt2.visible = false; rope.visible = true;
  const belG = V3(1.2, 1, 1.2); // asegurador en el suelo

  if (t < TL.factor) { // gancho: dos caídas
    const lt = t; const yTop = 33; const f = fallY(lt, .7, yTop, 27, 1.3); placeAt(climber, V3(0, f.y, .5)); setPose(climber, lt < .7 ? climbPose(lt * .8) : fallPose(f.k));
    setRope([belG, V3(.1, 3, .15), V3(0, 14, .15), V3(0, 30, .15), V3(0, f.y + .02, .45)]);
    camOrbit(V3(0, lerp(31, 28.5, smooth(.6, 2, lt)), 0), 9, .35, -.05, 40); fade = 1 - smooth(0, .2, t);
    hud.push(() => { txt('CAER 2 METROS', W / 2, 300, 64, { font: 'Montserrat', weight: 800, alpha: smooth(0, .2, t) });
      txt('PUEDE SER PEOR QUE', W / 2, 380, 40, { weight: 600, alpha: smooth(.3, .5, t) });
      txt('CAER 10', W / 2, 470, 88, { font: 'Montserrat', weight: 800, alpha: smooth(.6, .8, t), fill: copperGrad(250, 830, 470, .5) });
      stamp('FACTOR DE CAÍDA', W / 2, 1560, smooth(2.3, 2.6, t), -.06, '#ff6a4a', 60); });
  } else if (t < TL.rope) { // fórmula
    const lt = t - TL.factor, span = TL.rope - TL.factor; const cy = 31 + lt * .12; placeAt(climber, V3(0, cy, .5)); setPose(climber, climbPose(lt * .45));
    setRope([belG, V3(.1, 3, .15), V3(0, 14, .15), V3(0, 30, .15), V3(0, cy - .1, .45)]); camOrbit(V3(0, cy - .9, 0), 7.5 + lt * .1, -.5 + lt * .04, .05, 40); expo = .7;
    hud.push(() => { two(null, 'NO IMPORTA CUÁNTO CAES', 'SINO CUÁNTA CUERDA TE FRENA', smooth(.1, .4, lt), 290, 44);
      const a = smooth(span * .38, span * .45, lt); if (a > .01) { g2.save(); g2.globalAlpha = a * .85; g2.fillStyle = 'rgba(6,12,24,.8)'; g2.strokeStyle = 'rgba(227,163,114,.8)'; g2.lineWidth = 2; g2.beginPath(); g2.roundRect(110, 1290, 860, 400, 30); g2.fill(); g2.stroke(); g2.restore();
        txt('FACTOR DE CAÍDA', W / 2, 1350, 28, { spacing: 8, alpha: a, fill: '#e3a372' });
        txt('ALTURA DE LA CAÍDA', W / 2, 1450, 46, { font: 'Montserrat', weight: 800, alpha: a });
        g2.save(); g2.globalAlpha = a; g2.fillStyle = '#e3a372'; g2.fillRect(190, 1505, 700 * easeOut(smooth(span * .45, span * .6, lt)), 6); g2.restore();
        txt('CUERDA SOLTADA', W / 2, 1570, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt), fill: copperGrad(250, 830, 1570, .5) });
        txt('la que se estira para frenarte', W / 2, 1640, 30, { weight: 300, alpha: smooth(span * .65, span * .75, lt) }); } });
  } else if (t < TL.worst) { // caída larga, factor bajo
    const lt = t - TL.rope, span = TL.worst - TL.rope; const t0 = span * .32; const f = fallY(lt, t0, 35, 25, 2.6); const cy = f.y;
    placeAt(climber, V3(0, cy, .5)); setPose(climber, lt < t0 ? climbPose(lt * .5) : f.k < 1 ? fallPose(f.k) : mixPose(fallPose(1), hangPose, smooth(0, 1.2, lt - t0 - 1.4)));
    setRope([belG, V3(.1, 3, .15), V3(0, 14, .15), V3(.05, 30, .15), V3(0, Math.max(cy, 30.1) - .05, .4), V3(0, cy - .02, .45)].filter((p, i, a) => i < 4 || p.y < 30 || i === a.length - 1));
    camOrbit(V3(0, lerp(33, 26, smooth(t0, t0 + 1.8, lt)), 0), 10, .4, -.02, 42); expo = .85;
    hud.push(() => { two(null, 'LA CUERDA ES UN MUELLE', 'SE ESTIRA Y SE TRAGA EL GOLPE', smooth(.1, .4, lt), 290, 44);
      const a = smooth(span * .55, span * .62, lt); txt('10 m ÷ 40 m', W / 2, 1450, 76, { font: 'Montserrat', weight: 800, alpha: a });
      txt('= 0,25', W / 2, 1560, 96, { font: 'Montserrat', weight: 800, alpha: smooth(span * .62, span * .7, lt), fill: copperGrad(300, 780, 1560, .5) });
      stamp('FRENAZO SUAVE', W / 2, 1720, smooth(span * .75, span * .82, lt), -.05, '#5ee08a', 52); });
  } else if (t < TL.force) { // factor 2 bajo la reunión
    const lt = t - TL.worst, span = TL.force - TL.worst; belayer.visible = true; ancGlow.visible = false;
    placeAt(belayer, V3(.75, ANC.y - 1.05, .55)); setPose(belayer, { ...hangPose, ry: Math.PI + .3, shF: [1.2, .9], elb: [1.2, 1.4] });
    const t0 = span * .52; const f = fallY(lt, t0, ANC.y + 1.1, ANC.y - .9, .35); const cy = lt < t0 ? ANC.y - .2 + smooth(0, t0 * .8, lt) * 1.3 : f.y;
    placeAt(climber, V3(-.45, cy, .5)); setPose(climber, lt < t0 ? climbPose(lt * .5) : f.k < 1 ? fallPose(f.k) : mixPose(fallPose(1), hangPose, smooth(0, .8, lt - t0 - .8)));
    const dev = V3(.6, ANC.y - .55, .45); setRope([dev, ANC.clone().add(V3(0, 0, .05)), V3(-.45, cy - .02, .45)]);
    camOrbit(V3(.1, ANC.y - .3, 0), 6.2, -.3 + lt * .02, .08, 42); flash = Math.max(flash, lt > t0 + .64 && lt < t0 + .9 ? .5 : 0);
    hud.push(() => { two('VÍA LARGA', 'SALES DE LA REUNIÓN', 'SIN PONER NINGÚN SEGURO', smooth(.1, .4, lt), 290, 44);
      callout(ANC, 140, -160, 'REUNIÓN', 'el anclaje', smooth(.6, 1, lt) * (1 - smooth(t0 - .3, t0, lt)));
      const a = smooth(t0 + .8, t0 + 1.1, lt); txt('2 m ÷ 1 m', W / 2, 1420, 76, { font: 'Montserrat', weight: 800, alpha: a });
      stamp('FACTOR 2', W / 2, 1560, smooth(t0 + 1.4, t0 + 1.7, lt), -.06, '#ff5a40', 80); txt('EL PEOR CASO', W / 2, 1690, 44, { font: 'Montserrat', weight: 800, alpha: smooth(t0 + 1.8, t0 + 2.1, lt) }); });
  } else if (t < TL.fix) { // el tirón
    const lt = t - TL.force; belayer.visible = true; ancGlow.visible = backGlow.visible = belGlow.visible = true; const pulse = .6 + .4 * Math.sin(lt * 9);
    ancGlow.material.opacity = pulse; backGlow.material.opacity = pulse * smooth(.6, .9, lt); belGlow.material.opacity = pulse * smooth(.3, .6, lt);
    placeAt(belayer, V3(.75, ANC.y - 1.05, .55)); setPose(belayer, { ...hangPose, ry: Math.PI + .3, shF: [1.2, .9], elb: [1.2, 1.4], spF: .3 });
    const cy = ANC.y - 1.1 + Math.sin(lt * 3) * .02 * Math.exp(-lt); placeAt(climber, V3(-.45, cy, .5)); setPose(climber, hangPose);
    setRope([V3(.6, ANC.y - .55, .45), ANC.clone().add(V3(0, 0, .05)), V3(-.45, cy - .02, .45)]);
    camOrbit(V3(.15, ANC.y - .9, 0), 8.2, .12 - lt * .03, .02, 42); expo = .8;
    hud.push(() => { two(null, 'EL TIRÓN LLEGA', 'DE GOLPE A TODO', smooth(.1, .4, lt), 290, 48);
      callout(ANC, 150, -120, 'ANCLAJE', null, smooth(.2, .5, lt), '#ff6a4a');
      callout(belayer.userData.J.chest.getWorldPosition(V3(0, 0, 0)), 40, 260, 'ASEGURADOR', null, smooth(.5, .8, lt), '#ff6a4a');
      callout(climber.userData.J.chest.getWorldPosition(V3(0, 0, 0)), -40, 340, 'TU ESPALDA', null, smooth(.8, 1.1, lt), '#ff6a4a'); });
  } else if (t < TL.you) { // la solución
    const lt = t - TL.fix, span = TL.you - TL.fix; belayer.visible = true; bolt2.visible = true; placeAt(belayer, V3(.75, ANC.y - 1.05, .55)); setPose(belayer, { ...hangPose, ry: Math.PI + .3, shF: [1.2, .9], elb: [1.2, 1.4] });
    const cy = ANC.y - .2 + smooth(0, span * .5, lt) * 1.9; placeAt(climber, V3(0, cy, .5));
    const clip = smooth(span * .4, span * .55, lt) * (1 - smooth(span * .62, span * .72, lt)); setPose(climber, mixPose(climbPose(lt * .5), { ...climbPose(0), shF: [2.9, 1.2], elb: [.4, .3] }, clip));
    const through = lt > span * .55; const pts = [V3(.6, ANC.y - .55, .45), ANC.clone().add(V3(0, 0, .05))]; if (through) pts.push(V3(.15, 57.5, .14)); pts.push(V3(0, cy - .02, .45)); setRope(pts);
    camOrbit(V3(0, ANC.y + .9, 0), 8.2, -.3 + lt * .03, .1, 42);
    hud.push(() => { two('LA SOLUCIÓN', 'EL PRIMER SEGURO', 'CUANTO ANTES', smooth(.1, .4, lt), 290, 48);
      callout(V3(.15, 57.6, .14), 160, -60, 'PRIMER SEGURO', 'el factor baja', smooth(span * .55, span * .65, lt) * (1 - smooth(span * .7, span * .75, lt)), '#5ee08a');
      mythCross('CUERDA ESTÁTICA', 1560, smooth(span * .72, span * .8, lt), smooth(span * .84, span * .95, lt)); txt('NUNCA PARA ESCALAR', W / 2, 1650, 36, { weight: 600, alpha: smooth(span * .86, span * .95, lt), fill: '#ff6a4a' }); });
  } else if (t < TL.brand) { const lt = t - TL.you; const cy = 31 + lt * .15; placeAt(climber, V3(0, cy, .5)); setPose(climber, climbPose(lt * .45));
    setRope([belG, V3(.1, 3, .15), V3(0, 14, .15), V3(0, 30, .15), V3(0, cy - .1, .45)]); camOrbit(V3(0, cy - .3, 0), 6, .5 - lt * .05, -.15, 42);
    hud.push(() => { two(null, '¿CUÁL HA SIDO', 'TU PEOR VUELO?', smooth(.1, .4, lt), 320, 56); txt('Cuéntanoslo 👇', W / 2, 1540, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; const cy = 31.8 + lt * .1; placeAt(climber, V3(0, cy, .5)); setPose(climber, climbPose(lt * .3)); setRope([belG, V3(.1, 3, .15), V3(0, 14, .15), V3(0, 30, .15), V3(0, cy - .1, .45)]);
    camOrbit(V3(0, cy - 2, 0), 10 + lt, .3, -.3, 42); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  // magnesio que cae en las caídas
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(1.2); coverText('CAER 2 METROS', 'ES PEOR QUE 10', 'el factor de caída explicado'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
