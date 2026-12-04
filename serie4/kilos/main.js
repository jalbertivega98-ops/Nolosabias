// NO LO SABÍAS — «Si bajas 3 kilos la primera semana, casi nada es grasa»
// Glucógeno: ~400 g en músculo + ~100 g en hígado; se almacena con ~3 g de agua por gramo (Fernández-Elías et al., Eur J Appl Physiol 2015; Kreitzman et al., AJCN 1992).
// 1 kg de tejido adiposo ≈ 7.700 kcal (regla clásica, aproximada; Hall, Int J Obes 2008).
// Ritmo recomendado: 0,5–1 kg/semana (NHS; CDC 1–2 lb/semana). Déficits agresivos → más pérdida de masa magra y adaptación metabólica (Hall et al., Lancet 2011; Rosenbaum y Leibel).
// Fluctuaciones diarias de peso de ~1 kg o más por agua, sodio y contenido intestinal.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, fract } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
const man = makeMannequin(); scene.add(man); const J = man.userData.J; const bodyMat = man.userData.mat;
// báscula
const scale = new THREE.Group(); scene.add(scale);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .42), new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: .25, metalness: .1 })); b.position.y = .025; scale.add(b);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(.4, .005, .4), new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: .05, metalness: .6, transparent: true, opacity: .6 })); gl.position.y = .052; scale.add(gl);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(.12, .045), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.6, 2) })); d.rotation.x = -Math.PI / 2; d.position.set(0, .056, .16); scale.add(d); }
// órganos con glucógeno (rayos X)
const liver = glowSprite([2, .9, .35], .32); J.chest.add(liver); liver.position.set(-.07, -.17, .05);
const muscles = []; for (const k of ['lThigh', 'rThigh']) { const g = glowSprite([2, .9, .35], .55); J[k].add(g); muscles.push(g); }
for (const k of ['lSh', 'rSh']) { const g = glowSprite([2, .9, .35], .35); J[k].add(g); g.position.y = -.15; muscles.push(g); }
// bloque de 1 kg de grasa
const fat = new THREE.Mesh(new THREE.BoxGeometry(.34, .2, .14, 6, 6, 6), new THREE.MeshStandardMaterial({ color: 0xf6e6b0, roughness: .35, emissive: 0x3a2a08, emissiveIntensity: .2 }));
{ const p = fat.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)); const n = v.clone().normalize(); v.addScaledVector(n, -.015 * Math.max(Math.abs(n.x), Math.abs(n.y))); p.setXYZ(i, v.x, v.y, v.z); } fat.geometry.computeVertexNormals(); }
fat.position.set(12, 1.2, 0); scene.add(fat); const fatStage = makeStage(1.2); fatStage.position.set(12, 0, 0); scene.add(fatStage);
const PS = new Particles(2500, { size: .06, seed: 5 }); scene.add(PS.obj);

