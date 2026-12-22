/**
 * Writes the logo files and the site icons from the one vector source (../src/components/logo-paths.ts).
 *   node brand.mjs          logo SVG and PNG files into ../brand/logo, icons into ../public
 * Uses the installed Chrome to draw the PNG files (set CHROME to use another build).
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = await readFile(`${root}src/components/logo-paths.ts`, 'utf8');
const read = (name) => new RegExp(`export const ${name} =\\s*'?([^';]+)'?;`).exec(source)[1];
const [red, star, left, right, word] = ['RED', 'MARK_STAR', 'MARK_LEFT', 'MARK_RIGHT', 'WORD'].map(read);
const width = Number(read('LOCKUP_WIDTH'));
const mark = star + left + right;
const ink = '#0c0c0e';

const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--headless=new'],
});
const page = await browser.newPage();
await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg"><path id="w" d="${word}"/></svg>`);
const box = await page.evaluate(() => {
  const { x, y, width: w, height: h } = document.getElementById('w').getBBox();
  return { x, y, w, h };
});

/* The stacked lockup, measured on the brand master: the word is 87.82 wide and starts 102.65 below the star's tip. */
const scale = 87.82 / box.w;
const n = (value) => Number(value.toFixed(4));
const shapes = {
  mark: { w: 88.02, h: 100, body: `<path d="${mark}"/>` },
  horizontal: { w: width, h: 100, body: `<path d="${mark}"/><path fill-rule="evenodd" d="${word}"/>` },
  stacked: {
    w: 88.02,
    h: n(102.65 + box.h * scale),
    body: `<path d="${mark}"/><path fill-rule="evenodd" transform="translate(${n(-box.x * scale)} ${n(102.65 - box.y * scale)}) scale(${n(scale)})" d="${word}"/>`,
  },
};
const svg = ({ w, h, body }, colour, pad = 0) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${n(w + pad * 2)} ${n(h + pad * 2)}" fill="${colour}">${body}</svg>`;

async function png(markup, w, h, out, background = 'transparent') {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(
    `<style>*{margin:0}body{width:${w}px;height:${h}px;display:grid;place-items:center;background:${background}}svg{display:block}</style>${markup}`
  );
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}

await mkdir(`${root}brand/logo`, { recursive: true });
await mkdir(`${root}public`, { recursive: true });
for (const [name, shape] of Object.entries(shapes)) {
  for (const [tone, colour] of Object.entries({ red, ink, white: '#ffffff' })) {
    const file = `${root}brand/logo/appserv-${name}-${tone}`;
    await writeFile(`${file}.svg`, svg(shape, colour));
    const h = name === 'horizontal' ? 600 : 1600;
    const w = Math.round((shape.w / shape.h) * h);
    await png(svg(shape, colour).replace('<svg', `<svg width="${w}" height="${h}"`), w, h, `${file}.png`);
  }
}

/* Icons. The mark sits on white with the same air on every side, so a dark tab bar or home screen still shows it. */
const at = (size, height) =>
  svg(shapes.mark, red).replace('<svg', `<svg height="${height}" width="${height * 0.8802}"`);
await writeFile(`${root}public/favicon.svg`, svg({ ...shapes.mark, w: 100, body: `<g transform="translate(5.99 0)">${shapes.mark.body}</g>` }, red, 4));
await png(at(180, 112), 180, 180, `${root}public/apple-touch-icon.png`, '#fff');
await png(at(192, 124), 192, 192, `${root}public/icon-192.png`, '#fff');
await png(at(512, 330), 512, 512, `${root}public/icon-512.png`, '#fff');
await png(at(512, 256), 512, 512, `${root}public/icon-maskable-512.png`, '#fff');
const sizes = [16, 32, 48];
const images = [];
for (const size of sizes) {
  const out = `${root}studio/.icon-${size}.png`;
  await png(at(size, Math.round(size * 0.94)), size, size, out);
  images.push(await readFile(out));
  await rm(out);
}
/* An .ico is a short directory followed by the PNG files. */
const head = Buffer.alloc(6 + 16 * images.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(images.length, 4);
let offset = head.length;
images.forEach((image, i) => {
  const entry = 6 + 16 * i;
  head.writeUInt8(sizes[i], entry);
  head.writeUInt8(sizes[i], entry + 1);
  head.writeUInt16LE(1, entry + 4);
  head.writeUInt16LE(32, entry + 6);
  head.writeUInt32LE(image.length, entry + 8);
  head.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile(`${root}public/favicon.ico`, Buffer.concat([head, ...images]));
await writeFile(
  `${root}public/site.webmanifest`,
  `${JSON.stringify(
    {
      name: 'AppServ',
      short_name: 'AppServ',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      theme_color: '#ffffff',
      background_color: '#ffffff',
      display: 'browser',
    },
    null,
    2
  )}\n`
);
await browser.close();
console.log('word box', box, 'stacked', shapes.stacked.w, shapes.stacked.h);
