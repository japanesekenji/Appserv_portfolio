/**
 * The planned assistant. Clearly labelled as a plan: the answers are written here, over the same sample company as the
 * rest of the page, so every figure in them can be found in the previews above.
 */
import clsx from 'clsx';
import { ArrowUpIcon } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Star } from '@/components/Logo';
import { Headline, Rise } from '@/components/type';
import { useOnScreen, useReducedMotion } from '@/lib/hooks';

const DAYS = [['Biy', 41_380], ['Sab', 52_905], ['Lin', 38_460], ['Lun', 47_215], ['Mar', 44_870], ['Miy', 51_330], ['Huw', 58_240]] as const;

function Week({ sunday = 'Lin' }: { sunday?: string }) {
  const most = Math.max(...DAYS.map(([, value]) => value));
  return (
    <div className="mt-3 rounded-xl border border-app-line p-4">
      <div className="flex h-24 items-end justify-around gap-2">
        {DAYS.map(([day, value], index) => (
          <div key={day} title={`₱${value.toLocaleString('en-PH')}.00`} className={clsx('mx-auto w-full max-w-7 flex-1 rounded-t-[4px]', index === DAYS.length - 1 ? 'bg-app-green' : 'bg-app-grey')} style={{ height: `${(value / most) * 100}%` }} />
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 border-t border-app-line pt-1.5 text-center text-[0.6875rem] text-app-dim">
        {DAYS.map(([day]) => <span key={day} className="flex-1">{day === 'Lin' ? sunday : day}</span>)}
      </div>
    </div>
  );
}

function Lines({ rows, total }: { rows: [string, string, string][]; total?: [string, string] }) {
  return (
    <div className="mt-3 rounded-xl border border-app-line px-4 py-1 text-sm">
      {rows.map(([name, note, value]) => (
        <div key={name} className="flex items-baseline gap-3 border-b border-app-line/70 py-2.5 last:border-0">
          <span className="font-medium">{name}</span>
          <span className="flex-1 truncate text-[0.8125rem] text-app-dim">{note}</span>
          <span>{value}</span>
        </div>
      ))}
      {total ? (
        <div className="flex justify-between border-t border-app-line py-2.5 font-semibold"><span>{total[0]}</span><span>{total[1]}</span></div>
      ) : null}
    </div>
  );
}

const ASKS: { language: string; ask: string; reply: string; card: ReactNode }[] = [
  {
    language: 'Tagalog',
    ask: 'Magkano ang benta natin kahapon?',
    reply: '₱58,240.00 kahapon, mula sa 19 na invoice. Mas mataas nang 13% kaysa noong Miyerkules.',
    card: <Week />,
  },
  {
    language: 'Taglish',
    ask: 'Paki-record, bumili tayo ng 20 sacks ng sugar kay Santos Trading, ₱2,450 each.',
    reply: 'Heto ang draft. Paki-check muna bago i-submit.',
    card: (
      <>
        <Lines rows={[['Santos Trading', 'Supplier', ''], ['Sugar, 50 kg', '20 sacks × ₱2,450.00', '₱49,000.00']]} total={['Total', '₱49,000.00']} />
        <div aria-hidden className="mt-3 flex gap-2 text-sm font-medium">
          <span className="rounded-md bg-app-primary px-3.5 py-2 text-white">Submit</span>
          <span className="rounded-md border border-app-input px-3.5 py-2 shadow-xs">Edit</span>
        </div>
      </>
    ),
  },
  {
    language: 'Taglish',
    ask: 'Sino ang may bagong overdue na invoice ngayong linggo?',
    reply: 'Tatlo ang bagong overdue ngayong linggo, ₱65,330.00 lahat.',
    card: (
      <Lines
        rows={[
          ['Silangan Store', '5 araw', '₱31,200.00'],
          ['Habagat Canteen', '3 araw', '₱21,680.00'],
          ['Amihan Food Stalls', '1 araw', '₱12,450.00'],
        ]}
      />
    ),
  },
  {
    language: 'Taglish',
    ask: 'Ilan na lang ang stock ng mantika sa Cebu?',
    reply: '280 bote sa Cebu branch. 48 ang naka-reserve, kaya 232 pa ang puwedeng ibenta.',
    card: <Lines rows={[['On hand', 'Cooking oil, 1 L', '280'], ['Reserved', '', '48'], ['Available', '', '232']]} />,
  },
  {
    language: 'Cebuano',
    ask: 'Pila ang halin nato gahapon?',
    reply: '₱58,240.00 gahapon, gikan sa 19 ka invoice.',
    card: <Week sunday="Dom" />,
  },
];

type Stage = 'typing' | 'thinking' | 'answered';

export function Assistant() {
  const root = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(root, { threshold: 0.35 });
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<Stage>('answered');
  const [typed, setTyped] = useState(0);
  const [picked, setPicked] = useState(false);
  const one = ASKS[at]!;

  const ask = (index: number) => {
    setAt(index);
    setTyped(0);
    setStage(still ? 'answered' : 'typing');
  };

  /* Typing, a short think, the answer, and then the next question until the visitor picks one. */
  useEffect(() => {
    if (!seen || still) return;
    let timer: ReturnType<typeof setTimeout>;
    if (stage === 'typing') {
      timer = typed < one.ask.length ? setTimeout(() => setTyped((now) => now + 1), 24) : setTimeout(() => setStage('thinking'), 320);
    } else if (stage === 'thinking') {
      timer = setTimeout(() => setStage('answered'), 850);
    } else if (!picked) {
      timer = setTimeout(() => ask((at + 1) % ASKS.length), 5600);
    }
    return () => clearTimeout(timer);
  });

  return (
    <section id="assistant" aria-labelledby="assistant-title" className="border-t border-rule">
      <div className="wrap section-y grid items-center grid-cols-1 gap-x-[clamp(3rem,7vw,7rem)] gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div>
          <Headline id="assistant-title" lines={['Ask it in Taglish.', 'Coming in 2027.']} />
          <Rise as="p" delay={160} className="lede mt-7 max-w-[32rem] text-ink-2">
            From April to September 2027 we are building an assistant that understands how people here actually talk. Ask a
            question or hand it a task, in Tagalog, Taglish and other Philippine languages.
          </Rise>
          <Rise delay={240} className="mt-9">
            <ul aria-label="Try a question">
              {ASKS.map((item, index) => (
                <li key={item.ask} className="border-t border-rule last:border-b">
                  <button
                    type="button"
                    aria-pressed={index === at}
                    onClick={() => {
                      setPicked(true);
                      ask(index);
                      if (!seen) root.current?.scrollIntoView({ block: 'center' }); // on a phone the answer is below the list
                    }}
                    className="group/ask flex w-full items-baseline gap-3 py-3 text-left"
                  >
                    <Star className={clsx('size-2.5 shrink-0 text-red transition-[transform,opacity] duration-500 ease-out', index === at ? '' : '-rotate-90 scale-0 opacity-0')} />
                    <span className={clsx('min-w-0 flex-1 transition-[color,transform] duration-300 ease-out', index === at ? 'text-ink' : '-translate-x-[1.375rem] text-ink-2 group-hover/ask:text-ink')} lang={item.language === 'Cebuano' ? 'ceb' : 'tl'}>
                      {item.ask}
                    </span>
                    <span className="text-[0.8125rem] text-note">{item.language}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Rise>
        </div>

        <Rise y={40}>
          <div ref={root} className="app flex h-[31rem] flex-col rounded-2xl bg-app-bg shadow-window">
            <div className="flex items-center justify-between gap-3 border-b border-app-line/70 px-5 py-3.5">
              <p className="flex items-center gap-2 text-[0.9375rem] font-semibold"><Star className="size-3 text-red" /> Assistant</p>
              <p className="rounded-md border border-app-warning-line bg-app-warning-soft px-2 py-0.5 text-xs font-medium text-app-warning">Planned <span className="max-[359px]:hidden">for Q2 to Q3</span> 2027</p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-5 py-5">
              {stage !== 'typing' ? (
                <p key={`ask-${at}`} lang="tl" className={clsx('max-w-[85%] self-end rounded-2xl rounded-br-md bg-app-primary px-4 py-2.5 text-white', !still && (picked || at > 0) ? 'bubble' : '')}>{one.ask}</p>
              ) : null}
              {stage === 'thinking' ? <Star className="size-4 animate-spin text-red [animation-duration:1.4s]" /> : null}
              {stage === 'answered' ? (
                <div key={`reply-${at}`} lang="tl" className={clsx('max-w-[92%]', !still && (picked || at > 0) ? 'bubble' : '')}>
                  <p className="text-[0.9375rem] leading-relaxed">{one.reply}</p>
                  {one.card}
                </div>
              ) : null}
            </div>
            <div className="px-4 pb-4">
              <div aria-hidden className="flex items-center gap-3 rounded-xl border border-app-input py-2 pl-4 pr-2 shadow-xs">
                <span className="min-h-[1.4rem] min-w-0 flex-1 truncate">
                  {stage === 'typing' ? one.ask.slice(0, typed) : <span className="text-app-dim">Magtanong o mag-utos</span>}
                  {stage === 'typing' ? <span className="ml-px inline-block h-4 w-px translate-y-[3px] bg-app-fg" /> : null}
                </span>
                <span className={clsx('grid size-8 place-items-center rounded-lg text-white transition-colors', stage === 'typing' ? 'bg-app-primary' : 'bg-app-grey')}>
                  <ArrowUpIcon className="size-4" />
                </span>
              </div>
            </div>
          </div>
        </Rise>
      </div>
    </section>
  );
}
