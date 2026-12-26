/** What the staff does before the doors open: the big screen, full screen, their logo and a clean board. */
import type { Poster } from './art.ts';
import type { Shelf } from './board.ts';
import { hang, savePoster, savedPoster, shrink } from './poster.ts';
import type { Words } from './text.ts';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface Jobs {
  /** Opens the crowd's window. False if the browser did not let it. */
  crowd(): Promise<boolean>;
  clear(): void;
  poster(poster: Poster | null, url: string): void;
}

export class Setup {
  private words: Words;
  private readonly jobs: Jobs;
  private readonly shelf: Shelf;
  private readonly box = el<HTMLDialogElement>('setup');
  private readonly file = el<HTMLInputElement>('poster-file');
  private url = '';
  /** Clearing the board takes two presses. */
  private sure = false;
  private blocked = false;

  constructor(words: Words, shelf: Shelf, jobs: Jobs) {
    this.words = words;
    this.shelf = shelf;
    this.jobs = jobs;
    el('setup-open').addEventListener('click', () => this.show());
    el('setup-close').addEventListener('click', () => this.box.close());
    el('crowd').addEventListener('click', () => void this.crowd());
    el('full').addEventListener('click', () => void this.full());
    el('poster').addEventListener('click', () => this.logo());
    el('forget').addEventListener('click', () => this.forget());
    this.file.addEventListener('change', () => {
      const file = this.file.files?.[0];
      this.file.value = '';
      if (file) void this.take(file);
    });
    // Or drop the logo on the game
    addEventListener('dragover', (e) => e.preventDefault());
    addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file) void this.take(file);
    });
    // During a round F is one more button of the game, which has already taken it
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyF' && !e.defaultPrevented && !e.repeat && !e.ctrlKey && !e.metaKey && !document.fullscreenElement) void this.full();
    });
    this.awake();
    void this.put(savedPoster(shelf));
  }

  /** Whether the panel is on the screen. */
  get open(): boolean {
    return this.box.open;
  }

  say(words: Words): void {
    this.words = words;
    const w = words.setup;
    const write = (id: string, text: string) => {
      el(id).textContent = text;
    };
    write('setup-open', w.title);
    write('setup-title', w.title);
    write('crowd', w.crowd);
    write('crowd-help', this.blocked ? w.crowdAgain : w.crowdHelp);
    write('full', w.full);
    write('full-help', w.fullHelp);
    write('poster', this.url ? w.posterOff : w.poster);
    write('poster-help', w.posterHelp);
    write('forget', this.sure ? w.sure : w.forget);
    write('forget-help', w.forgetHelp);
    write('setup-close', w.close);
  }

  private show(): void {
    this.sure = false;
    this.blocked = false;
    this.say(this.words);
    this.box.showModal();
  }

  private async crowd(): Promise<void> {
    this.blocked = !(await this.jobs.crowd());
    if (this.blocked) this.say(this.words);
    else this.box.close();
  }

  /** Leaving takes a long press of Esc where the browser can ask for it, so no visitor does it by accident. */
  private async full(): Promise<void> {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen();
      await (navigator as { keyboard?: { lock(keys: string[]): Promise<void> } }).keyboard?.lock(['Escape']);
    } catch {
      // A phone or somebody else's page may not allow it
    }
  }

  private logo(): void {
    if (this.url) void this.put('');
    else this.file.click();
  }

  private forget(): void {
    if (this.sure) this.jobs.clear();
    this.sure = !this.sure;
    this.say(this.words);
  }

  private async take(file: File): Promise<void> {
    try {
      await this.put(await shrink(file));
    } catch {
      // Not a picture: the painting stays
    }
  }

  private async put(url: string): Promise<void> {
    const poster = url ? await hang(url).catch(() => null) : null;
    this.url = poster ? url : '';
    savePoster(this.shelf, this.url);
    this.jobs.poster(poster, this.url);
    this.say(this.words);
  }

  /** A booth has no mouse to move: ask the computer not to turn the screen off. */
  private awake(): void {
    const ask = () => {
      if (document.visibilityState === 'visible') void navigator.wakeLock?.request('screen').catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
  }
}