const stand = { y: .05, hdF: .35, shA: [.12, .12], elb: [.2, .2] };
function xr(k) { bodyMat.transparent = k > .01; bodyMat.opacity = 1 - .78 * k; bodyMat.depthWrite = k < .5; bodyMat.needsUpdate = true; }
// peso diario simulado (14 días, tendencia −0,5 kg/semana + ruido de agua)
const DAYS = Array.from({ length: 14 }, (_, i) => 80 - i * .5 / 7 + [0, .9, -.4, .7, 1.1, -.2, .3, -.6, .8, .2, -.5, 1, .1, -.3][i]);
function chart(a, upto, avg, lt) { if (a <= .01) return; const x0 = 120, x1 = 960, y0 = 1650, y1 = 1180, mn = 77.8, mx = 81.6; const X = i => lerp(x0, x1, i / 13), Y = v => lerp(y0, y1, (v - mn) / (mx - mn));
  g2.save(); g2.globalAlpha = a * .95; g2.fillStyle = 'rgba(6,12,24,.92)'; g2.beginPath(); g2.roundRect(x0 - 40, y1 - 90, x1 - x0 + 80, y0 - y1 + 150, 26); g2.fill(); g2.restore();
  txt('TU PESO, DÍA A DÍA', x0, y1 - 50, 24, { align: 'left', spacing: 6, alpha: a * .8, fill: '#e3a372' });
  g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#9fb4d6'; g2.lineWidth = 4; g2.beginPath(); const n = Math.floor(upto); for (let i = 0; i <= Math.min(13, n); i++) i ? g2.lineTo(X(i), Y(DAYS[i])) : g2.moveTo(X(i), Y(DAYS[i])); g2.stroke();
  g2.fillStyle = '#fff'; for (let i = 0; i <= Math.min(13, n); i++) { g2.beginPath(); g2.arc(X(i), Y(DAYS[i]), 8, 0, 7); g2.fill(); } g2.restore();
  if (avg > .01) { g2.save(); g2.globalAlpha = a * avg; g2.strokeStyle = '#e3a372'; g2.lineWidth = 9; g2.shadowColor = '#e3a372'; g2.shadowBlur = 18; g2.lineCap = 'round'; g2.beginPath();
    const k = easeOut(avg); for (let i = 0; i <= 13 * k; i++) { const v = 80.25 - i * .5 / 7; i ? g2.lineTo(X(i), Y(v)) : g2.moveTo(X(i), Y(v)); } g2.stroke(); g2.restore();
    txt('MEDIA SEMANAL', x1, Y(79.2) + 60, 30, { align: 'right', font: 'Montserrat', weight: 800, alpha: a * smooth(.6, 1, avg), fill: '#e3a372' }); }
}
function kgHUD(v, a, col = '#fff') { if (a <= .01) return; const p = project(V3(0, .06, .3)); g2.save(); g2.globalAlpha = a * .85; g2.fillStyle = 'rgba(6,12,24,.85)'; g2.strokeStyle = '#7fb4ff'; g2.lineWidth = 3;
  g2.beginPath(); g2.roundRect(p.x - 170, p.y + 40, 340, 120, 20); g2.fill(); g2.stroke(); g2.restore(); txt(v.toFixed(1).replace('.', ',') + ' kg', p.x, p.y + 102, 72, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 300; let flash = 0, fade = 0, expo = 1, bloomS = .55;
  for (const c of ['glyco', 'fat', 'real', 'fast', 'scale', 'tip', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  const hud = []; PS.begin(); xr(0); liver.visible = false; muscles.forEach(m => { m.visible = false; m.material.color.setRGB(2, .9, .35); m.material.opacity = 1; }); liver.material.opacity = 1; [J.lThigh, J.rThigh].forEach(m => m.scale.set(1, 1, 1));
  man.visible = scale.visible = stage.visible = true; const br = Math.sin(t * 1.6) * .015; setPose(man, { ...stand, spF: br });

  if (t < TL.glyco) { // gancho
    const lt = t; const kg = lerp(80, 77, easeInOut(smooth(.2, 1.8, lt))); camOrbit(V3(0, 1.05, 0), lerp(6.6, 6.1, smooth(0, 4, lt)), .5, .1, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { two('PRIMERA SEMANA DE DIETA', '−3 KILOS', null, smooth(0, .2, t), 300, 80); kgHUD(kg, smooth(0, .2, t), lt > 1.8 ? '#5ee08a' : '#fff');
      txt('¿GRASA?', W / 2, 1690, 56, { font: 'Montserrat', weight: 800, alpha: smooth(1.9, 2.1, lt) }); stamp('CASI NADA', W / 2, 1800, smooth(2.5, 2.8, lt), -.06, '#ff6a4a', 64); });
  } else if (t < TL.fat) { // glucógeno + agua
    const lt = t - TL.glyco, span = TL.fat - TL.glyco; const x = smooth(.2, .8, lt); xr(x); liver.visible = true; muscles.forEach(m => m.visible = true);
    const drain = smooth(span * .55, span * .9, lt); const gl = (1 - drain * .7) * x; liver.material.opacity = gl; muscles.forEach(m => m.material.opacity = gl);
    camOrbit(V3(0, 1.0, 0), 4.2, .3 + lt * .03, .08, 35); expo = .9;
    if (drain > 0) for (let i = 0; i < 900; i++) { const s = PS.seed, q = i * 4; const age = fract(s[q] + lt * .7); const r = .2 + age * 1.6, a = s[q + 1] * 6.283;
      PS.push(Math.cos(a) * r, .3 + s[q + 2] * 1.3 + age * .3, Math.sin(a) * r * .6, .6 * (1 - age) * drain, 1.2 * (1 - age) * drain, 2.2 * (1 - age) * drain); }
    hud.push(() => { two(null, 'TU RESERVA DE AZÚCAR', 'EL GLUCÓGENO', smooth(.1, .4, lt), 260, 50);
      callout(J.chest.getWorldPosition(V3()).add(V3(-.07, -.17, .05)), -170, -120, 'HÍGADO', null, win(lt, .8, span * .5), '#e3a372');
      callout(J.lThigh.getWorldPosition(V3()), 170, 80, 'MÚSCULOS', null, win(lt, 1.1, span * .5), '#e3a372');
      const a = win(lt, span * .3, span, .3); if (a > .01) { txt('1 g GLUCÓGENO', W / 2, 1480, 52, { font: 'Montserrat', weight: 800, alpha: a });
        txt('+ 3 g DE AGUA', W / 2, 1560, 60, { font: 'Montserrat', weight: 800, alpha: smooth(span * .38, span * .45, lt), fill: '#7fc8ff' }); }
      stamp('HASTA ~2 kg DE AGUA', W / 2, 1700, smooth(span * .8, span * .86, lt), -.05, '#7fc8ff', 52); });
  } else if (t < TL.real) { // 1 kg de grasa
    const lt = t - TL.fat, span = TL.real - TL.fat; man.visible = scale.visible = stage.visible = false; fat.rotation.y = lt * .5; fat.rotation.x = .3;
    camOrbit(V3(12, 1.15, 0), 1.6, .3, .2, 35); expo = .9;
    hud.push(() => { two(null, '1 KILO DE GRASA', null, smooth(.1, .4, lt), 300, 60);
      const kc = Math.round(lerp(0, 7700, easeOut(smooth(.6, 2.2, lt)))); txt('≈ ' + (kc >= 1000 ? Math.floor(kc / 1000) + '.' + String(kc % 1000).padStart(3, '0') : kc) + ' kcal', W / 2, 460, 96, { font: 'Montserrat', weight: 800, alpha: smooth(.5, .8, lt), fill: copperGrad(200, 880, 460, .5) });
      card('PARA QUEMARLO EN 1 SEMANA', '−1.100 kcal CADA DÍA', null, smooth(span * .5, span * .58, lt), 1500); });
  } else if (t < TL.fast) { // ritmo real
    const lt = t - TL.real, span = TL.fast - TL.real; camOrbit(V3(0, .6, 0), 5.6, -.4 + lt * .03, .1, 35); expo = .55;
    hud.push(() => { two('LO QUE DICEN LOS MÉDICOS', '0,5 – 1 kg', 'POR SEMANA', smooth(.1, .4, lt), 300, 64);
      const a = smooth(span * .45, span * .55, lt); if (a > .01) { card('−500 kcal AL DÍA', '≈ 0,5 kg / SEMANA', 'NHS · CDC', a, 1500); } });
  } else if (t < TL.scale) { // dietas muy duras
    const lt = t - TL.fast, span = TL.scale - TL.fast; const k = smooth(.8, span * .7, lt); xr(.55); [J.lThigh, J.rThigh].forEach(m => m.scale.set(1 - .25 * k, 1, 1 - .25 * k));
    muscles.forEach(m => { m.visible = true; m.material.color.setRGB(2, lerp(.9, .35, k), .3); m.material.opacity = .9 - .5 * k; }); camOrbit(V3(0, 1, 0), 4.2, .6 - lt * .04, .08, 35); expo = .9;
    hud.push(() => { two('DIETAS MUY DURAS', 'PIERDES MÁS MÚSCULO', null, smooth(.1, .4, lt), 280, 52); stamp('Y TU CUERPO GASTA MENOS', W / 2, 1560, smooth(span * .55, span * .62, lt), -.05, '#ff6a4a', 46); });
  } else if (t < TL.tip) { // la báscula engaña
    const lt = t - TL.scale, span = TL.tip - TL.scale; camOrbit(V3(0, .3, 0), 5.4, .4 + lt * .02, .12, 35); expo = .45; const d = Math.min(13, Math.floor(lerp(0, 14, smooth(.4, span * .8, lt))));
    hud.push(() => { two(null, 'LA BÁSCULA ENGAÑA', '±1 kg DE UN DÍA A OTRO', smooth(.1, .4, lt), 280, 50); chart(smooth(.3, .6, lt), d, 0, lt);
      txt('SAL · AGUA · LA ÚLTIMA COMIDA', W / 2, 520, 36, { weight: 600, alpha: smooth(span * .5, span * .6, lt), fill: '#7fc8ff' }); });
  } else if (t < TL.you) { // truco
    const lt = t - TL.tip, span = TL.you - TL.tip; camOrbit(V3(0, .3, 0), 5.4, .6 + lt * .02, .12, 35); expo = .45;
    hud.push(() => { two('EL TRUCO', 'MISMA HORA', 'MIRA LA MEDIA DE LA SEMANA', smooth(.1, .4, lt), 280, 50); chart(1, 13, smooth(.8, span * .7, lt), lt); });
  } else if (t < TL.brand) { const lt = t - TL.you; camOrbit(V3(0, .85, 0), 5, .3 - lt * .04, .1, 35);
    hud.push(() => { two(null, '¿CUÁNTO BAJASTE', 'LA PRIMERA SEMANA?', smooth(.1, .4, lt), 320, 56); txt('Cuéntanoslo 👇', W / 2, 1560, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; camOrbit(V3(0, 1, 0), 5.5 + lt * .3, .5, .2, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(2.6); coverText('−3 KILOS EN 1 SEMANA', 'NO ES GRASA', 'cuánto se adelgaza de verdad'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
