// How long a solo run lasts and how the house does against a few kinds of player.
import { Habits } from '../src/habits.ts';
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Round, thiefWins } from '../src/rules.ts';

const random = Math.random;
interface Player { act(r: Round): void }

const people: Record<string, { thief: () => Player; guard: () => Player }> = {
  'perfect': { thief: () => new HouseThief(new Habits(), random), guard: () => new HouseGuard(new Habits(), random) },
  'coin flipper': {
    thief: () => { let next = 0.5 + random(); let off = 9; return { act(r) {
      if (!r.holding && r.t >= next) { r.press(); off = random() < 0.5 ? r.t + 0.2 : 99; next = r.t + 0.8 + random() * 1.5; }
      if (r.holding && r.t >= off) r.release(); } }; },
    guard: () => { let heard = -1; let at = 99; return { act(r) { const v = r.view;
      if (v.lastSound !== null && v.lastSound !== heard) { heard = v.lastSound; at = random() < 0.4 ? r.t + 0.4 + random() * 0.8 : 99; }
      if (r.t >= at) r.flash(); } }; },
  },
  'beginner': {
    thief: () => ({ act(r) { if (r.t > 0.8) r.press(); } }),
    guard: () => { return { act(r) { const v = r.view; if (v.lastSound !== null && r.t >= v.lastSound + 0.5) r.flash(); } }; },
  },
};
for (const [name, p] of Object.entries(people)) {
  let rounds = 0, seconds = 0, wins = 0; const runs = 3000; const lengths: number[] = [];
  for (let i = 0; i < runs; i++) {
    const h = new Habits(); let lives = 3; let k = 0; let time = 0;
    while (lives > 0 && k < 40) {
      const r = new Round(); const human = k % 2 === 0 ? 'thief' : 'guard';
      const a: Player = human === 'thief' ? p.thief() : new HouseThief(h, random);
      const b: Player = human === 'guard' ? p.guard() : new HouseGuard(h, random);
      while (!r.outcome) { a.act(r); b.act(r); r.advance(r.t + 1 / 60); }
      if (human === 'thief') h.learnThief(r.events); else h.learnGuard(r.events);
      const won = thiefWins(r.outcome) === (human === 'thief');
      if (won) wins++; else lives--;
      k++; rounds++; time += r.t + 3.6;
    }
    seconds += time; lengths.push(time);
  }
  lengths.sort((x, y) => x - y);
  console.log(name.padEnd(14), 'rounds', (rounds / runs).toFixed(1), 'won', (wins / rounds).toFixed(2), 'seconds', (seconds / runs).toFixed(0), 'p95', lengths[Math.floor(runs * 0.95)]!.toFixed(0));
}
