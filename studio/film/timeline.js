/**
 * When everything happens, in seconds. The picture and the soundtrack both read this file, so they cannot drift apart.
 * 100 beats a minute: one beat is 0.6 s, or 18 frames. b(16) is the start of bar five.
 */
export const BEAT = 0.6, SIX = BEAT / 4;
export const b = (n) => Math.round(n * BEAT * 1000) / 1000;

export const T = {
  // 1. one can
  open: [0, 1.5], land: b(1), spin: b(4), title1: b(3), price: b(5), scan: [b(6.5), b(8)], beep: b(8),
  print: [b(8.5), b(13.5)], steps: 20, coins: [b(11), b(11.25), b(11.75), b(12.25)], lift1: [b(14), b(17)],
  // 2. stock
  title2: b(17), sold: b(18), stockInk: [b(20), b(21.5)], sub2: b(20.5), lift2: [b(22.75), b(25)],
  // 3. the books, then the return
  title3: b(24.5), weights: [b(25), b(26), b(27)], ledgerInk: [b(25), b(28)], sub3: b(28), form: b(30), title4: b(31), push: [b(33), b(35)], roll: b(35), pull: [b(37.5), b(40)],
  shut: [b(39), b(40)],
  // 4. the paper runs through everything
  burst: b(40), dock: [40.5, 41, 41.5, 42, 42.5, 43].map(b), names: [b(41), b(41.5), b(42)],
  wake: [43, 44.5, 46, 50.5, 52, 53.5].map(b), leave: b(55),
  // 5. one set of records, then a closer look while the sun crosses the sky
  title5: b(56.5), title5b: b(58), look: [b(59.5), b(63)], glide: [b(62), b(70)], again: b(62.5), extra: b(67), sunset: [b(60), b(74)],
  // 6. closing time
  back: [b(69), b(73)], title6: b(72), shutters: Array.from({ length: 9 }, (_, i) => b(72 + i * 0.25)), fall: 0.42, on: b(76), title6b: b(77), dive: [b(77.6), b(83.4)],
  whip: [b(83), b(84.6)], cut: b(83.8),
  // 7. morning
  reveal: [b(83.8), b(88.5)], star: b(88), tag: b(89), mark: b(91), small: b(92), end: b(100),
};
/** Units the paper covers in a second once it runs, and the lift it needs for one room. */
export const RUN = 3.4 / b(1.5);
