// NO LO SABÍAS — «Cuando te toca el Gordo…» (cuerpo 3D en rayos X, plano continuo). Formato de «copa».
// Datos: respuesta de estrés (amígdala → hipotálamo → médula suprarrenal: adrenalina en segundos) igual ante emoción negativa o positiva intensa;
// taquicardia, midriasis, temblor, taquipnea; corteza prefrontal menos activa con estrés agudo; dopamina (recompensa).
// Síndrome del corazón feliz: Ghadri et al., Eur Heart J 2016 (registro InterTAK, Zúrich): 20 de 485 casos con detonante emocional fueron alegrías.
// Brickman, Coates y Janoff-Bulman 1978 (Illinois): ganadores de lotería no más felices que controles. Lindqvist, Östling y Cesarini 2020 (Suecia): satisfacción vital sube y dura años.
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, easeInOut, V3, g2, camera, txt, copperGrad, drawBrand, coverText, finish, fract, rng, renderer, SOFT, project, callout } from '../../lib/core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sec, flashes, check, box, big, tag, tell, cite, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'alarma', 'corazon', 'lagrimas', 'dopamina', 'riesgo', 'anos', 'you', 'brand'];
const R = rng(11);
const pm = new THREE.PMREMGenerator(renderer); const ENV = pm.fromScene(new RoomEnvironment(), .04).texture;
const scene = new THREE.Scene();
// ---------- fondo: azul noche con brillo dorado (mañana del sorteo, tele encendida) ----------
const BGU = { uGold: { value: .5 } };
const bg = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: BGU,
  vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uGold; varying vec3 vD; void main(){ float y=vD.y*.5+.5; vec3 c=mix(vec3(.006,.014,.036),vec3(.03,.06,.12),pow(clamp(y,0.,1.),1.3));
    c+=vec3(.55,.36,.08)*pow(max(dot(vD,normalize(vec3(.2,.2,-1.))),0.),3.)*.4*uGold; gl_FragColor=vec4(c,1.); }` }));
scene.add(bg);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vP; void main(){ float r=length(vP)/2.2; vec3 c=vec3(.06,.08,.14)*(1.-smoothstep(0.,1.,r)); vec2 g=abs(fract(vP/.25)-.5); float ln=1.-smoothstep(0.,.03,min(g.x,g.y));
    c+=vec3(.9,.7,.3)*ln*.05*(1.-smoothstep(.2,1.,r)); gl_FragColor=vec4(c,1.-smoothstep(.6,1.4,r)); }` }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302010, .6));
