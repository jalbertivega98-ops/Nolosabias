const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => {
  const [,, f0, f1, outp] = process.argv; const A = +f0, B = +f1;
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', outp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/inf.html'); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  const t0 = Date.now();
  for (let f = A; f < B; f++) { const d = await p.evaluate(n => window.frame(n), f / 30); const buf = Buffer.from(d.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (f % 50 === 0) console.log(f, ((Date.now() - t0) / (f - A + 1)).toFixed(0), 'ms/f'); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('done');
})();
