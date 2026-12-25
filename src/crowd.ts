/**
 * The second screen, facing the crowd. It sees what the guard cannot: the thief in the dark.
 * The booth sends it a copy of the round on every frame, from one window to the other, so it
 * needs no server and no Wi-Fi.
 */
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
}

const HELLO = 'click-bait-hello';

/** The booth's side: opens the second window and keeps it fed. */
export class CrowdLink {
  private screen: Window | null = null;

  constructor() {
    // The crowd's window says hello every second, so it also finds a booth that was reloaded
    addEventListener('message', (e) => {
      if (e.data === HELLO && e.source) this.screen = e.source as Window;
    });
  }

  get open(): boolean {
    return this.screen !== null && !this.screen.closed;
  }

  show(): void {
    this.screen = window.open(`${location.href.split('#')[0]}#crowd`, 'click-bait-crowd', 'popup,width=1280,height=720');
  }

  send(picture: Picture): void {
    // From a file on a USB stick there is no origin to name. Nothing in here is private.
    if (this.open) this.screen!.postMessage(picture, '*');
  }
}

/** Fills the list of best runs, here and on the booth's own screen. */
export function fillBoard(list: HTMLElement, rows: readonly Row[], empty: string): void {
  const next = rows.length === 0 ? `<li class="none">${empty}</li>` : rows.map((r, i) => `<li class="${r.now ? 'now' : ''}"><i>${i + 1}</i><span>${r.name}</span><b>${r.score}</b></li>`).join('');
  if (list.innerHTML !== next) list.innerHTML = next;
}

/** The crowd's side: the same stage, with the lights the guard does not have. */
export class CrowdScreen {
  private readonly stage: Stage;
  private readonly round = { t: 0, holding: false, hidden: 1, progress: 0, events: [] as readonly RoundEvent[], outcome: null } as Watched;
  private serial = -1;

  constructor(app: HTMLElement) {
    const byId = (id: string) => document.getElementById(id)!;
    app.dataset.screen = 'crowd';
    this.stage = new Stage(byId('stage') as HTMLCanvasElement, TEXT.en);
    this.stage.eyes = 'crowd';
    const resize = () => {
      const height = window.innerHeight;
      const width = document.body.clientWidth;
      const beside = width > height ? Math.round(width * 0.29) : 0;
      app.style.height = `${height}px`;
      const canvas = this.stage.canvas;
      canvas.style.width = `${width - beside}px`;
      canvas.style.height = `${height}px`;
      this.stage.resize(width - beside, height);
    };
    resize();
    addEventListener('resize', resize);
    // Double click for full screen: browsers do not let a page do it alone
    app.addEventListener('dblclick', () => void document.documentElement.requestFullscreen?.());

    addEventListener('message', (e) => {
      const p = e.data as Picture | null;
      if (p?.kind !== 'click-bait-picture' || e.source !== window.opener) return;
      const words = TEXT[p.lang];
      this.stage.words = words;
      this.stage.mirror = p.mirror;
      this.stage.tags = p.tags;
      Object.assign(this.round, p.round);
      if (p.serial !== this.serial) {
        this.serial = p.serial;
        this.stage.watch(this.round, p.statue);
      }
      byId('crowd-note').textContent = words.crowdNote;
      byId('wanted-title').textContent = words.wanted;
      fillBoard(byId('wanted-list'), p.board, words.nobody);
    });
    const hello = () => (window.opener as Window | null)?.postMessage(HELLO, '*');
    hello();
    setInterval(hello, 1000);

    let last = performance.now();
    const frame = (now: number) => {
      this.stage.draw(Math.min(0.05, Math.max(0, (now - last) / 1000)));
      last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
