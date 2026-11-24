// Render determinista de una escena HTML a mp4 + webm + póster.
// Uso:  node render.mjs <escena>  [--fps 30] [--out ../../assets/video]
// La escena (scenes/<escena>.html) debe exponer:
//   window.DURATION (ms)  window.SIZE = [ancho, alto]  window.seek(t)
// No se graba en tiempo real: se mueve la escena cuadro a cuadro, así el
// resultado es idéntico en cualquier máquina y el bucle cierra sin salto.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i > -1 ? args[i + 1] : d; };
if (!name) { console.error('Falta el nombre de la escena'); process.exit(1); }

const fps = Number(opt('fps', 30));
const outDir = resolve(here, opt('out', '../../assets/video'));
const crf = opt('crf', '27');
const scene = resolve(here, 'scenes', `${name}.html`);
if (!existsSync(scene)) { console.error(`No existe ${scene}`); process.exit(1); }
mkdirSync(outDir, { recursive: true });

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!chrome) { console.error('No encuentro Chrome ni Edge'); process.exit(1); }

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(scene).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const { duration, size } = await page.evaluate(() => ({ duration: window.DURATION, size: window.SIZE }));
const [w, h] = size;
await page.setViewportSize({ width: w, height: h });

const total = Math.round((duration / 1000) * fps);
const mp4 = resolve(outDir, `${name}.mp4`);
const webm = resolve(outDir, `${name}.webm`);
const poster = resolve(outDir, `${name}.jpg`);

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', 'pipe:0',
  '-filter_complex', '[0:v]split=2[a][b]',
  '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', crf, '-preset', 'slow', '-movflags', '+faststart', '-an', mp4,
  '-map', '[b]', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(Number(crf) + 4), '-row-mt', '1', '-an', webm,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, ko) => { ff.on('close', (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg ${c}`)))); });

let posterBuf;
const posterAt = Math.round(total * 0.62);
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.seek(t), (i / fps) * 1000);
  const png = await page.screenshot({ type: 'png' });
  if (i === posterAt) posterBuf = await page.screenshot({ type: 'jpeg', quality: 82 });
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
  if (i % 60 === 0) console.log(`  cuadro ${i}/${total}`);
}
ff.stdin.end();
await done;
await browser.close();
import('node:fs').then(({ writeFileSync }) => writeFileSync(poster, posterBuf));
console.log(`Listo: ${mp4}\n       ${webm}\n       ${poster}`);
