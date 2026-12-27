// Propuesta «después»: salón cálido con luz de ventana (set) y bosque al atardecer para la escena del lobo.
import { THREE } from '../../lib/core.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

function woodTex() { return cv(1024, 1024, (x, w, h) => { const ph = 128; for (let r = 0; r < h / ph; r++) { let xo = -R() * 600; while (xo < w) { const L = 380 + R() * 420; const b = 120 + R() * 40;
  const g = x.createLinearGradient(0, r * ph, 0, r * ph + ph); g.addColorStop(0, `rgb(${b + 40},${b - 10},${b - 60})`); g.addColorStop(1, `rgb(${b + 25},${b - 25},${b - 75})`); x.fillStyle = g; x.fillRect(xo, r * ph, L, ph);
  x.globalAlpha = .18; for (let i = 0; i < 26; i++) { x.strokeStyle = R() < .5 ? '#3a1f0e' : '#e8b884'; x.lineWidth = 1 + R() * 2; x.beginPath(); const yy = r * ph + R() * ph; x.moveTo(xo, yy); x.bezierCurveTo(xo + L * .3, yy + (R() - .5) * 14, xo + L * .7, yy + (R() - .5) * 14, xo + L, yy + (R() - .5) * 8); x.stroke(); } x.globalAlpha = 1;
  x.fillStyle = 'rgba(30,14,6,.85)'; x.fillRect(xo, r * ph, 3, ph); xo += L; } x.fillStyle = 'rgba(30,14,6,.85)'; x.fillRect(0, r * ph, w, 3); } }); }
function rugTex() { return cv(1024, 1024, (x, w) => { const c = w / 2; const cols = ['#e9dcc4', '#c9b08c', '#e9dcc4', '#7c9aa8', '#e9dcc4', '#d88c5a', '#e9dcc4'];
  for (let i = 0; i < 7; i++) { x.fillStyle = cols[i]; x.beginPath(); x.arc(c, c, c * (1 - i * .13), 0, 7); x.fill(); }
  const img = x.getImageData(0, 0, w, w); for (let i = 0; i < img.data.length; i += 4) { const n = (R() - .5) * 26; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } x.putImageData(img, 0, 0); }); }
function wallTex() { return cv(512, 512, (x, w, h) => { x.fillStyle = '#c9b49a'; x.fillRect(0, 0, w, h); const img = x.getImageData(0, 0, w, h); for (let i = 0; i < img.data.length; i += 4) { const n = (R() - .5) * 10; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } x.putImageData(img, 0, 0); }); }

