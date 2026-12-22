/**
 * The film, behind a button. The picture in the button is the can of the first shot, already landed. It grows into the
 * player while the film starts from the empty shelf, so the can drops in as the player settles. Closing the player
 * shrinks the picture back into the button.
 */
import clsx from 'clsx';
import { MaximizeIcon, PauseIcon, PlayIcon, RotateCcwIcon, Volume2Icon, VolumeXIcon, XIcon } from 'lucide-react';
import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useMedia, useReducedMotion } from '@/lib/hooks';

import tallFilm from '../../brand/film/appserv-film-1080x1920-web.mp4';
import tallSmall from '../../brand/film/appserv-film-720x1280.mp4';
import wideSmall from '../../brand/film/appserv-film-1280x720.mp4';
import wideFilm from '../../brand/film/appserv-film-1920x1080-web.mp4';
import { Button, ButtonLink } from './Button';
import { Star } from './Logo';

const TITLE = 'One can of sardines';
const SECONDS = 60;
const UPRIGHT = '(max-aspect-ratio: 1/1)';
/** The two cuts run in step, so a phone that is turned changes from one to the other without losing its place. */
const CUTS = {
  wide: { ratio: 16 / 9, large: wideFilm, small: wideSmall },
  tall: { ratio: 9 / 16, large: tallFilm, small: tallSmall },
} as const;
/** How far down the tall picture the can stands. It starts out lined up with the can in the button. */
const CAN = 0.62;
const THUMB = 'image-set(url(/film/wide-256.avif) type("image/avif"), url(/film/wide-256.webp) type("image/webp"))';
const CORNER = 12;

/** iPhones have their own full screen for video. */
type Phone = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitExitFullscreen?: () => void };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The can at the size of the player, upright on an upright screen. */
function Poster({ className, hidden }: { className?: string; hidden?: boolean }) {
  return (
    <picture className="contents">
      <source media={UPRIGHT} type="image/avif" srcSet="/film/tall-720.avif" />
      <source media={UPRIGHT} type="image/webp" srcSet="/film/tall-720.webp" />
      <source type="image/avif" srcSet="/film/wide-1280.avif" />
      <img src="/film/wide-1280.webp" alt="" hidden={hidden} className={className} />
    </picture>
  );
}

/** The button for the first section. It is a link to the file, so it works before the page's script has loaded. */
export function WatchFilm({ className }: { className?: string }) {
  const still = useRef<HTMLSpanElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const [near, setNear] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [player, setPlayer] = useState<'closed' | 'open' | 'closing'>('closed');

  function approach(event: PointerEvent) {
    setNear(true);
    if (event.pointerType !== 'mouse' || reduced || !clip.current) return;
    clip.current.muted = true;
    clip.current.currentTime = 0;
    clip.current.play().catch(() => {});
  }
  function watch(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPlayer('open');
  }

  return (
    <>
      <ButtonLink href={wideFilm} tone="line" size="picture" play aria-haspopup="dialog" onPointerEnter={approach} onClick={watch} className={className}>
        <span ref={still} aria-hidden className={clsx('relative h-10 w-[4.45rem] shrink-0 overflow-hidden rounded-[5px] bg-rule', player === 'open' && 'invisible')}>
          <picture className="contents">
            <source type="image/avif" srcSet="/film/wide-256.avif" />
            <img src="/film/wide-256.webp" alt="" width={256} height={144} className="size-full object-cover" />
          </picture>
          {/* Pointed at, the can drops in again. The clip ends on the picture it covers. */}
          <video
            ref={clip}
            src="/film/peek.mp4"
            muted
            playsInline
            preload="none"
            tabIndex={-1}
            onPlaying={() => setPeeking(true)}
            className={clsx('absolute inset-0 size-full object-cover', !peeking && 'opacity-0')}
          />
          {near ? <Poster hidden /> : null}
        </span>
        <span className="mr-auto pl-1">Watch the film</span>
        <span className="figures text-[0.9375rem] font-normal text-note">
          <span aria-hidden>{clock(SECONDS)}</span>
          <span className="sr-only">1 minute</span>
        </span>
      </ButtonLink>
      {player === 'closed' ? null : <Player from={still} onLeave={() => setPlayer('closing')} onClose={() => setPlayer('closed')} />}
    </>
  );
}

/**
 * Keyframes between the still in the button (0) and the frame's own place (1). The window changes size and shape evenly,
 * corners included, and the picture always fills it.
 */
