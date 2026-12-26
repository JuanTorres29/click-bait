import { describe, expect, it } from 'vitest';
import { TEXT, money } from '../src/text.ts';

type Word = [path: string, text: string];

/** Every sentence that can reach the screen, with the ones that are built from a number or a name. */
function words(node: unknown, path = ''): Word[] {
  if (typeof node === 'string') return [[path, node]];
  if (typeof node === 'function') return [0, 1, 2, 7].flatMap((n) => words(node(n, 'X'), `${path}(${n})`));
  return Object.entries(node as object).flatMap(([key, value]) => words(value, `${path}.${key}`));
}

const english = words(TEXT.en);
const spanish = new Map(words(TEXT.es));

describe('the words on the screen', () => {
  it('are all there, in both languages', () => {
    expect([...spanish.keys()]).toEqual(english.map(([path]) => path));
    for (const [path, text] of [...english, ...spanish]) {
      expect(text, path).not.toMatch(/undefined|null|NaN|\[object/);
      // The only silence: nothing to say about a shooter when the house could not read the player
      if (!path.startsWith('.type.unknown.game')) expect(text.trim(), path).not.toBe('');
    }
  });

  it('have no English left in Spanish', () => {
    const same = english.filter(([path, text]) => text !== '' && spanish.get(path) === text).map(([path]) => path);
    expect(same).toEqual([]);
  });

  it('open and close their questions and exclamations in Spanish', () => {
    for (const [path, text] of spanish) {
      expect(text.split('¿').length, path).toBe(text.split('?').length);
      expect(text.split('¡').length, path).toBe(text.split('!').length);
    }
  });

  it('write the money as each country does', () => {
    expect(money(21000, 'en')).toBe('$21,000');
    expect(money(21000, 'es')).toBe('$21.000');
  });
});
