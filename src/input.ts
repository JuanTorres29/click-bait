/** One button per player: a key, a gamepad, a touch or a big arcade button that types a key. */
import type { Seat } from './session.ts';

export interface Buttons {
  down(seat: Seat): void;
  up(seat: Seat): void;
}

const keys = (letters: string, numbers: string) => [...[...letters].map((k) => `Key${k}`), ...[...numbers].map((n) => `Digit${n}`)];

/**
 * Two people who share a keyboard have a half of it each. Shift and Control are not buttons: after
 * five taps of Shift Windows opens a window of its own, and Control with a W closes the tab.
 */
const LEFT_KEYS = new Set(keys('QWERTASDFGZXCVB', '12345'));
const RIGHT_KEYS = new Set([...keys('YUIOPHJKLNM', '67890'), 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Whether something was aimed at one of the buttons on the screen. */
const onButton = (e: Event) => Boolean((e.target as Partial<Element> | null)?.closest?.('button'));

export class Input {
  /** With one player every key, pad and touch is the same button. */
  players: 1 | 2 = 1;
  /** In a menu the keys and the pads still work, but each button on the screen keeps what is aimed at it. */
  menu = false;
  /** Off while the staff has its panel open. */
  active = true;

  private readonly to: Buttons;
  /** What is being held, and by whom. */
  private readonly held = new Map<string, Seat>();
  /** Gamepads that were already pressed when the last screen ended: they count again once they are let go. */
  private readonly spent = new Set<string>();

  constructor(area: HTMLElement, to: Buttons) {
    this.to = to;
    addEventListener('keydown', (e) => {
      if (!this.active || e.metaKey || e.altKey || (this.menu && onButton(e))) return;
      const seat = this.seatOfKey(e.code);
      if (seat === null) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, seat);
    });
    addEventListener('keyup', (e) => this.lift(e.code));
    area.addEventListener('pointerdown', (e) => {
      // In a menu a finger may only want to scroll the page, and there is a button to touch
      if (!this.active || this.menu || onButton(e)) return;
      e.preventDefault();
      const box = area.getBoundingClientRect();
      this.press(`pointer${e.pointerId}`, this.players === 2 && e.clientX > box.left + box.width / 2 ? 1 : 0);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => this.lift(`pointer${e.pointerId}`));
    area.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());
  }

  isDown(seat: Seat): boolean {
    return [...this.held.values()].includes(seat);
  }

  /** Gamepads have no events: look at them on every frame. If somebody trips over a cable, that pad is let go. */
  poll(): void {
    const pressed = new Set<string>();
    (navigator.getGamepads?.() ?? []).forEach((pad, i) => {
      if (!pad?.buttons.some((b) => b.pressed)) return;
      const name = `pad${i}`;
      pressed.add(name);
      if (this.active && !this.spent.has(name)) this.press(name, this.players === 2 && i % 2 === 1 ? 1 : 0);
    });
    for (const name of [...this.held.keys(), ...this.spent]) {
      if (!name.startsWith('pad') || pressed.has(name)) continue;
      this.spent.delete(name);
      this.lift(name);
    }
  }

  /** Let go of everything. */
  clear(): void {
    for (const name of [...this.held.keys()]) {
      if (name.startsWith('pad')) this.spent.add(name);
      this.lift(name);
    }
  }

  private seatOfKey(code: string): Seat | null {
    // In a menu, F is for full screen
    if (this.menu && code === 'KeyF') return null;
    if (LEFT_KEYS.has(code)) return 0;
    if (RIGHT_KEYS.has(code)) return this.players === 1 ? 0 : 1;
    // The space bar is in the middle: in a round for two it belongs to nobody
    return code === 'Space' && (this.players === 1 || this.menu) ? 0 : null;
  }

  private press(name: string, seat: Seat): void {
    if (this.held.has(name)) return;
    const already = this.isDown(seat);
    this.held.set(name, seat);
    if (!already) this.to.down(seat);
  }

  private lift(name: string): void {
    const seat = this.held.get(name);
    if (seat === undefined) return;
    this.held.delete(name);
    if (!this.isDown(seat)) this.to.up(seat);
  }
}
