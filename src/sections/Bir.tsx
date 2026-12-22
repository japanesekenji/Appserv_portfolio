/**
 * BIR forms. The return on the right is a working extract of BIR Form 2550Q, April 2024 (ENCS), with the official
 * item numbers and labels. Any underlined figure opens the documents behind it, and their total is that figure. Sales
 * rung up in the demo above are in here too: both read the same books.
 */
import clsx from 'clsx';
import { useState } from 'react';

import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { amount } from '@/lib/money';
import { sourcesOf, useBooks } from '@/product/books';

const INDEX: [string, string[]][] = [
  ['Certificates', ['2307', '2306', '2316']],
  ['Withholding', ['0619-E', '0619-F', '1601-EQ', '1601-FQ', '1604-E', '1600-VT', '1600-PT']],
  ['VAT', ['2550Q']],
  ['Income tax', ['1702Q', '1702-RT']],
];

/** Input tax on shared costs such as rent and power. The part that belongs to exempt sales cannot be claimed. */
const SHARED_INPUT = 1_200_000;

interface Row {
  item: string;
  label: string;
  a?: number;
  b?: number;
  /** Which cells open their documents. */
  opens?: ('A' | 'B')[];
  total?: boolean;
  grand?: boolean;
}

function Figure({ value, figure, label, open, onOpen }: { value: number; figure?: string; label: string; open: boolean; onOpen: (figure: string) => void }) {
  if (!figure) return <span>{amount(value)}</span>;
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={`docs-${figure.slice(0, 2)}`}
      aria-label={`${amount(value)}. Documents behind item ${figure}, ${label}`}
      onClick={() => onOpen(open ? '' : figure)}
      className={clsx(
        'group/figure relative -mx-1 rounded-sm px-1 underline after:absolute after:-inset-x-2 after:-inset-y-[3px] decoration-1 underline-offset-4 transition-colors duration-200',
        open ? 'text-red decoration-red' : 'decoration-ink/25 hover:decoration-red'
      )}
    >
      {amount(value)}
    </button>
  );
}

