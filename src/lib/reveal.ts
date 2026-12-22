/**
 * Scroll reveals. One IntersectionObserver for the page: an element with `ref={reveal}` and a `data-reveal`,
 * `data-lines` or `data-rule` attribute gets `data-in` the first time it is seen, and CSS does the rest.
 */
let observer: IntersectionObserver | undefined;

function shared() {
  /* Long delays are for the entrance of the page. Once that is over, what you scroll to should answer at once. */
  if (!observer) setTimeout(() => document.documentElement.classList.add('settled'), 2400);
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-in', '');
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.01 }
  );
  return observer;
}

export function reveal(element: Element | null) {
  if (!element) return;
  shared().observe(element);
  return () => observer?.unobserve(element);
}

/** The delay of a staggered reveal, for `style`. */
export const after = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;
