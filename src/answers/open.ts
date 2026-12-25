/** Lets any part of the page open Quick answers. */
const door = new EventTarget();

export const openAnswers = () => void door.dispatchEvent(new Event('open'));

export function onOpenAnswers(listener: () => void) {
  door.addEventListener('open', listener);
  return () => door.removeEventListener('open', listener);
}
