/** Two amounts per month as paired bars, with 12, 6 and 3 month views: the product's home chart. */
import clsx from 'clsx';
import { useState } from 'react';

import { peso } from '@/lib/money';

import { type Month, MONTHS } from './data';
import { Segmented } from './kit';

type Key = 'stockIn' | 'stockOut' | 'sales' | 'purchases';

export interface FlowLabels {
  first: string;
  second: string;
  net: string;
  short: [string, string];
  caption: string;
}

const VIEWS = [
  { value: '12', label: '12 months' },
  { value: '6', label: '6 months' },
  { value: '3', label: '3 months' },
] as const;

function Legend({ swatch, label, value, className }: { swatch?: string; label: string; value: string; className?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-[0.8125rem] text-app-dim">
        {swatch ? <span aria-hidden className={clsx('size-2.5 rounded-[3px]', swatch)} /> : null}
        {label}
      </span>
      <span className={clsx('text-base font-semibold @2xl/window:text-xl', className)}>{value}</span>
    </div>
  );
}

export function FlowChart({ first, second, labels, tall = 'h-36 @2xl/window:h-44' }: { first: Key; second: Key; labels: FlowLabels; tall?: string }) {
  const [view, setView] = useState<'12' | '6' | '3'>('6');
  const [at, setAt] = useState<string | null>(null);
  const months = MONTHS.slice(-Number(view));
  const sum = (key: Key) => months.reduce((total, month) => total + month[key], 0);
  const net = sum(first) - sum(second);
  const largest = Math.max(...months.flatMap((month) => [month[first], month[second]]));
  const height = (value: number) => `${(value / largest) * 100}%`;
  const bar = 'w-[34%] max-w-[22px] rounded-t-[5px] transition-[height,opacity] duration-700 ease-out';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-x-7 gap-y-3">
          <Legend swatch="bg-app-green" label={labels.first} value={peso(sum(first))} />
          <Legend swatch="bg-app-grey" label={labels.second} value={peso(sum(second))} />
          <div className="hidden @2xl/window:block">
            <Legend label={labels.net} value={`${net > 0 ? '+' : ''}${peso(net)}`} className={net < 0 ? 'text-app-danger' : 'text-app-success'} />
          </div>
        </div>
        <Segmented label={`Period of ${labels.caption}`} value={view} onChange={setView} options={[...VIEWS]} />
      </div>
      <div aria-hidden onPointerLeave={() => setAt(null)}>
        <div className={clsx('flex items-end border-b border-app-line', tall)}>
          {months.map((month, index) => (
            <div
              key={month.month}
              onPointerEnter={() => setAt(month.month)}
              onPointerDown={() => setAt(month.month)}
              className="relative flex h-full min-w-0 flex-1 items-end justify-center gap-1"
            >
              <div className={clsx(bar, 'bg-app-green', at && at !== month.month && 'opacity-40')} style={{ height: height(month[first]) }} />
              <div className={clsx(bar, 'bg-app-grey', at && at !== month.month && 'opacity-50')} style={{ height: height(month[second]) }} />
              {at === month.month ? <Tip month={month} first={first} second={second} labels={labels} edge={index === 0 ? 'left' : index === months.length - 1 ? 'right' : 'middle'} /> : null}
            </div>
          ))}
        </div>
        <div className="mt-2 flex">
          {months.map((month) => (
            <span key={month.month} className={clsx('min-w-0 flex-1 truncate text-center text-xs transition-colors', at === month.month ? 'text-app-fg' : 'text-app-dim')}>
              {month.month}
            </span>
          ))}
        </div>
      </div>
      <div className="sr-only">
        <table>
          <caption>{labels.caption}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">{labels.first}</th>
              <th scope="col">{labels.second}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.month}>
                <th scope="row">{month.long}</th>
                <td>{peso(month[first])}</td>
                <td>{peso(month[second])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Tip({ month, first, second, labels, edge }: { month: Month; first: Key; second: Key; labels: FlowLabels; edge: 'left' | 'middle' | 'right' }) {
  return (
    <div
      className={clsx(
        'pointer-events-none absolute top-0 z-10 w-max rounded-lg border border-app-line bg-app-bg px-3 py-2 text-xs shadow-md',
        edge === 'left' ? 'left-1' : edge === 'right' ? 'right-1' : 'left-1/2 -translate-x-1/2'
      )}
    >
      <p className="mb-1 font-medium">{month.long}</p>
      {([['bg-app-green', labels.short[0], month[first]], ['bg-app-grey', labels.short[1], month[second]]] as const).map(([swatch, name, value]) => (
        <p key={name} className="flex items-center gap-2">
          <span className={clsx('size-2 rounded-[2px]', swatch)} />
          <span className="text-app-dim">{name}</span>
          <span className="ml-auto pl-4 font-medium">{peso(value)}</span>
        </p>
      ))}
    </div>
  );
}
