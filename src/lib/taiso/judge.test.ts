import { describe, expect, it } from 'vitest';
import { extractFeatures, measureBaseline, type Features } from '../pose/features';
import { EXERCISES, type Exercise } from './exercises';
import { figureBody, pose, type Motion } from './figure';
import { judge } from './judge';

const FPS = 30;
const BEAT_SEC = 0.65;
const baseline = measureBaseline(figureBody(pose()));

function perform(motion: Motion, counts: number): Features[] {
  const samples: Features[] = [];
  const frames = Math.round(counts * BEAT_SEC * FPS);
  for (let i = 0; i < frames; i += 1) {
    samples.push(extractFeatures(figureBody(motion((i / frames) * counts)), baseline));
  }
  return samples;
}

const standStill: Motion = () => pose();

describe.each(EXERCISES.map((e): [string, Exercise] => [`${e.id} ${e.name}`, e]))('%s', (_, exercise) => {
  it('お手本どおりに動くと、ほぼ満点になる', () => {
    const result = judge(exercise.checks, perform(exercise.motion, exercise.counts));
    expect(result.score).toBeGreaterThanOrEqual(95);
  });

  it('立ったままでは点が入らない', () => {
    const result = judge(exercise.checks, perform(standStill, exercise.counts));
    expect(result.score).toBeLessThanOrEqual(5);
  });
});

it('別の運動をしても、高い点にはならない', () => {
  const jumping = EXERCISES.find((e) => e.id === 'jump')!;
  const sideBend = EXERCISES.find((e) => e.id === 'side')!;
  const result = judge(sideBend.checks, perform(jumping.motion, sideBend.counts));
  expect(result.score).toBeLessThan(40);
});
