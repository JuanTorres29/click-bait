/** The booth: menus, rounds and results. The rules, the house and the drawing live in their own files. */
import './style.css';
import { alias, pickAlias } from './alias.ts';
import { Board, safeShelf } from './board.ts';
import { CrowdLink, CrowdScreen, type Picture, type Row, fillBoard } from './crowd.ts';
import { Demo } from './demo.ts';
import { HouseGuard, HouseThief } from './house-player.ts';
import { Input } from './input.ts';
import { RULES, Round, type RoundEvent, inTime } from './rules.ts';
import { Duel, type Percent, RUN, type Seat, Solo, percent, reading } from './session.ts';
import { Setup } from './setup.ts';
import { Sound } from './sound.ts';
import { Stage } from './stage.ts';
import { type Lang, TEXT, type Words, money } from './text.ts';

type Screen = 'title' | 'brief' | 'round' | 'reveal' | 'over';

const el = (id: string) => document.getElementById(id)!;
const app = el('app');
const write = (id: string, text: string) => {
  const node = el(id);
  if (node.textContent !== text) node.textContent = text;
};
const flag = (name: string, on: boolean) => app.toggleAttribute(`data-${name}`, on);

/** Seconds each screen stays when nobody touches anything. */
const PAUSE = { demo: 2.8, brief: 1.5, swap: 2.6, reveal: 3.4, skip: 1.1, idle: 40, away: 12, stillDown: 0.35 };
/** Seconds that a press takes to count in a menu: for a second player to join in, for the results to be read. */
const WAIT = { friend: 0.3, results: 2, together: 3 };

class Booth {
  private words: Words;
  private readonly stage: Stage;
  private readonly sound = new Sound();
  private readonly input: Input;
  private readonly demo = new Demo();
  private readonly shelf = safeShelf();
  private readonly board = new Board(this.shelf);
  private readonly crowd = new CrowdLink();
  private readonly setup: Setup;
  /** Who is playing, and when that run was written on the board: its line stays marked until somebody else starts. */
  private alias = 0;
  private playedAt = 0;
  private serial = 0;

  private screen: Screen = 'title';
  /** Seconds in this screen. */
  private age = 0;
  private solo: Solo | null = null;
  private duel: Duel | null = null;
  private lastPoint: Seat = 0;
  private round = new Round();
  private house: HouseGuard | HouseThief | null = null;
  private heard = 0;
  private nextBeat = 0;
  private nextTick = 0;
  private nextRatchet = 0;
  /** The first round of each role waits for the player. */
  private readonly explained = new Set<string>();
  private waiting = false;
  /** Seconds to wait for somebody before going back to the first screen. */
  private patience: number = PAUSE.idle;
  /** Seconds since somebody pressed the button on the first screen. */
  private knock: number | null = null;

  constructor(lang: Lang) {
    this.words = TEXT[lang];
    this.stage = new Stage(el('stage') as HTMLCanvasElement, this.words);
    this.stage.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.input = new Input(app, { down: (seat) => this.down(seat), up: (seat) => this.up(seat) });
    const press = (id: string, run: () => void) =>
      el(id).addEventListener('click', (e) => {
        this.sound.wake();
        // After a click with the mouse, the next press of the space bar is for the game again
        if (e.detail > 0) el(id).blur();
        run();
      });
    press('solo', () => this.startSolo());
    press('duel', () => this.startDuel());
    press('again', () => this.again());
    press('home', () => this.title());
    this.setup = new Setup(this.words, this.shelf, {
      crowd: () => this.crowd.show(),
      clear: () => {
        this.board.clear();
        this.wanted();
      },
      poster: (poster, url) => {
        this.stage.hang(poster);
        this.crowd.poster = url;
      },
    });
    press('mute', () => {
      this.sound.muted = !this.sound.muted;
      this.label();
    });
    press('lang', () => {
      this.words = TEXT[this.words.lang === 'en' ? 'es' : 'en'];
      this.stage.words = this.words;
      this.label();
      this.wanted();
      if (this.screen === 'over') this.sum();
    });
    addEventListener('resize', () => this.resize());
    this.label();
    this.resize();
    this.title();
    let last = performance.now();
    const frame = (now: number) => {
      // Ask for the next frame first: whatever goes wrong in this one, the booth goes on
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      this.input.active = !this.setup.open;
      this.input.poll();
      this.step(dt);
      this.stage.draw(dt);
      this.tellCrowd();
      this.sound.update();
    };
    requestAnimationFrame(frame);
  }

