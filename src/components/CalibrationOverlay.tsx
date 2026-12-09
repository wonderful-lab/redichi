import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { CalibrationHint } from '../lib/taiso/session';

interface Props {
  loading: boolean;
  hint: CalibrationHint;
  progress: number;
  canForceStart: boolean;
  onForceStart: () => void;
}

const MESSAGES: Record<CalibrationHint, string> = {
  nobody: 'カメラの前に立ってください',
  frame: '頭から足先まで映るように、うしろへ下がってください',
  stance: '腕を下ろして、まっすぐ立ってください',
  hold: 'そのまま、動かないで',
};

const FORCE_START_DELAY_MS = 8000;
const RING = 2 * Math.PI * 26;

export default function CalibrationOverlay({ loading, hint, progress, canForceStart, onForceStart }: Props) {
  const [waitedLong, setWaitedLong] = useState(false);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => setWaitedLong(true), FORCE_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-center p-4 sm:bottom-6">
      <div
        role="status"
        className="flex max-w-xl animate-rise items-center gap-4 rounded-3xl border-2 border-ink bg-paper px-5 py-4 shadow-[5px_5px_0_0_#1D2840]"
      >
        {loading ? (
          <>
            <Loader2 className="h-10 w-10 flex-shrink-0 animate-spin text-ai" aria-hidden />
            <div>
              <p className="font-display text-xl">じゅんび中</p>
              <p className="text-sm font-medium text-ink-soft">
                カメラを使ってよいか聞かれたら、許可してください。
              </p>
            </div>
          </>
        ) : (
          <>
            <svg viewBox="0 0 60 60" className="h-14 w-14 flex-shrink-0 -rotate-90" aria-hidden>
              <circle cx="30" cy="30" r="26" className="fill-none stroke-paper-deep" strokeWidth="7" />
              <circle
                cx="30"
                cy="30"
                r="26"
                className="fill-none stroke-matsu transition-[stroke-dashoffset] duration-150"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - Math.min(1, progress))}
              />
            </svg>
            <div>
              <p className="text-xs font-bold tracking-widest text-ink-soft">はじめる前に</p>
              <p className="font-display text-lg leading-snug sm:text-xl">{MESSAGES[hint]}</p>
              {waitedLong && canForceStart && (
                <button
                  type="button"
                  onClick={onForceStart}
                  className="mt-2 rounded-full border-2 border-ink px-3 py-1 text-sm font-bold hover:bg-ink hover:text-paper"
                >
                  全身が入らないまま、はじめる
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
