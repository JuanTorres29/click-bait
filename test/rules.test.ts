import { describe, expect, it } from 'vitest';
import { RULES, Round, holds, thiefWins } from '../src/rules.ts';

const kinds = (r: Round) => r.events.map((e) => e.kind);

describe('the thief', () => {
  it('opens the safe by holding for four seconds, with a clunk half way', () => {
    const r = new Round();
    r.press(0);
    r.advance(4);
    expect(r.outcome).toBe('cleaned');
    expect(kinds(r)).toEqual(['click', 'clunk', 'end']);
    expect(r.t).toBeCloseTo(RULES.crack);
  });

  it('loses an unsaved half by letting go, and keeps a saved one', () => {
    const r = new Round();
    r.press(0);
    r.release(1.9);
    expect(r.progress).toBe(0);
    r.press(2);
    r.release(4.5);
    expect(r.progress).toBe(RULES.half);
    r.press(5);
    r.advance(7);
    expect(r.outcome).toBe('cleaned');
  });

  it('is late when the clock runs out', () => {
    const r = new Round();
    r.press(6.5);
    r.advance(20);
    expect(r.outcome).toBe('late');
    expect(r.t).toBe(RULES.clock);
    expect(thiefWins('late')).toBe(false);
  });
});

describe('the light', () => {
  it('catches hands on the dial', () => {
    const r = new Round();
    r.press(0);
    r.flash(1);
    r.advance(2);
    expect(r.outcome).toBe('busted');
    expect(r.t).toBeCloseTo(1 + RULES.lamp);
  });

  it('is wasted on a statue', () => {
    const r = new Round();
    r.press(0);
    r.release(0.2);
    r.flash(0.6);
    r.advance(1);
    expect(r.outcome).toBe('baited');
  });

  it('catches the thief in the middle of the hop', () => {
    const r = new Round();
    r.press(0);
    r.flash(1);
    r.release(1.05);
    r.advance(2);
    expect(r.outcome).toBe('busted');
  });

  it('works only once and comes too late for an open safe', () => {
    const r = new Round();
    r.press(0);
    r.flash(3.9);
    r.flash(3.95);
    r.advance(5);
    expect(r.outcome).toBe('cleaned');
    expect(kinds(r).filter((k) => k === 'switch')).toHaveLength(1);
  });

  it('still counts if it was on its way when the clock ran out', () => {
    const r = new Round();
    r.press(9.5);
    r.flash(9.95);
    r.advance(12);
    expect(r.outcome).toBe('busted');
  });
});

describe('what the guard knows', () => {
  it('never includes whether the hands are still on the dial', () => {
    const fake = new Round();
    fake.press(1);
    fake.release(1.1);
    fake.advance(2.5);
    const real = new Round();
    real.press(1);
    real.advance(2.5);
    expect(fake.view).toEqual(real.view);
  });
});

describe('the reveal', () => {
  it('splits a long hold at the half and tells fakes from real work', () => {
    const r = new Round();
    r.press(0);
    r.release(0.2);
    r.press(1);
    r.advance(5);
    expect(holds(r.events)).toEqual([
      { from: 0, to: 0.2, end: 'hide', halfSaved: false },
      { from: 1, to: 3, end: 'clunk', halfSaved: false },
      { from: 3, to: 5, end: 'end', halfSaved: true },
    ]);
  });

  it('forgives a light before the first click, when there is nothing to guess', () => {
    const r = new Round();
    r.flash(0.4);
    expect(r.flashed).toBe(false);
    r.press(1);
    r.flash(1.6);
    r.advance(2);
    expect(r.outcome).toBe('busted');
  });
});
