// NO LO SABÍAS — «El corte de digestión no existe»
// American Red Cross Scientific Advisory Council (2011, revisión): no hay pruebas de que comer antes de nadar aumente el riesgo de ahogamiento.
// Hidrocución / respuesta al choque frío: jadeo reflejo (gasp), hiperventilación, arritmias por conflicto autonómico (Tipton 2017). Factores: calor, comida copiosa, alcohol, inmersión brusca.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, easeIn, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt, project, callout } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, xray, glowSprite, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .03, .06); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .04, .07), .035);
studioLights(scene);
// piscina: bordillo (z<0) y agua (z>0)
const deck = new THREE.Mesh(new THREE.BoxGeometry(12, .4, 6), new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: .85 })); deck.position.set(0, -.2, -3); scene.add(deck);
const edge = new THREE.Mesh(new THREE.BoxGeometry(12, .08, .25), new THREE.MeshStandardMaterial({ color: 0xd98a52, emissive: 0x3a1a06, roughness: .5 })); edge.position.set(0, -.02, -.12); scene.add(edge);
const poolFloor = new THREE.Mesh(new THREE.BoxGeometry(12, .2, 10), new THREE.MeshStandardMaterial({ color: 0x0f4a6a, roughness: .7 })); poolFloor.position.set(0, -2.6, 5); scene.add(poolFloor);
const lanes = new THREE.Group(); scene.add(lanes); for (let i = -2; i <= 2; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, 10), new THREE.MeshBasicMaterial({ color: 0x0a2a44 })); l.position.set(i * 1.6, -2.49, 5); lanes.add(l); }
const waterM = new THREE.MeshStandardMaterial({ color: 0x2a8cc8, transparent: true, opacity: .55, roughness: .15, metalness: .1, emissive: 0x062a44, side: THREE.DoubleSide, depthWrite: false });
const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 10, 60, 50), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, -.08, 5); scene.add(water);
const wPos = water.geometry.attributes.position; const wBase = Float32Array.from(wPos.array);
function waves(t, splash, sx, sz) { for (let i = 0; i < wPos.count; i++) { const x = wBase[i * 3], y = wBase[i * 3 + 1]; const wx = x, wz = -y + 5; const d = Math.hypot(wx - sx, wz - sz);
  let h = .025 * Math.sin(x * 1.7 + t * 1.6) + .02 * Math.sin(y * 2.3 - t * 1.2); if (splash > 0) h += .18 * Math.exp(-d * 1.2) * Math.sin(d * 7 - splash * 14) * Math.exp(-splash * 1.4); wPos.array[i * 3 + 2] = h; } wPos.needsUpdate = true; water.geometry.computeVertexNormals(); }
// sol
const sun = glowSprite([3, 2.2, 1], 2.6); sun.position.set(-3, 5, -6); scene.add(sun);
// bañista
const man = makeMannequin(); scene.add(man); const J = man.userData.J;
const organs = new THREE.Group(); scene.add(organs);
const stomach = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshStandardMaterial({ color: 0xff9a6a, emissive: 0xa0401a, emissiveIntensity: 1, roughness: .5 })); stomach.scale.set(.085, .06, .055); stomach.position.set(-.05, .2, .02); J.spine.add(stomach);
const heart = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshStandardMaterial({ color: 0xff4a4a, emissive: 0xa01010, emissiveIntensity: 1.2, roughness: .4 })); heart.scale.set(.05, .06, .045); heart.position.set(-.04, .02, .03); J.chest.add(heart);
const lungs = []; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x2060a0, emissiveIntensity: .8, transparent: true, opacity: .7 })); l.scale.set(.065, .11, .055); l.position.set(.075 * s, .02, 0); J.chest.add(l); lungs.push(l); }
const heartGlow = glowSprite([2.4, .4, .4], .25); J.chest.add(heartGlow); heartGlow.position.copy(heart.position);
const stomGlow = glowSprite([2.4, 1.2, .5], .3); J.spine.add(stomGlow); stomGlow.position.copy(stomach.position);
// plato
const plate = new THREE.Group(); scene.add(plate); { const p = new THREE.Mesh(new THREE.CylinderGeometry(.3, .22, .05, 32), new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: .3 })); plate.add(p);
  const food = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0a040, roughness: .7 })); food.scale.y = .5; food.position.y = .02; plate.add(food);
  const tbl = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .04, 32), new THREE.MeshStandardMaterial({ color: 0xd98a52 })); tbl.position.y = -.05; plate.add(tbl); const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .75, 10), new THREE.MeshStandardMaterial({ color: 0x8a96a8 })); leg.position.y = -.42; plate.add(leg); }
