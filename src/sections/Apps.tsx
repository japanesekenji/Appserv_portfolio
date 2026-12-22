/** The nine apps, each with one small picture of its work. */
import clsx from 'clsx';
import { CheckIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { APPS, type AppId } from '@/content';
import { reveal } from '@/lib/reveal';
import { amount } from '@/lib/money';

/* Every picture is 11rem high and speaks the product's own visual language. */

/** A deal moves from order to paid while the cell is pointed at. */
function Pipeline() {
  const stages = [['Lead', 24], ['Quote', 11], ['Order', 7], ['Paid', 5]] as const;
  return (
    <div className="flex h-full items-end gap-2">
      {stages.map(([name, count], index) => (
        <div key={name} className="relative flex h-full flex-1 flex-col justify-end">
          <span className="mb-1.5 text-sm font-semibold">{count}</span>
          <div className="grow-up rounded-t-[5px] bg-app-muted" style={{ height: `${count * 4.4}%`, transitionDelay: `${index * 90}ms` }} />
          <span className="mt-2 border-t border-app-line pt-1.5 text-xs text-app-dim">{name}</span>
          {index === 2 ? (
            <div className="absolute inset-x-[-0.6rem] bottom-[1.9rem] z-10 rounded-lg border border-app-line bg-app-bg px-2 py-1.5 shadow-md transition-transform duration-700 ease-out group-hover/cell:translate-x-[calc(100%-0.7rem)] group-hover/cell:-translate-y-1.5">
              <p className="truncate text-[0.6875rem] font-medium">Rosal Mart</p>
              <p className="text-[0.6875rem] text-app-dim">₱84,250</p>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function CashCount() {
  const rows = [[1000, 12], [500, 9], [100, 23], [20, 14]] as const;
  const total = rows.reduce((sum, [value, count]) => sum + value * count, 0) * 100;
  return (
    <div className="flex h-full flex-col justify-end text-[0.8125rem]">
      {rows.map(([value, count]) => (
        <div key={value} className="grid grid-cols-[1fr_2.5rem_5.5rem] items-center border-b border-app-line/80 py-[0.3rem]">
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-3 w-5 rounded-[2px] border border-app-input bg-app-canvas" />₱{value.toLocaleString('en-PH')}
          </span>
          <span className="text-right text-app-dim">×{count}</span>
          <span className="text-right">{amount(value * count * 100)}</span>
        </div>
      ))}
      <div className="flex items-center justify-between pt-2 font-semibold">
        <span>Counted</span>
        <span>{amount(total)}</span>
      </div>
      <div className="flex items-center justify-between pt-0.5 text-app-success">
        <span className="flex items-center gap-1.5">
          <CheckIcon className="size-3.5" strokeWidth={2.5} aria-hidden /> Matches the drawer
        </span>
        <span>0.00</span>
      </div>
    </div>
  );
}

function Plan() {
  const tasks = [['Survey', 0, 26], ['Shelving', 18, 38], ['Wiring', 42, 30], ['Handover', 74, 26]] as const;
  return (
    <div className="relative flex h-full flex-col justify-end">
      <div className="relative flex flex-1 flex-col justify-around border-b border-app-line pb-1">
        {[0, 25, 50, 75].map((x) => (
          <span key={x} aria-hidden className="absolute bottom-0 top-0 w-px bg-app-line/70" style={{ left: `${x}%` }} />
        ))}
        {tasks.map(([name, start, length], index) => (
          <div key={name} className="relative h-7">
            <div
              className={clsx('grow-right absolute inset-y-0 flex items-center rounded-md px-1.5 text-[0.6875rem] font-medium', index < 2 ? 'bg-app-primary text-white' : index === 2 ? 'bg-app-grey' : 'bg-app-muted text-app-dim')}
              style={{ left: `${start}%`, width: `${length}%`, transitionDelay: `${index * 110}ms` }}
            >
              <span className="truncate">{name}</span>
            </div>
          </div>
        ))}
        <span aria-hidden className="absolute -bottom-px -top-1 w-px bg-red transition-[left] duration-1000 ease-out group-hover/cell:!left-[66%]" style={{ left: '56%' }}>
          <Star className="absolute -left-[5px] -top-1.5 size-[11px] text-red" />
        </span>
      </div>
      <div className="flex pt-1.5 text-xs text-app-dim">
        {['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'].map((week) => <span key={week} className="flex-1">{week}</span>)}
      </div>
    </div>
  );
}

function Match() {
  const rows = [['Rice', 40, 40, 40], ['Sugar', 20, 18, 20], ['Coffee', 60, 60, 60]] as const;
  return (
    <div className="flex h-full flex-col justify-end text-[0.8125rem]">
      <div className="grid grid-cols-[1.3fr_1fr_1fr_1fr] pb-1.5 text-xs text-app-dim">
        <span>Item</span>
        {['Ordered', 'Received', 'Billed'].map((head) => <span key={head} className="text-right">{head}</span>)}
      </div>
      {rows.map(([item, ordered, received, billed]) => {
        const off = received !== billed;
        return (
          <div key={item} className="grid grid-cols-[1.3fr_1fr_1fr_1fr] border-t border-app-line/80 py-[0.42rem]">
            <span className="font-medium">{item}</span>
            <span className="text-right">{ordered}</span>
            <span className={clsx('text-right', off && 'font-semibold')}>{received}</span>
            <span className={clsx('text-right', off && 'font-semibold text-red')}>{billed}</span>
          </div>
        );
      })}
      <p className="mt-1.5 rounded-md bg-app-warning-soft px-2.5 py-1.5 text-xs text-app-warning ring-1 ring-inset ring-app-warning-line">Sugar: 2 billed but not received</p>
    </div>
  );
}

function Bins() {
  const levels = [3, 2, 4, 4, 1, 3, 2, 4, 2, 4, 3, 1, 4, 3, 4, 2, 4, 3, 0, 4, 2, 4, 3, 3, 1, 4, 2, 3, 4, 4, 2, 3];
  const shade = ['bg-red', 'bg-[#ececee]', 'bg-[#d3d3d7]', 'bg-[#a5a5ab]', 'bg-[#4b4b50]'];
  return (
    <div className="flex h-full flex-col justify-end">
      <div className="grid grid-cols-8 gap-1">
        {levels.map((level, index) => (
          <span
            key={index}
            aria-hidden
            style={{ transitionDelay: `${(index % 8) * 28 + Math.floor(index / 8) * 40}ms` }}
            className={clsx('pop aspect-[1.35] rounded-[4px]', shade[level])}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-app-dim">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-[2px] bg-red" /> C-03 is empty
        </span>
        <span>Aisles A to D</span>
      </div>
    </div>
  );
}

function Recipe() {
  const parts = [['Rice, 25 kg sack', '0.2'], ['Printed bag, 5 kg', '1'], ['Label', '1']] as const;
  return (
    <div className="flex h-full items-center gap-0 text-[0.8125rem]">
      <div className="flex flex-1 flex-col gap-2">
        {parts.map(([name, need]) => (
          <div key={name} className="flex h-9 items-center justify-between gap-2 rounded-lg border border-app-line bg-app-bg px-2.5 shadow-xs">
            <span className="truncate">{name}</span>
            <span className="text-app-dim">{need}</span>
          </div>
        ))}
      </div>
      <svg aria-hidden viewBox="0 0 44 124" preserveAspectRatio="none" className="h-[7.75rem] w-9 shrink-0 text-app-dim" fill="none" stroke="currentColor">
        {[18, 62, 106].map((y, index) => (
          <path key={y} className="draw" pathLength="1" style={{ transitionDelay: `${200 + index * 120}ms` }} d={`M0 ${y}C24 ${y} 20 62 44 62`} />
        ))}
      </svg>
      <div className="w-[36%] rounded-lg bg-app-primary px-3 py-3 text-white shadow-md transition-transform duration-500 ease-out group-hover/cell:translate-x-1">
        <p className="text-xs text-white/65">Makes</p>
        <p className="font-medium leading-snug">Rice, <span className="whitespace-nowrap">5 kg bag</span></p>
      </div>
    </div>
  );
}

function TAccount() {
  const debit = [['Invoice 006409', 8_425_000], ['Invoice 006411', 2_168_000]] as const;
  const credit = [['Payment 00174', 8_425_000]] as const;
  return (
    <div className="flex h-full flex-col justify-end text-[0.8125rem]">
      <p className="border-b-[1.5px] border-app-fg pb-1.5 text-center font-semibold">Accounts Receivable</p>
      <div className="grid grid-cols-2 lg:max-xl:text-xs">
        <div className="border-r-[1.5px] border-app-fg pb-4 pr-3 pt-2">
          {debit.map(([name, value]) => (
            <p key={name} className="flex justify-between gap-2 py-0.5"><span className="truncate text-app-dim">{name.replace('Invoice ', '')}</span>{amount(value)}</p>
          ))}
        </div>
        <div className="pb-4 pl-3 pt-2">
          {credit.map(([name, value]) => (
            <p key={name} className="flex justify-between gap-2 py-0.5"><span className="truncate text-app-dim"><span className="lg:max-xl:hidden">PAY </span>{name.replace('Payment ', '')}</span>{amount(value)}</p>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2">
        <p className="flex justify-between gap-2 pr-3 font-semibold"><span>Balance</span><span className="total-rule">{amount(2_168_000)}</span></p>
      </div>
    </div>
  );
}

function Depreciation() {
  const cost = 980_000;
  const w = 280;
  const h = 128;
  const step = w / 8;
  const y = (value: number) => h - (value / cost) * (h - 14);
  let path = `M0 ${y(cost)}`;
  for (let year = 1; year <= 8; year++) path += `H${year * step}V${y(cost - (cost / 8) * year)}`;
  return (
    <div className="flex h-full flex-col justify-end text-xs">
      <div className="relative">
        <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" fill="none">
          <path d={`${path}H0Z`} className="fill-app-muted" />
          <path d={path} className="draw stroke-app-fg" pathLength="1" strokeWidth="1.25" />
          <line x1="0" x2={w} y1={h} y2={h} className="stroke-app-line" vectorEffect="non-scaling-stroke" />
        </svg>
        <Star className="absolute size-4 -translate-x-1/2 -translate-y-1/2 text-red transition-transform duration-700 ease-out group-hover/cell:rotate-180" style={{ left: `${(3 / 8) * 100}%`, top: `${(y(612_500) / h) * 100}%` }} />
        <p className="absolute right-0 top-0 text-right">
          <span className="block text-app-dim">Delivery van, today</span>
          <span className="block text-[0.9375rem] font-semibold">₱612,500.00</span>
        </p>
      </div>
      <div className="flex justify-between pt-1.5 text-app-dim">
        <span>2024</span>
        <span>2031</span>
      </div>
    </div>
  );
}

function Payslip() {
  const rows = [['Basic pay', 2_800_000], ['SSS', -140_000], ['PhilHealth', -70_000], ['Pag-IBIG', -20_000], ['Withholding tax', -73_005]] as const;
  const net = rows.reduce((sum, [, value]) => sum + value, 0);
  return (
    <div className="flex h-full flex-col justify-end text-[0.8125rem]">
      {rows.map(([name, value]) => (
        <p key={name} className="flex justify-between py-[0.16rem]">
          <span className="text-app-dim">{name}</span>
          <span>{value < 0 ? `(${amount(-value)})` : amount(value)}</span>
        </p>
      ))}
      <p className="mt-1.5 flex items-center justify-between font-semibold">
        <span>Net pay</span>
        <span className="total-rule min-w-24 py-0.5 text-right">{amount(net)}</span>
      </p>
    </div>
  );
}

const PICTURES: Record<AppId, ReactNode> = {
  selling: <Pipeline />,
  pos: <CashCount />,
  projects: <Plan />,
  buying: <Match />,
  stock: <Bins />,
  manufacturing: <Recipe />,
  accounting: <TAccount />,
  assets: <Depreciation />,
  payroll: <Payslip />,
};

export function Apps() {
  return (
    <section id="apps" aria-labelledby="apps-title" className="section-y">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <Headline id="apps-title" lines={['Nine apps.', 'No gaps between them.']} />
          <Rise as="p" delay={160} className="lede max-w-[34rem] text-ink-2 lg:pb-1">
            Every app works on the same items, customers and accounts. Nobody types a figure twice, and nobody argues about
            whose copy is right.
          </Rise>
        </div>
        <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid grid-cols-1 border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-3">
          {APPS.map((app, index) => (
            <li
              key={app.id}
              id={`app-${app.id}`}
              ref={reveal}
              data-reveal=""
              style={{ '--d': `${(index % 3) * 90}ms` } as React.CSSProperties}
              className="border-b border-r border-rule bg-paper target:z-10 sm:last:col-span-2 lg:last:col-span-1"
            >
              <div className="group/cell relative flex h-full flex-col p-6 transition-[box-shadow,transform] duration-500 ease-out hover:z-10 hover:-translate-y-1 hover:shadow-lift sm:p-7">
                <div className="app h-44">{PICTURES[app.id]}</div>
                <h3 className="title mt-8">{app.name}</h3>
                <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">{app.line}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
