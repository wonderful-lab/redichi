import type { Body, Joint } from '../pose/body';

// 腕の向きを、体幹から見た2つの角度で表す
// raiseは真下からの角度で、90が水平、180が真上。180を超えると頭上を越えて反対側へ回る
// planeは腕を上げる方向で、0が真横、90が正面、180が体の内側
// foreRaiseとforePlaneは前腕の向きで、上腕と同じ値にすると腕が伸びる
export type Arm = [raise: number, plane: number, foreRaise: number, forePlane: number];
export type ArmInput = [raise: number, plane?: number, foreRaise?: number, forePlane?: number];

export interface FigurePose {
  // 上体の傾き。leanは本人の左、pitchは前が正。twistが正だと本人の右を向く
  lean: number;
  pitch: number;
  twist: number;
  // 膝の曲げ。0で伸び、1で深く曲がる
  knee: number;
  // 体の中心から足首までの横の距離
  stance: number;
  // 床から足が浮いた高さ
  lift: number;
  armL: Arm;
  armR: Arm;
}

export interface PoseInput {
  lean?: number;
  pitch?: number;
  twist?: number;
  knee?: number;
  stance?: number;
  lift?: number;
  // 左右の腕を同じ形にする時に使う。armLとarmRが優先される
  arms?: ArmInput;
  armL?: ArmInput;
  armR?: ArmInput;
}

export type Motion = (beat: number) => FigurePose;
export type Keyframe = [at: number, pose: PoseInput];

export const STANCE_CLOSED = 0.05;
export const STANCE_WIDE = 0.16;

// 身長をおよそ1とした棒人間の寸法
const SIZE = {
  torso: 0.3,
  head: 0.13,
  shoulder: 0.11,
  hip: 0.06,
  upperArm: 0.16,
  foreArm: 0.15,
  thigh: 0.23,
  shin: 0.23,
};

export const HEAD_RADIUS = 0.065;

type Vec = [number, number, number];

const RAD = Math.PI / 180;

const arm = ([raise, plane = 0, foreRaise = raise, forePlane = plane]: ArmInput): Arm => [
  raise,
  plane,
  foreRaise,
  forePlane,
];

export function pose(input: PoseInput = {}): FigurePose {
  return {
    lean: input.lean ?? 0,
    pitch: input.pitch ?? 0,
    twist: input.twist ?? 0,
    knee: input.knee ?? 0,
    stance: input.stance ?? STANCE_CLOSED,
    lift: input.lift ?? 0,
    armL: arm(input.armL ?? input.arms ?? [0]),
    armR: arm(input.armR ?? input.arms ?? [0]),
  };
}

export function mirror(input: PoseInput): PoseInput {
  return {
    ...input,
    lean: -(input.lean ?? 0),
    twist: -(input.twist ?? 0),
    armL: input.armR,
    armR: input.armL,
  };
}

const flatten = (p: FigurePose): number[] => [
  p.lean,
  p.pitch,
  p.twist,
  p.knee,
  p.stance,
  p.lift,
  ...p.armL,
  ...p.armR,
];

const unflatten = (v: number[]): FigurePose => ({
  lean: v[0],
  pitch: v[1],
  twist: v[2],
  knee: v[3],
  stance: v[4],
  lift: v[5],
  armL: [v[6], v[7], v[8], v[9]],
  armR: [v[10], v[11], v[12], v[13]],
});

export const ease = (u: number): number => (1 - Math.cos(Math.PI * u)) / 2;

// loop拍で一巡する動きを作る。keysの先頭は0拍目に置く。最後のkeyからは先頭の姿勢へ戻る
// 使用例: motion(2, [[0, { arms: [35, 160] }], [1, { arms: [88] }]])
export function motion(loop: number, keys: Keyframe[]): Motion {
  const frames = keys.map(([at, input]) => ({ at, v: flatten(pose(input)) }));
  frames.push({ at: loop, v: frames[0].v });
  return (beat) => {
    const b = ((beat % loop) + loop) % loop;
    let i = 0;
    while (i < frames.length - 2 && frames[i + 1].at <= b) i += 1;
    const from = frames[i];
    const to = frames[i + 1];
    const e = ease((b - from.at) / (to.at - from.at));
    return unflatten(from.v.map((x, k) => x + (to.v[k] - x) * e));
  };
}

