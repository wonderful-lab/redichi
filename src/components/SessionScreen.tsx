import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { usePoseCamera } from '../hooks/usePoseCamera';
import { areLegsVisible, isFullBodyInFrame, isTracked, toBody } from '../lib/pose/body';
import { drawFrame } from '../lib/pose/draw';
import type { Sound } from '../lib/sound';
import type { Exercise } from '../lib/taiso/exercises';
import { Session, type ExerciseResult, type Frame, type SessionEvent } from '../lib/taiso/session';
import CalibrationOverlay from './CalibrationOverlay';
import SessionHud from './SessionHud';

interface Props {
  exercises: Exercise[];
  sound: Sound;
  soundOn: boolean;
  onToggleSound: () => void;
  onDone: (results: ExerciseResult[]) => void;
  onQuit: () => void;
}

// タブを隠している間は描画が止まる。戻った時に、止まっていた時間ぶんの運動を飛ばさない
const MAX_STEP_MS = 100;

const JOINT_COLORS = { waiting: '#F5EEDC', holding: '#2E8B62', running: '#D8412F' };

export default function SessionScreen({ exercises, sound, soundOn, onToggleSound, onDone, onQuit }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [session] = useState(() => new Session(exercises));
  const [view, setView] = useState(() => session.view());
  const { landmarkerRef, status, error } = usePoseCamera(videoRef);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const react = useCallback(
    (events: SessionEvent[]): void => {
      for (const event of events) {
        if (event.type === 'calibrated') sound.ready();
        else if (event.type === 'intro') sound.speak(event.exercise.name);
        else if (event.type === 'beat') sound.beat(event.kind, event.index, event.last);
        else if (event.type === 'check') sound.check();
        else if (event.type === 'done') onDoneRef.current(session.results);
      }
    },
    [session, sound]
  );

  useEffect(() => {
    if (status !== 'ready') return;
    const video = videoRef.current;
    const ctx = canvasRef.current?.getContext('2d');
    const landmarker = landmarkerRef.current;
    if (!video || !ctx || !landmarker) return;

    let raf = 0;
    let last = performance.now();
    let lastVideoTime = -1;
    let lastKey = '';

    const loop = (now: number): void => {
      const events = session.tick(Math.min(now - last, MAX_STEP_MS));
      last = now;

      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        // 端末を回すと映像の縦横が入れ替わるので、毎回合わせる
        if (ctx.canvas.width !== video.videoWidth || ctx.canvas.height !== video.videoHeight) {
          ctx.canvas.width = video.videoWidth;
          ctx.canvas.height = video.videoHeight;
        }
        const landmarks = landmarker.detectForVideo(video, now).landmarks[0];
        const frame: Frame | null =
          landmarks && isTracked(landmarks)
            ? {
                body: toBody(landmarks, video.videoWidth / video.videoHeight),
                inFrame: isFullBodyInFrame(landmarks),
                legsVisible: areLegsVisible(landmarks),
              }
            : null;
        events.push(...session.observe(frame));

        const current = session.view();
        const color =
          current.stage !== 'calibrating'
            ? JOINT_COLORS.running
            : current.hint === 'hold'
              ? JOINT_COLORS.holding
              : JOINT_COLORS.waiting;
        drawFrame(ctx, video, landmarks, color);
      }

      react(events);
      const next = session.view();
      const key = JSON.stringify(next);
      if (key !== lastKey) {
        lastKey = key;
        setView(next);
      }
      if (next.stage !== 'done') raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, session, react, landmarkerRef]);

  useEffect(() => () => sound.silence(), [sound]);

  const getPose = useCallback(() => session.guidePose(), [session]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-ink">
      {/* display: noneにすると再生を止めるブラウザがあるので、見えない大きさで置く */}
      <video ref={videoRef} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" />
      <canvas ref={canvasRef} className="h-full w-full object-contain [transform:scaleX(-1)]" />

      <div className="absolute right-3 top-3 flex gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? '音を消す' : '音を出す'}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink bg-paper shadow-[3px_3px_0_0_#1D2840] hover:bg-white"
        >
          {soundOn ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
        </button>
        <button
          type="button"
          onClick={onQuit}
          aria-label="体操をやめて、はじめの画面に戻る"
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink bg-paper shadow-[3px_3px_0_0_#1D2840] hover:bg-white"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {status === 'error' ? (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div role="alert" className="max-w-md rounded-3xl border-2 border-ink bg-paper p-6 shadow-[6px_6px_0_0_#D8412F]">
            <h2 className="font-display text-2xl text-shu-deep">はじめられませんでした</h2>
            <p className="mt-3 break-words font-medium leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={onQuit}
              className="mt-5 rounded-full bg-ink px-5 py-2 font-bold text-paper hover:bg-ink/85"
            >
              はじめにもどる
            </button>
          </div>
        </div>
      ) : view.stage === 'calibrating' ? (
        <CalibrationOverlay
          loading={status === 'loading'}
          hint={view.hint}
          progress={view.calibration}
          canForceStart={view.canForceStart}
          onForceStart={() => react(session.forceStart())}
        />
      ) : (
        <SessionHud
          view={view}
          exercises={exercises}
          lastResult={session.results[view.results - 1]}
          getPose={getPose}
        />
      )}
    </div>
  );
}