export function buildRoom(scene, env) {
  const g = new THREE.Group(); scene.add(g);
  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: .5, ...o });
  const wood = woodTex(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std({ map: wood, roughness: .45, metalness: 0, envMapIntensity: .7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wt = wallTex(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 3);
  const wallM = std({ map: wt, roughness: .95 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(160, 70), wallM); back.position.set(0, 35, -34); back.receiveShadow = true; g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), wallM); side.position.set(-48, 35, 20); side.rotation.y = Math.PI / 2; side.receiveShadow = true; g.add(side);
  // rodapié
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(160, 1.6, .6), std({ color: 0xf2ead8, roughness: .6 })); skirt.position.set(0, .8, -33.7); g.add(skirt);
  // ventana en la pared lateral (luz del sol)
  const win = new THREE.Group(); win.position.set(-47.8, 22, -6); win.rotation.y = Math.PI / 2; g.add(win);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(26, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.7, 2.0) })); win.add(glass);
  const frM = std({ color: 0xf4efe6, roughness: .5 });
  for (const [w, h, x, y] of [[27.5, 1.2, 0, 15], [27.5, 1.2, 0, -15], [1.2, 31, -13.2, 0], [1.2, 31, 13.2, 0], [.8, 30, 0, 0], [26, .8, 0, 2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.2), frM); b.position.set(x, y, .6); win.add(b); }
  // haces de luz que entran por la ventana
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(7 + i * 2, 90), shaftM); s.position.set(-28 + i * 3, 18, -4 + i * 4); s.rotation.set(0, .9, -1.0); g.add(s); }
  // sofá al fondo
  const sofaM = std({ color: 0x3f5f6e, roughness: .9 });
  const box = (w, h, d, x, y, z, m, r = .9) => { const geo = new THREE.BoxGeometry(w, h, d, 8, 8, 8); const p = geo.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r; const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); const n = v.clone().sub(c); if (n.lengthSq() > 1e-6) n.setLength(r); p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z); }
    geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  box(40, 7, 14, 14, 5, -25, sofaM, 2); box(40, 14, 4.5, 14, 11, -30.5, sofaM, 2); box(4.5, 11, 14, -6.5, 7.5, -25, sofaM, 2); box(4.5, 11, 14, 34.5, 7.5, -25, sofaM, 2);
  box(12, 9, 3, 6, 13, -27.5, std({ color: 0xd88c5a, roughness: .95 }), 1.5); box(12, 9, 3, 22, 13, -27.5, std({ color: 0xe9dcc4, roughness: .95 }), 1.5);
  // alfombra redonda
  const rug = new THREE.Mesh(new THREE.CircleGeometry(19, 96), std({ map: rugTex(), roughness: 1, envMapIntensity: .3 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .06, 2); rug.receiveShadow = true; g.add(rug);
  // planta en maceta
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 6, 32), std({ color: 0xc8643c, roughness: .8 })); pot.position.set(-38, 3, -26); pot.castShadow = true; g.add(pot);
  const leafM = std({ color: 0x3f7a3a, roughness: .55, side: THREE.DoubleSide });
  for (let i = 0; i < 26; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), leafM); l.scale.set(1.3, .18, 4.2); const a = R() * 6.28, h = 7 + R() * 14;
    l.position.set(-38 + Math.cos(a) * 3, h, -26 + Math.sin(a) * 3); l.rotation.set(-.6 + R() * .5, a, R() * .6); l.castShadow = true; g.add(l); }
  // lámpara de pie con bombilla cálida
  const lampM = std({ color: 0x2a2a2a, metalness: .6, roughness: .4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 30, 12), lampM); pole.position.set(40, 15, -27); g.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 6, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xf6e7c8, emissive: new THREE.Color(1.6, 1.1, .55), side: THREE.DoubleSide })); shade.position.set(40, 31, -27); g.add(shade);
  const lampL = new THREE.PointLight(0xffb070, 300, 80, 2); lampL.position.set(40, 30, -25); g.add(lampL);
  // cuadros
  for (const [x, y, w, h, c] of [[-14, 36, 12, 15, '#7c9aa8'], [2, 38, 9, 11, '#d88c5a']]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, h + 1.2, .6), std({ color: 0x3a2a1e })); fr.position.set(x, y, -33.6); g.add(fr);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: cv(256, 320, (q, W2, H2) => { q.fillStyle = '#efe6d6'; q.fillRect(0, 0, W2, H2); q.fillStyle = c; q.beginPath(); q.arc(W2 * .5, H2 * .45, W2 * .3, 0, 7); q.fill(); q.fillStyle = '#3f5f6e'; q.fillRect(0, H2 * .7, W2, H2 * .3); }), roughness: .8 })); art.position.set(x, y, -33.25); g.add(art); }
  // luces: sol por la ventana (sombras) + relleno cálido + cielo
  const sun = new THREE.DirectionalLight(0xffe2b8, 3.2); sun.position.set(-55, 80, 5); sun.target.position.set(0, 0, 0); g.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 200 }); sun.shadow.bias = -.0008; sun.shadow.radius = 6;
  g.add(new THREE.HemisphereLight(0xfff0dc, 0x6a4a30, .7));
  const fill = new THREE.DirectionalLight(0xffc89a, .6); fill.position.set(40, 30, 60); g.add(fill);
  return g;
}

// Bosque nevado al atardecer para la escena de los lobos
export function buildForest(scene, env) {
  const g = new THREE.Group(); scene.add(g);
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 120, 120), new THREE.MeshStandardMaterial({ color: 0xdfe6f2, roughness: .85, envMap: env, envMapIntensity: .4 }));
  { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const r = Math.hypot(x, y); p.setZ(i, r > 30 ? Math.sin(x * .05) * Math.cos(y * .04) * 4 * Math.min(1, (r - 30) / 60) : 0); } snow.geometry.computeVertexNormals(); }
  snow.rotation.x = -Math.PI / 2; snow.receiveShadow = true; g.add(snow);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; void main(){ float y=clamp(vD.y,0.,1.); vec3 c=mix(vec3(1.6,.8,.45),vec3(.25,.32,.6),pow(y,.45)); c+=vec3(2.,1.1,.5)*pow(max(dot(vD,normalize(vec3(.3,.05,-1.))),0.),24.)*1.5; gl_FragColor=vec4(c,1.); }` }));
  g.add(sky);
  const trunk = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: .9 }); const pine = new THREE.MeshStandardMaterial({ color: 0x1f3a32, roughness: .8 }); const cap = new THREE.MeshStandardMaterial({ color: 0xeef2fa, roughness: .7 });
  for (let i = 0; i < 110; i++) { const a = R() * 6.28, r = 45 + R() * 160; const x = Math.cos(a) * r * 1.3, z = -30 - Math.abs(Math.sin(a)) * r; if (Math.abs(x) < 12 && z > -45) continue; const s = 1 + R() * 1.4;
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1, 8, 8), trunk); tr.position.y = 4; tr.castShadow = true; t.add(tr);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(9 - k * 1.9, 11, 10), pine); c.position.y = 9 + k * 6; c.castShadow = true; t.add(c);
      const cc = new THREE.Mesh(new THREE.ConeGeometry(6 - k * 1.4, 4, 10), cap); cc.position.y = 12.5 + k * 6; t.add(cc); } }
  const sun = new THREE.DirectionalLight(0xffb27a, 3.0); sun.position.set(30, 25, -90); g.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 250 }); sun.shadow.radius = 5;
  g.add(new THREE.HemisphereLight(0x8fa6e0, 0xe0e6f2, .9));
  scene.fog = null; g.userData.fog = new THREE.Fog(0xc8a8a8, 60, 260);
  return g;
}
