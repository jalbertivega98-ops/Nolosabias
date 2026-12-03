// NO LO SABÍAS — «Si tu perro come hierba no está malo» (perros 3D)
// Sueda, Hart y Cliff 2008 (Applied Animal Behaviour Science): 1.571 dueños; 68 % ven comer plantas semanalmente; 8-9 % parecían enfermos antes; 22 % vomitaban después.
// Hipótesis (Hart, UC Davis): conducta heredada de cánidos salvajes para expulsar parásitos intestinales; más frecuente en jóvenes. Adelfa (Nerium oleander): tóxica.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, furLight, ENV, SH, GOLDEN, other } from '../../perros3d/render/stage.js';
import { buildBody } from '../../perros3d/render/body.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, strike } from '../../perros3d/render/extras.js';

const CUTS = ['myth', 'data', 'vomit', 'wolves', 'young', 'tip', 'you', 'brand'];
const grassM = new THREE.MeshStandardMaterial({ color: 0x3c8a32, roughness: 1, envMap: ENV, envMapIntensity: .25 });
const grass = new THREE.Mesh(new THREE.CircleGeometry(24, 64), grassM); grass.rotation.x = -Math.PI / 2; grass.position.y = .03; scene.add(grass);
const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(.09, 1.1, 4), grassM, 1800); { const m = new THREE.Matrix4(); for (let i = 0; i < 1800; i++) { const r = 23 * Math.sqrt(Math.random()), a = Math.random() * TAU; const s = .6 + Math.random() * .9;
  m.makeRotationFromEuler(new THREE.Euler((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5)); m.scale(V3(s, s, s)); m.setPosition(Math.cos(a) * r, .5 * s, Math.sin(a) * r); blades.setMatrixAt(i, m); } } scene.add(blades);
const bush = (() => { const g = new THREE.Group(); const lm = new THREE.MeshStandardMaterial({ color: 0x2a6a2a, roughness: .8 }); const fm = new THREE.MeshStandardMaterial({ color: 0xff6aa8, roughness: .5, emissive: 0xff6aa8, emissiveIntensity: .15 });
  for (let i = 0; i < 30; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), lm); l.scale.set(.5, 1.4, .5); l.position.set((Math.random() - .5) * 4, 1 + Math.random() * 3.5, (Math.random() - .5) * 3); l.rotation.z = (Math.random() - .5); g.add(l); }
  for (let i = 0; i < 26; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), fm); f.position.set((Math.random() - .5) * 4, 2.5 + Math.random() * 2.6, (Math.random() - .5) * 3 + .6); g.add(f); } g.visible = false; scene.add(g); return g; })();
