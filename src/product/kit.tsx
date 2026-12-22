/**
 * The product's own building blocks, rebuilt from appservinv-frontend/src/components/ui (blocks, misc, table,
 * button) with the same sizes and tokens. Sizes react to the preview window (`@…/window`), not to the browser, so a
 * preview looks right at any width it is given.
 */
import clsx from 'clsx';
import type { KeyboardEvent, ReactNode } from 'react';

export function PageHeader({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[1.375rem] font-semibold leading-tight tracking-[-0.025em] @2xl/window:text-[1.625rem]">{title}</p>
        {description ? <p className="mt-1 text-sm text-app-dim">{description}</p> : null}
      </div>
      {children ? <div className="hidden flex-wrap gap-2 @4xl/window:flex">{children}</div> : null}
    </div>
  );
}

/** Looks like the product's button. The preview has nothing for it to do, so it is not one. */
export function FakeButton({ primary, children }: { primary?: boolean; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'inline-flex h-9 select-none items-center gap-2 whitespace-nowrap rounded-md px-3.5 text-sm font-medium [&_svg]:size-4',
        primary ? 'bg-app-primary text-white' : 'border border-app-input bg-app-bg shadow-xs'
      )}
    >
      {children}
    </span>
  );
}

export function StatStrip({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap overflow-hidden rounded-xl border border-app-line bg-app-bg">{children}</div>;
}

export function Stat({ label, value, note, children, tight, paired }: { label: string; value: ReactNode; note?: ReactNode; children?: ReactNode; tight?: boolean; /** two to a row until all four fit */ paired?: boolean }) {
  return (
    <div
      className={clsx(
        'flex flex-1 flex-col gap-1.5 px-4 py-3.5 shadow-[-1px_0_0_var(--color-app-line),0_-1px_0_var(--color-app-line)] @2xl/window:gap-2 @2xl/window:px-6 @2xl/window:py-5',
        tight ? 'min-w-36 @4xl/window:min-w-40' : paired ? 'min-w-[40%] @5xl/window:min-w-52' : 'min-w-36 @2xl/window:min-w-52'
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[0.8125rem] text-app-dim @2xl/window:text-sm">{label}</span>
        {children}
      </span>
      <span
        className={clsx(
          'whitespace-nowrap font-semibold leading-tight tracking-tight',
          tight ? 'text-base @2xl/window:text-xl' : 'text-[1.0625rem] @2xl/window:text-[1.5rem] @5xl/window:text-[1.625rem]'
        )}
      >
        {value}
      </span>
      {note ? <span className="text-xs text-app-dim @2xl/window:truncate @2xl/window:text-[0.8125rem]">{note}</span> : null}
    </div>
  );
}

const PILL = {
  success: 'bg-app-success-soft text-app-success',
  danger: 'bg-app-danger-soft text-app-danger',
  muted: 'bg-app-muted text-app-primary',
} as const;

export function Pill({ tone = 'muted', children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  return (
    <span className={clsx('inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full px-2 text-xs font-semibold', PILL[tone])}>
      {children}
    </span>
  );
}

const BADGE = {
  neutral: 'border-transparent bg-app-muted text-app-primary',
  draft: 'border-transparent bg-app-muted text-app-dim',
  pending: 'border-app-warning-line bg-app-warning-soft text-app-warning',
  submitted: 'border-app-success-line bg-app-success-soft text-app-success',
  danger: 'border-app-danger-line bg-app-danger-soft text-app-danger',
  outline: 'border-app-line bg-app-bg text-app-fg',
} as const;
export type BadgeTone = keyof typeof BADGE;

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={clsx('inline-flex h-6 items-center whitespace-nowrap rounded-md border px-2 text-xs font-medium', BADGE[tone])}>
      {children}
    </span>
  );
}

/** A radio group moved with the arrow keys, as in the product. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key] ?? 0;
    if (!step) return;
    event.preventDefault();
    const current = options.findIndex((option) => option.value === value);
    const next = options[(current + step + options.length) % options.length]!;
    onChange(next.value);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
  }
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="inline-flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-lg bg-app-muted p-[3px] [scrollbar-width:none]">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            data-value={option.value}
            onClick={() => onChange(option.value)}
            className={clsx(
              'inline-flex h-[30px] items-center whitespace-nowrap rounded-[7px] px-3 text-[0.8125rem] font-medium transition-colors',
              selected ? 'bg-app-bg text-app-fg shadow-xs' : 'text-app-dim hover:text-app-fg'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Card({ title, description, action, className, flush, children }: { title: string; description?: ReactNode; action?: ReactNode; className?: string; flush?: boolean; children: ReactNode }) {
  return (
    <div className={clsx('flex min-w-0 flex-col rounded-xl border border-app-line bg-app-bg shadow-xs', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 @2xl/window:px-6 @2xl/window:pt-5">
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-semibold @2xl/window:text-base">{title}</p>
          {description ? <p className="mt-0.5 text-[0.8125rem] text-app-dim">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className={clsx('flex min-w-0 flex-1 flex-col pt-4', flush ? '' : 'px-4 pb-4 @2xl/window:px-6 @2xl/window:pb-5')}>{children}</div>
    </div>
  );
}

/** The product's link style: medium weight with a quiet underline. */
export function Linkish({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx('font-medium underline decoration-app-fg/30 underline-offset-[3px]', className)}>{children}</span>
  );
}

export const TH = 'h-10 px-3 text-left align-middle text-[0.8125rem] font-medium text-app-dim whitespace-nowrap';
export const TD = 'px-3 py-2.5 align-middle whitespace-nowrap';
export const THEAD = 'border-y border-app-line bg-app-canvas';
export const TROW = 'border-b border-app-line/70 last:border-0 transition-colors hover:bg-app-muted/50';

const SEGMENT = {
  success: 'bg-app-green',
  warning: 'bg-[oklch(0.75_0.15_75)]',
  danger: 'bg-app-danger',
  neutral: 'bg-app-grey',
} as const;

/** One bar split by share. The bar is decoration; the list carries the exact figures. */
export function ProportionBar({ label, segments }: { label: string; segments: { label: string; share: number; value: string; tone: keyof typeof SEGMENT }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-app-muted">
        {segments.map((segment) => (
          <div key={segment.label} className={SEGMENT[segment.tone]} style={{ width: `${segment.share}%` }} />
        ))}
      </div>
      <ul aria-label={label} className="flex flex-col text-sm">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2.5 border-b border-app-line/70 py-2.5 last:border-0">
            <span aria-hidden className={clsx('size-[9px] rounded-[3px]', SEGMENT[segment.tone])} />
            <span className="min-w-0 flex-1 truncate">{segment.label}</span>
            <span>{segment.value}</span>
            <span className="w-12 text-right text-[0.8125rem] text-app-dim">{segment.share.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
