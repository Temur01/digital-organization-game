import type { CharacterId } from '../../types/models';

/**
 * Rasmlardagi bo‘g‘im nuqtalari. Birlik — figura katagining balandligi:
 * x — rasm o‘rtasidan o‘ngga, y — tepadan pastga (0–1).
 * Shu nuqtalardan ikki narsa quriladi: gavda hajmi (relief.ts) va kadrlar orasidagi silliq harakat (skin.ts).
 */
export type XY = readonly [number, number];
export type Leg = readonly [knee: XY, ankle: XY, toe: XY];
export type Arm = readonly [elbow: XY, hand: XY];

export interface Skeleton {
  head: XY;
  neck: XY;
  hip: XY;
  /** Oyoqlar qadam davomida bir xil tartibda qoladi: P va Q almashmaydi */
  legs: readonly [Leg, Leg];
  /** [oldinga chiqqan (rasmda o‘ngdagi) qo‘l, orqadagi qo‘l]; ko‘rinmasa — null */
  arms: readonly [Arm, Arm | null];
  shoulders: readonly [XY, XY];
}

export interface Stance extends Skeleton {
  /** Tirsak va kaftning kameraga chiqishi: [o‘ng qo‘l, chap qo‘l] */
  armDepth: readonly [XY, XY];
  /** Rasmda balandroq chizilgan (orqadagi) oyoq tagi — [P, Q]; shu farq chuqurlikka aylanadi */
  soles: XY;
}

/** Turgan holat: legs = [rasmda chapdagi, o‘ngdagi] */
export const IDLE: Record<CharacterId, Stance> = {
  bek: {
    head: [0.047, 0.09],
    neck: [0.02, 0.19],
    hip: [0.037, 0.48],
    legs: [
      [[-0.047, 0.707], [-0.097, 0.913], [-0.13, 0.98]],
      [[0.07, 0.707], [0.063, 0.9], [0.147, 0.953]],
    ],
    arms: [[[0.15, 0.407], [0.143, 0.48]], [[-0.143, 0.4], [-0.007, 0.377]]],
    shoulders: [[0.127, 0.26], [-0.113, 0.253]],
    armDepth: [[0, 0.012], [0.012, 0.055]],
    soles: [0.997, 0.967],
  },
  guli: {
    head: [-0.06, 0.087],
    neck: [-0.097, 0.193],
    hip: [-0.053, 0.467],
    legs: [
      [[-0.103, 0.7], [-0.097, 0.913], [-0.073, 0.98]],
      [[0.027, 0.7], [0.093, 0.907], [0.187, 0.973]],
    ],
    arms: [[[0.047, 0.373], [-0.05, 0.365]], [[-0.133, 0.373], [0.04, 0.317]]],
    shoulders: [[0.003, 0.233], [-0.17, 0.24]],
    armDepth: [[0.018, 0.042], [0.02, 0.058]],
    soles: [0.997, 0.985],
  },
  aziz: {
    head: [0.077, 0.09],
    neck: [0.047, 0.19],
    hip: [0.073, 0.493],
    legs: [
      [[-0.03, 0.707], [-0.083, 0.913], [-0.12, 0.973]],
      [[0.103, 0.707], [0.1, 0.897], [0.167, 0.953]],
    ],
    arms: [[[0.187, 0.4], [0.177, 0.467]], [[-0.113, 0.38], [-0.17, 0.313]]],
    shoulders: [[0.163, 0.253], [-0.077, 0.247]],
    armDepth: [[0, 0.012], [0.02, 0.05]],
    soles: [0.997, 0.965],
  },
  malika: {
    head: [-0.017, 0.08],
    neck: [-0.043, 0.19],
    hip: [0.017, 0.46],
    legs: [
      [[-0.07, 0.7], [-0.12, 0.913], [-0.167, 0.98]],
      [[0.06, 0.7], [0.057, 0.907], [0.073, 0.973]],
    ],
    arms: [[[0.12, 0.353], [0.163, 0.227]], [[-0.113, 0.373], [-0.007, 0.333]]],
    shoulders: [[0.053, 0.24], [-0.127, 0.24]],
    armDepth: [[0.005, 0.03], [0.02, 0.06]],
    soles: [0.997, 0.98],
  },
};