const key = new THREE.DirectionalLight(0xffe0c0, 2.2); key.position.set(2, 3, 3); scene.add(key);
// bokeh dorado (confeti de luz) detrás
const bokeh = (() => { const n = 90, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (R() - .5) * 10, y = .6 + R() * 2.6, z = -3 - R() * 4; pos.set([x, y, z], i * 3);
    const w = R(); col.set(w < .6 ? [1, .78, .3] : w < .85 ? [1, .9, .6] : [1, .5, .25], i * 3); sz[i] = 50 + R() * 130; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uMap: { value: SOFT }, uA: { value: .5 }, uT: { value: 0 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uT; void main(){ vC=color*(.7+.3*sin(uT*1.7+position.x*4.+position.y*3.)); vec3 p=position; p.y+=sin(uT*.4+position.x)*.08; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=size*3./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uA; varying vec3 vC; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(vC*t.a*uA,1.); }` });
  const p = new THREE.Points(g, m); scene.add(p); return p; })();

// ---------- décimo (textura propia, sin logotipos) ----------
const ticket = new THREE.Group(); scene.add(ticket);
const tkC = document.createElement('canvas'); tkC.width = 512; tkC.height = 256; { const c = tkC.getContext('2d');
  const gr = c.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, '#f6ecd2'); gr.addColorStop(1, '#e8d6ae'); c.fillStyle = gr; c.fillRect(0, 0, 512, 256);
  c.strokeStyle = '#b8862e'; c.lineWidth = 8; c.strokeRect(10, 10, 492, 236); c.lineWidth = 2; c.strokeRect(22, 22, 468, 212);
  c.fillStyle = '#8a5a12'; c.font = '700 28px Montserrat'; c.textAlign = 'center'; c.fillText('SORTEO DE NAVIDAD', 256, 66); c.font = '500 18px Montserrat'; c.fillText('22 DE DICIEMBRE', 256, 92);
  c.fillStyle = '#3a2508'; c.font = '800 86px Montserrat'; c.fillText('·····', 256, 182); c.font = '700 26px Montserrat'; c.fillStyle = '#8a5a12'; c.fillText('20 €', 450, 222); c.textAlign = 'left'; c.fillText('DÉCIMO', 40, 222); }
const tkTex = new THREE.CanvasTexture(tkC); tkTex.colorSpace = THREE.SRGBColorSpace; tkTex.anisotropy = 4;
const tkMat = new THREE.MeshStandardMaterial({ map: tkTex, roughness: .7, emissive: 0xffffff, emissiveMap: tkTex, emissiveIntensity: .35, side: THREE.DoubleSide });
const tkMesh = new THREE.Mesh(new THREE.PlaneGeometry(.15, .075), tkMat); ticket.add(tkMesh);

// ---------- personaje (rayos X) ----------
const gl = await new GLTFLoader().loadAsync('../../models/Michelle.glb');
const body = gl.scene; scene.add(body); const B = {}; body.traverse(o => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; });
// quitar cascos y gafas (componentes sueltos de la malla): cascos = isla roja grande en la cabeza; gafas = lentes delante de los ojos + puente y patillas
body.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, idx = g.index.array, P = g.attributes.position, n = P.count;
  const par = new Int32Array(n).map((_, i) => i); const f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }; const un = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
  const km = new Map(); for (let i = 0; i < n; i++) { const kk = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); if (km.has(kk)) un(i, km.get(kk)); else km.set(kk, i); }
  for (let i = 0; i < idx.length; i += 3) { un(idx[i], idx[i + 1]); un(idx[i], idx[i + 2]); }
  const C = new Map(); const v = new THREE.Vector3(); o.updateMatrixWorld(true);
  for (let i = 0; i < n; i++) { const r = f(i); if (!C.has(r)) C.set(r, { n: 0, lo: [9, 9, 9], hi: [-9, -9, -9] }); const c = C.get(r); c.n++; o.getVertexPosition(i, v); o.localToWorld(v); [v.x, v.y, v.z].forEach((q, j) => { c.lo[j] = Math.min(c.lo[j], q); c.hi[j] = Math.max(c.hi[j], q); }); }
  const kill = new Set(); for (const [r, c] of C) { const head = c.lo[1] > 1.38;
    if (head && c.n > 3000 && c.n < 4000 && c.hi[0] - c.lo[0] > .2 && c.hi[0] - c.lo[0] < .3) kill.add(r); // cascos
    if (head && c.lo[2] > .08 && c.n < 400) kill.add(r); // lentes
    if (head && c.n < 40) kill.add(r); } // puente y patillas
  const keep = []; for (let i = 0; i < idx.length; i += 3) if (!kill.has(f(idx[i]))) keep.push(idx[i], idx[i + 1], idx[i + 2]); g.setIndex(keep); console.log('killed comps', kill.size); });
const REST = {}; for (const k in B) REST[k] = B[k].quaternion.clone();
const XU = { uFlush: { value: 0 }, uHeat: { value: 0 }, uA: { value: 1 }, uCool: { value: 0 } };
const xray = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
xray.onBeforeCompile = (s) => { Object.assign(s.uniforms, XU);
  s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = 'uniform float uFlush,uHeat,uA,uCool; varying vec3 vWP;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `
    float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.3);
    vec3 rim=mix(vec3(.45,.75,1.),vec3(1.,.42,.25),uHeat); rim=mix(rim,vec3(.35,.6,1.),uCool);
    float face=smoothstep(1.39,1.45,vWP.y)*smoothstep(1.62,1.55,vWP.y)*smoothstep(-.02,.06,vWP.z);
    vec3 c=rim*(.05+fr*.9)+vec3(1.,.15,.12)*uFlush*face*(.35+fr*.6);
    gl_FragColor=vec4(c*uA,1.);`); };
body.traverse(o => { if (o.isMesh) { o.userData.origMap = o.material.map; o.material = xray; o.renderOrder = 10; o.frustumCulled = false; } });
const _v = new THREE.Vector3();
const wpos = (b) => { b.updateWorldMatrix(true, false); return b.getWorldPosition(new THREE.Vector3()); };
function aim(bone, child, target) { bone.updateWorldMatrix(true, true); const a = wpos(bone), c = wpos(child); const cur = c.sub(a).normalize(); const want = target.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(cur, want); const bw = bone.getWorldQuaternion(new THREE.Quaternion()); const pw = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pw.invert().multiply(q.multiply(bw))); bone.updateWorldMatrix(false, true); }
const LEN = {}; { for (const s of ['Left', 'Right']) { LEN[s] = [wpos(B[s + 'Arm']).distanceTo(wpos(B[s + 'ForeArm'])), wpos(B[s + 'ForeArm']).distanceTo(wpos(B[s + 'Hand']))]; } }
function ik(side, hand, hint) { const S = wpos(B[side + 'Arm']); const [L1, L2] = LEN[side]; const d0 = hand.clone().sub(S); const d = clamp(d0.length(), .05, L1 + L2 - .001); const dir = d0.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const perp = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir))).normalize();
  const E = S.clone().add(dir.clone().multiplyScalar(a)).add(perp.multiplyScalar(h)); aim(B[side + 'Arm'], B[side + 'ForeArm'], E); aim(B[side + 'ForeArm'], B[side + 'Hand'], S.clone().add(dir.multiplyScalar(d))); }
function pose(o) { for (const k in B) B[k].quaternion.copy(REST[k]); body.updateMatrixWorld(true);
  ik('Left', o.L || V3(.2, .86, .03), V3(.3, 0, -1)); ik('Right', o.R || V3(-.13, 1.0, .2), o.Rhint || V3(-1, -.6, -.4));
  if (o.head) { B.Head.rotateX(o.head); } body.updateMatrixWorld(true); }


// ---------- partículas (alcohol, sangre, calor) ----------
const NP = 2600; const PP = new Float32Array(NP * 3), PC = new Float32Array(NP * 3), PS = new Float32Array(NP);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(PP, 3)); pg.setAttribute('color', new THREE.BufferAttribute(PC, 3)); pg.setAttribute('size', new THREE.BufferAttribute(PS, 1));
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uMap: { value: SOFT } },
  vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*30./-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D uMap; varying vec3 vC; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(vC*t.a,1.); }` }));
