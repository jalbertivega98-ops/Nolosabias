const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, url, json, prefix] = process.argv; const shots = JSON.parse(fs.readFileSync(json));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('http://localhost:8765/' + url); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  for (const [k, o] of Object.entries(shots)) { const d = await p.evaluate(o => window.test(o), o); fs.writeFileSync(prefix + k + '.jpg', Buffer.from(d.split(',')[1], 'base64')); console.log(k); }
  await b.close();
})();
