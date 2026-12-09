import type { Features } from '../pose/features';
import {
  ease,
  mirror,
  motion,
  pose,
  STANCE_WIDE,
  type ArmInput,
  type Keyframe,
  type Motion,
  type PoseInput,
} from './figure';
import type { Check } from './judge';

export interface Exercise {
  id: string;
  name: string;
  cue: string;
  // 判定する拍の数
  counts: number;
  motion: Motion;
  checks: Check[];
}

const bothArms = (f: Features): number => Math.min(f.armL, f.armR);
const eitherArm = (f: Features): number => Math.max(f.armL, f.armR);

const reach = (
  label: string,
  value: (f: Features) => number,
  from: number,
  to: number,
  weight = 1
): Check => ({ kind: 'reach', label, value, from, to, weight });

const reps = (
  label: string,
  value: (f: Features) => number,
  prominence: number,
  count: number,
  weight = 1
): Check => ({ kind: 'reps', label, value, prominence, count, weight });

const CROSS: ArmInput = [35, 160];
const SIDE: ArmInput = [88];
const HANDS_ON_HIPS: ArmInput = [40, 0, 41, 180];
const HANDS_ON_SHOULDERS: ArmInput = [50, 0, 137, 180];
const WIDE: PoseInput = { stance: STANCE_WIDE };
// 腕を下ろした姿勢。前屈へ移る途中で腕が横へ開かないよう、腕を上げる方向を正面にしておく
const READY_TO_BEND: PoseInput = { stance: STANCE_WIDE, arms: [0, 90] };

const wide = (input: PoseInput = {}): PoseInput => ({ ...WIDE, ...input });
const shift = (keys: Keyframe[], by: number): Keyframe[] => keys.map(([at, p]) => [at + by, p]);
const mirrored = (keys: Keyframe[]): Keyframe[] => keys.map(([at, p]) => [at, mirror(p)]);

// 腕を前から上げて、横から下ろす
const raiseAndLower = (loop: number, top: number): Motion =>
  motion(loop, [
    [0, { arms: [0, 90] }],
    [loop * 0.38, { arms: [top, 90] }],
    [loop * 0.55, { arms: [top, 0] }],
    [loop * 0.9, { arms: [0, 0] }],
  ]);

const swingAndBend: Pick<Exercise, 'cue' | 'counts' | 'motion' | 'checks'> = {
  cue: '腕を体の前で交差して、横に振り上げる。合わせてひざを曲げ伸ばしする。',
  counts: 16,
  motion: motion(2, [
    [0, { arms: CROSS, knee: 0.5 }],
    [1, { arms: SIDE, knee: 0 }],
  ]),
  checks: [
    reach('腕を肩の高さまで振る', bothArms, 40, 75, 2),
    reps('腕をリズムよく振る', bothArms, 35, 6),
    reps('ひざを曲げ伸ばしする', (f) => f.legBend, 0.04, 6),
  ],
};

// 2拍で外回し、次の2拍で内回しをする。raiseを一周させて、腕に体の前で円を描かせる
const armCircles: Motion = (beat) => {
  const b = ((beat % 4) + 4) % 4;
  const turn = b < 2 ? ease(b / 2) : 1 - ease((b - 2) / 2);
  return pose({ arms: [330 - 360 * turn] });
};

// 2拍ずつ左右に曲げる。動きの頂点をカウントの音に合わせる
const SIDE_BEND: PoseInput = wide({ lean: 28, armR: [172] });
const sideBends: Keyframe[] = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i): Keyframe[] => {
  const bend = i % 2 === 0 ? SIDE_BEND : mirror(SIDE_BEND);
  const keys: Keyframe[] = [
    [2 * i + 1, bend],
    [2 * i + 1.5, { ...bend, lean: (bend.lean ?? 0) / 2 }],
    [2 * i + 2, bend],
  ];
  // 最後の頂点は、はじめの姿勢へ戻る動きに置き換える
  return i === 7 ? keys.slice(0, 2) : keys;
});

const forwardBend = (twist: number): Keyframe[] => [
  [1, wide({ pitch: 90, twist, arms: [90, 90] })],
  [1.5, wide({ pitch: 70, twist, arms: [70, 90] })],
  [2, wide({ pitch: 90, twist, arms: [90, 90] })],
];

