import { useEffect, useState } from 'react';

import { site } from '@/config/site';
import { APPS, SOLUTIONS } from '@/content';

import { Lockup, Star } from './Logo';

/** The time in Manila, once the page is running. */
function Manila() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
    const tick = () => setTime(format.format(new Date()).toLowerCase());
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);
  return <span>{time ? `${time} in Manila` : 'Made in the Philippines'}</span>;
}

const COLUMNS: [string, [string, string][]][] = [
  ['Product', APPS.map((app) => [app.name, `#app-${app.id}`])],
  ['Solutions', SOLUTIONS.map((one) => [one.name, `#solution-${one.id}`])],
  ['Company', [['BIR forms', '#bir'], ['Services', '#services'], ['Assistant', '#assistant'], ['Roadmap', '#roadmap'], ['Mission and values', '#company'], ['Questions', '#questions']]],
];

export function Footer() {
  return (
    <footer className="border-t border-rule">
      {/* The space at the end keeps the Quick answers button off the last lines. */}
      <div className="wrap pb-24 pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_2fr] lg:gap-16">
          <div>
            <Lockup className="h-9 w-auto text-red" title="AppServ" />
            <p className="mt-6 max-w-[21rem] text-ink-2">An ERP for Philippine businesses. One set of records, from the counter to the tax return.</p>
            <a href={`mailto:${site.email}`} className="arrow-link mt-6">{site.email}</a>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-[1.25fr_1fr_1fr]">
            {COLUMNS.map(([title, links]) => (
              <div key={title}>
                <h2 className="text-[0.9375rem] font-[560] tracking-[-0.012em]">{title}</h2>
                <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
                  {links.map(([label, href]) => (
                    <li key={href}>
                      <a href={href} className="text-ink-2 transition-colors duration-200 hover:text-ink">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-rule pt-6 text-[0.875rem] text-ink-2">
          <p>© <span suppressHydrationWarning>{new Date().getFullYear()}</span> AppServ. Sample companies and figures on this page are made up.</p>
          <p className="flex items-center gap-2">
            <Star className="size-2.5 text-red" />
            <Manila />
          </p>
        </div>
        <p className="mt-3 max-w-[46rem] text-[0.8125rem] text-note">
          AppServ is not affiliated with the BIR, SSS, PhilHealth or Pag-IBIG Fund.
        </p>
      </div>
    </footer>
  );
}
