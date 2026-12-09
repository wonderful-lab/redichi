import { useEffect, useRef, useState, type RefObject } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

// package.jsonの@mediapipe/tasks-visionと同じ版にする。版がずれるとwasmの読み込みに失敗する
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

export type CameraStatus = 'loading' | 'ready' | 'error';

async function createLandmarker(): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  const create = (delegate: 'GPU' | 'CPU'): Promise<PoseLandmarker> =>
    PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  try {
    return await create('GPU');
  } catch (err) {
    console.warn('GPUで姿勢推定を始められなかったので、CPUで動かします', err);
    return create('CPU');
  }
}

function describeError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError') {
    return 'カメラの使用が許可されませんでした。ブラウザのアドレスバーからカメラを許可して、もう一度はじめてください。';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'カメラが見つかりませんでした。カメラがつながっているか確かめてください。';
  }
  if (name === 'NotReadableError') {
    return 'カメラを使えませんでした。ほかのアプリがカメラを使っていないか確かめてください。';
  }
  const detail = err instanceof Error ? err.message : String(err);
  return `準備に失敗しました。通信の状態を確かめて、もう一度はじめてください。詳細: ${detail}`;
}

export function usePoseCamera(videoRef: RefObject<HTMLVideoElement>) {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const [status, setStatus] = useState<CameraStatus>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let landmarker: PoseLandmarker | undefined;
    let stream: MediaStream | undefined;

    const release = (): void => {
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
      landmarkerRef.current = null;
    };

    const init = async (): Promise<void> => {
      // 片方が失敗しても、もう片方が確保した物を解放できるよう、両方の結果を待つ
      const [model, camera] = await Promise.allSettled([
        createLandmarker(),
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        }),
      ]);
      if (model.status === 'fulfilled') landmarker = model.value;
      if (camera.status === 'fulfilled') stream = camera.value;
      if (cancelled) {
        release();
        return;
      }
      if (camera.status === 'rejected') throw camera.reason;
      if (model.status === 'rejected') throw model.reason;

      const video = videoRef.current;
      if (!video) return;
      video.srcObject = camera.value;
      await video.play();
      if (cancelled) return;
      landmarkerRef.current = model.value;
      setStatus('ready');
    };

    init().catch((err: unknown) => {
      if (cancelled) return;
      console.error('カメラと姿勢推定の準備に失敗しました', err);
      release();
      setError(describeError(err));
      setStatus('error');
    });

    return () => {
      cancelled = true;
      release();
    };
  }, [videoRef]);

  return { landmarkerRef, status, error };
}