export function figureBody(p: FigurePose): Body {
  const sin = (d: number): number => Math.sin(d * RAD);
  const cos = (d: number): number => Math.cos(d * RAD);

  const legMax = SIZE.thigh + SIZE.shin;
  const reach = legMax * (1 - 0.22 * p.knee);
  const spread = p.stance - SIZE.hip;
  const hipY = -p.lift - Math.sqrt(reach * reach - spread * spread);

  // 体幹から見た位置を、前後に倒し、ねじり、左右に傾ける順に回して画像の座標へ移す
  // 前屈してからねじると、足先へ向かう斜めの前屈になる
  const place = ([x, y, z]: Vec): Joint => {
    const y1 = y * cos(p.pitch) - z * sin(p.pitch);
    const z1 = y * sin(p.pitch) + z * cos(p.pitch);
    const x2 = x * cos(p.twist) + z1 * sin(p.twist);
    const z2 = -x * sin(p.twist) + z1 * cos(p.twist);
    const x3 = x2 * cos(p.lean) - y1 * sin(p.lean);
    const y3 = x2 * sin(p.lean) + y1 * cos(p.lean);
    return { x: x3, y: hipY + y3, z: z2 };
  };

  const limb = (side: 1 | -1, a: Arm) => {
    const dir = (raise: number, plane: number): Vec => [
      side * sin(raise) * cos(plane),
      cos(raise),
      -sin(raise) * sin(plane),
    ];
    const upper = dir(a[0], a[1]);
    const fore = dir(a[2], a[3]);
    const shoulder: Vec = [side * SIZE.shoulder, -SIZE.torso, 0];
    const elbow: Vec = [
      shoulder[0] + upper[0] * SIZE.upperArm,
      shoulder[1] + upper[1] * SIZE.upperArm,
      shoulder[2] + upper[2] * SIZE.upperArm,
    ];
    const wrist: Vec = [
      elbow[0] + fore[0] * SIZE.foreArm,
      elbow[1] + fore[1] * SIZE.foreArm,
      elbow[2] + fore[2] * SIZE.foreArm,
    ];
    return { shoulder: place(shoulder), elbow: place(elbow), wrist: place(wrist) };
  };

  const leg = (side: 1 | -1) => {
    const hip: Joint = { x: side * SIZE.hip, y: hipY, z: 0 };
    const ankle: Joint = { x: side * p.stance, y: -p.lift, z: 0 };
    const bulge = Math.sqrt(Math.max(0, SIZE.thigh ** 2 - (reach / 2) ** 2));
    // 膝は主に手前へ出る。正面から見ても曲がりが分かるよう、少し外へも開く
    const knee: Joint = {
      x: (hip.x + ankle.x) / 2 + side * bulge * 0.45,
      y: (hip.y + ankle.y) / 2,
      z: -bulge * 0.89,
    };
    return { hip, knee, ankle };
  };

  const left = limb(1, p.armL);
  const right = limb(-1, p.armR);
  const leftLeg = leg(1);
  const rightLeg = leg(-1);

  return {
    nose: place([0, -(SIZE.torso + SIZE.head), -0.03]),
    lShoulder: left.shoulder,
    rShoulder: right.shoulder,
    lElbow: left.elbow,
    rElbow: right.elbow,
    lWrist: left.wrist,
    rWrist: right.wrist,
    lHip: leftLeg.hip,
    rHip: rightLeg.hip,
    lKnee: leftLeg.knee,
    rKnee: rightLeg.knee,
    lAnkle: leftLeg.ankle,
    rAnkle: rightLeg.ankle,
  };
}
