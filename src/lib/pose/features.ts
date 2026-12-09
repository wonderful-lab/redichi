import { mid, type Body, type Joint } from './body';

// まっすぐ立った時の体の寸法。カメラとの距離や体格の違いを打ち消す基準にする
export interface Baseline {
  torso: number;
  leg: number;
  arm: number;
  shoulderWidth: number;
  pitch: number;
}

export interface Features {
  // 腕の高さを角度で表す。0が真下、90が肩の高さ、180が真上
  armL: number;
  armR: number;
  // 肘の内角。伸ばすと180
  elbowL: number;
  elbowR: number;
  // 上体の左右の傾き。本人の左へ傾くと正
  lean: number;
  // 上体の前後の傾き。前へ倒すと正
  pitch: number;
  // 上体のねじり。左右どちらへねじっても正
  twist: number;
  // 脚の縮み。まっすぐ立つと0
  legBend: number;
  // 前屈の深さ。まっすぐ立つと0、手が足首に届くか肩が腰の高さまで下がると1
  fold: number;
  // 両足首の間隔を肩幅で割った値
  stance: number;
  // 腰の高さを脚の長さで割った値。上が正
  hipY: number;
}

const deg = (rad: number): number => (rad * 180) / Math.PI;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const dist = (a: Joint, b: Joint): number => Math.hypot(a.x - b.x, a.y - b.y);

function torsoPitch(body: Body): number {
  const shoulder = mid(body.lShoulder, body.rShoulder);
  const hip = mid(body.lHip, body.rHip);
  return deg(Math.atan2(hip.z - shoulder.z, hip.y - shoulder.y));
}

export function measureBaseline(body: Body): Baseline {
  const shoulder = mid(body.lShoulder, body.rShoulder);
  const hip = mid(body.lHip, body.rHip);
  const ankle = mid(body.lAnkle, body.rAnkle);
  const armL = dist(body.lShoulder, body.lElbow) + dist(body.lElbow, body.lWrist);
  const armR = dist(body.rShoulder, body.rElbow) + dist(body.rElbow, body.rWrist);
  return {
    torso: dist(shoulder, hip),
    leg: ankle.y - hip.y,
    arm: (armL + armR) / 2,
    shoulderWidth: dist(body.lShoulder, body.rShoulder),
    pitch: torsoPitch(body),
  };
}

export function averageBaselines(list: Baseline[]): Baseline {
  const mean = (pick: (b: Baseline) => number): number =>
    list.reduce((sum, b) => sum + pick(b), 0) / list.length;
  return {
    torso: mean((b) => b.torso),
    leg: mean((b) => b.leg),
    arm: mean((b) => b.arm),
    shoulderWidth: mean((b) => b.shoulderWidth),
    pitch: mean((b) => b.pitch),
  };
}

// 基準の寸法を測れる姿勢か。腕を下ろして、まっすぐ立っている事を求める
export function isNeutralStance(body: Body): boolean {
  const shoulder = mid(body.lShoulder, body.rShoulder);
  const hip = mid(body.lHip, body.rHip);
  const torso = dist(shoulder, hip);
  if (torso === 0) return false;
  const armsDown =
    body.lWrist.y > body.lElbow.y &&
    body.lElbow.y > body.lShoulder.y &&
    body.rWrist.y > body.rElbow.y &&
    body.rElbow.y > body.rShoulder.y;
  const legsStraight =
    body.lAnkle.y > body.lKnee.y &&
    body.lKnee.y > body.lHip.y &&
    body.rAnkle.y > body.rKnee.y &&
    body.rKnee.y > body.rHip.y;
  const upright = hip.y > shoulder.y && Math.abs(shoulder.x - hip.x) < torso * 0.2;
  return armsDown && legsStraight && upright;
}

// 肩と手首の高さの差から求める。肩から手首への向きで測ると、手を肩に置いた時に値が暴れる
function armElevation(shoulder: Joint, wrist: Joint, armLength: number): number {
  return deg(Math.acos(clamp((wrist.y - shoulder.y) / armLength, -1, 1)));
}

function elbowAngle(shoulder: Joint, elbow: Joint, wrist: Joint): number {
  const ax = shoulder.x - elbow.x;
  const ay = shoulder.y - elbow.y;
  const bx = wrist.x - elbow.x;
  const by = wrist.y - elbow.y;
  const len = Math.hypot(ax, ay) * Math.hypot(bx, by);
  if (len === 0) return 180;
  return deg(Math.acos(clamp((ax * bx + ay * by) / len, -1, 1)));
}

// 足首が写っていない時、MediaPipeは足首の位置を当て推量で返す。その値で脚の採点をしないよう、legsVisibleがfalseなら脚の特徴量を0にする
export function extractFeatures(body: Body, base: Baseline, legsVisible = true): Features {
  const shoulder = mid(body.lShoulder, body.rShoulder);
  const hip = mid(body.lHip, body.rHip);
  const ankle = mid(body.lAnkle, body.rAnkle);
  const wristY = (body.lWrist.y + body.rWrist.y) / 2;

  const handDrop = (wristY - hip.y) / base.leg;
  const torsoShort = 1 - (hip.y - shoulder.y) / base.torso;

  return {
    armL: armElevation(body.lShoulder, body.lWrist, base.arm),
    armR: armElevation(body.rShoulder, body.rWrist, base.arm),
    elbowL: elbowAngle(body.lShoulder, body.lElbow, body.lWrist),
    elbowR: elbowAngle(body.rShoulder, body.rElbow, body.rWrist),
    // 肩の横ずれで測る。前屈で体幹が短く写っている時に、肩と腰を結ぶ線の角度で測ると値が暴れる
    lean: deg(Math.asin(clamp((shoulder.x - hip.x) / base.torso, -1, 1))),
    pitch: torsoPitch(body) - base.pitch,
    // 正面から見た肩幅の縮みで測る。MediaPipeの奥行きは粗いので使わない
    twist: deg(Math.acos(clamp(dist(body.lShoulder, body.rShoulder) / base.shoulderWidth, 0, 1))),
    legBend: legsVisible ? 1 - (ankle.y - hip.y) / base.leg : 0,
    fold: Math.max(handDrop, torsoShort),
    stance: legsVisible ? Math.abs(body.lAnkle.x - body.rAnkle.x) / base.shoulderWidth : 0,
    hipY: -hip.y / base.leg,
  };
}

export function blendFeatures(prev: Features, next: Features, alpha: number): Features {
  const out = { ...next };
  for (const key of Object.keys(next) as (keyof Features)[]) {
    out[key] = prev[key] + (next[key] - prev[key]) * alpha;
  }
  return out;
}
