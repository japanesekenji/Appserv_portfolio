/**
 * The press kit: the share image, the social covers and the product screenshots.
 *   node press.mjs            everything
 *   node press.mjs social     only the images with words on them
 *   node press.mjs screens    only the product screenshots
 * The screenshots come from the built site, so first run `npm run build` and `npm run preview` in the folder above
 * (set SITE to use another address). Uses the installed Chrome (set CHROME to use another build).
 */
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = process.env.SITE ?? 'http://localhost:5181';
const only = process.argv[2];
const paths = await readFile(`${root}src/components/logo-paths.ts`, 'utf8');
const read = (name) => new RegExp(`export const ${name} =\\s*'?([^';]+)'?;`).exec(paths)[1];
const mark = read('MARK_STAR') + read('MARK_LEFT') + read('MARK_RIGHT');
const data = async (type, file) => `data:${type};base64,${(await readFile(`${root}${file}`)).toString('base64')}`;

const logo = (height) =>
  `<svg height="${height}" viewBox="0 0 ${read('LOCKUP_WIDTH')} 100" fill="#e6111a"><path d="${mark}"/><path fill-rule="evenodd" d="${read('WORD')}"/></svg>`;
const symbol = (height) => `<svg height="${height}" viewBox="0 0 88.02 100" fill="#e6111a"><path d="${mark}"/></svg>`;

const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--headless=new'],
});

async function social() {
  await mkdir(`${root}brand/social`, { recursive: true });
  const font = await data('font/woff2', 'node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2');
  const style = `<style>
    @font-face { font-family: Mona; src: url(${font}); font-weight: 200 900 }
    * { margin: 0; box-sizing: border-box }
    body { position: relative; overflow: hidden; font-family: Mona; color: #0c0c0e; background: #edebe9 }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
    div { position: absolute } svg { display: block }
    h1 { font-weight: 560; letter-spacing: -0.05em; line-height: 1.01 } h1 span { color: #66666d }
    p { font-weight: 480; letter-spacing: -0.02em; color: #55555c; line-height: 1.3 }
  </style>`;
  const picture = async (name, place = '50% 50%') => `<img src="${await data('image/png', `brand/renders/appserv-${name}.png`)}" style="object-position:${place}">`;
  const claim = 'Run your<br>whole business<br><span>on one set<br>of records</span>';
  const sheets = [
    ['public/og.jpg', 1200, 630, `${await picture('banner', '100% 50%')}<div style="left:64px;top:60px">${logo(46)}</div><div style="left:60px;bottom:58px"><h1 style="font-size:78px">${claim}</h1></div>`],
    ['brand/social/facebook-cover.png', 1702, 630, `${await picture('cover')}<div style="left:306px;top:112px">${logo(50)}</div><div style="left:302px;bottom:112px"><h1 style="font-size:78px">${claim}</h1></div>`],
    ['brand/social/linkedin-cover.png', 2256, 382, `${await picture('strip')}<div style="left:640px;top:0;bottom:0;display:grid;place-content:center"><h1 style="font-size:74px">Run your whole business<br><span>on one set of records</span></h1></div>`],
    ['brand/social/post-square.png', 1080, 1080, `${await picture('mark')}<div style="left:64px;top:62px">${logo(54)}</div><div style="left:64px;right:64px;bottom:58px"><p style="font-size:35px;color:#0c0c0e">An ERP for Philippine businesses</p></div>`],
    ['brand/social/profile.png', 1080, 1080, `<style>body{background:#fff}</style><div style="inset:0;display:grid;place-items:center">${symbol(560)}</div>`],
  ];
  await Promise.all(
    sheets.map(async ([file, width, height, body]) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.setContent(style + body);
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
      await page.screenshot({ path: `${root}${file}`, ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
      await page.close();
      console.log(file, `${width} x ${height}`);
    })
  );
}

async function screens() {
  await mkdir(`${root}brand/screens`, { recursive: true });
  /* Corners stay clear, so a screenshot can sit on any background. */
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await page.goto(site);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: 'html,body,main,section,main div:has(>canvas){background:transparent!important} header,canvas{display:none!important}' });
    return page;
  };
  const shoot = async (target, name) => {
    await target.scrollIntoViewIfNeeded();
    await target.page().waitForTimeout(500);
    await target.screenshot({ path: `${root}brand/screens/${name}.png`, omitBackground: true });
    console.log(`brand/screens/${name}.png`);
  };
  const window = (page) => page.getByRole('group', { name: /working preview/ });
  await Promise.all([
    ...['Home', 'Stock', 'Selling', 'Production', 'Accounting', 'Assets'].map(async (name) => {
      const page = await open();
      await page.addStyleTag({ content: '.animate-float{visibility:hidden!important}' });
      await window(page).locator('button:visible', { hasText: name }).first().click();
      await shoot(window(page), `app-${name.toLowerCase()}`);
      await page.close();
    }),
    (async () => {
      const page = await open();
      await page.addStyleTag({ content: '[role=group][aria-label*=preview]{visibility:hidden!important}' });
      await shoot(page.locator('.animate-float > *').nth(0), 'phone-stock-count');
      await shoot(page.locator('.animate-float > *').nth(1), 'sales-invoice-receipt');
      await shoot(page.locator('#bir .shadow-window'), 'bir-2550q');
      await page.close();
    })(),
    (async () => {
      const page = await open();
      const sale = page.locator('#one-sale');
      await sale.scrollIntoViewIfNeeded();
      for (const item of [/rice/i, /egg/i, /coffee/i, /coffee/i]) await sale.getByRole('button', { name: item }).first().click();
      await shoot(sale.locator('.shadow-window'), 'point-of-sale');
      await page.close();
    })(),
  ]);
}

if (only !== 'screens') await social();
if (only !== 'social') await screens();
await browser.close();
