/**
 * One round, with nothing about screens or sounds in it.
 *
 * The thief holds a button to crack the safe and lets go to pose as a statue.
 * Every time a hand touches the dial it goes "click", and that is all the guard
 * ever learns. The guard can switch the light on once.
 */

export const RULES = {
  /** Seconds on the clock. */
  clock: 10,
  /** Seconds of holding that open the safe. */
  crack: 4,
  /** The safe keeps the first half: letting go later does not lose it. */
  half: 2,
  /** Seconds to get from the safe to the pedestal. Until then the thief is caught mid-air. */
  hop: 0.25,
  /** Seconds from the guard's button to the light. */
  lamp: 0.15,
} as const;

export type Outcome = 'busted' | 'baited' | 'cleaned' | 'late';

export type RoundEvent =
  | { t: number; kind: 'click' }
  | { t: number; kind: 'clunk' }
  | { t: number; kind: 'hide' }
  | { t: number; kind: 'switch' }
  | { t: number; kind: 'end'; outcome: Outcome };

/** What the guard is allowed to know. The house plays with this and nothing else. */
export interface PublicView {
  t: number;
  left: number;
  halfSaved: boolean;
  /** Time of the last sound that proves a hand was on the dial. */
  lastSound: number | null;
  clicks: number;
  flashed: boolean;
}

/** Can the safe still be opened with this much time left? After that a click can only be bait. */
export const inTime = (left: number, halfSaved: boolean): boolean => left + 1e-9 >= (halfSaved ? RULES.half : RULES.crack);

export const thiefWins = (o: Outcome): boolean => o === 'baited' || o === 'cleaned';

export class Round {
  t = 0;
  events: RoundEvent[] = [];
  outcome: Outcome | null = null;

  /** Since when the hands are on the dial, or null. */
  private heldSince: number | null = null;
  private leftAt = Number.NEGATIVE_INFINITY;
  private saved = 0;
  private lightAt: number | null = null;

  get holding(): boolean {
    return this.heldSince !== null;
  }

  /** Seconds of work done, counting the hold in progress. */
  get progress(): number {
    return this.saved + (this.heldSince === null ? 0 : this.t - this.heldSince);
  }

  /** 0 at the safe, 1 on the pedestal. */
  get hidden(): number {
    if (this.heldSince !== null) return 0;
    return Math.min(1, (this.t - this.leftAt) / RULES.hop);
  }

  get flashed(): boolean {
    return this.lightAt !== null;
  }

  get view(): PublicView {
    let lastSound: number | null = null;
    let clicks = 0;
    for (const e of this.events) {
      if (e.kind === 'click') clicks++;
      if (e.kind === 'click' || e.kind === 'clunk') lastSound = e.t;
    }
    return {
      t: this.t,
      left: RULES.clock - this.t,
      halfSaved: this.saved >= RULES.half,
      lastSound,
      clicks,
      flashed: this.flashed,
    };
  }

  /** Hands on the dial. */
  press(at = this.t): void {
    this.advance(at);
    if (this.outcome || this.heldSince !== null) return;
    this.heldSince = this.t;
    this.events.push({ t: this.t, kind: 'click' });
  }

  /** Hands off, silently. */
  release(at = this.t): void {
    this.advance(at);
    if (this.outcome || this.heldSince === null) return;
    this.heldSince = null;
    this.leftAt = this.t;
    this.events.push({ t: this.t, kind: 'hide' });
  }

  /** The guard's one light. Before the first click there is nothing to guess, so a nervous finger is forgiven. */
  flash(at = this.t): void {
    this.advance(at);
    if (this.outcome || this.lightAt !== null || this.events.length === 0) return;
    this.lightAt = this.t + RULES.lamp;
    this.events.push({ t: this.t, kind: 'switch' });
  }

  /** Move the clock forward, handling whatever falls in between in the right order. */
  advance(to: number): void {
    while (!this.outcome) {
      const next = this.nextMoment();
      if (next.at > to) break;
      this.t = next.at;
      next.run();
    }
    if (!this.outcome) this.t = Math.max(this.t, to);
  }

  private nextMoment(): { at: number; run: () => void } {
    const moments: { at: number; run: () => void }[] = [];
    if (this.lightAt === null) {
      moments.push({ at: RULES.clock, run: () => this.end('late') });
    } else {
      // A light that is already on its way still counts when the clock runs out.
      moments.push({ at: this.lightAt, run: () => this.end(this.hidden >= 1 ? 'baited' : 'busted') });
    }
    if (this.heldSince !== null) {
      const work = this.saved < RULES.half ? RULES.half : RULES.crack;
      const at = this.heldSince + work - this.saved;
      if (at <= RULES.clock) moments.unshift({ at, run: () => (work === RULES.half ? this.saveHalf() : this.end('cleaned')) });
    }
    return moments.reduce((a, b) => (b.at < a.at ? b : a));
  }

  private saveHalf(): void {
    this.saved = RULES.half;
    this.heldSince = this.t;
    this.events.push({ t: this.t, kind: 'clunk' });
  }

  private end(outcome: Outcome): void {
    this.outcome = outcome;
    this.events.push({ t: this.t, kind: 'end', outcome });
  }
}

/** A hold as it really happened, for the reveal and for learning habits. */
export interface Hold {
  from: number;
  to: number;
  /** How the hold ended. */
  end: 'hide' | 'clunk' | 'end';
  halfSaved: boolean;
}

export function holds(events: readonly RoundEvent[]): Hold[] {
  const out: Hold[] = [];
  let from: number | null = null;
  let halfSaved = false;
  for (const e of events) {
    if (e.kind === 'click') from = e.t;
    if (from === null) continue;
    if (e.kind === 'hide' || e.kind === 'clunk' || e.kind === 'end') {
      out.push({ from, to: e.t, end: e.kind, halfSaved });
      from = e.kind === 'clunk' ? e.t : null;
      if (e.kind === 'clunk') halfSaved = true;
    }
  }
  return out;
}