plate.position.set(-1.5, .8, -1.1);
const beer = new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, .17, 20), new THREE.MeshStandardMaterial({ color: 0xf0b030, emissive: 0x402000, transparent: true, opacity: .85 })); beer.position.set(.2, .08, .1); plate.add(beer);
const PS = new Particles(3000, { size: .05, seed: 5 }); scene.add(PS.obj);
function padd(p, c, s) { const k = Math.min(1.5, s / .04); PS.push(p.x, p.y, p.z, c[0] * k, c[1] * k, c[2] * k); }
const R = rng(9); const drops = Array.from({ length: 160 }, () => [R() * Math.PI * 2, .6 + R() * 2.2, .4 + R() * .9, R()]);
const bub = Array.from({ length: 70 }, () => [R() - .5, R() - .5, R(), R()]);

function setXray(on) { const m = man.userData.mat; m.transparent = on > 0; m.opacity = lerp(1, .2, on); m.depthWrite = on < .5; if (m.userData.xr !== (on > 0)) { m.userData.xr = on > 0; m.needsUpdate = true; }
  for (const o of [stomach, heart, heartGlow, stomGlow, ...lungs]) o.visible = on > .01; }
// salto: 0→1 (bordillo → dentro del agua)
function jump(k) { const x = easeInOut(k); man.position.set(0, Math.sin(Math.min(k * 1.25, 1) * Math.PI) * .6 - smooth(.55, 1, k) * .85, lerp(-.4, 1.4, x)); man.rotation.set(smooth(.3, .9, k) * .5, 0, 0);
  setPose(man, { shF: [lerp(0, 3, smooth(0, .3, k)), lerp(0, 3, smooth(0, .3, k))], hipF: [lerp(.3, .1, k), lerp(.3, .1, k)], knee: [lerp(.6, 0, smooth(.1, .4, k)), lerp(.6, 0, smooth(.1, .4, k))] }); }
