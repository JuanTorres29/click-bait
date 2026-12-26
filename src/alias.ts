/**
 * Every run gets a burglar's alias. Nobody has to type a name in a queue, nothing personal
 * is stored and there is nothing for the staff to moderate.
 */
import type { Lang } from './text.ts';

/** "Velvet Fox" in English, "Zorro de Terciopelo" in Spanish: this order needs no gender. */
const STYLES = [
  ['Velvet', 'de Terciopelo'], ['Midnight', 'de Noche'], ['Marble', 'de Mármol'], ['Copper', 'de Cobre'],
  ['Paper', 'de Papel'], ['Neon', 'de Neón'], ['Cotton', 'de Algodón'], ['Amber', 'de Ámbar'],
  ['Satin', 'de Satén'], ['Thunder', 'de Trueno'], ['Sugar', 'de Azúcar'], ['Shadow', 'de Sombra'],
  ['Cinnamon', 'de Canela'], ['Crystal', 'de Cristal'], ['Smoke', 'de Humo'], ['Sunday', 'de Domingo'],
  ['Pocket', 'de Bolsillo'], ['Moonlight', 'de Luna'], ['Honey', 'de Miel'], ['Glitter', 'de Escarcha'],
] as const;

const ANIMALS = [
  ['Fox', 'Zorro'], ['Goose', 'Ganso'], ['Otter', 'Nutria'], ['Raccoon', 'Mapache'],
  ['Magpie', 'Urraca'], ['Badger', 'Tejón'], ['Heron', 'Garza'], ['Lynx', 'Lince'],
  ['Gecko', 'Geco'], ['Penguin', 'Pingüino'], ['Weasel', 'Comadreja'], ['Owl', 'Búho'],
  ['Hamster', 'Hámster'], ['Pelican', 'Pelícano'], ['Sloth', 'Perezoso'], ['Llama', 'Llama'],
  ['Moth', 'Polilla'], ['Toucan', 'Tucán'], ['Beaver', 'Castor'], ['Octopus', 'Pulpo'],
] as const;

export const ALIASES = STYLES.length * ANIMALS.length;

/** The alias is stored as a number, so the board can change language. */
export function alias(n: number, lang: Lang): string {
  const style = STYLES[Math.floor(n / ANIMALS.length) % STYLES.length]!;
  const animal = ANIMALS[n % ANIMALS.length]!;
  return lang === 'en' ? `${style[0]} ${animal[0]}` : `${animal[1]} ${style[1]}`;
}

/** A new one, away from those already on the board. */
export function pickAlias(taken: readonly number[], random: () => number = Math.random): number {
  for (let tries = 0; tries < 50; tries++) {
    const n = Math.floor(random() * ALIASES);
    if (!taken.includes(n)) return n;
  }
  return Math.floor(random() * ALIASES);
}
