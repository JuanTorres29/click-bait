/** Every word on the screen, in the two languages of the booth. */
import type { Outcome } from './rules.ts';

export type Lang = 'en' | 'es';
export type Side = 'thief' | 'guard';

export interface Words {
  lang: Lang;
  tagline: string;
  solo: string;
  duel: string;
  /** What is written on the space bar. */
  space: string;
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
  /** The last click came when nobody could open the safe any more. */
  tooLate: string;
  over: string;
  made: (alias: string) => string;
  /** Place in tonight's board, and what was missing to be the first. */
  place: (n: number, missing: string) => string;
  /** Before the first round: the run to beat. */
  beat: (score: string, alias: string) => string;
  /** Title of the board, and what it says with nobody on it. */
  wanted: string;
  nobody: string;
  house: string;
  me: string;
  crowdNote: string;
  /** For the crowd, while nobody plays. */
  free: string;
  /** The graph for the crowd. */
  odds: { title: string; top: string; bottom: string; small: string };
  /** The panel for the staff of the booth. */
  setup: Record<
    | 'title' | 'close' | 'crowd' | 'crowdHelp' | 'crowdAgain' | 'full' | 'fullHelp'
    | 'poster' | 'posterOff' | 'posterHelp' | 'forget' | 'forgetHelp' | 'sure',
    string
  >;
  again: string;
  menu: string;
  reading: string;
  shooter: string;
  stay: (percent: number) => string;
  jump: (percent: number) => string;
  perfect: (percent: number) => string;
  /** The habit, how to fix it here and what it looks like in a shooter. */
  type: Record<Reading, { name: string; tip: string; game: string }>;
  player: (n: number) => string;
  duelHow: readonly [string, string];
  swap: string;
  /** One round away from winning the duel. */
  matchPoint: (who: string) => string;
  decider: string;
  /** A round went by and nobody touched the button. */
  away: string;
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
    space: 'Space',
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
    chances: (n) => ['Out of chances', 'Last chance'][n] ?? `${n} chances left`,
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
    tooLate: 'No time left to open the safe: that click could only be bait.',
    over: 'The night is over',
    made: (alias) => `${alias} got away with`,
    place: (n, missing) => (n === 1 ? "Number one on tonight's most wanted list!" : `Number ${n} tonight. You were ${missing} short of the top`),
    beat: (score, alias) => `To beat tonight: ${score} by ${alias}`,
    wanted: 'Most wanted tonight',
    nobody: 'Nobody yet. It could be you.',
    house: 'The house',
    me: 'You',
    crowdNote: "The guard can't see this screen. Don't tell!",
    free: 'The seat is free. Who dares?',
    odds: { title: 'Will the thief get away?', top: 'Gets away', bottom: 'Gets caught', small: 'If both play the perfect bluff from here' },
    setup: {
      title: 'Booth setup',
      close: 'Done',
      crowd: 'Open the crowd screen',
      crowdHelp: 'For a second monitor. The crowd sees the thief in the dark, the odds and the board. No Wi-Fi needed.',
      crowdAgain: 'The browser stopped the window. Allow it and press again.',
      full: 'Full screen',
      fullHelp: 'Key F does the same on both screens. To leave, hold Esc.',
      poster: 'Hang your logo',
      posterOff: 'Take the logo down',
      posterHelp: 'It replaces the painting on the wall. You can also drop the file here. It never leaves this computer.',
      forget: "Clear tonight's board",
      forgetHelp: 'The board also starts fresh every day.',
      sure: 'Sure? Press again',
    },
    again: 'Play again',
    menu: 'Menu',
    reading: 'How the house read you',
    shooter: 'In a shooter',
    stay: (p) => `After a click, hands still on the safe: ${p}%`,
    jump: (p) => `After a click, light on: ${p}%`,
    perfect: (p) => `Perfect bluff: ${p}%`,
    type: {
      greedy: {
        name: 'Greedy hands',
        tip: 'You stay on the safe too often. Let go a bit more and the guard will start to doubt.',
        game: 'you always stick the defuse. Tap it, step off and make them peek.',
      },
      faker: {
        name: 'All bait, no heist',
        tip: 'You let go too often, so waiting beats you. Stay on the safe a bit more.',
        game: 'they know your tap on the bomb is a fake. Stick one and steal the round.',
      },
      jumpy: {
        name: 'Trigger happy',
        tip: 'You jump at the click, so a fake beats you. Let some of them go by.',
        game: 'you peek at the first tap on the bomb. Let it go and wait for the second.',
      },
      sleepy: {
        name: 'Heavy sleeper',
        tip: 'You wait too long, so holding beats you. Switch the light on a bit more.',
        game: 'you hear the defuse and wait it out. Swing before it is too late.',
      },
      poker: {
        name: 'Poker face',
        tip: 'Nothing to hold on to. You are as hard to read as the house.',
        game: 'nobody can tell if you will fake the defuse or stick it. Keep it that way.',
      },
      unknown: { name: 'A mystery', tip: 'I need a few more rounds to read you.', game: '' },
    },
    player: (n) => `Player ${n}`,
    duelHow: ['One holds to crack the safe and lets go to be a statue. The other one hears the click and has one light.', 'You swap every round and the first to three wins. Thief: hide your hand!'],
    swap: 'Swap!',
    matchPoint: (who) => `Match point for ${who}`,
    decider: 'Next one takes it all',
    away: 'Still there?',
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
    space: 'Espacio',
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
    chances: (n) => ['Sin más intentos', 'Última oportunidad'][n] ?? `Te quedan ${n}`,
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
    tooLate: 'Ya no daba tiempo de abrir la caja: ese clic solo podía ser un engaño.',
    over: 'Se acabó la noche',
    made: (alias) => `${alias} se voló con`,
    place: (n, missing) => (n === 1 ? '¡Número uno entre los más buscados de hoy!' : `Puesto ${n} de hoy. Te faltaron ${missing} para ser el primero`),
    beat: (score, alias) => `Para superar hoy: ${score} de ${alias}`,
    wanted: 'Los más buscados de hoy',
    nobody: 'Todavía nadie. Puedes ser tú.',
    house: 'La casa',
    me: 'Tú',
    crowdNote: 'El guardia no ve esta pantalla. ¡No le digan!',
    free: 'El puesto está libre. ¿Quién se anima?',
    odds: { title: '¿Se sale con la suya?', top: 'Se escapa', bottom: 'Lo pillan', small: 'Si los dos juegan perfecto de aquí en adelante' },
    setup: {
      title: 'Montar el stand',
      close: 'Listo',
      crowd: 'Abrir la pantalla del público',
      crowdHelp: 'Para un segundo monitor. El público ve al ladrón en la oscuridad, quién va ganando y la lista. Sin Wi-Fi.',
      crowdAgain: 'El navegador frenó la ventana. Permítela y toca otra vez.',
      full: 'Pantalla completa',
      fullHelp: 'La tecla F hace lo mismo en las dos pantallas. Para salir, mantén Esc.',
      poster: 'Colgar tu logo',
      posterOff: 'Quitar el logo',
      posterHelp: 'Reemplaza el cuadro de la pared. También puedes soltar el archivo aquí. No sale de este computador.',
      forget: 'Borrar la lista de hoy',
      forgetHelp: 'La lista también empieza de cero cada día.',
      sure: '¿Seguro? Toca otra vez',
    },
    again: 'Otra vez',
    menu: 'Menú',
    reading: 'Así te leyó la casa',
    shooter: 'En un shooter',
    stay: (p) => `Tras un clic seguiste en la caja: ${p} %`,
    jump: (p) => `Tras un clic prendiste la luz: ${p} %`,
    perfect: (p) => `Lo perfecto: ${p} %`,
    type: {
      greedy: {
        name: 'Manos golosas',
        tip: 'Te quedas en la caja más de la cuenta. Suelta un poco más y el guardia empezará a dudar.',
        game: 'siempre te quedas desactivando. Toca la bomba, suéltala y haz que se asomen.',
      },
      faker: {
        name: 'Puro cuento',
        tip: 'Sueltas demasiado y con esperar te ganan. Quédate un poco más en la caja.',
        game: 'ya saben que tu toque a la bomba es mentira. Quédate una vez y róbate la ronda.',
      },
      jumpy: {
        name: 'Dedo nervioso',
        tip: 'Saltas con cada clic y un engaño te gana. Deja pasar algunos.',
        game: 'te asomas al primer toque de la bomba. Déjalo pasar y espera el segundo.',
      },
      sleepy: {
        name: 'Sueño pesado',
        tip: 'Esperas demasiado y con aguantar te ganan. Prende la luz un poco más.',
        game: 'oyes que desactivan y te quedas esperando. Sal antes de que sea tarde.',
      },
      poker: {
        name: 'Cara de póquer',
        tip: 'No hay de dónde agarrarte. Eres tan difícil de leer como la casa.',
        game: 'nadie sabe si vas a amagar o a desactivar de verdad. Sigue así.',
      },
      unknown: { name: 'Un misterio', tip: 'Me faltan unas rondas para leerte.', game: '' },
    },
    player: (n) => `Jugador ${n}`,
    duelHow: ['Uno mantiene para abrir la caja y suelta para hacerse la estatua. El otro oye el clic y tiene una sola luz.', 'Cambian en cada ronda y gana el primero que llegue a tres. Ladrón: ¡esconde la mano!'],
    swap: '¡Cambio!',
    matchPoint: (who) => `Punto de partido para ${who}`,
    decider: 'El que gane esta, gana todo',
    away: '¿Sigues ahí?',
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