pts.frustumCulled = false; pts.renderOrder = 20; scene.add(pts);
const SEED = Array.from({ length: NP }, () => [R(), R(), R(), R()]);
let np = 0; const AL = [1, .62, .22], HT = [1, .4, .15];
function put(p, c, s, a = 1) { if (np >= NP) return; PP.set([p.x, p.y, p.z], np * 3); PC.set([c[0] * a, c[1] * a, c[2] * a], np * 3); PS[np] = s; np++; }
function flow(cu, n, t, sp, col, s = .5, a = 1, j = .004, u0 = 0, u1 = 1, seedOff = 0) { for (let i = 0; i < n; i++) { const S = SEED[(i + seedOff) % NP]; const f = fract(S[0] + t * sp); const p = cu.getPointAt(clamp(u0 + (u1 - u0) * f)); p.x += (S[1] - .5) * j; p.y += (S[2] - .5) * j; p.z += (S[3] - .5) * j;
  put(p, col, s * (.7 + S[1] * .6), a * Math.pow(Math.sin(Math.PI * f), .3)); } }
function cloud(c, r, n, t, col, s = .5, a = 1, seedOff = 0) { for (let i = 0; i < n; i++) { const S = SEED[(i + seedOff) % NP]; const th = S[0] * 6.283 + t * (.3 + S[3]), ph = Math.acos(2 * S[1] - 1), rr = Math.cbrt(S[2]);
  put(V3(c.x + Math.sin(ph) * Math.cos(th) * r.x * rr, c.y + Math.cos(ph) * r.y * rr, c.z + Math.sin(ph) * Math.sin(th) * r.z * rr), col, s * (.6 + S[3] * .7), a * (.6 + .4 * Math.sin(t * 3 + i))); } }

// ---------- HUD propios ----------
function donutPct(x, y, r, k, a, col, val, sub) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.lineWidth = 26; g2.strokeStyle = 'rgba(255,255,255,.12)'; g2.beginPath(); g2.arc(x, y, r, 0, 6.283); g2.stroke();
  g2.strokeStyle = col; g2.shadowColor = col; g2.shadowBlur = 22; g2.lineCap = 'round'; if (k > .001) { g2.beginPath(); g2.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); g2.stroke(); } g2.restore();
  txt(val, x, y + 4, 58, { font: 'Montserrat', weight: 800, alpha: a }); txt(sub, x, y + r + 54, 26, { font: 'Montserrat', weight: 800, alpha: a, fill: col, spacing: 3 }); }
function thermo(x, y, a, feel, real) { if (a <= .01) return; g2.save(); g2.globalAlpha = a;
  for (const [dx, v, col, l] of [[-150, feel, RED, 'LO QUE SIENTES'], [150, real, BLUE, 'LO QUE PASA']]) { const X = x + dx; g2.fillStyle = 'rgba(255,255,255,.12)'; g2.beginPath(); g2.roundRect(X - 22, y - 220, 44, 240, 22); g2.fill();
    g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 20; const hh = 200 * v; g2.beginPath(); g2.roundRect(X - 14, y + 10 - hh, 28, hh, 14); g2.fill(); g2.beginPath(); g2.arc(X, y + 30, 34, 0, 7); g2.fill(); g2.shadowBlur = 0;
    txt(l, X, y + 105, 24, { font: 'Montserrat', weight: 800, alpha: a, fill: col, spacing: 2 }); } g2.restore(); }
function clock(x, y, r, hrs, a) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = COP; g2.lineWidth = 6; g2.shadowColor = COP; g2.shadowBlur = 16; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.stroke();
  for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; g2.lineWidth = 4; g2.beginPath(); g2.moveTo(x + Math.sin(an) * r * .82, y - Math.cos(an) * r * .82); g2.lineTo(x + Math.sin(an) * r * .92, y - Math.cos(an) * r * .92); g2.stroke(); }
  const hA = hrs / 12 * 6.283, mA = hrs * 6.283; g2.strokeStyle = '#fff'; g2.lineCap = 'round'; g2.lineWidth = 9; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.sin(hA) * r * .5, y - Math.cos(hA) * r * .5); g2.stroke();
  g2.lineWidth = 5; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.sin(mA) * r * .75, y - Math.cos(mA) * r * .75); g2.stroke(); g2.restore(); }
function wineIcon(x, y, s, a, fill = 1, col = '#c0203c') { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s);
  const bowl = () => { g2.beginPath(); g2.moveTo(-26, -60); g2.quadraticCurveTo(-30, 0, 0, 8); g2.quadraticCurveTo(30, 0, 26, -60); };
  if (fill > 0) { g2.save(); bowl(); g2.closePath(); g2.clip(); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 14; g2.fillRect(-40, 8 - 55 * clamp(fill), 80, 60); g2.restore(); }
  g2.strokeStyle = 'rgba(255,255,255,.85)'; g2.lineWidth = 4; bowl(); g2.stroke(); g2.beginPath(); g2.moveTo(0, 8); g2.lineTo(0, 46); g2.moveTo(-20, 48); g2.lineTo(20, 48); g2.stroke();
  g2.restore(); }