function journey(still: Element, frame: Element, down: number, place: (time: number) => number): Keyframe[] {
  const a = still.getBoundingClientRect();
  const b = frame.getBoundingClientRect();
  const corner = parseFloat(getComputedStyle(still).borderRadius);
  return Array.from({ length: 31 }, (_, step) => {
    const at = place(step / 30);
    const mix = (from: number, to: number) => from + (to - from) * at;
    const [width, height] = [mix(a.width, b.width), mix(a.height, b.height)];
    const scale = Math.max(width / b.width, height / b.height);
    const left = (b.width * scale - width) / 2;
    const top = (b.height * scale - height) * down;
    const cut = [top, left, b.height * scale - height - top, left].map((side) => `${side / scale}px`).join(' ');
    return {
      transform: `translate(${mix(a.x, b.x) - left - b.x}px, ${mix(a.y, b.y) - top - b.y}px) scale(${scale})`,
      clipPath: `inset(${cut} round ${mix(corner, CORNER) / scale}px)`,
    };
  });
}
/** Quick to leave the button and slow to settle. */
const arrive = (time: number) => 1 - (1 - time) ** 4;
const depart = (time: number) => (time < 0.5 ? 8 * time ** 4 : 1 - 8 * (1 - time) ** 4);

function Player({ from, onLeave, onClose }: { from: RefObject<HTMLElement | null>; onLeave: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  const entrance = useRef<Animation>(null);
  const last = useRef({ time: 0, playing: true, full: false });
  const reduced = useReducedMotion();
  const shape = useMedia(UPRIGHT) ? 'tall' : 'wide';
  const size = useMedia('(max-width: 599px), (max-height: 599px)') ? 'small' : 'large';
  const [cut, setCut] = useState<{ shape: 'wide' | 'tall'; size: 'small' | 'large' }>({ shape, size });
  const [full, setFull] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [started, setStarted] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [slow, setSlow] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [time, setTime] = useState(0);
  if (cut.shape !== shape && !full) setCut({ shape, size });
  const down = cut.shape === 'tall' ? CAN : 0.5;

  const play = () => void video.current?.play().catch(() => setPlaying(false));
  const toggle = () => (failed ? retry() : video.current?.paused ? play() : video.current?.pause());

  /* Once, when the player opens. The film has to start here, inside the click, or the browser will not play its sound. */
  useLayoutEffect(() => {
    const box = dialog.current!;
    if (!box.open) box.showModal();
    main.current?.focus({ preventScroll: true });
    play();
    const growth =
      reduced || !from.current ? box.animate({ opacity: [0, 1] }, 250) : frame.current!.animate(journey(from.current, frame.current!, down, arrive), 700);
    entrance.current = growth;
    return () => growth.cancel();
  }, []);

  useEffect(() => {
    const element = video.current!;
    const sync = () => setFull(document.fullscreenElement === element);
    const enter = () => setFull(true);
    const leave = () => setFull(false);
    document.addEventListener('fullscreenchange', sync);
    element.addEventListener('webkitbeginfullscreen', enter);
    element.addEventListener('webkitendfullscreen', leave);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      element.removeEventListener('webkitbeginfullscreen', enter);
      element.removeEventListener('webkitendfullscreen', leave);
    };
  }, []);
  /* In full screen the browser's own controls take over, keyboard included. */
  useEffect(() => {
    if (full) video.current?.focus({ preventScroll: true });
    else if (last.current.full) main.current?.focus({ preventScroll: true });
    last.current.full = full;
  }, [full]);

  /* A short wait passes without a word. */
  useEffect(() => {
    if (!waiting || !playing) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 500);
    return () => clearTimeout(timer);
  }, [waiting, playing]);

  function fill() {
    const element = video.current as Phone;
    if (!element.requestFullscreen) return element.webkitEnterFullscreen?.();
    setFull(true);
    element.requestFullscreen().catch(() => setFull(false));
  }

  function seek(to: number) {
    const element = video.current!;
    const again = element.ended;
    element.currentTime = Math.min(Math.max(to, 0), element.duration || SECONDS);
    setTime(element.currentTime);
    if (again) play();
  }

  function retry() {
    setFailed(false);
    setWaiting(true);
    video.current?.load();
    play();
  }

  async function close(shrink = true) {
    if (leaving) return;
    setLeaving(true);
    onLeave();
    const element = video.current!;
    const hush = setInterval(() => (element.volume = Math.max(0, element.volume - 0.1)), 25);
    const box = frame.current!;
    let exit: Animation;
    if (shrink && !reduced && from.current) {
      /* Closed while it still grows, it turns back from where it is. */
      const start = arrive(entrance.current?.effect?.getComputedTiming().progress ?? 1);
      entrance.current?.cancel();
      box.animate(journey(from.current, box, down, (time) => start * (1 - depart(time))), { duration: 460, fill: 'forwards' });
      exit = box.animate({ opacity: 0 }, { delay: 420, duration: 120, fill: 'forwards' });
    } else {
      exit = dialog.current!.animate({ opacity: 0 }, { duration: 300, fill: 'forwards' });
    }
    await exit.finished.catch(() => {});
    clearInterval(hush);
    /* Without a source the browser also stops loading the rest of the film. */
    element.removeAttribute('src');
    element.load();
    dialog.current?.close();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (full || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key];
    if (step) seek(video.current!.currentTime + step);
    else if (event.key === ' ' && !(event.target as Element).closest('button, a')) toggle();
    else return;
    event.preventDefault();
  }

  /* The rows wait until the page behind has faded. They leave with it. */
  const fade = clsx('transition-opacity duration-300', leaving ? 'opacity-0' : 'delay-200 starting:opacity-0');
  const control =
    'inline-flex h-(--foot) min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-[0.9375rem] font-[480] tracking-[-0.01em] text-ink-2 transition-colors duration-200 hover:text-ink';
  const MainIcon = ended ? RotateCcwIcon : playing ? PauseIcon : PlayIcon;
  const SoundIcon = muted ? VolumeXIcon : Volume2Icon;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="film-title"
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="film m-0 h-dvh max-h-none w-full max-w-none place-items-center overflow-hidden bg-transparent text-ink backdrop:bg-transparent open:grid"
      style={{ '--ratio': CUTS[cut.shape].ratio } as CSSProperties}
    >
      <div className={clsx('absolute inset-0 bg-paper transition-opacity duration-300 starting:opacity-0', leaving && 'opacity-0')} onClick={() => void close()} />
      <div className="film-column @container/film relative">
        <div className={clsx('flex h-(--top) items-center gap-3', fade)}>
          <h2 id="film-title" className="title truncate short:sr-only">
            {TITLE}
          </h2>
          <p className="hidden text-[0.9375rem] text-note @lg/film:block short:hidden">1 minute, with music</p>
          <button type="button" onClick={() => void close()} className={clsx(control, '-mr-3 ml-auto short:fixed short:right-(--pad) short:top-2')}>
            Close
            <XIcon className="size-[1.1rem]" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <div className="film-frame relative z-10">
          <div
            ref={frame}
            className="absolute inset-0 origin-top-left bg-[#c9c9c8] bg-[length:100%_auto] bg-no-repeat"
            style={{ clipPath: `inset(0px round ${CORNER}px)`, backgroundImage: THUMB, backgroundPositionY: `${CAN * 100}%` }}
          >
            <video
              ref={video}
              src={CUTS[cut.shape][cut.size]}
              aria-label={`${TITLE}, the AppServ film`}
              aria-describedby="film-words"
              playsInline
              preload="auto"
              muted={muted}
              controls={full}
              className="absolute inset-0 size-full cursor-pointer"
              onClick={full ? undefined : toggle}
              onDoubleClick={full ? undefined : fill}
              onPlay={() => {
                last.current.playing = true;
                setPlaying(true);
                setEnded(false);
              }}
              onPause={() => {
                last.current.playing = false;
                setPlaying(false);
              }}
              onPlaying={() => {
                setStarted(true);
                setWaiting(false);
              }}
              onWaiting={() => setWaiting(true)}
              onSeeked={() => setWaiting(false)}
              onTimeUpdate={({ currentTarget }) => {
                /* Changing the file sends the clock back to zero for a moment. The place is kept. */
                if (!currentTarget.readyState) return;
                last.current.time = currentTarget.currentTime;
                setTime(currentTarget.currentTime);
              }}
              onLoadedMetadata={({ currentTarget }) => {
                if (!last.current.time) return;
                currentTarget.currentTime = last.current.time;
                if (last.current.playing) play();
              }}
              onVolumeChange={({ currentTarget }) => setMuted(currentTarget.muted)}
              onEnded={({ currentTarget }) => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else if (full) (currentTarget as Phone).webkitExitFullscreen?.();
                if (extras.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true });
                setEnded(true);
              }}
              onError={() => setFailed(true)}
            />
            <Poster className={clsx('pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-300 starting:opacity-0', started && !leaving && 'opacity-0')} />
            {/* The browser refused to start it, so it waits for one more press. */}
            {!started && !playing && !failed ? (
              <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 grid size-18 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink text-white">
                <PlayIcon className="ml-1 size-7 fill-current" />
              </span>
            ) : null}
            {failed ? (
              <div role="alert" className="absolute inset-0 grid place-content-center justify-items-center gap-1 bg-paper p-6 text-center">
                <p className="title">The film did not load</p>
                <p className="text-ink-2">Check your connection, then try again.</p>
                <Button size="sm" className="mt-4" onClick={retry}>
                  Try again
                </Button>
              </div>
            ) : null}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgb(12_12_14/0.09)]" />
          </div>
        </div>

        <div className={clsx('h-(--line)', fade)}>
          <Timeline video={video} time={time} busy={slow} onSeek={seek} />
        </div>
        <div className={clsx('flex h-(--foot) items-center', fade)}>
          <button ref={main} type="button" onClick={toggle} className={clsx(control, '-ml-3')}>
            <MainIcon className={clsx('size-[1.1rem]', !ended && 'fill-current')} strokeWidth={ended ? 1.75 : 1.5} aria-hidden />
            <span className="min-w-[2.75rem] text-left">{ended ? 'Watch again' : playing ? 'Pause' : 'Play'}</span>
          </button>
          <p className={clsx('figures text-[0.9375rem] text-note', ended && '@max-md/film:hidden')}>
            <span role="status">{slow ? 'Loading' : ''}</span>
            {slow ? '' : `${clock(time)} / ${clock(SECONDS)}`}
          </p>
          {ended ? (
            <ButtonLink href="#contact" size="sm" arrow className="ml-auto" onClick={() => void close(false)}>
              Book a demo
            </ButtonLink>
          ) : (
            <div ref={extras} className="-mr-3 ml-auto flex">
              <button type="button" onClick={() => setMuted((now) => !now)} className={control}>
                <SoundIcon className="size-[1.15rem]" strokeWidth={1.75} aria-hidden />
                <span className="@max-md/film:sr-only">{muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button type="button" onClick={fill} className={control}>
                <MaximizeIcon className="size-[1.05rem]" strokeWidth={1.75} aria-hidden />
                <span className="@max-md/film:sr-only">Full screen</span>
              </button>
            </div>
          )}
        </div>
        <p id="film-words" className="sr-only">
          The film has music and no speech. A can of sardines is sold in a small store and the receipt prints. The receipt runs up through the stock shelf, the books and BIR Form 2550Q, then through all
          nine apps. The shutters close for the night, and in the morning the AppServ logo stands in the light. The words on the screen: One can of sardines, ₱28.00. The shelf knows: 720 cans are now 719.
          The books know: debit 28.00, credit 28.00. The BIR form knows: ₱3.00 more output tax. Nine apps, one set of records. Close up for the day. It is already in the books. Run your whole business on
          one set of records. Sample company and figures. AppServ is not affiliated with the BIR.
        </p>
      </div>
    </dialog>
  );
}