const smallTwist = (dir: 1 | -1): PoseInput => {
  const p = wide({ twist: 45, armL: [50, 130], armR: [50, -50] });
  return dir === 1 ? p : mirror(p);
};
const bigTwist = wide({ twist: 65, armL: [115, 120], armR: [115, -40] });
const twistHalf: Keyframe[] = [
  [0, wide()],
  [1, smallTwist(1)],
  [2, smallTwist(-1)],
  [3, smallTwist(1)],
  [4, smallTwist(-1)],
  [5, bigTwist],
  [6, wide({ twist: 15, armL: [40, 60], armR: [40, 0] })],
  [7, bigTwist],
];

const diagonalHalf: Keyframe[] = [
  [0, READY_TO_BEND],
  ...forwardBend(-35),
  [3, wide({ pitch: -14, arms: [45, -25] })],
  [3.6, wide({ pitch: -14, arms: [45, -25] })],
];

const bodyCircle: Keyframe[] = [
  [0, wide({ lean: -30, arms: [150, 10] })],
  [1, wide({ pitch: 80, arms: [80, 90] })],
  [2, wide({ lean: 30, arms: [150, 10] })],
  [3, wide({ pitch: -15, arms: [172] })],
];

const LAND: PoseInput = { knee: 0.25 };
const HOP: PoseInput = { lift: 0.06 };
const hops: Keyframe[] = [0, 1, 2, 3].flatMap((i): Keyframe[] => [
  [i, LAND],
  [i + 0.5, HOP],
]);
const openCloseHops: Keyframe[] = [4, 6].flatMap((i): Keyframe[] => [
  [i, LAND],
  [i + 0.5, { ...HOP, stance: 0.11, arms: [45] }],
  [i + 1, { ...LAND, stance: 0.18, arms: SIDE }],
  [i + 1.5, { ...HOP, stance: 0.11, arms: [45] }],
]);

