/**
 * Last step of `npm run build`: writes the finished page into dist/index.html, so it shows before any script runs and
 * search engines read all of it. Adds the canonical link and full share-image address once the real domain is set.
 */
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { render, site } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href);
const file = `${root}dist/index.html`;
const html = render();

let page = await readFile(file, 'utf8');
if (!page.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> mark to fill in');
page = page.replace('<!--app-->', () => html);

/* The typeface of the headline starts to load with the page instead of after its stylesheet. */
const font = (await readdir(`${root}dist/assets`)).find((name) => /^mona-sans-latin-wght-normal.*\.woff2$/.test(name));
if (!font) throw new Error('The headline font is missing from dist/assets');
page = page.replace('</title>', `</title>\n    <link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`);

/* One page, one stylesheet: inside the page it costs no extra trip before the first paint. */
const link = /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/.exec(page);
if (!link) throw new Error('dist/index.html has no stylesheet link to replace');
const css = await readFile(`${root}dist${link[1]}`, 'utf8');
if (css.includes('</style')) throw new Error('The stylesheet cannot be put inside the page');
page = page.replace(link[0], () => `<style>${css.trim()}</style>`);
await rm(`${root}dist${link[1]}`);

const placeholder = new URL(site.url).hostname.endsWith('.example');
if (placeholder) {
  console.warn('\nsrc/config/site.ts still has the placeholder address, so the page has no canonical link yet.');
} else {
  page = page
    .replace('content="/og.jpg"', `content="${site.url}/og.jpg"`)
    .replace('</title>', `</title>\n    <link rel="canonical" href="${site.url}/" />\n    <meta property="og:url" content="${site.url}/" />`);
  await writeFile(`${root}dist/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}/</loc></url></urlset>\n`);
  await writeFile(`${root}dist/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
}
if (site.email.endsWith('.example')) console.warn('src/config/site.ts still has the placeholder email address.');

await writeFile(file, page);
await rm(`${root}dist-ssr`, { recursive: true, force: true });
console.log(`Wrote ${(html.length / 1024).toFixed(0)} kB of page into dist/index.html`);
