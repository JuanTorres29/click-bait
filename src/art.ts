/**
 * The museum, cut open like a doll's house. Everything is drawn by code: there are
 * no image files, so the whole game is one file that opens from a USB stick.
 */
import { type Look, STATUES, drawPuppet } from './puppet.ts';

type Ctx = CanvasRenderingContext2D;

/** Logical size of the picture. The camera may show more sky above and more ground below. */
export const W = 1600;
export const H = 900;
export const FLOOR = 742;
export const CEILING = 150;
export const HALL = { left: 52, right: 616 };
export const ROOM = { left: 668, right: 1556 };
/** Where everybody stands. */
export const SPOT = { guard: 486, thief: 1136, pedestal: 935, statues: [765, 1484], safe: 1288, dial: 560 } as const;
export const PLINTH = 104;

export const COLOR = {
  ink: '#0E1116',
  cream: '#F7EFD9',
  gold: '#F0B23C',
  red: '#E0402F',
  green: '#5FD08B',
  blue: '#2C4A73',
  hall: '#B4532F',
  room: '#2F8F7C',
  paper: '#EADFC3',
} as const;

export const FONT = { shout: 'Shrikhand', text: '"Barlow Condensed"' } as const;

const MARBLE: Look = { skin: '#EFE9DC', shade: '#CFC6B4', ink: '#BDB29D', top: '#E7E0D0', sleeve: '#CFC6B4', stripe: null, legs: '#D9D0BD', shoes: '#C9BFAA', bulk: 52 };

export function box(c: Ctx, x: number, y: number, w: number, h: number, color: string | CanvasGradient, r = 0): void {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

/* ------------------------------------------------------------------ outside */

export function sky(c: Ctx, top: number, left: number, right: number): void {
  const g = c.createLinearGradient(0, Math.min(top, -200), 0, FLOOR);
  g.addColorStop(0, '#0B1220');
  g.addColorStop(1, '#27476A');
  box(c, left, top, right - left, FLOOR + 60 - top, g);
  c.fillStyle = COLOR.cream;
  // The same stars every night
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const x = -900 + next() * 3400;
    const y = 80 - next() * 1700;
    const r = 0.8 + next() * 1.8;
    c.globalAlpha = 0.25 + next() * 0.6;
    if (x > left && x < right && y > top) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  // Neighbours, for very wide screens
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const w = 70 + next() * 70;
      const h = 160 + next() * 330;
      const x = side < 0 ? -20 - (i + 1) * 104 : 1620 + i * 104;
      box(c, x, FLOOR + 44 - h, w, h + 10, '#16263C');
      for (let k = 0; k < 7; k++) {
        if (next() < 0.42) box(c, x + 14 + (k % 2) * (w - 46), FLOOR + 20 - h + k * 40, 16, 20, k % 3 ? '#E9B552' : '#33507A');
      }
    }
  }
}

