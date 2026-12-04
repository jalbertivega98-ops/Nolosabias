// NO LO SABÍAS — «Las doce uvas empezaron, en parte, como una burla»
// Prensa madrileña de 1882–1894: la burguesía imitaba la costumbre francesa de uvas y champán; grupos de madrileños fueron a la Puerta del Sol a comerlas en tono de burla.
// 1909: excedente de cosecha en Alicante/Vinalopó, vendidas como «uvas de la suerte». Campanadas: ~3 s entre cada una (unos 33–36 s). Riesgo de atragantamiento en niños pequeños: SEUP/AEP recomiendan uvas peladas y cortadas.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, rng } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, person, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'burla', 'cosecha', 'time', 'risk', 'fix', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .015, .04); scene.fog = new THREE.FogExp2(new THREE.Color(.02, .02, .05), .03);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
// reloj de torre
const tower = new THREE.Group(); tower.position.set(0, 0, -3); tower.scale.setScalar(.6); scene.add(tower); const stone = new THREE.MeshStandardMaterial({ color: 0x8a7258, roughness: .8 });
{ const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 1.2), stone); b.position.y = 1.8; tower.add(b); const top = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 4), new THREE.MeshStandardMaterial({ color: 0x3a3a44, metalness: .4, roughness: .5 })); top.position.y = 4.1; top.rotation.y = Math.PI / 4; tower.add(top); }
const face = new THREE.Mesh(new THREE.CircleGeometry(.8, 64), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, emissive: 0xfff0c8, emissiveIntensity: .3 })); face.position.set(0, 2.5, .61); tower.add(face);
const tick = new THREE.MeshBasicMaterial({ color: 0x1a1410 }); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .14, .01), tick); const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * .68, 2.5 + Math.cos(a) * .68, .62); m.rotation.z = -a; tower.add(m); }
const hh = new THREE.Mesh(new THREE.BoxGeometry(.06, .42, .02), tick); hh.geometry.translate(0, .2, 0); hh.position.set(0, 2.5, .63); tower.add(hh);
const mh = new THREE.Mesh(new THREE.BoxGeometry(.04, .62, .02), tick); mh.geometry.translate(0, .3, 0); mh.position.set(0, 2.5, .64); tower.add(mh);
const ball = new THREE.Mesh(new THREE.SphereGeometry(.22, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: .9, roughness: .2, emissive: 0x4a3000 })); ball.position.set(0, 4.9, 0); tower.add(ball);
// uvas en un plato
const grapes = []; const gm = new THREE.MeshPhysicalMaterial({ color: 0x9ad04a, roughness: .25, clearcoat: .8, transmission: .2, emissive: 0x1a3008 });
const plate = new THREE.Mesh(new THREE.CylinderGeometry(.55, .45, .05, 48), new THREE.MeshStandardMaterial({ color: 0xf0f0f4, roughness: .3 })); plate.position.set(0, .9, 1); scene.add(plate);
const table = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .86, 40), new THREE.MeshStandardMaterial({ color: 0x5a2a20, roughness: .6 })); table.position.set(0, .43, 1); scene.add(table);
for (let i = 0; i < 12; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), gm); g.scale.set(1, 1.15, 1); const a = i / 12 * Math.PI * 2; g.position.set(Math.cos(a) * .32, .99, 1 + Math.sin(a) * .32); scene.add(g); grapes.push(g); }
const PS = new Particles(600, { size: .06, seed: 3 }); scene.add(PS.obj);
function trachea(a, cut) { if (a <= .01) return; const x = W / 2, y = 1480; g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#ff9a8a'; g2.lineWidth = 8; g2.beginPath(); g2.arc(x - 200, y, 60, 0, 7); g2.stroke();
  for (let i = -2; i <= 2; i++) { g2.strokeStyle = 'rgba(255,154,138,.4)'; g2.lineWidth = 4; g2.beginPath(); g2.arc(x - 200, y, 60 + i * 0, 0, 7); g2.stroke(); }
  g2.fillStyle = '#9ad04a'; g2.shadowColor = '#9ad04a'; g2.shadowBlur = 16; if (cut < .5) { g2.beginPath(); g2.ellipse(x + 200, y, 58, 66, 0, 0, 7); g2.fill(); } else { for (const [dx, dy] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) { g2.beginPath(); g2.ellipse(x + 200 + dx, y + dy, 26, 28, 0, 0, 7); g2.fill(); } } g2.restore();
  txt('TRÁQUEA DE UN NIÑO', x - 200, y + 120, 28, { font: 'Montserrat', weight: 800, alpha: a, fill: '#ff9a8a' }); txt(cut < .5 ? 'UVA ENTERA' : 'CORTADA', x + 200, y + 120, 28, { font: 'Montserrat', weight: 800, alpha: a, fill: '#9ad04a' }); txt('≈', x, y, 70, { font: 'Montserrat', weight: 800, alpha: a * (1 - cut) }); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin();
  const R = rng(1); let tgt = V3(0, 1.35, -1), dist = 7.2, az = .2 + t * .02, el = .1; let clk = 23.9 + Math.min(t, 6) * .01; grapes.forEach(g => g.visible = true);
  ball.position.y = 4.9;
  if (k === 'hook') {
    dist = lerp(6.4, 7.2, lt / span); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('TRADICIÓN MILENARIA', 300, smooth(0, .2, t), smooth(1.2, 1.7, lt)); txt('EMPEZARON COMO', W / 2, 1500, 50, { font: 'Montserrat', weight: 800, alpha: smooth(2.2, 2.5, lt) }); stamp('UNA BURLA', W / 2, 1620, smooth(2.8, 3.1, lt), -.06, RED, 70); });
  } else if (k === 'burla') {
    tgt = V3(0, 1.6, -3); dist = 6.4; az = -.2 + lt * .02; expo = .85;
    hud.push(() => { card('FINALES DEL SIGLO XIX', 'LA BURGUESÍA COPIA A FRANCIA', 'UVAS Y CHAMPÁN EN NOCHEVIEJA', smooth(.1, .4, lt), 340); const a = smooth(span * .45, span * .55, lt);
      for (let i = 0; i < 9; i++) person(170 + i * 92, 1480, 1.8, a, i % 3 ? '#fff' : COP); txt('1882 · PUERTA DEL SOL', W / 2, 1600, 44, { font: 'Montserrat', weight: 800, alpha: a, fill: COP });
      txt('«PARA REÍRSE DE ELLOS»', W / 2, 1680, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .8, lt), fill: GOLD }); });
  } else if (k === 'cosecha') {
    tgt = V3(0, 1.0, 1); dist = 3.2; az = .4 + lt * .05; el = .45;
    hud.push(() => { card('1909 · ALICANTE', 'UNA COSECHA ENORME', null, smooth(.1, .4, lt), 340); stamp('«UVAS DE LA SUERTE»', W / 2, 1560, smooth(span * .45, span * .55, lt), -.05, GREEN, 54); });
  } else if (k === 'time') {
    const n = Math.min(12, Math.floor(smooth(1, span - .3, lt) * 12.99)); grapes.forEach((g, i) => g.visible = i >= n); clk = 24 + (lt / span) * .01;
    ball.position.y = 4.9 - smooth(0, 1, lt) * .6; const ring = (lt * 12 / span) % 1; tgt = V3(0, 1.3, -.8); dist = 7.2; az = .15;
    hud.push(() => { two('AHORA LA FÍSICA', '12 CAMPANADAS · ~36 S', null, smooth(.1, .4, lt), 290, 54); txt(String(n), W / 2, 1560, 130, { font: 'Montserrat', weight: 800, alpha: smooth(.6, 1, lt), fill: copperGrad(200, 880, 1560, .5) });
      txt('3 SEGUNDOS POR UVA', W / 2, 1690, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * .4, span * .5, lt) }); txt('Y MASTICARLA BIEN LLEVA MÁS', W / 2, 1760, 38, { font: 'Montserrat', weight: 800, alpha: smooth(span * .65, span * .75, lt), fill: RED }); });
  } else if (k === 'risk') {
    tgt = V3(0, 1.0, 1); dist = 3.0; az = -.3 + lt * .03; el = .5; expo = .8;
    hud.push(() => { two('LOS MÉDICOS PIDEN', 'PEQUEÑAS Y SIN PEPITAS', null, smooth(.1, .4, lt), 290, 52); trachea(smooth(span * .3, span * .4, lt), smooth(span * .75, span * .8, lt));
      txt('A LOS NIÑOS, CORTADAS', W / 2, 1700, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .7, span * .8, lt), fill: GREEN }); });
  } else if (k === 'fix') {
    tgt = V3(0, 1.3, -.8); dist = 7.4; az = .3 - lt * .03;
    hud.push(() => { two(null, 'SI NO TE DA TIEMPO', 'NO PASA NADA', smooth(.1, .4, lt), 290, 58); check(false, 'BUENA SUERTE: NO DEMOSTRADA', 1580, smooth(span * .3, span * .4, lt), 36); check(true, 'ATRAGANTAMIENTO: SÍ', 1670, smooth(span * .65, span * .75, lt), 36); });
  } else if (k === 'you') {
    tgt = V3(0, 1.2, .5); dist = 4.2; az = .2 + lt * .04; el = .3; hud.push(() => { ask('¿TÚ LLEGAS', 'A LA ÚLTIMA UVA?', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { dist = 7.6 + lt * .3; expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  if (k === 'time' || k === 'fix' || k === 'brand') for (let i = 0; i < 160; i++) { const a = R() * 6.28, sp = .5 + R() * 2, ph = (t * .35 + R()) % 1; const c = [[2, .8, .3], [.4, 1.2, 2], [2, 1.7, .4]][i % 3]; const f = (1 - ph) ** 1.5;
    PS.push(Math.cos(a) * sp * ph * 2 + (i % 2 ? -2.5 : 2.5), 4 + Math.sin(a) * sp * ph * 2 - ph * ph, -4, c[0] * f, c[1] * f, c[2] * f); }
  hh.rotation.z = -(clk % 12) / 12 * Math.PI * 2; mh.rotation.z = -(clk % 1) * Math.PI * 2;
  camOrbit(tgt, dist, az, el, 35);
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo });
}
function renderCover() { renderFrame(3.2); coverText('LAS 12 UVAS', 'EMPEZARON COMO BURLA', 'y 3 segundos por uva'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
