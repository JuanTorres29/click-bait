import { describe, expect, it } from 'vitest';
import { STEP, solveMatrix, solveRound } from '../src/equilibrium.ts';
import { Habits } from '../src/habits.ts';
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Round, thiefWins } from '../src/rules.ts';

/** A small repeatable random generator, so a failing test fails every time. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

interface Player {
  act(round: Round): void;
}

function play(thief: Player, guard: Player): Round {
  const round = new Round();
  while (!round.outcome) {
    thief.act(round);
    guard.act(round);
    round.advance(round.t + 1 / 60);
  }
  return round;
}

/** Rounds won by the thief, out of `n`, letting the house learn along the way if asked to. */
function thiefRate(n: number, make: (habits: Habits, random: () => number) => [Player, Player], learn: 'thief' | 'guard' | null, seed = 7): number {
  const random = seeded(seed);
  const habits = new Habits();
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const [thief, guard] = make(habits, random);
    const round = play(thief, guard);
    if (thiefWins(round.outcome!)) wins++;
    if (learn === 'thief') habits.learnThief(round.events);
    if (learn === 'guard') habits.learnGuard(round.events);
  }
  return wins / n;
}

/** Someone who always goes straight for it. */
const greedy = (): Player => ({ act: (r) => r.press() });
/** Someone who always fakes the first click and always means the second. */
const oneFake = (): Player => {
  let step = 0;
  return {
    act(r) {
      if (step === 0) { r.press(); step = 1; }
      else if (step === 1 && r.t >= 0.15) { r.release(); step = 2; }
      else if (step === 2 && r.t >= 1.6) { r.press(); step = 3; }
    },
  };
};
/** Someone who switches the light on at the first click, every time. */
const nervous = (): Player => ({
  act(r) {
    const v = r.view;
    if (v.lastSound !== null && r.t >= v.lastSound + 0.45) r.flash();
  },
});

describe('the perfect bluff', () => {
  it('solves matching pennies', () => {
    const { row, value } = solveMatrix([[1, 0], [0, 1]], 5000);
    expect(value).toBeCloseTo(0.5, 2);
    expect(row[0]).toBeCloseTo(0.5, 1);
  });

  it('makes ten seconds a fair round, and shorter clocks unfair', () => {
    const { open } = solveRound(10, 8000);
    expect(open[40]!.value).toBeCloseTo(0.5, 1);
    expect(open[28]!.value).toBeLessThan(0.36);
  });

  it('has a simple answer: with time for k more fakes, k/(k+2), and k/(k+1) with the half saved', () => {
    const { open, half } = solveRound(10, 8000);
    // A fake takes the two seconds in which the light may come, and one step more
    const fakes = (left: number, need: number) => Math.max(0, Math.floor((left - need) / 2.25 + 1e-9));
    open.forEach((node, i) => {
      const k = fakes(i * STEP, 4);
      expect(node.value).toBeCloseTo(k / (k + 2), 1);
    });
    half.forEach((node, i) => {
      const k = fakes(i * STEP, 2);
      expect(node.value).toBeCloseTo(k / (k + 1), 1);
    });
  });
});

describe('the house', () => {
  it('is even against itself', () => {
    const rate = thiefRate(4000, (h, r) => [new HouseThief(h, r), new HouseGuard(h, r)], null);
    expect(rate).toBeGreaterThan(0.44);
    expect(rate).toBeLessThan(0.56);
  });

  it('learns to catch someone who always goes straight for it', () => {
    const rate = thiefRate(300, (h, r) => [greedy(), new HouseGuard(h, r)], 'thief');
    expect(rate).toBeLessThan(0.15);
  });

  it('learns that the second click is the real one', () => {
    const rate = thiefRate(300, (h, r) => [oneFake(), new HouseGuard(h, r)], 'thief');
    expect(rate).toBeLessThan(0.15);
  });

  it('learns to bait someone who jumps at the first click', () => {
    const rate = thiefRate(300, (h, r) => [new HouseThief(h, r), nervous()], 'guard');
    expect(rate).toBeGreaterThan(0.85);
  });
});