  /** Fill the window, or keep a sensible shape inside somebody else's page. */
  private resize(): void {
    const width = document.body.clientWidth;
    const height = framed ? Math.round(width < 560 ? width * 1.85 : width * 0.5625) : window.innerHeight;
    app.style.height = `${height}px`;
    const canvas = this.stage.canvas;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    this.stage.resize(width, height);
  }

  private label(): void {
    const w = this.words;
    document.documentElement.lang = w.lang;
    write('solo-name', w.solo);
    write('solo-key', w.space);
    write('duel-name', w.duel);
    write('duel-key', 'A + L');
    write('again-name', w.again);
    write('again-key', w.space);
    write('home', w.menu);
    this.setup.say(w);
    write('lang', w.other);
    write('mute', this.sound.muted ? w.noSound : w.sound);
  }

  private show(screen: Screen): void {
    this.screen = screen;
    this.age = 0;
    app.dataset.screen = screen;
    const menu = screen === 'title' || screen === 'over';
    this.input.menu = menu;
    if (menu) this.input.clear();
    this.stage.ruler = screen !== 'title';
    this.stage.listed = screen === 'title';
    flag('shout', false);
  }

  /* ------------------------------------------------------------ menus */

  private title(): void {
    this.solo = null;
    this.duel = null;
    this.knock = null;
    this.input.players = 2;
    flag('duel', false);
    this.stage.mirror = false;
    this.stage.tags = null;
    this.stage.eyes = 'crowd';
    this.watch(this.demo.start());
    this.wanted();
    this.show('title');
  }

  /** The list of best runs, on the wall of the first screen. */
  private wanted(): void {
    write('wanted-title', this.words.wanted);
    fillBoard(el('wanted-list'), this.rows().slice(0, 5), this.words.nobody);
  }

  private rows(): Row[] {
    const { lang } = this.words;
    return this.board.tonight().slice(0, 10).map((r) => ({ name: alias(r.alias, lang), score: money(r.score, lang), now: r.at === this.playedAt }));
  }

  private watch(round: Round): void {
    this.serial++;
    this.stage.watch(round);
  }

  private tellCrowd(): void {
    if (!this.crowd.open) return;
    const { t, holding, hidden, progress, events, outcome } = this.screen === 'title' ? this.demo.round : this.round;
    this.crowd.send({
      kind: 'click-bait-picture',
      lang: this.words.lang,
      serial: this.serial,
      statue: this.stage.statue,
      mirror: this.stage.mirror,
      tags: this.names(),
      round: { t, holding, hidden, progress, events, outcome },
      board: this.rows(),
      ...this.news(),
    });
  }

  /** What the crowd reads over and under the picture. The booth's own words talk to the player. */
  private news(): Pick<Picture, 'left' | 'right' | 'message' | 'caption'> {
    const w = this.words;
    if (this.screen === 'title') return { left: '', right: '', message: ['', ''], caption: w.demo[this.demo.caption] };
    const { outcome } = this.round;
    let message: readonly [string, string] = [this.screen === 'brief' ? el('message-main').textContent : '', ''];
    if (this.screen === 'over') message = [(this.duel ? '' : `${el('final-top').textContent} `) + el('final-score').textContent, el('final-place').textContent];
    else if (outcome) message = [w.plain[outcome], this.duel ? w.point(w.player(this.lastPoint + 1)) : ''];
    return { left: el('left').innerHTML, right: el('right').innerHTML, message, caption: '' };
  }

  /** Who is who, for the crowd. */
  private names(): { guard: string; thief: string } | null {
    if (this.duel) return this.stage.tags;
    if (!this.solo) return null;
    const you = alias(this.alias, this.words.lang);
    return app.dataset.role === 'thief' ? { thief: you, guard: this.words.house } : { thief: this.words.house, guard: you };
  }

