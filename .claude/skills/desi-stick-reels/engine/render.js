// run from a reel folder: node <engine>/tools/render.js stills 1.5,3.2 | segments 0,4,8 | shard k n out.mp4 | chunks k n [size] | video out.mp4
// (Playwright comes from kit/node_modules: make.sh sets NODE_PATH, or set it yourself)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
(async () => {
  const mode = process.argv[2];
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[err]', e.message));
  await page.goto(require('url').pathToFileURL(process.cwd() + '/web/index.html').href);
  await page.evaluate(async () => { await document.fonts.load('700 40px Poppins'); await document.fonts.load('700 40px Lora'); await document.fonts.load('600 40px Lora'); });
  await page.evaluate(() => window.READY || null);   // pages may preload images
  const total = await page.evaluate(() => window.TOTAL_FRAMES);
  if (mode === 'stills') {
    const times = process.argv[3].split(',').map(Number);
    fs.mkdirSync('stills', { recursive: true });
    for (const t of times) {
      const d = await page.evaluate(f => { renderFrame(f); return grab(.9); }, Math.round(t * 30));
      fs.writeFileSync(`stills/s_${t.toFixed(2)}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    }
  } else if (mode === 'segments') {
    // node render.js segments i,j,k  -> renders those shot indices to seg/shot_XX.mp4
    const ids = process.argv[3].split(',').map(Number);
    const shots = await page.evaluate(() => window.SHOT_SPANS || SHOTS.map(s => [s.start, s.end]));
    fs.mkdirSync('seg', { recursive: true });
    for (const id of ids) {
      const f0 = Math.round(shots[id][0] * 30), f1 = id === shots.length - 1 ? total : Math.round(shots[id][1] * 30);
      const tmp = `seg/shot_${String(id).padStart(2, '0')}.part.mp4`, fin = tmp.replace('.part', '');
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-r', '30', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = f0; f < f1; f++) {
        const d = await page.evaluate(f => { renderFrame(f); return grab(.95); }, f);
        if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); const code = await new Promise(r => ff.on('close', r));
      if (code === 0) fs.renameSync(tmp, fin); else console.log('ffmpeg failed', id);
      console.log('done shot', id, f1 - f0, 'frames');
    }
  } else if (mode === 'chunks') {
    // node render.js chunks k n [size] -> the reel cut into chunks of `size` frames, dealt round n machines like cards: this one renders
    // chunks k, k+n, k+2n... to chunks/c_0000.mp4 etc. Heavy and light shots spread evenly, so all machines finish together.
    // Join every machine's chunks in name order with ffmpeg's concat demuxer (-c copy).
    const k = +process.argv[3], n = +process.argv[4], size = +(process.argv[5] || 24); fs.mkdirSync('chunks', { recursive: true });
    const t0 = Date.now(); let done = 0;
    for (let c = k; c * size < total; c += n) {
      const f0 = c * size, f1 = Math.min(total, f0 + size), out = `chunks/c_${String(c).padStart(4, '0')}.mp4`;
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-r', '30', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = f0; f < f1; f++) {
        const d = await page.evaluate(f => { renderFrame(f); return grab(.95); }, f);
        if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); if (code !== 0) { console.log('ffmpeg failed', out); process.exitCode = 1; }
      done += f1 - f0; console.log(`chunk ${c}: frames ${f0}-${f1 - 1} (${done} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    }
  } else if (mode === 'shard') {
    // node render.js shard k n out.mp4 -> renders frames [k*total/n, (k+1)*total/n) of the whole reel, so n machines can
    // each render an equal slice in parallel; the slices join with ffmpeg's concat demuxer (-c copy) into one video
    const k = +process.argv[3], n = +process.argv[4], outF = process.argv[5] || `shard_${k}.mp4`;
    const f0 = Math.floor(k * total / n), f1 = Math.floor((k + 1) * total / n);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-r', '30', outF], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      const d = await page.evaluate(f => { renderFrame(f); return grab(.95); }, f);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 50 === 0) console.log(`shard ${k}/${n}: frame ${f - f0}/${f1 - f0} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); const code = await new Promise(r => ff.on('close', r));
    if (code !== 0) { console.log('ffmpeg failed'); process.exitCode = 1; }
    console.log(`shard ${k}/${n} done: frames ${f0}-${f1 - 1}`);
  } else {
    const outF = process.argv[3] || 'out_silent.mp4';
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', outF], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0; f < total; f++) {
      const d = await page.evaluate(f => { renderFrame(f); return grab(.95); }, f);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 100 === 0) console.log(`frame ${f}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
