const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, query, times, prefix] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/inf.html?' + (query || ''));
  await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  for (const s of times.split(',')) { const t0 = Date.now(); const d = await p.evaluate(n => window.frame(n), +s);
    fs.writeFileSync(`${prefix}${s}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(s, Date.now() - t0, 'ms'); }
  await b.close();
})();