  /** The button on the first screen: one of them starts a run alone, and both at once, a duel. */
  private enter(waited: number): void {
    if (this.bothDown) this.startDuel();
    else if (waited > WAIT.friend) this.startSolo();
  }

  private get bothDown(): boolean {
    return this.input.isDown(0) && this.input.isDown(1);
  }

  private again(): void {
    if (this.duel) this.startDuel();
    else this.startSolo();
  }

  private startSolo(): void {
    this.duel = null;
    this.solo = new Solo();
    this.alias = pickAlias(this.board.tonight().map((r) => r.alias));
    this.playedAt = 0;
    this.explained.clear();
    this.input.clear();
    this.input.players = 1;
    flag('duel', false);
    this.brief();
  }

  private startDuel(): void {
    this.solo = null;
    this.duel = new Duel();
    this.playedAt = 0;
    this.explained.clear();
    this.input.players = 2;
    flag('duel', true);
    this.brief();
  }

  /* ------------------------------------------------------------ before the round */

  /** `away`: nobody touched the button in the last round, so ask before going on. */
  private brief(away = false): void {
    const w = this.words;
    this.house = null;
    this.round = new Round();
    this.patience = away ? PAUSE.away : PAUSE.idle;
    let news = '';
    if (this.solo) {
      const role = this.solo.role;
      app.dataset.role = role;
      this.stage.mirror = false;
      this.stage.eyes = role;
      this.stage.tags = role === 'thief' ? { thief: w.me, guard: w.house } : { thief: w.house, guard: w.me };
      this.waiting = away || !this.explained.has(role);
      this.explained.add(role);
      write('brief-title', away ? w.away : w.you[role]);
      write('brief-one', w.how[role][0]);
      write('brief-two', w.how[role][1]);
      write('brief-start', this.waiting ? w.start : '');
      write('pad-label', w.key[role]);
      const best = this.board.tonight()[0];
      if (this.solo.played === 0 && best) news = w.beat(money(best.score, w.lang), alias(best.alias, w.lang));
    } else {
      const d = this.duel!;
      app.dataset.role = 'both';
      this.stage.mirror = d.thief === 0;
      this.stage.eyes = 'guard';
      this.stage.tags = { guard: `${w.player(d.guard + 1)} · ${w.side.guard}`, thief: `${w.player(d.thief + 1)} · ${w.side.thief}` };
      this.waiting = away || d.played === 0;
      write('brief-title', away ? w.away : this.waiting ? w.duel : w.swap);
      write('brief-one', w.duelHow[0]);
      write('brief-two', w.duelHow[1]);
      const [left, right] = w.duelKeys(matchMedia('(pointer: coarse)').matches);
      write('brief-start', this.waiting ? w.ready(left, right) : '');
      const close = ([0, 1] as const).filter((seat) => d.wins[seat] === d.goal - 1);
      if (close.length === 2) news = w.decider;
      else if (close.length === 1) news = w.matchPoint(w.player(close[0]! + 1));
    }
    this.sound.side = this.stage.mirror ? -0.35 : 0.35;
    this.watch(this.round);
    flag('short', !this.waiting);
    write('message-main', news);
    write('message-more', '');
    this.marks();
    this.show('brief');
    this.sound.play(true);
  }

