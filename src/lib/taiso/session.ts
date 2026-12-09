import type { Body } from '../pose/body';
import {
  averageBaselines,
  blendFeatures,
  extractFeatures,
  isNeutralStance,
  measureBaseline,
  type Baseline,
  type Features,
} from '../pose/features';
import type { Exercise } from './exercises';
import { pose, type FigurePose } from './figure';
import { judge } from './judge';

export const BEAT_MS = 650;

const FIRST_INTRO_BEATS = 8;
const INTRO_BEATS = 4;
const CALIBRATION_HOLD_MS = 1500;
const LIVE_SCORE_INTERVAL_MS = 100;
const SMOOTHING_MS = 70;
const TRACKING_TIMEOUT_MS = 600;
// これより少ないフレームしか体が写らなかった運動は、採点しない
const MIN_SAMPLES = 15;
// 肩から腰までの長さを1とした時の、腰から足首までと、肩から手首までの長さ
const FORCED_LEG_RATIO = 1.6;
const FORCED_ARM_RATIO = 1.05;

export interface Frame {
  body: Body;
  // 全身が画面に収まっているか
  inFrame: boolean;
  legsVisible: boolean;
}

export interface Segment {
  kind: 'intro' | 'active';
  exercise: number;
  start: number;
  beats: number;
}

export interface ExerciseResult {
  exercise: Exercise;
  score: number;
  checks: number[];
  tracked: boolean;
}

export type SessionEvent =
  | { type: 'calibrated' }
  | { type: 'intro'; exercise: Exercise }
  | { type: 'beat'; kind: Segment['kind']; index: number; last: boolean }
  | { type: 'check' }
  | { type: 'result'; result: ExerciseResult }
  | { type: 'done' };

export type CalibrationHint = 'nobody' | 'frame' | 'stance' | 'hold';

export interface SessionView {
  stage: Session['stage'];
  hint: CalibrationHint;
  calibration: number;
  canForceStart: boolean;
  kind: Segment['kind'];
  exercise: number;
  beat: number;
  beats: number;
  live: number[];
  tracking: boolean;
  results: number;
}

export function buildSegments(exercises: Exercise[]): Segment[] {
  const segments: Segment[] = [];
  let start = 0;
  exercises.forEach((exercise, i) => {
    const intro = i === 0 ? FIRST_INTRO_BEATS : INTRO_BEATS;
    segments.push({ kind: 'intro', exercise: i, start, beats: intro });
    start += intro;
    segments.push({ kind: 'active', exercise: i, start, beats: exercise.counts });
    start += exercise.counts;
  });
  return segments;
}

export function totalScore(results: ExerciseResult[]): number {
  if (results.length === 0) return 0;
  return Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length);
}

// 体操1回ぶんの進行を持つ。tickで時間を進め、observeで姿勢を渡す
export class Session {
  stage: 'calibrating' | 'running' | 'done' = 'calibrating';
  readonly results: ExerciseResult[] = [];

  private readonly segments: Segment[];
  private clock = 0;
  private lastObserved = 0;
  private lastTracked = -Infinity;

  private hint: CalibrationHint = 'nobody';
  private holdMs = 0;
  private held: Baseline[] = [];
  private lastBody: Body | null = null;
  private baseline: Baseline | null = null;

  private startedAt = 0;
  private segmentIndex = -1;
  private beat = -1;
  private samples: Features[] = [];
  private smoothed: Features | null = null;
  private live: number[] = [];
  private liveAt = 0;

  constructor(private readonly exercises: Exercise[]) {
    this.segments = buildSegments(exercises);
  }

  tick(dtMs: number): SessionEvent[] {
    this.clock += dtMs;
    if (this.stage !== 'running') return [];

    const events: SessionEvent[] = [];
    const position = (this.clock - this.startedAt) / BEAT_MS;

    while (this.segmentIndex < 0 || position >= this.end(this.segments[this.segmentIndex])) {
      const leaving = this.segments[this.segmentIndex];
      if (leaving?.kind === 'active') {
        events.push({ type: 'result', result: this.finish(leaving) });
      }
      this.segmentIndex += 1;
      const entering = this.segments[this.segmentIndex];
      if (!entering) {
        this.stage = 'done';
        events.push({ type: 'done' });
        return events;
      }
      this.beat = -1;
      this.samples = [];
      this.live = this.exercises[entering.exercise].checks.map(() => 0);
      if (entering.kind === 'intro') {
        events.push({ type: 'intro', exercise: this.exercises[entering.exercise] });
      }
    }

    const segment = this.segments[this.segmentIndex];
    const beat = Math.floor(position - segment.start);
    if (beat !== this.beat) {
      this.beat = beat;
      events.push({ type: 'beat', kind: segment.kind, index: beat, last: beat === segment.beats - 1 });
    }

    if (segment.kind === 'active' && this.clock - this.liveAt >= LIVE_SCORE_INTERVAL_MS) {
      this.liveAt = this.clock;
      const next = judge(this.exercises[segment.exercise].checks, this.samples).checks;
      if (next.some((score, i) => score >= 1 && this.live[i] < 1)) events.push({ type: 'check' });
      this.live = next;
    }
    return events;
  }

