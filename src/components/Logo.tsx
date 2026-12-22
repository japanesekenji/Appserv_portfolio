import type { SVGProps } from 'react';

import {
  LOCKUP_WIDTH,
  MARK_LEFT,
  MARK_RIGHT,
  MARK_STAR,
  STAR_POINTS,
  WORD,
} from './logo-paths';

/** The A alone. Decorative unless it is given a title. */
export function Mark({ title, ...props }: SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg viewBox="0 0 88.02 100" fill="currentColor" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} {...props}>
      {title ? <title>{title}</title> : null}
      <path d={`${MARK_STAR}${MARK_LEFT}${MARK_RIGHT}`} />
    </svg>
  );
}

/** The horizontal lockup: mark and word on one baseline, as in the brand master. */
export function Lockup({ title = 'AppServ', ...props }: SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg viewBox={`0 0 ${LOCKUP_WIDTH} 100`} fill="currentColor" role="img" {...props}>
      <title>{title}</title>
      <path d={`${MARK_STAR}${MARK_LEFT}${MARK_RIGHT}`} />
      <path d={WORD} fillRule="evenodd" />
    </svg>
  );
}

/** The four-point star from the top of the mark, on its own. */
export function Star(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="-1.04 -1.04 2.08 2.08" fill="currentColor" aria-hidden {...props}>
      <polygon points={STAR_POINTS} />
    </svg>
  );
}
