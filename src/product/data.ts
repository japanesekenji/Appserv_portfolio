/**
 * The sample company behind every preview: Bituin Trading, a made-up wholesaler, on 18 December 2026. All money is in
 * whole centavos. The figures agree with each other across the page, because that is the product's whole promise:
 * the three warehouses add up to the stock value, the months add up to the quarter, the quarter is the return.
 */
const P = 100;

export const COMPANY = 'Bituin Trading';
export const TODAY = '18 Dec 2026';

/* ---- stock ---- */
export type WarehouseCode = 'MAIN' | 'CEB' | 'DIV';

export const WAREHOUSES: { code: WarehouseCode; name: string; items: number; value: number }[] = [
  { code: 'MAIN', name: 'Main warehouse, Valenzuela', items: 236, value: 742_180 * P },
  { code: 'CEB', name: 'Cebu branch', items: 171, value: 318_470 * P },
  { code: 'DIV', name: 'Divisoria store', items: 148, value: 224_000 * P },
];
export const STOCK_VALUE = WAREHOUSES.reduce((sum, w) => sum + w.value, 0);

export interface Item {
  sku: string;
  name: string;
  /** Two short lines for a POS tile. */
  tile: [string, string];
  /** The size alone, for the narrowest places. */
  size: string;
  unit: string;
  /** Shelf price, VAT included where VAT applies. */
  price: number;
  /** Rice, eggs and other food in its original state are VAT-exempt. */
  vatable: boolean;
  cost: number;
  on: Record<WarehouseCode, number>;
  reserved: Record<WarehouseCode, number>;
  /** Reorder at this many, per warehouse. */
  reorder: Record<WarehouseCode, number>;
}

export const ITEMS: Item[] = [
  { sku: 'RICE-25', name: 'Rice, well-milled, 25 kg', tile: ['Rice', '25 kg sack'], size: '25 kg', unit: 'sack', price: 1_250 * P, vatable: false, cost: 1_120 * P, on: { MAIN: 84, CEB: 36, DIV: 22 }, reserved: { MAIN: 20, CEB: 0, DIV: 0 }, reorder: { MAIN: 40, CEB: 20, DIV: 10 } },
  { sku: 'EGG-30', name: 'Eggs, medium, tray of 30', tile: ['Eggs', 'tray of 30'], size: '30 pcs', unit: 'tray', price: 255 * P, vatable: false, cost: 222 * P, on: { MAIN: 120, CEB: 64, DIV: 40 }, reserved: { MAIN: 30, CEB: 12, DIV: 0 }, reorder: { MAIN: 60, CEB: 30, DIV: 20 } },
  { sku: 'OIL-1L', name: 'Cooking oil, 1 L', tile: ['Cooking oil', '1 L'], size: '1 L', unit: 'bottle', price: 112 * P, vatable: true, cost: 84 * P, on: { MAIN: 640, CEB: 280, DIV: 96 }, reserved: { MAIN: 144, CEB: 48, DIV: 0 }, reorder: { MAIN: 240, CEB: 120, DIV: 48 } },
  { sku: 'SAR-155', name: 'Sardines, tomato sauce, 155 g', tile: ['Sardines', '155 g'], size: '155 g', unit: 'can', price: 28 * P, vatable: true, cost: 1_950, on: { MAIN: 2_880, CEB: 1_440, DIV: 720 }, reserved: { MAIN: 480, CEB: 0, DIV: 0 }, reorder: { MAIN: 960, CEB: 480, DIV: 240 } },
  { sku: 'COF-30', name: 'Instant coffee, 30 sachets', tile: ['Coffee', '30 sachets'], size: '30 pcs', unit: 'pack', price: 224 * P, vatable: true, cost: 165 * P, on: { MAIN: 210, CEB: 88, DIV: 9 }, reserved: { MAIN: 24, CEB: 0, DIV: 0 }, reorder: { MAIN: 80, CEB: 40, DIV: 24 } },
  { sku: 'SOAP-4', name: 'Laundry soap, 4-cut bar', tile: ['Soap', '4-cut bar'], size: '4-cut', unit: 'bar', price: 3_360, vatable: true, cost: 24 * P, on: { MAIN: 960, CEB: 420, DIV: 310 }, reserved: { MAIN: 0, CEB: 60, DIV: 0 }, reorder: { MAIN: 300, CEB: 150, DIV: 100 } },
  { sku: 'SUG-50', name: 'Sugar, washed, 50 kg', tile: ['Sugar', '50 kg sack'], size: '50 kg', unit: 'sack', price: 2_800 * P, vatable: true, cost: 2_450 * P, on: { MAIN: 18, CEB: 4, DIV: 2 }, reserved: { MAIN: 6, CEB: 0, DIV: 0 }, reorder: { MAIN: 12, CEB: 6, DIV: 4 } },
  { sku: 'SOY-1L', name: 'Soy sauce, 1 L', tile: ['Soy sauce', '1 L'], size: '1 L', unit: 'bottle', price: 56 * P, vatable: true, cost: 38 * P, on: { MAIN: 300, CEB: 152, DIV: 64 }, reserved: { MAIN: 36, CEB: 0, DIV: 0 }, reorder: { MAIN: 120, CEB: 60, DIV: 30 } },
];
export const itemOf = (sku: string) => ITEMS.find((item) => item.sku === sku)!;

