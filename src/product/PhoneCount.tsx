import { CheckIcon, ChevronLeftIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { itemOf } from './data';

const DONE = ['EGG-30', 'OIL-1L', 'RICE-25'];
const BARS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2];

/** A stock count on a phone: scan, count, and see the difference from the books. */
export function PhoneCount() {
  const coffee = itemOf('COF-30');
  const [counted, setCounted] = useState(coffee.on.DIV - 1);
  const gap = counted - coffee.on.DIV;
  const step = 'grid size-9 place-items-center rounded-lg border border-app-input bg-app-bg shadow-xs transition-colors hover:bg-app-muted active:scale-95';
  return (
    <div className="app w-[15rem] rounded-[2.4rem] bg-[#161618] p-[7px] shadow-[0_2px_4px_rgb(12_12_14/0.2),0_30px_50px_-18px_rgb(12_12_14/0.42)]">
      <div className="overflow-hidden rounded-[2rem] bg-app-bg pb-4 text-[0.8125rem]">
        <div className="flex h-9 items-center justify-between px-6 text-[0.6875rem] font-semibold">
          <span>10:42</span>
          <span aria-hidden className="h-[0.9rem] w-14 rounded-full bg-[#161618]" />
          <span aria-hidden className="h-2 w-4 rounded-[3px] border border-app-fg/80 p-px">
            <span className="block h-full w-2/3 rounded-[1px] bg-app-fg/80" />
          </span>
        </div>
        <div className="flex items-center gap-1 px-3 pb-2.5 pt-1">
          <ChevronLeftIcon aria-hidden className="size-4 text-app-dim" />
          <div>
            <p className="text-[0.9375rem] font-semibold leading-tight">Count stock</p>
            <p className="text-[0.6875rem] text-app-dim">Divisoria store · 4 of 14 lines</p>
          </div>
        </div>
        <div className="relative mx-3 grid h-24 place-items-center overflow-hidden rounded-xl bg-[linear-gradient(150deg,#efeff1,#dcdce0)]">
          <div className="flex h-14 -rotate-2 items-stretch gap-px rounded-[3px] bg-white px-3 py-2 shadow-sm">
            {BARS.map((width, index) => (
              <span key={index} className={index % 2 ? '' : 'bg-ink'} style={{ width: `${width * 1.5}px` }} />
            ))}
          </div>
          <span aria-hidden className="scan-line absolute inset-x-5 h-px bg-red shadow-[0_0_10px_2px_rgb(230_17_26/0.45)]" />
        </div>
        <div className="px-4 pt-3.5">
          <p className="font-medium">{coffee.name}</p>
          <div className="mt-2.5 flex items-center justify-between">
            <button type="button" aria-label="Count one less" className={step} onClick={() => setCounted((now) => Math.max(0, now - 1))}>
              <MinusIcon className="size-4" />
            </button>
            <span className="text-2xl font-semibold tracking-tight" aria-live="polite" aria-label={`${counted} counted`}>
              {counted}
            </span>
            <button type="button" aria-label="Count one more" className={step} onClick={() => setCounted((now) => now + 1)}>
              <PlusIcon className="size-4" />
            </button>
          </div>
          <div className="mt-2.5 flex justify-between text-xs">
            <span className="text-app-dim">On the books {coffee.on.DIV}</span>
            <span className={gap === 0 ? 'font-medium text-app-success' : 'font-medium text-app-danger'}>
              {gap === 0 ? 'Matches' : `Difference ${gap > 0 ? '+' : '\u2212'}${Math.abs(gap)}`}
            </span>
          </div>
        </div>
        <ul className="mt-3 border-t border-app-line px-4">
          {DONE.map((sku) => {
            const item = itemOf(sku);
            return (
              <li key={sku} className="flex items-center gap-2 border-b border-app-line/70 py-2 text-xs last:border-0">
                <CheckIcon aria-hidden className="size-3.5 text-app-success" strokeWidth={2.5} />
                <span className="flex-1 truncate">{item.tile.join(', ')}</span>
                <span className="font-medium">{item.on.DIV}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
