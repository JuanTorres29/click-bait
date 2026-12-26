/**
 * The perfect bluff.
 *
 * Between two sounds nothing public happens, so a round is a chain of small matrix
 * games: one for each "hand on the dial" moment, given the time left and whether the
 * half is saved. Solving them from the end of the clock to the start gives the best
 * way to play for both sides, and the value of the round.
 */
import { RULES } from './rules.ts';

export const STEP = 0.25;

const steps = (seconds: number) => Math.round(seconds / STEP);
export const HALF_STEPS = steps(RULES.half);
/** A fake or a reaction takes at least this long. */
export const SOONEST = 2;

export interface Node {
  /** Chance that the thief wins from here when both play perfectly. */
  value: number;
  /** Thief: chance of holding through. Otherwise it is a fake. */
  hold: number;
  /**
   * Thief: after a fake, how likely each delay to the next click is, from SOONEST steps on.
   * What is missing to 1 is staying on the pedestal for good, hoping for the light.
   */
  again: number[];
  /** Guard: chance of switching the light on 0.5, 0.75, ... 2 seconds after the sound. Empty: just wait. */
  light: number[];
}

export interface Equilibrium {
  /** Nothing saved yet, by steps left on the clock. */
  open: Node[];
  /** Half saved. */
  half: Node[];
}

/** No time left to finish: a click can only be bait, and the guard who counts lets it go by. */
const LOST: Node = { value: 0, hold: 0, again: [], light: [] };

export function solveRound(clock: number = RULES.clock, iterations = 20000): Equilibrium {
  const open: Node[] = [];
  const half: Node[] = [];
  for (let n = 0; n <= steps(clock); n++) {
    half.push(n < HALF_STEPS ? LOST : solveNode(n, HALF_STEPS, half, 1, iterations));
    open.push(n < 2 * HALF_STEPS ? LOST : solveNode(n, 2 * HALF_STEPS, open, half[n - HALF_STEPS]!.value, iterations));
  }
  return { open, half };
}

function solveNode(n: number, need: number, later: Node[], through: number, iterations: number): Node {
  const delays: number[] = [];
  for (let s = SOONEST; s <= n - need; s++) delays.push(s);
  const lights: number[] = [];
  for (let w = SOONEST; w <= HALF_STEPS; w++) lights.push(w);
  // Rows: hold, every delay, never go back. Columns: every moment for the light, then wait for the next sound.
  const pay = [
    [...lights.map(() => 0), through],
    ...delays.map((s) => [...lights.map((w) => (w < s ? 1 : later[n - s]!.value)), later[n - s]!.value]),
    [...lights.map(() => 1), 0],
  ];
  const { row, col, value } = solveMatrix(pay, iterations);
  const fakes = row.slice(1);
  const total = fakes.reduce((a, b) => a + b, 0);
  return {
    value,
    hold: row[0]!,
    again: fakes.slice(0, -1).map((p) => (total > 0 ? p / total : 0)),
    light: col.slice(0, -1),
  };
}

/** Regret matching for a zero-sum game with payoffs to the row player. */
export function solveMatrix(pay: number[][], iterations: number): { row: number[]; col: number[]; value: number } {
  const m = pay.length;
  const k = pay[0]!.length;
  const rowRegret = new Array<number>(m).fill(0);
  const colRegret = new Array<number>(k).fill(0);
  const rowSum = new Array<number>(m).fill(0);
  const colSum = new Array<number>(k).fill(0);
  for (let i = 1; i <= iterations; i++) {
    const x = mix(rowRegret);
    const y = mix(colRegret);
    const rowPay = pay.map((r) => r.reduce((a, p, j) => a + p * y[j]!, 0));
    const colPay = y.map((_, j) => pay.reduce((a, r, r0) => a + r[j]! * x[r0]!, 0));
    const now = rowPay.reduce((a, p, r) => a + p * x[r]!, 0);
    for (let r = 0; r < m; r++) {
      rowRegret[r] = Math.max(0, rowRegret[r]! + rowPay[r]! - now);
      rowSum[r]! += x[r]! * i;
    }
    for (let j = 0; j < k; j++) {
      colRegret[j] = Math.max(0, colRegret[j]! + now - colPay[j]!);
      colSum[j]! += y[j]! * i;
    }
  }
  const row = mix(rowSum);
  const col = mix(colSum);
  const value = pay.reduce((a, r, i) => a + row[i]! * r.reduce((b, p, j) => b + p * col[j]!, 0), 0);
  return { row, col, value };
}

function mix(weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  return total > 0 ? weights.map((w) => w / total) : weights.map(() => 1 / weights.length);
}
