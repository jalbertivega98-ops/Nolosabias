import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { serve } from '/root/work/dogs/lib/serve.mjs';
import fs from 'node:fs';
const [proj, jobs, q = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('[err]', e.message)); p.on('console', m => { const t = m.text(); if (!/GL Driver|mc tris/.test(t)) console.log('[pg]', t); });
await serve(p); await p.goto(`http://localhost:8778/${proj}/render/index.html?${q}`); await p.waitForFunction('window.ready===true', null, { timeout: 300000 });
fs.mkdirSync(`/root/work/dogs/${proj}/preview`, { recursive: true });
for (const j of jobs.split(';')) { const a = j.split(':'); const t0 = Date.now(); await p.evaluate(a => window.renderShot(...a), a); const f = a.join('_').replace(/[^\w.-]/g, ''); await p.screenshot({ path: `/root/work/dogs/${proj}/preview/${f}.jpg`, type: 'jpeg', quality: 88 }); console.log(f, Date.now() - t0, 'ms'); }
await b.close();