export function Bir() {
  const books = useBooks();
  const [open, setOpen] = useState('31A');
  const q = books.at(-1)!.quarter;
  const sales = q.vatableSales + q.exemptSales;
  const disallowed = Math.round((SHARED_INPUT * q.exemptSales) / sales);
  const allowed = q.inputTax - disallowed;

  const parts: { heads: [string, string, string]; rows: Row[] }[] = [
    {
      heads: ['Total Sales and Output Tax', 'A. Sales for the Quarter', 'B. Output Tax for the Quarter'],
      rows: [
        { item: '31', label: 'VATable Sales', a: q.vatableSales, b: q.outputTax, opens: ['A', 'B'] },
        { item: '32', label: 'Zero-Rated Sales', a: 0 },
        { item: '33', label: 'Exempt Sales', a: q.exemptSales, opens: ['A'] },
        { item: '34', label: 'Total Sales & Output Tax Due', a: sales, b: q.outputTax, total: true },
      ],
    },
    {
      heads: ['Current Transactions', 'A. Purchases', 'B. Input Tax'],
      rows: [
        { item: '44', label: 'Domestic Purchases', a: q.purchases, b: q.inputTax, opens: ['A', 'B'] },
        { item: '48', label: 'Domestic Purchases with No Input Tax', a: q.purchasesNoInput, opens: ['A'] },
        { item: '50', label: 'Total Current Purchases/Input Tax', a: q.purchases + q.purchasesNoInput, b: q.inputTax, total: true },
        { item: '53', label: 'Input Tax Attributable to VAT Exempt Sales', b: disallowed },
        { item: '60', label: 'Total Allowable Input Tax', b: allowed, total: true },
        { item: '61', label: 'Net VAT Payable/(Excess Input Tax)', b: q.outputTax - allowed, grand: true },
      ],
    },
  ];

  return (
    <section id="bir" aria-labelledby="bir-title" className="border-y border-rule bg-wash">
      <div className="wrap section-y grid grid-cols-1 gap-x-[clamp(3rem,6vw,6rem)] gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Headline id="bir-title" lines={['Thirteen BIR forms,', 'built from the books you already keep.']} />
          <Rise as="p" delay={160} className="lede mt-7 max-w-[32rem] text-ink-2">
            Pick a period and AppServ fills in the return, item by item. Ask about any figure and it opens the documents
            behind it. They always add up to it.
          </Rise>
          <Rise delay={240}>
            <dl className="mt-10 max-w-[34rem]">
              {INDEX.map(([group, forms]) => (
                <div key={group} className="grid grid-cols-[7.5rem_1fr] gap-4 border-t border-rule-2/70 py-3">
                  <dt className="text-[0.9375rem] text-ink-2">{group}</dt>
                  <dd className="flex flex-wrap gap-x-4 gap-y-1 font-[540] tracking-[-0.012em]">
                    {forms.map((form) => (
                      <span key={form} className={form === '2550Q' ? 'text-red' : undefined}>{form}</span>
                    ))}
                  </dd>
                </div>
              ))}
              <div className="grid grid-cols-[7.5rem_1fr] gap-4 border-y border-rule-2/70 py-3">
                <dt className="text-[0.9375rem] text-ink-2">DAT files</dt>
                <dd className="font-[540] tracking-[-0.012em]">SLS, SLP, SAWT and five more</dd>
              </div>
            </dl>
          </Rise>
        </div>

        <Rise y={40}>
          <div className="relative rounded-[3px] bg-white p-5 shadow-window sm:p-8 lg:p-7 xl:p-10">
            <div className="grid grid-cols-[auto_1fr] items-stretch border border-ink sm:grid-cols-[9.5rem_1fr]">
              <div className="border-r border-ink px-3 py-3 sm:px-4">
                <p className="text-[0.6875rem] leading-tight">BIR Form No.</p>
                <p className="text-[1.6rem] font-[720] leading-none tracking-[-0.04em] sm:text-[2rem]">2550Q</p>
                <p className="mt-1.5 text-[0.6875rem] leading-tight">April 2024 (ENCS)</p>
              </div>
              <div className="flex items-center px-4 py-3 sm:justify-center sm:text-center">
                <p className="text-[1.0625rem] font-[640] leading-[1.15] tracking-[-0.022em] sm:text-[1.35rem]">
                  Quarterly Value-Added Tax
                  <br />
                  (VAT) Return
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 border-x border-b border-ink text-[0.75rem] sm:text-[0.8125rem]">
              <p className="border-r border-ink px-3 py-2 sm:px-4"><span className="block text-ink-2">Registered name</span>Bituin Trading</p>
              <p className="px-3 py-2 sm:px-4"><span className="block text-ink-2">Quarter ended</span>31 December 2026</p>
            </div>

            <div className="figures mt-6 text-[0.8125rem] sm:text-[0.9375rem]" role="table" aria-label="Part IV, Details of VAT Computation">
              <p className="bg-ink px-3 py-1.5 text-[0.8125rem] font-[560] text-white">Part IV. Details of VAT Computation</p>
              {parts.map((part) => (
                <div key={part.heads[0]} role="rowgroup">
                  <div role="row" className="grid grid-cols-[1.6rem_1fr_6.4rem] items-end gap-x-2 border-b border-ink py-2 text-[0.6875rem] leading-tight text-ink-2 sm:grid-cols-[2.2rem_1fr_6.4rem_6.4rem] xl:grid-cols-[2.2rem_1fr_8.2rem_7.4rem] sm:gap-x-3 sm:text-[0.75rem]">
                    <span role="columnheader" className="col-span-2 font-[600] text-ink">{part.heads[0]}</span>
                    <span role="columnheader" className="hidden text-right sm:block">{part.heads[1]}</span>
                    <span role="columnheader" className="text-right"><span className="sm:hidden">A over B</span><span className="hidden sm:inline">{part.heads[2]}</span></span>
                  </div>
                  {part.rows.map((row) => {
                    const mine = open.startsWith(row.item);
                    const cell = (side: 'A' | 'B', value?: number) =>
                      value === undefined ? null : (
                        <Figure value={value} label={row.label} figure={row.opens?.includes(side) ? `${row.item}${side}` : undefined} open={open === `${row.item}${side}`} onOpen={setOpen} />
                      );
                    return (
                      <div key={row.item} className={clsx('border-b', row.total || row.grand ? 'border-ink/60' : 'border-rule')}>
                        <div role="row" className={clsx('grid grid-cols-[1.6rem_1fr_6.4rem] items-baseline gap-x-2 py-2 sm:grid-cols-[2.2rem_1fr_6.4rem_6.4rem] xl:grid-cols-[2.2rem_1fr_8.2rem_7.4rem] sm:gap-x-3', (row.total || row.grand) && 'font-[600]')}>
                          <span role="cell" className="text-ink-2">{row.item}</span>
                          <span role="cell" className="leading-snug">{row.label}</span>
                          <span role="cell" className="hidden text-right sm:block">{cell('A', row.a)}</span>
                          <span role="cell" className="text-right">
                            <span className="block sm:hidden">{cell('A', row.a)}</span>
                            <span className={clsx(row.grand && 'total-rule inline-block w-full', row.a !== undefined && row.b !== undefined && 'mt-1.5 block sm:mt-0')}>{cell('B', row.b)}</span>
                          </span>
                        </div>
                        {row.opens ? (
                          <div id={`docs-${row.item}`} className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: mine ? '1fr' : '0fr' }}>
                            <div className="overflow-hidden" inert={!mine}>
                              <Documents figure={mine ? open : `${row.item}${row.opens[0]}`} label={row.label} />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="mt-5 text-[0.8125rem] leading-relaxed text-ink-2">
              An extract with sample figures: rows without an amount are left out. In AppServ you see the full form, review
              it, and file it yourself.
            </p>
          </div>
        </Rise>
      </div>
    </section>
  );
}

function Documents({ figure, label }: { figure: string; label: string }) {
  const books = useBooks();
  const list = sourcesOf(figure, books);
  return (
    <div className="mb-3 bg-wash px-3 py-3 text-[0.75rem] sm:ml-[2.95rem] sm:px-4 sm:text-[0.8125rem]">
      <p className="mb-1.5 font-[600]">Documents behind {figure}, {label}</p>
      <ul>
        {list.map((doc) => (
          <li key={doc.document} className={clsx('grid grid-cols-[1fr_auto] gap-3 border-t border-rule py-1.5', doc.yours && 'text-red')}>
            <span className="min-w-0">
              <span className={clsx('block truncate sm:inline', doc.document.startsWith('ACC') && 'font-[540]')}>
                {doc.document.startsWith('ACC') ? doc.document : `${doc.doctype} ${doc.document}`}
              </span>
              <span className={clsx('sm:ml-3', doc.yours ? '' : 'text-ink-2')}>
                {doc.yours ? (
                  <>
                    <Star className="mr-1 inline size-2.5 -translate-y-px" />
                    rung up on this page
                  </>
                ) : (
                  doc.date
                )}
              </span>
            </span>
            <span>{amount(doc.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-ink/50 pt-1.5 font-[600]">
        <span>Total, same as item {figure}</span>
        <span className="total-rule !border-t-0">{amount(list.reduce((sum, doc) => sum + doc.amount, 0))}</span>
      </p>
    </div>
  );
}
