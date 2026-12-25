/**
 * The two characters. A pose is a handful of joints; everything in between is blended,
 * so no drawing is ever an image file.
 *
 * Joints are in pixels from the point between the feet: x to the right, y up is negative.
 */

type P = readonly [number, number];

export interface Pose {
  hip: P;
  chest: P;
  head: P;
  /** Near arm and leg (drawn in front) and far ones (drawn behind). */
  elbowNear: P;
  handNear: P;
  elbowFar: P;
  handFar: P;
  kneeNear: P;
  footNear: P;
  kneeFar: P;
  footFar: P;
  /** Where the face looks: -1 left, 1 right. */
  face: number;
}

const stand: Pose = {
  hip: [0, -132], chest: [2, -212], head: [6, -274],
  elbowNear: [28, -168], handNear: [34, -122], elbowFar: [-30, -168], handFar: [-36, -122],
  kneeNear: [16, -66], footNear: [20, 0], kneeFar: [-14, -66], footFar: [-20, 0], face: 1,
};

export const THIEF: Record<string, Pose> = {
  stand,
  /** Ear on the door, both hands on the dial. */
  crack: {
    hip: [-34, -112], chest: [12, -182], head: [50, -236],
    elbowNear: [62, -168], handNear: [104, -196], elbowFar: [52, -206], handFar: [104, -224],
    kneeNear: [22, -66], footNear: [6, 0], kneeFar: [-26, -58], footFar: [-62, 0], face: 1,
  },
  caught: {
    hip: [-10, -126], chest: [-16, -206], head: [-24, -268],
    elbowNear: [36, -236], handNear: [48, -304], elbowFar: [-70, -236], handFar: [-84, -304],
    kneeNear: [24, -62], footNear: [34, 0], kneeFar: [-26, -66], footFar: [-40, 0], face: -1,
  },
  escape: {
    hip: [0, -128], chest: [26, -204], head: [46, -262],
    elbowNear: [-14, -190], handNear: [-34, -238], elbowFar: [66, -176], handFar: [88, -214],
    kneeNear: [46, -92], footNear: [22, -34], kneeFar: [-28, -72], footFar: [-74, -26], face: 1,
  },
};

/** What a thief looks like when he is a statue. */
export const STATUES: Pose[] = [
  // The one with the torch
  { ...stand, elbowNear: [40, -262], handNear: [34, -340], elbowFar: [-34, -186], handFar: [-6, -164], head: [4, -276] },
  // The strong one
  { ...stand, elbowNear: [68, -228], handNear: [52, -290], elbowFar: [-64, -228], handFar: [-48, -290], kneeNear: [24, -64], footNear: [34, 0], footFar: [-34, 0], kneeFar: [-24, -64] },
  // The one with the discus
  {
    hip: [-16, -112], chest: [16, -176], head: [54, -216],
    elbowNear: [30, -118], handNear: [42, -72], elbowFar: [-34, -224], handFar: [-86, -266],
    kneeNear: [28, -62], footNear: [14, 0], kneeFar: [-34, -52], footFar: [-66, -6], face: 1,
  },
  // The one from the wall of a tomb
  { ...stand, elbowNear: [58, -214], handNear: [62, -262], elbowFar: [-56, -204], handFar: [-60, -152], kneeNear: [30, -66], footNear: [48, 0], kneeFar: [-22, -66], footFar: [-40, 0] },
  // The one that thinks
  {
    hip: [-22, -76], chest: [10, -148], head: [38, -200],
    elbowNear: [40, -96], handNear: [44, -164], elbowFar: [6, -98], handFar: [36, -84],
    kneeNear: [38, -84], footNear: [30, 0], kneeFar: [22, -76], footFar: [6, 0], face: 1,
  },
  // The one on tiptoe
  { ...stand, hip: [0, -140], chest: [6, -218], head: [14, -280], elbowNear: [56, -240], handNear: [104, -258], elbowFar: [-46, -232], handFar: [-92, -246], kneeNear: [2, -70], footNear: [2, 0], kneeFar: [-46, -112], footFar: [-88, -84] },
];

