// Is the number on the crowd's screen honest? Stop thousands of rounds at a random moment, write
// down the number and see how often the thief really got away.
import { chance } from '../src/chance.ts';
import { Habits } from '../src/habits.ts';
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Round, thiefWins } from '../src/rules.ts';

const ROUNDS = 60_000;
const bins = Array.from({ length: 10 }, () => ({ said: 0, got: 0, n: 0 }));

for (let i = 0; i < ROUNDS; i++) {
  const round = new Round();
  const thief = new HouseThief(new Habits(), Math.random);
  const guard = new HouseGuard(new Habits(), Math.random);
  const stop = Math.random() * 7;
  let said: number | null = null;
  while (!round.outcome) {
    thief.act(round);
    guard.act(round);
    round.advance(round.t + 1 / 60);
    if (said === null && round.t >= stop && !round.outcome && !round.flashed) said = chance(round);
  }
  if (said === null) continue;
  const bin = bins[Math.min(9, Math.floor(said * 10))]!;
  bin.said += said;
  bin.got += Number(thiefWins(round.outcome));
  bin.n++;
}

console.log('on screen   rounds   said   got away');
bins.forEach((b, i) => {
  const pc = (x: number) => `${((100 * x) / b.n).toFixed(0)}%`.padStart(5);
  if (b.n > 0) console.log(`${i * 10}-${i * 10 + 10}%`.padEnd(9), String(b.n).padStart(8), pc(b.said), pc(b.got).padStart(8));
});
