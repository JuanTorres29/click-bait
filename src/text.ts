/** Every word on the screen, in the two languages of the booth. */
import type { Outcome } from './rules.ts';

export type Lang = 'en' | 'es';
export type Side = 'thief' | 'guard';

export interface Words {
  lang: Lang;
  tagline: string;
  solo: string;
  duel: string;
  /** Captions of the attract mode, in the order they are needed. */
  demo: { hold: string; statue: string; hears: string; light: string };
  /** The sign in the hallway: why the guard has one light only. */
  notice: readonly [string, string];
  click: string;
  clunk: string;
  you: Record<Side, string>;
  how: Record<Side, readonly [string, string]>;
  key: Record<Side, string>;
  side: Record<Side, string>;
  start: string;
  chances: (n: number) => string;
  streak: (n: number) => string;
  outcome: Record<Outcome, string>;
  why: Record<Side, Record<Outcome, string>>;
  read: Record<Side, (percent: number) => string>;
  over: string;
  made: (alias: string) => string;
  /** Place in tonight's board. */
  place: (n: number) => string;
  /** Title of the board, and what it says with nobody on it. */
  wanted: string;
  nobody: string;
  house: string;
  me: string;
  crowd: string;
  crowdNote: string;
  forget: string;
  again: string;
  menu: string;
  reading: string;
  noReading: string;
  stay: (percent: number) => string;
  jump: (percent: number) => string;
  perfect: (percent: number) => string;
  type: Record<Reading, { name: string; tip: string }>;
  player: (n: number) => string;
  duelHow: readonly [string, string];
  swap: string;
  ready: (left: string, right: string) => string;
  /** What happened, said to both players. */
  plain: Record<Outcome, string>;
  duelKeys: (touch: boolean) => readonly [string, string];
  wins: (who: string) => string;
  point: (who: string) => string;
  sound: string;
  noSound: string;
  other: string;
}

/** How the house reads a player at the end of a run. */
export type Reading = 'greedy' | 'faker' | 'jumpy' | 'sleepy' | 'poker' | 'unknown';

export const money = (n: number, lang: Lang): string => `$${n.toLocaleString(lang === 'es' ? 'es-CO' : 'en-US')}`;

