/**
 * Photographs the working preview on the website, in the shape of the cabinet (13.2 by 10.2), for the shutters in the film.
 *   node film/capture.mjs          needs the site running (SITE, default http://localhost:5180)
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const out = fileURLToPath(new URL('./shots/', import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--headless=new'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2.5, reducedMotion: 'reduce' });
await page.goto(process.env.SITE ?? 'http://localhost:5180', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const app = page.getByRole('group', { name: /working preview/ });
const [w, h] = (process.argv[2] ?? '1188x918').split('x').map(Number);
await app.evaluate((el, [w, h]) => { Object.assign(el.style, { position: 'fixed', left: '20px', top: '20px', width: `${w}px`, height: `${h}px`, maxWidth: 'none', zIndex: 9999, borderRadius: 0, boxShadow: 'none', transform: 'none' }); for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) Object.assign(p.style, { transform: 'none', opacity: 1, filter: 'none', willChange: 'auto', overflow: 'visible' }); }, [w, h]);
await page.addStyleTag({ content: '.animate-float,header{visibility:hidden!important}' });
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}home.png`, clip: { x: 20, y: 20, width: w, height: h } });
console.log(`shots/home.png ${w * 2.5} x ${h * 2.5}`);
await browser.close();
