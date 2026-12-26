import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALIASES, alias, pickAlias } from '../src/alias.ts';
import { Board, type Shelf, safeShelf } from '../src/board.ts';
import { Demo } from '../src/demo.ts';
import { Round } from '../src/rules.ts';
import { Duel, RUN, Solo, lights, percent, reading, stays } from '../src/session.ts';

/** Plays a round from a list of moves and lets the clock run. */
function played(moves: [number, 'press' | 'release' | 'flash'][]): Round {
  const r = new Round();
  for (const [at, move] of moves) r[move](at);
  r.advance(10);
  return r;
}

const cleaned = () => played([[1, 'press']]);
const busted = () => played([[1, 'press'], [2, 'flash']]);
const baited = () => played([[1, 'press'], [1.2, 'release'], [2, 'flash']]);

describe('a solo run', () => {
  it('swaps roles and pays more for every win in a row', () => {
    const run = new Solo();
    expect(run.role).toBe('thief');
    expect(run.record(cleaned())).toBe(1000);
    expect(run.role).toBe('guard');
    expect(run.record(busted())).toBe(2000);
    expect(run.record(baited())).toBe(3000);
    expect(run.score).toBe(6000);
  });

  it('loses the streak and a chance, and ends at the third', () => {
    const run = new Solo();
    run.record(cleaned());
    run.record(baited());
    expect(run.streak).toBe(0);
    run.record(busted());
    expect(run.over).toBe(false);
    run.record(cleaned());
    expect(run.strikes).toBe(3);
    expect(run.over).toBe(true);
  });

  it('never keeps the booth for more than three minutes', () => {
    const run = new Solo();
    for (let i = 0; i < RUN.rounds; i++) run.record(run.role === 'thief' ? cleaned() : busted());
    expect(run.strikes).toBe(0);
    expect(run.over).toBe(true);
    const slowest = 1.5 + 10 + 3.4;
    expect(RUN.rounds * slowest).toBeLessThan(180);
  });
});

describe('how the house reads a player', () => {
  it('counts a long hold as staying and a tap as a fake', () => {
    expect(stays(baited().events).map((c) => c.did)).toEqual([false]);
    // Staying through the half counts twice: after the click and after the clunk
    expect(stays(cleaned().events).map((c) => c.did)).toEqual([true, true]);
  });

  it('says nothing about a hold that was cut short at once', () => {
    expect(stays(played([[1, 'press'], [1.2, 'flash']]).events)).toEqual([]);
  });

  it('counts the light only for the sound it answers', () => {
    const r = played([[1, 'press'], [1.2, 'release'], [3, 'press'], [3.2, 'release'], [4, 'flash']]);
    expect(lights(r.events).map((c) => c.did)).toEqual([false, true]);
  });

  it('names the habit that is furthest from the perfect bluff', () => {
    const p = (yours: number, perfect: number, seen = 6) => ({ yours, perfect, seen });
    expect(reading(p(90, 35), p(30, 30))).toBe('greedy');
    expect(reading(p(5, 35), p(30, 30))).toBe('faker');
    expect(reading(p(35, 35), p(95, 30))).toBe('jumpy');
    expect(reading(p(35, 35), p(0, 30))).toBe('sleepy');
    expect(reading(p(40, 35), p(25, 30))).toBe('poker');
    expect(reading(p(100, 35, 1), p(100, 30, 1))).toBe('unknown');
  });

  it('does not wait for a long run to notice something, nor calls it a poker face too soon', () => {
    const p = (yours: number, perfect: number, seen: number) => ({ yours, perfect, seen });
    expect(reading(p(100, 30, 2), p(33, 22, 3))).toBe('greedy');
    expect(reading(p(33, 30, 3), p(0, 22, 1))).toBe('unknown');
    expect(reading(p(33, 30, 3), p(20, 22, 5))).toBe('poker');
  });

  it('gives percentages, also with nothing to count', () => {
    expect(percent([{ did: true, perfect: 0.5 }, { did: false, perfect: 0.3 }])).toEqual({ yours: 50, perfect: 40, seen: 2 });
    expect(percent([])).toEqual({ yours: 0, perfect: 0, seen: 0 });
  });
});

describe('a duel', () => {
  it('swaps seats and goes to the first with three wins', () => {
    const duel = new Duel();
    expect(duel.thief).toBe(1);
    expect(duel.record('busted')).toBe(0);
    expect(duel.thief).toBe(0);
    expect(duel.record('cleaned')).toBe(0);
    expect(duel.winner).toBeNull();
    expect(duel.record('late')).toBe(0);
    expect(duel.winner).toBe(0);
  });
});

