import { Star } from '@/components/Logo';
import { amount } from '@/lib/money';

import { type Sale, totalsOf } from './books';
import { itemOf } from './data';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'text-[1.15em] font-semibold' : ''}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** The thermal receipt a counter prints: the same invoice, 58 mm wide. */
export function Receipt({ sale, cash }: { sale: Sale; cash: number }) {
  const t = totalsOf(sale.lines);
  const cut = <div className="my-2 border-t border-dashed border-ink/35" />;
  return (
    <div className="[filter:drop-shadow(0_1px_1px_rgb(12_12_14/0.12))_drop-shadow(0_18px_24px_rgb(12_12_14/0.16))]">
      <div className="paper-cut w-[15.5rem] bg-white px-5 pb-8 pt-6 font-mono text-[0.6875rem] leading-[1.55] text-ink/85">
        <div className="text-center">
          <Star className="mx-auto mb-2 size-4 text-ink" />
          <p className="text-[1.15em] font-semibold tracking-tight">BITUIN TRADING</p>
          <p>Divisoria store, Manila</p>
          <p>VAT REG TIN 000-000-000-00000</p>
          <p className="mt-2 font-semibold">SALES INVOICE</p>
        </div>
        <div className="mt-2 flex justify-between">
          <span>No. {String(sale.serial).padStart(6, '0')}</span>
          <span>{sale.time}</span>
        </div>
        {cut}
        {sale.lines.map((line) => {
          const item = itemOf(line.sku);
          return (
            <div key={line.sku} className="flex justify-between gap-2">
              <span className="truncate">
                {line.qty} {item.tile[0]}, {item.tile[1]}
              </span>
              <span>{amount(item.price * line.qty)}</span>
            </div>
          );
        })}
        {cut}
        <Row strong label="TOTAL DUE" value={amount(t.total)} />
        <Row label="Cash" value={amount(cash)} />
        <Row label="Change" value={amount(cash - t.total)} />
        {cut}
        <Row label="VATable Sales" value={amount(t.vatable)} />
        <Row label="VAT Amount" value={amount(t.vat)} />
        <Row label="VAT-Exempt Sales" value={amount(t.exempt)} />
        <Row label="Zero-Rated Sales" value={amount(0)} />
        <p className="mt-3 text-center">Salamat po!</p>
      </div>
    </div>
  );
}