export function moon(c: Ctx, x: number, y: number, r: number): void {
  const glow = c.createRadialGradient(x, y, r * 0.8, x, y, r * 3.4);
  glow.addColorStop(0, 'rgba(247,233,190,.30)');
  glow.addColorStop(1, 'rgba(247,233,190,0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(x, y, r * 3.4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#F7E9BE';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(176,152,92,.35)';
  for (const [dx, dy, s] of [[-0.3, -0.2, 0.2], [0.28, 0.1, 0.15], [-0.05, 0.42, 0.12]] as const) {
    c.beginPath();
    c.arc(x + dx * r, y + dy * r, s * r, 0, Math.PI * 2);
    c.fill();
  }
}

/** Roof, outer walls, the wall between the two rooms and the ground: all in cut section. */
export function shell(c: Ctx, bottom: number): void {
  const cut = '#171B24';
  box(c, 0, 116, W, 36, cut);
  box(c, -14, 104, W + 28, 16, '#232936');
  box(c, 24, 140, 30, FLOOR - 90, cut);
  box(c, 1554, 140, 30, FLOOR - 90, cut);
  box(c, HALL.right, 140, ROOM.left - HALL.right, FLOOR - 90, cut);
  // Bricks where the saw went through
  c.strokeStyle = 'rgba(247,239,217,.07)';
  c.lineWidth = 2;
  c.beginPath();
  for (let y = 166, odd = false; y < FLOOR; y += 24, odd = !odd) {
    c.moveTo(HALL.right, y);
    c.lineTo(ROOM.left, y);
    const x = odd ? HALL.right + 17 : HALL.right + 34;
    c.moveTo(x, y);
    c.lineTo(x, y + 24);
  }
  c.stroke();
  box(c, -1200, FLOOR + 44, 4000, bottom - FLOOR + 80, COLOR.ink);
  box(c, 0, FLOOR + 38, W, 20, cut);
}

/* ------------------------------------------------------------------ the hallway */

/** `flip` says that the picture is mirrored, so that the sign can still be read. */
export function hall(c: Ctx, sign: readonly [string, string], flip: boolean): void {
  const { left, right } = HALL;
  const w = right - left;
  box(c, left, CEILING, w, FLOOR - CEILING, COLOR.hall);
  c.fillStyle = 'rgba(94,34,16,.16)';
  for (let x = left; x < right; x += 56) c.fillRect(x, CEILING, 28, 410);
  // Wainscot
  box(c, left, 560, w, FLOOR - 560, '#7A331F');
  box(c, left, 552, w, 12, '#E2A067');
  c.strokeStyle = 'rgba(30,10,4,.38)';
  c.lineWidth = 5;
  for (let x = left + 22; x < right - 60; x += 110) c.strokeRect(x, 588, 88, 116);
  box(c, left, FLOOR - 16, w, 16, '#4A1C10');
  // Floor
  box(c, left, FLOOR, w, 44, '#8C4A2A');
  c.fillStyle = 'rgba(30,10,4,.30)';
  for (let x = left - 20; x < right; x += 94) c.fillRect(Math.max(left, x), FLOOR, 3, 44);
  box(c, left, FLOOR + 20, w, 3, 'rgba(30,10,4,.30)');

  notice(c, 116, 262, sign, flip);
  chair(c, 176);

  // Brass switch, and its wire up the wall
  c.strokeStyle = '#4A1C10';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(600, CEILING);
  c.lineTo(600, 500);
  c.stroke();
  box(c, 588, 500, 24, 40, '#C98F2C', 4);
  box(c, 591, 503, 18, 34, COLOR.gold, 3);
  box(c, 596, 519, 8, 14, '#5B3A0D', 2);
}

function notice(c: Ctx, x: number, y: number, [one, two]: readonly [string, string], flip: boolean): void {
  box(c, x + 5, y + 8, 214, 132, 'rgba(30,10,4,.35)', 4);
  box(c, x, y, 214, 132, '#4A1C10', 4);
  box(c, x + 10, y + 10, 194, 112, COLOR.cream, 2);
  c.save();
  c.translate(x + 107, y);
  if (flip) c.scale(-1, 1);
  c.textAlign = 'center';
  c.fillStyle = COLOR.red;
  c.font = `700 34px ${FONT.text}`;
  c.fillText(one, 0, 56, 176);
  c.fillStyle = COLOR.ink;
  c.fillText(two, 0, 96, 176);
  c.restore();
}

function chair(c: Ctx, x: number): void {
  c.strokeStyle = '#2A0F08';
  c.lineWidth = 11;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 52, 520);
  c.lineTo(x - 42, 650);
  c.lineTo(x - 52, FLOOR - 4);
  c.moveTo(x - 42, 650);
  c.lineTo(x + 52, 650);
  c.lineTo(x + 58, FLOOR - 4);
  c.stroke();
  box(c, x - 50, 634, 110, 18, '#D9A441', 8);
  // Mug and doughnut for a long night
  box(c, x + 16, 606, 26, 28, COLOR.cream, 4);
  c.strokeStyle = COLOR.cream;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(x + 44, 619, 8, -1.3, 1.3);
  c.stroke();
  c.strokeStyle = '#E58AA0';
  c.lineWidth = 11;
  c.beginPath();
  c.ellipse(x - 16, 625, 14, 6, 0, 0, Math.PI * 2);
  c.stroke();
}

