import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

// Usage: node render_frames.mjs <outDir> [fps] [times csv]
const outDir = process.argv[2];
const fps = Number(process.argv[3] || 30);
const timesArg = process.argv[4];
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.setCacheEnabled(false);
page.on('pageerror', (e) => console.error('PAGEERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 8765) + '/three/index.html?v=' + Date.now(), { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction(() => window.__ready === true || window.__error, { timeout: 120000 });
const err = await page.evaluate(() => window.__error || null);
if (err) { console.error(err); await browser.close(); process.exit(1); }
const meta = await page.evaluate(() => window.__meta);

let times = [];
if (timesArg) times = timesArg.split(',').map(Number);
else for (let i = 0; i < Math.round(meta.DURATION * fps); i++) times.push(i / fps);

for (let i = 0; i < times.length; i++) {
  const d = await page.evaluate((t) => window.__frame(t), times[i]);
  const name = timesArg ? `t-${times[i].toFixed(2).padStart(5, '0')}.jpg` : `f-${String(i).padStart(5, '0')}.jpg`;
  fs.writeFileSync(path.join(outDir, name), Buffer.from(d.split(',')[1], 'base64'));
  if (i % 150 === 0) console.log('frame', i, '/', times.length);
}
await browser.close();
console.log('rendered', times.length, 'frames to', outDir);
