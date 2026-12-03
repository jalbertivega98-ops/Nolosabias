// NO LO SABÍAS — «Por qué un golpe en la barbilla te apaga»
// Un impacto en la punta de la mandíbula actúa con gran brazo de palanca respecto al eje del cuello → aceleración rotacional alta de la cabeza.
// La rotación produce deformaciones de cizalla en el encéfalo; afectan al tronco encefálico / sistema reticular activador (vigilia) → pérdida de conciencia (Ommaya y Gennarelli 1974).
// Un cuello más fuerte reduce la aceleración de la cabeza. Todo KO es una conmoción cerebral.
import { THREE, W, H, TL, clamp, lerp, smooth, easeInOut, easeOut, easeIn, rng, V3, g2, camera, Particles, txt, copperGrad, camOrbit, bigStat, drawBrand, coverText, finish, fract, fmt, project, callout, arrowXY } from '../../lib/core.js';
import { stamp, two, win, flashAt, card, mythCross, xray, glowSprite, makeStage, studioLights, makeMannequin, setPose, mixPose, gait, counter } from '../../lib/kit.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .022, .045); scene.fog = new THREE.FogExp2(new THREE.Color(.015, .03, .06), .03);
studioLights(scene);
// ring
const ring = new THREE.Group(); scene.add(ring); { const can = new THREE.Mesh(new THREE.BoxGeometry(7, .3, 7), new THREE.MeshStandardMaterial({ color: 0x1b2a48, roughness: .8 })); can.position.y = -.15; ring.add(can);
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xd98a52, emissive: 0x5a2a0a, roughness: .4 });
  for (const h of [.5, .9, 1.3]) for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 7, 8), ropeM); r.rotation.z = Math.PI / 2; r.rotation.y = i * Math.PI / 2; r.position.set(i % 2 ? (i === 1 ? 3.4 : -3.4) : 0, h, i % 2 ? 0 : (i === 0 ? 3.4 : -3.4)); ring.add(r); }
  for (const [x, z] of [[3.4, 3.4], [-3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 1.5, 12), new THREE.MeshStandardMaterial({ color: 0xcfd6e0 })); p.position.set(x, .75, z); ring.add(p); } }
const A = makeMannequin({ color: 0xd98a52, accent: 0x1b2a48 }); scene.add(A); const JA = A.userData.J;
const B = makeMannequin(); scene.add(B); const JB = B.userData.J;
const gloveM = new THREE.MeshStandardMaterial({ color: 0xc8301a, roughness: .35 });
for (const J of [JA, JB]) for (const k of ['l', 'r']) { const g = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), gloveM); g.position.y = -.05; g.scale.set(1, 1.1, 1.2); J[k + 'Hand'].add(g); J[k + 'HandMesh'].visible = false; }
// cerebro (dentro de la cabeza de B)
const brainG = new THREE.Group(); brainG.position.set(0, .11, -.005); JB.head.add(brainG);
const skullX = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), xray([.5, .85, 1.7])); skullX.scale.set(.098, .122, .113); brainG.add(skullX);
const brain = new THREE.Group(); brainG.add(brain);
const brainMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0xe8a0a0, roughness: .6, emissive: 0x401010 })); brainMesh.scale.set(.075, .07, .09); brainMesh.position.y = .015; brain.add(brainMesh);
{ const p = brainMesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)); const n = Math.sin(v.x * 22) * Math.sin(v.y * 19) * Math.sin(v.z * 17) * .05; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); } brainMesh.geometry.computeVertexNormals(); }
const stem = new THREE.Mesh(new THREE.CapsuleGeometry(.016, .07, 6, 10), new THREE.MeshStandardMaterial({ color: 0xffe2c0, emissive: 0xffa050, emissiveIntensity: 1.2 })); stem.position.set(0, -.07, -.01); stem.rotation.x = .2; brain.add(stem);
const stemGlow = glowSprite([2.4, 1.3, .5], .12); stemGlow.position.copy(stem.position); brain.add(stemGlow);
const PS = new Particles(2000, { size: .02, seed: 3 }); scene.add(PS.obj);

