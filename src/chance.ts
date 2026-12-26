/**
 * Who is winning, for the crowd: how likely the thief is to get away if both play the perfect
 * bluff from this moment on. It knows where the hands are, which is all the guard wants to know.
 */
import { SOONEST, STEP } from './equilibrium.ts';
import { nodeAt } from './house.ts';
import { type Outcome, RULES, type RoundEvent, inTime, thiefWins } from './rules.ts';

export interface Seen {
  t: number;
  holding: boolean;
  events: readonly RoundEvent[];
  outcome: Outcome | null;
}

export function chance(r: Seen): number {
  if (r.outcome) return thiefWins(r.outcome) ? 1 : 0;
  const halfSaved = r.events.some((e) => e.kind === 'clunk');
  const sound = r.events.findLast((e) => e.kind === 'click' || e.kind === 'clunk');
  if (!sound) return nodeAt(RULES.clock - r.t, false).value;

  const left = RULES.clock - sound.t;
  if (!inTime(left, halfSaved)) return 0;
  const since = r.t - sound.t;
  const { light } = nodeAt(left, halfSaved);
  /** Chance of a light more than `from` and less than `to` seconds after the sound. */
  const lit = (from: number, to: number) =>
    light.reduce((a, p, i) => ((SOONEST + i) * STEP > from && (SOONEST + i) * STEP < to ? a + p : a), 0);
  /** Chance of a light from now on: the guard has not moved so far, and that already says something. */
  const soon = (to: number) => lit(since, to) / Math.max(1e-6, 1 - lit(0, since + 1e-9));

  if (r.holding) return (1 - soon(Number.POSITIVE_INFINITY)) * (halfSaved ? 1 : nodeAt(left - RULES.half, true).value);

  // On the pedestal: go back now or at the best moment that is left, or stay there and hope for the light
  let best = soon(Number.POSITIVE_INFINITY);
  const last = left - (halfSaved ? RULES.half : RULES.crack);
  for (let next = Math.max(since, SOONEST * STEP); next <= last; next = (Math.floor(next / STEP + 1e-9) + 1) * STEP) {
    const bait = soon(next);
    best = Math.max(best, bait + (1 - bait) * nodeAt(left - next, halfSaved).value);
  }
  return best;
}