/** A hairline with the star from the logo riding it, over an ordinary range input. The star twinkles while the film loads. */
function Timeline({ video, time, busy, onSeek }: { video: RefObject<HTMLVideoElement | null>; time: number; busy: boolean; onSeek: (to: number) => void }) {
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let next = 0;
    const draw = () => {
      const element = video.current;
      if (element && line.current) {
        const { currentTime, buffered } = element;
        const long = element.duration || SECONDS;
        line.current.style.setProperty('--at', String(currentTime / long));
        line.current.style.setProperty('--got', String(buffered.length ? buffered.end(buffered.length - 1) / long : 0));
      }
      next = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(next);
  }, [video]);
  const rule = 'absolute left-0 top-1/2 h-px w-full origin-left';
  return (
    <div ref={line} className="relative h-full" style={{ '--at': 0, '--got': 0 } as CSSProperties}>
      <span className={clsx(rule, 'bg-rule')} />
      <span className={clsx(rule, 'bg-rule-2')} style={{ transform: 'scaleX(var(--got))' }} />
      <span className={clsx(rule, 'bg-ink')} style={{ transform: 'scaleX(var(--at))' }} />
      <input
        type="range"
        min={0}
        max={SECONDS}
        step="any"
        value={time}
        onChange={(event) => onSeek(event.currentTarget.valueAsNumber)}
        aria-label="Place in the film"
        aria-valuetext={`${Math.floor(time)} of ${SECONDS} seconds`}
        className="film-range peer absolute inset-y-0 -left-2 w-[calc(100%+1rem)] cursor-pointer opacity-0"
      />
      <span className="pointer-events-none absolute inset-0 *:transition-transform *:duration-300 peer-hover:*:scale-135 peer-active:*:scale-135 peer-focus-visible:*:outline-2" style={{ transform: 'translateX(calc(var(--at) * 100%))' }}>
        <Star className={clsx('absolute -left-[7px] top-[calc(50%-7px)] size-3.5 rounded-sm text-red outline-offset-3 outline-red', busy && 'animate-[twinkle_1.2s_var(--ease-in-out)_infinite]')} />
      </span>
    </div>
  );
}
