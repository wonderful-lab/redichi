import type { Features } from '../pose/features';

interface CheckBase {
  label: string;
  weight: number;
  value: (f: Features) => number;
}

// 値がfromからtoへ届いた割合で採点する。toがfromより小さければ、値が小さいほど高得点になる
export interface ReachCheck extends CheckBase {
  kind: 'reach';
  from: number;
  to: number;
}

// 値の山を数えて、count回で満点にする。prominenceより小さい上下は山に数えない
export interface RepsCheck extends CheckBase {
  kind: 'reps';
  prominence: number;
  count: number;
}

export type Check = ReachCheck | RepsCheck;

export interface Judgement {
  score: number;
  checks: number[];
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.round((sorted.length - 1) * p)];
}

export function countPeaks(values: number[], prominence: number): number {
  if (values.length === 0) return 0;
  let hi = values[0];
  let lo = values[0];
  let dir = 0;
  let peaks = 0;
  for (const v of values) {
    if (dir === 0) {
      hi = Math.max(hi, v);
      lo = Math.min(lo, v);
      if (v - lo >= prominence) {
        dir = 1;
        hi = v;
      } else if (hi - v >= prominence) {
        dir = -1;
        lo = v;
      }
    } else if (dir === 1) {
      if (v > hi) {
        hi = v;
      } else if (hi - v >= prominence) {
        peaks += 1;
        dir = -1;
        lo = v;
      }
    } else if (v < lo) {
      lo = v;
    } else if (v - lo >= prominence) {
      dir = 1;
      hi = v;
    }
  }
  return peaks;
}

export function scoreCheck(check: Check, samples: Features[]): number {
  if (samples.length === 0) return 0;
  const values = samples.map(check.value);
  if (check.kind === 'reps') {
    return clamp01(countPeaks(values, check.prominence) / check.count);
  }
  // 最大値ではなく上位5%の値で測る。姿勢推定が数フレームだけ外れた値で、届いた事にしない
  const reached = percentile(values, check.to > check.from ? 0.95 : 0.05);
  return clamp01((reached - check.from) / (check.to - check.from));
}

export function judge(checks: Check[], samples: Features[]): Judgement {
  const scores = checks.map((check) => scoreCheck(check, samples));
  const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0);
  const weighted = checks.reduce((sum, check, i) => sum + check.weight * scores[i], 0);
  return { score: Math.round((weighted / totalWeight) * 100), checks: scores };
}

export interface Grade {
  key: 'hanamaru' | 'good' | 'close' | 'retry';
  min: number;
  label: string;
  lines: string[];
}

export const GRADES: Grade[] = [
  { key: 'hanamaru', min: 85, label: 'たいへんよくできました', lines: ['たいへん', 'よくでき', 'ました'] },
  { key: 'good', min: 65, label: 'よくできました', lines: ['よく', 'できました'] },
  { key: 'close', min: 40, label: 'もうすこし', lines: ['もう', 'すこし'] },
  { key: 'retry', min: 0, label: 'がんばろう', lines: ['がん', 'ばろう'] },
];

export function gradeOf(score: number): Grade {
  return GRADES.find((grade) => score >= grade.min) ?? GRADES[GRADES.length - 1];
}
