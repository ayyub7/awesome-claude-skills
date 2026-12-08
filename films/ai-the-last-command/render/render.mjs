// Offline master render: frame-exact, parallel, then muxed with the audio master.
// usage: node render/render.mjs [--scale 1|2] [--fps 30] [--workers 3] [--out out/ai_the_last_command_1080p.mp4]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { serve, ROOT } from './server.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const scale = parseFloat(arg('scale', '1'));
const fps = parseInt(arg('fps', '30'), 10);
const workers = parseInt(arg('workers', '3'), 10);
const H = Math.round(1080 * scale);
const out = path.resolve(ROOT, arg('out', `out/ai_the_last_command_${H}p.mp4`));
const DURATION = 40.0;
const total = Math.round(DURATION * fps);
const frameDir = path.join(ROOT, 'out', `.frames_${H}p`);
fs.rmSync(frameDir, { recursive: true, force: true });
fs.mkdirSync(frameDir, { recursive: true });

const { srv, url } = await serve();
const browser = await chromium.launch({ args: ['--disable-web-security'] });
const t0 = Date.now();
let done = 0;
async function worker(w) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.stack); process.exit(1); });
  await page.goto(`${url}index.html?render=1&scale=${scale}`);
  await page.waitForFunction(() => window.FILM_READY === true, null, { timeout: 180000 });
  for (let f = w; f < total; f += workers) {
    const T = f / fps;
    const data = await page.evaluate((T) => window.grabFrame(T, 0.96), T);
    fs.writeFileSync(path.join(frameDir, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
    if (++done % 60 === 0) console.log(`  ${done}/${total} frames  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  await page.close();
}
console.log(`Rendering ${total} frames @ ${fps} fps, ${1920 * scale}x${H}, ${workers} workers`);
await Promise.all(Array.from({ length: workers }, (_, w) => worker(w)));
await browser.close(); srv.close();

const audio = path.join(ROOT, 'audio', fs.existsSync(path.join(ROOT, 'audio', 'master.wav')) ? 'master.wav' : 'master.m4a');
fs.mkdirSync(path.dirname(out), { recursive: true });
const ff = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(frameDir, 'f%05d.jpg'), '-i', audio,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', scale > 1 ? '20' : '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'film',
  '-c:a', 'aac', '-b:a', '256k', '-t', String(DURATION), '-movflags', '+faststart', out], { stdio: 'inherit' });
if (ff.status !== 0) { console.error('ffmpeg failed'); process.exit(1); }
fs.rmSync(frameDir, { recursive: true, force: true });
console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${path.relative(ROOT, out)}`);