  private marks(): void {
    const w = this.words;
    const dots = (n: number, of: number, kind: string, mark: string) =>
      `<span class="marks">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? kind : ''}">${i < n ? mark : ''}</i>`).join('')}</span>`;
    if (this.solo) {
      const s = this.solo;
      el('left').innerHTML = `<b>${money(s.score, w.lang)}</b><small>${s.streak > 1 ? w.streak(s.streak) : alias(this.alias, w.lang)}</small>`;
      el('right').innerHTML = `${dots(s.strikes, RUN.strikes, 'bad', '×')}<br><small>${w.chances(RUN.strikes - s.strikes)}</small>`;
    } else if (this.duel) {
      const d = this.duel;
      el('left').innerHTML = `${dots(d.wins[0], d.goal, 'good', '')}<br><small>${w.player(1)}</small>`;
      el('right').innerHTML = `${dots(d.wins[1], d.goal, 'good', '')}<br><small>${w.player(2)}</small>`;
    }
  }

  /* ------------------------------------------------------------ the round */

  private play(): void {
    if (this.solo) {
      const { role, habits, played } = this.solo;
      this.house = role === 'thief' ? new HouseGuard(habits, Math.random) : new HouseThief(habits, Math.random);
      this.stage.tags = null;
      write('message-main', played < 2 ? this.words.how[role][0] : '');
    }
    this.heard = 0;
    this.nextBeat = 0.3;
    this.nextTick = 1;
    this.nextRatchet = 0;
    this.show('round');
    this.sound.play(false);
  }

  private down(seat: Seat): void {
    this.sound.wake();
    flag('down', true);
    if (this.screen === 'title') {
      this.knock ??= 0;
    } else if (this.screen === 'over') {
      if (this.age > WAIT.results) this.again();
    } else if (this.screen === 'brief' && this.waiting) {
      if (!this.duel || this.bothDown) this.play();
    } else if (this.screen === 'round') {
      if (this.isThief(seat)) this.round.press();
      else if (this.age > 0.2) this.round.flash();
    } else if (this.screen === 'reveal' && this.age > PAUSE.skip) {
      this.next();
    }
  }

  private up(seat: Seat): void {
    flag('down', false);
    if (this.screen === 'round' && this.isThief(seat)) this.round.release();
  }

  /** Whoever starts the round with the button down and does not let go means it. */
  private keepHolding(): void {
    if (this.age < PAUSE.stillDown || this.round.events.length > 0) return;
    const thief = ([0, 1] as const).find((seat) => this.isThief(seat));
    if (thief !== undefined && this.input.isDown(thief)) this.round.press();
  }

  private isThief(seat: Seat): boolean {
    return this.solo ? this.solo.role === 'thief' : this.duel?.thief === seat;
  }

  private step(dt: number): void {
    this.age += dt;
    switch (this.screen) {
      case 'title':
        this.attract(dt);
        if (this.knock !== null) this.enter((this.knock += dt));
        break;
      case 'brief':
        if (!this.waiting && this.age > (this.duel ? PAUSE.swap : PAUSE.brief)) this.play();
        // Two friends who came in with both buttons down and never let go
        else if (this.duel && this.bothDown && this.age > WAIT.together) this.play();
        else if (this.waiting && this.age > this.patience) this.leave();
        break;
      case 'round':
        this.keepHolding();
        this.house?.act(this.round);
        this.round.advance(this.round.t + dt);
        this.noises();
        if (this.round.outcome) this.reveal();
        break;
      case 'reveal':
        if (this.age > PAUSE.reveal) this.next();
        break;
      case 'over':
        if (this.age > PAUSE.idle) this.title();
    }
  }

  private attract(dt: number): void {
    const { demo } = this;
    if (!demo.round.outcome) {
      demo.advance(dt);
      write('caption', this.words.demo[demo.caption]);
      if (demo.round.outcome) this.age = 0;
      flag('shout', demo.round.outcome !== null);
    } else if (this.age > PAUSE.demo) {
      this.watch(demo.start());
      flag('shout', false);
    }
  }

  private noises(): void {
    const { round, sound } = this;
    for (; this.heard < round.events.length; this.heard++) this.noise(round.events[this.heard]!);
    if (round.outcome) return;
    const left = RULES.clock - round.t;
    if (round.t >= this.nextBeat) {
      sound.heart(0.5 + 0.5 * (1 - left / RULES.clock));
      this.nextBeat = round.t + 0.45 + 0.5 * (left / RULES.clock);
    }
    if (round.t >= this.nextTick) {
      sound.tick(left <= 3.05);
      this.nextTick++;
    }
    // Only the thief feels the dial turning, so it stays quiet when two people share the room
    if (this.solo?.role === 'thief' && round.holding && round.t >= this.nextRatchet) {
      sound.ratchet(round.progress);
      this.nextRatchet = round.t + 0.13;
    }
  }

  private noise(e: RoundEvent): void {
    if (e.kind === 'click') this.sound.click();
    if (e.kind === 'clunk') this.sound.clunk();
    if (e.kind === 'switch') this.sound.lamp();
    if (e.kind === 'end') this.sound[e.outcome]();
  }

  /* ------------------------------------------------------------ after the round */

  private reveal(): void {
    const w = this.words;
    const outcome = this.round.outcome!;
    if (this.solo) {
      const { role } = this.solo;
      const read = this.house?.plan?.read;
      const prize = this.solo.record(this.round);
      write('message-main', w.why[role][outcome] + (prize > 0 ? ` +${money(prize, w.lang)}` : ''));
      const { lastSound, halfSaved } = this.round.view;
      const tooLate = lastSound !== null && !inTime(RULES.clock - lastSound, halfSaved);
      write('message-more', tooLate ? w.tooLate : read === undefined ? '' : w.read[role](Math.round(read * 100)));
    } else {
      this.lastPoint = this.duel!.record(outcome);
      write('message-main', w.point(w.player(this.lastPoint + 1)));
      write('message-more', w.plain[outcome]);
    }
    this.marks();
    this.show('reveal');
  }

  private next(): void {
    // Only the end of the clock: whoever had to touch the dial never did
    const away = this.round.events.length === 1;
    if (this.solo?.over || this.duel?.winner != null) this.over();
    else this.brief(away);
  }

  /** Somebody walked away in the middle of a run: what they made still counts. */
  private leave(): void {
    this.save();
    this.title();
  }

  private save(): void {
    if (!this.solo || this.solo.score === 0) return;
    this.playedAt = Date.now();
    this.board.add({ alias: this.alias, score: this.solo.score, at: this.playedAt });
  }

  private over(): void {
    this.save();
    this.sum();
    this.show('over');
    this.sound.play(true);
  }

  /** The card at the end of a run. */
  private sum(): void {
    const w = this.words;
    write('final-place', '');
    if (this.solo) {
      const stay = percent(this.solo.stay);
      const light = percent(this.solo.light);
      const type = w.type[reading(stay, light)];
      const board = this.board.tonight();
      const place = board.findIndex((r) => r.at === this.playedAt) + 1;
      if (place > 0) write('final-place', w.place(place, money(board[0]!.score - this.solo.score, w.lang)));
      write('final-top', w.made(alias(this.alias, w.lang)));
      write('final-score', money(this.solo.score, w.lang));
      write('report-title', w.reading);
      write('report-name', type.name);
      write('report-tip', type.tip);
      el('report-game').innerHTML = type.game && `<b>${w.shooter}:</b> ${type.game}`;
      this.bar('bar-stay', stay, w.stay);
      this.bar('bar-light', light, w.jump);
    } else {
      write('final-top', w.over);
      write('final-score', w.wins(w.player(this.duel!.winner! + 1)));
    }
  }

  private bar(id: string, p: Percent, text: (n: number) => string): void {
    const bar = el(id);
    bar.hidden = p.seen === 0;
    bar.style.setProperty('--yours', `${p.yours}%`);
    bar.style.setProperty('--perfect', `${p.perfect}%`);
    bar.innerHTML = `<p><span>${text(p.yours)}</span><span>${this.words.perfect(p.perfect)}</span></p><div><i></i><b></b></div>`;
  }
}

/** Inside somebody else's page there is no second window and the height is not ours. */
const framed = window.parent !== window || 'embed' in document.documentElement.dataset;
flag('framed', framed);

const asked = new URLSearchParams(location.search).get('lang') ?? document.documentElement.dataset.lang;
await Promise.all(['40px Shrikhand', '700 40px "Barlow Condensed"', '600 40px "Barlow Condensed"'].map((f) => document.fonts.load(f)));
if (location.hash === '#crowd') new CrowdScreen(app);
else new Booth(asked === 'es' || asked === 'en' ? asked : 'en');