function bands(a = .6) { const gr = g2.createLinearGradient(0, 0, 0, 620); gr.addColorStop(0, `rgba(2,6,14,${a})`); gr.addColorStop(1, 'rgba(2,6,14,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, 620); }
function stamp(s, x, y, a, rot = -.06, col = RED, size = 52) { if (a <= .01) return; g2.save(); g2.translate(x, y); g2.rotate(rot); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 6; g2.font = `800 ${size}px Montserrat`; const w = g2.measureText(s).width + 70;
  g2.strokeRect(-w / 2, -size * .92, w, size * 1.85); g2.restore(); g2.save(); g2.translate(x, y); g2.rotate(rot); g2.translate(-x, -y); txt(s, x, y + 2, size, { font: 'Montserrat', weight: 800, alpha: a, fill: col }); g2.restore(); }


// ---------- órganos ----------
const OM = (c, e = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, envMap: ENV, envMapIntensity: .6, emissive: c, emissiveIntensity: e, transparent: true, opacity: .92, ...o });
const org = new THREE.Group(); scene.add(org);
const SC = .72, S = (q) => [q[0] * SC, 1.15 + (q[1] - 1.15) * SC, .015 + (q[2] - .015) * SC], SR = (r) => r.map(x => x * SC);
const ell = (c, r, mat, rot = [0, 0, 0], seg = 32) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), mat); m.position.set(...c); m.scale.set(...r); m.rotation.set(...rot); m.userData.s = r.slice(); org.add(m); return m; };
const tube = (pts, r, mat) => { const cu = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); const m = new THREE.Mesh(new THREE.TubeGeometry(cu, 120, r, 12, false), mat); org.add(m); m.userData.curve = cu; return m; };
const brainMat = OM(0xe8a8b0, .15);
const brain = (() => { const g = new THREE.SphereGeometry(1, 96, 64); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const n = Math.sin(_v.x * 9 + Math.sin(_v.y * 7) * 2) * Math.sin(_v.y * 11 + _v.z * 5) * .035 + Math.sin(_v.z * 14 + _v.x * 3) * .02; const fiss = Math.exp(-(_v.x * _v.x) * 400) * .06 * (_v.y > -.2 ? 1 : 0); _v.multiplyScalar(1 + n - fiss); p.setXYZ(i, _v.x, _v.y, _v.z); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, brainMat); m.position.set(0, 1.505, -.03); m.scale.set(.068, .058, .08); m.userData.s = [.068, .058, .08]; org.add(m); return m; })();
const amyMat = OM(0xff7040, .6); const amy = [-1, 1].map(s => ell([s * .024, 1.475, -.005], [.009, .008, .011], amyMat));
const pfcMat = OM(0x8fc8ff, .8, { opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }); const pfc = ell([0, 1.525, .028], [.05, .03, .022], pfcMat);
const vtaMat = OM(0xd060ff, .8); const vta = ell([0, 1.46, -.035], [.008, .008, .008], vtaMat);
const lungMat = OM(0x8fb8e8, .05, { opacity: .16, depthWrite: false }); const lungs = [-1, 1].map(s => ell(S([s * .055, 1.26, .0]), SR([.042, .065, .038]), lungMat));
const heartMat = OM(0xc23040, .2); const heart = ell(S([.015, 1.235, .03]), SR([.03, .036, .028]), heartMat, [0, 0, -.4]);
const kidMat = OM(0xa0404a, .1); const kidneys = [-1, 1].map(s => ell(S([s * .045, 1.1, -.04]), SR([.016, .028, .013]), kidMat, [0, 0, s * .2]));
const adrMat = OM(0xffc040, .3); const adrenals = [-1, 1].map(s => ell(S([s * .043, 1.135, -.04]), SR([.013, .009, .009]), adrMat, [0, 0, -s * .5]));
const vesMat = OM(0xb02030, .25, { opacity: .45 });
const V = {};
V.carot = tube([S([.015, 1.245, .02]), [.02, 1.3, .0], [.025, 1.38, -.01], [.02, 1.44, -.02], [0, 1.48, -.03]], .004, vesMat);
V.aorta = tube([...[[.015, 1.24, .0], [.0, 1.2, -.03], [0, 1.1, -.03], [0, 1.0, -.02]].map(S), [.05, .93, -.005], [.09, .6, 0], [.1, .2, .0]], .004, vesMat);
V.aortaR = tube([S([0, 1.0, -.02]), [-.05, .93, -.005], [-.09, .6, 0], [-.1, .2, .0]], .004, vesMat);
V.adrV = [-1, 1].map(s => tube([S([s * .043, 1.135, -.04]), S([s * .02, 1.15, -.035]), S([0, 1.19, -.02]), S([.015, 1.235, .03])], .0025, vesMat));
const nerveMat = OM(0x8fc8ff, .6, { opacity: .5 });
V.nerve = [-1, 1].map(s => tube([[s * .024, 1.475, -.005], [0, 1.44, -.04], [0, 1.38, -.055], S([0, 1.25, -.07]), S([0, 1.16, -.065]), S([s * .043, 1.135, -.04])], .0018, nerveMat));
V.dopa = [-1, 1].map(s => tube([[0, 1.46, -.035], [s * .015, 1.48, .0], [s * .02, 1.51, .03], [s * .01, 1.53, .04]], .0015, OM(0xd060ff, .6, { opacity: .4 })));
const organs = { brain, pfc, heart, vta };
function armCurve(side) { return new THREE.CatmullRomCurve3([V3(...S([.015, 1.24, .02])), wpos(B[side + 'Arm']), wpos(B[side + 'ForeArm']), wpos(B[side + 'Hand'])]); }
const AD = [1, .78, .25], NV = [.6, .85, 1], DP = [.85, .35, 1], TEAR = [.55, .8, 1];

