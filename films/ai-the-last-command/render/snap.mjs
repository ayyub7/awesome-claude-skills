// Render specific timestamps to JPEG stills (look-dev / QA).
// usage: node render/snap.mjs out_dir 1.0 2.5 12.3 ...   (or "--sheet" for a 12-scene contact sheet)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './pw.mjs';
import { serve } from './server.mjs';

const [outDir, ...args] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const { srv, url } = await serve();
const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => { console.error('PAGE ERROR:', e.stack); process.exit(1); });
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(url + 'index.html?render=1');
await page.waitForFunction(() => window.FILM_READY === true, null, { timeout: 120000 });
const times = args.map(Number);
for (const T of times) {
  const t0 = Date.now();
  const data = await page.evaluate((T) => window.grabFrame(T, 0.9), T);
  const f = path.join(outDir, `t${T.toFixed(2).padStart(5, '0')}.jpg`);
  fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
  console.log(f, `${Date.now() - t0}ms`);
}
await browser.close(); srv.close();
