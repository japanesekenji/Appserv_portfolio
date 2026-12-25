import { domAnimation, LazyMotion } from 'motion/react';
import { Suspense } from 'react';

import { QuickAnswers } from './answers/QuickAnswers';
import { Footer } from './components/Footer';
import { Nav } from './components/Nav';
import { Apps } from './sections/Apps';
import { Assistant } from './sections/Assistant';
import { Bir } from './sections/Bir';
import { Company } from './sections/Company';
import { Contact } from './sections/Contact';
import { Faq } from './sections/Faq';
import { Hero } from './sections/Hero';
import { Roadmap } from './sections/Roadmap';
import { SaleDemo } from './sections/SaleDemo';
import { Services } from './sections/Services';
import { Solutions } from './sections/Solutions';

/** In page order. Each one wakes up on its own, so the page already answers while the rest of it is still loading. */
const SECTIONS = [SaleDemo, Apps, Solutions, Bir, Services, Assistant, Roadmap, Company, Faq, Contact];

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <span id="top" className="absolute top-0" />
      <a
        href="#main"
        className="fixed left-4 top-3 z-[60] -translate-y-20 rounded-lg bg-ink px-4 py-2 text-white opacity-0 transition-[transform,opacity] focus-visible:translate-y-0 focus-visible:opacity-100"
      >
        Skip to the content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        {SECTIONS.map((Section, index) => (
          <Suspense key={index}>
            <Section />
          </Suspense>
        ))}
      </main>
      <Footer />
      <QuickAnswers />
    </LazyMotion>
  );
}
