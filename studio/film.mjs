/**
 * Renders the film on the GPU.
 *   node film.mjs still 12.4 still.png                   one moment, in seconds
 *   node film.mjs sheet 0 45 0.5 sheet.jpg               a contact sheet: from, to, step
 *   node film.mjs video 0 45 part.mp4                    moving pictures: from, to
 * Options: --w 1920 --h 1080 --s 64 (pictures per frame; powers of two are the most even) --format wide|tall --cols 5
 * --crf 14, and --near 0.1 --far 0.4 (how different neighbours in the shade may be and still be evened out; 0.0001 is off)
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : rest.push(args[i]);
const [mode, ...what] = rest, out = what.pop(), fps = Number(opt.fps ?? 30);
const small = mode === 'sheet', tall = opt.format === 'tall';
const w = Number(opt.w ?? (small ? (tall ? 270 : 480) : tall ? 1080 : 1920)), h = Number(opt.h ?? (small ? (tall ? 480 : 270) : tall ? 1920 : 1080)), s = Number(opt.s ?? (small ? 12 : 64));
const frame = (t) => Math.round(Number(t) * fps);
const list = mode === 'still' ? what.map(frame) : [];
if (mode === 'sheet') for (let t = Number(what[0]); t <= Number(what[1]) + 1e-6; t += Number(what[2])) list.push(frame(t));
if (mode === 'video') for (let i = frame(what[0]); i < frame(what[1]); i++) list.push(i);
if (!list.length) throw new Error('Say what to render: still, sheet or video.');

const cols = Number(opt.cols ?? Math.min(5, list.length)), rows = Math.ceil(list.length / cols);
const codec = {
  still: list.length > 1 ? ['-vf', `tile=${cols}x${rows}:padding=6:color=0x808080`, '-frames:v', '1'] : ['-frames:v', '1'],
  sheet: ['-vf', `tile=${cols}x${rows}:padding=4:color=0x808080`, '-frames:v', '1', '-q:v', '3'],
  video: ['-c:v', 'libx264', '-preset', opt.preset ?? 'medium', '-crf', String(opt.crf ?? 14), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-movflags', '+faststart'],
}[mode];
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', ...codec, out], { stdio: ['pipe', 'inherit', 'inherit'] });
const closed = new Promise((done) => ff.on('close', done));

const sink = {
  name: 'frames',
  configureServer(server) {
    server.middlewares.use('/frame', (req, res) => {
      const parts = [];
      req.on('data', (d) => parts.push(d));
      req.on('end', () => {
        const data = Buffer.concat(parts);
        if (data.length !== w * h * 4) { res.statusCode = 400; return res.end(`wrong size ${data.length}`); }
        ff.stdin.write(data, (e) => { res.statusCode = e ? 500 : 200; res.end(e?.message ?? 'ok'); });
      });
    });
  },
};
const root = fileURLToPath(new URL('.', import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'error', cacheDir: 'node_modules/.vite-film', plugins: [sink], resolve: { alias: [{ find: 'three/webgpu', replacement: 'three' }] }, optimizeDeps: { entries: ['film/index.html'], include: ['three', 'three/examples/jsm/utils/BufferGeometryUtils.js', 'three/examples/jsm/geometries/RoundedBoxGeometry.js'] }, server: { port: Number(opt.port ?? 5191), hmr: false, watch: null, forwardConsole: false, fs: { strict: false } } });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--headless=new', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu'] });
let bad = false;
try {
  const page = await browser.newPage({ viewport: { width: Math.min(w, 1280), height: Math.min(h, 800) } });
  page.on('pageerror', (e) => { bad = true; console.log('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')); });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|GPU stall|favicon/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
  const p = new URLSearchParams({ w, h, s, fps, format: opt.format ?? 'wide', ...(opt.sky && { sky: opt.sky }), ...(opt.sun && { sun: opt.sun }), ...(opt.look && { look: opt.look }), ...(opt.near && { near: opt.near }), ...(opt.far && { far: opt.far }) });
  const t0 = Date.now();
  await page.goto(`${server.resolvedUrls.local[0]}film/index.html?${p}`);
  while (!(await page.evaluate(() => window.ready)) && !bad && Date.now() - t0 < 60000) await page.waitForTimeout(100);
  if (!bad) {
    const built = Date.now() - t0, ms = await page.evaluate((l) => window.shoot(l), list);
    console.log(`${list.length} frames of ${w}x${h}, ${s} pictures each: ${(ms / list.length).toFixed(0)} ms a frame (set built in ${(built / 1000).toFixed(1)}s) on ${await page.evaluate(() => window.gpu)}`);
  }
} finally {
  ff.stdin.end();
  await closed;
  await browser.close();
  await server.close();
}
process.exit(bad ? 1 : 0);
