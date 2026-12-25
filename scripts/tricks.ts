// Can a trick beat the house? Somebody who always does the same thing plays against a house that
// starts from the perfect bluff and learns: how often they win their first round, the six rounds
// that a whole run gives to each role, and forty.
import { HouseGuard, HouseThief } from '../src/house-player.ts';
import { Habits } from '../src/habits.ts';
import { Round, thiefWins } from '../src/rules.ts';

interface Player {
  act(round: Round): void;
}
type Make = () => Player;

const GAMES = 6000;

/** Hands on the dial between these moments. */
const hands = (...holds: readonly (readonly [number, number])[]): Make => () => {
  let i = 0;
  return {
    act(r) {
      const hold = holds[i];
      if (!hold) return;
      if (!r.holding && r.t >= hold[0]) r.press();
      if (r.holding && r.t >= hold[1]) {
        r.release();
        i++;
      }
    },
  };
};

/** The light this many seconds after a sound, from the `first` sound on, this often. */
const light = (wait: number, first = 1, often = 1): Make => () => {
  let heard: number | null = null;
  let sounds = 0;
  let sure = false;
  return {
    act(r) {
      const { lastSound } = r.view;
      if (lastSound !== heard) {
        heard = lastSound;
        sounds++;
        sure = sounds >= first && Math.random() < often;
      }
      if (sure && heard !== null && r.t >= heard + wait) r.flash();
    },
  };
};

const coin = (a: Make, b: Make): Make => () => (Math.random() < 0.5 ? a() : b());
const END = Number.POSITIVE_INFINITY;

const THIEVES: Record<string, Make> = {
  'Goes straight for the safe': hands([0.5, END]),
  'Waits three seconds and goes for it': hands([3, END]),
  'Goes for it at the last moment': hands([5.95, END]),
  'One tap, and a statue until the end': hands([0.5, 0.65]),
  'Lets go at the clunk': hands([0.5, 2.55]),
  'Fakes the first click, means the second': hands([0.5, 0.65], [2.8, END]),
  'Fakes twice, means the third': hands([0.5, 0.65], [2.8, 2.95], [5.1, END]),
  'A tap when there is no time left': hands([6.2, 6.35]),
  'Tosses a coin': coin(hands([0.5, END]), hands([0.5, 0.65], [2.8, END])),
};

const GUARDS: Record<string, Make> = {
  'Jumps at the first click': light(0.5),
  'Waits for the second': light(0.6, 2),
  'Waits for the third': light(0.6, 3),
  'Never dares': light(9, 99),
  'Tosses a coin': light(0.8, 1, 0.5),
  'One light every three clicks': light(0.8, 1, 1 / 3),
};

function wins(role: 'thief' | 'guard', make: Make, rounds: number): string {
  let won = 0;
  let played = 0;
  while (played < GAMES) {
    const habits = new Habits();
    for (let i = 0; i < rounds; i++, played++) {
      const round = new Round();
      const thief = role === 'thief' ? make() : new HouseThief(habits, Math.random);
      const guard = role === 'guard' ? make() : new HouseGuard(habits, Math.random);
      while (!round.outcome) {
        thief.act(round);
        guard.act(round);
        round.advance(round.t + 1 / 60);
      }
      won += Number(thiefWins(round.outcome) === (role === 'thief'));
      if (role === 'thief') habits.learnThief(round.events);
      else habits.learnGuard(round.events);
    }
  }
  return `${((100 * won) / played).toFixed(0)}%`;
}

for (const [role, people] of [['thief', THIEVES], ['guard', GUARDS]] as const) {
  console.log(`${`As the ${role}`.padEnd(40)} first   a run   forty`);
  for (const [name, make] of Object.entries(people)) {
    console.log(name.padEnd(40), wins(role, make, 1).padStart(5), wins(role, make, 6).padStart(7), wins(role, make, 40).padStart(7));
  }
  console.log();
}
