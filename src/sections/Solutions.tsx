/** Three businesses from the company's vision. The one you point at opens up; on a phone all three are simply stacked. */
import clsx from 'clsx';
import { useEffect, useState } from 'react';

import { Star } from '@/components/Logo';
import { Render } from '@/components/Render';
import { Headline, Rise } from '@/components/type';
import { SOLUTIONS, type SolutionId } from '@/content';

const FOCUS: Record<SolutionId, string> = {
  wholesaler: 'object-[46%_50%]',
  clinic: 'object-[52%_50%]',
  distributor: 'object-[36%_50%]',
};

export function Solutions() {
  const [open, setOpen] = useState<SolutionId>('wholesaler');
  useEffect(() => {
    const follow = () => {
      const id = window.location.hash.replace('#solution-', '');
      if (SOLUTIONS.some((one) => one.id === id)) setOpen(id as SolutionId);
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);

  return (
    <section id="solutions" aria-labelledby="solutions-title" className="pb-[var(--space)]">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <Headline id="solutions-title" lines={['The system big companies use,', 'sized for yours.']} />
          <Rise as="p" delay={160} className="lede max-w-[34rem] text-ink-2 lg:pb-1">
            A sari-sari wholesaler, a clinic and a growing distributor do not work the same way. They do need the same
            thing: one record that everyone can trust.
          </Rise>
        </div>

        <Rise y={36} className="mt-[clamp(2.5rem,5vw,4.5rem)]">
          <ul className="flex flex-col gap-12 md:h-[clamp(22rem,42vw,34rem)] md:flex-row md:gap-3">
            {SOLUTIONS.map((one) => {
              const active = one.id === open;
              return (
                <li
                  key={one.id}
                  id={`solution-${one.id}`}
                  className={clsx('min-w-0 transition-[flex-grow] duration-[900ms] ease-out md:basis-0', active ? 'md:grow-[2.35]' : 'md:grow')}
                >
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOpen(one.id)}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(one.id)}
                    onFocus={() => setOpen(one.id)}
                    className="group/panel relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#eceae8] text-left md:aspect-auto md:h-full"
                  >
                    <span className="absolute inset-y-0 left-1/2 block w-full -translate-x-1/2 md:min-w-[clamp(24rem,46vw,40rem)]">
                      <Render
                        name={one.id}
                        alt={one.alt}
                        sizes="(min-width: 768px) 46vw, 100vw"
                        className={clsx('size-full object-cover transition-transform duration-[1200ms] ease-out', FOCUS[one.id], active ? 'md:scale-[1.02]' : 'md:scale-[1.1]')}
                      />
                    </span>
                    <span className="absolute left-5 top-5 flex items-center gap-2.5 text-[1.0625rem] font-[560] tracking-[-0.018em] text-ink md:left-6 md:top-6">
                      <Star className={clsx('hidden size-3 text-red transition-[transform,opacity] duration-500 ease-out md:block', active ? 'opacity-100' : '-rotate-90 scale-50 opacity-0')} />
                      <span className={clsx('transition-transform duration-500 ease-out', active ? '' : 'md:-translate-x-[1.35rem]')}>{one.name}</span>
                    </span>
                  </button>
                  <div className="mt-5 md:hidden">
                    <Points id={one.id} />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="relative mt-8 hidden md:grid">
            {SOLUTIONS.map((one) => (
              <div key={one.id} inert={one.id !== open} className={clsx('col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-out', one.id === open ? 'opacity-100 delay-150' : 'translate-y-3 opacity-0')}>
                <Points id={one.id} />
              </div>
            ))}
          </div>
        </Rise>
      </div>
    </section>
  );
}

function Points({ id }: { id: SolutionId }) {
  const one = SOLUTIONS.find((solution) => solution.id === id)!;
  return (
    <div className="grid gap-x-12 gap-y-5 md:grid-cols-[1fr_1.35fr]">
      <p className="title max-w-[22rem] text-[clamp(1.35rem,1.1rem+0.8vw,1.75rem)]">{one.line}</p>
      <ul>
        {one.points.map((point) => (
          <li key={point} className="border-t border-rule py-3 text-ink-2 last:border-b">{point}</li>
        ))}
      </ul>
    </div>
  );
}
