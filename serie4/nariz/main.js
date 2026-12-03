// NO LO SABÍAS — «Nariz seca no es fiebre» (perros 3D)
// Bálint et al. 2020 (Scientific Reports, Lund + ELTE Budapest): los perros detectan radiación térmica débil (objeto ~12 °C más caliente) a 1,5 m; activación cerebral en fMRI.
// Temperatura rectal normal 38-39,2 °C (Merck Veterinary Manual). La humedad nasal (moco + lamido) ayuda a captar olores.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, txt, copperGrad, project, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { scene, bg, floor, dog, key, flashAt, stamp, question, cite, bands, big, label, ENV } from '../../perros3d/render/stage.js';
import { TAU, BLUE, COP, RED, GREEN, orbit, place, wp, glow, ring, panel, item, look, noseC } from '../../perros3d/render/extras.js';

const CUTS = ['why', 'smell', 'heat', 'dry', 'fever', 'warn', 'you', 'brand'];
const warm = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff6a1a, emissiveIntensity: 1.2, roughness: .4 })); warm.visible = false; scene.add(warm);
const sunL = new THREE.PointLight(0xffc070, 0, 80); sunL.position.set(10, 18, 10); scene.add(sunL);
function nosePt() { return noseC(dog); }
function headCam(d, az = 0, el = .1, dy = 0) { const n = nosePt(); const c = n.clone().add(V3(Math.sin(az) * d * Math.cos(el), Math.sin(el) * d + dy, Math.cos(az) * d * Math.cos(el))); look(c.x, c.y, c.z, n.x, n.y + dy * .5, n.z, 30); }
function thermo(x, y, a, k, t) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.fillStyle = 'rgba(255,255,255,.12)'; g2.strokeStyle = '#fff'; g2.lineWidth = 5; g2.beginPath(); g2.roundRect(x - 30, y - 420, 60, 420, 30); g2.fill(); g2.stroke();
  g2.beginPath(); g2.arc(x, y + 40, 60, 0, TAU); g2.fillStyle = RED; g2.shadowColor = RED; g2.shadowBlur = 24; g2.fill(); const v = lerp(0, .78, k); g2.fillRect(x - 18, y - 420 * v, 36, 420 * v + 10); g2.restore();
  const Y = c => y - 420 * ((c - 35) / 6); g2.save(); g2.globalAlpha = a * .9; g2.fillStyle = 'rgba(143,224,160,.25)'; g2.fillRect(x + 50, Y(39.2), 260, Y(38) - Y(39.2)); g2.restore();
  for (const c of [36, 37, 38, 39, 40]) txt(c + ' °C', x - 60, Y(c) + 10, 26, { align: 'right', alpha: a * .8, font: 'Montserrat', weight: 800 });
  txt('NORMAL', x + 180, (Y(38) + Y(39.2)) / 2 + 12, 34, { font: 'Montserrat', weight: 800, alpha: a * smooth(.6, 1, k), fill: GREEN }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H);
  let flash = 0; for (const c of CUTS) flash = Math.max(flash, flashAt(t, TL[c], .22, .3));
  const hud = []; let fade = 0, expo = 1; const U = floor.material.uniforms; U.uGrid.value = 0; U.uOff.value.set(0, 0); U.uCompass.value = 0; bg.material.uniforms.uWarm.value = 0;
  key.intensity = 2.2; U.uC.value.set(0, 0); warm.visible = false; sunL.intensity = 0; dog.root.visible = true;
  if (t < TL.why) { // gancho: nariz seca no = enfermo
    const lt = t; place(dog, 0, 0, 0); dog.pose({ sit: 1, headPitch: -.05, headYaw: .05 * Math.sin(t), ear: .3, tail: { ph: t * 7, amp: .3, up: .2 } }); scene.updateMatrixWorld(true); headCam(lerp(22, 15, smooth(0, 5, lt)), .25, .12, -.6);
    hud.push(() => { question('NARIZ SECA', 'NO ES FIEBRE', smooth(0, .2, t), 280); stamp('NI HÚMEDA = SANO', W / 2, 1560, smooth(2.6, 2.9, lt), -.05, BLUE, 56); });
  } else if (t < TL.smell) { // moco + lametones
    const lt = t - TL.why, span = TL.smell - TL.why; place(dog, 0, 0, 0); const lick = fract(lt / 1.4) < .35 && lt > span * .45; dog.pose({ sit: 1, headPitch: 0, ear: .3, pant: lick ? { ph: lt * 20 } : null, tail: { ph: t * 7, amp: .3, up: .2 } }); scene.updateMatrixWorld(true); headCam(13, -.3, .12, -.6);
    hud.push(() => { const a = smooth(0, .3, lt); question('¿POR QUÉ', 'ESTÁ MOJADA?', a, 280); const n = project(nosePt()); for (let i = 0; i < 8; i++) { const u = fract(t * .5 + i / 8); glow(n.x + Math.cos(i * 2.4) * 60, n.y + Math.sin(i * 2.4) * 40, 26, 'rgba(160,220,255,1)', a * Math.sin(u * Math.PI) * .9); }
      item(true, 'UNA FINA CAPA DE MOCO', 1520, smooth(.8, 1.1, lt), BLUE); item(true, 'SE LA LAME UNA Y OTRA VEZ', 1600, smooth(span * .45, span * .52, lt), BLUE); });
  } else if (t < TL.heat) { // atrapa olores como una esponja
    const lt = t - TL.smell; place(dog, 0, 0, .2); dog.pose({ headPitch: .25 + .05 * Math.sin(t * 9), ear: .3, tail: { ph: t * 8, amp: .4, up: .4 } }); orbit(.9, 46, 10, 6, 3, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('ATRAPA LOS OLORES', 'COMO UNA ESPONJA', a, 280); const n = project(nosePt());
      for (let i = 0; i < 40; i++) { const u = fract(t * .6 + i / 40); const sx = n.x + 500 * (1 - u) + Math.sin(i * 7 + t * 3) * 60 * (1 - u), sy = n.y + Math.cos(i * 3.1) * 300 * (1 - u); glow(sx, sy, 16, i % 3 ? 'rgba(227,163,114,1)' : 'rgba(143,224,160,1)', a * u * .9); }
      big('MILES DE VECES', 1500, smooth(1.0, 1.3, lt), null, 62); txt('MEJOR OLFATO QUE TÚ', W / 2, 1580, 40, { font: 'Montserrat', weight: 800, alpha: smooth(1.4, 1.7, lt) }); });
  } else if (t < TL.dry) { // detecta el calor a 1,5 m
    const lt = t - TL.heat, span = TL.dry - TL.heat; place(dog, -6, 0, Math.PI / 2 * .9); dog.pose({ headPitch: .1, headYaw: .1, ear: .5, tail: { ph: t * 6, amp: .25, up: .3 } }); warm.visible = true; warm.position.set(17, 4.5, 0); warm.material.emissiveIntensity = 1 + .3 * Math.sin(t * 3);
    orbit(.8, 72, 14, 4, 0, 5); expo = .8; key.intensity = 1.4;
    hud.push(() => { const a = smooth(0, .3, lt); label('2020 · SUECIA Y HUNGRÍA', W / 2, 250, a, COP, 26); big('DETECTA EL CALOR', 335, smooth(.4, .7, lt), null, 62);
      const n = project(nosePt()), w = project(warm.position); glow(n.x, n.y, 70, 'rgba(120,200,255,1)', smooth(1.0, 1.4, lt) * (.7 + .3 * Math.sin(t * 6)));
      for (let i = 0; i < 4; i++) { const u = fract(t * .8 + i / 4); g2.save(); g2.globalAlpha = smooth(1.4, 1.8, lt) * (1 - u) * .8; g2.strokeStyle = '#ff9a5a'; g2.lineWidth = 5; g2.beginPath(); g2.arc(w.x, w.y, 30 + u * (w.x - n.x), Math.PI * .8, Math.PI * 1.2); g2.stroke(); g2.restore(); }
      const k = smooth(span * .4, span * .55, lt); g2.save(); g2.globalAlpha = k; g2.strokeStyle = '#fff'; g2.setLineDash([8, 10]); g2.lineWidth = 3; g2.beginPath(); g2.moveTo(n.x, n.y + 120); g2.lineTo(w.x, n.y + 120); g2.stroke(); g2.restore();
      txt('1,5 m', (n.x + w.x) / 2, n.y + 170, 56, { font: 'Montserrat', weight: 800, alpha: k, fill: copperGrad(300, 780, n.y + 170, .5) }); txt('SIN VERLO', W / 2, 1600, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .62, span * .7, lt), fill: BLUE });
      cite('Bálint et al. · Scientific Reports, 2020', a); });
  } else if (t < TL.fever) { // seca: al despertarse, calefacción, sol → normal
    const lt = t - TL.dry, span = TL.fever - TL.dry; place(dog, 0, 0, .4); dog.pose({ down: 1, headPitch: .35 - .3 * smooth(.5, 1.5, lt), ear: .1, tail: { ph: 0, amp: 0, up: -.2 } }); sunL.intensity = 300 * smooth(span * .4, span * .6, lt); bg.material.uniforms.uWarm.value = .5 * smooth(span * .3, span * .6, lt);
    orbit(.4, 40, 11, 4, 0, 0);
    hud.push(() => { const a = smooth(0, .3, lt); question('¿Y SI ESTÁ SECA?', null, a, 280); item(true, 'AL DESPERTARSE', 1440, smooth(.4, .7, lt), COP); item(true, 'CON LA CALEFACCIÓN', 1520, smooth(span * .3, span * .36, lt), COP); item(true, 'AL SOL', 1600, smooth(span * .5, span * .56, lt), COP);
      stamp('ES NORMAL', W / 2, 460, smooth(span * .7, span * .76, lt), -.05, GREEN, 60); });
  } else if (t < TL.warn) { // termómetro 38-39 °C
    const lt = t - TL.fever; place(dog, -4, 0, .5); dog.pose({ sit: 1, headPitch: .1, ear: .2, tail: { ph: t * 6, amp: .3, up: .2 } }); orbit(.5, 50, 12, 7, 0, -5); expo = .8;
    hud.push(() => { const a = smooth(0, .3, lt); question('PARA LA FIEBRE', 'SOLO EL TERMÓMETRO', a, 280); panel(90, 1060, 900, 720, a * .9); thermo(300, 1620, smooth(.4, .8, lt), smooth(.8, 3.5, lt), t);
      big('38–39 °C', 1150, smooth(3.2, 3.6, lt), GREEN, 64); txt('LO NORMAL', W / 2, 1215, 30, { font: 'Montserrat', weight: 800, alpha: smooth(3.4, 3.8, lt) }); });
  } else if (t < TL.you) { // señales de alarma
    const lt = t - TL.warn, span = TL.you - TL.warn; place(dog, 0, 0, 0); dog.pose({ sit: 1, headPitch: -.05, ear: 0, tail: { ph: 0, amp: 0, up: 0 } }); scene.updateMatrixWorld(true); headCam(19, .3, .12, -1); expo = .85;
    hud.push(() => { const a = smooth(0, .3, lt); question('LO QUE SÍ', 'MERECE UNA VISITA', a, 280); ['COSTRAS', 'GRIETAS', 'SANGRE', 'MOCOS ESPESOS'].forEach((s, i) => item(false, s, 1420 + i * 80, smooth(.5 + i * span * .16, .8 + i * span * .16, lt))); });
  } else if (t < TL.brand) { // ¿te despierta con la nariz fría?
    const lt = t - TL.you; place(dog, 0, 0, 0); dog.pose({ sit: 1, headPitch: -.1, headYaw: .05 * Math.sin(t * 2), ear: .4, tail: { ph: t * 9, amp: .5, up: .4 } }); scene.updateMatrixWorld(true); headCam(lerp(19, 12, smooth(0, 3.5, lt)), 0, .1, -.8); bg.material.uniforms.uWarm.value = .35;
    hud.push(() => { const a = smooth(.1, .4, lt); question('¿TE DESPIERTA', 'CON LA NARIZ FRÍA?', a, 280); txt('CUÉNTANOSLO ↓', W / 2, 1620, 34, { font: 'Montserrat', weight: 800, alpha: smooth(1.0, 1.4, lt), fill: COP, spacing: 3 }); });
  } else { const lt = t - TL.brand; place(dog, 0, 0, 0); dog.pose({ sit: 1, headPitch: -.1, ear: .4 }); scene.updateMatrixWorld(true); headCam(12 + lt * 4, lt * .05, .1, -.8); expo = .85; fade = Math.min(.72, lt * .6); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); bg.position.copy(camera.position); scene.updateMatrixWorld(true);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .35, expo, grain: .03 });
}
function renderCover() { renderFrame(3.0); coverText('NARIZ SECA', 'NO ES FIEBRE', 'lo único fiable es el termómetro'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
