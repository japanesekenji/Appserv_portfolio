/**
 * The bar across the top. The star from the logo rides its bottom rule and stops under whatever you point at, or
 * under the section you are reading. Product and Solutions open one panel that changes shape between them.
 */
import clsx from 'clsx';
import { ArrowRightIcon, ChevronDownIcon } from 'lucide-react';
import * as m from 'motion/react-m';
import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';

import { APPS, SOLUTIONS } from '@/content';

import { Button, ButtonLink } from './Button';
import { Lockup, Star } from './Logo';
import { Render } from './Render';

type MenuId = 'product' | 'solutions';
const LINKS: { label: string; href: string; menu?: MenuId; watch: string[] }[] = [
  { label: 'Product', href: '#apps', menu: 'product', watch: ['one-sale', 'apps'] },
  { label: 'Solutions', href: '#solutions', menu: 'solutions', watch: ['solutions'] },
  { label: 'BIR', href: '#bir', watch: ['bir'] },
  { label: 'Services', href: '#services', watch: ['services'] },
  { label: 'Roadmap', href: '#roadmap', watch: ['assistant', 'roadmap'] },
  { label: 'Company', href: '#company', watch: ['company'] },
];

/** The nav link whose section is under the upper third of the window. */
function useCurrent() {
  const [current, setCurrent] = useState(-1);
  useEffect(() => {
    let queued = 0;
    const look = () => {
      queued = 0;
      const line = window.innerHeight * 0.36;
      let found = -1;
      LINKS.forEach((link, index) => {
        for (const id of link.watch) {
          const box = document.getElementById(id)?.getBoundingClientRect();
          if (box && box.top <= line && box.bottom > line) found = index;
        }
      });
      setCurrent(found);
    };
    const onScroll = () => (queued ||= requestAnimationFrame(look));
    look();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return current;
}

function ProductMenu({ onPick }: { onPick: () => void }) {
  return (
    <div className="w-[47rem] p-3">
      <ul className="grid grid-cols-3">
        {APPS.map((app) => (
          <li key={app.id}>
            <a href={`#app-${app.id}`} onClick={onPick} className="group/item flex items-start gap-3 rounded-lg p-3 transition-colors duration-200 hover:bg-wash">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-rule bg-paper transition-colors duration-200 group-hover/item:border-ink group-hover/item:bg-ink group-hover/item:text-white">
                <app.icon className="size-[1.05rem]" strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-[0.9375rem] font-[560] leading-snug tracking-[-0.012em]">{app.name}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink-2">{app.short}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a href="#one-sale" onClick={onPick} className="group/foot mt-2 flex items-center justify-between rounded-lg bg-wash px-4 py-3 text-[0.9375rem]">
        <span>
          <span className="font-[560]">One sale, every book.</span> <span className="text-ink-2">Ring one up and watch it post.</span>
        </span>
        <ArrowRightIcon className="size-4 transition-transform duration-300 group-hover/foot:translate-x-1" aria-hidden />
      </a>
    </div>
  );
}

function SolutionsMenu({ onPick }: { onPick: () => void }) {
  return (
    <ul className="grid w-[42rem] grid-cols-3 gap-1 p-3">
      {SOLUTIONS.map((one) => (
        <li key={one.id}>
          <a href={`#solution-${one.id}`} onClick={onPick} className="group/item block rounded-lg p-2 transition-colors duration-200 hover:bg-wash">
            <span className="block overflow-hidden rounded-md bg-wash">
              <Render name={one.id} sizes="13rem" alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover/item:scale-[1.05]" />
            </span>
            <span className="mt-3 block px-1 text-[0.9375rem] font-[560] leading-snug tracking-[-0.012em]">{one.name}</span>
            <span className="mb-1 mt-0.5 block px-1 text-[0.8125rem] text-ink-2">{one.short}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const MENUS = { product: ProductMenu, solutions: SolutionsMenu };

export function Nav() {
  const bar = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const bodies = useRef<Record<MenuId, HTMLDivElement | null>>({ product: null, solutions: null });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const current = useCurrent();
  const [scrolled, setScrolled] = useState(false);
  const [pointed, setPointed] = useState(-1);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const [shape, setShape] = useState({ x: 0, width: 752, height: 320 });
  const [star, setStar] = useState({ x: 0, on: false });
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    const look = () => setScrolled(window.scrollY > 12);
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);

  const under = menu ? LINKS.findIndex((link) => link.menu === menu) : pointed >= 0 ? pointed : current;
  useEffect(() => {
    const item = items.current[under];
    if (item) setStar({ x: item.offsetLeft + item.offsetWidth / 2, on: true });
    else setStar((now) => ({ ...now, on: false }));
  }, [under, scrolled]);

  const open = useCallback((id: MenuId) => {
    clearTimeout(timer.current);
    const body = bodies.current[id]?.firstElementChild as HTMLElement | null;
    const trigger = items.current[LINKS.findIndex((link) => link.menu === id)];
    if (body && trigger && bar.current) {
      const room = bar.current.clientWidth - body.offsetWidth;
      setShape({
        x: Math.min(room, Math.max(0, trigger.offsetLeft + trigger.offsetWidth / 2 - body.offsetWidth / 2)),
        width: body.offsetWidth,
        height: body.offsetHeight,
      });
    }
    setMenu(id);
  }, []);
  const close = useCallback((wait = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(null), wait);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!menu && !sheet) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const index = LINKS.findIndex((link) => link.menu === menu);
      close();
      setSheet(false);
      items.current[index]?.focus();
    };
    const onDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('header')) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [menu, sheet, close]);

  useEffect(() => {
    document.documentElement.style.overflow = sheet ? 'hidden' : '';
    const main = document.querySelectorAll('main, footer');
    main.forEach((element) => element.toggleAttribute('inert', sheet));
    return () => {
      document.documentElement.style.overflow = '';
      main.forEach((element) => element.removeAttribute('inert'));
    };
  }, [sheet]);

  /* The panel comes after the whole bar in the page, so Tab is steered: from an open button into its panel, and from
     the panel's last link on to the next one in the bar. */
  function steer(event: ReactKeyboardEvent) {
    if (event.key !== 'Tab' || !menu) return;
    const index = LINKS.findIndex((link) => link.menu === menu);
    const links = [...(bodies.current[menu]?.querySelectorAll('a') ?? [])];
    const here = document.activeElement;
    let next: HTMLElement | null | undefined;
    if (event.shiftKey) next = here === links[0] ? items.current[index] : null;
    else if (here === items.current[index]) next = links[0];
    else if (here === links[links.length - 1]) {
      next = items.current[index + 1];
      close();
    }
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  const solid = scrolled || menu !== null || sheet;
  return (
    <header
      className={clsx('sticky top-0 z-50 transition-colors duration-300', solid ? 'bg-paper' : 'bg-transparent')}
      onKeyDown={steer}
      onBlur={(event) => {
        if (menu && !event.currentTarget.contains(event.relatedTarget)) close(60);
      }}
    >
      <div className="wrap">
        <div ref={bar} className="relative flex h-[4.5rem] items-center" onMouseLeave={() => setPointed(-1)}>
          <a href="#top" aria-label="AppServ, back to the top" className="-ml-1 rounded-md p-1 text-red" onClick={() => setSheet(false)}>
            <Lockup className="h-[1.95rem] w-auto" title="AppServ" />
          </a>
          <nav aria-label="Main" className="ml-9 hidden h-full items-stretch lg:flex">
            {LINKS.map((link, index) => {
              const look = clsx(
                'flex h-full items-center gap-1 px-3.5 text-[0.9688rem] font-[480] tracking-[-0.01em] transition-colors duration-200',
                under === index ? 'text-ink' : 'text-ink-2 hover:text-ink'
              );
              const point = () => setPointed(index);
              return link.menu ? (
                <button
                  key={link.label}
                  ref={(element) => void (items.current[index] = element)}
                  type="button"
                  aria-expanded={menu === link.menu}
                  aria-controls={`menu-${link.menu}`}
                  className={look}
                  onPointerEnter={(event) => {
                    point();
                    if (event.pointerType === 'mouse') open(link.menu!);
                  }}
                  onPointerLeave={(event) => event.pointerType === 'mouse' && close(160)}
                  onClick={(event) => {
                    // a mouse has already opened it by pointing; a click then should not shut it in the visitor's face
                    if (menu === link.menu && event.detail === 0) close();
                    else open(link.menu!);
                  }}
                >
                  {link.label}
                  <ChevronDownIcon aria-hidden className={clsx('size-3.5 transition-transform duration-300', menu === link.menu && 'rotate-180')} />
                </button>
              ) : (
                <a
                  key={link.label}
                  ref={(element) => void (items.current[index] = element)}
                  href={link.href}
                  aria-current={current === index ? 'true' : undefined}
                  className={look}
                  onPointerEnter={() => {
                    point();
                    close();
                  }}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ButtonLink href="#contact" size="sm" className={clsx(sheet && 'invisible')} onClick={() => setSheet(false)}>
              Book a demo
            </ButtonLink>
            <button
              type="button"
              aria-expanded={sheet}
              aria-controls="menu-sheet"
              aria-label={sheet ? 'Close the menu' : 'Open the menu'}
              onClick={() => setSheet((now) => !now)}
              className="relative -mr-2 grid size-11 place-items-center rounded-lg lg:hidden"
            >
              <span aria-hidden className={clsx('absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-out', sheet ? 'rotate-45' : '-translate-y-[3.5px]')} />
              <span aria-hidden className={clsx('absolute h-[1.5px] w-5 bg-ink transition-transform duration-300 ease-out', sheet ? '-rotate-45' : 'translate-y-[3.5px]')} />
            </button>
          </div>

          <m.span
            aria-hidden
            initial={false}
            animate={{ x: star.x, opacity: star.on ? 1 : 0, scale: star.on ? 1 : 0.2, rotate: star.on ? 0 : -90 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, opacity: { duration: 0.2 } }}
            className="pointer-events-none absolute -bottom-[7px] -left-[7px] z-20 hidden size-3.5 text-red lg:block"
          >
            <Star className="size-full" />
          </m.span>

          <m.div
            initial={false}
            animate={{ x: shape.x, width: shape.width, height: shape.height, opacity: menu ? 1 : 0, y: menu ? 0 : -6 }}
            transition={{ type: 'spring', stiffness: 380, damping: 38, opacity: { duration: 0.18 } }}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={(event) => event.pointerType === 'mouse' && close(160)}
            style={{ pointerEvents: menu ? 'auto' : 'none', visibility: menu ? 'visible' : undefined }}
            className="absolute left-0 top-[calc(100%+0.65rem)] hidden overflow-hidden rounded-xl bg-paper shadow-float lg:block"
          >
            {(Object.keys(MENUS) as MenuId[]).map((id) => {
              const Body = MENUS[id];
              return (
                <div
                  key={id}
                  id={`menu-${id}`}
                  ref={(element) => void (bodies.current[id] = element)}
                  inert={menu !== id}
                  className={clsx(
                    'absolute left-0 top-0 transition-[opacity,transform] duration-300 ease-out',
                    menu === id ? 'opacity-100' : clsx('opacity-0', id === 'product' ? '-translate-x-6' : 'translate-x-6')
                  )}
                >
                  <Body onPick={() => close()} />
                </div>
              );
            })}
          </m.div>
        </div>
      </div>
      <div aria-hidden className={clsx('h-px origin-left bg-rule transition-[transform,opacity] duration-700 ease-out', solid ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0')} />

      <div
        id="menu-sheet"
        inert={!sheet}
        className={clsx('absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto bg-paper transition-[opacity,visibility] duration-300 lg:hidden', sheet ? 'visible opacity-100' : 'invisible opacity-0')}
      >
        <nav aria-label="Menu" className="wrap flex min-h-full flex-col pb-8 pt-4">
          <ul>
            {LINKS.map((link, index) => (
              <li
                key={link.label}
                style={{ transitionDelay: sheet ? `${60 + index * 45}ms` : '0ms' }}
                className={clsx('border-b border-rule transition-[opacity,transform] duration-500 ease-out', sheet ? '' : 'translate-y-4 opacity-0')}
              >
                <a href={link.href} onClick={() => setSheet(false)} className="flex items-center justify-between py-4 text-[1.75rem] font-[540] leading-none tracking-[-0.04em]">
                  {link.label}
                  <Star className={clsx('size-3.5 text-red transition-opacity', current === index ? '' : 'opacity-0')} />
                </a>
              </li>
            ))}
          </ul>
          <ButtonLink href="#contact" arrow className="mt-8" onClick={() => setSheet(false)}>
            Book a demo
          </ButtonLink>
          <Button tone="line" className="mt-3" onClick={() => setSheet(false)}>
            Close the menu
          </Button>
        </nav>
      </div>
    </header>
  );
}
