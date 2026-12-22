import { type MotionValue, useScroll, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { useRef } from 'react';

import { Render } from '@/components/Render';
import { Rise } from '@/components/type';
import { VALUES } from '@/content';
import { useReducedMotion } from '@/lib/hooks';

/* Word for word from the AppServ Mission and Vision, 12 December 2026. */
const MISSION =
  'AppServ builds an ERP that helps businesses in the Philippines and beyond run their daily operations, with standard, dependable systems at a price small and growing businesses can afford.';
const VISION =
  'To be the ERP Philippine businesses choose first: affordable, built for how they work, and easy to talk to in their own language.';

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return <m.span className="word" style={{ opacity }}>{children} </m.span>;
}

/** The mission, inked word by word as it is read. */
export function Company() {
  const text = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: text, offset: ['start 0.85', 'end 0.45'] });
  const words = MISSION.split(' ');
  return (
    <section id="company" aria-labelledby="company-title" className="section-y">
      <div className="wrap">
        <div className="grid grid-cols-1 items-center gap-x-[clamp(3rem,6vw,6rem)] gap-y-10 md:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
          <div>
            <h2 id="company-title" className="title text-ink-2">Our mission</h2>
            <p ref={text} className="mt-6 text-[clamp(1.75rem,1.05rem+2.45vw,3.1rem)] font-[520] leading-[1.12] tracking-[-0.04em]">
              {still
                ? MISSION
                : words.map((word, index) => (
                    <Word key={index} progress={scrollYProgress} range={[index / words.length, Math.min(1, (index + 4) / words.length)]}>
                      {word}
                    </Word>
                  ))}
            </p>
          </div>
          <Rise y={40} className="overflow-hidden rounded-xl bg-[#eceae8]">
            <Render name="mark" sizes="(min-width: 768px) 30rem, 100vw" alt="The AppServ mark as a solid red letter A with a star at its tip, standing in light from a capiz window" className="aspect-square w-full object-cover" />
          </Rise>
        </div>

        <div className="mt-[clamp(3.5rem,7vw,6.5rem)] grid gap-x-[clamp(3rem,6vw,6rem)] gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
          <Rise>
            <h3 className="title text-ink-2">Our vision</h3>
            <p className="mt-4 max-w-[27rem] text-[clamp(1.2rem,1.05rem+0.55vw,1.5rem)] font-[480] leading-[1.35] tracking-[-0.022em]">{VISION}</p>
          </Rise>
          <dl className="grid sm:grid-cols-2 sm:gap-x-10">
            {VALUES.map((value, index) => (
              <Rise key={value.name} delay={index * 80} className="border-t border-rule py-5">
                <dt className="font-[560] tracking-[-0.014em]">{value.name}</dt>
                <dd className="mt-1.5 text-ink-2">{value.line}</dd>
              </Rise>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
