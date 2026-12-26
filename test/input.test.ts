import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input.ts';

/** A browser with nothing in it but the events that somebody at the booth would cause. */
let page: EventTarget;
let tab: EventTarget;
let pads: ({ buttons: { pressed: boolean }[] } | null)[];

const FLOOR = { closest: () => null };
const MENU_BUTTON = { closest: (what: string) => (what.includes('button') ? MENU_BUTTON : null) };

/** Sends an event as if it came from `target`, and says whether the page kept it for itself. */
function send(to: EventTarget, type: string, detail: object, target: object = FLOOR): boolean {
  const event = Object.assign(new Event(type, { cancelable: true }), detail);
  Object.defineProperty(event, 'target', { value: target });
  return !to.dispatchEvent(event);
}
const down = (code: string, detail: object = {}, target?: object) =>
  send(page, 'keydown', { code, repeat: false, metaKey: false, altKey: false, ctrlKey: false, ...detail }, target);
const up = (code: string) => send(page, 'keyup', { code });
const pad = (pressed: boolean) => ({ buttons: [{ pressed }] });

function sit(players: 1 | 2) {
  const stage = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, width: 1000 }) });
  const heard: string[] = [];
  const input = new Input(stage as unknown as HTMLElement, {
    down: (seat) => heard.push(`${seat + 1} down`),
    up: (seat) => heard.push(`${seat + 1} up`),
  });
  input.players = players;
  input.active = true;
  const touch = (pointerId: number, clientX: number, target?: object) => send(stage, 'pointerdown', { pointerId, clientX }, target);
  const lift = (pointerId: number) => send(page, 'pointerup', { pointerId });
  return { input, heard, touch, lift };
}

beforeEach(() => {
  page = new EventTarget();
  tab = new EventTarget();
  pads = [];
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  vi.stubGlobal('document', tab);
  vi.stubGlobal('navigator', { getGamepads: () => pads });
});
afterEach(() => vi.unstubAllGlobals());

describe('the one button', () => {
  it('is any letter, number or arrow, and the space bar', () => {
    const { heard } = sit(1);
    for (const code of ['Space', 'KeyA', 'KeyF', 'KeyG', 'KeyX', 'Digit5', 'Enter', 'ArrowLeft']) {
      down(code);
      up(code);
      expect(heard.splice(0), code).toEqual(['1 down', '1 up']);
    }
  });

  it('is held as long as something holds it: two fingers are still one press', () => {
    const { heard } = sit(1);
    down('Space');
    down('Space', { repeat: true });
    down('KeyL');
    up('Space');
    expect(heard).toEqual(['1 down']);
    up('KeyL');
    expect(heard).toEqual(['1 down', '1 up']);
  });

  it('is not Shift, which opens a window of Windows after five taps, nor Control, which closes the tab with a W', () => {
    const { heard } = sit(1);
    for (const code of ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'Escape', 'Tab']) down(code);
    expect(heard).toEqual([]);
  });

  it('is let go when the window loses the focus or the tab is hidden', () => {
    const { heard } = sit(1);
    down('Space');
    page.dispatchEvent(new Event('blur'));
    down('Space');
    tab.dispatchEvent(new Event('visibilitychange'));
    expect(heard).toEqual(['1 down', '1 up', '1 down', '1 up']);
  });

  it('keeps the browser from scrolling or searching while somebody plays', () => {
    sit(1);
    expect(down('Space')).toBe(true);
    expect(down('KeyP', { ctrlKey: true })).toBe(true);
    expect(down('F5')).toBe(false);
  });
});

describe('two buttons', () => {
  it('are the two halves of one keyboard', () => {
    const { heard } = sit(2);
    for (const code of ['KeyA', 'KeyL', 'Space']) down(code);
    expect(heard).toEqual(['1 down', '2 down']);
  });

  it('are the two halves of a touch screen, each with its own finger', () => {
    const { heard, touch, lift } = sit(2);
    touch(1, 200);
    touch(2, 800);
    lift(1);
    expect(heard).toEqual(['1 down', '2 down', '1 up']);
  });

  it('are two gamepads', () => {
    const { input, heard } = sit(2);
    pads = [pad(false), null, null, pad(true)];
    input.poll();
    input.poll();
    pads = [pad(true), null, null, pad(false)];
    input.poll();
    expect(heard).toEqual(['2 down', '1 down', '2 up']);
  });
});

describe('a gamepad', () => {
  it('does not stay down when somebody trips over its cable', () => {
    const { input, heard } = sit(1);
    pads = [pad(true)];
    input.poll();
    pads = [null];
    input.poll();
    down('Space');
    expect(heard).toEqual(['1 down', '1 up', '1 down']);
  });
});

describe('in a menu', () => {
  it('leaves to each button what is aimed at it, and takes the rest', () => {
    const { input, heard, touch } = sit(1);
    input.menu = true;
    expect(down('Enter', {}, MENU_BUTTON)).toBe(false);
    touch(1, 200, MENU_BUTTON);
    expect(heard).toEqual([]);
    down('Space');
    expect(heard).toEqual(['1 down']);
  });

  it('does not take a finger that is only scrolling the page, nor the key for full screen', () => {
    const { input, heard, touch } = sit(1);
    input.menu = true;
    touch(1, 200);
    down('KeyF');
    expect(heard).toEqual([]);
  });

  it('hears nothing while the staff has its panel open', () => {
    const { input, heard } = sit(1);
    input.active = false;
    down('Space');
    pads = [pad(true)];
    input.poll();
    expect(heard).toEqual([]);
  });
});
