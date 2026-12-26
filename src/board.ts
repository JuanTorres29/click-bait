/** Tonight's best runs, kept in this browser. It works with no network and survives a reload. */

export interface Run {
  alias: number;
  score: number;
  /** Milliseconds since 1970. */
  at: number;
}

export interface Shelf {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'click-bait-board';
const KEEP = 200;
/** A run belongs to tonight for this long: a booth day, with a margin for a late party. */
const NIGHT = 14 * 60 * 60 * 1000;

/** Private windows and embedded pages may refuse to store anything: the board then lives in memory. */
export function safeShelf(): Shelf {
  try {
    const shelf = window.localStorage;
    shelf.setItem(`${KEY}-test`, '1');
    shelf.removeItem(`${KEY}-test`);
    return shelf;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

export class Board {
  private runs: Run[];
  private readonly shelf: Shelf;

  constructor(shelf: Shelf) {
    this.shelf = shelf;
    this.runs = read(shelf);
  }

  /** Best first. The first one to reach a score stays ahead. */
  tonight(now = Date.now()): Run[] {
    return this.runs.filter((r) => now - r.at < NIGHT).sort((a, b) => b.score - a.score || a.at - b.at);
  }

  /** Returns the place in tonight's board, starting at 1. */
  add(run: Run): number {
    this.runs.push(run);
    this.runs = this.runs.slice(-KEEP);
    this.save();
    return this.tonight(run.at).indexOf(run) + 1;
  }

  clear(): void {
    this.runs = [];
    this.save();
  }

  private save(): void {
    try {
      this.shelf.setItem(KEY, JSON.stringify(this.runs));
    } catch {
      // A full disk must not stop the queue
    }
  }
}

function read(shelf: Shelf): Run[] {
  try {
    const list: unknown = JSON.parse(shelf.getItem(KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.filter(
      (r): r is Run => Number.isFinite(r?.alias) && Number.isFinite(r?.score) && Number.isFinite(r?.at),
    );
  } catch {
    return [];
  }
}
