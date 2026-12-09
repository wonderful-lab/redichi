export interface Joint {
  x: number;
  y: number;
  z: number;
}

export const JOINT_NAMES = [
  'nose',
  'lShoulder',
  'rShoulder',
  'lElbow',
  'rElbow',
  'lWrist',
  'rWrist',
  'lHip',
  'rHip',
  'lKnee',
  'rKnee',
  'lAnkle',
  'rAnkle',
] as const;

export type JointName = (typeof JOINT_NAMES)[number];

// 座標は鏡写しにしていないカメラ画像に合わせる。xは右、yは下、zは奥が正で、本人の左半身が画像の右側に来る
// 単位は画像の高さを1とする
export type Body = Record<JointName, Joint>;

export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

// MediaPipe Pose Landmarkerが返す33点のうち、判定に使う点の番号
export const LANDMARK_INDEX: Record<JointName, number> = {
  nose: 0,
  lShoulder: 11,
  rShoulder: 12,
  lElbow: 13,
  rElbow: 14,
  lWrist: 15,
  rWrist: 16,
  lHip: 23,
  rHip: 24,
  lKnee: 25,
  rKnee: 26,
  lAnkle: 27,
  rAnkle: 28,
};

export const BONES: [JointName, JointName][] = [
  ['lShoulder', 'rShoulder'],
  ['lShoulder', 'lElbow'],
  ['lElbow', 'lWrist'],
  ['rShoulder', 'rElbow'],
  ['rElbow', 'rWrist'],
  ['lShoulder', 'lHip'],
  ['rShoulder', 'rHip'],
  ['lHip', 'rHip'],
  ['lHip', 'lKnee'],
  ['lKnee', 'lAnkle'],
  ['rHip', 'rKnee'],
  ['rKnee', 'rAnkle'],
];

const VISIBLE = 0.5;
const TRUNK: JointName[] = ['lShoulder', 'rShoulder', 'lHip', 'rHip'];

export function toBody(landmarks: Landmark[], aspect: number): Body {
  const body = {} as Body;
  for (const name of JOINT_NAMES) {
    const lm = landmarks[LANDMARK_INDEX[name]];
    // MediaPipeのzはxと同じ縮尺なので、xと同じく画像の高さ基準に直す
    body[name] = { x: lm.x * aspect, y: lm.y, z: lm.z * aspect };
  }
  return body;
}

// 前屈では顔や手足が隠れるので、追跡できているかは体幹の4点だけで判断する
export function isTracked(landmarks: Landmark[]): boolean {
  return TRUNK.every((name) => (landmarks[LANDMARK_INDEX[name]]?.visibility ?? 0) >= VISIBLE);
}

export function isFullBodyInFrame(landmarks: Landmark[]): boolean {
  return JOINT_NAMES.every((name) => {
    const lm = landmarks[LANDMARK_INDEX[name]];
    if (!lm || (lm.visibility ?? 0) < VISIBLE) return false;
    return lm.x > 0 && lm.x < 1 && lm.y > 0 && lm.y < 1;
  });
}

export function areLegsVisible(landmarks: Landmark[]): boolean {
  return (['lAnkle', 'rAnkle'] as const).every(
    (name) => (landmarks[LANDMARK_INDEX[name]]?.visibility ?? 0) >= VISIBLE
  );
}

export function mid(a: Joint, b: Joint): Joint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}
