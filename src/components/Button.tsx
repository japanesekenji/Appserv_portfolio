import clsx from 'clsx';
import { ArrowRightIcon, type LucideIcon, PlayIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { Star } from './Logo';

const BASE =
  'group/button inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-lg font-[540] tracking-[-0.012em] transition-[background-color,box-shadow,color,transform] duration-300 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55';

const TONES = {
  ink: 'bg-ink text-white hover:bg-[#26262a]',
  line: 'bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-rule-2)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]',
} as const;

/** `picture` leaves the left edge free for a picture. */
const SIZES = { sm: 'h-9 px-3.5 text-[0.9375rem]', lg: 'h-12 px-5 max-[23.4rem]:px-4 text-[1.0625rem]', picture: 'h-12 pl-1 pr-5 text-[1.0625rem]' } as const;

/** The icon leaves to the right and the star from the logo turns in to take its place. */
function IconToStar({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span aria-hidden className="relative grid size-4 place-items-center overflow-hidden">
      <Icon className={clsx('size-4 transition-transform duration-500 ease-out group-hover/button:translate-x-[150%]', className)} strokeWidth={2.1} />
      <Star className="absolute size-3.5 -translate-x-[150%] -rotate-90 text-red transition-transform duration-500 ease-out group-hover/button:translate-x-0 group-hover/button:rotate-0" />
    </span>
  );
}

interface Look {
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  /** Shows the arrow that turns into a star. */
  arrow?: boolean;
  /** Shows a play sign that does the same. */
  play?: boolean;
  children: ReactNode;
}

const end = (arrow?: boolean, play?: boolean) =>
  arrow ? <IconToStar icon={ArrowRightIcon} /> : play ? <IconToStar icon={PlayIcon} className="fill-current" /> : null;

export function ButtonLink({ tone = 'ink', size = 'lg', arrow, play, children, className, ...props }: Look & ComponentProps<'a'>) {
  return (
    <a className={clsx(BASE, TONES[tone], SIZES[size], className)} {...props}>
      {children}
      {end(arrow, play)}
    </a>
  );
}

export function Button({ tone = 'ink', size = 'lg', arrow, play, children, className, type = 'button', ...props }: Look & ComponentProps<'button'>) {
  return (
    <button type={type} className={clsx(BASE, TONES[tone], SIZES[size], className)} {...props}>
      {children}
      {end(arrow, play)}
    </button>
  );
}