export const GUARD: Record<string, Pose> = {
  /** Leaning by the door with a hand behind the ear. */
  listen: {
    hip: [-2, -128], chest: [0, -210], head: [12, -272],
    elbowNear: [-52, -222], handNear: [-18, -262], elbowFar: [46, -168], handFar: [58, -124],
    kneeNear: [14, -64], footNear: [22, 0], kneeFar: [-16, -64], footFar: [-26, 0], face: 1,
  },
  perk: {
    hip: [-2, -132], chest: [6, -216], head: [26, -278],
    elbowNear: [-46, -234], handNear: [-8, -272], elbowFar: [58, -186], handFar: [92, -166],
    kneeNear: [16, -66], footNear: [24, 0], kneeFar: [-16, -66], footFar: [-28, 0], face: 1,
  },
  light: {
    hip: [0, -126], chest: [16, -206], head: [30, -266],
    elbowNear: [66, -196], handNear: [116, -214], elbowFar: [-30, -168], handFar: [-46, -124],
    kneeNear: [30, -62], footNear: [48, 0], kneeFar: [-18, -62], footFar: [-40, 0], face: 1,
  },
  proud: {
    hip: [0, -130], chest: [-2, -212], head: [2, -276],
    elbowNear: [52, -178], handNear: [30, -136], elbowFar: [-56, -178], handFar: [-32, -136],
    kneeNear: [18, -64], footNear: [28, 0], kneeFar: [-18, -64], footFar: [-28, 0], face: 1,
  },
  puzzled: {
    hip: [0, -128], chest: [2, -208], head: [16, -268],
    elbowNear: [62, -262], handNear: [34, -314], elbowFar: [-40, -166], handFar: [-30, -118],
    kneeNear: [16, -64], footNear: [24, 0], kneeFar: [-16, -64], footFar: [-26, 0], face: 1,
  },
};

export function blend(a: Pose, b: Pose, k: number): Pose {
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(a) as (keyof Pose)[]) {
    const p = a[key];
    const q = b[key];
    out[key] = typeof p === 'number' ? p + ((q as number) - p) * k : [p[0] + ((q as P)[0] - p[0]) * k, p[1] + ((q as P)[1] - p[1]) * k];
  }
  return out as unknown as Pose;
}

export interface Look {
  skin: string;
  shade: string;
  ink: string;
  top: string;
  /** The arm on the far side, a little darker. */
  sleeve: string;
  /** Stripes across the shirt. */
  stripe: string | null;
  legs: string;
  shoes: string;
  /** Body width. */
  bulk: number;
}

export const THIEF_LOOK: Look = { skin: '#E8A878', shade: '#C77F55', ink: '#14161B', top: '#F2E8D5', sleeve: '#D3C7AF', stripe: '#1B1E25', legs: '#23262E', shoes: '#14161B', bulk: 46 };
export const GUARD_LOOK: Look = { skin: '#E8A878', shade: '#C77F55', ink: '#14161B', top: '#2C4A73', sleeve: '#223A5B', stripe: null, legs: '#1C2F4B', shoes: '#14161B', bulk: 74 };

type Ctx = CanvasRenderingContext2D;

function limb(c: Ctx, a: P, b: P, d: P, width: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.lineTo(d[0], d[1]);
  c.stroke();
}

function foot(c: Ctx, at: P, face: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(at[0] + 8 * face, at[1] - 7, 21, 9, 0, 0, Math.PI * 2);
  c.fill();
}

function hand(c: Ctx, at: P, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(at[0], at[1], 12, 0, Math.PI * 2);
  c.fill();
}

const between = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export type Role = 'thief' | 'guard' | 'statue';
export type Mood = 'calm' | 'wide' | 'smug' | 'shut';

