/**
 * Quick answers: a button in the corner, and behind it a panel that finds a prepared answer to a typed question. All of
 * it runs in the browser. Nothing is sent anywhere unless the visitor chooses to email a question.
 */
import clsx from 'clsx';
import { ArrowRightIcon, ArrowUpIcon, XIcon } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ButtonLink } from '@/components/Button';
import { Star } from '@/components/Logo';
import { site } from '@/config/site';
import { useMedia, useReducedMotion } from '@/lib/hooks';

import { type Answer, answerOf, STARTERS } from './answers';
import { find, type Found } from './match';
import { onOpenAnswers } from './open';

interface Turn {
  /** What the visitor typed or picked. */
  ask: string;
  found: Found;
  /** Picked from a list, so the answer does not have to repeat the question. */
  picked?: boolean;
}

/** What arrives is visible from its first moment, so it can take the focus. What leaves is hidden once it has faded. */
const ARRIVING = 'transition-[opacity,translate,scale]';
const LEAVING = 'invisible transition-[opacity,translate,scale,visibility]';

const mail = (question: string) => `mailto:${site.email}?subject=${encodeURIComponent('A question from the AppServ website')}&body=${encodeURIComponent(question)}`;

export function QuickAnswers() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const launcher = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const still = useReducedMotion();
  const narrow = useMedia('(width < 64rem)');
  const shown = useLauncher(narrow);

  useEffect(
    () =>
      onOpenAnswers(() => {
        opener.current = document.activeElement as HTMLElement | null;
        setOpen(true);
      }),
    []
  );

  /* With a mouse you type at once. On a touch screen the keyboard would cover the suggestions, so it waits for a tap. */
  useEffect(() => {
    if (!open) return;
    const target = window.matchMedia('(pointer: coarse)').matches ? title.current : input.current;
    target?.focus({ preventScroll: true });
  }, [open]);
  useKeyboardRoom(panel, open);

  /* A new question goes to the top of the panel, so its answer is read from the first line. */
  useLayoutEffect(() => {
    const last = log.current?.querySelector<HTMLElement>('[data-turn]:last-of-type');
    if (last) log.current!.scrollTo({ top: last.offsetTop - 20, behavior: still ? 'auto' : 'smooth' });
  }, [turns.length, still]);

  function close() {
    setOpen(false);
    const back = opener.current?.isConnected ? opener.current : launcher.current;
    opener.current = null;
    /* The button is back on the page after this render. */
    requestAnimationFrame(() => back?.focus({ preventScroll: true }));
  }
  const say = (turn: Turn) => setTurns((now) => [...now, turn]);
  const pick = (answer: Answer) => say({ ask: answer.q, found: { kind: 'answer', answer, score: 1 }, picked: true });

  function send(event: FormEvent) {
    event.preventDefault();
    const ask = text.trim();
    input.current?.focus({ preventScroll: true });
    if (!ask) return;
    say({ ask, found: find(ask) });
    setText('');
  }
  /** On a small screen the panel covers what a link points to. */
  const follow = () => narrow && setOpen(false);

  return (
    <>
      <button
        ref={launcher}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="quick-answers"
        inert={!shown || open}
        onClick={() => {
          opener.current = launcher.current;
          setOpen(true);
        }}
        className={clsx(
          'group/ask fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex h-12 items-center gap-2.5 rounded-lg bg-paper pl-4 pr-[1.15rem] text-[1.0625rem] font-[540] tracking-[-0.012em] shadow-float duration-300 ease-out hover:-translate-y-0.5 sm:bottom-6 sm:right-6 print:hidden',
          !shown || open ? `${LEAVING} translate-y-3 opacity-0` : ARRIVING
        )}
      >
        <Star className="size-3.5 text-red transition-transform duration-500 ease-out group-hover/ask:rotate-90" />
        <span className="max-sm:hidden">Quick answers</span>
        <span className="sm:hidden">Ask</span>
      </button>

      <div aria-hidden onClick={close} className={clsx('fixed inset-0 z-50 bg-ink/25 transition-[opacity,visibility] duration-300 sm:hidden', !open && 'invisible opacity-0')} />
      <div
        ref={panel}
        id="quick-answers"
        role="dialog"
        aria-labelledby="quick-answers-title"
        inert={!open}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          close();
        }}
        className={clsx(
          'answers fixed z-50 flex flex-col overflow-hidden bg-paper shadow-window duration-[400ms] ease-out print:hidden',
          'inset-x-0 rounded-t-2xl sm:left-auto sm:right-6 sm:w-[25rem] sm:origin-bottom-right sm:rounded-2xl',
          open ? ARRIVING : `${LEAVING} opacity-0 max-sm:translate-y-10 sm:translate-y-3 sm:scale-[0.97]`
        )}
      >
        <div className="flex items-center gap-2.5 border-b border-rule py-2 pl-5 pr-2">
          <Star className="size-3.5 shrink-0 text-red" />
          <div className="min-w-0 flex-1 py-1">
            <h2 ref={title} id="quick-answers-title" tabIndex={-1} className="font-[560] leading-tight tracking-[-0.014em] outline-none">
              Quick answers
            </h2>
            <p className="text-[0.8125rem] leading-snug text-note">Prepared answers, not an AI</p>
          </div>
          {turns.length ? (
            <button
              type="button"
              onClick={() => {
                setTurns([]);
                log.current?.scrollTo({ top: 0 });
                input.current?.focus({ preventScroll: true });
              }}
              className="h-11 rounded-lg px-3 text-[0.9375rem] text-ink-2 transition-colors duration-200 hover:text-ink"
            >
              Clear
            </button>
          ) : null}
          <button type="button" onClick={close} aria-label="Close" className="grid size-11 place-items-center rounded-lg text-ink-2 transition-colors duration-200 hover:text-ink">
            <XIcon className="size-[1.1rem]" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <div ref={log} data-log="" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 text-[0.9688rem] leading-[1.5]">
          <p className="text-ink-2">Pick a question or type your own. English or Taglish is fine.</p>
          <Rows label="Common questions" answers={STARTERS.map(answerOf)} onPick={pick} className="mt-3" />
          <div role="log" aria-label="Your questions and the answers">
            {turns.map((turn, index) => (
              <div key={index} data-turn="" className="pt-7">
                <p className="bubble ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-white [overflow-wrap:anywhere]">
                  <span className="sr-only">You asked: </span>
                  {turn.ask}
                </p>
                <div className="bubble mt-4">
                  <Reply turn={turn} onPick={pick} onLink={follow} onNone={() => say({ ask: 'None of these', found: { kind: 'none' }, picked: true })} original={turn.picked ? before(turns, index) : turn.ask} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={send} className="border-t border-rule px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex items-center gap-2 rounded-xl py-1.5 pl-4 pr-1.5 shadow-[inset_0_0_0_1px_var(--color-rule-2)] transition-shadow duration-200 focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)]">
            <input
              ref={input}
              value={text}
              onChange={(event) => setText(event.currentTarget.value)}
              aria-label="Your question"
              placeholder="Type your question"
              maxLength={300}
              autoComplete="off"
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-note focus-visible:outline-none"
            />
            <button type="submit" aria-label="Ask" className={clsx('grid size-9 shrink-0 place-items-center rounded-lg text-white transition-colors duration-200', text.trim() ? 'bg-ink' : 'bg-[#8a8a91]')}>
              <ArrowUpIcon className="size-[1.1rem]" aria-hidden />
            </button>
          </div>
          <p className="mt-2 text-center text-[0.8125rem] text-note short:hidden">What you type stays in this browser.</p>
        </form>
      </div>
    </>
  );
}

/** The typed question that a "None of these" belongs to. */
function before(turns: Turn[], index: number) {
  for (let at = index - 1; at >= 0; at--) if (!turns[at]!.picked) return turns[at]!.ask;
  return '';
}

function Rows({ label, answers, onPick, className }: { label: string; answers: Answer[]; onPick: (answer: Answer) => void; className?: string }) {
  return (
    <ul aria-label={label} className={className}>
      {answers.map((answer) => (
        <li key={answer.id} className="border-t border-rule last:border-b">
          <button type="button" onClick={() => onPick(answer)} className="group/row flex w-full items-center justify-between gap-4 py-2.5 text-left font-[480] tracking-[-0.01em]">
            <span className="transition-transform duration-300 ease-out group-hover/row:translate-x-1">{answer.q}</span>
            <ArrowRightIcon aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-note transition-colors duration-200 group-hover/row:text-red" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Reply({ turn, original, onPick, onLink, onNone }: { turn: Turn; original: string; onPick: (answer: Answer) => void; onLink: () => void; onNone: () => void }) {
  const { found } = turn;
  switch (found.kind) {
    case 'answer': {
      const { q, a, link, next } = found.answer;
      return (
        <>
          {/* Shows how the question was understood. */}
          {turn.picked ? null : <p className="mb-1 font-[560] tracking-[-0.012em]">{q}</p>}
          <p className="text-ink-2">{withMail(a)}</p>
          {link ? (
            <a href={link.href} onClick={onLink} className="arrow-link mt-3">
              {link.label}
              <ArrowRightIcon className="size-4" aria-hidden />
            </a>
          ) : null}
          {next?.length ? <Rows label="Related questions" answers={next.map(answerOf)} onPick={onPick} className="mt-5" /> : null}
        </>
      );
    }
    case 'choose':
      return (
        <>
          <p className="text-ink-2">Did you mean one of these?</p>
          <Rows label="Closest questions" answers={found.answers} onPick={onPick} className="mt-3" />
          <button type="button" onClick={onNone} className="mt-3 py-1 text-[0.9375rem] text-ink-2 underline decoration-rule-2 underline-offset-4 transition-colors duration-200 hover:text-ink">
            None of these
          </button>
        </>
      );
    case 'greeting':
      return <p className="text-ink-2">Hello! What would you like to know about AppServ? Ask about the price, BIR forms, or how to start.</p>;
    case 'thanks':
      return <p className="text-ink-2">You are welcome. Ask anything else, any time.</p>;
    case 'none':
      return (
        <>
          <p className="text-ink-2">I do not have an answer for that. Send it to our team by email, or book a call and ask them there.</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <ButtonLink href={mail(original)} size="sm">
              Email this question
            </ButtonLink>
            <ButtonLink href="#contact" size="sm" tone="line" onClick={onLink}>
              Book a call
            </ButtonLink>
          </div>
        </>
      );
  }
}

/** Makes the address in an answer a link. */
function withMail(text: string): ReactNode {
  const [start, end] = text.split(site.email);
  if (end === undefined) return text;
  return (
    <>
      {start}
      <a href={`mailto:${site.email}`} className="text-ink underline decoration-rule-2 underline-offset-4 hover:decoration-ink">
        {site.email}
      </a>
      {end}
    </>
  );
}

/** The button waits until the first screen has been read. On a small screen it also stays off the contact form. */
function useLauncher(narrow: boolean) {
  const [past, setPast] = useState(false);
  const [form, setForm] = useState(false);
  useEffect(() => {
    const look = () => setPast(window.scrollY > window.innerHeight * 0.45);
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);
  useEffect(() => {
    const contact = document.querySelector('#contact form');
    if (!contact) return;
    const io = new IntersectionObserver(([entry]) => setForm(Boolean(entry?.isIntersecting)));
    io.observe(contact);
    return () => io.disconnect();
  }, []);
  return past && !(narrow && form);
}

/** Phones lay their keyboard over the page. This lifts the panel above it and keeps it inside what is left. */
function useKeyboardRoom(panel: React.RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    const box = panel.current;
    if (!view || !box || !open) return;
    const fit = () => {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      /* A pinch zoom also shrinks the view. That is not a keyboard. */
      const keyboard = view.scale < 1.01 && covered > 80;
      box.style.setProperty('--lift', keyboard ? `${covered}px` : '0px');
      box.style.setProperty('--room', keyboard ? `${view.height}px` : '100dvh');
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
    };
  }, [panel, open]);
}