export interface WalkPose extends Skeleton {
  /** Varaqdagi kadr raqami (chapdan) */
  frame: number;
  /** Kameraga yaqin oyoq va qo‘l raqami */
  nearLeg: 0 | 1;
  nearArm: 0 | 1;
}

interface Drawn {
  head: XY;
  neck: XY;
  hip: XY;
  /** Orqadan oldinga o‘tayotgan oyoq */
  swing: Leg;
  /** Polda turgan oyoq */
  support: Leg;
  front: Arm;
  back: Arm | null;
  swingNear: boolean;
}

/** Varaqdagi sakkiz rasm (chapdan o‘ngga) */
const DRAWN: Record<CharacterId, readonly Drawn[]> = {
  bek: [
    { head: [0.028, 0.117], neck: [0.013, 0.215], hip: [0, 0.49], swing: [[-0.06, 0.722], [-0.155, 0.894], [-0.06, 0.975]], support: [[0.07, 0.728], [0.117, 0.922], [0.244, 0.961]], front: [[0.105, 0.433], [0.21, 0.517]], back: [[-0.133, 0.43], [-0.167, 0.59]], swingNear: false },
    { head: [0.031, 0.12], neck: [0.013, 0.219], hip: [-0.005, 0.5], swing: [[-0.078, 0.722], [-0.169, 0.889], [-0.091, 0.978]], support: [[0.072, 0.733], [0.092, 0.922], [0.211, 0.976]], front: [[-0.042, 0.439], [0.117, 0.5]], back: null, swingNear: true },
    { head: [0.024, 0.12], neck: [0.008, 0.219], hip: [-0.017, 0.505], swing: [[-0.017, 0.728], [-0.167, 0.861], [-0.144, 0.983]], support: [[0.083, 0.733], [0.089, 0.922], [0.202, 0.976]], front: [[0, 0.433], [0.161, 0.483]], back: [[-0.094, 0.428], [-0.136, 0.561]], swingNear: true },
    { head: [0.024, 0.102], neck: [0.009, 0.2], hip: [-0.006, 0.478], swing: [[0.122, 0.667], [-0.011, 0.817], [0.039, 0.939]], support: [[-0.061, 0.711], [-0.109, 0.917], [0, 0.983]], front: [[0.111, 0.406], [0.206, 0.472]], back: [[-0.12, 0.394], [-0.131, 0.556]], swingNear: true },
    { head: [0.035, 0.117], neck: [0.02, 0.215], hip: [-0.002, 0.49], swing: [[-0.09, 0.728], [-0.195, 0.894], [-0.122, 0.978]], support: [[0.07, 0.722], [0.113, 0.917], [0.236, 0.945]], front: [[0.102, 0.43], [0.209, 0.533]], back: [[-0.13, 0.43], [-0.167, 0.589]], swingNear: false },
    { head: [0.024, 0.12], neck: [0.008, 0.219], hip: [-0.013, 0.489], swing: [[-0.08, 0.722], [-0.18, 0.905], [-0.095, 0.98]], support: [[0.072, 0.722], [0.105, 0.917], [0.225, 0.945]], front: [[0.004, 0.428], [0.142, 0.47]], back: null, swingNear: true },
    { head: [0.024, 0.12], neck: [0.008, 0.219], hip: [-0.013, 0.489], swing: [[-0.067, 0.722], [-0.122, 0.917], [-0.02, 0.978]], support: [[0.076, 0.722], [0.133, 0.906], [0.253, 0.913]], front: [[0.013, 0.428], [0.161, 0.489]], back: [[-0.094, 0.428], [-0.142, 0.556]], swingNear: true },
    { head: [0.028, 0.102], neck: [0.012, 0.2], hip: [-0.017, 0.472], swing: [[0.117, 0.656], [-0.028, 0.806], [0.028, 0.913]], support: [[-0.067, 0.711], [-0.111, 0.917], [-0.006, 0.983]], front: [[0.002, 0.417], [0.15, 0.458]], back: [[-0.106, 0.406], [-0.133, 0.556]], swingNear: false },
  ],
  guli: [
    { head: [0.028, 0.1], neck: [0.006, 0.206], hip: [0, 0.49], swing: [[-0.072, 0.711], [-0.172, 0.9], [-0.097, 0.969]], support: [[0.061, 0.7], [0.133, 0.933], [0.22, 0.983]], front: [[0.102, 0.428], [0.189, 0.502]], back: [[-0.108, 0.4], [-0.167, 0.55]], swingNear: false },
    { head: [0.022, 0.131], neck: [0.002, 0.233], hip: [0.006, 0.506], swing: [[-0.028, 0.706], [-0.144, 0.872], [-0.117, 0.928]], support: [[0.064, 0.711], [0.089, 0.939], [0.183, 0.983]], front: [[0.114, 0.444], [0.206, 0.506]], back: [[-0.1, 0.428], [-0.139, 0.578]], swingNear: false },
    { head: [0.022, 0.117], neck: [0, 0.22], hip: [0, 0.5], swing: [[-0.05, 0.711], [-0.139, 0.906], [-0.1, 0.972]], support: [[0.067, 0.711], [0.089, 0.939], [0.183, 0.983]], front: [[-0.017, 0.428], [0.133, 0.489]], back: null, swingNear: true },
    { head: [0.017, 0.106], neck: [-0.009, 0.209], hip: [-0.006, 0.49], swing: [[0.089, 0.689], [-0.106, 0.828], [-0.074, 0.911]], support: [[-0.006, 0.711], [-0.022, 0.939], [0.076, 0.983]], front: [[-0.022, 0.406], [0.128, 0.417]], back: null, swingNear: false },
    { head: [0.022, 0.113], neck: [0.004, 0.22], hip: [0, 0.5], swing: [[-0.072, 0.711], [-0.183, 0.906], [-0.12, 0.972]], support: [[0.076, 0.711], [0.128, 0.939], [0.219, 0.983]], front: [[0.106, 0.439], [0.2, 0.5]], back: [[-0.106, 0.411], [-0.169, 0.561]], swingNear: false },
    { head: [0.022, 0.136], neck: [0, 0.239], hip: [0, 0.511], swing: [[-0.036, 0.722], [-0.142, 0.883], [-0.106, 0.95]], support: [[0.106, 0.722], [0.117, 0.939], [0.208, 0.983]], front: [[-0.033, 0.444], [0.098, 0.52]], back: null, swingNear: true },
    { head: [0.022, 0.12], neck: [0, 0.222], hip: [0, 0.5], swing: [[-0.053, 0.722], [-0.147, 0.889], [-0.12, 0.944]], support: [[0.053, 0.722], [0.067, 0.939], [0.158, 0.983]], front: [[-0.017, 0.428], [0.122, 0.494]], back: null, swingNear: true },
    { head: [0.022, 0.106], neck: [-0.006, 0.211], hip: [-0.006, 0.489], swing: [[0.083, 0.661], [-0.111, 0.817], [-0.083, 0.906]], support: [[-0.022, 0.722], [-0.042, 0.939], [0.061, 0.983]], front: [[-0.022, 0.4], [0.117, 0.409]], back: null, swingNear: true },
  ],
  aziz: [
    { head: [0.033, 0.098], neck: [0.013, 0.206], hip: [0, 0.522], swing: [[-0.05, 0.711], [-0.106, 0.856], [-0.072, 0.967]], support: [[-0.006, 0.711], [-0.011, 0.939], [0.106, 0.983]], front: [[0.076, 0.406], [0.144, 0.517]], back: [[-0.094, 0.417], [-0.12, 0.561]], swingNear: false },
    { head: [0.028, 0.1], neck: [0.006, 0.206], hip: [0, 0.522], swing: [[0.067, 0.678], [-0.056, 0.844], [-0.009, 0.956]], support: [[-0.056, 0.711], [-0.091, 0.939], [0.028, 0.983]], front: [[0.064, 0.417], [0.144, 0.458]], back: [[-0.072, 0.422], [-0.036, 0.564]], swingNear: true },
    { head: [0.028, 0.102], neck: [0.009, 0.206], hip: [-0.006, 0.522], swing: [[-0.056, 0.711], [-0.15, 0.894], [-0.072, 0.983]], support: [[0.044, 0.711], [0.083, 0.911], [0.202, 0.92]], front: [[0.033, 0.428], [0.144, 0.472]], back: [[-0.089, 0.417], [-0.12, 0.55]], swingNear: true },
    { head: [0.022, 0.109], neck: [0, 0.217], hip: [-0.009, 0.528], swing: [[-0.006, 0.711], [-0.15, 0.844], [-0.15, 0.969]], support: [[0.044, 0.722], [0.058, 0.931], [0.169, 0.978]], front: [[0.033, 0.428], [0.156, 0.461]], back: [[-0.094, 0.422], [-0.142, 0.55]], swingNear: true },
    { head: [0.024, 0.106], neck: [0.006, 0.211], hip: [-0.006, 0.528], swing: [[0.083, 0.678], [-0.017, 0.828], [0.022, 0.933]], support: [[-0.044, 0.711], [-0.078, 0.933], [0.033, 0.983]], front: [[0.013, 0.424], [0.113, 0.494]], back: [[-0.087, 0.422], [-0.102, 0.544]], swingNear: false },
    { head: [0.028, 0.12], neck: [0.006, 0.222], hip: [-0.002, 0.533], swing: [[0.033, 0.711], [-0.111, 0.85], [-0.122, 0.976]], support: [[0.02, 0.72], [0.006, 0.939], [0.117, 0.983]], front: [[0.017, 0.433], [0.094, 0.533]], back: [[-0.083, 0.422], [-0.094, 0.561]], swingNear: true },
    { head: [0.028, 0.109], neck: [0.008, 0.214], hip: [0, 0.528], swing: [[-0.033, 0.711], [-0.139, 0.883], [-0.08, 0.983]], support: [[0.044, 0.711], [0.072, 0.917], [0.187, 0.928]], front: [[0.031, 0.428], [0.142, 0.467]], back: [[-0.091, 0.417], [-0.12, 0.556]], swingNear: true },
    { head: [0.028, 0.111], neck: [0.006, 0.217], hip: [0.002, 0.533], swing: [[0.011, 0.722], [-0.128, 0.856], [-0.133, 0.983]], support: [[0.053, 0.722], [0.064, 0.933], [0.178, 0.978]], front: [[0.028, 0.433], [0.117, 0.522]], back: [[-0.091, 0.422], [-0.12, 0.561]], swingNear: true },
  ],
  malika: [
    { head: [0.022, 0.094], neck: [0.022, 0.194], hip: [0.011, 0.489], swing: [[-0.05, 0.711], [-0.128, 0.939], [-0.072, 0.987]], support: [[0.061, 0.711], [0.111, 0.939], [0.189, 0.983]], front: [[0.017, 0.411], [0.124, 0.478]], back: [[-0.047, 0.4], [-0.089, 0.522]], swingNear: true },
    { head: [0.02, 0.094], neck: [0.022, 0.194], hip: [0.009, 0.489], swing: [[0.089, 0.678], [0.028, 0.867], [0.064, 0.942]], support: [[-0.039, 0.711], [-0.1, 0.933], [-0.033, 0.983]], front: [[0.039, 0.4], [0.15, 0.442]], back: [[-0.061, 0.389], [-0.106, 0.517]], swingNear: false },
    { head: [0.022, 0.094], neck: [0.022, 0.194], hip: [0.006, 0.489], swing: [[0.1, 0.656], [0.017, 0.817], [0.039, 0.894]], support: [[-0.05, 0.711], [-0.1, 0.931], [-0.033, 0.983]], front: [[0.044, 0.4], [0.156, 0.439]], back: [[-0.061, 0.389], [-0.117, 0.5]], swingNear: false },
    { head: [0.02, 0.094], neck: [0.024, 0.194], hip: [0.011, 0.489], swing: [[0.028, 0.7], [-0.111, 0.878], [-0.106, 0.967]], support: [[0.083, 0.711], [0.078, 0.939], [0.15, 0.983]], front: [[0.039, 0.4], [0.124, 0.467]], back: [[-0.039, 0.389], [-0.072, 0.511]], swingNear: true },
    { head: [0.017, 0.094], neck: [0.022, 0.194], hip: [0.006, 0.489], swing: [[0.078, 0.672], [-0.067, 0.833], [-0.044, 0.911]], support: [[0.039, 0.72], [0.017, 0.939], [0.091, 0.983]], front: [[0.011, 0.4], [0.08, 0.494]], back: null, swingNear: true },
    { head: [0.02, 0.094], neck: [0.022, 0.194], hip: [0.011, 0.489], swing: [[0.083, 0.667], [-0.05, 0.822], [-0.031, 0.894]], support: [[0.05, 0.72], [0.017, 0.939], [0.089, 0.983]], front: [[0.039, 0.4], [0.136, 0.45]], back: [[-0.036, 0.389], [-0.056, 0.513]], swingNear: true },
    { head: [0.022, 0.094], neck: [0.022, 0.194], hip: [0.011, 0.489], swing: [[0.044, 0.7], [-0.095, 0.875], [-0.09, 0.953]], support: [[0.09, 0.711], [0.045, 0.939], [0.12, 0.983]], front: [[0.028, 0.406], [0.115, 0.489]], back: [[-0.045, 0.395], [-0.085, 0.517]], swingNear: true },
    { head: [0.02, 0.094], neck: [0.024, 0.194], hip: [0.017, 0.489], swing: [[0.039, 0.706], [-0.1, 0.894], [-0.076, 0.969]], support: [[0.087, 0.711], [0.052, 0.939], [0.128, 0.983]], front: [[0.017, 0.406], [0.078, 0.522]], back: [[-0.044, 0.389], [-0.069, 0.517]], swingNear: true },
  ],
};

