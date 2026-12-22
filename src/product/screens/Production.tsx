import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';

import { useOnScreen, useReducedMotion } from '@/lib/hooks';
import { qty } from '@/lib/money';

import { FakeButton, Linkish, PageHeader, Stat, StatStrip } from '../kit';

type Status = 'Production' | 'Idle' | 'Setup' | 'Problem' | 'Maintenance' | 'Off';
interface Station {
  name: string;
  type: string;
  status: Status;
  job?: { card: string; operation: string; order: string; done: number; of: number; pace: number };
}

/* The product's own status colours: words first, colour second. */
const LOOK: Record<Status, string> = {
  Production: 'border-app-success-line bg-app-success-soft',
  Idle: 'border-app-line bg-app-bg',
  Off: 'border-app-input bg-app-muted',
  Problem: 'border-app-danger-line bg-app-danger-soft',
  Maintenance: 'border-app-warning-line bg-app-warning-soft',
  Setup: 'border-app-primary bg-app-muted',
};

const FLOOR: Station[] = [
  { name: 'Rice repack 1', type: 'Filling', status: 'Production', job: { card: 'PO-JOB-2026-00094', operation: 'Fill 5 kg bags', order: 'MFG-WO-2026-00031', done: 412, of: 600, pace: 6 } },
  { name: 'Rice repack 2', type: 'Filling', status: 'Production', job: { card: 'PO-JOB-2026-00095', operation: 'Fill 2 kg bags', order: 'MFG-WO-2026-00032', done: 236, of: 900, pace: 9 } },
  { name: 'Sugar repack', type: 'Filling', status: 'Setup', job: { card: 'PO-JOB-2026-00097', operation: 'Fill 1 kg bags', order: 'MFG-WO-2026-00034', done: 0, of: 500, pace: 7 } },
  { name: 'Heat sealer', type: 'Sealing', status: 'Production', job: { card: 'PO-JOB-2026-00096', operation: 'Seal bags', order: 'MFG-WO-2026-00031', done: 388, of: 600, pace: 6 } },
  { name: 'Label printer', type: 'Labelling', status: 'Problem', job: { card: 'PO-JOB-2026-00093', operation: 'Print labels', order: 'MFG-WO-2026-00031', done: 450, of: 600, pace: 0 } },
  { name: 'Shrink wrapper', type: 'Packing', status: 'Idle' },
  { name: 'Platform scale', type: 'Weighing', status: 'Maintenance' },
  { name: 'Oil decanter', type: 'Filling', status: 'Off' },
];

/** Counts move every five seconds while the screen is in view, as the real plant floor polls its machines. */
export function Production() {
  const root = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(root);
  const still = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const timer = setInterval(() => setTick((now) => now + 1), 5000);
    return () => clearInterval(timer);
  }, [seen, still]);

  const stations = FLOOR.map((station): Station => {
    if (!station.job) return station;
    const running = station.status === 'Setup' ? tick >= 2 : station.job.pace > 0;
    const steps = station.status === 'Setup' ? Math.max(0, tick - 2) : tick;
    return {
      ...station,
      status: running ? 'Production' : station.status,
      job: { ...station.job, done: Math.min(station.job.of, station.job.done + steps * station.job.pace) },
    };
  });
  const count = (status: Status) => stations.filter((station) => station.status === status).length;

  return (
    <div ref={root} className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Visual plant floor" description="Repacking hall, Valenzuela · updates every 5 seconds">
        <FakeButton>Job cards</FakeButton>
        <FakeButton primary>New work order</FakeButton>
      </PageHeader>
      <StatStrip>
        <Stat label="In production" value={String(count('Production'))} note={`of ${stations.length} workstations`} />
        <Stat label="Need a person" value={String(count('Problem') + count('Maintenance'))} note="1 problem · 1 maintenance" />
        <Stat label="Work orders open" value="3" note="All with materials in stock" />
      </StatStrip>
      <ul className="grid grid-cols-1 gap-3 @lg/window:grid-cols-2 @5xl/window:grid-cols-4" aria-label="Workstations">
        {stations.map((station) => (
          <li key={station.name} className={clsx('flex min-h-36 flex-col rounded-xl border border-l-4 p-4 shadow-xs transition-colors duration-700', LOOK[station.status])}>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm"><Linkish>{station.name}</Linkish></span>
              <span className="text-[0.8125rem] font-semibold">{station.status}</span>
            </div>
            <p className="mt-1 text-xs text-app-dim">{station.type}</p>
            {station.job ? (
              <div className="mt-auto pt-4 text-xs">
                <p className="truncate">{station.job.operation}</p>
                <p className="mt-0.5 truncate text-app-dim">{station.job.order}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.07]">
                    <span
                      className={clsx('block h-full rounded-full transition-[width] duration-1000 ease-out', station.status === 'Problem' ? 'bg-app-danger' : 'bg-app-green')}
                      style={{ width: `${(station.job.done / station.job.of) * 100}%` }}
                    />
                  </span>
                  <span className="font-medium">{qty(station.job.done)}/{qty(station.job.of)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-auto pt-4 text-xs text-app-dim">No open jobs.</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
