/**
 * The second screen, facing the crowd. It sees what the guard cannot: the thief in the dark.
 * The booth sends it a copy of the round on every frame, from one window to the other, so it
 * needs no server and no Wi-Fi.
 */
import { Odds } from './odds.ts';
import { hang } from './poster.ts';
import type { RoundEvent } from './rules.ts';
import { Stage, type Watched } from './stage.ts';
import { type Lang, TEXT } from './text.ts';

export interface Row {
  name: string;
  score: string;
  /** The run that has just been played. */
  now: boolean;
}

export interface Picture {
  kind: 'click-bait-picture';
  lang: Lang;
  /** Changes with every new round. */
  serial: number;
  statue: number;
  mirror: boolean;
  tags: { guard: string; thief: string } | null;
  round: Watched;
  board: Row[];
  /** The marks of each side over the sky, as on the booth's screen. */
  left: string;
  right: string;
  message: readonly [string, string];
  /** In the attract mode, the line that explains the game. */
  caption: string;
}

/** The crowd's window introduces itself every second, and says which logo it has on the wall. */
interface Hello {
  kind: 'click-bait-hello';
  poster: number;
}

/** The logo travels apart from the picture, only when it changes. */
interface PosterNews {
  kind: 'click-bait-poster';
  id: number;
  url: string;
}

/** What Chrome and Edge know about the other monitors, if the staff allows it. */
interface Monitor {
  availLeft: number;
  availTop: number;
  availWidth: number;
  availHeight: number;
}
interface ManyScreens {
  getScreenDetails?(): Promise<{ screens: Monitor[]; currentScreen: Monitor }>;
}

/** The booth's side: opens the second window and keeps it fed. */
export class CrowdLink {
  private screen: Window | null = null;
  private news: PosterNews = { kind: 'click-bait-poster', id: 0, url: '' };

  constructor() {
    // Saying hello all the time, the window also finds a booth that was reloaded
    addEventListener('message', (e) => {
      const hello = e.data as Hello | null;
      if (hello?.kind !== 'click-bait-hello' || !e.source) return;
      this.screen = e.source as Window;
      if (hello.poster !== this.news.id) this.post(this.news);
    });
  }

  get open(): boolean {
    return this.screen !== null && !this.screen.closed;
  }

  /** With two monitors it goes straight to the other one, in full screen. */
  async show(): Promise<boolean> {
    let place = 'width=1280,height=720';
    if ((screen as Screen & { isExtended?: boolean }).isExtended) {
      try {
        const { screens, currentScreen } = await (window as ManyScreens).getScreenDetails!();
        const other = screens.find((s) => s !== currentScreen);
        if (other) place = `fullscreen,left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`;
      } catch {
        // Another browser, or the staff said no: a normal window that can be dragged
      }
    }
    this.screen = window.open(`${location.href.split('#')[0]}#crowd`, 'click-bait-crowd', `popup,${place}`);
    return this.screen !== null;
  }

  send(picture: Picture): void {
    this.post(picture);
  }

  set poster(url: string) {
    this.news = { kind: 'click-bait-poster', id: Date.now(), url };
    this.post(this.news);
  }

  private post(what: Picture | PosterNews): void {
    // From a file on a USB stick there is no origin to name. Nothing in here is private.
    if (this.open) this.screen!.postMessage(what, '*');
  }
}

/** Fills the list of best runs, here and on the booth's own screen. */
export function fillBoard(list: HTMLElement, rows: readonly Row[], empty: string): void {
  const line = (r: Row, i: number) => `<li class="${r.now ? 'now' : ''}"><i>${i + 1}</i><span>${r.name}</span><b>${r.score}</b></li>`;
  fill(list, rows.length === 0 ? `<li class="none">${empty}</li>` : rows.map(line).join(''));
}

/** The crowd's window is told everything on every frame: touch the page only when something changed. */
const last = new WeakMap<HTMLElement, string>();
function fill(node: HTMLElement, html: string): void {
  if (last.get(node) === html) return;
  last.set(node, html);
  node.innerHTML = html;
}

/** The crowd's side: the same stage, with the lights the guard does not have. */
export class CrowdScreen {
  private readonly stage: Stage;
  private readonly round = { t: 0, holding: false, hidden: 1, progress: 0, events: [] as readonly RoundEvent[], outcome: null } as Watched;
  private readonly odds: Odds;
  private serial = -1;
  private poster = -1;

  constructor(app: HTMLElement) {
    const byId = (id: string) => document.getElementById(id)!;
    app.dataset.screen = 'crowd';
    this.stage = new Stage(byId('stage') as HTMLCanvasElement, TEXT.en);
    this.stage.eyes = 'crowd';
    this.odds = new Odds(byId('odds'));
    const resize = () => {
      // The numbers go beside the picture, or below it on a screen that stands up
      const box = { width: document.body.clientWidth, height: window.innerHeight };
      app.style.height = `${box.height}px`;
      if (box.width > box.height) box.width -= Math.round(box.width * 0.29);
      else box.height = Math.round(box.height * 0.46);
      const canvas = this.stage.canvas;
      canvas.style.width = `${box.width}px`;
      canvas.style.height = `${box.height}px`;
      this.stage.resize(box.width, box.height);
    };
    resize();
    addEventListener('resize', resize);
    // Double click for full screen: browsers do not let a page do it alone
    const full = () => void document.documentElement.requestFullscreen?.().catch(() => {});
    app.addEventListener('dblclick', full);
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyF') full();
    });

    addEventListener('message', (e) => {
      const p = e.data as Picture | PosterNews | null;
      if (!p || e.source !== window.opener) return;
      if (p.kind === 'click-bait-poster') {
        this.poster = p.id;
        if (p.url) void hang(p.url).then((logo) => this.stage.hang(logo));
        else this.stage.hang(null);
      }
      if (p.kind !== 'click-bait-picture') return;
      const words = TEXT[p.lang];
      app.toggleAttribute('data-free', p.caption !== '');
      app.toggleAttribute('data-shout', p.round.outcome !== null);
      this.stage.words = words;
      this.stage.mirror = p.mirror;
      this.stage.tags = p.tags;
      this.stage.ruler = p.caption === '';
      Object.assign(this.round, p.round);
      if (p.serial !== this.serial) {
        this.serial = p.serial;
        this.stage.watch(this.round, p.statue);
        this.odds.start(this.round);
      }
      fill(byId('left'), p.left);
      fill(byId('right'), p.right);
      fill(byId('message-main'), p.message[0]);
      fill(byId('message-more'), p.message[1]);
      fill(byId('crowd-line'), p.caption);
      fill(byId('crowd-free'), p.caption && words.free);
      fill(byId('crowd-note'), words.crowdNote);
      fill(byId('odds-title'), words.odds.title);
      fill(byId('odds-top'), words.odds.top);
      fill(byId('odds-bottom'), words.odds.bottom);
      fill(byId('odds-small'), words.odds.small);
      fill(byId('wanted-title'), words.wanted);
      fillBoard(byId('wanted-list'), p.board, words.nobody);
    });
    const hello = () => (window.opener as Window | null)?.postMessage({ kind: 'click-bait-hello', poster: this.poster } satisfies Hello, '*');
    hello();
    setInterval(hello, 1000);

    let before = performance.now();
    const frame = (now: number) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - before) / 1000));
      before = now;
      this.stage.draw(dt);
      this.odds.follow(this.round, dt);
    };
    requestAnimationFrame(frame);
  }
}
