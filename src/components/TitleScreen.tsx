import { Play, Ruler, ShieldCheck, Smartphone, Timer, Volume2, VolumeX } from 'lucide-react';
import type { History } from '../lib/history';
import { EXERCISES, exercisesFor, type Mode } from '../lib/taiso/exercises';
import StampCard from './StampCard';

interface Props {
  history: History;
  soundOn: boolean;
  cameraAvailable: boolean;
  onToggleSound: () => void;
  onStart: (mode: Mode) => void;
}

const TIPS = [
  { icon: Ruler, text: '頭から足先まで映るように、カメラから2〜3mはなれて立つ' },
  { icon: Smartphone, text: 'スマートフォンは、立てかけて動かないようにする' },
  { icon: ShieldCheck, text: '映像はこの端末の中だけで調べます。外へは送りません' },
];

export default function TitleScreen({ history, soundOn, cameraAvailable, onToggleSound, onStart }: Props) {
  return (
    <div className="paper-grid relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-28 h-56 w-56 rounded-full bg-shu md:-right-28 md:-top-44 md:h-[26rem] md:w-[26rem] lg:h-[34rem] lg:w-[34rem]"
      />

      <main className="relative mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:py-16">
        <div>
          <p className="inline-block rounded-full bg-ink px-4 py-1 text-sm font-bold tracking-widest text-paper">
            カメラが動きを見て採点
          </p>
          <h1 className="mt-5 font-display text-5xl leading-[1.1] sm:text-7xl">
            ラジオ体操
            <br />
            <span className="text-shu [text-shadow:3px_3px_0_#F5EEDC]">はんこ判定</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg font-medium leading-relaxed">
            カメラの前で体操をすると、{EXERCISES.length}の運動をひとつずつ採点します。終わったら、きょうのはんこを押します。
          </p>

          {cameraAvailable ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onStart('full')}
                className="group flex items-center gap-4 rounded-2xl border-2 border-ink bg-shu px-6 py-4 text-left text-paper shadow-[5px_5px_0_0_#1D2840] transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_0_#1D2840] active:translate-y-0.5 active:shadow-[2px_2px_0_0_#1D2840]"
              >
                <Play className="h-8 w-8 fill-current" aria-hidden />
                <span>
                  <span className="block font-display text-2xl">ぜんぶやる</span>
                  <span className="text-sm font-bold opacity-90">{exercisesFor('full').length}の運動・約3分</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onStart('quick')}
                className="flex items-center gap-4 rounded-2xl border-2 border-ink bg-paper px-6 py-4 text-left shadow-[5px_5px_0_0_#1D2840] transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_0_#1D2840] active:translate-y-0.5 active:shadow-[2px_2px_0_0_#1D2840]"
              >
                <Timer className="h-8 w-8" aria-hidden />
                <span>
                  <span className="block font-display text-2xl">おためし</span>
                  <span className="text-sm font-bold text-ink-soft">
                    {exercisesFor('quick').length}の運動・約1分
                  </span>
                </span>
              </button>
            </div>
          ) : (
            <p role="alert" className="mt-8 rounded-2xl border-2 border-shu bg-white/60 p-4 font-bold text-shu-deep">
              このブラウザではカメラを使えません。HTTPSで開いているか、カメラに対応したブラウザかを確かめてください。
            </p>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            className="mt-5 inline-flex items-center gap-2 rounded-full border-2 border-ink/30 px-4 py-2 text-sm font-bold hover:border-ink"
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
            {soundOn ? '音あり。カウントの音と声で案内します' : '音なし。画面の表示だけで案内します'}
          </button>

          <ul className="mt-8 space-y-3">
            {TIPS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 font-medium">
                <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-ai" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <StampCard history={history} />
      </main>
    </div>
  );
}