function ecg(a, lt, slow) { if (a <= .01) return; const x0 = 120, x1 = W - 120, y = 1500; g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#ff5a4a'; g2.lineWidth = 6; g2.shadowColor = '#ff5a4a'; g2.shadowBlur = 18; g2.beginPath();
  let ph = 0; for (let x = x0; x <= x1; x += 3) { const u = (x - x0) / (x1 - x0); const tt = lt * 1.0 - (1 - u) * 1.6; const per = lerp(.75, 1.9, slow * smooth(0, 1, u + slow * .5)); const f = fract(tt / per + 10); let v = 0;
    if (f > .1 && f < .14) v = -.25; else if (f > .14 && f < .18) v = 1; else if (f > .18 && f < .22) v = -.4; else if (f > .4 && f < .5) v = .18 * Math.sin((f - .4) / .1 * Math.PI);
    const yy = y - v * 110 * (1 - u * 0); x === x0 ? g2.moveTo(x, yy) : g2.lineTo(x, yy); } g2.stroke(); g2.restore(); }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .02; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1.15;
  for (const c of ['myth', 'digest', 'cold', 'heart', 'sun', 'tip', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  man.position.set(0, 0, -.4); man.rotation.set(0, 0, 0); setPose(man, {}); setXray(0); plate.visible = true; sun.visible = false; PS.begin(); const hud = [];
  heart.scale.set(.05, .06, .045); lungs.forEach(l => l.scale.set(.065, .11, .055)); let sp = 0, sx = 0, sz = 1.4;

  if (t < TL.myth) { // gancho: salta tras comer
    plate.visible = true; const k = smooth(.6, 2.6, t); jump(k); sp = t - 2.1;
    if (t > 2.1 && t < 2.3) flash = .35;
    camOrbit(man.position.clone().add(V3(0, 1.0, 0)), lerp(4.0, 3.4, smooth(0, 5, t)), .55, .2, 38); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('EL CORTE DE DIGESTIÓN', 300, smooth(0, .2, t), smooth(1.4, 1.9, t)); stamp('NO EXISTE', W / 2, 1500, smooth(1.9, 2.2, t), -.06, '#ff5a40', 100); });
  } else if (t < TL.digest) { // mito: dos horas / Cruz Roja
    const lt = t - TL.myth, span = TL.digest - TL.myth; setPose(man, { hdF: .15 + .05 * Math.sin(lt * 2), shF: [.3, .5], elb: [1.2, 1.4] }); man.position.set(-.7, 0, -.8); man.rotation.y = -.6;
    camOrbit(V3(-1.0, 1.05, -.9), 3.5 - lt * .03, .9, .18, 38);
    const hrs = Math.min(2, smooth(.3, 3, lt) * 2);
    hud.push(() => { two(null, 'ESPERA DOS HORAS', 'DESPUÉS DE COMER', smooth(.1, .4, lt) * (1 - smooth(span * .3, span * .36, lt)), 300); counter('ESPERA', fmt(hrs, 1), 'h', 1450, smooth(.2, .5, lt) * (1 - smooth(span * .3, span * .36, lt)));
      card('CRUZ ROJA AMERICANA', 'revisó los estudios', 'Scientific Advisory Council, 2011', smooth(span * .36, span * .45, lt), 1400); stamp('0 PRUEBAS', W / 2, 330, smooth(span * .7, span * .76, lt), -.05, '#ff5a40', 96); });
  } else if (t < TL.cold) { // digestión: rayos X
    const lt = t - TL.digest, span = TL.cold - TL.digest; setXray(1); plate.visible = false; setPose(man, gait(lt * .7, 0)); man.rotation.y = .4;
    const pulse = .5 + .5 * Math.sin(lt * 5); stomach.material.emissiveIntensity = 1 + pulse; stomGlow.scale.setScalar(.3 + pulse * .1);
    const st = stomach.getWorldPosition(V3()); for (let i = 0; i < 40; i++) { const u = fract(lt * .6 + i / 40); const a = i * 2.4; const from = V3(Math.cos(a) * .5, .7 + Math.sin(a) * .6, -.4 + Math.sin(a * 1.3) * .2); padd(from.lerp(st, easeIn(u)), [2.2, .5, .4], .05 * (1 - u * .5)); }
    const armOk = smooth(span * .45, span * .55, lt); const lh = J.lHand.getWorldPosition(V3()), rh = J.rHand.getWorldPosition(V3());
    for (const p of [lh, rh]) padd(p, [.4, 1.6, .6].map(c => c * armOk), .25);
    camOrbit(V3(0, 1.05, -.4), 2.6, .3 + lt * .02, .1, 36); bloomS = .75;
    hud.push(() => { two(null, 'MÁS SANGRE', 'AL ESTÓMAGO', smooth(.1, .4, lt) * (1 - smooth(span * .42, span * .48, lt)), 300); two(null, 'PERO TUS BRAZOS', 'SIGUEN CON FUERZA', smooth(span * .48, span * .55, lt), 300); });
  } else if (t < TL.heart) { // agua fría: reflejo de jadeo
    const lt = t - TL.cold, span = TL.heart - TL.cold; plate.visible = false; const k = smooth(.3, 2.0, lt); jump(k); sp = lt - 1.3;
    const gasp = smooth(1.5, 1.8, lt) * (1 - smooth(2.6, 3.4, lt)); if (lt > 1.4) { man.position.y = lerp(man.position.y, -.55, smooth(1.4, 1.8, lt)); man.rotation.x = .15; setXray(smooth(1.4, 1.8, lt) * .55); heart.visible = false; heartGlow.visible = false; stomach.visible = false; stomGlow.visible = false; lungs.forEach(l => l.scale.set(.065 * (1 + gasp * .5), .11 * (1 + gasp * .45), .055 * (1 + gasp * .5))); setPose(man, { jaw: gasp * .5, hdF: -gasp * .3, shF: [2.4, 2.4], elb: [.6, .6] }); }
    if (lt > 1.3 && lt < 1.5) flash = .35;
    for (const b of bub) { const u = fract(lt * .8 + b[3]); if (lt > 1.8) padd(V3(b[0] * .3, man.position.y + 1.55 + u * 1.2, man.position.z + .1 + b[1] * .3), [.8, 1.6, 2.2], .04 * (1 - u)); }
    const tgt = man.position.clone().add(V3(0, lt < 1.4 ? 1.0 : 1.4, 0)); camOrbit(tgt, lt < 1.4 ? 3.6 : lerp(3.4, 2.5, smooth(1.4, 2.4, lt)), .7, lt < 1.4 ? .2 : .05, 38);
    expo = lt > 1.4 ? .95 : 1.15; bloomS = .7;
    hud.push(() => { stamp('AGUA FRÍA', W / 2, 330, smooth(.05, .3, lt), -.05, '#7fd4ff', 96); two(null, 'BOCANADA', 'SIN QUERER', smooth(1.7, 2.0, lt), 1450, 60); });
  } else if (t < TL.sun) { // corazón: hidrocución
    const lt = t - TL.heart, span = TL.sun - TL.heart; plate.visible = false; man.position.set(0, -.85, 1.4); man.rotation.set(.3, 0, 0); setPose(man, { shF: [2.2, 2.2], elb: [.5, .5], hdF: -.2 }); setXray(1); stomach.visible = false; stomGlow.visible = false;
    const slow = smooth(span * .25, span * .55, lt); const per = lerp(.75, 1.9, slow); const beat = Math.exp(-fract(lt / per) * 8); heart.scale.set(.05 * (1 + beat * .25), .06 * (1 + beat * .25), .045 * (1 + beat * .25)); heartGlow.scale.setScalar(.2 + beat * .25);
    const faint = smooth(span * .6, span * .8, lt); camOrbit(J.chest.getWorldPosition(V3()), lerp(2.3, 2.7, lt / span), .5 + lt * .03, .12, 36); expo = lerp(1, .6, faint); bloomS = .85;
    hud.push(() => { two(null, 'EL CORAZÓN', 'FRENA DE GOLPE', smooth(.1, .4, lt) * (1 - smooth(span * .55, span * .62, lt)), 300); ecg(smooth(.2, .6, lt), lt, slow); stamp('HIDROCUCIÓN', W / 2, 330, smooth(span * .62, span * .7, lt), -.05, '#ff5a40', 96); });
  } else if (t < TL.tip) { // calor + comida + alcohol + salto
    const lt = t - TL.sun, span = TL.tip - TL.sun; sun.visible = true; setPose(man, { shF: [.2, .6], elb: [.4, 1.5], hdF: -.1 }); man.position.set(-.2, 0, -.6); expo = 1.35;
    const k = smooth(span * .72, span * .98, lt); if (k > 0) { plate.visible = true; jump(k); sp = lt - span * .92; }
    camOrbit(V3(-.4, .9, -.2), 3.6, .75, .25, 40); bloomS = .9;
    const items = [['☀ CALOR', 0], ['+ COMIDA', .22], ['+ ALCOHOL', .44], ['+ AGUA HELADA', .66]];
    hud.push(() => { items.forEach(([s, f], i) => txt(s, W / 2, 330 + i * 80, 54, { font: 'Montserrat', weight: 800, alpha: smooth(span * f, span * f + .25, lt), fill: i === 3 ? '#7fd4ff' : copperGrad(200, 880, 330 + i * 80, .5) })); stamp('RIESGO', W / 2, 1520, smooth(span * .8, span * .86, lt), -.06, '#ff5a40', 100); });
  } else if (t < TL.you) { // consejo: nuca, cara, muñecas
    const lt = t - TL.tip, span = TL.you - TL.tip; plate.visible = false; const crouch = smooth(.2, .8, lt); man.position.set(0, -crouch * .35, -.35);
    const step = lt < span * .38 ? 0 : lt < span * .58 ? 1 : 2; const tgtH = [[J.neck, 'NUCA'], [J.head, 'CARA'], [J.lHand, 'MUÑECAS']][step];
    setPose(man, { hipF: [crouch * 1.3, crouch * 1.3], knee: [crouch * 2, crouch * 2], ank: [-crouch * .6, -crouch * .6], spF: crouch * .4, shF: step === 2 ? [1.2, 1.2] : [2.4, 2.0], elb: step === 2 ? [.4, .4] : [2.2, 2.4], shT: [.6, .6] });
    const p = tgtH[0].getWorldPosition(V3()); if (step === 1) p.y += .1; for (let i = 0; i < 26; i++) { const u = fract(lt * 1.5 + i / 26); const a = i * 2.39; padd(p.clone().add(V3(Math.cos(a) * .08, .1 - u * .4, Math.sin(a) * .08)), [.8, 1.8, 2.6], .03 * (1 - u)); }
    const gl = glowSprite; camOrbit(V3(0, .85, -.3), 3.1, .5, .15, 38); bloomS = .7;
    hud.push(() => { two(null, 'ENTRA POCO A POCO', 'Y MÓJATE…', smooth(.1, .4, lt) * (1 - smooth(span * .7, span * .76, lt)), 300); const sp2 = project(p); txt(tgtH[1], sp2.x, sp2.y - 90, 52, { font: 'Montserrat', weight: 800, alpha: smooth(0, .25, lt - [0, span * .38, span * .58][step]) * (1 - smooth(span * .7, span * .76, lt)), fill: '#7fd4ff' });
      two(null, '¿MAREO O ZUMBIDO?', 'SAL DEL AGUA', smooth(span * .76, span * .82, lt), 300); });
  } else if (t < TL.brand) { // ¿a ti también?
    const lt = t - TL.you; plate.visible = true; setPose(man, { ...gait(lt * .5, 0), shF: [.2, .2] }); man.position.set(-.3, 0, -.7); man.rotation.y = .5 + lt * .1;
    camOrbit(V3(-.4, .9, -.4), 3.8, .6 + lt * .04, .2, 38);
    hud.push(() => { two(null, '¿TE HACÍAN ESPERAR', 'DOS HORAS?', smooth(.1, .4, lt), 300); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, 1, lt) }); });
  } else { const lt = t - TL.brand; man.position.set(0, -1.2, 2.2); man.rotation.set(1.3, 0, 0); setPose(man, gait(lt * .5, .3)); camOrbit(V3(0, -.2, 1.5), 6 + lt * .3, .6, .3, 35); expo = .8; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }

  if (sp > 0) { const p0 = V3(sx, 0, sz); for (const d of drops) { const u = sp / d[2]; if (u > 1) continue; const r = d[1] * .5 * u; padd(V3(p0.x + Math.cos(d[0]) * r, Math.max(-.05, d[1] * .8 * u - 2.4 * u * u * d[2]), p0.z + Math.sin(d[0]) * r), [1.4, 2.2, 2.8], .05 * (1 - u)); } }
  waves(t, sp, sx, sz);
  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(2.25); coverText('EL CORTE DE', 'DIGESTIÓN NO EXISTE', 'lo peligroso de verdad es otra cosa'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
