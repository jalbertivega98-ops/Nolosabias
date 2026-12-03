// NO LO SABÍAS — «Las agujetas no son ácido láctico»
// El lactato se elimina en ~1 h tras el ejercicio; las agujetas (DOMS) aparecen a las 12–24 h y alcanzan su pico a las 24–72 h.
// Causa: microlesiones de las fibras en contracciones excéntricas (frenar un peso mientras el músculo se alarga), inflamación y sensibilización nerviosa.
// Efecto de la serie repetida: tras una primera sesión, la misma carga produce mucho menos dolor. El agua con azúcar no tiene ningún efecto demostrado.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, rng, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, bigStat, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .035);
studioLights(scene);
const stage = makeStage(3); scene.add(stage);
const man = makeMannequin(); scene.add(man); const J = man.userData.J;
// mancuerna en la mano derecha
const dumb = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: .35, metalness: .7 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .34, 12), m); bar.rotation.z = Math.PI / 2; dumb.add(bar);
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .06, 24), m); d.rotation.z = Math.PI / 2; d.position.x = s * .14; dumb.add(d); } }
dumb.position.set(0, -.07, .02); J.rHand.add(dumb);
// bíceps en rayos X (dentro del brazo derecho)
const bicepMat = xray([1.6, .45, .3]); const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .16, 8, 16), bicepMat); bicep.position.set(0, -.15, .03); J.rSh.add(bicep);
const crystals = []; { const r = rng(7); const cm = new THREE.MeshStandardMaterial({ color: 0xdff4ff, emissive: 0x6fb6ff, emissiveIntensity: 1.4, roughness: .1, transparent: true });
  for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.012 + r() * .012), cm); c.position.set((r() - .5) * .07, -.06 - r() * .2, (r() - .5) * .07 + .02); c.userData.v = V3((r() - .5), r() * .5, (r() - .5)).multiplyScalar(.6); J.rSh.add(c); crystals.push(c); } }

// --- fibras musculares al microscopio
const fib = new THREE.Group(); fib.position.set(0, 50, 0); scene.add(fib);
const stripe = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 256; i++) { const v = 120 + 80 * Math.sin(i / 256 * Math.PI * 2 * 16); x.fillStyle = `rgb(${v * 1.3 | 0},${v * .35 | 0},${v * .35 | 0})`; x.fillRect(i, 0, 1, 8); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const fibMat = new THREE.MeshStandardMaterial({ map: stripe, roughness: .5, emissive: 0x3a0806, emissiveIntensity: .6 });
const fibers = []; { const r = rng(3); for (let i = 0; i < 37; i++) { const a = i * 2.399, rad = Math.sqrt(i) * .36; const y = Math.sin(a) * rad, z = Math.cos(a) * rad;
  const tear = r() < .3 && i > 3; const parts = [];
  for (const s of tear ? [-1, 1] : [0]) { const L = tear ? 4.6 : 10; const m = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, L, 18), fibMat); m.rotation.z = Math.PI / 2; m.position.set(s * (L / 2 + .02), y, z); fib.add(m); parts.push(m); }
  const glow = glowSprite([2.2, .5, .25], 0); glow.position.set(0, y, z + .1); fib.add(glow); fibers.push({ parts, tear, y, z, glow, ph: r() }); } }
const nerve = (() => { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(V3(lerp(-5, 5, u), 2.6 + Math.sin(u * 9) * .25, 1.6 + Math.cos(u * 6) * .2)); } const c = new THREE.CatmullRomCurve3(pts);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 120, .05, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.6, .4), transparent: true })); fib.add(m); return m; })();

// --- vaso de agua con azúcar
const glass = new THREE.Group(); glass.position.set(60, 0, 0); scene.add(glass);
{ const gm = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, roughness: .05, transmission: .9, thickness: .1, transparent: true, opacity: .35, side: THREE.DoubleSide });
  glass.add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .34, 1.1, 48, 1, true), gm)); const w = new THREE.Mesh(new THREE.CylinderGeometry(.4, .34, .8, 48), new THREE.MeshStandardMaterial({ color: 0x5aa8ff, transparent: true, opacity: .35, roughness: .1 })); w.position.y = -.15; glass.add(w);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0xc0c6cf, metalness: .9, roughness: .2 })); st.position.set(.15, .25, 0); st.rotation.z = -.25; glass.add(st); }
