/**
 * Proves the sample figures agree with each other. A visitor who is an accountant will add them up.
 * Run with: npm run check:figures
 */
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { ITEMS, MONTHS, QUARTER, SOURCES, STOCK_VALUE, WAREHOUSES } = await vite.ssrLoadModule('/src/product/data.ts');
const { OPENING, totalsOf, post, sourcesOf } = await vite.ssrLoadModule('/src/product/books.ts');

let failed = 0;
const same = (what, a, b) => {
  const ok = a === b;
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${a}${ok ? '' : ` is not ${b}`}`);
};
const sum = (list, pick) => list.reduce((total, one) => total + pick(one), 0);

same('three warehouses = stock value', STOCK_VALUE, 128_465_000);
for (const w of WAREHOUSES) {
  const shown = sum(ITEMS, (item) => item.on[w.code] * item.cost);
  same(`${w.code}: items shown fit in the warehouse value`, shown <= w.value, true);
}
const dec = MONTHS.at(-1);
const opening = STOCK_VALUE - (dec.stockIn - dec.stockOut);
same('stock value change since 30 Nov, %', (((STOCK_VALUE - opening) / opening) * 100).toFixed(2), '1.24');
const q4 = MONTHS.slice(-3);
same('Q4 sales by month = VATable + exempt sales', sum(q4, (m) => m.sales), QUARTER.vatableSales + QUARTER.exemptSales);
same('Q4 purchases by month = with + without input tax', sum(q4, (m) => m.purchases), QUARTER.purchases + QUARTER.purchasesNoInput);
same('output tax = 12% of VATable sales', Math.round(QUARTER.vatableSales * 0.12), QUARTER.outputTax);
same('input tax = 12% of purchases', Math.round(QUARTER.purchases * 0.12), QUARTER.inputTax);
const figures = { '31A': 'vatableSales', '31B': 'outputTax', '33A': 'exemptSales', '44A': 'purchases', '44B': 'inputTax', '48A': 'purchasesNoInput' };
for (const [figure, key] of Object.entries(figures)) same(`documents behind ${figure}`, sum(SOURCES[figure], (d) => d.amount), QUARTER[key]);
for (const item of ITEMS.filter((one) => one.vatable)) same(`${item.sku}: VAT is a whole centavo`, (item.price * 12) % 112, 0);
for (const m of MONTHS) same(`${m.month}: stock out costs less than it sold for`, m.stockOut < m.sales, true);

// a sale made on the page keeps everything in balance
const sale = post([{ sku: 'RICE-25', qty: 1 }, { sku: 'OIL-1L', qty: 2 }, { sku: 'SAR-155', qty: 4 }, { sku: 'SOAP-4', qty: 3 }]);
const t = totalsOf(sale.lines);
same('sale: VATable + VAT + exempt = total', t.vatable + t.vat + t.exempt, t.total);
same('sale: debits = credits', t.total + t.cost, t.vatable + t.exempt + t.vat + t.cost);
const books = [...OPENING, sale];
same('sale: the shelf goes down by what was sold', sale.shelf['OIL-1L'], OPENING[0].shelf['OIL-1L'] - 2);
for (const figure of ['31A', '31B', '33A']) same(`after the sale, documents behind ${figure}`, sum(sourcesOf(figure, books), (d) => d.amount), sale.quarter[figures[figure]]);

// ring up more sales than the list has room for: it keeps its length and still adds up
for (let index = 0; index < 7; index++) books.push(post([{ sku: 'EGG-30', qty: 1 + index }, { sku: 'COF-30', qty: 2 }]));
for (const figure of ['31A', '31B', '33A']) {
  const list = sourcesOf(figure, books);
  same(`after 8 sales, ${figure} still lists the same number of rows`, list.length, SOURCES[figure].length);
  same(`after 8 sales, documents behind ${figure}`, sum(list, (d) => d.amount), books.at(-1).quarter[figures[figure]]);
}
const invoices = (list) => list.length - 1 + Number(list.at(-1).doctype.replace(/\D/g, ''));
same('after 8 sales, 31A counts 8 more invoices', invoices(sourcesOf('31A', books)), invoices(SOURCES['31A']) + 8);

await vite.close();
console.log(failed ? `\n${failed} figure(s) do not agree` : '\nAll figures agree');
process.exit(failed ? 1 : 0);
