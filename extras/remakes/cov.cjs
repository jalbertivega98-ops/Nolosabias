const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto('http://localhost:8765/inf.html'); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  for (const t of [5.5, 9.5, 13.9, 44.0]) { const d = await p.evaluate(n => { window.NOHUD = 1; return window.frame(n); }, t); fs.writeFileSync(`pv/cov_${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  await b.close(); })();
