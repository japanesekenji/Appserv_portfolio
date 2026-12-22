import { ButtonLink } from '@/components/Button';
import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { SERVICES } from '@/content';

/** What the people at AppServ do, in the order it happens. */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="section-y">
      <div className="wrap grid gap-x-[clamp(3rem,6vw,6rem)] gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Headline id="services-title" lines={['Software is half of it.', 'We do the other half with you.']} />
          <Rise as="p" delay={160} className="lede mt-7 max-w-[30rem] text-ink-2">
            Moving a business onto one system is real work, so you do not do it alone. We are beside you from the first walk
            through the warehouse to the first tax filing.
          </Rise>
          <Rise delay={240} className="mt-8">
            <ButtonLink href="#contact" tone="line" arrow>
              Talk to us
            </ButtonLink>
          </Rise>
        </div>
        <ol>
          {SERVICES.map((service, index) => (
            <Rise as="li" key={service.name} delay={index * 70} className="group/row relative border-t border-rule last:border-b">
              <div className="grid items-baseline gap-x-6 gap-y-2 py-7 sm:grid-cols-[2.5rem_1fr] md:py-8">
                <span className="relative hidden h-6 sm:block">
                  <span className="absolute left-0 top-0 text-note transition-[opacity,transform] duration-300 ease-out group-hover/row:-translate-y-2 group-hover/row:opacity-0">{index + 1}</span>
                  <Star className="absolute left-0 top-1.5 size-3.5 rotate-[-90deg] scale-50 text-red opacity-0 transition-[opacity,transform] duration-500 ease-out group-hover/row:rotate-0 group-hover/row:scale-100 group-hover/row:opacity-100" />
                </span>
                <div className="transition-transform duration-500 ease-out sm:group-hover/row:translate-x-1.5">
                  <h3 className="text-[clamp(1.35rem,1.1rem+0.9vw,1.85rem)] font-[540] leading-tight tracking-[-0.032em]">{service.name}</h3>
                  <p className="mt-2 max-w-[36rem] text-ink-2">{service.line}</p>
                </div>
              </div>
            </Rise>
          ))}
        </ol>
      </div>
    </section>
  );
}
