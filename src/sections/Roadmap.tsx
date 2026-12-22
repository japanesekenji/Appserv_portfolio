/** The plan for 2027, drawn to scale: three months, six months, three months. The line draws itself as you scroll. */
import clsx from 'clsx';
import { useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useRef, useState } from 'react';

import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { ROADMAP } from '@/content';
import { useReducedMotion } from '@/lib/hooks';

const STARTS = [0, 0.25, 0.75];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How far 2027 has gone, from 0 to 1. Null before and after, and while the page is rendered on the server. */
function useToday() {
  const [part, setPart] = useState<number | null>(null);
  useEffect(() => {
    const now = new Date();
    if (now.getFullYear() === 2027) setPart((now.getTime() - new Date(2027, 0, 1).getTime()) / (365 * 864e5));
  }, []);
  return part;
}

export function Roadmap() {
  const track = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const today = useToday();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 0.82', 'end 0.42'] });
  const drawn = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.5 });
  const [reached, setReached] = useState(-1);
  useMotionValueEvent(drawn, 'change', (value) => {
    let index = -1;
    STARTS.forEach((start, at) => {
      if (value > start + 0.004) index = at;
    });
    setReached(index);
  });
  const percent = useTransform(drawn, (value) => `${Math.min(1, Math.max(0, value)) * 100}%`);
  const spin = useTransform(drawn, [0, 1], [0, 540]);
  const lit = (index: number) => still || reached >= index;

  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="border-t border-rule bg-wash">
      <div className="wrap section-y">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <Headline id="roadmap-title" lines={['Already at work.', 'Here is what 2027 adds.']} />
          <Rise as="p" delay={160} className="lede max-w-[34rem] text-ink-2 lg:pb-1">
            Businesses use AppServ every day, and each step in 2027 builds on the system they already know.
          </Rise>
        </div>

        <div ref={track} className="relative mt-[clamp(3rem,6vw,5.5rem)]">
          {/* Wide: a horizontal line with months. */}
          <div aria-hidden className="relative hidden h-14 md:block">
            <div className="absolute inset-x-0 top-6 h-px bg-rule-2" />
            {MONTHS.map((month, index) => (
              <div key={month} className="absolute top-6" style={{ left: `${(index / 12) * 100}%` }}>
                <span className={clsx('absolute w-px bg-rule-2', index % 3 === 0 ? '-top-2 h-4' : '-top-1 h-2')} />
                <span className="absolute left-0 top-4 text-[0.8125rem] text-note">{month}</span>
              </div>
            ))}
            <m.div className="absolute left-0 top-6 h-[1.5px] bg-red" style={{ width: still ? '100%' : percent }} />
            <m.span className="absolute top-6 -ml-2.5 -mt-2.5 size-5 text-red" style={{ left: still ? '100%' : percent, rotate: still ? 0 : spin }}>
              <Star className="size-full" />
            </m.span>
            {today !== null ? (
              <span className="absolute -top-1.5 -translate-x-1/2 text-[0.75rem] font-[600]" style={{ left: `${today * 100}%` }}>
                Today
              </span>
            ) : null}
          </div>
          {/* Narrow: the same line, standing up. */}
          <div aria-hidden className="absolute bottom-0 left-[7px] top-1.5 w-px bg-rule-2 md:hidden">
            <m.div className="absolute left-0 top-0 w-[1.5px] bg-red" style={{ height: still ? '100%' : percent }} />
            <m.span className="absolute -ml-[7px] -mt-2 size-4 text-red" style={{ top: still ? '100%' : percent, rotate: still ? 0 : spin }}>
              <Star className="size-full" />
            </m.span>
          </div>

          <ol className="md:mt-10 md:grid md:grid-cols-[3fr_6fr_3fr]">
            {ROADMAP.map((step, index) => (
              <li
                key={step.name}
                className={clsx(
                  'relative pb-16 pl-9 transition-opacity duration-700 last:pb-2 md:pb-0 md:pl-0 md:pr-8 md:last:pb-0 md:last:pr-0',
                  index === 1 && 'min-h-[22rem] md:min-h-0',
                  lit(index) ? 'opacity-100' : 'dim opacity-45'
                )}
              >
                <p className="text-[0.9375rem] text-ink-2">
                  {step.quarter}
                  <span className="md:max-lg:hidden">, </span>
                  <span className="md:max-lg:block">{step.when}</span>
                </p>
                <h3 className="mt-2 text-[clamp(1.5rem,1.1rem+1.35vw,2.15rem)] font-[540] leading-[1.08] tracking-[-0.038em]">{step.name}</h3>
                <p className="mt-3 max-w-[25rem] text-ink-2">{step.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
