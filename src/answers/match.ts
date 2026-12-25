/**
 * Finds the answer to a typed question, in the browser and without a language model. Each word is reduced to its
 * meaning (words.ts), rare meanings count for more, and a question is compared with every way of asking that
 * answers.ts lists. When two answers are close, or the match is weak, it asks instead of guessing.
 */
import { type Answer, ANSWERS, answerOf } from './answers';
import { GREETING, SAME, SMALL, THANKS } from './words';

export type Found =
  | { kind: 'answer'; answer: Answer; score: number }
  | { kind: 'choose'; answers: Answer[]; score: number }
  | { kind: 'greeting' | 'thanks' | 'none' };

/** From here up it answers. */
const SURE = 0.52;
/** From here up it offers the closest questions. */
const MAYBE = 0.2;
/** Two answers closer together than this are both offered. */
const CLOSE = 0.07;
/** What a word it has never seen weighs, and how many of them count. */
const UNKNOWN = 1.5;
const UNKNOWN_MOST = 3;

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/(\d)-(?=[a-z])/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    /* Words of respect and question marks in word form. They land in the middle of phrases: "ano po ba ang". */
    .replace(/\b(?:po|opo|ho|ba)\b/g, ' ')
    .replace(/ +/g, ' ')
    .trim();

const MEANING = new Map<string, string>();
for (const [name, words] of Object.entries(SAME)) {
  MEANING.set(name, name);
  for (const word of words) MEANING.set(plain(word), name);
}
const LONGEST = Math.max(...[...MEANING.keys()].map((key) => key.split(' ').length));
const SINGLE = [...MEANING.keys()].filter((key) => !key.includes(' '));

/** Letters to add, drop, change or swap to get from one word to the other. */
function distance(a: string, b: string, most: number) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      let cost = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + change);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2]! + 1);
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

/** The word without the Tagalog endings and beginnings that people attach to any word, English ones included. */
function* roots(word: string) {
  yield word;
  if (word.endsWith('s') && word.length > 3) yield word.slice(0, -1);
  if (word.endsWith('ng') && word.length > 5) yield word.slice(0, -2);
  if (word.endsWith('g') && word.length > 5) yield word.slice(0, -1);
  const start = /^(?:makapag|nakapag|ipag|ipa|mag|nag|pag|naka|maka|pang|ma|na|pa|i)(.{4,})$/.exec(word);
  if (start) {
    yield start[1]!;
    /* "nagiimport", "nagdedeliver": the first sound said twice. */
    if (start[1]![0] === start[1]![1]) yield start[1]!.slice(1);
    if (start[1]!.slice(0, 2) === start[1]!.slice(2, 4)) yield start[1]!.slice(2);
  }
}

function meaningOf(word: string): string | undefined {
  for (const root of roots(word)) {
    const known = MEANING.get(root);
    if (known) return known;
  }
  if (word.length < 5 || /\d/.test(word)) return undefined;
  const most = word.length < 10 ? 1 : 2;
  let best: string | undefined;
  let nearest = most + 1;
  for (const key of SINGLE) {
    if (key.length < 5 || key[0] !== word[0]) continue;
    const far = distance(word, key, most);
    if (far < nearest) [nearest, best] = [far, MEANING.get(key)];
  }
  return best;
}

/** The meanings in a text, and the number of words it does not know. */
function read(text: string) {
  const words = plain(text).split(' ').filter(Boolean);
  const meanings = new Set<string>();
  let unknown = 0;
  for (let at = 0; at < words.length; ) {
    let taken = 0;
    for (let size = Math.min(LONGEST, words.length - at); size > 1 && !taken; size--) {
      const known = MEANING.get(words.slice(at, at + size).join(' '));
      if (known) {
        meanings.add(known);
        taken = size;
      }
    }
    if (!taken) {
      const word = words[at]!;
      const known = MEANING.get(word) ?? (SMALL.has(word) ? '' : meaningOf(word));
      if (known) meanings.add(known);
      else if (known === undefined && !/^\d{1,3}$/.test(word)) unknown += 1;
      taken = 1;
    }
    at += taken;
  }
  return { words, meanings, unknown };
}

const BOOK = ANSWERS.map((answer) => {
  const asks = [answer.q, ...answer.asks].map((ask) => read(ask).meanings).filter((ask) => ask.size);
  return { answer, asks, all: new Set(asks.flatMap((ask) => [...ask])) };
});

/** A meaning that few answers share says more about which one is wanted. */
const WEIGHT = new Map<string, number>();
for (const name of Object.keys(SAME)) {
  const shared = BOOK.filter((one) => one.all.has(name)).length;
  WEIGHT.set(name, Math.log(1 + ANSWERS.length / Math.max(shared, 1)));
}
const weigh = (names: Iterable<string>) => {
  let sum = 0;
  for (const name of names) sum += WEIGHT.get(name) ?? 0;
  return sum;
};

function rank(text: string) {
  const { meanings, unknown } = read(text);
  const asked = weigh(meanings) + Math.min(unknown, UNKNOWN_MOST) * UNKNOWN;
  if (!meanings.size) return [];
  return BOOK.map(({ answer, asks, all }) => {
    const covered = weigh([...meanings].filter((name) => all.has(name))) / asked;
    let nearest = 0;
    for (const ask of asks) {
      const both = weigh([...meanings].filter((name) => ask.has(name)));
      nearest = Math.max(nearest, (2 * both) / (asked + weigh(ask)));
    }
    return { answer, score: (covered + nearest) / 2 };
  })
    .filter((one) => one.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function find(text: string): Found {
  const { words, meanings, unknown } = read(text);
  if (!meanings.size && !unknown) {
    /* "Ano ba talaga itong AppServ": small words only, around the name. */
    if (words.includes('appserv')) return { kind: 'answer', answer: answerOf('what'), score: 1 };
    if (words.some((word) => GREETING.has(word))) return { kind: 'greeting' };
    if (words.some((word) => THANKS.has(word))) return { kind: 'thanks' };
  }
  /* A long message is read whole and sentence by sentence, and the clearest part decides. */
  const parts = [text, ...text.split(/[.!?;\n]+/)].filter((part) => part.trim());
  const best = parts.map(rank).reduce((a, b) => ((b[0]?.score ?? 0) > (a[0]?.score ?? 0) ? b : a), []);
  const top = best[0];
  if (!top || top.score < MAYBE) return { kind: 'none' };
  const rivals = best.filter((one) => top.score - one.score < CLOSE);
  if (top.score >= SURE && rivals.length === 1) return { kind: 'answer', answer: top.answer, score: top.score };
  return { kind: 'choose', answers: best.filter((one) => one.score >= MAYBE * 0.75).slice(0, 3).map((one) => one.answer), score: top.score };
}
