/** The graph beside the crowd's picture: how likely the thief is to get away, second by second. */
import { chance } from './chance.ts';
import { RULES } from './rules.ts';
import type { Watched } from './stage.ts';

/** Seconds between two points of the line. */
const EVERY = 0.05;

export class Odds {
  private readonly area: SVGPathElement;
  private readonly line: SVGPathElement;
  private readonly marks: SVGGElement;
  private readonly dot: HTMLElement;
  private readonly number: HTMLElement;
  private path: string[] = [];
  private from = 0;
  private drawn = -1;
  private sounds = 0;
  private shown = 0.5;

  constructor(box: HTMLElement) {
    this.area = box.querySelector('#odds-area')!;
    this.line = box.querySelector('#odds-line')!;
    this.marks = box.querySelector('#odds-marks')!;
    this.dot = box.querySelector('#odds-dot')!;
    this.number = box.querySelector('#odds-number')!;
  }

  start(r: Watched): void {
    this.path = [];
    this.from = r.t;
    this.drawn = -1;
    this.sounds = 0;
    this.marks.innerHTML = '';
    this.shown = chance(r);
  }

  follow(r: Watched, dt: number): void {
    // The numbers change in steps of a quarter of a second: glide from one to the next
    this.shown += (chance(r) - this.shown) * (1 - Math.exp(-dt * (r.outcome ? 12 : 7)));
    const x = (100 * r.t) / RULES.clock;
    const y = 100 - 100 * this.shown;
    this.dot.style.left = `${x}%`;
    this.dot.style.top = `${y}%`;
    const percent = Math.round(this.shown * 100);
    this.number.textContent = `${percent}%`;
    this.number.dataset.for = percent >= 50 ? 'thief' : 'guard';
    if (r.t - this.drawn >= EVERY || r.outcome) {
      this.drawn = r.t;
      const points = [...this.path, `${x.toFixed(1)},${y.toFixed(1)}`];
      if (!r.outcome) this.path = points;
      const line = points.join('L');
      this.line.setAttribute('d', `M${line}`);
      this.area.setAttribute('d', `M${(100 * this.from) / RULES.clock},50L${line}L${x.toFixed(1)},50Z`);
    }
    for (; this.sounds < r.events.length; this.sounds++) {
      const e = r.events[this.sounds]!;
      if (e.kind !== 'click' && e.kind !== 'clunk') continue;
      const at = ((100 * e.t) / RULES.clock).toFixed(1);
      this.marks.insertAdjacentHTML('beforeend', `<path class="${e.kind}" d="M${at},0V100"/>`);
    }
  }
}
