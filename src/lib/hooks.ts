import { type RefObject, useEffect, useState, useSyncExternalStore } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribeTo(query: string) {
  return (notify: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', notify);
    return () => list.removeEventListener('change', notify);
  };
}

/** A media query, false while the page is rendered on the server. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    subscribeTo(query),
    () => window.matchMedia(query).matches,
    () => false
  );
}

export const useReducedMotion = () => useMedia(REDUCED);

/** True while the element is on the screen (or, with `once`, from the first time it is). */
export function useOnScreen(
  ref: RefObject<Element | null>,
  { once = false, margin = '0px', threshold = 0 }: { once?: boolean; margin?: string; threshold?: number } = {}
) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setOn(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { rootMargin: margin, threshold }
    );
    io.observe(element);
    return () => io.disconnect();
  }, [ref, once, margin, threshold]);
  return on;
}
