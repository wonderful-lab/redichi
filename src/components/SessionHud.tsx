import { Check } from 'lucide-react';
import type { Exercise } from '../lib/taiso/exercises';
import type { FigurePose } from '../lib/taiso/figure';
import { gradeOf } from '../lib/taiso/judge';
import type { ExerciseResult, SessionView } from '../lib/taiso/session';
import GuideFigure from './GuideFigure';
import Stamp from './Stamp';

interface Props {
  view: SessionView;
  exercises: Exercise[];
  lastResult: ExerciseResult | undefined;
  getPose: () => FigurePose;
}

const COUNTS_PER_BAR = 8;

export default function SessionHud({ view, exercises, lastResult, getPose }: Props) {
  const exercise = exercises[view.exercise];
  const active = view.kind === 'active';
  const count = (view.beat % COUNTS_PER_BAR) + 1;
  const countdown = view.beats - view.beat;

  return (
    <>
      <div className="absolute left-3 top-3 max-w-[calc(100%-7.5rem)] rounded-2xl border-2 border-ink bg-paper/95 px-4 py-3 shadow-[4px_4px_0_0_#1D2840] sm:max-w-md">
        <p className="flex items-center gap-2 text-xs font-bold tracking-widest">
          <span className="rounded-full bg-ink px-2.5 py-0.5 font-display text-paper">
            {view.exercise + 1}/{exercises.length}
          </span>
          <span className={active ? 'text-matsu' : 'text-shu'}>{active ? 'いまの運動' : 'つぎの運動'}</span>
        </p>
        <h2 aria-live="polite" className="mt-1 font-display text-xl leading-tight sm:text-2xl">
          {exercise.name}
        </h2>
        <p className="mt-1 text-sm font-medium leading-snug text-ink-soft">{exercise.cue}</p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {Array.from({ length: COUNTS_PER_BAR }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full ${active && i < count ? 'bg-shu' : 'bg-paper-deep'}`}
            />
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-40 flex flex-col lg:top-4 items-center gap-3">
        {active ? (
          <span
            key={view.beat}
            aria-hidden
            className="animate-beat font-display text-8xl text-paper [text-shadow:4px_4px_0_#1D2840] sm:text-9xl"
          >
            {count}
          </span>
        ) : (
          <>
            {countdown <= 3 && (
              <span
                key={view.beat}
                aria-hidden
                className="animate-beat font-display text-7xl text-shu [text-shadow:4px_4px_0_#F5EEDC] sm:text-8xl"
              >
                {countdown}
              </span>
            )}
            {lastResult && (
              <div className="flex animate-rise items-center gap-3 rounded-2xl border-2 border-ink bg-paper/95 py-2 pl-2 pr-5 shadow-[4px_4px_0_0_#1D2840]">
                <Stamp grade={gradeOf(lastResult.score)} size={84} animate />
                <p className="font-bold leading-tight">
                  <span className="block text-xs text-ink-soft">{lastResult.exercise.name}</span>
                  {lastResult.tracked ? (
                    <>
                      <span className="font-display text-4xl">{lastResult.score}</span> 点
                    </>
                  ) : (
                    <span className="text-sm text-shu-deep">体が映らず、採点できませんでした</span>
                  )}
                </p>
              </div>
            )}
          </>
        )}
        {!view.tracking && (
          <p role="alert" className="rounded-full bg-shu px-5 py-2 font-bold text-paper shadow-lg">
            体が映っていません。カメラに全身を映してください
          </p>
        )}
      </div>

      <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
        <div className="w-28 flex-shrink-0 rounded-2xl border-2 border-ink bg-paper/95 p-2 shadow-[4px_4px_0_0_#1D2840] sm:w-44">
          <p className="text-center text-xs font-bold tracking-widest text-ink-soft">お手本</p>
          <GuideFigure getPose={getPose} className="w-full" />
        </div>

        <ul className="w-64 max-w-[62%] space-y-2 rounded-2xl border-2 border-ink bg-paper/95 p-3 shadow-[4px_4px_0_0_#1D2840] sm:w-80">
          {exercise.checks.map((check, i) => {
            const score = active ? (view.live[i] ?? 0) : 0;
            const done = score >= 1;
            return (
              <li key={check.label}>
                <div className="flex items-center justify-between gap-2 text-sm font-bold leading-tight">
                  <span className={done ? 'text-matsu' : undefined}>{check.label}</span>
                  <span
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                      done ? 'border-matsu bg-matsu text-paper' : 'border-ink/30 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={4} aria-hidden />
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={check.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(score * 100)}
                  className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-deep"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${done ? 'bg-matsu' : 'bg-ai'}`}
                    style={{ width: `${score * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