const cubes = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: .9 })); glass.add(c); cubes.push(c); }
const glassStage = makeStage(1.4); glassStage.position.set(60, -.56, 0); scene.add(glassStage);

const PS = new Particles(6000, { size: .06, seed: 5 }); scene.add(PS.obj);

function curl(k) { return { shF: [.05, .1], shA: [.12, .12], elb: [.2, lerp(.2, 2.3, k)], hdF: .05 }; }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .05; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1;
  for (const c of ['lactic', 'eccentric', 'inflam', 'sugar', 'bout', 'fix', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  man.visible = stage.visible = true; fib.visible = glass.visible = glassStage.visible = false; bicep.visible = false; crystals.forEach(c => c.visible = false); dumb.visible = true; man.position.set(0, 0, 0); man.rotation.y = 0;
  PS.begin(); PS.mat.size = .06; const hud = [];

  if (t < TL.lactic) { // gancho: los cristales se rompen
    const k = .5 + .5 * Math.sin(t * 2.6 - 1.2); setPose(man, curl(k)); bicep.visible = true; bicepMat.uniforms.uA.value = .8;
    const shatter = smooth(1.6, 2.6, t);
    crystals.forEach(c => { c.visible = true; const d = c.userData.v.clone().multiplyScalar(shatter * 1.2); c.position.add(d.multiplyScalar(.02)); c.material.opacity = 1 - smooth(2.4, 3.2, t); c.rotation.x = t * 3; c.rotation.y = t * 2; });
    camOrbit(V3(-.15, 1.3, 0), lerp(2.6, 2.1, smooth(0, 3, t)), lerp(-.7, -.5, t / 4), .12, 35); fade = 1 - smooth(0, .25, t);
    hud.push(() => { mythCross('CRISTALES DE ÁCIDO LÁCTICO', 300, smooth(0, .2, t), smooth(1.3, 1.9, t)); mythCross('AGUA CON AZÚCAR', 400, smooth(2.6, 2.9, t), smooth(3.4, 4.0, t)); stamp('MITO', W / 2, 1500, smooth(1.8, 2.1, t), -.08, '#ff5a40', 100); });
  } else if (t < TL.eccentric) { // gráfica: lactato vs agujetas
    const lt = t - TL.lactic; setPose(man, mixPose(curl(0), { spF: .1, hdF: .2, elb: [.4, .4], shF: [.1, .1] }, smooth(0, 1, lt))); dumb.visible = false;
    camOrbit(V3(0, 1, 0), 5.2, .6 + lt * .03, .15, 35); expo = .55;
    const span = TL.eccentric - TL.lactic;
    hud.push(() => { const a = smooth(.1, .5, lt); const x0 = 120, x1 = 960, y0 = 1180, y1 = 760; const X = h => lerp(x0, x1, h / 72), Y = v => lerp(y0, y1, v);
      g2.save(); g2.globalAlpha = a; g2.strokeStyle = 'rgba(255,255,255,.5)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x0, y1 - 40); g2.lineTo(x0, y0); g2.lineTo(x1, y0); g2.stroke(); g2.restore();
      [[0, '0 h'], [1, '1 h'], [24, '24 h'], [48, '48 h'], [72, '72 h']].forEach(([h, s]) => txt(s, X(h), y0 + 36, 24, { weight: 300, alpha: a * .8 }));
      const draw = (f, col, upto, w = 8) => { g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = w; g2.shadowColor = col; g2.shadowBlur = 16; g2.beginPath(); for (let h = 0; h <= upto; h += .25) { const p = [X(h), Y(f(h))]; h ? g2.lineTo(...p) : g2.moveTo(...p); } g2.stroke(); g2.restore(); };
      const lac = h => h < .2 ? h / .2 : Math.exp(-(h - .2) * 2.6); const doms = h => h < 6 ? 0 : Math.pow(Math.max(0, (h - 6) / 30), 2) * Math.exp(-Math.max(0, h - 36) / 14) * .95;
      draw(lac, '#7fd4ff', lerp(0, 72, smooth(.4, 2.6, lt))); draw(doms, '#ff7a4a', lerp(0, 72, smooth(span * .45, span * .9, lt)));
      txt('ÁCIDO LÁCTICO', X(3), Y(.95), 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: a * smooth(.6, 1, lt), fill: '#7fd4ff' });
      txt('AGUJETAS', X(40), Y(.98), 30, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt), fill: '#ff7a4a' });
      two(null, 'SE LIMPIA EN', '1 HORA', win(lt, .2, span * .48), 360); two(null, 'LAS AGUJETAS LLEGAN', 'AL DÍA SIGUIENTE', smooth(span * .5, span * .6, lt), 360); });
  } else if (t < TL.inflam) { // excéntrico: bajar el peso → microrroturas
    const lt = t - TL.eccentric, span = TL.inflam - TL.eccentric;
    if (lt < span * .45) { const k = 1 - smooth(.2, span * .42, lt); setPose(man, curl(k)); bicep.visible = true; bicepMat.uniforms.uA.value = 1; bicep.scale.y = lerp(1, 1.5, 1 - k);
      camOrbit(V3(-.15, 1.2, 0), 2.4, -.8 + lt * .03, .1, 35);
      hud.push(() => { two(null, 'EL MÚSCULO FRENA', 'MIENTRAS SE ESTIRA', smooth(.3, .6, lt), 300); txt('FASE EXCÉNTRICA', W / 2, 1500, 34, { spacing: 8, alpha: smooth(.8, 1.1, lt), fill: '#e3a372' }); });
    } else { const u = lt - span * .45; man.visible = stage.visible = false; fib.visible = true; nerve.visible = false;
      const tear = smooth(.4, 2.2, u); fibers.forEach(f => { if (f.tear) { f.parts[0].position.x = -(2.32 + tear * .35); f.parts[1].position.x = 2.32 + tear * .35; f.glow.scale.setScalar(tear * 1.6 * (.8 + .2 * Math.sin(t * 6 + f.ph * 9))); } });
      camOrbit(V3(0, 50, 0), lerp(13, 9, smooth(0, 4, u)), .9 + u * .05, .25, 35); bloomS = .8;
      hud.push(() => { two('AL MICROSCOPIO', 'MICRORROTURAS', 'EN LAS FIBRAS', smooth(.2, .5, u), 300); }); }
  } else if (t < TL.sugar) { // inflamación y nervios
    const lt = t - TL.inflam; man.visible = stage.visible = false; fib.visible = true; nerve.visible = true;
    fibers.forEach(f => { if (f.tear) { f.parts[0].position.x = -2.67; f.parts[1].position.x = 2.67; f.glow.scale.setScalar(1.6 + .5 * Math.sin(t * 5 + f.ph * 9)); } });
    nerve.material.color.setRGB(2 + Math.sin(t * 12) * .6, 1.5, .4); nerve.material.opacity = smooth(TL.inflam + 2, TL.inflam + 3, t);
    // células reparadoras que acuden a las roturas
    const tears = fibers.filter(f => f.tear); for (let i = 0; i < 1600; i++) { const s = PS.seed, q = i * 4; const f = tears[i % tears.length]; const age = fract(s[q] + t * .25); const a = s[q + 1] * 6.28;
      const r = lerp(4.5, .25, easeOut(age)); PS.push(Math.cos(a) * r * .4, 50 + f.y + Math.sin(a) * r * .6, f.z + Math.cos(a * 1.7) * r * .5, .3 * age + .2, 1.2 * age + .2, .7); }
    PS.mat.size = .14; camOrbit(V3(0, 50.4, 0), lerp(9, 8, smooth(0, 6, lt)), 1.1 + lt * .04, .32, 35); bloomS = .8;
    hud.push(() => { two(null, 'LLEGAN CÉLULAS', 'A REPARAR', win(lt, .2, 3.4), 300); two(null, 'LA ZONA SE INFLAMA', null, win(lt, 3.4, 5.6), 300); two(null, 'NERVIOS', 'HIPERSENSIBLES', smooth(5.6, 5.9, lt), 300);
      txt('DUELE AL MOVERTE, NO EN REPOSO', W / 2, 1520, 34, { weight: 600, spacing: 2, alpha: smooth(TL.sugar - TL.inflam - 2.4, TL.sugar - TL.inflam - 2, lt) }); });
  } else if (t < TL.bout) { // agua con azúcar
    const lt = t - TL.sugar; man.visible = stage.visible = false; glass.visible = glassStage.visible = true;
    cubes.forEach((c, i) => { const d = smooth(.2 + i * .35, .9 + i * .35, lt); c.position.set((i - 1) * .12, lerp(1.4 + i * .3, -.35 + i * .05, d), (i % 2) * .08); c.rotation.set(lt * 2 + i, lt * 1.3, 0); c.scale.setScalar(1 - smooth(2, 4.5, lt) * .8); });
    for (let i = 0; i < 700; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + lt * .15); const a = s[q + 1] * 6.28, r = Math.sqrt(s[q + 2]) * .36; const f = smooth(1.2, 2.2, lt) * .5; PS.push(60 + Math.cos(a) * r, -.5 + age * .65, Math.sin(a) * r, f, f, f); }
    PS.mat.size = .03; camOrbit(V3(60, .1, 0), lerp(3.6, 3, smooth(0, 4, lt)), .3 + lt * .05, .22, 35);
    hud.push(() => { two(null, '¿Y EL AGUA', 'CON AZÚCAR?', win(lt, .05, 1.8), 300); stamp('MITO', W / 2, 330, smooth(1.9, 2.2, lt), -.08, '#ff5a40', 110);
      two(null, 'EL AZÚCAR NO LLEGA', 'A NINGUNA MICRORROTURA', smooth(3.2, 3.5, lt), 1450, 44); });
  } else if (t < TL.fix) { // efecto de la serie repetida
    const lt = t - TL.bout, span = TL.fix - TL.bout; setPose(man, curl(.5 + .5 * Math.sin(lt * 3))); camOrbit(V3(0, 1.1, 0), 4.6, .4 + lt * .04, .12, 35); expo = .85;
    hud.push(() => { two(null, 'EL MÚSCULO', 'APRENDE', smooth(.1, .4, lt), 300);
      const a = smooth(span * .35, span * .45, lt), b = smooth(span * .55, span * .65, lt);
      card('1.ª VEZ', null, null, 0);
      bigBar(1330, '1.ª VEZ', 1, a, '#ff7a4a'); bigBar(1480, '2.ª VEZ', .18 * b + (1 - b) * 0, a, '#7fd4ff'); txt('CASI SIN AGUJETAS', W / 2, 1600, 34, { font: 'Montserrat', weight: 800, alpha: b, fill: '#7fd4ff' }); });
  } else if (t < TL.you) { // qué ayuda
    const lt = t - TL.fix; setPose(man, gait(lt * .9, 0)); man.position.z = -1.5 + lt * .35; camOrbit(V3(0, 1, man.position.z), 4.8, .9, .1, 35);
    const span = TL.you - TL.fix;
    hud.push(() => { two(null, '¿LO QUE SÍ AYUDA?', null, smooth(0, .3, lt), 300);
      ['MOVERTE SUAVE', 'DORMIR', 'DARLE TIEMPO', 'SUBIR LA CARGA POCO A POCO'].forEach((s, i) => txt('✓  ' + s, W / 2, 1300 + i * 82, i === 3 ? 38 : 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.12 + i * .2), span * (.12 + i * .2) + .3, lt), fill: i % 2 ? copperGrad(200, 880, 1300 + i * 82, .5) : '#fff' })); });
  } else if (t < TL.brand) { // pregunta
    const lt = t - TL.you; setPose(man, mixPose(curl(.3), { shF: [.1, .2], elb: [.2, 2.2], hdF: -.1 }, .5)); camOrbit(V3(0, 1.1, 0), 4.2, -.3 + lt * .05, .1, 35);
    hud.push(() => { two(null, '¿QUÉ EJERCICIO TE DEJA', 'MÁS AGUJETAS?', smooth(.1, .4, lt), 320, 48); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; setPose(man, curl(0)); camOrbit(V3(0, 1, 0), 6 + lt * .3, .5, .15, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function bigBar(y, label, frac, a, col) { if (a <= .01) return; txt(label, 140, y - 40, 30, { align: 'left', font: 'Montserrat', weight: 800, alpha: a });
  g2.save(); g2.globalAlpha = a * .2; g2.fillStyle = '#fff'; g2.fillRect(140, y, 800, 34); g2.globalAlpha = a; g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 18; g2.fillRect(140, y, 800 * clamp(frac), 34); g2.restore(); }
function renderCover() { renderFrame(TL.inflam + 6.5); coverText('LAS AGUJETAS', 'NO SON ESO', 'ni el agua con azúcar sirve'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
