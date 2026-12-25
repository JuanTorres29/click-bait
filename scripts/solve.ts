import { writeFileSync } from 'node:fs';
import { STEP, solveRound } from '../src/equilibrium.ts';

const round = (x: number) => Math.round(x * 1000) / 1000;
const eq = solveRound();
const tidy = (nodes: typeof eq.open) =>
  nodes.map((n) => ({ value: round(n.value), hold: round(n.hold), again: n.again.map(round), light: n.light.map(round) }));
writeFileSync(new URL('../src/equilibrium.json', import.meta.url), JSON.stringify({ open: tidy(eq.open), half: tidy(eq.half) }) + '\n');
for (const [name, nodes] of Object.entries(eq)) {
  console.log(name, (nodes as typeof eq.open).map((n, i) => (i % 4 === 0 ? `${i * STEP}s ${n.value.toFixed(2)} hold ${n.hold.toFixed(2)} light ${n.light.reduce((a, b) => a + b, 0).toFixed(2)}` : '')).filter(Boolean).join(' | '));
}
