/** What the house has noticed about the person playing. */
import { RULES, type RoundEvent, holds, inTime } from './rules.ts';

/** The three moments a player treats differently. */
export type Moment = 'first' | 'later' | 'half';

export interface Tally {
  yes: number;
  no: number;
}

const empty = (): Record<Moment, Tally> => ({
  first: { yes: 0, no: 0 },
  later: { yes: 0, no: 0 },
  half: { yes: 0, no: 0 },
});

/** A hold this long would have been caught by a normal reaction to the click. */
export const REAL_HOLD = 0.8;

export class Habits {
  /** As the thief: after a sound, were the hands still on the dial? */
  stays = empty();
  /** As the guard: after a sound, did the light come on before the next one? */
  lights = empty();
  /** Seconds from the sound to the light. */
  reactions: number[] = [];

  learnThief(events: readonly RoundEvent[]): void {
    holds(events).forEach((h, i) => {
      const caughtEarly = h.end === 'end' && h.to - h.from < REAL_HOLD;
      const stayed = h.to - h.from >= REAL_HOLD || h.end === 'clunk';
      // Someone caught in the first instants may have been about to let go: that says nothing.
      // And with no time left there is nothing to choose.
      if (caughtEarly || !inTime(RULES.clock - h.from, h.halfSaved)) return;
      const tally = this.stays[momentOf(i === 0, h.halfSaved)];
      if (stayed) tally.yes++;
      else tally.no++;
    });
  }

  learnGuard(events: readonly RoundEvent[]): void {
    let saved = false;
    let first = true;
    const sounds = events.filter((e) => e.kind === 'click' || e.kind === 'clunk');
    const flash = events.find((e) => e.kind === 'switch');
    sounds.forEach((s, i) => {
      if (s.kind === 'clunk') saved = true;
      if (!inTime(RULES.clock - s.t, saved)) return;
      const next = sounds[i + 1]?.t ?? Number.POSITIVE_INFINITY;
      const lit = flash !== undefined && flash.t >= s.t && flash.t < next;
      const tally = this.lights[momentOf(first, saved)];
      if (lit) {
        tally.yes++;
        this.reactions.push(flash.t - s.t);
      } else {
        tally.no++;
      }
      first = false;
    });
  }
}

export const momentOf = (first: boolean, halfSaved: boolean): Moment => (halfSaved ? 'half' : first ? 'first' : 'later');

/** Start from the perfect player and move towards what this one really does. */
export function belief(tally: Tally, prior: number, weight = 2): number {
  return (prior * weight + tally.yes) / (weight + tally.yes + tally.no);
}

/** 0 with nothing seen, close to 1 after many rounds. */
export const trust = (tally: Tally): number => (tally.yes + tally.no) / (tally.yes + tally.no + 3);
