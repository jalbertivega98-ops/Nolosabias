import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1080), H = +(Q.get('h') || 1920);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const opaque = new THREE.Scene(), glass = opaque;
const pmrem = new THREE.PMREMGenerator(renderer);
const ENV = pmrem.fromScene(new RoomEnvironment(), .04).texture;
opaque.environment = ENV; glass.environment = ENV;

// background: deep navy radial gradient with soft vignette
{ const c = document.createElement('canvas'); c.width = 512; c.height = 910; const g = c.getContext('2d');
  const r = g.createRadialGradient(256, 400, 10, 256, 400, 620); r.addColorStop(0, '#16324f'); r.addColorStop(.45, '#0a1828'); r.addColorStop(1, '#02050a');
  g.fillStyle = r; g.fillRect(0, 0, 512, 910); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const bgm = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float y = vP.y; float h = clamp(1.-abs(y+.05)*1.6, 0., 1.); vec3 c = mix(vec3(.008,.02,.04), vec3(.06,.14,.24), h*h); gl_FragColor = vec4(c,1.); }' }));
  bgm.renderOrder = -10; opaque.add(bgm); window.BGM = bgm; }

const camera = new THREE.PerspectiveCamera(30, W / H, .01, 50);
const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(1.5, 3, 2.5); opaque.add(key);
const rimC = new THREE.DirectionalLight(0x6fc8ff, 2.4); rimC.position.set(-2.5, 1.8, -1.5); opaque.add(rimC);
const rimW = new THREE.DirectionalLight(0xffa36b, 1.4); rimW.position.set(2.5, 1.2, -1.8); opaque.add(rimW);
opaque.add(new THREE.HemisphereLight(0x9ec8ff, 0x1a0e08, .5));

async function load(name) {
  const b = await (await fetch(`assets/${name}.bin`)).arrayBuffer();
  const [nv, ni] = new Uint32Array(b, 0, 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 8, nv * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, 8 + nv * 12, nv * 3), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + nv * 24, ni), 1));
  return g;
}
const wet = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .38, metalness: 0, clearcoat: .8, clearcoatRoughness: .25, sheen: .4, sheenColor: new THREE.Color(color).offsetHSL(0, -.2, .25), sheenRoughness: .5, envMapIntensity: .9, ...o });
const MAT = {
  bone: new THREE.MeshPhysicalMaterial({ color: 0xb9a990, roughness: .6, clearcoat: .2, clearcoatRoughness: .5, sheen: .2, sheenColor: new THREE.Color(0xd8ccb8), envMapIntensity: .55 }),
  heart: wet(0xa3121c, { emissive: 0x6a0408, emissiveIntensity: .8 }),
  liver: wet(0x6a1d17),
  gut: wet(0xc26a5a),
  kidney: wet(0x7e2520),
  spleen: wet(0x5b1826),
  pancreas: wet(0xd9a86c),
  adrenal: wet(0xe0a040),
  brain: wet(0xe7b2a4, { roughness: .45, emissive: 0x3a1410, emissiveIntensity: .35 }),
  bronchi: wet(0xf0d2c2, { roughness: .5 }),
  lungL: wet(0xd97a80, { transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, roughness: .5 }),
  lungR: null,
  artery: wet(0xc8141c, { emissive: 0x6a0206, emissiveIntensity: .7 }),
  vein: wet(0x2848b0, { emissive: 0x050f40, emissiveIntensity: .5 }),
  nerve: wet(0xf3d36a, { emissive: 0x5a4000, emissiveIntensity: .4 }),
  eye: wet(0x4a4642, { roughness: .45, clearcoat: .3, envMapIntensity: .25, sheen: 0 }),
  muscle: wet(0x9a2b26, { roughness: .5 }),
};
MAT.lungR = MAT.lungL;

