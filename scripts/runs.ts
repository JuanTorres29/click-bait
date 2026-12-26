// How long a solo run keeps the booth busy, and how the house does against three kinds of player.
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Habits } from '../src/habits.ts';
import { Round } from '../src/rules.ts';
import { Solo } from '../src/session.ts';

const RUNS = 3000;
/** Seconds between two rounds: the result and the name of the next role. */
const BETWEEN = 4.9;

interface Player {
  act(round: Round): void;
}

/** Holds or fakes, looks or waits: whatever the coin says. */
class CoinThief implements Player {
  private next = 0.5 + Math.random();
  private until = 0;

  act(round: Round): void {
    if (!round.holding && round.t >= this.next) {
      round.press();
      this.until = Math.random() < 0.5 ? round.t + 0.2 : Number.POSITIVE_INFINITY;
      this.next = round.t + 0.8 + Math.random() * 1.5;
    }
    if (round.holding && round.t >= this.until) round.release();
  }
}

class CoinGuard implements Player {
  private heard: number | null = null;
  private at = Number.POSITIVE_INFINITY;

  act(round: Round): void {
    const { lastSound } = round.view;
    if (lastSound !== this.heard) {
      this.heard = lastSound;
      this.at = Math.random() < 0.4 ? round.t + 0.4 + Math.random() * 0.8 : Number.POSITIVE_INFINITY;
    }
    if (round.t >= this.at) round.flash();
  }
}

const PEOPLE: Record<string, { thief: () => Player; guard: () => Player }> = {
  'the perfect bluff': {
    thief: () => new HouseThief(new Habits(), Math.random),
    guard: () => new HouseGuard(new Habits(), Math.random),
  },
  'a coin': { thief: () => new CoinThief(), guard: () => new CoinGuard() },
  // Goes straight for the safe and jumps at the first click
  'first time here': {
    thief: () => ({ act: (r) => void (r.t > 0.8 && r.press()) }),
    guard: () => ({ act: (r) => void (r.view.lastSound !== null && r.t >= r.view.lastSound + 0.5 && r.flash()) }),
  },
};

console.log('player              rounds   won   seconds   19 of 20 runs under');
for (const [name, person] of Object.entries(PEOPLE)) {
  const lengths: number[] = [];
  let rounds = 0;
  let won = 0;
  for (let i = 0; i < RUNS; i++) {
    const run = new Solo();
    let seconds = 0;
    while (!run.over) {
      const round = new Round();
      const thief = run.role === 'thief' ? person.thief() : new HouseThief(run.habits, Math.random);
      const guard = run.role === 'guard' ? person.guard() : new HouseGuard(run.habits, Math.random);
      while (!round.outcome) {
        thief.act(round);
        guard.act(round);
        round.advance(round.t + 1 / 60);
      }
      won += Number(run.record(round) > 0);
      seconds += round.t + BETWEEN;
    }
    rounds += run.played;
    lengths.push(seconds);
  }
  lengths.sort((a, b) => a - b);
  const mean = lengths.reduce((a, b) => a + b, 0) / RUNS;
  console.log(
    name.padEnd(18),
    (rounds / RUNS).toFixed(1).padStart(7),
    `${((100 * won) / rounds).toFixed(0)}%`.padStart(5),
    mean.toFixed(0).padStart(9),
    `${lengths[Math.floor(RUNS * 0.95)]!.toFixed(0)} s`.padStart(12),
  );
}
