/**
 * Puts a round on a canvas. It only watches: it never changes the round, so the same
 * code draws the player's screen, the attract mode and the crowd's screen.
 */
import {
  CEILING, COLOR, FLOOR, FONT, H, PLINTH, type Poster, ROOM, SPOT, W,
  box, hall, hallLamp, moon, rays, room, safeFront, shell, shout, sky,
} from './art.ts';
import { GUARD, type Mood, type Pose, STATUES, THIEF, blend, drawPuppet } from './puppet.ts';
import { type Outcome, RULES, type RoundEvent, holds } from './rules.ts';
import type { Words } from './text.ts';

/** What the stage needs to know about a round. A real Round fits, and so does a copy sent to another window. */
export interface Watched {
  t: number;
  holding: boolean;
  hidden: number;
  progress: number;
  events: readonly RoundEvent[];
  outcome: Outcome | null;
}

/** Whose eyes: the guard sees a dark room until the light goes on. */
export type Eyes = 'guard' | 'thief' | 'crowd';

type Ctx = CanvasRenderingContext2D;
type Light = 'lit' | 'night' | 'dark';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
}

interface Noise {
  text: string;
  age: number;
  big: boolean;
}

/** Seconds for a hand to get back to the dial on screen. The rules do it at once. */
const BACK = 0.1;
const EAR = { x: 500, y: 470 };
/** Over the heads, so that nobody's face is covered. */
const SHOUT_Y = 214;

export class Stage {
  readonly canvas: HTMLCanvasElement;
  words: Words;
  eyes: Eyes = 'crowd';
  /** Flipped, so that the thief of a duel is always on that player's side. */
  mirror = false;
  /** The clock can hide while a menu is on top. */
  ruler = true;
  /** No shaking for people who ask for less motion. */
  still = false;
  /** Names over each side of the picture. */
  tags: { guard: string; thief: string } | null = null;
  /** The first screen has the list of the most wanted on the left: the big word moves to the right, and leaves the picture on the wall in sight. */
  listed = false;

  private poster: Poster | null = null;
  private readonly c: Ctx;
  private readonly scratch = document.createElement('canvas');
  private readonly layers = new Map<string, HTMLCanvasElement>();
  private scale = 1;
  private view = { x: 0, y: 0, w: W, h: H };

  private round: Watched | null = null;
  private seen = 0;
  /** Which statue the thief plays this time. */
  statue = 0;
  private time = 0;
  /** Seconds since the round ended. */
  private after = 0;
  private lightNow: Light = 'dark';
  private lightWas: Light = 'dark';
  private lightAge = 9;
  /** 0 with the hands on the dial, 1 on the pedestal. */
  private away = 1;
  private guard: Pose = GUARD.listen!;
  private perk = 9;
  private dial = 0;
  private open = 0;
  private shake = 0;
  private sparks: Spark[] = [];
  private noises: Noise[] = [];

  constructor(canvas: HTMLCanvasElement, words: Words) {
    this.canvas = canvas;
    this.words = words;
    this.c = canvas.getContext('2d', { alpha: false })!;
  }

  /** Fit the picture into a box of CSS pixels. Tall screens get more sky and more ground. */
  resize(width: number, height: number, dpr = Math.min(2, devicePixelRatio || 1)): void {
    const shape = width / height;
    // Narrow screens come closer, but keep the guard, the thief and the safe in the picture
    let w = Math.max(1130, H * shape);
    let h = w / shape;
    if (h < H) {
      h = H;
      w = h * shape;
    }
    const x = w >= W ? (W - w) / 2 : 400 * (1 - (w - 1130) / (W - 1130));
    this.view = { x, y: h > H ? -(h - H) * 0.5 : 0, w, h };
    this.scale = (width / w) * dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.layers.clear();
  }

  /** Hang a logo in the golden frame, or give the painting back. */
  hang(poster: Poster | null): void {
    this.poster = poster;
    this.layers.clear();
  }

  /** Start watching a round, or an empty museum. */
  watch(round: Watched | null, statue = Math.floor(Math.random() * STATUES.length)): void {
    this.round = round;
    this.seen = 0;
    this.after = 0;
    this.statue = statue % STATUES.length;
    this.noises = [];
    this.sparks = [];
    this.perk = 9;
    this.away = 1;
    this.open = 0;
    this.setLight(this.eyes === 'guard' ? 'dark' : 'night');
  }