const PUPB = { ...GOLDEN, snoutLen: .92, eyeR: .22, fur: [.93, .8, .6], furLight: [.99, .95, .88], furDark: [.72, .52, .32], iris: [.3, .15, .06] };
const pup = buildBody(PUPB, { shells: Math.max(5, SH - 1), env: ENV, headScale: 1.9 }); scene.add(pup.root); furLight(pup, V3(.5, .8, .6));
const graze = (t, k = 1) => ({ headPitch: 1.15 * k, headYaw: .12 * Math.sin(t * 2.2), headRoll: .1 * Math.sin(t * 7) * k, ear: .1, tail: { ph: t * 5, amp: .25, up: .1 }, crouch: .3 * k });
function dots(a, n, k, t, label1, col) { if (a <= .01) return; for (let i = 0; i < 10; i++) { const x = 190 + (i % 5) * 175, y = 1330 + Math.floor(i / 5) * 160; const on = i < n * k;
  g2.save(); g2.globalAlpha = a * (on ? 1 : .3); g2.fillStyle = on ? col : 'rgba(255,255,255,.4)'; if (on) { g2.shadowColor = col; g2.shadowBlur = 18; } g2.beginPath(); g2.arc(x, y - 30, 26, 0, TAU); g2.fill(); g2.beginPath(); g2.ellipse(x, y + 25, 40, 30, 0, Math.PI, 0); g2.fill(); g2.restore(); }
  txt(label1, W / 2, 1680, 36, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = .15;
  key.intensity = 2.2; U.uC.value.set(0, 0); dog.root.visible = true; pup.root.visible = false; bush.visible = false; const wolf = other(); wolf.root.visible = false;
  if (t < TL.myth) { // gancho
    const lt = t; place(dog, 0, 0, .6); dog.pose(graze(t)); orbit(lerp(.9, .7, lt / 4), lerp(52, 46, lt / 4), 10, 4.5, 0, 0);
    hud.push(() => { question('SI TU PERRO COME HIERBA', 'NO ES QUE ESTÉ MALO', smooth(0, .2, t), 280); stamp('CASI NUNCA', W / 2, 1560, smooth(2.6, 2.9, lt), -.05, GREEN, 60); });
  } else if (t < TL.data) { // el mito y el estudio de 2008
    const lt = t - TL.myth, span = TL.data - TL.myth; place(dog, 0, 0, .3); dog.pose({ sit: 1, headPitch: .05, ear: .3, tail: { ph: t * 7, amp: .3, up: .2 } }); orbit(lerp(.5, .3, lt / span), 50, 12, 6.5, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('«COME HIERBA', 'PARA VOMITAR»', a * (1 - smooth(span * .4, span * .46, lt)), 280); strike(250, 830, 360, smooth(1.4, 1.9, lt), a * (1 - smooth(span * .4, span * .46, lt)));
      label('2008 · UNIVERSIDAD DE CALIFORNIA', W / 2, 250, smooth(span * .46, span * .52, lt), COP, 26); big('+1.500 DUEÑOS', 335, smooth(span * .52, span * .58, lt), null, 70); cite('Sueda, Hart y Cliff · Appl. Anim. Behav. Sci., 2008', smooth(span * .46, span * .52, lt)); });
  } else if (t < TL.vomit) { // 7 de cada 10 / 1 de cada 10
    const lt = t - TL.data, span = TL.vomit - TL.data; place(dog, -2, 0, .8); dog.pose(graze(t)); orbit(.6, 52, 13, 6, 0, -1); const second = smooth(span * .5, span * .56, lt);
    hud.push(() => { panel(90, 1200, 900, 560, .92 * smooth(0, .3, lt)); if (second < .5) dots(smooth(0, .3, lt) * (1 - second * 2), 7, smooth(.3, 1.6, lt), t, 'COMEN PLANTAS CADA SEMANA', GREEN); else dots((second - .5) * 2, 1, 1, t, 'PARECÍAN ENFERMOS ANTES', RED);
      big(second < .5 ? '7 DE CADA 10' : 'SOLO 1 DE CADA 10', 330, 1, second < .5 ? GREEN : RED, 66); });
  } else if (t < TL.wolves) { // vomitar: menos de 1 de cada 4
    const lt = t - TL.vomit, span = TL.wolves - TL.vomit; U.uGrid.value = 0; place(dog, 0, 0, Math.PI / 2 * .8); dog.pose({ walk: { ph: t * 8, amp: .8 }, tail: { ph: t * 9, amp: .5, up: .4 }, ear: .3, headPitch: -.05 }); dog.root.position.x = lerp(-6, 6, lt / span);
    orbit(.15, 64, 11, 6.5, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('¿Y VOMITAR?', 'MENOS DE 1 DE CADA 4', a, 280); stamp('SE QUEDA TAN ANCHO', W / 2, 1560, smooth(span * .55, span * .62, lt), -.05, GREEN, 54); });
  } else if (t < TL.young) { // lobos: hábito ancestral, parásitos
    const lt = t - TL.wolves, span = TL.young - TL.wolves; dog.root.visible = false; wolf.root.visible = true; place(wolf, 0, 0, .6); wolf.pose(graze(t)); orbit(lerp(.9, .6, lt / span), 40, 9, 5, 0, 0); expo = .85; bg.material.uniforms.uWarm.value = 0;
    hud.push(() => { const a = smooth(0, .3, lt); question('LOS LOBOS', 'TAMBIÉN LO HACEN', a * (1 - smooth(span * .35, span * .4, lt)), 280); question('UN HÁBITO', 'ANCESTRAL', smooth(span * .4, span * .45, lt), 280);
      const b = smooth(span * .45, span * .5, lt); panel(90, 1320, 900, 360, b * .9); g2.save(); g2.globalAlpha = b; g2.strokeStyle = '#e88070'; g2.lineWidth = 40; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(170, 1500); g2.bezierCurveTo(400, 1400, 680, 1600, 910, 1500); g2.stroke();
      const k = smooth(span * .55, span * .95, lt); for (let i = 0; i < 6; i++) { const u = clamp(.08 + i * .05 + k * .9, 0, 1.2); if (u > 1) continue; const x = lerp(170, 910, u), y = 1500 + Math.sin(u * 6) * 30 - 10; g2.strokeStyle = '#fff'; g2.lineWidth = 6; g2.beginPath(); g2.moveTo(x - 18, y); g2.quadraticCurveTo(x, y - 14 * Math.sin(t * 9 + i), x + 18, y); g2.stroke(); }
      g2.strokeStyle = GREEN; g2.lineWidth = 8; const fx = lerp(170, 910, k); g2.beginPath(); g2.moveTo(fx - 60, 1500 - 20); g2.lineTo(fx, 1500); g2.lineTo(fx - 60, 1500 + 20); g2.stroke(); g2.restore();
      txt('LA FIBRA ARRASTRA LOS PARÁSITOS', W / 2, 1640, 32, { font: 'Montserrat', weight: 800, alpha: b, fill: GREEN }); });
  } else if (t < TL.tip) { // más en jóvenes, con hambre o aburridos
    const lt = t - TL.young; dog.root.visible = false; place(pup, 0, 0, .7); pup.root.scale.setScalar(.6); pup.root.visible = true; pup.pose(graze(t)); orbit(.8, 36, 7, 2, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('LO HACEN MÁS', 'LOS JÓVENES', a, 280); item(true, 'CON HAMBRE', 1520, smooth(1.2, 1.5, lt), COP); item(true, 'ABURRIDOS', 1600, smooth(1.8, 2.1, lt), COP); });
  } else if (t < TL.you) { // vigila: pesticidas, adelfa; si vomita a menudo, veterinario
    const lt = t - TL.tip, span = TL.you - TL.tip; bush.visible = true; bush.position.set(5, 0, -3); place(dog, -3, 1, .9); dog.pose({ headPitch: .2, headYaw: .4, ear: .3, tail: { ph: t * 6, amp: .3, up: .2 } }); orbit(.45, 54, 12, 5, -1, 1);
    hud.push(() => { const a = smooth(0, .3, lt); question('SOLO VIGILA', 'QUE NO…', a, 280); item(false, 'ESTÉ TRATADA CON PESTICIDAS', 1480, smooth(.8, 1.1, lt)); item(false, 'HAYA ADELFA U OTRAS TÓXICAS', 1560, smooth(span * .28, span * .34, lt));
      const s = project(V3(5, 5.8, -3)); ring(s.x, s.y, 120, RED, smooth(span * .28, span * .34, lt) * (1 - smooth(span * .62, span * .66, lt))); label('ADELFA', s.x, s.y - 140, smooth(span * .3, span * .36, lt) * (1 - smooth(span * .62, span * .66, lt)), RED, 26);
      item(true, 'SI VOMITA A MENUDO → VETERINARIO', 1640, smooth(span * .66, span * .72, lt), BLUE); });
  } else if (t < TL.brand) { // ¿pasta como una vaca?
    const lt = t - TL.you; place(dog, 0, 0, .5); dog.pose(graze(t)); orbit(lerp(.6, .45, lt / 4), 50, 10, 4.5, 0, 0); bg.material.uniforms.uWarm.value = .35;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿TU PERRO TAMBIÉN', 'PASTA COMO UNA VACA?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1560, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; place(dog, 0, 0, .5); dog.pose(graze(t)); orbit(.45 + lt * .03, 50 + lt * 2, 10, 4.5, 0, 0); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(2.0); coverText('SI TU PERRO COME', 'HIERBA NO ESTÁ MALO', 'casi nunca: esto dice la ciencia'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