  observe(frame: Frame | null): SessionEvent[] {
    const dt = this.clock - this.lastObserved;
    this.lastObserved = this.clock;
    if (frame) {
      this.lastTracked = this.clock;
      this.lastBody = frame.body;
    }
    if (this.stage === 'calibrating') return this.calibrate(frame, dt);
    if (this.stage === 'running' && frame && this.baseline) {
      const features = extractFeatures(frame.body, this.baseline, frame.legsVisible);
      const alpha = 1 - Math.exp(-dt / SMOOTHING_MS);
      this.smoothed = this.smoothed ? blendFeatures(this.smoothed, features, alpha) : features;
      if (this.segments[this.segmentIndex]?.kind === 'active') this.samples.push(this.smoothed);
    }
    return [];
  }

  // 基準の姿勢を待たずに始める。足元が写らない部屋でも遊べるようにする
  forceStart(): SessionEvent[] {
    if (this.stage !== 'calibrating' || !this.lastBody) return [];
    const measured = measureBaseline(this.lastBody);
    // まっすぐ立った姿を測れていないので、脚と腕の長さは体幹の長さから見積もる
    return this.start({
      ...measured,
      leg: measured.torso * FORCED_LEG_RATIO,
      arm: measured.torso * FORCED_ARM_RATIO,
    });
  }

  // お手本の棒人間に取らせる姿勢
  guidePose(): FigurePose {
    const segment = this.segments[this.segmentIndex];
    if (this.stage !== 'running' || !segment) return pose();
    const position = (this.clock - this.startedAt) / BEAT_MS - segment.start;
    return this.exercises[segment.exercise].motion(position);
  }

  view(): SessionView {
    const segment = this.segments[this.segmentIndex];
    return {
      stage: this.stage,
      hint: this.hint,
      calibration: Math.round((this.holdMs / CALIBRATION_HOLD_MS) * 20) / 20,
      canForceStart: this.lastBody !== null,
      kind: segment?.kind ?? 'intro',
      exercise: segment?.exercise ?? 0,
      beat: Math.max(0, this.beat),
      beats: segment?.beats ?? 0,
      live: this.live.map((score) => Math.round(score * 20) / 20),
      tracking: this.clock - this.lastTracked < TRACKING_TIMEOUT_MS,
      results: this.results.length,
    };
  }

  private end(segment: Segment): number {
    return segment.start + segment.beats;
  }

  private calibrate(frame: Frame | null, dt: number): SessionEvent[] {
    if (!frame) this.hint = 'nobody';
    else if (!frame.inFrame) this.hint = 'frame';
    else if (!isNeutralStance(frame.body)) this.hint = 'stance';
    else this.hint = 'hold';

    if (!frame || this.hint !== 'hold') {
      this.holdMs = 0;
      this.held = [];
      return [];
    }
    this.holdMs += dt;
    this.held.push(measureBaseline(frame.body));
    if (this.holdMs < CALIBRATION_HOLD_MS) return [];
    return this.start(averageBaselines(this.held));
  }

  private start(baseline: Baseline): SessionEvent[] {
    this.baseline = baseline;
    this.stage = 'running';
    this.startedAt = this.clock;
    return [{ type: 'calibrated' }];
  }

  private finish(segment: Segment): ExerciseResult {
    const exercise = this.exercises[segment.exercise];
    const tracked = this.samples.length >= MIN_SAMPLES;
    const judged = judge(exercise.checks, this.samples);
    const result: ExerciseResult = tracked
      ? { exercise, score: judged.score, checks: judged.checks, tracked }
      : { exercise, score: 0, checks: exercise.checks.map(() => 0), tracked };
    this.results.push(result);
    return result;
  }
}
