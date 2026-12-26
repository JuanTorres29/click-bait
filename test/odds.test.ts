import { beforeEach, describe, expect, it } from 'vitest';
import { Odds } from '../src/odds.ts';
import { Round } from '../src/rules.ts';

/** The pieces of the crowd's screen that the graph writes on. */
class Piece {
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  innerHTML = '';
  drawn: Record<string, string> = {};
  setAttribute(name: string, value: string): void {
    this.drawn[name] = value;
  }
  insertAdjacentHTML(_where: string, html: string): void {
    this.innerHTML += html;
  }
}

let pieces: Map<string, Piece>;
let odds: Odds;
const piece = (id: string) => pieces.get(`#odds-${id}`)!;

beforeEach(() => {
  pieces = new Map();
  odds = new Odds({
    querySelector: (id: string) => pieces.get(id) ?? pieces.set(id, new Piece()).get(id),
  } as unknown as HTMLElement);
});

/** Plays a round frame by frame, as the crowd sees it, and two more seconds of its end. */
function show(moves: [number, 'press' | 'release' | 'flash'][]): Round {
  const r = new Round();
  odds.start(r);
  odds.follow(r, 0);
  const left = [...moves];
  let after = 0;
  while (after < 2) {
    const t = r.t + 1 / 60;
    for (; left.length > 0 && left[0]![0] <= t; left.shift()) r[left[0]![1]](left[0]![0]);
    r.advance(t);
    odds.follow(r, 1 / 60);
    if (r.outcome) after += 1 / 60;
  }
  return r;
}

describe('the graph for the crowd', () => {
  it('opens at three out of five, on the side of the thief', () => {
    const r = new Round();
    odds.start(r);
    odds.follow(r, 0);
    expect(piece('number').textContent).toBe('60%');
    expect(piece('number').dataset.for).toBe('thief');
    expect(piece('dot').style).toEqual({ left: '0%', top: '40%' });
  });

  it('ends in all or nothing', () => {
    show([[1, 'press']]);
    expect(piece('number').textContent).toBe('100%');
    show([[1, 'press'], [2, 'flash']]);
    expect(piece('number').textContent).toBe('0%');
    expect(piece('number').dataset.for).toBe('guard');
  });

  it('marks every sound of the safe where it was heard, and nothing else', () => {
    show([[1, 'press'], [1.2, 'release'], [4, 'press'], [7, 'flash']]);
    expect(piece('marks').innerHTML.match(/class="\w+" d="M[\d.]+/g)).toEqual([
      'class="click" d="M10.0',
      'class="click" d="M40.0',
      'class="clunk" d="M60.0',
    ]);
  });

  it('starts every round with a clean sheet', () => {
    show([[1, 'press'], [2, 'flash']]);
    const long = piece('line').drawn.d!.length;
    const r = new Round();
    odds.start(r);
    odds.follow(r, 0);
    expect(piece('marks').innerHTML).toBe('');
    expect(piece('line').drawn.d!.length).toBeLessThan(long / 10);
  });
});