  draw(dt: number): void {
    this.time += dt;
    this.lightAge += dt;
    this.perk += dt;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.round) this.follow(this.round, dt);

    const c = this.c;
    const jolt = this.still ? 0 : this.shake * this.shake * 22;
    const dx = Math.sin(this.time * 71) * jolt;
    const dy = Math.cos(this.time * 83) * jolt;

    this.paste('base', 1, dx, dy);
    this.gallery(dx, dy);
    this.camera(c, this.mirror, dx, dy);
    this.hallway(dt);
    this.waves();
    this.fly(dt);
    this.camera(c, false, dx, dy);
    this.letters(dt);
    if (this.ruler) this.clock();
    if (this.lightNow === 'lit' && this.lightAge < 0.14) {
      c.fillStyle = `rgba(255,250,225,${0.8 * (1 - this.lightAge / 0.14)})`;
      c.fillRect(this.left - 50, this.view.y - 50, this.view.w + 100, this.view.h + 100);
    }
  }

  /* ---------------------------------------------------------------- following the round */

  private follow(r: Watched, dt: number): void {
    for (; this.seen < r.events.length; this.seen++) this.react(r.events[this.seen]!);
    this.away = r.holding ? Math.max(0, this.away - dt / BACK) : r.hidden;
    if (r.holding && !r.outcome) this.dial += dt * (this.dial % 2 < 1.2 ? 3.4 : -2.2);
    if (r.outcome) this.after += dt;
    this.open = r.outcome === 'cleaned' ? Math.min(1, this.after / 0.35) : 0;
  }

  private react(e: RoundEvent): void {
    if (e.kind === 'click' || e.kind === 'clunk') {
      this.noises.push({ text: e.kind === 'click' ? this.words.click : this.words.clunk, age: 0, big: e.kind === 'clunk' });
      this.perk = 0;
    }
    // The guard must not see the dust: it would give the fake away
    if (e.kind === 'hide' && this.eyes !== 'guard') this.puff(SPOT.thief, FLOOR - 10, 9, '#D9CDB2', 120);
    if (e.kind === 'end') {
      this.after = 0;
      this.setLight(e.outcome === 'cleaned' ? 'night' : 'lit');
      this.shake = e.outcome === 'baited' ? 0.35 : 0.8;
      if (e.outcome === 'cleaned') this.coins();
      if (e.outcome === 'baited') this.puff(SPOT.pedestal, FLOOR - PLINTH, 12, '#F7EFD9', 160);
    }
  }

  private setLight(to: Light): void {
    if (to === this.lightNow) return;
    this.lightWas = this.lightNow;
    this.lightNow = to;
    this.lightAge = 0;
  }

  /* ---------------------------------------------------------------- the picture */

  /** Left edge of what the camera sees. */
  private get left(): number {
    return this.mirror ? W - this.view.x - this.view.w : this.view.x;
  }

  private camera(c: Ctx, flip: boolean, dx = 0, dy = 0): void {
    const k = this.scale;
    c.setTransform(k, 0, 0, k, (dx - this.left) * k, (dy - this.view.y) * k);
    if (flip) c.transform(-1, 0, 0, 1, W, 0);
  }

  /** The parts that do not move are painted once per size and pasted on every frame. */
  private paste(name: 'base' | Light, alpha: number, dx: number, dy: number): void {
    const key = `${name}${this.mirror ? '<' : '>'}${this.words.lang}`;
    let layer = this.layers.get(key);
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = this.canvas.width;
      layer.height = this.canvas.height;
      const l = layer.getContext('2d')!;
      this.camera(l, this.mirror);
      if (name === 'base') this.paintBase(l);
      else this.paintRoom(l, name);
      this.layers.set(key, layer);
    }
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = alpha;
    c.drawImage(layer, dx * this.scale, dy * this.scale);
    c.globalAlpha = 1;
  }

  private paintBase(l: Ctx): void {
    const { x, y, w, h } = this.view;
    const left = Math.min(x, W - x - w) - 40;
    const right = Math.max(x + w, W - x) + 40;
    sky(l, y - 40, left, right);
    // Between the words and the marks, or below them on a tall screen
    moon(l, x + w * 0.775, h > H * 1.3 ? y + h * 0.265 : 92, 46);
    hall(l, this.words.notice, this.mirror);
    shell(l, y + h + 60);
  }

  private paintRoom(l: Ctx, light: Light): void {
    room(l, this.poster, this.mirror);
    if (light === 'night') {
      l.globalCompositeOperation = 'multiply';
      l.fillStyle = '#3F7390';
      l.fillRect(0, 0, W, H);
      l.globalCompositeOperation = 'source-over';
      const g = l.createRadialGradient(1130, 520, 120, 1130, 520, 640);
      g.addColorStop(0, 'rgba(6,14,24,.05)');
      g.addColorStop(1, 'rgba(6,14,24,.72)');
      l.fillStyle = g;
      l.fillRect(0, 0, W, H);
    }
    if (light === 'dark') {
      l.fillStyle = 'rgba(7,10,16,.95)';
      l.fillRect(0, 0, W, H);
      // Around the safe and the free pedestal there is nothing to see at all
      const g = l.createRadialGradient(1100, 560, 150, 1100, 560, 420);
      g.addColorStop(0, 'rgba(7,10,16,1)');
      g.addColorStop(1, 'rgba(7,10,16,0)');
      l.fillStyle = g;
      l.fillRect(0, 0, W, H);
    }
    // Trim what sticks out of the room, once and at the end, so that no bright edge is left
    l.globalCompositeOperation = 'destination-in';
    l.fillStyle = '#000';
    l.fillRect(ROOM.left, CEILING, ROOM.right - ROOM.left, FLOOR + 44 - CEILING);
    l.globalCompositeOperation = 'source-over';
  }

  private gallery(dx: number, dy: number): void {
    const c = this.c;
    const fade = Math.min(1, this.lightAge / (this.lightNow === 'lit' ? 0.03 : 0.3));
    if (fade < 1) this.paste(this.lightWas, 1, dx, dy);
    this.paste(this.lightNow, fade, dx, dy);

    this.camera(c, this.mirror, dx, dy);
    const r = this.round;
    const half = (r?.progress ?? 0) >= RULES.half && !!r?.events.some((e) => e.kind === 'clunk');
    if (this.lightNow === 'dark') {
      if (half) {
        const g = c.createRadialGradient(SPOT.safe - 24, SPOT.dial - 140, 3, SPOT.safe - 24, SPOT.dial - 140, 60);
        g.addColorStop(0, '#8CF3B4');
        g.addColorStop(0.2, 'rgba(95,208,139,.75)');
        g.addColorStop(1, 'rgba(95,208,139,0)');
        c.fillStyle = g;
        c.fillRect(SPOT.safe - 90, SPOT.dial - 205, 130, 130);
      }
      return;
    }
    const lit = this.lightNow === 'lit' ? 1 : 0;
    safeFront(c, { dial: this.dial, open: this.open, half, done: r?.outcome === 'cleaned', light: lit, work: r?.outcome ? 0 : (r?.progress ?? 0) / RULES.crack });
    this.drawThief(r, lit === 1);
    if (r?.outcome === 'busted' || r?.outcome === 'late') {
      const beat = 0.5 + 0.5 * Math.sin(this.after * 13);
      c.fillStyle = `rgba(224,64,47,${0.24 * beat * Math.max(0, 1 - this.after / 3)})`;
      c.fillRect(ROOM.left, 150, ROOM.right - ROOM.left, FLOOR - 106);
    }
  }

  private drawThief(r: Watched | null, lit: boolean): void {
    if (!r) return;
    const c = this.c;
    const k = this.away;
    const target = STATUES[this.statue]!;
    let pose = k < 0.5 ? blend(THIEF.crack!, THIEF.stand!, k * 2) : blend(THIEF.stand!, target, k * 2 - 1);
    let x = SPOT.thief + (SPOT.pedestal - SPOT.thief) * k;
    let y = FLOOR - PLINTH * k - Math.sin(k * Math.PI) * 66;
    let mood: Mood = k >= 1 ? 'shut' : 'calm';
    let loot = false;
    if (k <= 0) y += Math.sin(this.time * 9) * 1.4;
    if (r.outcome === 'busted' || r.outcome === 'late') {
      pose = blend(pose, THIEF.caught!, Math.min(1, this.after / 0.12));
      mood = 'wide';
      y -= Math.abs(Math.sin(Math.min(1, this.after / 0.3) * Math.PI)) * 24;
    } else if (r.outcome === 'baited') {
      mood = this.after > 1.15 ? 'smug' : 'shut';
    } else if (r.outcome === 'cleaned') {
      // Out through the ceiling with the bag
      const run = Math.max(0, this.after - 0.45);
      pose = blend(pose, THIEF.escape!, Math.min(1, run / 0.18));
      loot = run > 0.05;
      x -= Math.min(1, run / 0.5) * 190;
      y -= Math.min(1, run / 0.55) * 96 + Math.sin(this.time * 5) * 4 * Math.min(1, run);
      mood = 'smug';
      if (run > 0.1) {
        c.strokeStyle = '#D9CDB2';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(x - 34, y - 236);
        c.lineTo(x - 30, 150);
        c.stroke();
      }
    }
    this.figure('thief', pose, mood, x, y, lit ? 0 : 0.34, loot);
  }

  /** Characters are drawn apart so that the night can tint them without touching the room. */
  private figure(role: 'thief', pose: Pose, mood: Mood, x: number, y: number, night: number, loot: boolean): void {
    const s = this.scratch;
    const k = this.scale;
    const size = { w: 420, h: 480 };
    const w = Math.ceil(size.w * k);
    const h = Math.ceil(size.h * k);
    if (s.width !== w || s.height !== h) {
      s.width = w;
      s.height = h;
    }
    const d = s.getContext('2d')!;
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.clearRect(0, 0, w, h);
    d.setTransform(k, 0, 0, k, (size.w / 2) * k, (size.h - 60) * k);
    if (loot) this.sack(d, pose);
    drawPuppet(d, role, pose, mood);
    if (night > 0) {
      d.globalCompositeOperation = 'source-atop';
      d.fillStyle = `rgba(38,84,118,${night})`;
      d.fillRect(-size.w, -size.h, size.w * 2, size.h * 2);
      d.globalCompositeOperation = 'source-over';
    }
    this.c.drawImage(s, x - size.w / 2, y - (size.h - 60), size.w, size.h);
  }

  private sack(d: Ctx, pose: Pose): void {
    const [x, y] = pose.handFar;
    d.fillStyle = '#B98A4B';
    d.beginPath();
    d.moveTo(x - 10, y);
    d.quadraticCurveTo(x - 62, y + 92, x + 4, y + 98);
    d.quadraticCurveTo(x + 70, y + 90, x + 12, y);
    d.fill();
    d.fillStyle = '#5B3A0D';
    d.font = `700 46px ${FONT.text}`;
    d.textAlign = 'center';
    d.save();
    d.translate(x + 2, y + 74);
    if (this.mirror) d.scale(-1, 1);
    d.fillText('$', 0, 0);
    d.restore();
  }

  private hallway(dt: number): void {
    const r = this.round;
    let target = GUARD.listen!;
    let speed = 9;
    let mood: Mood = 'calm';
    const lit = r?.events.some((e) => e.kind === 'switch') ?? false;
    if (this.perk < 0.55) {
      target = GUARD.perk!;
      speed = 22;
      mood = 'wide';
    }
    if (lit) {
      target = GUARD.light!;
      speed = 30;
      mood = 'wide';
    }
    if (r?.outcome === 'busted' || r?.outcome === 'late') {
      if (this.after > 0.45) target = GUARD.proud!;
      mood = 'smug';
      speed = 12;
    } else if (r?.outcome === 'baited') {
      if (this.after > 0.5) target = GUARD.puzzled!;
      mood = 'wide';
      speed = 12;
    } else if (r?.outcome === 'cleaned') {
      target = GUARD.puzzled!;
      mood = 'wide';
    }
    this.guard = blend(this.guard, target, 1 - Math.exp(-dt * speed));
    const c = this.c;
    hallLamp(c, 420, this.still ? 0 : Math.sin(this.time * 1.1) * 0.018);
    c.save();
    c.translate(SPOT.guard, FLOOR);
    const breath = Math.sin(this.time * 2.1) * 0.006;
    c.scale(1 - breath * 0.4, 1 + breath);
    drawPuppet(c, 'guard', this.guard, mood);
    c.restore();
  }

  /** Rings from the dial to the guard's ear. */
  private waves(): void {
    const c = this.c;
    for (const n of this.noises) {
      const k = n.age / 0.55;
      if (k >= 1) continue;
      const reach = SPOT.safe - EAR.x;
      c.strokeStyle = n.big ? COLOR.green : COLOR.gold;
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const radius = 70 + (reach - 70) * Math.min(1, k * 1.15) - i * 46;
        if (radius < 60) continue;
        c.globalAlpha = (1 - k) * (0.95 - i * 0.28);
        c.lineWidth = n.big ? 13 : 9;
        c.beginPath();
        c.arc(SPOT.safe, SPOT.dial - 40, radius, Math.PI * 0.93, Math.PI * 1.07);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }

  private letters(dt: number): void {
    const c = this.c;
    const side = (x: number) => (this.mirror ? W - x : x);
    for (const n of this.noises) {
      n.age += dt;
      if (n.age > 0.95) continue;
      c.globalAlpha = Math.min(1, (0.95 - n.age) / 0.25);
      const color = n.big ? COLOR.green : COLOR.gold;
      // In the middle of the dark, or over the safe when there is a thief to see
      const x = this.eyes === 'guard' ? 1112 : 1278;
      shout(c, n.text, side(x), (this.tags ? 322 : 292) - n.age * 16, n.big ? 118 : 104, color, Math.min(1, n.age / 0.16), 520, -0.07);
      c.globalAlpha = 1;
    }
    this.noises = this.noises.filter((n) => n.age <= 0.95);
    const r = this.round;
    if (this.tags && !r?.outcome) this.nameTags(side);
    if (!r?.outcome || this.after < 0.12) return;
    const k = Math.min(1, (this.after - 0.12) / 0.28);
    const color = { busted: COLOR.red, late: COLOR.red, baited: COLOR.gold, cleaned: COLOR.green }[r.outcome];
    const { w, h } = this.view;
    const from = this.listed && w > h ? 0.34 : 0;
    const cx = this.left + (w * (1 + from)) / 2;
    c.save();
    c.beginPath();
    c.rect(0, CEILING, W, FLOOR - 106);
    c.clip();
    if (!this.still) rays(c, cx, SHOUT_Y, 900 * k, this.after * 0.14, 'rgba(255,240,200,.055)');
    c.restore();
    shout(c, this.words.outcome[r.outcome], cx, SHOUT_Y, from ? 150 : 176, color, k, w * (1 - from) * 0.86, -0.045);
  }

  private nameTags(side: (x: number) => number): void {
    const c = this.c;
    const x = this.left;
    const { w } = this.view;
    const tags = this.tags!;
    c.font = `700 34px ${FONT.text}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [text, at, color, ink] of [[tags.guard, 334, COLOR.blue, COLOR.cream], [tags.thief, 1112, COLOR.cream, COLOR.ink]] as const) {
      const width = c.measureText(text).width + 40;
      const cx = Math.max(x + width / 2 + 16, Math.min(x + w - width / 2 - 16, side(at)));
      box(c, cx - width / 2, 166, width, 50, color, 6);
      c.fillStyle = ink;
      c.fillText(text, cx, 192);
    }
    c.textBaseline = 'alphabetic';
  }

  /* ---------------------------------------------------------------- the clock */

  /** Ten seconds in a line. Clicks are public; the holds show up when the round is over. */
  private clock(): void {
    const c = this.c;
    const x = this.left;
    const { w } = this.view;
    const r = this.round;
    const left = x + w * 0.075;
    const right = x + w * 0.875;
    const y = 852;
    const at = (t: number) => left + ((right - left) * Math.min(t, RULES.clock)) / RULES.clock;
    const t = r?.t ?? 0;

    box(c, left - 8, y - 5, right - left + 16, 10, '#2B313D', 5);
    for (let s = 0; s <= RULES.clock; s++) box(c, at(s) - 1.5, y - 13, 3, 26, '#4A5261');
    box(c, left - 8, y - 5, at(t) - left + 8, 10, '#8A8FA0', 5);

    if (r) {
      if (this.eyes !== 'guard' || r.outcome) {
        const open = r.outcome ? r.events : [...r.events, { t: r.t, kind: 'end', outcome: 'late' } as RoundEvent];
        for (const h of holds(open)) {
          const grow = r.outcome && this.eyes === 'guard' ? Math.min(1, this.after / 0.7) : 1;
          box(c, at(h.from), y - 12, Math.max(5, (at(h.to) - at(h.from)) * grow), 24, h.halfSaved ? '#E77C3C' : COLOR.red, 5);
        }
      }
      for (const e of r.events) {
        const px = at(e.t);
        if (e.kind === 'click') box(c, px - 4, y - 27, 8, 54, COLOR.gold, 4);
        if (e.kind === 'clunk') {
          c.fillStyle = COLOR.green;
          c.beginPath();
          c.moveTo(px, y - 26);
          c.lineTo(px + 15, y);
          c.lineTo(px, y + 26);
          c.lineTo(px - 15, y);
          c.fill();
        }
        if (e.kind === 'switch') this.bulbIcon(px, y - 42);
      }
    }
    // Needle
    c.fillStyle = COLOR.cream;
    c.beginPath();
    c.arc(at(t), y, 11, 0, Math.PI * 2);
    c.fill();
    const rest = Math.max(0, RULES.clock - t);
    c.font = `64px ${FONT.shout}`;
    c.textAlign = 'center';
    c.fillStyle = rest <= 3 ? '#FF6A55' : COLOR.cream;
    c.fillText(String(Math.ceil(rest - 1e-6)), x + w * 0.94, y + 22);
  }

  private bulbIcon(x: number, y: number): void {
    const c = this.c;
    c.fillStyle = '#FFE9B0';
    c.beginPath();
    c.arc(x, y - 6, 13, 0, Math.PI * 2);
    c.fill();
    box(c, x - 6, y + 5, 12, 10, '#8A8FA0', 2);
  }

  /* ---------------------------------------------------------------- little things that fly */

  private puff(x: number, y: number, n: number, color: string, speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      this.sparks.push({
        x, y, vx: Math.cos(a) * speed * (0.6 + Math.random() * 0.6), vy: Math.sin(a) * speed * 0.5 * Math.random(),
        age: 0, life: 0.4 + Math.random() * 0.25, size: 7 + Math.random() * 9, color,
      });
    }
  }

  private coins(): void {
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * (0.15 + 0.85 * Math.random());
      const v = 380 + Math.random() * 620;
      this.sparks.push({
        x: SPOT.safe + (Math.random() - 0.5) * 90, y: SPOT.dial + 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        age: -Math.random() * 0.25, life: 1.5 + Math.random() * 0.8, size: 11 + Math.random() * 7, color: '#FFD76B',
      });
    }
  }

  private fly(dt: number): void {
    const c = this.c;
    for (const s of this.sparks) {
      s.age += dt;
      if (s.age < 0) continue;
      const coin = s.color === '#FFD76B';
      if (coin) s.vy += 1500 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (coin && s.y > FLOOR + 14 && s.vy > 0) {
        s.vy *= -0.38;
        s.vx *= 0.6;
        s.y = FLOOR + 14;
      }
      const k = s.age / s.life;
      if (k >= 1 || s.x < ROOM.left + 12 || s.x > ROOM.right - 12) continue;
      c.globalAlpha = coin ? Math.min(1, (1 - k) * 4) : (1 - k) * 0.7;
      c.fillStyle = s.color;
      c.beginPath();
      if (!coin) {
        c.arc(s.x, s.y, s.size * (0.6 + k), 0, Math.PI * 2);
        c.fill();
        continue;
      }
      const turn = Math.abs(Math.cos(s.age * 9 + s.size));
      c.fillStyle = '#B4770F';
      c.ellipse(s.x, s.y, s.size * turn + 3, s.size + 1, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = s.color;
      c.beginPath();
      c.ellipse(s.x - 1.5, s.y - 1, s.size * turn, s.size - 1.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#D9981F';
      c.beginPath();
      c.ellipse(s.x - 1.5, s.y - 1, s.size * turn * 0.5, s.size * 0.55, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    this.sparks = this.sparks.filter((s) => s.age < s.life);
  }
}