// ---------- cámara: llaves relativas a cada sección [sección, fracción, pos, target, fov] ----------
const CAMR = [
  ['hook', 0, [.32, 1.5, 1.0], [-.02, 1.43, 0], 30], ['hook', .55, [.2, 1.46, .8], [-.02, 1.4, 0], 30], ['hook', 1, [.12, 1.4, .85], [0, 1.33, 0], 34],
  ['alarma', .35, [.14, 1.52, .5], [0, 1.48, -.01], 30], ['alarma', .6, [.18, 1.35, .62], [0, 1.28, -.03], 32], ['alarma', 1, [.2, 1.2, .5], [0, 1.15, -.04], 32],
  ['corazon', .4, [.1, 1.24, .55], [0, 1.2, .0], 32], ['corazon', 1, [.05, 1.3, 1.25], [0, 1.25, 0], 34],
  ['lagrimas', .3, [.12, 1.53, .6], [0, 1.5, 0], 30], ['lagrimas', 1, [.18, 1.52, .5], [0, 1.5, -.01], 30],
  ['dopamina', .4, [.08, 1.5, .48], [0, 1.48, -.02], 30], ['dopamina', 1, [-.1, 1.42, .75], [0, 1.4, 0], 32],
  ['riesgo', .25, [.1, 1.24, .45], [.01, 1.21, .02], 32], ['riesgo', .75, [.04, 1.23, .42], [.01, 1.21, .02], 32], ['riesgo', 1, [.1, 1.25, .7], [0, 1.22, 0], 32],
  ['anos', .3, [.5, 1.3, 1.6], [0, 1.22, 0], 32], ['anos', 1, [.3, 1.3, 1.5], [0, 1.24, 0], 32],
  ['you', .5, [.22, 1.42, 1.15], [-.02, 1.38, 0], 30], ['brand', 0, [.15, 1.43, 1.05], [-.02, 1.4, 0], 30], ['end', 0, [.05, 1.45, 1.4], [0, 1.4, 0], 32]];
let CAM = null;
const CAMK = 1.75;
function camAt(t) { if (!CAM) CAM = CAMR.map(([k, f, p, q, fv]) => { const i = KEYS.indexOf(k); const a = TL[k], b = k === 'end' ? TL.end : (i + 1 < KEYS.length ? TL[KEYS[i + 1]] : TL.end); return [a + (b - a) * f, p, q, fv]; });
  let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1]; const k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
  camera.up.set(0, 1, 0); const P = V3(...a[1].map((v, j) => lerp(v, b[1][j], k))), T = V3(...a[2].map((v, j) => lerp(v, b[2][j], k))); camera.position.copy(T).add(P.sub(T).multiplyScalar(CAMK)); camera.fov = lerp(a[3], b[3], k); camera.lookAt(T); }

// ---------- HUD propios ----------
function ecg(x, y, w, h, t, bpm, a, col = RED) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 6; g2.shadowColor = col; g2.shadowBlur = 18; g2.lineJoin = 'round'; g2.beginPath();
  const per = 60 / bpm, span = 3; for (let i = 0; i <= 240; i++) { const xx = i / 240; const tt = t - span + xx * span; const ph = fract(tt / per); let v = 0;
    v += Math.exp(-Math.pow((ph - .2) / .018, 2)) * 1 - Math.exp(-Math.pow((ph - .23) / .012, 2)) * .35 + Math.exp(-Math.pow((ph - .45) / .05, 2)) * .22 + Math.exp(-Math.pow((ph - .12) / .03, 2)) * .12;
    const X = x + xx * w, Y = y + h / 2 - v * h * .45; i ? g2.lineTo(X, Y) : g2.moveTo(X, Y); } g2.stroke();
  const gr = g2.createLinearGradient(x + w - 60, 0, x + w, 0); g2.restore(); }
function dots(x, y, n, hi, a, k = 1) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; const cols = 35, s = 23; let hiDone = 0; const shown = Math.round(n * k);
  for (let i = 0; i < shown; i++) { const c = i % cols, r = Math.floor(i / cols); const isHi = i >= n - hi; g2.fillStyle = isHi ? GOLD : 'rgba(255,255,255,.28)'; if (isHi) { g2.shadowColor = GOLD; g2.shadowBlur = 12; } else g2.shadowBlur = 0;
    g2.beginPath(); g2.arc(x + c * s, y + r * s, isHi ? 9 : 7, 0, 7); g2.fill(); } g2.restore(); }
