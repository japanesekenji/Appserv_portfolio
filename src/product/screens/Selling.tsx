import clsx from 'clsx';
import { useState } from 'react';

import { peso } from '@/lib/money';

import { Badge, type BadgeTone, FakeButton, Linkish, PageHeader, Segmented, Stat, StatStrip, TD, TH, TROW } from '../kit';

interface Order {
  number: string;
  customer: string;
  date: string;
  total: number;
  delivered: number;
  billed: number;
}
const ORDERS: Order[] = [
  { number: 'SAL-ORD-2026-00231', customer: 'Rosal Mini Mart', date: '18 Dec', total: 8_425_000, delivered: 0, billed: 0 },
  { number: 'SAL-ORD-2026-00230', customer: 'Habagat Canteen', date: '18 Dec', total: 2_168_000, delivered: 100, billed: 0 },
  { number: 'SAL-ORD-2026-00229', customer: 'Dalisay Grocery', date: '17 Dec', total: 13_610_000, delivered: 60, billed: 60 },
  { number: 'SAL-ORD-2026-00228', customer: 'Amihan Food Stalls', date: '17 Dec', total: 4_795_000, delivered: 100, billed: 100 },
  { number: 'SAL-ORD-2026-00227', customer: 'Silangan Store', date: '16 Dec', total: 6_240_000, delivered: 100, billed: 50 },
  { number: 'SAL-ORD-2026-00226', customer: 'Bukang Liwayway Bakery', date: '16 Dec', total: 9_880_000, delivered: 100, billed: 100 },
  { number: 'SAL-ORD-2026-00225', customer: 'Rosal Mini Mart', date: '15 Dec', total: 3_352_000, delivered: 100, billed: 100 },
];

type Status = 'To deliver and bill' | 'To bill' | 'Completed';
const statusOf = (order: Order): Status =>
  order.delivered < 100 ? 'To deliver and bill' : order.billed < 100 ? 'To bill' : 'Completed';
const TONE: Record<Status, BadgeTone> = { 'To deliver and bill': 'pending', 'To bill': 'pending', Completed: 'submitted' };

function Share({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-app-muted">
        <span className="block h-full rounded-full bg-app-green" style={{ width: `${value}%` }} />
      </span>
      <span className="w-9 text-right text-[0.8125rem] text-app-dim">{value}%</span>
    </span>
  );
}

export function Selling() {
  const [filter, setFilter] = useState<'All' | Status>('All');
  const rows = ORDERS.filter((order) => filter === 'All' || statusOf(order) === filter);
  const left = (key: 'delivered' | 'billed') => ORDERS.reduce((sum, order) => sum + (order.total * (100 - order[key])) / 100, 0);
  return (
    <div className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Sales orders" description="What was ordered, delivered and billed, on one line">
        <FakeButton>Export</FakeButton>
        <FakeButton primary>New sales order</FakeButton>
      </PageHeader>
      <StatStrip>
        <Stat label="Orders this week" value={peso(ORDERS.reduce((sum, order) => sum + order.total, 0))} note={`${ORDERS.length} orders`} />
        <Stat label="Still to deliver" value={peso(left('delivered'))} note="2 orders" />
        <Stat label="Still to bill" value={peso(left('billed'))} note="4 orders" />
      </StatStrip>
      <Segmented
        label="Status"
        value={filter}
        onChange={setFilter}
        options={(['All', 'To deliver and bill', 'To bill', 'Completed'] as const).map((value) => ({ value, label: value }))}
      />
      <div className="overflow-hidden rounded-xl border border-app-line bg-app-bg shadow-xs">
        <table className="w-full text-sm">
          <thead className="border-b border-app-line bg-app-canvas">
            <tr>
              <th scope="col" className={clsx(TH, 'pl-4 @2xl/window:pl-6')}>Customer</th>
              <th scope="col" className={clsx(TH, 'hidden @3xl/window:table-cell')}>Order</th>
              <th scope="col" className={clsx(TH, 'hidden @4xl/window:table-cell')}>Date</th>
              <th scope="col" className={clsx(TH, 'hidden @2xl/window:table-cell')}>Status</th>
              <th scope="col" className={clsx(TH, 'hidden @4xl/window:table-cell')}>Delivered</th>
              <th scope="col" className={clsx(TH, 'hidden @4xl/window:table-cell')}>Billed</th>
              <th scope="col" className={clsx(TH, 'pr-4 !text-right @2xl/window:pr-6')}>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr key={order.number} className={TROW}>
                <td className={clsx(TD, 'pl-4 font-medium @2xl/window:pl-6')}>{order.customer}</td>
                <td className={clsx(TD, 'hidden @3xl/window:table-cell')}><Linkish>{order.number}</Linkish></td>
                <td className={clsx(TD, 'hidden text-app-dim @4xl/window:table-cell')}>{order.date}</td>
                <td className={clsx(TD, 'hidden @2xl/window:table-cell')}><Badge tone={TONE[statusOf(order)]}>{statusOf(order)}</Badge></td>
                <td className={clsx(TD, 'hidden @4xl/window:table-cell')}><Share value={order.delivered} /></td>
                <td className={clsx(TD, 'hidden @4xl/window:table-cell')}><Share value={order.billed} /></td>
                <td className={clsx(TD, 'pr-4 text-right @2xl/window:pr-6')}>{peso(order.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
