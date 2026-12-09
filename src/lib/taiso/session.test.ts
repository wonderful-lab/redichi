import { expect, it } from 'vitest';
import { EXERCISES } from './exercises';
import { figureBody } from './figure';
import { Session, totalScore, type SessionEvent } from './session';

const FRAME_MS = 1000 / 30;
const LIMIT_MS = 10 * 60 * 1000;

function run(session: Session, visible: boolean): SessionEvent[] {
  const events: SessionEvent[] = [];
  for (let t = 0; t < LIMIT_MS && session.stage !== 'done'; t += FRAME_MS) {
    events.push(...session.tick(FRAME_MS));
    // 姿勢の基準を測り終えるまでは、お手本もまっすぐ立っている
    const frame = visible ? { body: figureBody(session.guidePose()), inFrame: true, legsVisible: true } : null;
    events.push(...session.observe(frame));
  }
  return events;
}

it('お手本どおりに通すと、全部の運動が採点されて高得点で終わる', () => {
  const session = new Session(EXERCISES);
  const events = run(session, true);

  expect(session.stage).toBe('done');
  expect(session.results.map((r) => r.exercise.id)).toEqual(EXERCISES.map((e) => e.id));
  expect(totalScore(session.results)).toBeGreaterThanOrEqual(95);
  expect(events.filter((e) => e.type === 'intro')).toHaveLength(EXERCISES.length);
});

it('体が写らないままでは、体操が始まらない', () => {
  const session = new Session(EXERCISES);
  run(session, false);

  expect(session.forceStart()).toEqual([]);
  expect(session.stage).toBe('calibrating');
});

it('途中で体が写らなくなった運動は、0点になる', () => {
  const session = new Session(EXERCISES.slice(0, 2));
  let lost = false;
  for (let t = 0; t < LIMIT_MS && session.stage !== 'done'; t += FRAME_MS) {
    const events = session.tick(FRAME_MS);
    if (events.some((e) => e.type === 'result')) lost = true;
    session.observe(
      lost ? null : { body: figureBody(session.guidePose()), inFrame: true, legsVisible: true }
    );
  }

  expect(session.results.map((r) => r.tracked)).toEqual([true, false]);
  expect(session.results[1].score).toBe(0);
});
