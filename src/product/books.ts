/**
 * One small set of books, shared by the page. The POS demo writes to it. The 2550Q further down reads from it, so a
 * sale the visitor rings up is on the tax return by the time they scroll there.
 */
import { useSyncExternalStore } from 'react';

import { vatInside } from '@/lib/money';

import { itemOf, ITEMS, QUARTER, type SourceDoc, SOURCES } from './data';

export interface Line {
  sku: string;
  qty: number;
}

export interface Sale {
  serial: number;
  time: string;
  lines: Line[];
  /** Rung up on this page, by the visitor or by the demo. */
  live: boolean;
  /** What was left on the Divisoria shelf right after this sale. */
  shelf: Record<string, number>;
  /** The quarter's figures right after this sale. */
  quarter: Quarter;
}

export type Quarter = typeof QUARTER;

export interface Totals {
  total: number;
  vatable: number;
  vat: number;
  exempt: number;
  cost: number;
}

/** Works a cart out the way an invoice does: VAT is taken out of each VAT-inclusive line. */
export function totalsOf(lines: Line[]): Totals {
  const sum: Totals = { total: 0, vatable: 0, vat: 0, exempt: 0, cost: 0 };
  for (const { sku, qty } of lines) {
    const item = itemOf(sku);
    const line = item.price * qty;
    sum.total += line;
    sum.cost += item.cost * qty;
    if (item.vatable) {
      const vat = vatInside(line);
      sum.vat += vat;
      sum.vatable += line - vat;
    } else {
      sum.exempt += line;
    }
  }
  return sum;
}

/** Oldest first. The first one was rung up before the visitor arrived and is already in the quarter's totals. */
export type Books = Sale[];

export const OPENING: Books = [
  {
    serial: 6417,
    time: '10:42 AM',
    live: false,
    lines: [
      { sku: 'EGG-30', qty: 1 },
      { sku: 'OIL-1L', qty: 2 },
    ],
    shelf: Object.fromEntries(ITEMS.map((item) => [item.sku, item.on.DIV])),
    quarter: QUARTER,
  },
];

let books = OPENING;
const listeners = new Set<() => void>();

function clock(minutes: number) {
  const at = 10 * 60 + 42 + minutes;
  const hour = Math.floor(at / 60) % 24;
  return `${((hour + 11) % 12) + 1}:${String(at % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Posts a sale: one invoice number, stock out, books up. Returns the sale as posted. */
export function post(lines: Line[]): Sale {
  const last = books.at(-1)!;
  const shelf = { ...last.shelf };
  for (const { sku, qty } of lines) shelf[sku] = (shelf[sku] ?? 0) - qty;
  const t = totalsOf(lines);
  const sale: Sale = {
    serial: last.serial + 1,
    time: clock(books.length * 3),
    lines,
    live: true,
    shelf,
    quarter: {
      ...last.quarter,
      vatableSales: last.quarter.vatableSales + t.vatable,
      outputTax: last.quarter.outputTax + t.vat,
      exemptSales: last.quarter.exemptSales + t.exempt,
    },
  };
  books = [...books, sale];
  for (const notify of listeners) notify();
  return sale;
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export const useBooks = () =>
  useSyncExternalStore(
    subscribe,
    () => books,
    () => OPENING
  );

export const documentNumber = (sale: Sale) => `ACC-SINV-2026-${String(sale.serial).padStart(5, '0')}`;

/**
 * The documents behind a figure of the return, newest first, with this page's sales on top. The list keeps its length,
 * so nothing below it on the page moves when a sale posts: the oldest documents join the last line, "1,318 earlier".
 */
export function sourcesOf(figure: string, sales: Books): SourceDoc[] {
  const part = { '31A': 'vatable', '31B': 'vat', '33A': 'exempt' }[figure] as keyof Totals | undefined;
  const live = part
    ? sales
        .filter((sale) => sale.live && totalsOf(sale.lines)[part] > 0)
        .map((sale) => ({
          doctype: 'Sales Invoice',
          document: documentNumber(sale),
          date: '18 Dec 2026',
          amount: totalsOf(sale.lines)[part],
          yours: true,
        }))
        .reverse()
    : [];
  const rows = SOURCES[figure] ?? [];
  const earlier = rows.at(-1);
  if (!earlier || !live.length) return rows;
  const named = [...live, ...rows.slice(0, -1)];
  const folded = named.splice(rows.length - 1);
  const count = Number(earlier.doctype.replace(/\D/g, '')) + folded.length;
  return [
    ...named,
    {
      ...earlier,
      doctype: `${count.toLocaleString('en-PH')} earlier`,
      amount: folded.reduce((sum, doc) => sum + doc.amount, earlier.amount),
    },
  ];
}
