import { useScroll, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { useRef } from 'react';

import { ButtonLink } from '@/components/Button';
import { CapizLight } from '@/components/CapizLight';
import { WatchFilm } from '@/components/Film';
import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { useReducedMotion } from '@/lib/hooks';
import { AppWindow } from '@/product/AppWindow';
import { OPENING } from '@/product/books';
import { PhoneCount } from '@/product/PhoneCount';
import { Receipt } from '@/product/Receipt';

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const phone = useTransform(smooth, [0.15, 1], still ? [0, 0] : [46, -70]);
  const paper = useTransform(smooth, [0.15, 1], still ? [0, 0] : [90, -120]);

  return (
    <section aria-labelledby="hero-title" className="relative pb-[clamp(5rem,16vw,14rem)]">
      <CapizLight className="absolute inset-x-0 -top-20 -z-10 h-[62rem] w-full" />
      <div className="wrap pt-[clamp(3.25rem,7vw,6.5rem)]">
        <Headline now as="h1" id="hero-title" size="display" lines={['Run your whole business', 'on one set of records']} className="max-w-[17ch] md:max-w-none" delay={80} />
        <div className="mt-[clamp(1.5rem,2.6vw,2.4rem)] flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Rise now as="p" delay={240} className="lede max-w-[37rem] text-ink-2">
            Philippine businesses run on AppServ: accounting, stock, selling, point of sale and payroll in one ERP, with BIR
            rules built in, at a price a small company can say yes to.
          </Rise>
          <Rise now delay={340} className="grid w-fit grid-cols-[auto_auto] gap-3 max-[22.4rem]:grid-cols-1 md:grid-cols-[auto_auto_auto] lg:shrink-0 lg:grid-cols-[auto_auto]">
            <ButtonLink href="#contact" arrow>
              Book a demo
            </ButtonLink>
            <ButtonLink href="#one-sale" tone="line">
              Ring up a sale
            </ButtonLink>
            <WatchFilm className="col-span-full md:col-span-1 lg:col-span-full" />
          </Rise>
        </div>
      </div>

      <div ref={stage} className="wrap relative mt-[clamp(2.75rem,5vw,4.5rem)]">
        <Rise now delay={440} y={64}>
          <AppWindow className="h-[38rem] sm:h-[42rem] lg:h-[46rem]" />
        </Rise>
        <m.div style={{ y: phone }} className="absolute -bottom-24 left-[calc(clamp(1.25rem,4.4vw,3.5rem)-1.75rem)] hidden xl:block 2xl:-left-10">
          <Rise delay={850} y={90}>
            <div className="animate-float">
              <PhoneCount />
            </div>
          </Rise>
        </m.div>
        <m.div style={{ y: paper }} className="absolute -bottom-36 right-[calc(clamp(1.25rem,4.4vw,3.5rem)-2.25rem)] hidden xl:block 2xl:-right-10">
          <Rise delay={1000} y={120}>
            <div className="animate-float [animation-delay:-3.5s]">
              <Receipt sale={OPENING[0]!} cash={50_000} />
            </div>
          </Rise>
        </m.div>
        <Rise as="p" delay={900} className="mt-6 flex items-center justify-center gap-2.5 text-center text-[0.9375rem] text-ink-2 lg:mt-8">
          <Star className="size-3 shrink-0 text-red" />
          This preview works. Open any screen from the menu.
        </Rise>
      </div>
    </section>
  );
}
