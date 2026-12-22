import clsx from 'clsx';

import { peso } from '@/lib/money';

import { Badge, type BadgeTone, FakeButton, PageHeader, Stat, StatStrip, TD, TH, TROW } from '../kit';

const ROWS: [string, string, string, string, BadgeTone, string, number][] = [
  ['ACC-ASS-2024-00003', 'Delivery van, 1.5 t', 'R. Santos', 'In use', 'submitted', 'Preventive maintenance, 22 Dec', 61_250_000],
  ['ACC-ASS-2025-00011', 'Chest freezer, 500 L', 'Divisoria store', 'In use', 'submitted', 'Preventive maintenance, 9 Jan', 2_187_500],
  ['ACC-ASS-2023-00007', 'Platform scale, 300 kg', 'Main warehouse', 'Maintenance', 'pending', 'Calibration, 21 Dec', 1_462_000],
  ['ACC-ASS-2025-00014', 'Forklift, 2 t', 'Main warehouse', 'In use', 'submitted', 'Calibration, 14 Jan', 48_333_300],
  ['ACC-ASS-2026-00002', 'POS terminal, counter 1', 'Divisoria store', 'In use', 'submitted', 'Warranty ends 3 Mar', 1_875_000],
  ['ACC-ASS-2024-00009', 'Generator, 20 kVA', 'Cebu branch', 'In use', 'submitted', 'Preventive maintenance, 29 Dec', 14_583_400],
];

export function Assets() {
  return (
    <div className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Assets" description="Who has it, what it is worth, and what is due next">
        <FakeButton>Scan a tag</FakeButton>
        <FakeButton primary>New asset</FakeButton>
      </PageHeader>
      <StatStrip>
        <Stat label="Net book value" value={peso(214_830_000)} note="34 assets in use" />
        <Stat label="Due this month" value="3" note="2 maintenance · 1 calibration" />
        <Stat label="Depreciation, December" value={peso(3_914_200)} note="Posts on 31 Dec 2026" />
      </StatStrip>
      <div className="overflow-hidden rounded-xl border border-app-line bg-app-bg shadow-xs">
        <table className="w-full text-sm">
          <thead className="border-b border-app-line bg-app-canvas">
            <tr>
              <th scope="col" className={clsx(TH, 'pl-4 @2xl/window:pl-6')}>Asset</th>
              <th scope="col" className={clsx(TH, 'hidden @3xl/window:table-cell')}>Where</th>
              <th scope="col" className={clsx(TH, 'hidden @2xl/window:table-cell')}>Status</th>
              <th scope="col" className={clsx(TH, 'hidden @4xl/window:table-cell')}>Next due</th>
              <th scope="col" className={clsx(TH, 'pr-4 !text-right @2xl/window:pr-6')}>Book value</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([number, name, where, status, tone, due, value]) => (
              <tr key={number} className={TROW}>
                <td className={clsx(TD, 'w-full max-w-0 pl-4 @2xl/window:w-auto @2xl/window:max-w-none @2xl/window:pl-6')}>
                  <span className="block truncate font-medium">{name}</span>
                  <span className="block truncate font-mono text-xs text-app-dim">{number}</span>
                </td>
                <td className={clsx(TD, 'hidden @3xl/window:table-cell')}>{where}</td>
                <td className={clsx(TD, 'hidden @2xl/window:table-cell')}><Badge tone={tone}>{status}</Badge></td>
                <td className={clsx(TD, 'hidden text-app-dim @4xl/window:table-cell')}>{due}</td>
                <td className={clsx(TD, 'pr-4 text-right @2xl/window:pr-6')}>{peso(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
