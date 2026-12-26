/**
 * The house: a guard and a thief that start from the perfect bluff and lean towards
 * whatever beats the person in front of them. Both only use what a player could hear.
 */
import table from './equilibrium.json' with { type: 'json' };
import { type Node, SOONEST, STEP } from './equilibrium.ts';
import { type Habits, belief, momentOf, trust } from './habits.ts';
import { type PublicView, RULES, inTime } from './rules.ts';

export type Random = () => number;

export const nodeAt = (left: number, halfSaved: boolean): Node => {
  const nodes = halfSaved ? table.half : table.open;
  return nodes[Math.max(0, Math.min(nodes.length - 1, Math.floor(left / STEP + 1e-9)))]!;
};

/** What the perfect bluff does right after a sound, with this much time left. */
export function perfect(left: number, halfSaved: boolean): { stay: number; light: number } {
  const node = nodeAt(left, halfSaved);
  return { stay: node.hold, light: Math.min(1, sum(node.light)) };
}

const squash = (x: number) => 1 / (1 + Math.exp(-x));
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function pick(weights: readonly number[], random: Random): number {
  let roll = random() * sum(weights);
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

/** The slow end of the last reactions. */
const slowest = (xs: readonly number[]) => Math.max(...xs.slice(-6));

export interface GuardPlan {
  /** When to press the switch, or null to wait for the next sound. */
  at: number | null;
  /** How sure the guard is that the hands are still on the dial. */
  read: number;
}

/** Called every time a sound is heard. */
export function guardPlan(view: PublicView, habits: Habits, random: Random): GuardPlan {
  // Nobody opens it any more: this click is bait, whoever is playing
  if (!inTime(view.left, view.halfSaved)) return { at: null, read: 0 };
  const node = nodeAt(view.left, view.halfSaved);
  const seen = habits.stays[momentOf(view.clicks <= 1, view.halfSaved)];
  const read = belief(seen, node.hold);

  const calm = Math.min(1, sum(node.light));
  const afterHold = view.halfSaved ? 0 : 1 - nodeAt(view.left - RULES.half, true).value;
  const afterFake = 1 - nodeAt(view.left - 1, view.halfSaved).value;
  const gain = read - (read * afterHold + (1 - read) * afterFake);
  const greedy = squash(gain / 0.12);

  const lean = trust(seen);
  const light = (1 - lean) * calm + lean * greedy;
  if (random() >= light) return { at: null, read };
  const wait = SOONEST * STEP - RULES.lamp + pick(node.light, random) * STEP + (random() - 0.5) * 0.2;
  return { at: view.t + Math.min(wait, RULES.half - RULES.lamp - 0.05), read };
}

export interface ThiefPlan {
  /** Seconds to keep the hands on the dial; Infinity to go for it. */
  hold: number;
  /** Seconds from this sound to the next click, after a fake. */
  again: number;
  /** How sure the thief is that the light will come on after this sound. */
  read: number;
}

/** Called when the thief touches the dial, and again when the half is saved. */
export function thiefPlan(view: PublicView, habits: Habits, random: Random): ThiefPlan {
  const node = nodeAt(view.left, view.halfSaved);
  const seen = habits.lights[momentOf(view.clicks <= 1, view.halfSaved)];
  const read = belief(seen, Math.min(1, sum(node.light)));
  const tap = 0.09 + random() * 0.12;
  if (!inTime(view.left, view.halfSaved)) return { hold: tap, again: Number.POSITIVE_INFINITY, read };

  const afterHold = view.halfSaved ? 1 : nodeAt(view.left - RULES.half, true).value;
  const afterFake = nodeAt(view.left - 1, view.halfSaved).value;
  const gain = (1 - read) * afterHold - (read + (1 - read) * afterFake);
  const lean = trust(seen);
  const goForIt = random() < (1 - lean) * node.hold + lean * squash(gain / 0.12);

  // Later than this there is no time to open it. A blink of margin, because a hand is not a clock
  const longest = view.left - (view.halfSaved ? RULES.half : RULES.crack) - 0.05;
  const step = pick([...node.again, 1 - sum(node.again)], random);
  let again = Number.POSITIVE_INFINITY;
  if (step < node.again.length) again = Math.max(SOONEST * STEP, Math.min(longest, (SOONEST + step) * STEP + (random() - 0.5) * 0.2));
  // Someone who jumps at the click gets time to jump: no hand goes back before the light.
  if (read > 0.5 && habits.reactions.length > 0) again = Math.max(again, slowest(habits.reactions) + RULES.lamp + 0.1);
  // Posing until the end: one last click when the light did not come, in case the guard forgot the clock
  if (again > longest) again = RULES.half + STEP + random() * 1.5;
  return { hold: goForIt ? Number.POSITIVE_INFINITY : tap, again, read };
}

/** Before the first click: a breath, so that not every round starts the same. */
export const firstClick = (random: Random): number => 0.35 + random() * 0.9;
