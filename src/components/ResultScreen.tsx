import { Check, Home, Minus, RotateCcw } from 'lucide-react';
import type { History } from '../lib/history';
import { gradeOf } from '../lib/taiso/judge';
import { totalScore, type ExerciseResult } from '../lib/taiso/session';
import Stamp from './Stamp';
import StampCard from './StampCard';

interface Props {
  results: ExerciseResult[];
  history: History;
  onRetry: () => void;
  onTitle: () => void;
}

export default function ResultScreen({ results, history, onRetry, onTitle }: Props) {
  const total = totalScore(results);
  const grade = gradeOf(total);

  return (
    <div className="paper-grid min-h-dvh">
      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:py-14">
        <div className="lg:sticky lg:top-10 lg:self-start">
          <p className="inline-block rounded-full bg-ink px-4 py-1 text-sm font-bold tracking-widest text-paper">
            おつかれさまでした
          </p>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl">きょうのはんこ</h1>

          <div className="mt-6 flex items-center gap-5">
            <Stamp grade={grade} size={190} animate />
            <p className="font-bold">
              <span className="font-display text-7xl leading-none sm:text-8xl">{total}</span>
              <span className="ml-1 text-2xl">点</span>
              <span className="mt-2 block text-lg text-shu-deep">{grade.label}</span>
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-shu px-5 py-3 font-display text-lg text-paper shadow-[4px_4px_0_0_#1D2840] transition hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <RotateCcw className="h-5 w-5" aria-hidden />
              もういちど
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-paper px-5 py-3 font-display text-lg shadow-[4px_4px_0_0_#1D2840] transition hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <Home className="h-5 w-5" aria-hidden />
              はじめにもどる
            </button>
          </div>

          <div className="mt-10 hidden lg:block">
            <StampCard history={history} />
          </div>
        </div>

        <section aria-label="運動ごとの点数">
          <ol className="space-y-3">
            {results.map((result, i) => (
              <li
                key={result.exercise.id}
                className="animate-rise rounded-2xl border-2 border-ink/80 bg-paper p-4"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-bold leading-snug">
                    <span className="mr-2 font-display text-ink-soft">{i + 1}</span>
                    {result.exercise.name}
                  </h2>
                  <p className="flex-shrink-0 font-bold">
                    <span className="font-display text-3xl">{result.score}</span> 点
                  </p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
                  <div className="h-full rounded-full bg-ai" style={{ width: `${result.score}%` }} />
                </div>
                {result.tracked ? (
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                    {result.exercise.checks.map((check, k) => {
                      const done = result.checks[k] >= 1;
                      return (
                        <li key={check.label} className={`flex items-center gap-1 ${done ? 'text-matsu' : 'text-ink-soft'}`}>
                          {done ? (
                            <Check className="h-4 w-4" strokeWidth={3.5} aria-label="できた" />
                          ) : (
                            <Minus className="h-4 w-4" strokeWidth={3.5} aria-label="もうすこし" />
                          )}
                          {check.label}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm font-medium text-shu-deep">体が映らず、採点できませんでした。</p>
                )}
              </li>
            ))}
          </ol>
        </section>

        <div className="lg:hidden">
          <StampCard history={history} />
        </div>
      </main>
    </div>
  );
}