/* ---- twelve months ---- */
export interface Month {
  month: string;
  long: string;
  stockIn: number;
  stockOut: number;
  sales: number;
  purchases: number;
}
const row = (month: string, long: string, a: number, b: number, c: number, d: number): Month => ({
  month,
  long,
  stockIn: a * P,
  stockOut: b * P,
  sales: c * P,
  purchases: d * P,
});
export const MONTHS: Month[] = [
  row('Jan', 'January 2026', 398_600, 421_150, 612_800, 452_100),
  row('Feb', 'February 2026', 372_450, 355_900, 548_300, 421_900),
  row('Mar', 'March 2026', 441_300, 418_200, 641_750, 497_400),
  row('Apr', 'April 2026', 428_900, 436_750, 655_900, 489_650),
  row('May', 'May 2026', 467_250, 441_600, 668_200, 528_300),
  row('Jun', 'June 2026', 452_100, 447_350, 684_650, 512_750),
  row('Jul', 'July 2026', 486_200, 452_900, 702_400, 548_900),
  row('Aug', 'August 2026', 438_750, 461_300, 688_150, 501_200),
  row('Sep', 'September 2026', 521_400, 478_650, 731_900, 583_650),
  row('Oct', 'October 2026', 566_900, 531_250, 825_200, 640_300),
  row('Nov', 'November 2026', 648_300, 612_480, 894_900, 702_850),
  row('Dec', 'December 2026', 561_180, 545_445, 806_750, 598_400),
];

/* ---- the quarter, as it stands before the visitor sells anything ---- */
export const QUARTER = {
  vatableSales: 1_842_600 * P,
  outputTax: 221_112 * P,
  exemptSales: 684_250 * P,
  purchases: 1_265_400 * P,
  inputTax: 151_848 * P,
  purchasesNoInput: 676_150 * P,
};

export interface SourceDoc {
  doctype: string;
  document: string;
  date: string;
  amount: number;
  yours?: boolean;
}
const doc = (doctype: string, document: string, date: string, pesos: number): SourceDoc => ({
  doctype,
  document,
  date,
  amount: Math.round(pesos * P),
});
const SI = 'Sales Invoice';
const PI = 'Purchase Invoice';
/** The latest documents behind each figure, and one line for the rest of the quarter. Each list adds up to its figure. */
export const SOURCES: Record<string, SourceDoc[]> = {
  '31A': [
    doc(SI, 'ACC-SINV-2026-06417', '18 Dec 2026', 200),
    doc(SI, 'ACC-SINV-2026-06416', '18 Dec 2026', 14_250),
    doc(SI, 'ACC-SINV-2026-06414', '18 Dec 2026', 8_600),
    doc(SI, 'ACC-SINV-2026-06413', '17 Dec 2026', 31_900),
    doc('1,318 earlier', 'sales invoices', 'from 1 Oct 2026', 1_787_650),
  ],
  '31B': [
    doc(SI, 'ACC-SINV-2026-06417', '18 Dec 2026', 24),
    doc(SI, 'ACC-SINV-2026-06416', '18 Dec 2026', 1_710),
    doc(SI, 'ACC-SINV-2026-06414', '18 Dec 2026', 1_032),
    doc(SI, 'ACC-SINV-2026-06413', '17 Dec 2026', 3_828),
    doc('1,318 earlier', 'sales invoices', 'from 1 Oct 2026', 214_518),
  ],
  '33A': [
    doc(SI, 'ACC-SINV-2026-06417', '18 Dec 2026', 255),
    doc(SI, 'ACC-SINV-2026-06415', '18 Dec 2026', 18_750),
    doc(SI, 'ACC-SINV-2026-06413', '17 Dec 2026', 7_650),
    doc('604 earlier', 'sales invoices', 'from 1 Oct 2026', 657_595),
  ],
  '44A': [
    doc(PI, 'ACC-PINV-2026-00391', '17 Dec 2026', 96_400),
    doc(PI, 'ACC-PINV-2026-00389', '16 Dec 2026', 58_250),
    doc(PI, 'ACC-PINV-2026-00386', '14 Dec 2026', 112_800),
    doc('83 earlier', 'purchase invoices', 'from 1 Oct 2026', 997_950),
  ],
  '44B': [
    doc(PI, 'ACC-PINV-2026-00391', '17 Dec 2026', 11_568),
    doc(PI, 'ACC-PINV-2026-00389', '16 Dec 2026', 6_990),
    doc(PI, 'ACC-PINV-2026-00386', '14 Dec 2026', 13_536),
    doc('83 earlier', 'purchase invoices', 'from 1 Oct 2026', 119_754),
  ],
  '48A': [
    doc(PI, 'ACC-PINV-2026-00390', '17 Dec 2026', 134_400),
    doc(PI, 'ACC-PINV-2026-00387', '15 Dec 2026', 44_400),
    doc('41 earlier', 'purchase invoices', 'from 1 Oct 2026', 497_350),
  ],
};
