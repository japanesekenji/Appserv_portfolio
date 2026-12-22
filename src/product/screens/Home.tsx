import clsx from 'clsx';
import { ArrowUpRightIcon, ChevronRightIcon } from 'lucide-react';

import { peso } from '@/lib/money';

import { COMPANY, STOCK_VALUE, TODAY, WAREHOUSES } from '../data';
import { FlowChart } from '../FlowChart';
import { Badge, type BadgeTone, Card, FakeButton, Linkish, PageHeader, Pill, Stat, StatStrip, TD, TH, THEAD, TROW } from '../kit';

const ATTENTION = [
  { dot: 'bg-app-danger', title: '6 items to reorder', detail: 'Coffee, Sugar and 4 more' },
  { dot: 'bg-[oklch(0.7_0.16_65)]', title: '1 count waiting for approval', detail: 'Divisoria store, 14 lines' },
  { dot: 'bg-app-dim', title: '2 draft receipts to submit', detail: 'MAT-STE-2026-00412 and 1 more' },
];

const DOCUMENTS: [string, string, string, number, string, BadgeTone, number][] = [
  ['18 Dec 2026', 'MAT-STE-2026-00412', 'Material receipt', 8, 'Draft', 'draft', 9_640_000],
  ['18 Dec 2026', 'MAT-STE-2026-00411', 'Repack', 2, 'Submitted', 'submitted', 1_225_000],
  ['17 Dec 2026', 'MAT-RECO-2026-00038', 'Stock reconciliation', 14, 'Pending approval', 'pending', 118_000],
  ['17 Dec 2026', 'MAT-STE-2026-00410', 'Material transfer', 5, 'Submitted', 'submitted', 4_832_000],
  ['16 Dec 2026', 'MAT-STE-2026-00409', 'Material receipt', 11, 'Draft', 'draft', 15_890_000],
];

export function Home() {
  return (
    <div className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Good day, Maria" description={`${COMPANY} · figures as of ${TODAY}`}>
        <FakeButton>Issue stock</FakeButton>
        <FakeButton>Transfer stock</FakeButton>
        <FakeButton primary>Receive stock</FakeButton>
      </PageHeader>
      <StatStrip>
        <Stat paired label="Stock value" value={peso(STOCK_VALUE)} note={<><span className="@2xl/window:hidden">+1.24% since 30 Nov</span><span className="hidden @2xl/window:inline">Since 30 Nov 2026</span></>}>
          <span className="hidden @2xl/window:inline-flex">
            <Pill tone="success">
              <ArrowUpRightIcon className="size-3" aria-hidden />
              1.24%
            </Pill>
          </span>
        </Stat>
        <Stat paired label="Low stock" value="6" note="At or below reorder level" />
        <Stat paired label="Waiting on you" value="3" note="2 drafts · 1 count to approve" />
        <Stat paired label="Active items" value="248" note="In 3 warehouses" />
      </StatStrip>
      <div className="grid gap-4 @2xl/window:gap-6 @4xl/window:grid-cols-[1.9fr_1fr]">
        <Card title="Stock in and out" description="Value received and issued each month">
          <FlowChart
            first="stockIn"
            second="stockOut"
            labels={{ first: 'Stock in', second: 'Stock out', net: 'Net change', short: ['in', 'out'], caption: 'Stock in and out by month' }}
          />
        </Card>
        <Card title="Needs attention" action={<span className="text-[0.8125rem] text-app-dim">3 items</span>}>
          <ul className="-mx-2.5 flex flex-col gap-0.5">
            {ATTENTION.map((row) => (
              <li key={row.title} className="flex items-start gap-3 rounded-[10px] px-2.5 py-3 transition-colors hover:bg-app-muted">
                <span aria-hidden className={clsx('mt-1.5 size-2 shrink-0 rounded-full', row.dot)} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{row.title}</span>
                  <span className="truncate text-[0.8125rem] text-app-dim">{row.detail}</span>
                </span>
                <ChevronRightIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-app-dim" />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid gap-4 @2xl/window:gap-6 @4xl/window:grid-cols-[1fr_1.9fr]">
        <Card title="Warehouses" description="Stock value by warehouse">
          <ul className="flex flex-col">
            {WAREHOUSES.map((warehouse) => (
              <li key={warehouse.code} className="flex items-center gap-3 border-b border-app-line/70 py-3 last:border-0">
                <span className="grid h-9 min-w-9 shrink-0 place-items-center rounded-[10px] bg-app-muted px-1.5 font-mono text-[0.6875rem] font-semibold">{warehouse.code}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{warehouse.name}</span>
                  <span className="block text-[0.8125rem] text-app-dim">{warehouse.items} items in stock</span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="text-sm font-medium">{peso(warehouse.value)}</span>
                  <span className="text-[0.8125rem] text-app-dim">{((warehouse.value / STOCK_VALUE) * 100).toFixed(1)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent documents" description="The latest stock entries, returns and counts" flush action={<span className="hidden text-sm @2xl/window:inline"><Linkish>All stock entries</Linkish></span>}>
          <div className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className={THEAD}>
                <tr>
                  <th scope="col" className={clsx(TH, 'pl-6')}>Date</th>
                  <th scope="col" className={TH}>Document</th>
                  <th scope="col" className={TH}>Type</th>
                  <th scope="col" className={TH}>Status</th>
                  <th scope="col" className={clsx(TH, 'pr-6 !text-right')}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {DOCUMENTS.map(([date, number, type, , status, tone, value]) => (
                  <tr key={number} className={TROW}>
                    <td className={clsx(TD, 'pl-6 text-app-dim')}>{date}</td>
                    <td className={TD}><Linkish>{number}</Linkish></td>
                    <td className={TD}>{type}</td>
                    <td className={TD}><Badge tone={tone}>{status}</Badge></td>
                    <td className={clsx(TD, 'pr-6 text-right')}>{peso(value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