describe('the attract mode', () => {
  it('shows the three ways a round can end, in order', () => {
    const demo = new Demo();
    const ends = [0, 1, 2].map(() => {
      demo.start();
      for (let i = 0; i < 60 * 12 && !demo.round.outcome; i++) demo.advance(1 / 60);
      return demo.round.outcome;
    });
    expect(ends).toEqual(['baited', 'busted', 'cleaned']);
  });

  it('says what is on the screen while it happens', () => {
    const demo = new Demo();
    for (const _ of [0, 1, 2]) {
      demo.start();
      while (!demo.round.outcome) {
        demo.advance(1 / 60);
        const { holding, t } = demo.round;
        if (demo.caption === 'statue') expect(holding, `statue at ${t}`).toBe(false);
        if (demo.caption === 'hold' && t > 1) expect(holding, `hold at ${t}`).toBe(true);
      }
      expect(demo.caption).toBe('light');
    }
  });
});

describe('the board', () => {
  const shelf = (start: Record<string, string> = {}): Shelf => ({
    getItem: (k) => start[k] ?? null,
    setItem: (k, v) => void (start[k] = v),
  });

  it('puts the best first, and the first to get there wins a tie', () => {
    const board = new Board(shelf());
    const now = Date.now();
    expect(board.add({ alias: 1, score: 3000, at: now })).toBe(1);
    expect(board.add({ alias: 2, score: 9000, at: now + 1 })).toBe(1);
    expect(board.add({ alias: 3, score: 3000, at: now + 2 })).toBe(3);
    expect(board.tonight(now + 3).map((r) => r.alias)).toEqual([2, 1, 3]);
  });

  it('survives a reload and forgets yesterday', () => {
    const store = {};
    const now = Date.now();
    const first = new Board(shelf(store));
    first.add({ alias: 7, score: 5000, at: now - 20 * 3600 * 1000 });
    first.add({ alias: 8, score: 1000, at: now });
    expect(new Board(shelf(store)).tonight(now).map((r) => r.alias)).toEqual([8]);
  });

  it('starts empty when the saved board is damaged', () => {
    expect(new Board(shelf({ 'click-bait-board': '{oops' })).tonight()).toEqual([]);
    expect(new Board(shelf({ 'click-bait-board': '[1, null, {"alias":"x"}]' })).tonight()).toEqual([]);
  });

  it('can be wiped by the staff, also for the next reload', () => {
    const store = {};
    const board = new Board(shelf(store));
    board.add({ alias: 1, score: 3000, at: Date.now() });
    board.clear();
    expect(board.tonight()).toEqual([]);
    expect(new Board(shelf(store)).tonight()).toEqual([]);
  });

  describe('in a browser that refuses to store things', () => {
    const refuse = () => {
      throw new Error('SecurityError');
    };
    afterEach(() => vi.unstubAllGlobals());

    it('lives in memory', () => {
      vi.stubGlobal('window', Object.defineProperty({}, 'localStorage', { get: refuse }));
      const memory = safeShelf();
      new Board(memory).add({ alias: 4, score: 2000, at: Date.now() });
      expect(new Board(memory).tonight().map((r) => r.alias)).toEqual([4]);
    });

    it('goes on with the queue when the disk is full', () => {
      const board = new Board({ getItem: () => null, setItem: refuse });
      expect(board.add({ alias: 4, score: 2000, at: Date.now() })).toBe(1);
    });

    it('uses the storage of the browser when there is one, and leaves no trace of the test', () => {
      const store = new Map<string, string>();
      vi.stubGlobal('window', { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
      const real = safeShelf();
      expect(store.size).toBe(0);
      new Board(real).add({ alias: 4, score: 2000, at: Date.now() });
      expect(store.size).toBe(1);
    });
  });
});

describe('aliases', () => {
  it('reads well in both languages and never repeats one that is taken', () => {
    expect(alias(0, 'en')).toBe('Velvet Fox');
    expect(alias(0, 'es')).toBe('Zorro de Terciopelo');
    expect(new Set(Array.from({ length: ALIASES }, (_, i) => alias(i, 'en'))).size).toBe(ALIASES);
    const taken = [0, 1, 2];
    let k = 0;
    const rolls = [0, 0, 0.5];
    expect(taken).not.toContain(pickAlias(taken, () => rolls[k++ % rolls.length]!));
  });

  it('gives a repeated one before leaving somebody without a name', () => {
    expect(pickAlias([0], () => 0)).toBe(0);
  });
});
