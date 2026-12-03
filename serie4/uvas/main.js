// NO LO SABÍAS — «Navidad: uvas, chocolate y xilitol» (perros 3D)
// Wegenast et al. 2021-2022 (JAVMA, carta + caso; ASPCA APCC): ácido tartárico como causa probable de la toxicidad de uvas/pasas (fallo renal agudo).
// Noble et al. 2017 (Vet Record, UK): consultas por chocolate ~4× más probables en Navidad. Teobromina: más en chocolate negro.
// Xilitol: liberación de insulina → hipoglucemia en 10-60 min. Huesos cocinados se astillan; Allium (cebolla, ajo) → anemia hemolítica.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, ENV } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, bars } from '../../perros3d/render/extras.js';

const CUTS = ['grapes', 'tartaric', 'choco', 'xylitol', 'bones', 'tip', 'you', 'brand'];
const std = (c, r = .5, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMap: ENV, envMapIntensity: .6, emissive: c, emissiveIntensity: e });
function group(build) { const g = new THREE.Group(); build(g); g.visible = false; scene.add(g); return g; }
const grapes = group(g => { const m = std(0x6a2a7a, .25, .05); const R = [[0, 0], [.75, 0], [-.75, 0], [.38, .65], [-.38, .65], [0, 1.3], [.38, -.65], [-.38, -.65], [0, -1.3], [.9, .7], [-.9, .7]];
  let y = 0; for (let row = 0; row < 4; row++) { const n = 5 - row; for (let i = 0; i < n; i++) { const a = i / n * TAU + row; const r = (4 - row) * .32; const s = new THREE.Mesh(new THREE.SphereGeometry(.42, 18, 12), m); s.scale.set(1, 1.15, 1); s.position.set(Math.cos(a) * r, .45 + row * .62, Math.sin(a) * r); g.add(s); } }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 1, 6), std(0x5a4020, .8)); st.position.y = 3.1; g.add(st); });
const choco = group(g => { const m = std(0x6a3418, .3, .12); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, .45, 1.1), m); b.position.set(-1.7 + i * 1.15, .25, -.6 + j * 1.15); g.add(b); }
  const wr = new THREE.Mesh(new THREE.BoxGeometry(4.8, .5, 1.2), std(0xc8301a, .5)); wr.position.set(.5, .25, -.6 + 1.15 * 2.2); g.add(wr); });
const turron = group(g => { const b = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 2), std(0xe8d0a0, .7)); b.position.y = .7; g.add(b); for (let i = 0; i < 14; i++) { const a = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), std(0xa8743a, .6)); a.position.set(-2 + Math.random() * 4, .7 + (Math.random() - .5), 1.0); g.add(a); }
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.62, .5, 2.02), std(0x2a6aff, .5, .1)); band.position.y = .7; g.add(band); });
const bone = group(g => { const m = std(0xe8dcc0, .6); const c = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 3.2, 14), m); c.rotation.z = Math.PI / 2; c.position.y = .5; g.add(c);
  for (const x of [-1.7, 1.7]) for (const z of [-.35, .35]) { const s = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), m); s.position.set(x, .5, z); g.add(s); } });
const onion = group(g => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), std(0xb86a3a, .45)); o.scale.set(1, .9, 1); o.position.y = .9; g.add(o); const tip = new THREE.Mesh(new THREE.ConeGeometry(.3, .7, 10), std(0x8a5a2a, .6)); tip.position.y = 2; g.add(tip);
  const ga = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), std(0xf0ece0, .5)); ga.scale.set(1, 1.1, 1); ga.position.set(2.2, .75, .4); g.add(ga); });
const PROPS = [grapes, choco, turron, bone, onion];
function kidneys(cx, cy, a, k, t) { if (a <= .01) return; for (const s of [-1, 1]) { g2.save(); g2.translate(cx + s * 120, cy); g2.scale(s, 1); g2.globalAlpha = a; g2.fillStyle = `rgba(${Math.round(lerp(200, 120, k))},${Math.round(lerp(90, 40, k))},${Math.round(lerp(80, 50, k))},.9)`;
  g2.shadowColor = k > .5 ? RED : '#e88070'; g2.shadowBlur = 20 + 20 * k * (.5 + .5 * Math.sin(t * 6)); g2.beginPath(); g2.ellipse(0, 0, 70, 110, .15, 0, TAU); g2.fill(); g2.globalCompositeOperation = 'destination-out'; g2.beginPath(); g2.ellipse(-62, 0, 24, 36, 0, 0, TAU); g2.fill(); g2.restore(); }
  label('RIÑONES', cx, cy + 160, a, k > .5 ? RED : '#fff', 26); }
