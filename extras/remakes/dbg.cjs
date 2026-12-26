const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log(m.text()));
  await p.goto('http://localhost:8765/ay.html'); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  await p.evaluate(() => { window.DBG=1; window.frame(7); }); await b.close(); })();
