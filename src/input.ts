/** One button per player: a key, a gamepad, a touch or a big arcade button that types a key. */
import type { Seat } from './session.ts';

export interface Buttons {
  down(seat: Seat): void;
  up(seat: Seat): void;
}

/** Which key belongs to whom when two people share a keyboard. */
const LEFT_KEYS = new Set(['KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyZ', 'ShiftLeft', 'ControlLeft', 'Digit1']);
const RIGHT_KEYS = new Set(['KeyL', 'KeyK', 'KeyP', 'KeyO', 'KeyM', 'ShiftRight', 'ControlRight', 'Enter', 'Digit0', 'ArrowUp', 'ArrowRight']);
const SOLO_KEYS = new Set([...LEFT_KEYS, ...RIGHT_KEYS, 'Space', 'ArrowDown', 'ArrowLeft']);

export class Input {
  /** With one player every key, pad and touch is the same button. */
  players: 1 | 2 = 1;
  /** Off while a menu is open, so that keys can move between its buttons. */
  active = false;

  private readonly to: Buttons;
  /** What is being held, and by whom. */
  private readonly held = new Map<string, Seat>();

  constructor(area: HTMLElement, to: Buttons) {
    this.to = to;
    addEventListener('keydown', (e) => {
      if (!this.active || e.metaKey || e.altKey) return;
      const seat = this.seatOfKey(e.code);
      if (seat === null) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, seat);
    });
    addEventListener('keyup', (e) => this.lift(e.code));
    area.addEventListener('pointerdown', (e) => {
      if (!this.active || (e.target as Element).closest('button')) return;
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

  /** Gamepads have no events: look at them on every frame. */
  poll(): void {
    if (!navigator.getGamepads) return;
    navigator.getGamepads().forEach((pad, i) => {
      if (!pad) return;
      const name = `pad${i}`;
      const down = pad.buttons.slice(0, 8).some((b) => b.pressed);
      if (down && !this.held.has(name) && this.active) this.press(name, this.players === 2 && i % 2 === 1 ? 1 : 0);
      if (!down) this.lift(name);
    });
  }

  clear(): void {
    for (const name of [...this.held.keys()]) this.lift(name);
  }

  private seatOfKey(code: string): Seat | null {
    if (this.players === 1) return SOLO_KEYS.has(code) ? 0 : null;
    if (LEFT_KEYS.has(code)) return 0;
    return RIGHT_KEYS.has(code) ? 1 : null;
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
