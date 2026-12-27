import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { serve } from '/root/work/dogs/lib/serve.mjs';
const shots = process.argv[2].split(',');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('[err]', e.message)); await serve(p); await p.goto('http://localhost:8778/pixar/render/index.html'); await p.waitForFunction('window.ready===true', null, { timeout: 300000 });
for (const s of shots) { await p.evaluate(s => window.renderFinal(s), s); await p.screenshot({ path: `/root/work/dogs/pixar/preview/fin_${s}.jpg`, type: 'jpeg', quality: 90 }); console.log(s); }
await b.close();
