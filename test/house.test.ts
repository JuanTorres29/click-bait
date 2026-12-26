import { describe, expect, it } from 'vitest';
import { STEP, solveMatrix, solveRound } from '../src/equilibrium.ts';
import { Habits } from '../src/habits.ts';
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { nodeAt } from '../src/house.ts';
import { Round, holds, thiefWins } from '../src/rules.ts';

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

const perfectValue = (left: number, halfSaved: boolean) => nodeAt(left, halfSaved).value;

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
/** Someone who waits until nobody can open the safe any more, and then taps the dial. */
const tooLate = (): Player => ({
  act(r) {
    if (r.holding) r.release();
    else if (r.t >= 6.2 && r.view.clicks === 0) r.press();
  },
});
/** Someone who clicks at the last useful moment, lets go at the clunk and stays on the pedestal. */
const afterTheClunk = (): Player => ({
  act(r) {
    if (r.view.halfSaved) r.release();
    else if (r.t >= 5.9) r.press();
  },
});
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

  it('lets the thief get away three times out of five, which is why the roles are swapped', () => {
    expect(solveRound(10, 8000).open[40]!.value).toBeCloseTo(0.6, 1);
  });

  it('has a simple answer: with time for k more fakes, (k+1)/(k+3), and (k+1)/(k+2) with the half saved', () => {
    const { open, half } = solveRound(10, 8000);
    // A fake takes the two seconds in which the light may come, and one step more
    const fakes = (left: number, need: number) => Math.floor((left - need) / 2.25 + 1e-9);
    open.forEach((node, i) => {
      const k = fakes(i * STEP, 4);
      expect(node.value).toBeCloseTo(k < 0 ? 0 : (k + 1) / (k + 3), 1);
    });
    half.forEach((node, i) => {
      const k = fakes(i * STEP, 2);
      expect(node.value).toBeCloseTo(k < 0 ? 0 : (k + 1) / (k + 2), 1);
    });
  });

  it('is what the house plays with: the saved solution is the one that comes out today', () => {
    const { open, half } = solveRound(10, 8000);
    open.forEach((node, i) => expect(perfectValue(i * STEP, false)).toBeCloseTo(node.value, 1));
    half.forEach((node, i) => expect(perfectValue(i * STEP, true)).toBeCloseTo(node.value, 1));
  });
});

describe('the house', () => {
  it('gets the three out of five against itself', () => {
    const rate = thiefRate(4000, (h, r) => [new HouseThief(h, r), new HouseGuard(h, r)], null);
    expect(rate).toBeGreaterThan(0.54);
    expect(rate).toBeLessThan(0.64);
  });

  it('counts the seconds: a click with no time left to open the safe never gets a light', () => {
    const rate = thiefRate(300, (h, r) => [tooLate(), new HouseGuard(h, r)], null);
    expect(rate).toBe(0);
  });

  it('is not an easy prey for someone who lets go at the clunk, and learns it', () => {
    const fresh = thiefRate(3000, (_, r) => [afterTheClunk(), new HouseGuard(new Habits(), r)], null);
    expect(fresh).toBeLessThan(0.4);
    expect(thiefRate(300, (h, r) => [afterTheClunk(), new HouseGuard(h, r)], 'thief')).toBeLessThan(0.15);
  });

  it('as the thief, never goes for a safe that it has no time to open', () => {
    const random = seeded(3);
    for (let i = 0; i < 2000; i++) {
      const round = play(new HouseThief(new Habits(), random), { act: () => undefined });
      // With nobody looking, only a last quick tap can be cut by the end of the clock
      if (round.outcome === 'late') expect(holds(round.events).every((h) => h.end !== 'end' || h.to - h.from < 0.25)).toBe(true);
    }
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
