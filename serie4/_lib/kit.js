// Kit de la serie «mitos del deporte» (NO LO SABÍAS): maniquí humano articulado, escenario, materiales y HUD comunes.
// Se importa desde render/main.js de cada vídeo junto a core.js.
import { THREE, W, H, clamp, lerp, smooth, easeOut, g2, txt, copperGrad, SOFT } from './core.js';

// ---------------------------------------------------------------- HUD comunes
export function stamp(s, x, y, a, rot = -.1, col = '#ff6a4a', size = 92) {
  if (a <= .01) return; const sc = lerp(1.6, 1, easeOut(clamp(a * 1.4)));
  g2.save(); g2.translate(x, y); g2.rotate(rot); g2.scale(sc, sc); g2.globalAlpha = clamp(a); g2.strokeStyle = col; g2.lineWidth = 8; g2.shadowColor = col; g2.shadowBlur = 25;
  g2.font = `800 ${size}px Montserrat`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.letterSpacing = '6px';
  const w = g2.measureText(s).width + 70; g2.strokeRect(-w / 2, -size * .8, w, size * 1.6); g2.fillStyle = col; g2.fillText(s, 0, 4); g2.restore();
}
export function two(top, l1, l2, a, y = 300, size = 50) {
  if (a <= .01) return;
  if (l1) txt(l1, W / 2, y, size, { font: 'Montserrat', weight: 800, alpha: a });
  if (l2) txt(l2, W / 2, y + size * 1.24, size, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(160, 920, y + 62, .5) });
  if (top) txt(top, W / 2, y - 62, 24, { spacing: 7, alpha: a * .8, fill: '#e3a372' });
}
export const win = (t, a, b, f = .3) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
export const flashAt = (t, c, d = .28, amp = .3) => (t >= c && t < c + d) ? amp * (1 - (t - c) / d) : 0;
// Tarjeta con fuente (estudio) abajo
export function card(l1, l2, src, a, y = 1430) {
  if (a <= .01) return; const k = easeOut(clamp(a * 1.3));
  g2.save(); g2.globalAlpha = a * .82; g2.fillStyle = 'rgba(6,12,24,.78)'; g2.strokeStyle = 'rgba(227,163,114,.75)'; g2.lineWidth = 2;
  const w = 880, h = src ? 210 : 170, x = W / 2 - w / 2, yy = y - h / 2 + (1 - k) * 40;
  g2.beginPath(); g2.roundRect(x, yy, w, h, 26); g2.fill(); g2.stroke(); g2.restore();
  txt(l1, W / 2, yy + 58, 46, { font: 'Montserrat', weight: 800, alpha: a });
  if (l2) txt(l2, W / 2, yy + 112, 40, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(200, 880, yy + 112, .5) });
  if (src) txt(src, W / 2, yy + h - 34, 24, { weight: 300, alpha: a * .8, spacing: 1 });
}
// Contador grande con unidad
export function counter(label, v, unit, y, a, size = 120) {
  if (a <= .01) return;
  txt(label, W / 2, y - size * .85, 24, { spacing: 7, alpha: a * .8, fill: '#e3a372' });
  txt(v + (unit ? ' ' + unit : ''), W / 2, y, size, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(180, 900, y, .5), spacing: 2 });
}
// Cruz roja «MITO» sobre un texto
export function mythCross(s, y, a, cross) {
  if (a <= .01) return; txt(s, W / 2, y, 52, { font: 'Montserrat', weight: 800, alpha: a * (1 - cross * .35) });
  if (cross > .01) { g2.save(); g2.globalAlpha = a; g2.strokeStyle = '#ff5a40'; g2.lineWidth = 10; g2.shadowColor = '#ff5a40'; g2.shadowBlur = 20; g2.lineCap = 'round';
    g2.font = '800 52px Montserrat'; const w = g2.measureText(s).width / 2 + 30; const k = easeOut(clamp(cross));
    g2.beginPath(); g2.moveTo(W / 2 - w, y); g2.lineTo(W / 2 - w + 2 * w * k, y); g2.stroke(); g2.restore(); }
}