// glass skin: fresnel rim + faint body, two passes (back then front) for thickness
const glassMat = side => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.NormalBlending,
  uniforms: { uRim: { value: new THREE.Color(0x9fe3ff) }, uBody: { value: new THREE.Color(0x3b7fb0) }, uA: { value: 1 }, uBack: { value: side === THREE.BackSide ? 1 : 0 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uRim; uniform vec3 uBody; uniform float uA; uniform float uBack; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){ vec3 n = normalize(vN); if(uBack>.5) n=-n; float f = 1.-abs(dot(n, normalize(vV)));
      float rim = pow(f, 2.6); float soft = pow(f, 1.2);
      vec3 L = normalize(vec3(.5,.8,.6)); float spec = pow(max(dot(reflect(-L,n), normalize(vV)),0.), 40.);
      vec3 col = uBody*(.35+.5*soft) + uRim*rim*1.4 + vec3(1.)*spec*.5;
      float a = (uBack>.5 ? .05 : .07) + rim*.75 + spec*.3;
      gl_FragColor = vec4(col, a*uA); }` });

const M = {}; const GL = [];
const show = (Q.get('layers') || 'skin,bone,heart,liver,gut,kidney,spleen,pancreas,adrenal,brain,lungL,lungR,bronchi,artery,vein,nerve').split(',');
for (const n of show) {
  let g = await load(n);
  if (n === 'skin') { g = mergeVertices(g.deleteAttribute('normal') && g, 1e-5); g.computeVertexNormals();
    const back = new THREE.Mesh(g, glassMat(THREE.BackSide)); back.renderOrder = 1; glass.add(back); GL.push(back);
    const front = new THREE.Mesh(g, glassMat(THREE.FrontSide)); front.renderOrder = 2; glass.add(front); GL.push(front); M.skin = front; continue; }
  if (n.startsWith('lung')) { g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, MAT[n]); if (n.startsWith('lung')) { m.renderOrder = 0; glass.add(m); GL.push(m); } else opaque.add(m); M[n] = m;
}
if (Q.get('boneA')) { MAT.bone.transparent = true; MAT.bone.opacity = +Q.get('boneA'); MAT.bone.depthWrite = false; }

renderer.localClippingEnabled = true;
const CUT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
if (Q.get('lee')) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gl = await new GLTFLoader().loadAsync('hm/LeePerrySmith.glb'); const head = gl.scene.children[0];
  const tl = new THREE.TextureLoader(); const col = await tl.loadAsync('hm/Map-COL.jpg'); col.colorSpace = THREE.SRGBColorSpace; col.flipY = false;
  const nor = await tl.loadAsync('hm/Infinite-Level_02_Tangent_SmoothUV.jpg'); nor.flipY = false;
  head.material = new THREE.MeshPhysicalMaterial({ map: col, normalMap: nor, normalScale: new THREE.Vector2(.9, .9), roughness: .52, roughnessMap: null, sheen: .5, sheenColor: new THREE.Color(0xffc8b0), sheenRoughness: .6, clearcoat: .08, envMapIntensity: .7, clippingPlanes: [CUT] });
  // fit to anatomical skin head: chin ~1.50, crown ~1.75
  const bb = new THREE.Box3().setFromObject(head); const sz = bb.getSize(new THREE.Vector3());
  const k = (+Q.get('hs') || .235) / sz.y; head.scale.multiplyScalar(k); head.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(head); const c2 = b2.getCenter(new THREE.Vector3());
  head.position.add(new THREE.Vector3(0 - c2.x, (+Q.get('hy') || 1.625) - c2.y, (+Q.get('hz') || .02) - c2.z));
  opaque.add(head); M.lee = head; window.HEAD = head; console.log('lee size', sz.toArray(), 'k', k);
  // warm face light
  const fl = new THREE.SpotLight(0xffe2cc, 1.6, 3, .6, .8); fl.position.set(.5, 1.9, 1.1); fl.target.position.set(0, 1.62, 0); opaque.add(fl, fl.target);
}
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(opaque, camera));
const ao = new GTAOPass(opaque, camera, W, H); ao.updateGtaoMaterial({ radius: .05, distanceFallOff: 1, thickness: 1, scale: 1.1 }); ao.blendIntensity = .9; composer.addPass(ao);
const aoR = ao.render.bind(ao); ao.render = (...a) => { GL.forEach(o => o.visible = false); aoR(...a); GL.forEach(o => o.visible = true); };
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .35, .5, .9));
composer.addPass(new OutputPass());

const SHOTS = {
  hero: { p: [.95, 1.25, 3.6], t: [0, .92, 0], fov: 32 },
  portrait: { p: [.22, 1.64, .62], t: [0, 1.62, 0], fov: 28, cut: 9, hide: ['eye','bone','brain','skin','artery','vein','nerve'] },
  reveal: { p: [0, 1.63, .7], t: [0, 1.6, 0], fov: 28, cut: 0, boneA: .35 },
  revealBody: { p: [.35, 1.5, 1.25], t: [0, 1.42, 0], fov: 34, cut: 0 }, face: { p: [.35, 1.62, .75], t: [0, 1.55, 0], fov: 28, hide: ['bone','brain','eye','artery','vein','nerve'], skinA: 2.2 },
  torso: { p: [.32, 1.28, .78], t: [0, 1.2, 0], fov: 34 },
  head: { p: [.3, 1.68, .45], t: [0, 1.6, 0], fov: 30, boneA: .12 },
  heart: { p: [.16, 1.34, .42], t: [.02, 1.3, .02], fov: 30, hide: ['lungL','lungR'], boneA: .12 },
  chest: { p: [.35, 1.5, 1.25], t: [0, 1.42, 0], fov: 34 },
  gut: { p: [-.25, 1.05, .7], t: [0, 1.06, 0], fov: 34 },
};
const BONE0 = { t: MAT.bone.transparent, o: MAT.bone.opacity };
window.shot = name => { const s = SHOTS[name];
  for (const k in M) M[k].visible = !(s.hide || []).includes(k); CUT.constant = (s.cut ?? 9); if (M.lee) M.lee.visible = s.cut !== undefined; GL.forEach(o => o.material.uniforms && (o.material.uniforms.uA.value = s.skinA || 1));
  if (s.boneA) { MAT.bone.transparent = true; MAT.bone.opacity = s.boneA; MAT.bone.depthWrite = false; } else { MAT.bone.transparent = BONE0.t; MAT.bone.opacity = BONE0.o; MAT.bone.depthWrite = true; } MAT.bone.needsUpdate = true; camera.position.set(...s.p); camera.fov = s.fov; camera.updateProjectionMatrix(); camera.lookAt(...s.t); composer.render(); return renderer.domElement.toDataURL('image/jpeg', .92); };
window.READY = true;