/** Draws a character standing at (0, 0). */
export function drawPuppet(c: Ctx, role: Role, pose: Pose, mood: Mood = 'calm', look = role === 'guard' ? GUARD_LOOK : THIEF_LOOK): void {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const shoulderFar = between(pose.chest, pose.hip, -0.02);
  const shoulderNear = shoulderFar;

  limb(c, pose.hip, pose.kneeFar, [pose.footFar[0], pose.footFar[1] - 14], 27, look.legs);
  foot(c, pose.footFar, pose.face, look.shoes);
  limb(c, shoulderFar, pose.elbowFar, pose.handFar, 21, look.sleeve);
  hand(c, pose.handFar, look.shade);

  // Torso
  c.strokeStyle = look.top;
  c.lineWidth = look.bulk;
  c.beginPath();
  c.moveTo(pose.chest[0], pose.chest[1] + 8);
  c.lineTo(pose.hip[0], pose.hip[1] - 4);
  c.stroke();
  if (role === 'guard') {
    c.fillStyle = look.top;
    c.beginPath();
    c.ellipse(pose.hip[0] + 8, pose.hip[1] - 26, 46, 42, 0, 0, Math.PI * 2);
    c.fill();
    // Belt, buckle and badge
    c.strokeStyle = look.ink;
    c.lineWidth = 11;
    c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(pose.hip[0] - 37, pose.hip[1] + 4);
    c.lineTo(pose.hip[0] + 50, pose.hip[1] + 4);
    c.stroke();
    c.fillStyle = '#F0B23C';
    c.fillRect(pose.hip[0] + 16, pose.hip[1] - 3, 16, 14);
    c.beginPath();
    c.arc(pose.chest[0] + 20, pose.chest[1] + 22, 8, 0, Math.PI * 2);
    c.fill();
    c.lineCap = 'round';
  } else if (role === 'thief') {
    stripes(c, pose, look);
  }

  limb(c, pose.hip, pose.kneeNear, [pose.footNear[0], pose.footNear[1] - 14], 28, look.legs);
  foot(c, pose.footNear, pose.face, look.shoes);
  if (role === 'statue') tunic(c, pose, look);

  head(c, role, pose, mood, look);

  limb(c, shoulderNear, pose.elbowNear, pose.handNear, 22, look.top);
  if (look.stripe) sleeve(c, shoulderNear, pose.elbowNear, look.stripe);
  hand(c, pose.handNear, look.skin);
  c.restore();
}

