// node still.mjs <proj> shot1,shot2 [query] [hud]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { serve } from '/root/work/dogs/lib/serve.mjs';
import fs from 'node:fs';
const [proj, shots, q = '', hud = '1'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('[err]', e.message)); p.on('console', m => { const t = m.text(); if (!/GL Driver|mc tris/.test(t)) console.log('[pg]', t); });
await serve(p); await p.goto(`http://localhost:8778/${proj}/render/index.html?${q}`); await p.waitForFunction('window.ready===true', null, { timeout: 300000 });
fs.mkdirSync(`/root/work/dogs/${proj}/preview`, { recursive: true });
for (const s of shots.split(',')) { const t = Date.now(); await p.evaluate(([s, h]) => window.renderShot(s, +h), [s, hud]); await p.screenshot({ path: `/root/work/dogs/${proj}/preview/${s}.jpg`, type: 'jpeg', quality: 88 }); console.log(s, Date.now() - t, 'ms'); }
await b.close();
