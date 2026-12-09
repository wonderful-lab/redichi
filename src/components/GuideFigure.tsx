import { useEffect, useRef } from 'react';
import type { JointName } from '../lib/pose/body';
import { figureBody, HEAD_RADIUS, type FigurePose } from '../lib/taiso/figure';

interface Props {
  // 描くたびに呼ぶので、同じ関数を渡し続ける
  getPose: () => FigurePose;
  className?: string;
}

const PARTS: Record<string, JointName[]> = {
  legL: ['lHip', 'lKnee', 'lAnkle'],
  legR: ['rHip', 'rKnee', 'rAnkle'],
  torso: ['lShoulder', 'rShoulder', 'rHip', 'lHip'],
  armL: ['lShoulder', 'lElbow', 'lWrist'],
  armR: ['rShoulder', 'rElbow', 'rWrist'],
};

export default function GuideFigure({ getPose, className }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let raf = 0;
    const draw = (): void => {
      const body = figureBody(getPose());
      // カメラの映像と同じく鏡写しにして、画面の左へ動けば自分も左へ動けばよいようにする
      for (const [part, joints] of Object.entries(PARTS)) {
        const points = joints.map((name) => `${-body[name].x},${body[name].y}`).join(' ');
        svg.querySelector(`[data-part="${part}"]`)?.setAttribute('points', points);
      }
      const head = svg.querySelector('[data-part="head"]');
      head?.setAttribute('cx', String(-body.nose.x));
      head?.setAttribute('cy', String(body.nose.y));
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [getPose]);

  return (
    <svg
      ref={svgRef}
      viewBox="-0.5 -1.2 1 1.28"
      className={className}
      role="img"
      aria-label="お手本の動き"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <line x1="-0.4" y1="0.035" x2="0.4" y2="0.035" className="stroke-paper-deep" strokeWidth="0.02" />
      <polyline data-part="legL" className="stroke-ink" strokeWidth="0.062" />
      <polyline data-part="legR" className="stroke-ink" strokeWidth="0.062" />
      <polygon data-part="torso" className="fill-ink stroke-ink" strokeWidth="0.07" />
      <circle data-part="head" r={HEAD_RADIUS} className="fill-ink" />
      <polyline data-part="armL" className="stroke-shu" strokeWidth="0.052" />
      <polyline data-part="armR" className="stroke-shu" strokeWidth="0.052" />
    </svg>
  );
}