function stripes(c: Ctx, pose: Pose, look: Look): void {
  const dx = pose.hip[0] - pose.chest[0];
  const dy = pose.hip[1] - pose.chest[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  c.strokeStyle = look.stripe!;
  c.lineWidth = 9;
  c.lineCap = 'butt';
  for (let k = 0.02; k < 1; k += 0.26) {
    const x = pose.chest[0] + dx * k;
    const y = pose.chest[1] + 8 + dy * k;
    const half = look.bulk / 2 - 0.5;
    c.beginPath();
    c.moveTo(x - nx * half, y - ny * half);
    c.lineTo(x + nx * half, y + ny * half);
    c.stroke();
  }
  c.lineCap = 'round';
}

function tunic(c: Ctx, pose: Pose, look: Look): void {
  const [hx, hy] = pose.hip;
  c.fillStyle = look.top;
  c.beginPath();
  c.moveTo(hx - 27, hy - 22);
  c.lineTo(hx + 27, hy - 22);
  c.lineTo((pose.kneeNear[0] + hx) / 2 + 34, hy + 52);
  c.lineTo((pose.kneeFar[0] + hx) / 2 - 32, hy + 52);
  c.closePath();
  c.fill();
  c.strokeStyle = look.shade;
  c.lineWidth = 4;
  c.beginPath();
  for (const k of [-12, 4, 19]) {
    c.moveTo(hx + k, hy - 14);
    c.lineTo(hx + k * 1.7, hy + 48);
  }
  c.moveTo(pose.chest[0] - 18, pose.chest[1] - 4);
  c.lineTo(hx + 22, hy - 24);
  c.stroke();
}

function sleeve(c: Ctx, from: P, to: P, color: string): void {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  c.strokeStyle = color;
  c.lineWidth = 7;
  c.lineCap = 'butt';
  for (const k of [0.45, 0.85]) {
    const [x, y] = between(from, to, k);
    c.beginPath();
    c.moveTo(x + (dy / length) * 11, y - (dx / length) * 11);
    c.lineTo(x - (dy / length) * 11, y + (dx / length) * 11);
    c.stroke();
  }
  c.lineCap = 'round';
}

function head(c: Ctx, role: Role, pose: Pose, mood: Mood, look: Look): void {
  const [x, y] = pose.head;
  const f = pose.face >= 0 ? 1 : -1;
  c.save();
  c.translate(x, y);
  c.scale(f, 1);
  // Neck
  c.strokeStyle = look.shade;
  c.lineWidth = 18;
  c.beginPath();
  c.moveTo(-2, 10);
  c.lineTo(((pose.chest[0] - x) * f) * 0.7, (pose.chest[1] - y) * 0.7);
  c.stroke();
  c.fillStyle = look.skin;
  c.beginPath();
  c.ellipse(0, 0, 31, 33, 0, 0, Math.PI * 2);
  c.fill();
  // Nose and ear
  c.beginPath();
  c.ellipse(31, 5, 11, 8, 0.1, 0, Math.PI * 2);
  c.fill();
  if (role !== 'statue') {
    c.fillStyle = look.shade;
    c.beginPath();
    c.ellipse(-9, 4, 7, 10, -0.2, 0, Math.PI * 2);
    c.fill();
  }

  if (role === 'thief') {
    // Mask
    c.fillStyle = look.ink;
    c.beginPath();
    c.ellipse(9, -5, 25, 10, 0.02, 0, Math.PI * 2);
    c.fill();
    eye(c, 16, -5, mood);
    // Beanie
    c.beginPath();
    c.arc(-2, -9, 33, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fillStyle = look.ink;
    c.fill();
    c.lineWidth = 11;
    c.strokeStyle = '#2B2F39';
    c.beginPath();
    c.moveTo(-34, -11);
    c.quadraticCurveTo(-2, -18, 30, -12);
    c.stroke();
    // Mouth
    c.strokeStyle = look.shade;
    c.lineWidth = 4;
    c.beginPath();
    if (mood === 'wide') c.arc(18, 19, 5, 0, Math.PI * 2);
    else if (mood === 'smug') c.arc(12, 9, 12, 0.25, 1.35);
    else {
      c.moveTo(12, 18);
      c.lineTo(24, 17);
    }
    c.stroke();
  } else if (role === 'statue') {
    // Curls, a laurel wreath and no pupils
    c.fillStyle = look.shade;
    for (const [cx, cy, r] of [[-24, -10, 13], [-20, -26, 14], [-4, -34, 14], [13, -31, 13], [-27, 7, 11]] as const) {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = look.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(9, -6);
    c.lineTo(22, -5);
    c.moveTo(13, 17);
    c.lineTo(24, 17);
    c.stroke();
  } else {
    eye(c, 15, -4, mood);
    c.strokeStyle = look.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(7, -14);
    c.lineTo(23, mood === 'wide' ? -19 : -13);
    c.stroke();
    // Moustache
    c.fillStyle = '#5B3322';
    c.beginPath();
    c.ellipse(20, 15, 19, 8, -0.12, 0, Math.PI * 2);
    c.fill();
    // Cap
    c.fillStyle = '#1C2F4B';
    c.beginPath();
    c.moveTo(-32, -14);
    c.quadraticCurveTo(-38, -46, 2, -48);
    c.quadraticCurveTo(38, -46, 31, -16);
    c.closePath();
    c.fill();
    c.fillStyle = look.ink;
    c.beginPath();
    c.ellipse(30, -15, 26, 7, 0.12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#F0B23C';
    c.beginPath();
    c.arc(12, -32, 7, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function eye(c: Ctx, x: number, y: number, mood: Mood): void {
  if (mood === 'shut') {
    c.strokeStyle = '#F7F1E3';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(x, y - 2, 7, 0.3, Math.PI - 0.3);
    c.stroke();
    return;
  }
  const r = mood === 'wide' ? 9 : 7;
  c.fillStyle = '#F7F1E3';
  c.beginPath();
  c.ellipse(x, y, r, mood === 'smug' ? r * 0.55 : r, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#14161B';
  c.beginPath();
  c.arc(x + 2, y, mood === 'wide' ? 3 : 3.6, 0, Math.PI * 2);
  c.fill();
}
