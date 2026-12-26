/** The attract mode: three short rounds that explain the whole game to whoever walks by. */
import { Round } from './rules.ts';
import type { Words } from './text.ts';

type Move = 'hold' | 'let go' | 'light';
type Caption = keyof Words['demo'];

interface Script {
  moves: readonly (readonly [number, Move])[];
  captions: readonly (readonly [number, Caption])[];
}

const SCRIPTS: readonly Script[] = [
  {
    moves: [[0.9, 'hold'], [2.6, 'let go'], [4.7, 'hold'], [4.85, 'let go'], [6.5, 'light']],
    captions: [[0, 'hold'], [2.6, 'statue'], [4.4, 'hears'], [5.6, 'light']],
  },
  {
    moves: [[0.9, 'hold'], [1.05, 'let go'], [3, 'hold'], [4.7, 'light']],
    captions: [[0, 'hears'], [1.6, 'statue'], [3, 'hold'], [4, 'light']],
  },
  {
    moves: [[0.9, 'hold'], [1.05, 'let go'], [2.7, 'hold']],
    captions: [[0, 'hears'], [1.6, 'statue'], [2.7, 'hold'], [4.9, 'light']],
  },
];

export class Demo {
  round = new Round();
  private n = -1;
  private next = 0;

  /** Start the next script. */
  start(): Round {
    this.n = (this.n + 1) % SCRIPTS.length;
    this.next = 0;
    this.round = new Round();
    return this.round;
  }

  advance(dt: number): void {
    const { moves } = SCRIPTS[this.n]!;
    const to = this.round.t + dt;
    for (; this.next < moves.length && moves[this.next]![0] <= to; this.next++) {
      const [at, move] = moves[this.next]!;
      if (move === 'hold') this.round.press(at);
      else if (move === 'let go') this.round.release(at);
      else this.round.flash(at);
    }
    this.round.advance(to);
  }

  get caption(): Caption {
    let now: Caption = 'hold';
    for (const [at, caption] of SCRIPTS[this.n]!.captions) if (this.round.t >= at) now = caption;
    return now;
  }
}
