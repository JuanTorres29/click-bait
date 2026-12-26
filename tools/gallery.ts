// Development only: draws one moment of a round, to look at the pictures one by one.
import '../src/fonts.css';
import { Round } from '../src/rules.ts';
import { type Eyes, Stage } from '../src/stage.ts';
import { type Lang, TEXT } from '../src/text.ts';

/** What the players do: `p` hands on the dial, `r` hands off, `f` the light, each at a second. */
type Script = { eyes: Eyes; moves: [number, 'p' | 'r' | 'f'][]; until: number; after?: number };

const SCENES: Record<string, Script> = {
  idle: { eyes: 'thief', moves: [], until: 0.5 },
  hold: { eyes: 'thief', moves: [[1, 'p']], until: 2.4 },
  hop: { eyes: 'thief', moves: [[1, 'p'], [1.3, 'r']], until: 1.43 },
  statue: { eyes: 'thief', moves: [[1, 'p'], [1.3, 'r']], until: 2.1 },
  click: { eyes: 'guard', moves: [[1, 'p']], until: 1.17 },
  dark: { eyes: 'guard', moves: [[1, 'p']], until: 3.12 },
  busted: { eyes: 'guard', moves: [[1, 'p'], [2, 'f']], until: 2.15, after: 0.8 },
  baited: { eyes: 'guard', moves: [[1, 'p'], [1.2, 'r'], [2.6, 'p'], [2.8, 'r'], [3.4, 'f']], until: 3.55, after: 1.4 },
  cleaned: { eyes: 'guard', moves: [[1, 'p'], [1.2, 'r'], [2.6, 'p']], until: 6.6, after: 1 },
  late: { eyes: 'thief', moves: [[7, 'p']], until: 10, after: 0.9 },
};

const q = new URLSearchParams(location.search);
const scene = SCENES[q.get('s') ?? 'hold']!;
await document.fonts.load('40px Shrikhand');
await document.fonts.load('700 40px "Barlow Condensed"');
const canvas = document.querySelector('canvas')!;
canvas.style.cssText = `width:${innerWidth}px;height:${innerHeight}px`;
const stage = new Stage(canvas, TEXT[(q.get('lang') ?? 'en') as Lang]);
stage.eyes = scene.eyes;
stage.mirror = q.has('mirror');
if (q.has('tags')) stage.tags = { guard: 'Player 1 · Guard', thief: 'Player 2 · Thief' };
stage.resize(innerWidth, innerHeight);
const round = new Round();
stage.watch(round, Number(q.get('pose') ?? 0));
const moves = [...scene.moves];
for (let t = 0; t < scene.until; t += 1 / 60) {
  while (moves.length > 0 && moves[0]![0] <= t) {
    const [at, move] = moves.shift()!;
    if (move === 'p') round.press(at);
    else if (move === 'r') round.release(at);
    else round.flash(at);
  }
  round.advance(t);
  stage.draw(1 / 60);
}
round.advance(scene.until);
for (let t = 0; t < (scene.after ?? 0); t += 1 / 60) stage.draw(1 / 60);
document.title = 'ready';
