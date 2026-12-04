// NO LO SABÍAS — «La Biblia no dice que los Reyes Magos fueran tres»
// Mateo 2,1-12: «unos magos de Oriente» (μάγοι), sin número, nombres ni título de reyes. Tres por los regalos (Orígenes, s. III); tradición siria/armenia: hasta 12.
// Nombres: mosaico de Sant'Apollinare Nuovo, Rávena (s. VI); «reyes» por Salmo 72,10-11 e Isaías 60. Baltasar negro: se generaliza en el arte europeo en el s. XV (tres continentes).
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, V3, g2, camera, Particles, txt, copperGrad, project, callout, camOrbit, drawBrand, coverText, finish, rng } from '../../lib/core.js';
import { stamp, two, win, card, mythCross, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait } from '../../lib/kit.js';
import { sec, flashes, check, hbars, ask, tell, big, tag, person, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'bible', 'three', 'names', 'kings', 'balt', 'you', 'brand'];
const scene = new THREE.Scene(); scene.background = new THREE.Color(.01, .015, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.02, .025, .06), .025);
studioLights(scene); const stage = makeStage(3); scene.add(stage);
// dunas
{ const g = new THREE.PlaneGeometry(60, 60, 120, 120); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const d = Math.hypot(x, y); p.setZ(i, d < 5 ? 0 : (Math.sin(x * .3) * Math.cos(y * .25) * .8 + .6) * smooth(5, 12, d)); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6a5238, roughness: .95 })); m.rotation.x = -Math.PI / 2; m.position.y = -.02; scene.add(m); }
const star = glowSprite([2.4, 2.1, 1.4], 2.2); star.position.set(-1.5, 5.5, -8); scene.add(star); const star2 = glowSprite([2, 2, 2], .6); star.add(star2);
const PS = new Particles(500, { size: .05, seed: 7 }); scene.add(PS.obj); const R = rng(5); const sky = Array.from({ length: 300 }, () => [(R() - .5) * 40, 3 + R() * 14, -12 - R() * 10, R()]);
const cols = [[0xd8c0a0, 0xffd27a], [0xc89a70, 0x8fc8ff], [0x5a3a28, 0xff8a6a]];
const K = cols.map(([c, a]) => makeMannequin({ color: c, accent: a })); K.forEach(k => scene.add(k));
const gold = new THREE.MeshStandardMaterial({ color: 0xffc84a, metalness: .9, roughness: .25, emissive: 0x4a3000 });
const crownM = new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: .6, roughness: .3, emissive: 0x7a5200, side: THREE.DoubleSide });
const crowns = K.map(k => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .12, 8, 1, true), crownM); c.position.set(0, .25, 0); k.userData.J.head.add(c); return c; });
// regalos
const gifts = [[0xffc84a, 'ORO'], [0xb0a090, 'INCIENSO'], [0x7a3a2a, 'MIRRA']].map(([c], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .14, .14), new THREE.MeshStandardMaterial({ color: c, metalness: i ? .2 : .7, roughness: .4 })); K[i].userData.J.lHand.add(b); b.position.set(0, -.1, .08); return b; });
const extra = Array.from({ length: 9 }, () => { const m = makeMannequin({ color: 0x8a7a68, accent: 0xc8743f }); m.visible = false; scene.add(m); return m; });
function mosaic(a, t) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; const x0 = 90, y0 = 1250, w = 900, h = 420; const r = rng(2); for (let i = 0; i < 60; i++) for (let j = 0; j < 28; j++) { const g = 120 + r() * 70; g2.fillStyle = `rgb(${g * 1.3 | 0},${g * 1.05 | 0},${g * .5 | 0})`; g2.fillRect(x0 + i * 15, y0 + j * 15, 14, 14); }
  ['BALTHASSAR', 'MELCHIOR', 'GASPAR'].forEach((n, i) => { person(x0 + 170 + i * 280, y0 + 280, 3.2, 1, ['#3a5a8a', '#8a2a2a', '#2a6a4a'][i]); txt(n, x0 + 170 + i * 280, y0 + 60, 34, { font: 'Montserrat', weight: 800, fill: '#2a1a10', shadow: 0, alpha: smooth(i * .4, i * .4 + .4, t) }); }); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.near = .05; camera.far = 200; const hud = []; let fade = 0, expo = 1;
  const flash = flashes(t, KEYS); const { k, lt, span } = sec(t, KEYS); PS.begin(); for (const [x, y, z, s] of sky) { const tw = .4 + .6 * Math.abs(Math.sin(t * (1 + s * 3) + s * 9)); PS.push(x, y, z, tw, tw, tw * 1.1); }
  star.scale.setScalar(2.2 + .2 * Math.sin(t * 3)); extra.forEach(e => e.visible = false); crowns.forEach(c => c.visible = true); gifts.forEach(g => g.visible = true);
  K.forEach((m, i) => { m.visible = true; m.position.set((i - 1) * .75, 0, 0); m.rotation.y = 0; setPose(m, { ...gait(t * .55 + i * .3, 0), shF: [.45, .1], elb: [1.0, .2] }); });
  let tgt = V3(0, 1.1, 0), dist = 6.8, az = .25 + t * .02, el = .12;
  if (k === 'hook') {
    const off = smooth(2.5, 3.5, lt); crowns.forEach(c => c.visible = lt < 4.5); dist = lerp(6.4, 7, lt / span); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('ERAN TRES', 270, smooth(0, .2, t), smooth(.9, 1.3, lt)); mythCross('ERAN REYES', 350, smooth(1.4, 1.6, lt), smooth(2.0, 2.4, lt)); mythCross('SE LLAMABAN…', 430, smooth(2.8, 3.0, lt), smooth(3.4, 3.8, lt));
      stamp('LA BIBLIA NO LO DICE', W / 2, 1600, smooth(3.8, 4.1, lt), -.05, GOLD, 48); });
  } else if (k === 'bible') {
    K.forEach(m => m.visible = false); tgt = V3(0, 2.5, -3); dist = 8; az = .1; el = .05; expo = .85;
    hud.push(() => { card('EVANGELIO DE MATEO', 'UNOS POCOS VERSÍCULOS', null, smooth(.1, .4, lt), 330); txt('«UNOS MAGOS', W / 2, 1420, 70, { font: 'Montserrat', weight: 800, alpha: smooth(.8, 1.2, lt), fill: copperGrad(160, 920, 1420, .5) });
      txt('DE ORIENTE»', W / 2, 1510, 70, { font: 'Montserrat', weight: 800, alpha: smooth(1.2, 1.6, lt), fill: copperGrad(160, 920, 1510, .5) }); txt('SABIOS QUE ESTUDIABAN EL CIELO', W / 2, 1640, 34, { font: 'Montserrat', weight: 800, alpha: smooth(span * .55, span * .65, lt) }); });
  } else if (k === 'three') {
    crowns.forEach(c => c.visible = false); const twelve = smooth(span * .6, span * .7, lt);
    if (twelve > .01) extra.forEach((e, i) => { e.visible = true; e.position.set((i % 5 - 2) * .9 + .45, 0, -1 - Math.floor(i / 5) * 1); setPose(e, gait(t * .55 + i * .7, 0)); });
    dist = lerp(6.2, 9, twelve); tgt = V3(0, 1.1, lerp(.3, -.8, twelve));
    hud.push(() => { two('¿POR QUÉ TRES?', 'TRES REGALOS', 'TRES MAGOS', smooth(.1, .4, lt) * (1 - twelve), 290, 58); ['ORO', 'INCIENSO', 'MIRRA'].forEach((s, i) => txt(s, 250 + i * 290, 1500, 40, { font: 'Montserrat', weight: 800, alpha: smooth(.6 + i * .4, .9 + i * .4, lt) * (1 - twelve), fill: GOLD }));
      two('EN ALGUNAS TRADICIONES DE ORIENTE', 'ERAN DOCE', null, twelve, 300, 70); });
  } else if (k === 'names') {
    crowns.forEach(c => c.visible = false); dist = 7.5; expo = .7;
    hud.push(() => { card('SIGLOS DESPUÉS', 'MELCHOR, GASPAR Y BALTASAR', null, smooth(.1, .4, lt), 330); mosaic(smooth(span * .3, span * .4, lt), lt - span * .4); txt('MOSAICO DE RÁVENA · SIGLO VI', W / 2, 1730, 32, { font: 'Montserrat', weight: 800, alpha: smooth(span * .45, span * .55, lt), fill: COP }); });
  } else if (k === 'kings') {
    const on = smooth(.5, 1.5, lt); crowns.forEach((c, i) => { c.visible = true; c.position.y = lerp(.8, .25, smooth(.5 + i * .3, 1.3 + i * .3, lt)); }); dist = 5.4; tgt = V3(0, 1.3, 0);
    hud.push(() => { two('¿Y LO DE REYES?', 'DE LAS PROFECÍAS', 'DEL ANTIGUO TESTAMENTO', smooth(.1, .4, lt), 290, 54); txt('«REYES QUE TRAERÍAN REGALOS»', W / 2, 1600, 40, { font: 'Montserrat', weight: 800, alpha: smooth(span * .5, span * .6, lt), fill: GOLD }); });
  } else if (k === 'balt') {
    dist = 5.6; tgt = V3(.4, 1.2, 0); az = .1;
    hud.push(() => { two('¿Y BALTASAR NEGRO?', 'DESDE EL SIGLO XV', null, smooth(.1, .4, lt), 300, 58); ['EUROPA', 'ASIA', 'ÁFRICA'].forEach((s, i) => txt(s, 250 + i * 290, 1520, 46, { font: 'Montserrat', weight: 800, alpha: smooth(span * (.35 + i * .1), span * (.35 + i * .1) + .3, lt), fill: [BLUE, GOLD, '#ff8a6a'][i] }));
      txt('LOS TRES CONTINENTES CONOCIDOS', W / 2, 1620, 32, { spacing: 2, alpha: smooth(span * .7, span * .8, lt) }); });
  } else if (k === 'you') {
    dist = 6; hud.push(() => { ask('¿DE QUIÉN ERAS TÚ?', 'MELCHOR, GASPAR O BALTASAR', smooth(.05, .3, lt), 300); tell(smooth(.6, .9, lt)); });
  } else { dist = 6.4 + lt * .3; expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  camOrbit(tgt, dist, az, el, 35);
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .6, expo });
}
function renderCover() { renderFrame(4.4); coverText('LOS REYES MAGOS', 'NO ERAN TRES', 'ni reyes, según la Biblia'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