// ---------------------------------------------------------------- materiales
export const xray = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uCol: { value: new THREE.Color(...c) }, uA: { value: 1 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uCol; uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(clamp(1.-abs(dot(vN,vV)),0.,1.),2.); gl_FragColor=vec4(uCol*(f*.9+.06)*uA,(f*.7+.05)*uA); }` });
export const glowSprite = (col, s = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: new THREE.Color(...col), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.scale.setScalar(s); return sp; };

// ---------------------------------------------------------------- escenario
// Suelo oscuro con anillo cobre y rejilla tenue (estudio NO LO SABÍAS)
export function makeStage(radius = 6) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius * 4, 96), new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: .55, metalness: .2 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * .98, radius, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .8, .4), side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .005; g.add(ring);
  const grid = new THREE.GridHelper(radius * 2, 24, 0x2a3c5c, 0x16243c); grid.position.y = .003; grid.material.transparent = true; grid.material.opacity = .35; g.add(grid);
  g.userData = { floor, ring, grid }; return g;
}
export function studioLights(scene) {
  const hemi = new THREE.HemisphereLight(0xb8ccff, 0x2a1d12, .75); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe2c0, 2.4); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fb4ff, 1.4); rim.position.set(4, 3, -4); scene.add(rim);
  return { hemi, key, rim };
}

// ---------------------------------------------------------------- maniquí
// Altura ~1,8 m, mira hacia +z, pies en y=0 con la pose neutra. Articulaciones como Groups.
export function makeMannequin(opts = {}) {
  const col = opts.color ?? 0x9aaecb, acc = opts.accent ?? 0xc8743f;
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .42, metalness: .08 });
  const jmat = new THREE.MeshStandardMaterial({ color: acc, roughness: .35, metalness: .3, emissive: acc, emissiveIntensity: .15 });
  const cap = (r, l) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 16), mat);
  const ball = (r, m = jmat) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
  const J = {}; const root = new THREE.Group(); root.position.y = .98; J.root = root;
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); pelvis.scale.set(.17, .11, .11); root.add(pelvis);
  const spine = new THREE.Group(); spine.position.y = .06; root.add(spine); J.spine = spine;
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat); torso.scale.set(.19, .27, .12); torso.position.y = .24; spine.add(torso);
  const chest = new THREE.Group(); chest.position.y = .4; spine.add(chest); J.chest = chest;
  const neck = new THREE.Group(); neck.position.y = .06; chest.add(neck); J.neck = neck;
  const nm = cap(.045, .07); nm.position.y = .05; neck.add(nm);
  const head = new THREE.Group(); head.position.y = .12; neck.add(head); J.head = head;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat); skull.scale.set(.095, .118, .11); skull.position.set(0, .1, 0); head.add(skull);
  const jaw = new THREE.Group(); jaw.position.set(0, .06, .02); head.add(jaw); J.jaw = jaw;
  const jm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat); jm.scale.set(.07, .05, .07); jm.position.set(0, -.03, .045); jaw.add(jm);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.018, .04, 10), mat); nose.rotation.x = Math.PI / 2; nose.position.set(0, .1, .115); head.add(nose);
  J.skull = skull; J.jawMesh = jm; J.torso = torso; J.pelvis = pelvis;
  for (const s of [1, -1]) { // s=1 izquierda (+x)
    const k = s > 0 ? 'l' : 'r';
    const sh = new THREE.Group(); sh.position.set(.2 * s, .02, 0); chest.add(sh); sh.add(ball(.05)); J[k + 'Sh'] = sh;
    const ua = cap(.045, .24); ua.position.y = -.15; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -.31; sh.add(el); el.add(ball(.04)); J[k + 'El'] = el;
    const fa = cap(.038, .22); fa.position.y = -.14; el.add(fa);
    const hand = new THREE.Group(); hand.position.y = -.28; el.add(hand); J[k + 'Hand'] = hand;
    const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); hm.scale.set(.035, .07, .05); hm.position.y = -.05; hand.add(hm); J[k + 'HandMesh'] = hm;
    const hip = new THREE.Group(); hip.position.set(.1 * s, -.06, 0); root.add(hip); hip.add(ball(.055)); J[k + 'Hip'] = hip;
    const th = cap(.065, .33); th.position.y = -.22; hip.add(th); J[k + 'Thigh'] = th;
    const kn = new THREE.Group(); kn.position.y = -.45; hip.add(kn); kn.add(ball(.05)); J[k + 'Knee'] = kn;
    const sn = cap(.05, .33); sn.position.y = -.22; kn.add(sn); J[k + 'Shin'] = sn;
    const an = new THREE.Group(); an.position.y = -.46; kn.add(an); J[k + 'Ankle'] = an;
    const ft = new THREE.Mesh(new THREE.BoxGeometry(.09, .06, .24), mat); ft.position.set(0, -.03, .06); an.add(ft);
  }
  root.userData.J = J; root.userData.mat = mat; root.userData.jmat = jmat;
  const holder = new THREE.Group(); holder.add(root); holder.userData = { J, mat, jmat, root };
  setPose(holder, {}); return holder;
}
// Pose en términos anatómicos (radianes). Campos opcionales; por defecto, de pie relajado.
export const BASE = { y: 0, rx: 0, ry: 0, rz: 0, spF: 0, spT: 0, spS: 0, nkF: 0, hdF: 0, hdT: 0, hdS: 0, jaw: 0,
  shF: [0, 0], shA: [.08, .08], shT: [0, 0], elb: [.15, .15], hipF: [0, 0], hipA: [.02, .02], knee: [0, 0], ank: [0, 0] };
export function setPose(m, p) {
  const J = m.userData.J; const q = { ...BASE, ...p };
  J.root.position.y = .98 + q.y; J.root.rotation.set(q.rx, q.ry, q.rz, 'YXZ');
  J.spine.rotation.set(q.spF, q.spT, q.spS); J.neck.rotation.set(q.nkF, 0, 0); J.head.rotation.set(q.hdF, q.hdT, q.hdS, 'YXZ'); J.jaw.rotation.x = q.jaw;
  [['l', 0, 1], ['r', 1, -1]].forEach(([k, i, s]) => {
    J[k + 'Sh'].rotation.set(-q.shF[i], q.shT[i] * s, q.shA[i] * s, 'XZY'); J[k + 'El'].rotation.set(-q.elb[i], 0, 0);
    J[k + 'Hip'].rotation.set(-q.hipF[i], 0, q.hipA[i] * s); J[k + 'Knee'].rotation.set(q.knee[i], 0, 0); J[k + 'Ankle'].rotation.set(-q.ank[i], 0, 0);
  });
}
export function mixPose(a, b, k) {
  const o = {}; const A = { ...BASE, ...a }, B = { ...BASE, ...b };
  for (const key in BASE) o[key] = Array.isArray(BASE[key]) ? [lerp(A[key][0], B[key][0], k), lerp(A[key][1], B[key][1], k)] : lerp(A[key], B[key], k);
  return o;
}
// Ciclo de marcha / carrera (ph en ciclos)
export function gait(ph, run = 0) {
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  const amp = lerp(.45, .85, run);
  return { y: -Math.abs(c) * lerp(.02, .06, run) + lerp(0, -.04, run), spF: lerp(.04, .18, run), spT: s * .08,
    hipF: [s * amp + run * .2, -s * amp + run * .2], knee: [Math.max(0, -c) * lerp(.5, 1.5, run) + .1, Math.max(0, c) * lerp(.5, 1.5, run) + .1],
    shF: [-s * lerp(.35, .7, run), s * lerp(.35, .7, run)], elb: [lerp(.25, 1.5, run), lerp(.25, 1.5, run)], ank: [s * .15, -s * .15], hdF: -lerp(.04, .14, run) };
}