export const TEXT: Record<Lang, Words> = {
  en: {
    lang: 'en',
    tagline: 'One button. One bluff. Ten seconds.',
    solo: 'Play solo',
    duel: 'Two players',
    demo: {
      hold: 'The thief holds the button to crack the safe',
      statue: 'and lets go to pose as a statue.',
      hears: 'The guard only hears the click.',
      light: 'He can switch the light on once. Now?',
    },
    notice: ['FALSE ALARM?', "YOU'RE FIRED"],
    click: 'CLICK!',
    clunk: 'CLUNK!',
    you: { thief: 'You are the thief', guard: 'You are the guard' },
    how: {
      thief: ['Hold to crack the safe. Let go to turn into a statue.', 'The guard hears every click and has one light. Make him waste it.'],
      guard: ['The room is dark. All you hear is the click of the safe.', 'Press to switch the light on. You have one: a statue means you lose.'],
    },
    key: { thief: 'Hold', guard: 'Light' },
    side: { thief: 'Thief', guard: 'Guard' },
    start: 'Press to start',
    chances: (n) => (n === 1 ? 'Last chance' : `${n} chances left`),
    streak: (n) => `${n} in a row`,
    outcome: { busted: 'BUSTED!', baited: 'BAITED!', cleaned: 'CLEANED OUT!', late: "TIME'S UP!" },
    why: {
      thief: {
        busted: 'The light caught you with your hands on the safe.',
        baited: 'He fell for the click and lit up a statue.',
        cleaned: 'He heard you and never dared to look.',
        late: 'The clock ran out with the safe still closed.',
      },
      guard: {
        busted: 'Hands on the safe. Good ear.',
        baited: 'You fell for the click. That is a statue.',
        cleaned: 'You waited too long. The safe is empty.',
        late: 'The thief ran out of time.',
      },
    },
    read: {
      thief: (p) => `The guard was ${p}% sure you were still at the safe.`,
      guard: (p) => `The thief was ${p}% sure you would switch the light on.`,
    },
    over: 'The night is over',
    made: (alias) => `${alias} got away with`,
    place: (n) => `Number ${n} on tonight's most wanted list`,
    wanted: 'Most wanted tonight',
    nobody: 'Nobody yet. It could be you.',
    house: 'The house',
    me: 'You',
    crowd: 'Crowd screen',
    crowdNote: "The guard can't see this screen. Don't tell him!",
    forget: "Clear tonight's board?",
    again: 'Play again',
    menu: 'Menu',
    reading: 'How the house read you',
    noReading: 'One more round and I will have you figured out.',
    stay: (p) => `After a click, hands still on the safe: ${p}%`,
    jump: (p) => `After a click, light on: ${p}%`,
    perfect: (p) => `Perfect bluff: ${p}%`,
    type: {
      greedy: { name: 'Greedy hands', tip: 'You stay on the safe too often. Let go a bit more and the guard will start to doubt.' },
      faker: { name: 'All bait, no heist', tip: 'You let go too often, so waiting beats you. Stay on the safe a bit more.' },
      jumpy: { name: 'Trigger happy', tip: 'You jump at the click, so a fake beats you. Let some of them go by.' },
      sleepy: { name: 'Heavy sleeper', tip: 'You wait too long, so holding beats you. Switch the light on a bit more.' },
      poker: { name: 'Poker face', tip: 'Nothing to hold on to. You are as hard to read as the house.' },
      unknown: { name: 'A mystery', tip: 'I need a few more rounds to read you.' },
    },
    player: (n) => `Player ${n}`,
    duelHow: ['One holds to crack the safe and lets go to be a statue. The other one hears the click and has one light.', 'You swap every round and the first to three wins. Thief: hide your hand!'],
    swap: 'Swap!',
    ready: (left, right) => `Player 1: ${left}. Player 2: ${right}. Hold both to start`,
    plain: {
      busted: 'Caught with the hands on the safe.',
      baited: 'The guard lit up a statue.',
      cleaned: 'The safe is empty.',
      late: 'The thief ran out of time.',
    },
    duelKeys: (touch) => (touch ? ['left half', 'right half'] : ['key A', 'key L']),
    wins: (who) => `${who} wins the night`,
    point: (who) => `Point for ${who}`,
    sound: 'Sound on',
    noSound: 'Sound off',
    other: 'Español',
  },
  es: {
    lang: 'es',
    tagline: 'Un botón. Un engaño. Diez segundos.',
    solo: 'Jugar solo',
    duel: 'Dos jugadores',
    demo: {
      hold: 'El ladrón mantiene el botón para abrir la caja',
      statue: 'y lo suelta para hacerse la estatua.',
      hears: 'El guardia solo oye el clic.',
      light: 'Puede prender la luz una sola vez. ¿Ya?',
    },
    notice: ['¿FALSA ALARMA?', 'DESPEDIDO'],
    click: '¡CLIC!',
    clunk: '¡CLONC!',
    you: { thief: 'Tú eres el ladrón', guard: 'Tú eres el guardia' },
    how: {
      thief: ['Mantén para abrir la caja. Suelta para hacerte la estatua.', 'El guardia oye cada clic y tiene una sola luz. Haz que la gaste.'],
      guard: ['El salón está oscuro. Solo oyes el clic de la caja.', 'Toca para prender la luz. Tienes una: si alumbras una estatua, pierdes.'],
    },
    key: { thief: 'Mantén', guard: 'Luz' },
    side: { thief: 'Ladrón', guard: 'Guardia' },
    start: 'Toca para empezar',
    chances: (n) => (n === 1 ? 'Última oportunidad' : `Te quedan ${n}`),
    streak: (n) => `${n} seguidas`,
    outcome: { busted: '¡PILLADO!', baited: '¡CAYÓ!', cleaned: '¡SE LO LLEVÓ!', late: '¡TIEMPO!' },
    why: {
      thief: {
        busted: 'La luz te pilló con las manos en la caja.',
        baited: 'Le creyó al clic y alumbró una estatua.',
        cleaned: 'Te oyó y no se atrevió a mirar.',
        late: 'Se acabó el tiempo y la caja sigue cerrada.',
      },
      guard: {
        busted: 'Con las manos en la caja. Buen oído.',
        baited: 'Le creíste al clic. Eso es una estatua.',
        cleaned: 'Esperaste demasiado. La caja está vacía.',
        late: 'Al ladrón se le acabó el tiempo.',
      },
    },
    read: {
      thief: (p) => `El guardia estaba ${p} % seguro de que seguías en la caja.`,
      guard: (p) => `El ladrón estaba ${p} % seguro de que ibas a prender la luz.`,
    },
    over: 'Se acabó la noche',
    made: (alias) => `${alias} se voló con`,
    place: (n) => `Puesto ${n} entre los más buscados de hoy`,
    wanted: 'Los más buscados de hoy',
    nobody: 'Todavía nadie. Puedes ser tú.',
    house: 'La casa',
    me: 'Tú',
    crowd: 'Pantalla del público',
    crowdNote: 'El guardia no ve esta pantalla. ¡No le digan!',
    forget: '¿Borrar la lista de hoy?',
    again: 'Otra vez',
    menu: 'Menú',
    reading: 'Así te leyó la casa',
    noReading: 'Una ronda más y te tengo medido.',
    stay: (p) => `Tras un clic seguiste en la caja: ${p} %`,
    jump: (p) => `Tras un clic prendiste la luz: ${p} %`,
    perfect: (p) => `Lo perfecto: ${p} %`,
    type: {
      greedy: { name: 'Manos golosas', tip: 'Te quedas en la caja más de la cuenta. Suelta un poco más y el guardia empezará a dudar.' },
      faker: { name: 'Puro cuento', tip: 'Sueltas demasiado y con esperar te ganan. Quédate un poco más en la caja.' },
      jumpy: { name: 'Dedo nervioso', tip: 'Saltas con cada clic y un engaño te gana. Deja pasar algunos.' },
      sleepy: { name: 'Sueño pesado', tip: 'Esperas demasiado y con aguantar te ganan. Prende la luz un poco más.' },
      poker: { name: 'Cara de póquer', tip: 'No hay de dónde agarrarte. Eres tan difícil de leer como la casa.' },
      unknown: { name: 'Un misterio', tip: 'Me faltan unas rondas para leerte.' },
    },
    player: (n) => `Jugador ${n}`,
    duelHow: ['Uno mantiene para abrir la caja y suelta para hacerse la estatua. El otro oye el clic y tiene una sola luz.', 'Cambian en cada ronda y gana el primero que llegue a tres. Ladrón: ¡esconde la mano!'],
    swap: '¡Cambio!',
    ready: (left, right) => `Jugador 1: ${left}. Jugador 2: ${right}. Mantengan los dos para empezar`,
    plain: {
      busted: 'Con las manos en la caja.',
      baited: 'El guardia alumbró una estatua.',
      cleaned: 'La caja quedó vacía.',
      late: 'Al ladrón se le acabó el tiempo.',
    },
    duelKeys: (touch) => (touch ? ['mitad izquierda', 'mitad derecha'] : ['tecla A', 'tecla L']),
    wins: (who) => `${who} gana la noche`,
    point: (who) => `Punto para ${who}`,
    sound: 'Con sonido',
    noSound: 'Sin sonido',
    other: 'English',
  },
};
