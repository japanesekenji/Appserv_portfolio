import clsx from 'clsx';
import type { ReactNode } from 'react';

import { after, reveal } from '@/lib/reveal';

/** CSS plays the entrance of these from their first paint (`@starting-style`). */
const NOW = { 'data-in': '', 'data-now': '' };

/** A heading whose lines rise out of their own baselines, first ink and then grey. */
export function Headline({
  as: Tag = 'h2',
  lines,
  className,
  size = 'headline',
  delay = 0,
  id,
  now,
}: {
  as?: 'h1' | 'h2' | 'h3';
  /** The first line is ink. The rest are grey. */
  lines: ReactNode[];
  className?: string;
  size?: 'display' | 'headline';
  delay?: number;
  id?: string;
  /** Enters with the page instead of on scroll, before any script has loaded. */
  now?: boolean;
}) {
  return (
    <Tag ref={now ? undefined : reveal} {...(now && NOW)} data-lines="" id={id} className={clsx(size, className)}>
      {lines.map((line, index) => (
        <span key={index} data-line="" style={after(delay + index * 110)}>
          <span className={index === 0 ? undefined : 'text-ink-3'}>{line}</span>{' '}
        </span>
      ))}
    </Tag>
  );
}

/** A block that fades up once, when it is first seen. */
export function Rise({
  as: Tag = 'div',
  children,
  className,
  delay = 0,
  y,
  now,
}: {
  as?: 'div' | 'p' | 'li' | 'ul' | 'figure' | 'section';
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  now?: boolean;
}) {
  return (
    <Tag
      ref={now ? undefined : (reveal as never)}
      {...(now && NOW)}
      data-reveal=""
      className={className}
      style={{ ...after(delay), ...(y === undefined ? {} : { '--y': `${y}px` }) } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** A hairline that draws itself from the left. */
export function Rule({ className, delay = 0 }: { className?: string; delay?: number }) {
  return <div ref={reveal} data-rule="" className={className} style={after(delay)} />;
}
