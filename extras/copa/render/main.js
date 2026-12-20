// NO LO SABÍAS — «Cuando te tomas una copa en la cena de empresa…» (cuerpo 3D en rayos X, estilo plano continuo)
// Datos: absorción ~20 % estómago / ~80 % intestino delgado; llega al cerebro en minutos; inhibe la ADH (vasopresina) → diuresis;
// vasodilatación cutánea → sensación de calor y pérdida de temperatura; el hígado elimina ~7–10 g/h (≈ una copa/UBE por hora);
// café, ducha fría o ejercicio no aceleran la eliminación. Fuentes: NIAAA, Ministerio de Sanidad (UBE = 10 g), DGT (0,5 g/l).
import { THREE, W, H, TL, clamp, lerp, smooth, easeOut, easeInOut, V3, g2, camera, txt, copperGrad, drawBrand, coverText, finish, fract, rng, renderer, SOFT, project, callout } from '../../lib/core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sec, flashes, check, box, big, tag, tell, cite, COP, RED, GREEN, BLUE, GOLD } from '../../lib/b4.js';

const KEYS = ['hook', 'sangre', 'cerebro', 'calor', 'higado', 'horas', 'you', 'brand'];
const R = rng(7);
const pm = new THREE.PMREMGenerator(renderer); const ENV = pm.fromScene(new RoomEnvironment(), .04).texture;
const scene = new THREE.Scene();
// ---------- fondo: azul noche con luz cálida de cena ----------
const bg = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uWarm: { value: .5 } },
  vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uWarm; varying vec3 vD; void main(){ float y=vD.y*.5+.5; vec3 c=mix(vec3(.006,.014,.036),vec3(.03,.06,.12),pow(clamp(y,0.,1.),1.3));
    c+=vec3(.45,.2,.07)*pow(max(dot(vD,normalize(vec3(-.3,.15,-1.))),0.),3.)*.35*uWarm; gl_FragColor=vec4(c,1.); }` }));
scene.add(bg);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vP; void main(){ float r=length(vP)/2.2; vec3 c=vec3(.06,.08,.14)*(1.-smoothstep(0.,1.,r)); vec2 g=abs(fract(vP/.25)-.5); float ln=1.-smoothstep(0.,.03,min(g.x,g.y));
    c+=vec3(.9,.55,.3)*ln*.05*(1.-smoothstep(.2,1.,r)); gl_FragColor=vec4(c,1.-smoothstep(.6,1.4,r)); }` }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302010, .6));