/**
 * Ikki qadamlik sikl uchun kadrlar tartibi. Varaqlar qadam bosqichlari bo‘yicha saralanmagan,
 * shuning uchun tartib qo‘lda tanlangan: tegish → tayanch → uzilish → o‘tish (0 va 4 — oyoq tegishi).
 */
const ORDER: Record<CharacterId, readonly number[]> = {
  bek: [6, 1, 2, 3, 0, 4, 2, 7],
  guli: [5, 2, 6, 7, 0, 4, 1, 3],
  aziz: [2, 3, 5, 1, 6, 7, 0, 4],
  malika: [0, 3, 5, 2, 0, 7, 4, 1],
};

export const WALK: Record<CharacterId, readonly WalkPose[]> = Object.fromEntries(
  (Object.keys(DRAWN) as CharacterId[]).map((id) => [
    id,
    ORDER[id].map((frame, i): WalkPose => {
      const d = DRAWN[id][frame]!;
      const swing = i < 4 ? 0 : 1;
      const shoulder: XY = [d.neck[0] - 0.032, d.neck[1] + 0.06];
      return {
        frame,
        head: d.head,
        neck: d.neck,
        hip: d.hip,
        legs: swing === 0 ? [d.swing, d.support] : [d.support, d.swing],
        arms: [d.front, d.back],
        shoulders: [shoulder, shoulder],
        nearLeg: d.swingNear ? swing : ((1 - swing) as 0 | 1),
        // Tirsagi ko‘krak ustida turgan qo‘l — yaqindagisi
        nearArm: d.front[0][0] < 0.06 ? 0 : 1,
      };
    }),
  ]),
) as unknown as Record<CharacterId, readonly WalkPose[]>;
