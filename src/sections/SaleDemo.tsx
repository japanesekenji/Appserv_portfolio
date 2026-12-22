/**
 * The page's main demonstration: a working point of sale beside the four records a sale changes. The visitor rings
 * something up, a star leaves the button, and each book fills in as the star passes it. The sale is posted to the
 * shared books, so the BIR section further down includes it too.
 */
import clsx from 'clsx';
import { CheckIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { useOnScreen, useReducedMotion } from '@/lib/hooks';
import { amount, peso, qty } from '@/lib/money';
import { type Line, OPENING, post, type Sale, totalsOf } from '@/product/books';
import { itemOf } from '@/product/data';

const TILES = ['RICE-25', 'EGG-30', 'OIL-1L', 'SAR-155', 'COF-30', 'SOAP-4'];
/** What the demo rings up by itself the first time it is seen, one tap at a time. */
const SCRIPT = ['RICE-25', 'OIL-1L', 'OIL-1L', 'SAR-155', 'COF-30'];
const MOST = 20;

const add = (cart: Line[], sku: string, by = 1): Line[] => {
  const has = cart.find((line) => line.sku === sku);
  if (!has) return by > 0 ? [...cart, { sku, qty: by }] : cart;
  return cart
    .map((line) => (line.sku === sku ? { ...line, qty: Math.min(MOST, line.qty + by) } : line))
    .filter((line) => line.qty > 0);
};
/** The cash a customer would hand over: the next whole five hundred. */
const cashFor = (total: number) => Math.ceil(total / 50_000) * 50_000;

/* ------------------------------------------------------------------ the star and its thread */

interface Run {
  from: HTMLElement;
  stops: HTMLElement[];
  onStop: (index: number) => void;
  onEnd: () => void;
}

/** Draws a line from the button to the first book, then down the margin past each of the others. */
function useThread() {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const star = useRef<SVGGElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const run = useCallback(({ from, stops, onStop, onEnd }: Run) => {
    const path = line.current!;
    const head = star.current!;
    cancelAnimationFrame(frame.current);
    const box = root.current!.getBoundingClientRect();
    const button = from.getBoundingClientRect();
    const points = stops.map((stop) => {
      const r = stop.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    });
    const first = points[0]!;
    const last = points[points.length - 1]!;
    const right = button.right - box.left;
    const middle = button.top + button.height / 2 - box.top;
    const beside = first.x > right;
    const reach = first.x - right;
    const start = beside ? { x: right, y: middle } : { x: button.left + button.width / 2 - box.left, y: button.bottom - box.top };
    const curve = beside
      ? `C${start.x + reach * 0.72} ${start.y} ${first.x - reach * 0.55} ${first.y} ${first.x} ${first.y}`
      : `C${start.x} ${start.y + (first.y - start.y) * 0.62} ${first.x} ${first.y - (first.y - start.y) * 0.5} ${first.x} ${first.y}`;
    path.setAttribute('d', `M${start.x} ${start.y}${curve}V${last.y}`);
    const length = path.getTotalLength();
    const marks = points.map((point) => length - (last.y - point.y));
    const time = Math.min(2100, 720 + length * 0.82);
    const began = performance.now();
    let passed = 0;
    path.style.transition = 'none';
    path.style.opacity = '1';
    path.style.strokeDasharray = `${length}`;
    head.style.opacity = '1';

    const step = (now: number) => {
      const t = Math.min(1, (now - began) / time);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const at = eased * length;
      const point = path.getPointAtLength(at);
      path.style.strokeDashoffset = `${length - at}`;
      head.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${eased * 540}) scale(${9 + Math.sin(eased * Math.PI) * 3})`);
      while (passed < marks.length && at >= marks[passed]! - 0.5) onStop(passed++);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else {
        head.style.opacity = '0';
        path.style.transition = 'opacity 1.4s 0.5s';
        path.style.opacity = '0';
        onEnd();
      }
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  const thread = (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible text-red">
      <path ref={line} fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0" />
      <g ref={star} opacity="0" fill="currentColor" style={{ transition: 'opacity 0.3s' }}>
        <polygon points="0.026,-1 0.203,-0.193 1,0.025 0.193,0.203 -0.025,1 -0.203,0.192 -1,-0.025 -0.193,-0.203" />
      </g>
    </svg>
  );
  return { root, run, thread };
}

/* ------------------------------------------------------------------ the point of sale */

function Tile({ sku, count, pressed, onAdd }: { sku: string; count: number; pressed: boolean; onAdd: () => void }) {
  const item = itemOf(sku);
  const file = `/products/${sku.toLowerCase()}`;
  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add ${item.name}, ${peso(item.price)}`}
      className={clsx(
        'group/tile relative overflow-hidden rounded-[10px] border border-app-line bg-app-bg text-left transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-app-input hover:shadow-sm active:scale-[0.97]',
        pressed && 'scale-[0.965] !border-app-fg'
      )}
    >
      <picture className="block aspect-[5/4] overflow-hidden bg-[#edebe9]">
        <source type="image/avif" srcSet={`${file}.avif`} />
        <img src={`${file}.webp`} alt="" width={320} height={320} loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover/tile:scale-[1.06]" />
      </picture>
      <span className="block px-2.5 pb-2 pt-1.5">
        <span className="block truncate text-[0.8125rem] font-medium leading-tight">{item.tile[0]}</span>
        <span className="mt-0.5 flex items-baseline justify-between gap-1 text-[0.6875rem] sm:text-xs">
          <span className="hidden truncate text-app-dim @xs/window:inline">{item.size}</span>
          <span>{amount(item.price)}</span>
        </span>
      </span>
      <span
        aria-hidden
        className={clsx(
          'absolute right-2 top-2 grid h-6 min-w-6 place-items-center rounded-full bg-app-primary px-1.5 text-xs font-semibold text-white transition-[transform,opacity] duration-300 ease-out',
          count ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
        )}
      >
        {count || 1}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ the four books */

/** A figure that arrives in red ink and dries to black. */
function Ink({ children, live }: { children: string; live: boolean }) {
  return (
    <span key={children} className={clsx('inline-block', live && 'ink-in')}>
      {children}
    </span>
  );
}

function Book({ title, note, lit, stop, className, children }: { title: string; note: string; lit: boolean; stop: (element: HTMLElement | null) => void; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={clsx('relative grid content-start gap-x-8 gap-y-3 border-t border-rule py-5 pl-7 first:border-t-0 sm:grid-cols-[9.5rem_1fr] sm:pl-9 lg:grid-cols-1 xl:grid-cols-[9.5rem_1fr]', className)}>
      <span ref={stop} aria-hidden className="absolute -left-[8px] top-[1.68rem] grid size-4 place-items-center rounded-full bg-wash">
        <Star className={clsx('size-3 transition-[color,transform] duration-500 ease-out', lit ? 'rotate-90 scale-125 text-red' : 'text-rule-2')} />
      </span>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 sm:block lg:flex xl:block">
        <h3 className="text-[1rem] font-[560] tracking-[-0.014em]">{title}</h3>
        <p className="mt-0.5 text-[0.8438rem] leading-snug text-ink-2">{note}</p>
      </div>
      <div className="figures text-[0.9375rem]">{children}</div>
    </section>
  );
}

const Pair = ({ label, value, live }: { label: string; value: string; live: boolean }) => (
  <div className="flex justify-between gap-4 py-[3px]">
    <dt className="text-ink-2">{label}</dt>
    <dd><Ink live={live}>{value}</Ink></dd>
  </div>
);

function InvoiceBook({ sale }: { sale: Sale }) {
  const t = totalsOf(sale.lines);
  return (
    <dl>
      <Pair live={sale.live} label="VATable Sales" value={amount(t.vatable)} />
      <Pair live={sale.live} label="VAT Amount" value={amount(t.vat)} />
      <Pair live={sale.live} label="VAT-Exempt Sales" value={amount(t.exempt)} />
      <div className="mt-1.5 flex justify-between gap-4 font-[580]">
        <dt className="py-1">Total Amount Due</dt>
        <dd className="total-rule min-w-28 py-0.5 text-right"><Ink live={sale.live}>{peso(t.total)}</Ink></dd>
      </div>
    </dl>
  );
}

function StockBook({ sale }: { sale: Sale }) {
  const shown = sale.lines.slice(0, 3);
  const more = sale.lines.length - shown.length;
  return (
    <ul className="min-h-[7.4rem]">
      {shown.map((line) => {
        const left = sale.shelf[line.sku]!;
        const item = itemOf(line.sku);
        return (
          <li key={line.sku} className="grid grid-cols-[1fr_auto_6.5rem] gap-3 py-[3px]">
            <span className="truncate text-ink-2">{item.tile.join(', ')}</span>
            <span><Ink live={sale.live}>{`\u2212${line.qty}`}</Ink></span>
            <span className="text-right">
              <span className="text-note">{qty(left + line.qty)} to </span>
              <Ink live={sale.live}>{qty(left)}</Ink>
            </span>
          </li>
        );
      })}
      {more > 0 ? <li className="py-[3px] text-note">and {more} more {more === 1 ? 'item' : 'items'}</li> : null}
    </ul>
  );
}

function JournalBook({ sale }: { sale: Sale }) {
  const t = totalsOf(sale.lines);
  const rows: [string, number, number][] = [
    ['Cash on Hand', t.total, 0],
    ['Sales', 0, t.vatable + t.exempt],
    ['Output VAT', 0, t.vat],
    ['Cost of Goods Sold', t.cost, 0],
    ['Stock In Hand', 0, t.cost],
  ];
  const cell = 'w-[4.5rem] py-[3px] text-right font-normal min-[360px]:w-[5.6rem] sm:w-28';
  return (
    <table className="w-full">
      <thead className="text-[0.8125rem] text-note">
        <tr>
          <th scope="col" className="py-[3px] text-left font-normal">Account</th>
          <th scope="col" className={cell}>Debit</th>
          <th scope="col" className={cell}>Credit</th>
        </tr>
      </thead>
      <tbody>
        {rows.filter(([, debit, credit]) => debit || credit).map(([account, debit, credit]) => (
          <tr key={account}>
            <th scope="row" className={clsx('py-[3px] text-left font-normal text-ink-2', credit && 'pl-4')}>{account}</th>
            <td className={cell}>{debit ? <Ink live={sale.live}>{amount(debit)}</Ink> : null}</td>
            <td className={cell}>{credit ? <Ink live={sale.live}>{amount(credit)}</Ink> : null}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className="font-[580]">
        <tr>
          <th scope="row" className="pt-1.5 text-left font-[580]">Balanced</th>
          {[0, 1].map((side) => (
            <td key={side} className="pl-2 pt-1.5 text-right">
              <span className="total-rule block py-0.5"><Ink live={sale.live}>{amount(t.total + t.cost)}</Ink></span>
            </td>
          ))}
        </tr>
      </tfoot>
    </table>
  );
}

function ReturnBook({ sale }: { sale: Sale }) {
  const q = sale.quarter;
  const cell = 'w-[6.6rem] py-[3px] text-right font-normal sm:w-32';
  return (
    <table className="w-full">
      <thead className="text-[0.8125rem] text-note">
        <tr>
          <th scope="col" className="py-[3px] text-left font-normal">Item</th>
          <th scope="col" className={cell}>Sales</th>
          <th scope="col" className={cell}>Output tax</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" className="py-[3px] text-left font-normal text-ink-2">31 VATable</th>
          <td className={cell}><Ink live={sale.live}>{amount(q.vatableSales)}</Ink></td>
          <td className={cell}><Ink live={sale.live}>{amount(q.outputTax)}</Ink></td>
        </tr>
        <tr>
          <th scope="row" className="py-[3px] text-left font-normal text-ink-2">33 Exempt</th>
          <td className={cell}><Ink live={sale.live}>{amount(q.exemptSales)}</Ink></td>
          <td className={cell} />
        </tr>
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------------ the section */

export function SaleDemo() {
  const { root, run, thread } = useThread();
  const button = useRef<HTMLButtonElement>(null);
  const stops = useRef<(HTMLElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const touched = useRef(false);
  const still = useReducedMotion();
  const seen = useOnScreen(root, { once: true, margin: '0px 0px -38% 0px' });

  const [cart, setCart] = useState<Line[]>([]);
  const [pressed, setPressed] = useState('');
  const [phase, setPhase] = useState<'open' | 'posting' | 'done'>('open');
  /** The sale each book shows. They change one by one as the star passes. */
  const [shown, setShown] = useState<Sale[]>(() => [0, 1, 2, 3].map(() => OPENING[0]!));
  const [lit, setLit] = useState(0);
  const [sold, setSold] = useState<Sale | null>(null);

  const complete = useCallback(
    (lines: Line[]) => {
      if (!lines.length) return;
      const sale = post(lines);
      setSold(sale);
      setPhase('posting');
      setLit(0);
      const show = (index: number) => {
        setShown((now) => now.map((one, at) => (at === index ? sale : one)));
        setLit(index + 1);
      };
      const marks = stops.current.filter((stop) => stop !== null);
      if (still || !button.current || marks.length < 4) {
        [0, 1, 2, 3].forEach(show);
        setPhase('done');
        return;
      }
      run({ from: button.current, stops: marks, onStop: show, onEnd: () => setPhase('done') });
    },
    [run, still]
  );

  /** The first time the section is seen it rings up one sale by itself, unless the visitor gets there first. */
  useEffect(() => {
    if (!seen || touched.current) return;
    const list = timers.current;
    const later = (ms: number, act: () => void) => list.push(setTimeout(act, still ? 0 : ms));
    let lines: Line[] = [];
    SCRIPT.forEach((sku, index) => {
      later(700 + index * 340, () => {
        lines = add(lines, sku);
        setCart(lines);
        setPressed(sku);
      });
      later(700 + index * 340 + 190, () => setPressed(''));
    });
    later(700 + SCRIPT.length * 340 + 500, () => complete(lines));
    return () => list.splice(0).forEach(clearTimeout);
  }, [seen, still, complete]);

  function take() {
    touched.current = true;
    timers.current.splice(0).forEach(clearTimeout);
    setPressed('');
  }
  function change(sku: string, by: number) {
    take();
    if (phase === 'posting') return;
    if (phase === 'done') {
      setPhase('open');
      setCart(by > 0 ? add([], sku, by) : []);
      return;
    }
    setCart((now) => add(now, sku, by));
  }

  const t = totalsOf(cart);
  const count = (sku: string) => cart.find((line) => line.sku === sku)?.qty ?? 0;
  const [invoice, stock, journal, vat] = shown as [Sale, Sale, Sale, Sale];

  return (
    <section id="one-sale" aria-labelledby="one-sale-title" className="border-y border-rule bg-wash">
      <div className="wrap section-y">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <Headline id="one-sale-title" lines={['Ring up one sale.', 'Every book updates with it.']} />
          <Rise as="p" delay={160} className="lede max-w-[34rem] text-ink-2 lg:pb-1">
            Tap a few items and complete the sale. The invoice, the shelf count, the journal and the quarter’s VAT
            return change together, because they all read the same record.
          </Rise>
        </div>

        <div ref={root} className="relative mt-[clamp(2.5rem,5vw,4.5rem)] grid gap-x-[clamp(3.5rem,-3rem+11vw,8rem)] gap-y-12 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)]">
          {thread}
          <Rise y={36}>
            <div className="app @container/window rounded-2xl bg-app-bg shadow-window">
              <div className="flex items-center justify-between border-b border-app-line/70 px-5 py-3.5">
                <p className="text-[0.9375rem] font-semibold">Point of sale</p>
                <p className="flex items-center gap-2 text-[0.8125rem] text-app-dim">
                  <span aria-hidden className="size-1.5 rounded-full bg-app-green" />
                  Counter 1, shift open
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 p-4 sm:p-5">
                {TILES.map((sku) => (
                  <Tile key={sku} sku={sku} count={phase === 'done' ? 0 : count(sku)} pressed={pressed === sku} onAdd={() => change(sku, 1)} />
                ))}
              </div>
              <div className="px-5">
                <ul className="h-[8.6rem] overflow-y-auto border-t border-app-line/70 py-1.5 [scrollbar-width:thin]" aria-label="Cart">
                  {cart.length === 0 ? (
                    <li className="grid h-full place-items-center text-[0.8125rem] text-app-dim">The cart is empty. Tap an item to add it.</li>
                  ) : null}
                  {cart.map((line) => {
                    const item = itemOf(line.sku);
                    return (
                      <li key={line.sku} className="cart-line flex items-center gap-3 py-1 text-sm">
                        <span className="min-w-0 flex-1 truncate">{item.tile.join(', ')}</span>
                        <span className="flex items-center gap-1">
                          <button type="button" disabled={phase !== 'open'} onClick={() => change(line.sku, -1)} aria-label={`One less ${item.name}`} className="grid size-6 place-items-center rounded-md text-app-dim transition-colors hover:bg-app-muted hover:text-app-fg disabled:opacity-0">
                            <MinusIcon className="size-3.5" />
                          </button>
                          <span className="w-5 text-center font-medium">{line.qty}</span>
                          <button type="button" disabled={phase !== 'open'} onClick={() => change(line.sku, 1)} aria-label={`One more ${item.name}`} className="grid size-6 place-items-center rounded-md text-app-dim transition-colors hover:bg-app-muted hover:text-app-fg disabled:opacity-0">
                            <PlusIcon className="size-3.5" />
                          </button>
                        </span>
                        <span className="w-[4.75rem] text-right">{amount(item.price * line.qty)}</span>
                      </li>
                    );
                  })}
                </ul>
                <dl className="border-t border-app-line/70 py-3 text-sm">
                  <div className="flex justify-between py-0.5 text-app-dim"><dt>Net total</dt><dd>{peso(t.total - t.vat)}</dd></div>
                  <div className="flex justify-between py-0.5 text-app-dim"><dt>Taxes</dt><dd>{peso(t.vat)}</dd></div>
                  <div className="flex justify-between pt-1 text-lg font-semibold"><dt>Total</dt><dd>{peso(t.total)}</dd></div>
                </dl>
              </div>
              <div className="px-5 pb-5">
                <button
                  ref={button}
                  type="button"
                  disabled={phase === 'posting' || (phase === 'open' && cart.length === 0)}
                  onClick={() => {
                    take();
                    if (phase === 'done') {
                      setPhase('open');
                      setCart([]);
                    } else complete(cart);
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-app-primary text-[0.9375rem] font-medium text-white transition-[background-color,transform] duration-200 hover:bg-app-primary/90 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45"
                >
                  {phase === 'done' ? 'New sale' : phase === 'posting' ? 'Posting' : 'Complete sale'}
                </button>
                <p role="status" className={clsx('mt-3 flex h-5 items-center justify-center gap-1.5 text-[0.8125rem] transition-opacity duration-300', phase === 'open' ? 'text-app-dim' : 'text-app-success')}>
                  {phase !== 'open' && sold ? (
                    <>
                      <CheckIcon className="size-4" aria-hidden />
                      {`Invoice ${String(sold.serial).padStart(6, '0')} issued. Change ${peso(cashFor(totalsOf(sold.lines).total) - totalsOf(sold.lines).total)}`}
                    </>
                  ) : cart.length ? (
                    'Walk-in customer, paid in cash'
                  ) : (
                    'Your turn. Tap an item above.'
                  )}
                </p>
              </div>
            </div>
          </Rise>

          <div className="relative ml-2 lg:ml-0 lg:self-center">
            <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-red/25" />
            <Book title="Sales invoice" note={`No. ${String(invoice.serial).padStart(6, '0')}, ${invoice.time}`} lit={lit > 0} stop={(element) => void (stops.current[0] = element)}>
              <InvoiceBook sale={invoice} />
            </Book>
            <Book title="Stock ledger" note="Divisoria store" lit={lit > 1} stop={(element) => void (stops.current[1] = element)}>
              <StockBook sale={stock} />
            </Book>
            <Book className="sm:min-h-[16.4rem]" title="Journal entry" note={`From invoice ${String(journal.serial).padStart(6, '0')}`} lit={lit > 2} stop={(element) => void (stops.current[2] = element)}>
              <JournalBook sale={journal} />
            </Book>
            <Book title="BIR Form 2550Q" note="Fourth quarter 2026, so far" lit={lit > 3} stop={(element) => void (stops.current[3] = element)}>
              <ReturnBook sale={vat} />
            </Book>
          </div>
        </div>
      </div>
    </section>
  );
}