const key = new THREE.DirectionalLight(0xffe0c0, 2.2); key.position.set(2, 3, 3); scene.add(key);
// bokeh de luces de cena (guirnalda) detrás
const bokeh = (() => { const n = 70, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (R() - .5) * 9, y = 1.6 + Math.sin(x * 1.3) * .35 + (R() - .5) * .9, z = -3.5 - R() * 3; pos.set([x, y, z], i * 3);
    const w = R(); col.set(w < .7 ? [1, .62, .3] : [1, .85, .55], i * 3); sz[i] = 60 + R() * 120; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uMap: { value: SOFT }, uA: { value: .5 }, uT: { value: 0 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uT; void main(){ vC=color*(.75+.25*sin(uT*1.3+position.x*4.)); vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*3./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uA; varying vec3 vC; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(vC*t.a*uA,1.); }` });
  const p = new THREE.Points(g, m); scene.add(p); return p; })();
// mesa de la cena (a un lado, al fondo)
const MS = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, envMap: ENV, envMapIntensity: .5, ...o });
const table = new THREE.Group(); scene.add(table); table.position.set(-1.1, 0, -1.7);
{ const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .04, .9), MS(0x3a2418, { roughness: .4 })); top.position.y = .74; table.add(top);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.64, .005, .94), MS(0x6e6a62, { roughness: .95, envMapIntensity: .2 })); cloth.position.y = .762; table.add(cloth);
  for (const [x, z] of [[-.72, -.38], [.72, -.38], [-.72, .38], [.72, .38]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .74, .05), MS(0x2a1a12)); l.position.set(x, .37, z); table.add(l); }
  const bottle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.04, 0], [.04, .2], [.03, .24], [.013, .28], [.013, .34], [0, .34]].map(([x, y]) => new THREE.Vector2(x, y)), 24), MS(0x1c3a22, { roughness: .15, metalness: .1, envMapIntensity: 1.4 }));
  bottle.position.set(.2, .765, 0); table.add(bottle);
  for (const [x, z] of [[-.4, .2], [.5, -.15], [-.1, -.25]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .015, 32), MS(0x5a5650, { roughness: .6, envMapIntensity: .15 })); pl.position.set(x, .772, z); table.add(pl); }
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .14, 16), MS(0xf3ead8, { emissive: 0x332211 })); candle.position.set(-.2, .84, .05); table.add(candle);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: 0xffb060, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.set(.12, .18, 1); fl.position.set(-.2, .93, .05); table.add(fl);
  const cl = new THREE.PointLight(0xffa050, 1.2, 3, 1.5); cl.position.set(-.2, .95, .05); table.add(cl); }

// ---------- copa de vino ----------
const glass = new THREE.Group(); scene.add(glass);
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .22, envMap: ENV, envMapIntensity: .7, side: THREE.DoubleSide, depthWrite: false });
{ const prof = [[0, 0], [.034, 0], [.034, .004], [.005, .01], [.004, .075], [.012, .085], [.034, .11], [.04, .14], [.036, .18], [.035, .182]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), glassMat); g.renderOrder = 12; glass.add(g); }
const wineMat = new THREE.MeshStandardMaterial({ color: 0x5a0814, roughness: .15, emissive: 0x2a0208, envMap: ENV, envMapIntensity: 1.2 });
const wine = new THREE.Mesh(new THREE.LatheGeometry([[0, .086], [.012, .087], [.03, .108], [.037, .13], [0, .13]].map(([x, y]) => new THREE.Vector2(x, y)), 32).translate(0, -.086, 0), wineMat); wine.position.y = .086; glass.add(wine);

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

// ---------- órganos ----------
const OM = (c, e = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, envMap: ENV, envMapIntensity: .6, emissive: c, emissiveIntensity: e, transparent: true, opacity: .92, ...o });
const org = new THREE.Group(); scene.add(org);
const SC = .72, S = (q) => [q[0] * SC, 1.15 + (q[1] - 1.15) * SC, .015 + (q[2] - .015) * SC], SR = (r) => r.map(x => x * SC);
const ell = (c, r, mat, rot = [0, 0, 0], seg = 32) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), mat); m.position.set(...c); m.scale.set(...r); m.rotation.set(...rot); org.add(m); return m; };
const tube = (pts, r, mat, rfn) => { const cu = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); const g = new THREE.TubeGeometry(cu, 120, r, 14, false);
  if (rfn) { const p = g.attributes.position; const rad = 15; for (let i = 0; i <= 120; i++) { const uu = i / 120; const c = cu.getPointAt(uu); const k = rfn(uu) / r; for (let j = 0; j < rad; j++) { const id = i * rad + j; _v.fromBufferAttribute(p, id).sub(c).multiplyScalar(k).add(c); p.setXYZ(id, _v.x, _v.y, _v.z); } } g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); org.add(m); m.userData.curve = cu; return m; };
const brainMat = OM(0xe8a8b0, .15);
const brain = (() => { const g = new THREE.SphereGeometry(1, 96, 64); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const n = Math.sin(_v.x * 9 + Math.sin(_v.y * 7) * 2) * Math.sin(_v.y * 11 + _v.z * 5) * .035 + Math.sin(_v.z * 14 + _v.x * 3) * .02; const fiss = Math.exp(-(_v.x * _v.x) * 400) * .06 * (_v.y > -.2 ? 1 : 0); _v.multiplyScalar(1 + n - fiss); p.setXYZ(i, _v.x, _v.y, _v.z); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, brainMat); m.position.set(0, 1.505, -.03); m.scale.set(.068, .058, .08); org.add(m); return m; })();
const pitMat = OM(0xffc080, .3); const pit = ell([0, 1.45, -.005], [.009, .009, .009], pitMat);
const esoMat = OM(0xd88080, .1, { opacity: .55 });
const eso = tube([[0, 1.405, .07], [0, 1.385, .035], [0, 1.34, .0], S([0, 1.25, -.03]), S([.01, 1.19, -.02]), S([.035, 1.165, .0])], .007, esoMat);
const stoMat = OM(0xe39a8a, .12, { opacity: .8 });
const stomach = tube([[.03, 1.175, .0], [.06, 1.17, .015], [.07, 1.15, .03], [.06, 1.125, .04], [.03, 1.115, .04], [.0, 1.12, .035], [-.02, 1.13, .03]].map(S), .03 * SC, stoMat, uu => (.012 + .028 * Math.sin(Math.PI * Math.min(1, uu * 1.25)) + .004) * SC);
const intMat = OM(0xf0b48c, .12, { opacity: .8 });
const intPts = (() => { const a = []; for (let i = 0; i <= 60; i++) { const uu = i / 60; const row = Math.min(4, Math.floor(uu * 5)); const f = uu * 5 - row; const dir = row % 2 ? -1 : 1; a.push([dir * (f - .5) * .13 + Math.sin(uu * 40) * .008, 1.085 - row * .023 - f * .006 + Math.sin(uu * 31) * .004, .035 + Math.cos(uu * 23) * .012]); } return a; })();
const intestine = tube(intPts.map(S), .011 * SC, intMat);
const liverMat = OM(0xa8402e, .08);
const liver = (() => { const g = new THREE.SphereGeometry(1, 48, 24); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const w = 1 - .45 * (_v.x + 1) / 2; _v.y *= w; _v.z *= .9 + .1 * w; p.setXYZ(i, _v.x, _v.y, _v.z); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, liverMat); m.position.set(...S([-.035, 1.165, .02])); m.scale.set(...SR([.075, .04, .05])); m.rotation.z = -.15; org.add(m); return m; })();
const heartMat = OM(0xc23040, .2); const heart = ell(S([.015, 1.235, .03]), SR([.03, .036, .028]), heartMat, [0, 0, -.4]);
const kidMat = OM(0xa0404a, .1); const kidneys = [-1, 1].map(s => ell(S([s * .045, 1.1, -.04]), SR([.016, .028, .013]), kidMat, [0, 0, s * .2]));
const bladMat = OM(0xd8c070, .1, { opacity: .35 }); const bladder = ell(S([0, .985, .035]), SR([.028, .024, .024]), bladMat);
const urineMat = OM(0xffd84a, .5, { opacity: .85 }); const urine = ell(S([0, .985, .035]), SR([.024, .02, .02]), urineMat);
const vesMat = OM(0xb02030, .25, { opacity: .45 });
const V = {};
V.carot = tube([S([.015, 1.245, .02]), [.02, 1.3, .0], [.025, 1.38, -.01], [.02, 1.44, -.02], [0, 1.48, -.03]], .004, vesMat);
V.aorta = tube([...[[.015, 1.24, .0], [.0, 1.2, -.03], [0, 1.1, -.03], [0, 1.0, -.02]].map(S), [.05, .93, -.005], [.09, .6, 0], [.1, .2, .0]], .004, vesMat);
V.aortaR = tube([S([0, 1.0, -.02]), [-.05, .93, -.005], [-.09, .6, 0], [-.1, .2, .0]], .004, vesMat);
V.portal = tube([[0, 1.06, .04], [-.02, 1.1, .035], [-.03, 1.14, .03], [-.04, 1.165, .02]].map(S), .004, vesMat);
V.cava = tube([[-.04, 1.165, .0], [-.02, 1.2, .0], [.01, 1.235, .02]].map(S), .004, vesMat);
V.ureter = [-1, 1].map(s => tube([[s * .045, 1.08, -.035], [s * .035, 1.03, -.01], [s * .015, .995, .02]].map(S), .0025, OM(0xffd84a, .3, { opacity: .5 })));
const organs = { brain, pit, eso, stomach, intestine, liver, heart, bladder, urine };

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
function armCurve(side) { return new THREE.CatmullRomCurve3([V3(...S([.015, 1.24, .02])), wpos(B[side + 'Arm']), wpos(B[side + 'ForeArm']), wpos(B[side + 'Hand'])]); }

// ---------- cámara: plano continuo por llaves [t, pos, target, fov] ----------
const CAM = [
  [0.0, [.35, 1.47, 1.05], [-.02, 1.4, 0], 30], [1.6, [.22, 1.44, .82], [-.02, 1.38, 0], 30], [3.6, [.1, 1.32, .78], [0, 1.27, 0], 34],
  [5.4, [.05, 1.22, .6], [0, 1.17, .0], 34], [8.4, [.16, 1.12, .52], [0, 1.1, .02], 34], [10.2, [.1, 1.12, .55], [0, 1.08, .02], 34],
  [11.6, [.12, 1.55, .5], [0, 1.49, -.02], 32], [13.4, [.18, 1.5, .48], [0, 1.47, -.02], 32], [14.6, [.1, 1.2, .7], [0, 1.08, .0], 34], [16.3, [.12, 1.12, .64], [0, 1.03, .01], 34],
  [17.6, [.05, 1.5, .62], [0, 1.47, 0], 30], [19.4, [.05, 1.45, .78], [0, 1.43, 0], 30], [21.2, [.0, 1.3, 1.6], [0, 1.22, 0], 32],
  [22.8, [-.24, 1.2, .5], [-.03, 1.16, .02], 34], [26.2, [-.18, 1.18, .5], [-.03, 1.15, .02], 34], [28.0, [-.3, 1.25, .9], [0, 1.18, 0], 34],
  [29.4, [.5, 1.3, 1.5], [0, 1.24, 0], 32], [33.6, [.3, 1.3, 1.45], [0, 1.25, 0], 32], [35.0, [.25, 1.4, 1.05], [-.03, 1.38, 0], 30], [36.9, [.12, 1.42, .95], [-.03, 1.4, 0], 30], [42, [.05, 1.45, 1.4], [0, 1.4, 0], 32]];
const CAMK = 1.75;
function camAt(t) { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1]; const k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
  camera.up.set(0, 1, 0); const P = V3(...a[1].map((v, j) => lerp(v, b[1][j], k))), T = V3(...a[2].map((v, j) => lerp(v, b[2][j], k))); camera.position.copy(T).add(P.sub(T).multiplyScalar(CAMK)); camera.fov = lerp(a[3], b[3], k); camera.lookAt(T); }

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

const bac = (t) => smooth(5.5, 12, t) * (1 - .25 * smooth(22, 28, t));
function setOrg(o) { for (const k in organs) { const m = organs[k]; const v = o[k] ?? .35; m.visible = v > .01; m.material.opacity = (m === bladder ? .35 : .9) * Math.min(1, v); m.material.emissiveIntensity = .08 + Math.max(0, v - 1) * .45; } }

function renderFrame(t) {
  g2.clearRect(0, 0, W, H); np = 0;
  const flash = flashes(t, KEYS) * .6; const { k, lt, span } = sec(t, KEYS); const u = lt / span; const hud = []; let fade = 0; const expo = 1;
  XU.uFlush.value = 0; XU.uHeat.value = 0; XU.uCool.value = 0; XU.uA.value = 1; bokeh.material.uniforms.uT.value = t;
  // ----- pose y copa -----
  const sway = Math.sin(t * .9) * .01;
  let Rp = V3(-.12, 1.02, .2), Rh = V3(-1, -.6, -.4);
  const drink = smooth(.3, 1.4, t) * (1 - smooth(3.0, 4.0, t));
  if (k === 'you' || k === 'brand') { const c = smooth(TL.you + .1, TL.you + .9, t); Rp = V3(-.12 + .06 * c, lerp(1.02, 1.4, c), lerp(.2, .3, c)); Rh = V3(-1, -.3, -.2); }
  Rp.lerp(V3(-.02, 1.38, .13), drink); if (drink > .01) Rh = V3(-1, -.2, -.1);
  const tilt = -smooth(1.2, 2.0, t) * (1 - smooth(2.6, 3.3, t)) * .9; const head = -.12 * smooth(1.2, 2, t) * (1 - smooth(2.6, 3.3, t));
  Rp.x += sway; pose({ R: Rp, Rh, L: V3(.19 + sway, .86, .03), head });
  const hp = wpos(B.RightHand), fp = wpos(B.RightHandMiddle1); const fwd = fp.clone().sub(hp).normalize();
  glass.position.copy(hp).add(fwd.multiplyScalar(.04)).add(V3(0, -.07, .02)); glass.rotation.set(tilt, 0, 0);
  const lvl = 1 - .7 * smooth(1.6, 2.8, t); wine.visible = lvl > .05; wine.scale.set(lerp(.75, 1, lvl), lvl, lerp(.75, 1, lvl));
  // ----- órganos por sección -----
  const BC = bac(t); const xr = smooth(.9, 2.2, t);
  const oo = { brain: .5 * xr, pit: 0, eso: .5 * xr, stomach: .6 * xr, intestine: .6 * xr, liver: .6 * xr, heart: .6 * xr, bladder: .5 * xr, urine: 0 };
  for (const m of [V.carot, V.aorta, V.aortaR, V.portal, V.cava, ...V.ureter, ...kidneys]) m.visible = xr > .05;
  const brainC = brain.position, stoC = V3(...S([.045, 1.15, .03])), livC = liver.position;
  const sw = smooth(1.7, 2.4, t) * (1 - smooth(5.0, 6.2, t)); if (sw > 0) flow(eso.userData.curve, 90, t, .9, AL, .55, sw, .006);
  const sN = Math.round(160 * smooth(2.2, 4, t) * (1 - .6 * smooth(8, 11, t)) * (1 - smooth(16, 20, t))); if (sN > 0) cloud(stoC, V3(.025, .02, .022), sN, t, AL, .45, 1, 200);
  if (k === 'sangre') { oo.stomach = 1 + smooth(.25 * span, .4 * span, lt) * (1 - smooth(.55 * span, .65 * span, lt)) * .8; oo.intestine = .7 + smooth(.6 * span, .7 * span, lt) * .9;
    flow(stomach.userData.curve, 60, t, .25, AL, .4, smooth(.25 * span, .35 * span, lt), .02, 0, 1, 400);
    flow(intestine.userData.curve, 260, t, .12, AL, .45, smooth(.5 * span, .65 * span, lt), .008, 0, 1, 500);
    flow(V.portal.userData.curve, 40, t, .6, AL, .5, smooth(.7 * span, .8 * span, lt), .003, 0, 1, 800);
    hud.push(() => { tag('EL ALCOHOL NO SE DIGIERE', 230, smooth(.05, .3, lt)); big('PASA DIRECTO A LA SANGRE', 300, smooth(.15, .4, lt), copperGrad(160, 920, 300, .5), 54);
      const a = smooth(.3 * span, .38 * span, lt); box(90, 1240, 900, 430, a);
      const k1 = easeOut(smooth(.32 * span, .5 * span, lt)), k2 = easeOut(smooth(.58 * span, .85 * span, lt));
      donutPct(330, 1420, 95, .2 * k1, a, GOLD, Math.round(20 * k1) + '%', 'ESTÓMAGO');
      donutPct(750, 1420, 95, .8 * k2, smooth(.55 * span, .62 * span, lt), COP, Math.round(80 * k2) + '%', 'INTESTINO'); }); }
  const nV = Math.round(BC * 70);
  if (nV > 0) { for (const [cu, s] of [[V.carot.userData.curve, 1], [V.aorta.userData.curve, 1.2], [V.aortaR.userData.curve, 1], [V.cava.userData.curve, .6], [armCurve('Left'), 1], [armCurve('Right'), 1]]) flow(cu, Math.round(nV * s), t, .35, AL, .4, .85, .006, 0, 1, Math.round(s * 900)); }
  if (k === 'cerebro') { const a = smooth(0, .25 * span, lt); oo.brain = 1 + a * .55 * (1 - smooth(.5 * span, .6 * span, lt)); oo.pit = smooth(.4 * span, .5 * span, lt) * 1.6;
    flow(V.carot.userData.curve, 80, t, .5, AL, .5, 1, .004, 0, 1, 1200); cloud(brainC, V3(.06, .05, .07), Math.round(140 * a), t, AL, .4, .6, 1300);
    const pe = smooth(.62 * span, .72 * span, lt); oo.bladder = .5 + pe * .5; oo.urine = pe * 1.3; const lv = .3 + .7 * smooth(.65 * span, span, lt); urine.scale.set(.017, .0145 * lv, .0145); urine.position.y = S([0, .985, 0])[1] - .0145 * (1 - lv);
    if (pe > 0) for (const ur of V.ureter) flow(ur.userData.curve, 30, t, .8, [1, .85, .25], .35, pe, .002, 0, 1, 1500);
    hud.push(() => { big('EN MINUTOS', 250, smooth(.05, .3, lt), '#fff', 50); big('YA ESTÁ EN TU CEREBRO', 320, smooth(.1, .35, lt), copperGrad(160, 920, 320, .5), 56);
      const pa = smooth(.4 * span, .47 * span, lt) * (1 - smooth(.6 * span, .64 * span, lt)); callout(pit.position, 160, 110, 'ADH', 'la hormona que retiene el agua', pa, GOLD);
      stamp('APAGADA', 700, 1360, smooth(.47 * span, .52 * span, lt) * (1 - smooth(.6 * span, .64 * span, lt)), -.06, RED, 52);
      const b = smooth(.68 * span, .75 * span, lt); box(160, 1230, 760, 330, b); txt('🚽', 330, 1395, 110, { alpha: b }); txt('×3', 520, 1395, 110, { font: 'Montserrat', weight: 800, alpha: smooth(.75 * span, .82 * span, lt), fill: GOLD });
      txt('AL BAÑO', 760, 1360, 40, { font: 'Montserrat', weight: 800, alpha: b }); txt('UNA Y OTRA VEZ', 760, 1420, 30, { alpha: b, fill: COP }); }); }
  else if (t > TL.cerebro) { oo.brain = .7; oo.urine = .9; oo.bladder = .7; urine.scale.set(.017, .0145, .0145); urine.position.y = S([0, .985, 0])[1]; cloud(brainC, V3(.06, .05, .07), Math.round(110 * BC), t, AL, .4, .6, 1300); }
  if (k === 'calor') { const fl = smooth(.05 * span, .25 * span, lt); XU.uFlush.value = fl * 1.4; XU.uHeat.value = fl * (1 - smooth(.5 * span, .7 * span, lt)); XU.uCool.value = smooth(.6 * span, .85 * span, lt);
    const he = smooth(.42 * span, .55 * span, lt); if (he > 0) for (let i = 0; i < 260; i++) { const S = SEED[i + 1700]; const v = fract(S[0] + t * .45); const an = S[1] * 6.283; const yy = .95 + S[2] * .62; const rr = .09 + v * .35;
      put(V3(Math.cos(an) * rr, yy + v * .12, Math.sin(an) * rr * .8), HT, .7 * (1 - v * .5), he * (1 - v)); }
    hud.push(() => { big('NOTAS CALOR EN LA CARA', 260, smooth(.05, .3, lt), '#fff', 52); stamp('ES UNA TRAMPA', W / 2, 370, smooth(.25 * span, .32 * span, lt), -.05, RED, 52);
      const a = smooth(.4 * span, .48 * span, lt); box(160, 1180, 760, 470, a); thermo(W / 2, 1450, a, lerp(.5, .95, smooth(.45 * span, .6 * span, lt)), lerp(.55, .3, smooth(.6 * span, .9 * span, lt)));
      tag('LOS VASOS DE LA PIEL SE ABREN', 1720, smooth(.5 * span, .6 * span, lt), '#fff', 28); }); }
  if (k === 'higado') { oo.liver = 1 + .9 * (.5 + .5 * Math.sin(t * 5)); flow(V.portal.userData.curve, 60, t, .5, AL, .5, 1, .003, 0, 1, 2000);
    cloud(livC, V3(.045, .022, .03), 140, t, AL, .4, .7 * (.5 + .5 * Math.sin(t * 2)), 2100);
    hud.push(() => { tag('MIENTRAS TANTO', 230, smooth(.05, .3, lt)); big('EL HÍGADO VA A SU RITMO', 300, smooth(.1, .35, lt), copperGrad(160, 920, 300, .5), 54);
      callout(livC, -170, -140, 'HÍGADO', '', smooth(.04 * span, .12 * span, lt) * (1 - smooth(.5 * span, .55 * span, lt)), GOLD);
      const a = smooth(.18 * span, .26 * span, lt) * (1 - smooth(.5 * span, .54 * span, lt)); box(140, 1220, 800, 420, a);
      wineIcon(380, 1440, 1.4, a, 1 - fract(lt / (span * .4)) * .9); txt('=', 540, 1430, 70, { font: 'Montserrat', weight: 800, alpha: a }); clock(700, 1430, 90, 11 + lt / (span * .4), a);
      txt('≈ 1 COPA POR HORA', W / 2, 1590, 40, { font: 'Montserrat', weight: 800, alpha: a, fill: GOLD });
      const b = smooth(.56 * span, .6 * span, lt); box(140, 1220, 800, 440, b); big('NO LO ACELERAN', 1300, b, RED, 44);
      [['CAFÉ', .6], ['DUCHA FRÍA', .68], ['BAILAR', .76]].forEach(([s, d], i) => check(false, s, 1410 + i * 85, smooth(span * d, span * (d + .05), lt), 42)); }); }
  if (k === 'horas') { oo.liver = 1.3; flow(V.portal.userData.curve, 30, t, .5, AL, .5, 1, .003, 0, 1, 2000);
    const hr = 23 + clamp(u / .55) * 4;
    hud.push(() => { const a = smooth(.02 * span, .1 * span, lt); box(60, 1160, 960, 540, a);
      big('4 COPAS A LAS 23:00', 260, smooth(.05, .3, lt), '#fff', 54);
      const hh = Math.floor(hr) % 24, mm = Math.floor((hr % 1) * 60); txt(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), W / 2, 1260, 84, { font: 'Montserrat', weight: 800, alpha: a, fill: copperGrad(200, 880, 1260, .5) });
      const left = 4 - (hr - 23) * .85;
      for (let i = 0; i < 4; i++) wineIcon(210 + i * 220, 1480, 1.5, a, clamp(left - i));
      txt('A LAS 3:00 AÚN QUEDA ALCOHOL EN SANGRE', W / 2, 1640, 32, { font: 'Montserrat', weight: 800, alpha: smooth(.55 * span, .62 * span, lt), fill: GOLD });
      stamp('OJO SI COGES EL COCHE', W / 2, 380, smooth(.82 * span, .87 * span, lt), -.04, RED, 46); }); }
  if (k === 'you') hud.push(() => { big('¿CUÁNTAS COPAS CAEN', 270, smooth(.05, .3, lt), '#fff', 58); big('EN TU CENA DE EMPRESA?', 345, smooth(.1, .35, lt), copperGrad(160, 920, 345, .5), 58); tell(smooth(.35, .7, lt), 1600); });
  if (k === 'hook') hud.push(() => { big('CUANDO TE TOMAS UNA COPA', 250, smooth(0, .15, t), '#fff', 52); big('EN LA CENA DE EMPRESA…', 322, smooth(0, .15, t), copperGrad(160, 920, 322, .5), 60);
      tag('ESTO PASA DENTRO DE TI', 1620, smooth(2.2, 2.6, t), '#fff', 32); });
  if (k === 'brand') { fade = Math.min(.85, lt * .7); hud.push(() => drawBrand(lt - .3)); fade = Math.max(fade, smooth(TL.end - .6, TL.end, t) * .3); }
  const beat = Math.pow(Math.max(0, Math.sin(t * 7.5)), 8); heart.scale.set(.03 * (1 + beat * .12), .036 * (1 + beat * .12), .028 * (1 + beat * .12)); oo.heart = Math.max(oo.heart, (.7 + beat * .6) * xr);
  setOrg(oo);
  camAt(t); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true; pg.setDrawRange(0, np);
  if (t < TL.brand) bands();
  for (const h of hud) h();
  finish(scene, { t, flash, fade, bloom: .55, expo, grain: .03 });
}
function renderCover() { renderFrame(9.2); coverText('UNA COPA EN LA', 'CENA DE EMPRESA', 'esto pasa dentro de tu cuerpo'); }
window.renderCover = () => { renderCover(); return true; };
window.body = body; window.THREE = THREE; window.TL = TL; window.renderFrame = (t) => { renderFrame(t); return true; }; window.ready = true;