const GUARD = { shF: [1.1, 1.1], shA: [.15, .15], elb: [2.3, 2.3], shT: [.4, .4], hipF: [.15, -.1], knee: [.25, .2], spF: .12, hdF: .15 };
function punch(k) { return { ...GUARD, shF: [1.1, lerp(1.1, 1.55, k)], elb: [2.3, lerp(2.3, .15, k)], shT: [.4, lerp(.4, 0, k)], spT: -k * .3 }; }
function setXray(on) { const m = B.userData.mat; m.transparent = on > 0; m.opacity = lerp(1, .18, on); m.depthWrite = on < .5; brainG.visible = on > .01; skullX.material.uniforms.uA.value = on; if (m.userData.xr !== (on > 0)) { m.userData.xr = on > 0; m.needsUpdate = true; } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); camera.up.set(0, 1, 0); camera.near = .02; camera.far = 500;
  let bloomS = .55, flash = 0, fade = 0, expo = 1;
  for (const c of ['lever', 'brain', 'stem', 'legs', 'neck', 'danger', 'you', 'brand']) flash = Math.max(flash, flashAt(t, TL[c]));
  A.visible = true; A.position.set(0, 0, -.75); A.rotation.set(0, 0, 0); B.position.set(0, 0, .75); B.rotation.set(0, Math.PI, 0); setPose(A, GUARD); setPose(B, GUARD); setXray(0);
  brain.rotation.set(0, 0, 0); stemGlow.scale.setScalar(.12); stem.material.emissiveIntensity = 1.2; PS.begin(); const hud = [];
  const hitAt = (tt, at) => smooth(at - .25, at, tt);

  if (t < TL.lever) { // gancho: golpe a la barbilla
    const k = hitAt(t, 1.2); setPose(A, punch(k)); const snap = smooth(1.2, 1.45, t); setPose(B, { ...GUARD, hdT: -snap * .9, hdS: snap * .2, shF: [lerp(1.1, .3, snap), lerp(1.1, .3, snap)], elb: [lerp(2.3, .4, snap), lerp(2.3, .4, snap)] });
    if (t > 1.2 && t < 1.5) flash = .45;
    camOrbit(V3(0, 1.5, .4), lerp(2.9, 2.3, smooth(0, 3, t)), Math.PI - .6, .08, 35); fade = 1 - smooth(0, .2, t);
    hud.push(() => { mythCross('EL GOLPE MÁS FUERTE', 300, smooth(0, .2, t), smooth(2.2, 2.8, t)); stamp('LA BARBILLA', W / 2, 1520, smooth(3.6, 3.9, t), -.06, '#ff5a40', 90); });
  } else if (t < TL.brain) { // palanca
    const lt = t - TL.lever, span = TL.brain - TL.lever; A.visible = false; const chin = lt < span * .55; const ph = fract(lt / (span * .55)); const hit = smooth(.35, .45, ph) * (1 - smooth(.8, 1, ph));
    setPose(B, { hdT: chin ? -hit * 1.0 : 0, hdF: chin ? 0 : -hit * .15 }); setXray(.6);
    camOrbit(JB.head.getWorldPosition(V3()).add(V3(0, .1, 0)), 1.1, Math.PI + .0, .9, 35); camera.up.set(0, 0, -1); camera.lookAt(JB.head.getWorldPosition(V3()).add(V3(0, .1, 0)));
    hud.push(() => { two(null, 'LA MANDÍBULA', 'ES UNA PALANCA', smooth(.1, .4, lt), 300); txt(chin ? 'GOLPE EN LA PUNTA' : 'GOLPE EN LA FRENTE', W / 2, 1450, 46, { font: 'Montserrat', weight: 800, alpha: smooth(.5, .8, lt), fill: chin ? copperGrad(200, 880, 1450, .5) : '#7fd4ff' });
      txt(chin ? 'LA CABEZA GIRA MUCHÍSIMO' : 'GIRA MUCHO MENOS', W / 2, 1530, 36, { weight: 300, alpha: smooth(.8, 1.1, lt) }); });
  } else if (t < TL.stem) { // el cerebro flota
    const lt = t - TL.brain; A.visible = false; const sw = Math.sin(lt * 3.2); setPose(B, { hdT: sw * .5 }); setXray(1); brain.rotation.y = -Math.sin(lt * 3.2 - .9) * .25; brainMesh.scale.set(.075 * (1 + Math.abs(sw) * .08), .07, .09 * (1 - Math.abs(sw) * .05));
    camOrbit(JB.head.getWorldPosition(V3()).add(V3(0, .11, 0)), .75, Math.PI + .7, .25, 35); camera.position.sub(JB.head.getWorldPosition(V3())).multiplyScalar(1.75).add(JB.head.getWorldPosition(V3())); bloomS = .7;
    hud.push(() => { two(null, 'EL CEREBRO NO VA', 'ATORNILLADO', win(lt, .05, 3), 300); two(null, 'SE RETUERCE', 'Y SE ESTIRA', smooth(3, 3.3, lt), 300); });
  } else if (t < TL.legs) { // interruptor
    const lt = t - TL.stem, span = TL.legs - TL.stem; A.visible = false; setXray(1); const off = smooth(span * .62, span * .72, lt); stem.material.emissiveIntensity = lerp(1.6, 0, off); stemGlow.scale.setScalar(lerp(.16 + .03 * Math.sin(lt * 8), .001, off));
    camOrbit(JB.head.getWorldPosition(V3()).add(V3(0, .06, 0)), 1.05, Math.PI + .9, .1, 35); expo = lerp(1, .45, off); bloomS = .8;
    hud.push(() => { callout(stem.getWorldPosition(V3()), 120, 260, 'TRONCO ENCEFÁLICO', 'el interruptor de la vigilia', smooth(.6, 1, lt) * (1 - off)); two(null, 'SE APAGA…', 'Y CAES', smooth(span * .7, span * .78, lt), 300, 60); });
  } else if (t < TL.neck) { // cae rígido
    const lt = t - TL.legs; const fall = easeIn(smooth(.4, 1.6, lt)); setPose(B, { shA: [.1, .1], elb: [.1, .1], hipF: [0, 0], knee: [0, 0] }); B.rotation.set(-fall * 1.5, Math.PI, 0, 'YXZ');
    if (lt > 1.6 && lt < 1.8) flash = .3; camOrbit(V3(0, lerp(.9, .3, smooth(.4, 1.6, t - TL.legs)), 1.4), 3.8, -.25, .95, 35);
    hud.push(() => { two(null, 'CAE RÍGIDO', 'COMO UN TABLÓN', smooth(.2, .5, lt), 300); txt('aunque el golpe pareciera flojo', W / 2, 1520, 38, { weight: 300, alpha: smooth(1.8, 2.1, lt) }); });
  } else if (t < TL.danger) { // defensa: barbilla abajo y cuello fuerte
    const lt = t - TL.neck, span = TL.danger - TL.neck; const k = hitAt(fract(lt / 2.2) * 2.2, 1); setPose(A, punch(k)); const snap = smooth(1, 1.2, fract(lt / 2.2) * 2.2) * (1 - smooth(1.6, 2.1, fract(lt / 2.2) * 2.2));
    setPose(B, { ...GUARD, hdF: .45, hdT: -snap * .2, shF: [1.3, 1.3], elb: [2.5, 2.5] });
    camOrbit(V3(0, 1.5, .4), 2.4, Math.PI - .6, .08, 35);
    hud.push(() => { two(null, 'BARBILLA ABAJO', 'Y CUELLO FUERTE', smooth(.1, .4, lt), 300); txt('LA CABEZA GIRA MENOS', W / 2, 1520, 44, { font: 'Montserrat', weight: 800, alpha: smooth(span * .4, span * .5, lt), fill: copperGrad(200, 880, 1520, .5) }); });
  } else if (t < TL.you) { // conmoción
    const lt = t - TL.danger; A.visible = false; setXray(1); brainMesh.material.emissive.setRGB(.25 + .2 * Math.sin(lt * 6), .03, .03); camOrbit(JB.head.getWorldPosition(V3()).add(V3(0, .1, 0)), 1.35, Math.PI + .5, .2, 35); bloomS = .8;
    hud.push(() => { stamp('CONMOCIÓN CEREBRAL', W / 2, 330, smooth(.3, .6, lt), -.05, '#ff5a40', 60); txt('no se cura con una ducha', W / 2, 1520, 42, { weight: 300, alpha: smooth(1.6, 1.9, lt) }); });
  } else if (t < TL.brand) { const lt = t - TL.you; brainMesh.material.emissive.setRGB(.25, .06, .06); setPose(A, GUARD); setPose(B, GUARD); camOrbit(V3(0, 1.15, 0), 5.4, Math.PI / 2 + .5 + lt * .05, .15, 35);
    hud.push(() => { two(null, '¿HAS VISTO UN KO', 'EN DIRECTO?', smooth(.1, .4, lt), 320); txt('Cuéntanoslo 👇', W / 2, 1520, 44, { weight: 600, alpha: smooth(.6, .9, lt) }); });
  } else { const lt = t - TL.brand; camOrbit(V3(0, 1, 0), 6 + lt * .3, 1.2, .2, 35); expo = .7; fade = Math.min(.55, lt * .5); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  if (t >= TL.danger) {} else brainMesh.material.emissive.setRGB(.25, .06, .06);

  PS.end(); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: bloomS, expo });
}
function renderCover() { renderFrame(1.35); coverText('POR QUÉ UN GOLPE', 'EN LA BARBILLA', 'te apaga como un interruptor'); }
window.renderCover = () => { renderCover(); return true; };
window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
