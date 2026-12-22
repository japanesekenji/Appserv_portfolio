/**
 * The product in a window: the app's own canvas, rail, sheet and header, with six screens to click through. Sizes
 * follow the window (container queries), so on a phone the rail becomes a tab bar and tables drop columns.
 */
import clsx from 'clsx';
import { BoxesIcon, ChevronRightIcon, FactoryIcon, HomeIcon, type LucideIcon, PackageIcon, PlusIcon, StoreIcon, BookOpenIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Mark } from '@/components/Logo';

import { COMPANY } from './data';
import { Accounting } from './screens/Accounting';
import { Assets } from './screens/Assets';
import { Home } from './screens/Home';
import { Production } from './screens/Production';
import { Selling } from './screens/Selling';
import { Stock } from './screens/Stock';

export type ScreenId = 'home' | 'stock' | 'selling' | 'production' | 'accounting' | 'assets';

const SCREENS: { id: ScreenId; label: string; page?: string; icon: LucideIcon; body: ReactNode }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon, body: <Home /> },
  { id: 'stock', label: 'Stock', page: 'Stock balance', icon: BoxesIcon, body: <Stock /> },
  { id: 'selling', label: 'Selling', page: 'Sales orders', icon: StoreIcon, body: <Selling /> },
  { id: 'production', label: 'Production', page: 'Visual plant floor', icon: FactoryIcon, body: <Production /> },
  { id: 'accounting', label: 'Accounting', page: 'Home', icon: BookOpenIcon, body: <Accounting /> },
  { id: 'assets', label: 'Assets', page: 'Asset register', icon: PackageIcon, body: <Assets /> },
];

function RailButton({ screen, active, onOpen }: { screen: (typeof SCREENS)[number]; active: boolean; onOpen: () => void }) {
  const Icon = screen.icon;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={active}
      className={clsx(
        'group flex w-full min-w-0 flex-col items-center gap-1 rounded-[10px] py-0.5 text-[0.625rem] font-medium transition-colors @3xl/window:w-[4.25rem] @3xl/window:text-[0.6875rem]',
        active ? 'text-app-fg' : 'text-app-dim hover:text-app-fg'
      )}
    >
      <span
        className={clsx(
          'grid h-[34px] w-[42px] place-items-center rounded-[10px] border transition-colors',
          active ? 'border-app-line bg-app-bg shadow-xs' : 'border-transparent group-hover:bg-black/[0.045]'
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      {screen.label}
    </button>
  );
}

export function AppWindow({ className, initial = 'home' }: { className?: string; initial?: ScreenId }) {
  const [open, setOpen] = useState<ScreenId>(initial);
  const screen = SCREENS.find((one) => one.id === open)!;
  const buttons = SCREENS.map((one) => (
    <RailButton key={one.id} screen={one} active={one.id === open} onOpen={() => setOpen(one.id)} />
  ));
  return (
    <div role="group" aria-label="A working preview of AppServ with sample data" className={clsx('app @container/window overflow-hidden rounded-2xl bg-app-canvas shadow-window', className)}>
      <div className="flex h-full flex-col @3xl/window:flex-row">
        <div className="hidden w-[84px] shrink-0 flex-col items-center gap-1.5 pt-3.5 @3xl/window:flex">
          <span className="mb-3 grid size-[38px] place-items-center rounded-[11px] bg-app-primary text-white">
            <Mark className="h-[19px]" />
          </span>
          {buttons}
        </div>
        <div className="min-h-0 min-w-0 flex-1 @3xl/window:pt-2">
          <div className="flex h-full flex-col overflow-hidden bg-app-bg @3xl/window:rounded-tl-[14px] @3xl/window:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_3px_rgb(0_0_0/0.05)]">
            <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-app-line/70 px-4 @2xl/window:h-[60px] @2xl/window:px-6">
              <span className="grid size-7 place-items-center rounded-lg bg-app-primary text-white @3xl/window:hidden">
                <Mark className="h-3.5" />
              </span>
              <span className="flex min-w-0 items-center gap-2 text-sm">
                {screen.page ? (
                  <>
                    <span className="hidden text-app-dim @lg/window:inline">{screen.label}</span>
                    <ChevronRightIcon aria-hidden className="hidden size-3.5 text-app-dim @lg/window:inline" />
                  </>
                ) : null}
                <span className="truncate font-medium">{screen.page ?? screen.label}</span>
              </span>
              <span className="flex-1" />
              <span className="hidden text-sm font-medium @lg/window:inline">{COMPANY}</span>
              <span aria-hidden className="hidden h-8 items-center gap-1.5 rounded-md bg-app-primary pl-2.5 pr-3 text-[0.8125rem] font-medium text-white @lg/window:inline-flex">
                <PlusIcon className="size-4" />
                New
              </span>
              <span aria-hidden className="grid size-8 place-items-center rounded-full bg-app-muted text-xs font-semibold">MR</span>
            </div>
            <div key={open} className="app-screen min-h-0 flex-1 overflow-hidden px-4 pt-5 @2xl/window:px-8 @2xl/window:pt-7">
              {screen.body}
            </div>
          </div>
        </div>
        <div className="z-10 grid shrink-0 grid-cols-6 border-t border-app-line bg-app-canvas px-1.5 pb-2 pt-1.5 @3xl/window:hidden">{buttons}</div>
      </div>
    </div>
  );
}
