import { describe, expect, it } from 'vitest';
import { chance } from '../src/chance.ts';
import { Habits } from '../src/habits.ts';
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Round, thiefWins } from '../src/rules.ts';

/** The same luck on every run of the tests. */
function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('the chance the crowd sees', () => {
  it('starts at three out of five', () => {
    expect(chance(new Round())).toBeCloseTo(0.6, 1);
  });

  it('goes up while the guard lets a real hold go on', () => {
    const r = new Round();
    r.press(1);
    r.advance(1.3);
    const early = chance(r);
    r.advance(2.9);
    expect(chance(r)).toBeGreaterThan(early);
  });

  it('goes down while the guard ignores a fake', () => {
    const r = new Round();
    r.press(1);
    r.release(1.15);
    r.advance(1.4);
    const early = chance(r);
    r.advance(4.5);
    expect(chance(r)).toBeLessThan(early);
  });

  it('is zero when there is no time to open the safe', () => {
    const r = new Round();
    r.press(1);
    r.release(1.1);
    r.advance(8.5);
    expect(chance(r)).toBe(0);
    r.press();
    expect(chance(r)).toBe(0);
  });

  it('is zero for the second half too, when the clunk comes too late', () => {
    const r = new Round();
    r.press(6.5);
    r.advance(8.6);
    expect([r.view.halfSaved, chance(r)]).toEqual([true, 0]);
  });

  it('ends in all or nothing', () => {
    const caught = new Round();
    caught.press(1);
    caught.flash(1.6);
    caught.advance(3);
    expect([caught.outcome, chance(caught)]).toEqual(['busted', 0]);
    const away = new Round();
    away.press(1);
    away.advance(6);
    expect([away.outcome, chance(away)]).toEqual(['cleaned', 1]);
  });

  it('means what it says: of the rounds shown at 70%, the thief gets away in about 70%', () => {
    const random = dice(11);
    const bins = Array.from({ length: 5 }, () => ({ said: 0, got: 0, n: 0 }));
    for (let i = 0; i < 6000; i++) {
      const round = new Round();
      const thief = new HouseThief(new Habits(), random);
      const guard = new HouseGuard(new Habits(), random);
      const ask = 0.5 + random() * 6;
      let said: number | null = null;
      while (!round.outcome) {
        thief.act(round);
        guard.act(round);
        round.advance(round.t + 1 / 60);
        if (said === null && round.t >= ask && !round.outcome && !round.flashed) said = chance(round);
      }
      if (said === null) continue;
      const bin = bins[Math.min(4, Math.floor(said * 5))]!;
      bin.said += said;
      bin.got += Number(thiefWins(round.outcome));
      bin.n++;
    }
    for (const b of bins.filter((x) => x.n > 150)) expect(Math.abs(b.said - b.got) / b.n).toBeLessThan(0.06);
  });
});