function card(x, y, w, h, a, head, l1, l2, emo, col) { if (a <= .01) return; box(x, y, w, h, a); txt(head, x + w / 2, y + 60, 30, { font: 'Montserrat', weight: 800, alpha: a, fill: col, spacing: 2 });
  txt(emo, x + w / 2, y + 175, 100, { alpha: a }); txt(l1, x + w / 2, y + 290, 30, { font: 'Montserrat', weight: 800, alpha: a }); txt(l2, x + w / 2, y + 336, 26, { alpha: a, fill: col }); }
function meter(x, y, w, k, a, col, label) { if (a <= .01) return; g2.save(); g2.globalAlpha = a; g2.fillStyle = 'rgba(255,255,255,.12)'; g2.beginPath(); g2.roundRect(x, y, w, 46, 23); g2.fill();
  g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 24; g2.beginPath(); g2.roundRect(x, y, Math.max(46, w * Math.min(k, 1.0)), 46, 23); g2.fill(); g2.restore();
  txt(label, x + w / 2, y - 34, 28, { font: 'Montserrat', weight: 800, alpha: a, fill: col, spacing: 3 }); if (k > 1) txt('MÁX.', x + w - 10, y + 100, 34, { font: 'Montserrat', weight: 800, alpha: a * clamp((k - 1) * 4), fill: RED }); }
