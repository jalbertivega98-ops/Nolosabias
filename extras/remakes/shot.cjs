const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, query, shots, prefix] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html?' + (query || ''));
  await p.waitForFunction(() => window.READY, null, { timeout: 90000 });
  for (const s of shots.split(',')) { const t = Date.now(); const d = await p.evaluate(n => window.shot(n), s);
    fs.writeFileSync(`${prefix}${s}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(s, Date.now() - t, 'ms'); }
  await b.close();
})();
