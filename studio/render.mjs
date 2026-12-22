/**
 * Renders scenes to PNG on the GPU.
 *   node render.mjs mark 1600 1600 mark.png          one scene: name, width, height, file
 *   node render.mjs mark 1600 1600 mark.png 200      the same with 200 samples, for a quick look (default 800)
 *   node render.mjs '[{"scene":"mark","w":1600,"h":1200,"spp":800,"timeout":120,"out":"mark.png"}]'     several at once
 * Starts its own Vite server and uses the installed Chrome (set CHROME to use another build).
 */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const [first, width, height, out, samples = 800] = process.argv.slice(2);
if (!first) throw new Error('Name a scene: node render.mjs mark 1600 1600 mark.png');
const jobs = first.startsWith('[') ? JSON.parse(first) : [{ scene: first, w: Number(width), h: Number(height), out, spp: Number(samples), timeout: 300 }];
const server = await createServer({ root, logLevel: 'error', server: { port: 5190 }, optimizeDeps: { include: ['three/webgpu'] } });
await server.listen();
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--headless=new', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu'],
});
try {
  const queue = [...jobs];
  const work = async () => {
    for (let j; (j = queue.shift()); ) {
    const t0 = Date.now();
    const page = await browser.newPage({ viewport: { width: j.w, height: j.h } });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|powerPreference/.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)));
    const p = new URLSearchParams({ scene: j.scene, w: j.w, h: j.h, spp: j.spp ?? 200, f: j.f ?? 0, ...j.q });
    await page.goto(`${server.resolvedUrls.local[0]}?${p}`);
    const limit = Date.now() + (j.timeout ?? 50) * 1000;
    while (Date.now() < limit && !(await page.evaluate(() => window.done))) await page.waitForTimeout(150);
    const s = await page.evaluate(() => ({ done: !!window.done, stage: window.stage, gpu: window.gpu }));
    await page.screenshot({ path: j.out, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    console.log(j.scene, j.out.split('/').pop(), JSON.stringify(s), `${((Date.now() - t0) / 1000).toFixed(1)}s`);
    await page.close();
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.LANES ?? 4) }, work));
} finally {
  await browser.close();
  await server.close();
}