/** The hallway lamp and its light, behind whoever stands under it. */
export function hallLamp(c: Ctx, x: number, sway: number): void {
  c.save();
  c.translate(x, CEILING);
  c.rotate(sway);
  c.strokeStyle = COLOR.ink;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 74);
  c.stroke();
  const g = c.createLinearGradient(0, 100, 0, 600);
  g.addColorStop(0, 'rgba(255,214,120,.46)');
  g.addColorStop(1, 'rgba(255,214,120,.03)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-44, 112);
  c.lineTo(44, 112);
  c.lineTo(196, 592);
  c.lineTo(-196, 592);
  c.closePath();
  c.fill();
  c.fillStyle = '#FFE9B0';
  c.beginPath();
  c.arc(0, 112, 17, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1F2430';
  c.beginPath();
  c.moveTo(-58, 114);
  c.quadraticCurveTo(-50, 66, 0, 64);
  c.quadraticCurveTo(50, 66, 58, 114);
  c.closePath();
  c.fill();
  c.restore();
}

/* ------------------------------------------------------------------ the gallery */

const LAMPS = [SPOT.statues[0], SPOT.pedestal, 1110, SPOT.safe, SPOT.statues[1]];

/** A logo to hang on the wall instead of the painting. */
export interface Poster {
  image: CanvasImageSource;
  width: number;
  height: number;
  /** Light ink on nothing: it needs a dark wall behind. */
  dark: boolean;
}

/** `flip` says that the picture is mirrored, so that the logo can still be read. */
export function room(c: Ctx, poster: Poster | null, flip: boolean): void {
  const { left, right } = ROOM;
  const w = right - left;
  box(c, left, CEILING, w, FLOOR - CEILING, COLOR.room);
  c.fillStyle = 'rgba(10,60,52,.14)';
  for (let x = left; x < right; x += 74) c.fillRect(x, CEILING, 37, 450);
  box(c, left, CEILING + 34, w, 7, COLOR.paper);
  box(c, left, 606, w, FLOOR - 606, '#1D665A');
  box(c, left, 598, w, 11, COLOR.paper);
  box(c, left, FLOOR - 18, w, 18, COLOR.paper);
  // Floor: tiles in a hurry towards the horizon
  box(c, left, FLOOR, w, 44, '#E9D3A0');
  c.fillStyle = '#C99E57';
  for (let i = 0; i < 14; i++) {
    const x = left + i * 66 - 8;
    const top = i % 2 === 0;
    c.beginPath();
    const y = FLOOR + (top ? 0 : 20);
    const h = top ? 20 : 24;
    const lean = (x - (left + right) / 2) * 0.02;
    c.moveTo(Math.max(left, x), y);
    c.lineTo(Math.min(right, x + 66), y);
    c.lineTo(Math.min(right, x + 66 + lean), y + h);
    c.lineTo(Math.max(left, x + lean), y + h);
    c.fill();
  }

  for (const x of [SPOT.statues[0], SPOT.pedestal, SPOT.statues[1]]) niche(c, x);
  if (poster) logo(c, 1112, 312, poster, flip);
  else painting(c, 1030, 226, 164, 176);
  plaque(c, 1112, 424);

  for (const x of LAMPS) spotlight(c, x);

  statue(c, SPOT.statues[0], 1);
  statue(c, SPOT.statues[1], 3);
  pedestal(c, SPOT.pedestal);

  // The safe, on its own little step
  box(c, SPOT.safe - 122, 690, 244, FLOOR - 690, '#8A5A2B', 4);
  box(c, SPOT.safe - 122, 690, 244, 12, '#B67A3E', 4);
  safeBody(c);
}

function niche(c: Ctx, x: number): void {
  const half = 74;
  const path = (r: number) => {
    c.beginPath();
    c.moveTo(x - r, FLOOR - 18);
    c.lineTo(x - r, 336);
    c.arc(x, 336, r, Math.PI, 0);
    c.lineTo(x + r, FLOOR - 18);
    c.closePath();
  };
  c.fillStyle = COLOR.paper;
  path(half + 9);
  c.fill();
  const g = c.createLinearGradient(x - half, 0, x + half, 0);
  g.addColorStop(0, '#0F4A41');
  g.addColorStop(0.55, '#1A6B5D');
  g.addColorStop(1, '#156153');
  c.fillStyle = g;
  path(half);
  c.fill();
}

function spotlight(c: Ctx, x: number): void {
  box(c, x - 4, CEILING, 8, 18, COLOR.ink);
  box(c, x - 15, CEILING + 14, 30, 30, COLOR.ink, 6);
  const g = c.createLinearGradient(0, CEILING + 40, 0, 620);
  g.addColorStop(0, 'rgba(255,246,214,.50)');
  g.addColorStop(1, 'rgba(255,246,214,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - 14, CEILING + 44);
  c.lineTo(x + 14, CEILING + 44);
  c.lineTo(x + 104, 640);
  c.lineTo(x - 104, 640);
  c.closePath();
  c.fill();
}

function frame(c: Ctx, x: number, y: number, w: number, h: number): void {
  box(c, x - 8, y + 6, w + 24, h + 18, 'rgba(6,40,34,.35)', 4);
  box(c, x - 12, y - 12, w + 24, h + 24, '#B9801F', 3);
  box(c, x - 6, y - 6, w + 12, h + 12, COLOR.gold, 2);
}

/** Wide or tall, every logo gets about the same piece of wall. */
function logo(c: Ctx, cx: number, cy: number, { image, width, height, dark }: Poster, flip: boolean): void {
  const ratio = width / height;
  const w = Math.min(236, Math.max(90, Math.sqrt(27000 * ratio)));
  const h = Math.min(164, w / ratio);
  const wide = h * ratio;
  const pad = 13;
  frame(c, cx - wide / 2 - pad, cy - h / 2 - pad, wide + 2 * pad, h + 2 * pad);
  box(c, cx - wide / 2 - pad, cy - h / 2 - pad, wide + 2 * pad, h + 2 * pad, dark ? '#141A26' : '#FBF6E8');
  c.save();
  c.translate(cx, cy);
  if (flip) c.scale(-1, 1);
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, -wide / 2, -h / 2, wide, h);
  c.restore();
}

function painting(c: Ctx, x: number, y: number, w: number, h: number): void {
  frame(c, x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  box(c, x, y, w, h, '#F2C879');
  c.fillStyle = COLOR.red;
  c.beginPath();
  c.arc(x + w * 0.66, y + h * 0.36, 34, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1F5E7A';
  c.fillRect(x, y + h * 0.62, w, h);
  c.fillStyle = COLOR.cream;
  c.beginPath();
  c.moveTo(x + 46, y + h * 0.7);
  c.lineTo(x + 46, y + 40);
  c.lineTo(x + 100, y + h * 0.7);
  c.fill();
  c.fillStyle = COLOR.ink;
  c.beginPath();
  c.moveTo(x + 18, y + h * 0.72);
  c.lineTo(x + 118, y + h * 0.72);
  c.lineTo(x + 96, y + h * 0.85);
  c.lineTo(x + 40, y + h * 0.85);
  c.fill();
  c.restore();
}

function plaque(c: Ctx, x: number, y: number): void {
  box(c, x - 26, y, 52, 16, COLOR.paper, 2);
  box(c, x - 18, y + 5, 36, 2, '#8B7D5E');
  box(c, x - 12, y + 9, 24, 2, '#8B7D5E');
}

export function pedestal(c: Ctx, x: number): void {
  const top = FLOOR - PLINTH;
  box(c, x - 50, top + 14, 100, PLINTH - 26, '#D9CDB2');
  box(c, x + 12, top + 14, 38, PLINTH - 26, '#C4B697');
  box(c, x - 64, top, 128, 18, COLOR.paper, 3);
  box(c, x - 64, FLOOR - 16, 128, 16, COLOR.paper, 3);
}

function statue(c: Ctx, x: number, pose: number): void {
  pedestal(c, x);
  c.save();
  c.translate(x, FLOOR - PLINTH);
  c.scale(0.94, 0.94);
  drawPuppet(c, 'statue', STATUES[pose]!, 'shut', MARBLE);
  c.restore();
}

function safeBody(c: Ctx): void {
  const x = SPOT.safe;
  const y = SPOT.dial;
  box(c, x - 116, y - 122, 232, 254, '#10141B', 14);
  box(c, x - 108, y - 114, 216, 238, '#39424F', 10);
  box(c, x - 108, y - 114, 216, 12, '#56616F', 6);
  // Little shelf with two lamps: one for each half of the job
  box(c, x - 52, y - 160, 104, 40, '#10141B', 8);
}

export interface SafeState {
  /** Turn of the dial, in radians. */
  dial: number;
  /** 0 closed, 1 open. */
  open: number;
  half: boolean;
  done: boolean;
  /** 0 in the dark, 1 with the lights on. */
  light: number;
  /** How much of the job is done, from 0 to 1: a ring around the dial. */
  work: number;
}

const shade = (from: readonly [number, number, number], to: readonly [number, number, number], k: number) =>
  `rgb(${from.map((v, i) => Math.round(v + (to[i]! - v) * k)).join(',')})`;

/** Door, dial and lamps: the parts of the safe that move. */
export function safeFront(c: Ctx, s: SafeState): void {
  const x = SPOT.safe;
  const y = SPOT.dial;
  const metal = shade([28, 45, 58], [92, 105, 121], s.light);
  const dark = shade([14, 24, 33], [50, 59, 71], s.light);
  const brass = shade([120, 92, 38], [240, 178, 60], Math.max(s.light, 0.35));

  if (s.open > 0) {
    box(c, x - 92, y - 98, 184, 206, '#05070A', 6);
    const glow = c.createRadialGradient(x, y + 30, 10, x, y + 20, 170);
    glow.addColorStop(0, '#FFE08A');
    glow.addColorStop(1, 'rgba(240,178,60,.18)');
    c.globalAlpha = Math.min(1, s.open * 1.4);
    box(c, x - 92, y - 98, 184, 206, glow, 6);
    c.globalAlpha = 1;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 5 - row; i++) goldBar(c, x - 74 + i * 32 + row * 16, y + 84 - row * 22);
    }
  }
  // The door swings on the right hinge
  const width = 184 * Math.cos((Math.min(1, s.open) * Math.PI) / 2.15);
  const left = x + 92 - width;
  c.save();
  c.beginPath();
  c.roundRect(left, y - 98, Math.max(10, width), 206, 6);
  c.fillStyle = metal;
  c.fill();
  c.clip();
  c.translate(left, 0);
  c.scale(Math.max(0.06, width / 184), 1);
  c.translate(-(x - 92), 0);
  c.strokeStyle = dark;
  c.lineWidth = 6;
  c.strokeRect(x - 80, y - 86, 160, 182);
  for (const [bx, by] of [[-68, -74], [68, -74], [-68, 84], [68, 84]] as const) {
    c.fillStyle = brass;
    c.beginPath();
    c.arc(x + bx, y + by, 5, 0, Math.PI * 2);
    c.fill();
  }
  // Handle
  c.strokeStyle = brass;
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 28, y + 76);
  c.lineTo(x + 28, y + 76);
  c.stroke();
  // Dial
  c.fillStyle = dark;
  c.beginPath();
  c.arc(x, y, 52, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = brass;
  c.beginPath();
  c.arc(x, y, 44, 0, Math.PI * 2);
  c.fill();
  if (s.work > 0) {
    c.lineCap = 'butt';
    c.lineWidth = 13;
    c.strokeStyle = 'rgba(247,239,217,.18)';
    c.beginPath();
    c.arc(x, y, 63, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = COLOR.green;
    c.beginPath();
    c.arc(x, y, 63, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.work));
    c.stroke();
  }
  c.save();
  c.translate(x, y);
  c.rotate(s.dial);
  c.strokeStyle = COLOR.ink;
  for (let i = 0; i < 20; i++) {
    c.lineWidth = i % 5 === 0 ? 4 : 2;
    c.beginPath();
    c.moveTo(0, -41);
    c.lineTo(0, i % 5 === 0 ? -30 : -35);
    c.stroke();
    c.rotate(Math.PI / 10);
  }
  c.fillStyle = COLOR.ink;
  c.beginPath();
  c.arc(0, 0, 21, 0, Math.PI * 2);
  c.fill();
  box(c, -4, -27, 8, 34, COLOR.cream, 3);
  c.restore();
  c.restore();

  bulb(c, x - 24, y - 140, s.half);
  bulb(c, x + 24, y - 140, s.done);
}

function goldBar(c: Ctx, x: number, y: number): void {
  c.fillStyle = '#C98718';
  c.fillRect(x, y, 29, 18);
  c.fillStyle = '#FFD76B';
  c.beginPath();
  c.moveTo(x + 4, y);
  c.lineTo(x + 25, y);
  c.lineTo(x + 29, y + 7);
  c.lineTo(x, y + 7);
  c.fill();
}

function bulb(c: Ctx, x: number, y: number, on: boolean): void {
  if (on) {
    const g = c.createRadialGradient(x, y, 4, x, y, 46);
    g.addColorStop(0, 'rgba(95,208,139,.75)');
    g.addColorStop(1, 'rgba(95,208,139,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 46, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = on ? '#8CF3B4' : '#33404D';
  c.beginPath();
  c.arc(x, y, 11, 0, Math.PI * 2);
  c.fill();
}

/* ------------------------------------------------------------------ lettering */

/** Big hand-lettered words. `k` goes from 0 to 1 as they pop in. */
export function shout(c: Ctx, text: string, x: number, y: number, size: number, color: string, k: number, maxWidth = 1500, tilt = -0.06): void {
  if (k <= 0) return;
  c.save();
  c.font = `${size}px ${FONT.shout}`;
  const fit = Math.min(1, maxWidth / c.measureText(text).width);
  c.translate(x, y);
  c.rotate(tilt);
  const s = spring(k) * fit;
  c.scale(s, s);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = COLOR.ink;
  c.fillStyle = COLOR.ink;
  c.lineWidth = size * 0.17;
  c.strokeText(text, size * 0.05, size * 0.07);
  c.fillText(text, size * 0.05, size * 0.07);
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}

/** 0 to 1 with a small overshoot. */
export const spring = (k: number): number => {
  if (k >= 1) return 1;
  const p = k - 1;
  return 1 + 2.7 * p * p * p + 1.7 * p * p;
};

/** Sun rays behind a word. */
export function rays(c: Ctx, x: number, y: number, r: number, turn: number, color: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = color;
  const n = 14;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r);
    c.lineTo(Math.cos(((i + 0.5) / n) * Math.PI * 2) * r, Math.sin(((i + 0.5) / n) * Math.PI * 2) * r);
    c.fill();
  }
  c.restore();
}