function glucose(x, y, w, h, a, k) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = RED; g2.lineWidth = 8; g2.shadowColor = RED; g2.shadowBlur = 16; g2.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60; if (u > k) break; const v = u < .25 ? .8 : lerp(.8, .12, smooth(.25, .7, u)); const px = x + u * w, py = y + h - v * h; i ? g2.lineTo(px, py) : g2.moveTo(px, py); } g2.stroke(); g2.restore();
  txt('AZÚCAR EN SANGRE', x, y - 20, 24, { align: 'left', alpha: a * .8, spacing: 3 }); }
function bigPhone(x, y, a, t) { if (a <= .01) return; g2.save(); g2.translate(x, y); g2.rotate(Math.sin(t * 30) * .08 * (fract(t) < .4 ? 1 : 0)); g2.globalAlpha = a; g2.fillStyle = GREEN; g2.shadowColor = GREEN; g2.shadowBlur = 30; g2.beginPath(); g2.roundRect(-55, -95, 110, 190, 20); g2.fill();
  g2.fillStyle = 'rgba(2,6,14,.85)'; g2.fillRect(-42, -70, 84, 130); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .25;
  key.intensity = 2.2; dog.root.visible = true; U.uC.value.set(0, 0); PROPS.forEach(p => { p.visible = false; p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  const beg = (ph = 0) => ({ sit: 1, headPitch: -.28 + .04 * Math.sin(t * 1.6 + ph), headRoll: .12 * Math.sin(t * .9), ear: .5, tail: { ph: t * 9, amp: .4, up: .3 } });
  if (t < TL.grapes) { // gancho: uvas vs turrón
    const lt = t; place(dog, -1.5, -2.5, .35); dog.pose(beg()); grapes.visible = true; grapes.position.set(2.5, 0, 4); turron.visible = true; turron.position.set(-3.2, 0, 5); turron.rotation.y = .3;
    orbit(lerp(.6, .45, lt / 5), lerp(56, 50, lt / 5), 12, 8, 1, 0);
    hud.push(() => { question('UN PUÑADO DE UVAS', 'PUEDE SER PEOR', smooth(0, .2, t), 280); txt('QUE UN TROZO DE TURRÓN', W / 2, 430, 40, { font: 'Montserrat', weight: 800, alpha: smooth(1.4, 1.7, t) });
      const s = project(V3(2.5, 1.6, 4)); ring(s.x, s.y, 90 + 8 * Math.sin(t * 6), RED, smooth(2.0, 2.3, t)); stamp('NAVIDAD', W / 2, 1560, smooth(2.8, 3.1, lt), -.06, RED, 60); });
  } else if (t < TL.tartaric) { // riñones; muy pocas bastan; nadie sabía por qué
    const lt = t - TL.grapes, span = TL.tartaric - TL.grapes; place(dog, 0, 0, .3); dog.pose({ down: 1, headPitch: .3, ear: -.2, tail: { ph: 0, amp: 0, up: -.2 } }); grapes.visible = true; grapes.position.set(4, 0, 4);
    orbit(lerp(.5, .35, lt / span), 50, 12, 1.5, 0, 0); expo = .85;
    hud.push(() => { const a = smooth(0, .3, lt); question('UVAS Y PASAS', 'DAÑAN LOS RIÑONES', a, 280); kidneys(W / 2, 1420, smooth(.5, .8, lt), smooth(1.4, 2.6, lt), t);
      txt('A ALGUNOS LES BASTAN MUY POCAS', W / 2, 1680, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .45, span * .52, lt), fill: COP }); stamp('¿POR QUÉ?', W / 2, 520, smooth(span * .75, span * .82, lt), -.05, BLUE, 52); });
  } else if (t < TL.choco) { // ácido tartárico
    const lt = t - TL.tartaric; grapes.visible = true; grapes.position.set(0, 0, 0); grapes.rotation.y = lt * .4; dog.root.visible = false;
    orbit(.4 + lt * .04, 16, 5, 1.8, 0, 0); expo = .9;
    hud.push(() => { const a = smooth(0, .3, lt); label('2021 · VETERINARIOS DE EE. UU.', W / 2, 250, a, COP, 26); big('ÁCIDO TARTÁRICO', 335, smooth(.6, .9, lt), null, 66);
      // hexágono de molécula
      g2.save(); g2.globalAlpha = smooth(1.0, 1.4, lt) * .9; g2.strokeStyle = BLUE; g2.lineWidth = 5; g2.shadowColor = BLUE; g2.shadowBlur = 14; const cx = W / 2, cy = 1450;
      const P = [[-150, 0], [-50, -60], [50, 0], [150, -60]]; g2.beginPath(); P.forEach(([x, y], i) => i ? g2.lineTo(cx + x, cy + y) : g2.moveTo(cx + x, cy + y)); g2.stroke();
      for (const [x, y] of P) { g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(cx + x, cy + y, 14, 0, TAU); g2.fill(); } for (const [x, y, s] of [[-50, -60, -1], [50, 0, 1]]) { g2.beginPath(); g2.moveTo(cx + x, cy + y); g2.lineTo(cx + x, cy + y + s * 70); g2.stroke(); g2.fillStyle = RED; g2.beginPath(); g2.arc(cx + x, cy + y + s * 70, 14, 0, TAU); g2.fill(); } g2.restore();
      txt('LOS PERROS LO TOLERAN FATAL', W / 2, 1640, 36, { font: 'Montserrat', weight: 800, alpha: smooth(2.6, 3.0, lt), fill: RED }); cite('Wegenast et al. · JAVMA, 2022', a); });
  } else if (t < TL.xylitol) { // chocolate: teobromina; ×4 en Navidad
    const lt = t - TL.choco, span = TL.xylitol - TL.choco; choco.visible = true; choco.position.set(2.5, 0, 7); choco.scale.setScalar(1.6); choco.rotation.y = -.4; place(dog, -2.5, -1.5, .5); dog.pose({ ...beg(), headPitch: .25, headYaw: .3 });
    orbit(lerp(.55, .4, lt / span), 54, 13, 7, 1, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('¿Y EL CHOCOLATE?', 'TEOBROMINA', a, 280); panel(90, 1200, 900, 470, smooth(.6, .9, lt) * .92);
      bars(200, 1560, 680, 300, [.08, .3, 1], ['BLANCO', 'CON LECHE', 'NEGRO'], smooth(.6, .9, lt) * (1 - smooth(span * .55, span * .6, lt)), ['#e8dcc0', '#a8743a', '#5a2a10'], smooth(.8, 2.4, lt) * 2);
      big('×4 EN NAVIDAD', 1450, smooth(span * .6, span * .66, lt), RED, 76); label('URGENCIAS POR CHOCOLATE', W / 2, 1540, smooth(span * .66, span * .72, lt), '#fff', 26); cite('Noble et al. · Veterinary Record, 2017', smooth(span * .6, span * .66, lt)); });
  } else if (t < TL.bones) { // turrón sin azúcar: xilitol
    const lt = t - TL.xylitol, span = TL.bones - TL.xylitol; turron.visible = true; turron.position.set(0, 0, 0); turron.rotation.y = .4 + lt * .15; orbit(.3, 18, 7, -.5, 0, 0); dog.root.visible = false;
    hud.push(() => { const a = smooth(0, .3, lt); question('TURRÓN SIN AZÚCAR', 'CON XILITOL', a, 280); panel(90, 1260, 900, 420, smooth(.5, .8, lt) * .92); glucose(160, 1340, 760, 280, smooth(.5, .8, lt), smooth(.8, span * .85, lt));
      txt('EN MINUTOS', W / 2, 1760, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .6, span * .7, lt), fill: RED }); });
  } else if (t < TL.tip) { // huesos cocinados; cebolla y ajo
    const lt = t - TL.bones, span = TL.tip - TL.bones; bone.visible = true; bone.position.set(-2.5, 0, 5); bone.rotation.y = .5; onion.visible = true; onion.position.set(3.5, 0, 4);
    place(dog, 0, -3, 0); dog.pose({ ...beg(), headPitch: .3 }); orbit(lerp(.35, .2, lt / span), 44, 13, 4, 1, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('Y FUERA DEL PLATO', 'DEL PERRO…', a, 280);
      item(false, 'HUESOS COCINADOS: SE ASTILLAN', 1480, smooth(.5, .8, lt)); item(false, 'CEBOLLA Y AJO: ROMPEN', 1580, smooth(span * .5, span * .56, lt)); txt('LOS GLÓBULOS ROJOS', 205, 1630, 36, { align: 'left', font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .56, lt) }); });
  } else if (t < TL.you) { // llama al veterinario
    const lt = t - TL.tip; place(dog, 0, 0, .25); dog.pose({ down: 1, headPitch: .2, ear: .1, tail: { ph: 0, amp: 0, up: -.1 } }); orbit(.3, 42, 11, 4, 0, 0); expo = .9;
    hud.push(() => { const a = smooth(0, .3, lt); question('SI SE HA COMIDO ALGO', 'NO ESPERES', a, 280); bigPhone(W / 2, 1440, smooth(.8, 1.1, lt), t); stamp('LLAMA AL VETERINARIO', W / 2, 1640, smooth(1.4, 1.7, lt), -.05, GREEN, 54); });
  } else if (t < TL.brand) { // ¿te mira así cuando comes?
    const lt = t - TL.you; place(dog, 0, 0, 0); dog.pose(beg()); orbit(.0, lerp(42, 36, lt / 4), 14, 8.5, 0, 0); bg.material.uniforms.uWarm.value = .4;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿TU PERRO TE MIRA', 'ASÍ CUANDO COMES?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1600, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; place(dog, 0, 0, 0); dog.pose(beg()); orbit(lt * .05, 36 + lt * 3, 14, 8.5, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(2.4); coverText('UVAS EN NAVIDAD', 'PELIGRO PARA TU PERRO', 'más que un trozo de turrón'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
