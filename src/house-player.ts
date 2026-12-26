/** Plays one side of a round as the house. */
import type { Habits } from './habits.ts';
import { type GuardPlan, type Random, type ThiefPlan, firstClick, guardPlan, thiefPlan } from './house.ts';
import type { Round } from './rules.ts';

export class HouseGuard {
  plan: GuardPlan | null = null;
  private heard: number | null = null;
  private readonly habits: Habits;
  private readonly random: Random;

  constructor(habits: Habits, random: Random) {
    this.habits = habits;
    this.random = random;
  }

  act(round: Round): void {
    const view = round.view;
    if (view.lastSound !== null && view.lastSound !== this.heard) {
      this.heard = view.lastSound;
      this.plan = guardPlan({ ...view, t: view.lastSound, left: view.left + view.t - view.lastSound }, this.habits, this.random);
    }
    if (this.plan?.at != null && round.t >= this.plan.at && !view.flashed) round.flash();
  }
}

export class HouseThief {
  plan: ThiefPlan | null = null;
  private next: number;
  private since = 0;
  private heard: number | null = null;
  private readonly habits: Habits;
  private readonly random: Random;

  constructor(habits: Habits, random: Random) {
    this.habits = habits;
    this.random = random;
    this.next = firstClick(random);
  }

  act(round: Round): void {
    if (!round.holding && round.t >= this.next) round.press();
    const view = round.view;
    if (round.holding && view.lastSound !== this.heard) {
      this.heard = view.lastSound;
      this.since = view.lastSound!;
      this.plan = thiefPlan({ ...view, t: this.since, left: view.left + view.t - this.since }, this.habits, this.random);
      this.next = this.since + this.plan.again;
    }
    if (round.holding && this.plan && round.t >= this.since + this.plan.hold) round.release();
  }
}
