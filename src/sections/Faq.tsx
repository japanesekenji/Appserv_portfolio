import clsx from 'clsx';
import { useState } from 'react';

import { openAnswers } from '@/answers/open';
import { ButtonLink } from '@/components/Button';
import { Headline, Rise } from '@/components/type';
import { FAQ } from '@/content';

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="questions" aria-labelledby="questions-title" className="border-t border-rule">
      <div className="wrap section-y grid grid-cols-1 gap-x-[clamp(3rem,6vw,6rem)] gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Headline id="questions-title" lines={['Straight answers.', 'The rest on a call.']} />
          <Rise as="p" delay={160} className="lede mt-6 max-w-[27rem] text-ink-2">
            Every business starts from a different place. Have a call with us and we will plan your start together.
          </Rise>
          <Rise delay={240} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href="#contact" tone="line" arrow>
              Book a call
            </ButtonLink>
            <button type="button" aria-haspopup="dialog" onClick={openAnswers} className="arrow-link">
              Type your own question
            </button>
          </Rise>
        </div>
        <div>
          {FAQ.map((item, index) => {
            const on = open === index;
            return (
              <Rise key={item.q} delay={index * 50} className="border-t border-rule last:border-b">
                <h3>
                  <button
                    type="button"
                    id={`question-${index}`}
                    aria-expanded={on}
                    aria-controls={`answer-${index}`}
                    onClick={() => setOpen(on ? -1 : index)}
                    className="group/q flex w-full items-center justify-between gap-6 py-5 text-left text-[1.125rem] font-[540] tracking-[-0.018em] sm:text-[1.1875rem]"
                  >
                    {item.q}
                    <span aria-hidden className="relative size-4 shrink-0 text-ink-2 transition-colors group-hover/q:text-red">
                      <span className="absolute left-0 top-1/2 h-[1.5px] w-full bg-current" />
                      <span className={clsx('absolute left-0 top-1/2 h-[1.5px] w-full bg-current transition-transform duration-500 ease-out', on ? 'rotate-0' : 'rotate-90')} />
                    </span>
                  </button>
                </h3>
                <div id={`answer-${index}`} role="region" aria-labelledby={`question-${index}`} className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: on ? '1fr' : '0fr' }}>
                  <div className="overflow-hidden" inert={!on}>
                    <p className={clsx('max-w-[40rem] pb-6 text-ink-2 transition-opacity duration-500', on ? 'opacity-100' : 'opacity-0')}>{item.a}</p>
                  </div>
                </div>
              </Rise>
            );
          })}
        </div>
      </div>
    </section>
  );
}