export const EXERCISES: Exercise[] = [
  {
    id: 'nobi',
    name: '伸びの運動',
    cue: '腕を前から上にあげて、大きく背伸び。横から下ろす。',
    counts: 16,
    motion: raiseAndLower(4, 178),
    checks: [
      reach('両腕を真上まで伸ばす', bothArms, 90, 160, 2),
      reps('リズムよくくり返す', bothArms, 80, 3),
    ],
  },
  { id: 'swing', name: '腕を振って脚を曲げ伸ばす運動', ...swingAndBend },
  {
    id: 'circle',
    name: '腕を回す運動',
    cue: '腕を大きく外へ回し、次に内へ回す。',
    counts: 16,
    motion: armCircles,
    checks: [
      reach('腕が真上を通る', bothArms, 100, 155, 2),
      reps('大きくくり返し回す', bothArms, 90, 6),
    ],
  },
  {
    id: 'chest',
    name: '胸を反らす運動',
    cue: '足を横に開く。腕を横に振ってから、斜め上に振り上げて胸を反らす。',
    counts: 16,
    motion: motion(4, [
      [0, wide({ arms: CROSS })],
      [1, wide({ arms: SIDE })],
      [2, wide({ arms: CROSS })],
      [3, wide({ arms: [140, -15], pitch: -14 })],
      [3.5, wide({ arms: [140, -15], pitch: -14 })],
    ]),
    checks: [
      reach('腕を斜め上に振り上げる', bothArms, 90, 130, 2),
      reps('腕をリズムよく振る', bothArms, 40, 6),
      reach('足を横に開く', (f) => f.stance, 0.7, 1.2),
      reach('胸を反らす', (f) => -f.pitch, 3, 10),
    ],
  },
  {
    id: 'side',
    name: '体を横に曲げる運動',
    cue: '足を開き、片腕を耳の横まで上げて、体を真横に曲げる。左右とも行う。',
    counts: 16,
    motion: motion(16, [[0, wide()], ...sideBends]),
    checks: [
      reach('左へしっかり曲げる', (f) => f.lean, 8, 22),
      reach('右へしっかり曲げる', (f) => -f.lean, 8, 22),
      reach('腕を耳の横まで上げる', eitherArm, 100, 150),
    ],
  },
  {
    id: 'front-back',
    name: '体を前後に曲げる運動',
    cue: '前に深く曲げて、はずみをつける。起きたら腰に手を当てて、後ろに反る。',
    counts: 16,
    motion: motion(8, [
      [0, READY_TO_BEND],
      ...forwardBend(0),
      [2.5, wide({ pitch: 70, arms: [70, 90] })],
      [3, wide({ pitch: 90, arms: [90, 90] })],
      [4, READY_TO_BEND],
      [5, wide({ pitch: -18, arms: HANDS_ON_HIPS })],
      [6.3, wide({ pitch: -18, arms: HANDS_ON_HIPS })],
      [7.2, wide()],
    ]),
    checks: [
      reach('前に深く曲げる', (f) => f.fold, 0.25, 0.6, 2),
      reach('後ろに反る', (f) => -f.pitch, 4, 12),
    ],
  },
  {
    id: 'twist',
    name: '体をねじる運動',
    cue: '腕を左右に振って体をねじる。続けて、腕を斜め上に振り上げて大きくねじる。',
    counts: 16,
    motion: motion(16, [...twistHalf, ...shift(mirrored(twistHalf), 8)]),
    checks: [
      reach('上体を大きくねじる', (f) => f.twist, 20, 45, 2),
      reps('左右にリズムよくねじる', (f) => f.twist, 20, 8),
      reach('腕を大きく振る', eitherArm, 50, 90),
    ],
  },
  {
    id: 'up-down',
    name: '腕を上下に伸ばす運動',
    cue: '手を肩に引きつけてから、真上に伸ばす。肩に戻して、下ろす。',
    counts: 16,
    motion: motion(4, [
      [0, wide()],
      [1, wide({ arms: HANDS_ON_SHOULDERS })],
      [2, wide({ arms: [178] })],
      [3, wide({ arms: HANDS_ON_SHOULDERS })],
    ]),
    checks: [
      reach('腕を真上に伸ばす', bothArms, 100, 165, 2),
      reach('手を肩に引きつける', (f) => Math.max(f.elbowL, f.elbowR), 110, 60),
      reps('リズムよくくり返す', bothArms, 90, 3),
    ],
  },
  {
    id: 'diagonal',
    name: '体を斜め下に曲げ、胸を反らす運動',
    cue: '足を開き、左の足先に向かって体を曲げる。起きて胸を反らす。右も行う。',
    counts: 16,
    motion: motion(8, [...diagonalHalf, ...shift(mirrored(diagonalHalf), 4)]),
    checks: [
      reach('斜め下へ深く曲げる', (f) => f.fold, 0.25, 0.55, 2),
      reach('左の足先へ向かう', (f) => f.lean, 12, 28),
      reach('右の足先へ向かう', (f) => -f.lean, 12, 28),
      reach('胸を反らす', (f) => -f.pitch, 3, 10),
    ],
  },
  {
    id: 'round',
    name: '体を回す運動',
    cue: '腕と上体で大きな円を描く。2回まわしたら、反対へ2回まわす。',
    counts: 16,
    motion: motion(16, [
      ...bodyCircle,
      ...shift(bodyCircle, 4),
      ...shift(mirrored(bodyCircle), 8),
      ...shift(mirrored(bodyCircle), 12),
    ]),
    checks: [
      reach('左へ大きく回す', (f) => f.lean, 10, 25),
      reach('右へ大きく回す', (f) => -f.lean, 10, 25),
      reach('前へ深く回す', (f) => f.fold, 0.2, 0.5),
      reach('腕を頭の上まで回す', bothArms, 100, 150),
    ],
  },
  {
    id: 'jump',
    name: '両脚で跳ぶ運動',
    cue: 'その場で4回跳ぶ。続けて、足を開いて閉じて跳ぶ。',
    counts: 16,
    motion: motion(8, [...hops, ...openCloseHops]),
    checks: [
      reps('リズムよく跳ぶ', (f) => f.hipY, 0.035, 10, 2),
      reps('足を開いて閉じて跳ぶ', (f) => f.stance, 0.5, 3),
    ],
  },
  { id: 'swing-2', name: '腕を振って脚を曲げ伸ばす運動', ...swingAndBend },
  {
    id: 'breath',
    name: '深呼吸',
    cue: '腕をゆっくり前から上にあげて息を吸い、横から下ろして息を吐く。',
    counts: 16,
    motion: raiseAndLower(8, 165),
    checks: [
      reach('腕を大きく上げる', bothArms, 90, 150, 2),
      reps('ゆっくり2回くり返す', bothArms, 80, 2),
    ],
  },
];

export type Mode = 'full' | 'quick';

const QUICK_IDS = ['nobi', 'side', 'up-down', 'jump', 'breath'];

export function exercisesFor(mode: Mode): Exercise[] {
  return mode === 'full' ? EXERCISES : EXERCISES.filter((e) => QUICK_IDS.includes(e.id));
}