function setOrg(o) { for (const k in organs) { const m = organs[k]; const v = o[k] ?? .35; m.visible = v > .01; const base = m === pfc ? .7 : .9; m.material.opacity = base * Math.min(1, v); m.material.emissiveIntensity = (m === pfc || m === vta ? .5 : .08) + Math.max(0, v - 1) * .5; } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); np = 0;
  const flash = flashes(t, KEYS) * .6; const { k, lt, span } = sec(t, KEYS); const u = lt / span; const hud = []; let fade = 0; const expo = 1;
  XU.uFlush.value = 0; XU.uHeat.value = 0; XU.uCool.value = 0; XU.uA.value = 1; bokeh.material.uniforms.uT.value = t; BGU.uGold.value = .5 + .5 * smooth(0, 2, t);
  // ----- intensidad de la reacción (0 → 1) -----
  const AR = smooth(TL.alarma + .3, TL.corazon, t) * (1 - .55 * smooth(TL.dopamina, TL.riesgo, t)) * (1 - .4 * smooth(TL.anos, TL.you, t));
  // ----- pose -----
  const sway = Math.sin(t * .9) * .01; const trem = AR * .007; const tr = V3(Math.sin(t * 61) * trem, Math.sin(t * 47 + 1) * trem, Math.sin(t * 53 + 2) * trem * .5);
  let Rp = V3(-.1, 1.12, .24), Rh = V3(-1, -.6, -.4), Lp = V3(.19 + sway, .86, .03), Lh = V3(.3, 0, -1), head = 0;
  const show = 1 - smooth(TL.alarma - .4, TL.alarma + .4, t); Rp.lerp(V3(-.05, 1.3, .3), show); // al principio enseña el décimo a la altura del pecho alto
  const mouth = smooth(TL.lagrimas + .1, TL.lagrimas + .7, t) * (1 - smooth(TL.dopamina - .3, TL.dopamina + .3, t)); Lp.lerp(V3(.24, 1.0, .12), mouth);
  const up = smooth(TL.you + .1, TL.you + .9, t); Rp.lerp(V3(-.16, 1.78, .12), up); if (up > .3) Rh = V3(-1, -.2, -.3);
  head = .1 * smooth(.2, 1, t) * (1 - smooth(TL.alarma, TL.alarma + .6, t)) - .08 * up;
  Rp.add(tr); Rp.x += sway * .5; Lp.add(tr.clone().multiplyScalar(.6));
  for (const k2 in B) B[k2].quaternion.copy(REST[k2]); body.updateMatrixWorld(true);
  ik('Left', Lp, Lh); ik('Right', Rp, Rh); if (head) B.Head.rotateX(head); body.updateMatrixWorld(true);
  const hp = wpos(B.RightHand), fp = wpos(B.RightHandMiddle1); const fwd = fp.clone().sub(hp).normalize();
  ticket.position.copy(hp).add(fwd.multiplyScalar(.05)).add(V3(0, .025, .03)); ticket.rotation.set(-.15, -.25 + .2 * up, .1 + Math.sin(t * 2) * .02);
  // ----- órganos -----
  const xr = smooth(1.6, 2.8, t);
  const oo = { brain: .45 * xr, pfc: .5 * xr, heart: .7 * xr, vta: .0 };
  for (const m of [V.carot, V.aorta, V.aortaR, ...V.adrV, ...kidneys, ...lungs, ...adrenals, ...amy]) m.visible = xr > .05;
  for (const m of [...V.nerve, ...V.dopa]) m.visible = false;
  amyMat.emissiveIntensity = .3; adrMat.emissiveIntensity = .3; brainMat.opacity = .9 * .45 * xr;
  const bpm = lerp(70, 150, AR); const beatF = bpm / 60;
  // alarma: amígdala → nervio → suprarrenales → adrenalina
  if (k === 'alarma') { const a1 = smooth(0, .25 * span, lt); amyMat.emissiveIntensity = .3 + 2.2 * a1 * (.7 + .3 * Math.sin(t * 20)); oo.brain = .35;
    const a2 = smooth(.3 * span, .45 * span, lt); for (const n of V.nerve) { n.visible = true; n.material.opacity = .5 * Math.max(a2, .3); if (a2 > 0) flow(n.userData.curve, 50, t, 1.4, NV, .45, a2, .002, 0, 1, 300); }
    const a3 = smooth(.6 * span, .72 * span, lt); adrMat.emissiveIntensity = .3 + 2.4 * a3; for (const ad of adrenals) { const s = 1 + .35 * a3 * (.5 + .5 * Math.sin(t * 14)); ad.scale.set(...ad.userData.s.map(x => x * s)); }
    if (a3 > 0) { for (const v of V.adrV) flow(v.userData.curve, 40, t, 1.2, AD, .5, a3, .003, 0, 1, 600); for (const ad of adrenals) cloud(ad.position, V3(.02, .015, .015), 60, t, AD, .45, a3, 700); }
    hud.push(() => { big('UN SUSTO', 250, smooth(.03, .3, lt), '#fff', 56); big('Y UNA ALEGRÍA ENORME', 322, smooth(.15, .45, lt), copperGrad(160, 920, 322, .5), 54);
      stamp('MISMA ALARMA', W / 2, 440, smooth(.2 * span, .28 * span, lt) * (1 - smooth(.58 * span, .62 * span, lt)), -.05, RED, 48);
      callout(amy[0].position, -140, 240, 'AMÍGDALA', 'la alarma del cerebro', smooth(.08 * span, .16 * span, lt) * (1 - smooth(.45 * span, .5 * span, lt)), RED);
      callout(adrenals[0].position, -110, -150, 'SUPRARRENALES', 'sobre los riñones', smooth(.55 * span, .62 * span, lt) * (1 - smooth(.85 * span, .92 * span, lt)), GOLD);
      const b = smooth(.7 * span, .78 * span, lt); box(140, 1350, 800, 260, b); big('ADRENALINA', 1450, b, GOLD, 66); tag('EN SEGUNDOS', 1540, b, '#fff', 30); }); }
  // adrenalina circulando a partir de aquí
  const nA = Math.round(70 * AR * (k === 'alarma' ? smooth(.75 * span, span, lt) : 1));
  if (nA > 0) for (const [cu, s] of [[V.carot.userData.curve, 1], [V.aorta.userData.curve, 1.2], [V.aortaR.userData.curve, 1], [armCurve('Left'), 1], [armCurve('Right'), 1]]) flow(cu, Math.round(nA * s), t, .25 + .35 * AR, AD, .4, .85, .006, 0, 1, Math.round(s * 900));
  // latido
  const ph = fract(t * beatF); const beat = Math.exp(-Math.pow((ph - .1) / .05, 2)) + .5 * Math.exp(-Math.pow((ph - .3) / .05, 2));
  let hs = 1 + beat * (.08 + .12 * AR); let balloon = 0;
  // respiración
  const br = Math.sin(t * lerp(1.6, 5.5, AR)) * .5 + .5; for (const l of lungs) l.scale.set(...l.userData.s.map((x, i) => x * (1 + (i === 1 ? .1 : .07) * br * (.5 + AR))));
  if (k === 'corazon') { oo.heart = 1.3 + beat * .8;
    hud.push(() => { const a = smooth(.02 * span, .1 * span, lt); box(90, 1180, 900, 560, a); ecg(140, 1230, 800, 170, t, bpm, a);
      const items = [['❤️', 'EL CORAZÓN SE DISPARA', .0], ['👁️', 'LAS PUPILAS SE ABREN', .22], ['✋', 'TE TIEMBLAN LAS MANOS', .42], ['🫁', 'RESPIRAS A GOLPES', .62]];
      items.forEach(([e, s, d], i) => { const b = smooth(span * d, span * (d + .08), lt); const y = 1475 + i * 66; txt(e, 200, y, 40, { alpha: b }); txt(s, 250, y, 34, { font: 'Montserrat', weight: 800, alpha: b, align: 'left' }); }); }); }
  if (k === 'lagrimas') { const a = smooth(.5 * span, .8 * span, lt); oo.pfc = lerp(1.2, .08, a); oo.brain = .3; amyMat.emissiveIntensity = 1.6 + .6 * Math.sin(t * 18); XU.uFlush.value = .8 * smooth(0, .3 * span, lt);
    const ta = smooth(.05 * span, .25 * span, lt); for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const Sd = SEED[(i + (s > 0 ? 1200 : 1300)) % NP]; const v = fract(Sd[0] + t * .5); put(V3(s * (.032 + Sd[1] * .006), 1.505 - v * .09, .085 + v * .012), TEAR, .35, ta * (1 - v)); }
    hud.push(() => { big('LLORAS · GRITAS', 250, smooth(.03, .25, lt), '#fff', 54); big('O TE QUEDAS SIN HABLA', 322, smooth(.12, .35, lt), copperGrad(160, 920, 322, .5), 52);
      callout(pfc.position, 70, -170, 'PREFRONTAL', 'piensa con calma', smooth(.45 * span, .52 * span, lt), BLUE);
      stamp('EN PAUSA', W / 2, 1500, smooth(.8 * span, .86 * span, lt), -.05, RED, 64); }); }
  else if (t > TL.lagrimas && t < TL.anos) oo.pfc = .35;
  if (k === 'dopamina') { const a = smooth(0, .2 * span, lt); oo.vta = 1.4 + .6 * Math.sin(t * 9); oo.brain = .35; for (const d of V.dopa) { d.visible = true; flow(d.userData.curve, 40, t, .9, DP, .45, a, .003, 0, 1, 1400); }
    cloud(brain.position, V3(.06, .05, .07), Math.round(200 * a), t, DP, .4, .7, 1500);
    hud.push(() => { big('DOPAMINA', 260, smooth(.03, .25, lt), copperGrad(160, 920, 260, .5), 70); tag('LA QUÍMICA DE LA RECOMPENSA', 345, smooth(.1, .35, lt), '#fff', 28);
      const b = smooth(.1 * span, .18 * span, lt) * (1 - smooth(.5 * span, .55 * span, lt)); box(120, 1260, 840, 300, b); meter(180, 1420, 720, lerp(0, 1.25, easeOut(smooth(.15 * span, .45 * span, lt))), b, '#d060ff', 'RECOMPENSA');
      const c = smooth(.55 * span, .62 * span, lt); box(160, 1230, 760, 420, c); clock(W / 2, 1400, 110, 3 + lt * .05, c); txt('ESA NOCHE, CASI NADIE DUERME', W / 2, 1590, 32, { font: 'Montserrat', weight: 800, alpha: c, fill: GOLD }); }); }
  if (k === 'riesgo') { oo.heart = 1.4; balloon = smooth(.12 * span, .3 * span, lt) * (1 - smooth(.78 * span, .95 * span, lt));
    hud.push(() => { big('SÍNDROME DEL', 240, smooth(.03, .25, lt), '#fff', 54); big('CORAZÓN ROTO', 312, smooth(.1, .3, lt), RED, 64); stamp('POR ALEGRÍA', W / 2, 430, smooth(.12 * span, .2 * span, lt), -.05, GOLD, 46);
      const a = smooth(.3 * span, .36 * span, lt); box(90, 1140, 900, 640, a); txt('ZÚRICH · 485 CASOS', W / 2, 1200, 30, { font: 'Montserrat', weight: 800, alpha: a, fill: COP, spacing: 2 });
      dots(149, 1270, 485, 20, a, easeOut(smooth(.32 * span, .5 * span, lt)));
      const b = smooth(.6 * span, .66 * span, lt); txt('20 EMPEZARON CON UNA BUENA NOTICIA', W / 2, 1880 - 220, 30, { font: 'Montserrat', weight: 800, alpha: b, fill: GOLD });
      check(true, 'CASI SIEMPRE SE RECUPERA', 1730, smooth(.82 * span, .88 * span, lt), 34); cite('Ghadri et al., European Heart Journal 2016', a); }); }
  if (k === 'anos') { hud.push(() => { big('¿Y DESPUÉS?', 260, smooth(.02, .2, lt), '#fff', 62);
      card(80, 1180, 440, 400, smooth(.12 * span, .2 * span, lt), '1978 · EE. UU.', 'NO MÁS FELICES', 'meses después', '😐', BLUE);
      card(560, 1180, 440, 400, smooth(.55 * span, .63 * span, lt), 'SUECIA · MILES', 'MÁS SATISFECHOS', 'y durante años', '😊', GOLD);
      cite('Brickman et al. 1978 · Lindqvist, Östling y Cesarini 2020', smooth(.12 * span, .2 * span, lt)); }); }
  if (k === 'you') hud.push(() => { big('¿QUÉ ES LO PRIMERO', 270, smooth(.05, .3, lt), '#fff', 56); big('QUE HARÍAS SI TE TOCA?', 345, smooth(.1, .35, lt), copperGrad(160, 920, 345, .5), 56); tell(smooth(.35, .7, lt), 1600); });
  if (k === 'hook') hud.push(() => { big('CUANDO TE TOCA', 250, smooth(0, .15, t), '#fff', 56); big('EL GORDO…', 330, smooth(0, .15, t), copperGrad(160, 920, 330, .5), 72);
      const a = smooth(.45 * span, .55 * span, lt); tag('TU CUERPO REACCIONA COMO SI', 1560, a, '#fff', 30); big('TE PERSIGUIERA UN OSO 🐻', 1640, smooth(.6 * span, .7 * span, lt), GOLD, 50); });
  if (k === 'brand') { fade = Math.min(.85, lt * .7); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  // corazón: latido + abombamiento (takotsubo: la punta se hincha)
  const s0 = heart.userData.s; heart.scale.set(s0[0] * hs * (1 + .35 * balloon), s0[1] * hs * (1 + .25 * balloon), s0[2] * hs * (1 + .3 * balloon)); heart.position.y = S([0, 1.235, 0])[1] - .006 * balloon;
  oo.heart = Math.max(oo.heart, (.7 + beat * .6) * xr);
  setOrg(oo);
  camAt(t); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true; pg.setDrawRange(0, np);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo, grain: .03 });
}
function renderCover() { renderFrame(TL.alarma + (TL.corazon - TL.alarma) * .85); coverText('CUANDO TE TOCA', 'EL GORDO', 'esto pasa dentro de tu cuerpo'); }
window.renderCover = () => { renderCover(); return true; };
window.body = body; window.THREE = THREE; window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
