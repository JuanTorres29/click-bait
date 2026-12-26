/** The sponsor's logo in the golden frame of the museum. It stays in this browser: nothing is uploaded. */
import type { Poster } from './art.ts';
import type { Shelf } from './board.ts';

const KEY = 'click-bait-poster';
/** The frame is never bigger than this on a screen. */
const SIZE = 640;

export const savedPoster = (shelf: Shelf): string => shelf.getItem(KEY) ?? '';

export function savePoster(shelf: Shelf, url: string): void {
  try {
    shelf.setItem(KEY, url);
  } catch {
    // Too big to keep: it hangs until the page is closed
  }
}

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error('That file is not a picture'));
    image.src = url;
  });
}

function draw(image: HTMLImageElement, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Any picture the browser can open, small enough to keep. */
export async function shrink(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await load(url);
    const w = image.naturalWidth || SIZE;
    const h = image.naturalHeight || SIZE;
    const fit = SIZE / Math.max(w, h);
    // A drawing made of lines can grow; a photo cannot
    const k = file.type.includes('svg') ? fit : Math.min(1, fit);
    return draw(image, w * k, h * k).toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Ready for the wall: a white logo without a background gets a dark one. */
export async function hang(url: string): Promise<Poster> {
  const image = await load(url);
  const { data } = draw(image, 48, 48).getContext('2d')!.getImageData(0, 0, 48, 48);
  let ink = 0;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]! / 255;
    ink += alpha;
    light += (alpha * (0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!)) / 255;
  }
  const see = ink / (data.length / 4) < 0.97;
  return { image, width: image.naturalWidth, height: image.naturalHeight, dark: see && light / Math.max(1, ink) > 0.62 };
}
