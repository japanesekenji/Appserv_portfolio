import clsx from 'clsx';
import { SearchIcon } from 'lucide-react';
import { useId, useState } from 'react';

import { peso, qty } from '@/lib/money';

import { type Item, ITEMS, type WarehouseCode, WAREHOUSES } from '../data';
import { Badge, FakeButton, PageHeader, Segmented, TD, TH, THEAD, TROW } from '../kit';

type Where = 'ALL' | WarehouseCode;
const CODES = WAREHOUSES.map((warehouse) => warehouse.code);

/** Working search and warehouse filter over the sample items. */
export function Stock() {
  const [where, setWhere] = useState<Where>('ALL');
  const [text, setText] = useState('');
  const id = useId();
  const codes = where === 'ALL' ? CODES : [where];
  const sum = (item: Item, key: 'on' | 'reserved') => codes.reduce((total, code) => total + item[key][code], 0);
  const low = (item: Item) => codes.some((code) => item.on[code] <= item.reorder[code]);
  const needle = text.trim().toLowerCase();
  const rows = ITEMS.filter((item) => `${item.sku} ${item.name}`.toLowerCase().includes(needle));
  const value = rows.reduce((total, item) => total + sum(item, 'on') * item.cost, 0);

  return (
    <div className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Stock balance" description="What is on hand, promised and free to sell, in every warehouse">
        <FakeButton>Export</FakeButton>
        <FakeButton primary>Receive stock</FakeButton>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full @2xl/window:w-64">
          <label htmlFor={id} className="sr-only">Find an item</label>
          <SearchIcon aria-hidden className="absolute left-3 top-2.5 size-4 text-app-dim" />
          <input
            id={id}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Find an item"
            autoComplete="off"
            className="h-9 w-full rounded-md border border-app-input bg-app-bg pl-9 pr-3 text-sm shadow-xs outline-none placeholder:text-app-dim focus-visible:border-app-dim focus-visible:ring-[3px] focus-visible:ring-app-line"
          />
        </div>
        <Segmented
          label="Warehouse"
          value={where}
          onChange={setWhere}
          options={[
            { value: 'ALL', label: 'All warehouses' },
            { value: 'MAIN', label: 'Valenzuela' },
            { value: 'CEB', label: 'Cebu' },
            { value: 'DIV', label: 'Divisoria' },
          ]}
        />
      </div>
      <div className="overflow-hidden rounded-xl border border-app-line bg-app-bg shadow-xs">
        <table className="w-full text-sm">
          <thead className="border-b border-app-line bg-app-canvas">
            <tr>
              <th scope="col" className={clsx(TH, 'pl-4 @2xl/window:pl-6')}>Item</th>
              <th scope="col" className={clsx(TH, 'hidden @3xl/window:table-cell')}>Unit</th>
              <th scope="col" className={clsx(TH, '!text-right')}>On hand</th>
              <th scope="col" className={clsx(TH, 'hidden !text-right @3xl/window:table-cell')}>Reserved</th>
              <th scope="col" className={clsx(TH, 'hidden !text-right @2xl/window:table-cell')}>Available</th>
              <th scope="col" className={clsx(TH, 'pr-4 !text-right @2xl/window:pr-6')}>Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.sku} className={TROW}>
                <td className={clsx(TD, 'w-full max-w-0 pl-4 @2xl/window:w-auto @2xl/window:max-w-none @2xl/window:pl-6')}>
                  <span className="flex items-center gap-3">
                    <span className="hidden w-[4.75rem] font-mono text-xs text-app-dim @4xl/window:inline">{item.sku}</span>
                    <span className="truncate font-medium">{item.name}</span>
                    {low(item) ? <span className="hidden @2xl/window:inline"><Badge tone="pending">Reorder</Badge></span> : null}
                  </span>
                </td>
                <td className={clsx(TD, 'hidden text-app-dim @3xl/window:table-cell')}>{item.unit}</td>
                <td className={clsx(TD, 'text-right')}>{qty(sum(item, 'on'))}</td>
                <td className={clsx(TD, 'hidden text-right text-app-dim @3xl/window:table-cell')}>{qty(sum(item, 'reserved'))}</td>
                <td className={clsx(TD, 'hidden text-right font-medium @2xl/window:table-cell')}>{qty(sum(item, 'on') - sum(item, 'reserved'))}</td>
                <td className={clsx(TD, 'pr-4 text-right @2xl/window:pr-6')}>{peso(sum(item, 'on') * item.cost)}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-app-dim">No item matches “{text}”.</td>
              </tr>
            ) : null}
          </tbody>
          <tfoot className={clsx(THEAD, 'font-medium')}>
            <tr>
              <td className="px-4 py-3 @2xl/window:px-6" aria-live="polite">
                {rows.length} of 248 items
              </td>
              <td colSpan={5} className="px-4 py-3 text-right @2xl/window:px-6">{peso(value)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
