/** A run of rounds and what it says about the player. No screens in here. */
import { Habits, REAL_HOLD } from './habits.ts';
import { perfect } from './house.ts';
import { type Outcome, RULES, type Round, type RoundEvent, holds, thiefWins } from './rules.ts';
import type { Reading, Side } from './text.ts';

export const RUN = {
  /** Lost rounds that end a run. */
  strikes: 3,
  /** Nobody keeps the booth for more than three minutes. */
  rounds: 12,
  prize: 1000,
  /** The prize grows with every win in a row, up to this many times. */
  top: 5,
} as const;

/** One decision: what the player did and how often the perfect bluff does the same there. */
export interface Choice {
  did: boolean;
  perfect: number;
}

/** After each sound: did the hands stay on the dial? */
export function stays(events: readonly RoundEvent[]): Choice[] {
  return holds(events).flatMap((h) => {
    // Caught in the first instants: maybe the hand was about to let go, so it says nothing
    if (h.end === 'end' && h.to - h.from < REAL_HOLD) return [];
    return [{ did: h.to - h.from >= REAL_HOLD || h.end === 'clunk', perfect: perfect(RULES.clock - h.from, h.halfSaved).stay }];
  });
}

/** After each sound: did the light come on before the next one? */
export function lights(events: readonly RoundEvent[]): Choice[] {
  const flash = events.find((e) => e.kind === 'switch')?.t ?? Number.POSITIVE_INFINITY;
  const sounds = events.filter((e) => e.kind === 'click' || e.kind === 'clunk');
  let half = false;
  return sounds.map((s, i) => {
    if (s.kind === 'clunk') half = true;
    const next = sounds[i + 1]?.t ?? Number.POSITIVE_INFINITY;
    return { did: flash >= s.t && flash < next, perfect: perfect(RULES.clock - s.t, half).light };
  });
}

export interface Percent {
  yours: number;
  perfect: number;
  seen: number;
}

export function percent(choices: readonly Choice[]): Percent {
  const n = choices.length || 1;
  const part = (f: (c: Choice) => number) => Math.round((100 * choices.reduce((a, c) => a + f(c), 0)) / n);
  return { yours: part((c) => Number(c.did)), perfect: part((c) => c.perfect), seen: choices.length };
}

/**
 * The most useful thing to tell a player: the habit that is furthest from the perfect bluff.
 * With few clicks a difference counts for less, because two in a row can be luck.
 */
export function reading(stay: Percent, light: Percent): Reading {
  const seen = stay.seen + light.seen;
  const far = (p: Percent) => ((p.yours - p.perfect) * p.seen) / (p.seen + 2);
  const a = far(stay);
  const b = far(light);
  if (seen < 3) return 'unknown';
  if (Math.max(Math.abs(a), Math.abs(b)) < 14) return seen < 6 ? 'unknown' : 'poker';
  if (Math.abs(a) >= Math.abs(b)) return a > 0 ? 'greedy' : 'faker';
  return b > 0 ? 'jumpy' : 'sleepy';
}

export class Solo {
  score = 0;
  streak = 0;
  strikes = 0;
  played = 0;
  readonly habits = new Habits();
  readonly stay: Choice[] = [];
  readonly light: Choice[] = [];

  get role(): Side {
    return this.played % 2 === 0 ? 'thief' : 'guard';
  }

  get over(): boolean {
    return this.strikes >= RUN.strikes || this.played >= RUN.rounds;
  }

  /** Write down a finished round. Returns the prize, 0 if it was lost. */
  record(round: Pick<Round, 'events' | 'outcome'>): number {
    const role = this.role;
    const won = thiefWins(round.outcome as Outcome) === (role === 'thief');
    if (role === 'thief') {
      this.habits.learnThief(round.events);
      this.stay.push(...stays(round.events));
    } else {
      this.habits.learnGuard(round.events);
      this.light.push(...lights(round.events));
    }
    this.played++;
    if (!won) {
      this.strikes++;
      this.streak = 0;
      return 0;
    }
    this.streak++;
    const prize = RUN.prize * Math.min(this.streak, RUN.top);
    this.score += prize;
    return prize;
  }
}

export type Seat = 0 | 1;

export class Duel {
  readonly goal = 3;
  readonly wins: [number, number] = [0, 0];
  played = 0;

  /** The player on the right starts as the thief, and then they swap. */
  get thief(): Seat {
    return this.played % 2 === 0 ? 1 : 0;
  }

  get guard(): Seat {
    return this.thief === 0 ? 1 : 0;
  }

  get winner(): Seat | null {
    if (this.wins[0] >= this.goal) return 0;
    return this.wins[1] >= this.goal ? 1 : null;
  }

  record(outcome: Outcome): Seat {
    const who = thiefWins(outcome) ? this.thief : this.guard;
    this.wins[who]++;
    this.played++;
    return who;
  }
}
