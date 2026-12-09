import { BONES, JOINT_NAMES, LANDMARK_INDEX, type Landmark } from './body';

const BONE_COLOR = '#F5EEDC';
const OUTLINE_COLOR = '#1D2840';
const VISIBLE = 0.3;

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  landmarks: Landmark[] | undefined,
  jointColor: string
): void {
  const { width, height } = ctx.canvas;
  ctx.drawImage(video, 0, 0, width, height);
  if (!landmarks) return;

  const unit = height / 100;
  const point = (name: (typeof JOINT_NAMES)[number]): Landmark => landmarks[LANDMARK_INDEX[name]];
  const seen = (lm: Landmark): boolean => (lm.visibility ?? 0) >= VISIBLE;

  ctx.lineCap = 'round';
  // 背景の色に埋もれないよう、濃い縁取りの上に明るい線を重ねる
  for (const [color, lineWidth] of [
    [OUTLINE_COLOR, unit * 1.8],
    [BONE_COLOR, unit * 0.9],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (const [from, to] of BONES) {
      const a = point(from);
      const b = point(to);
      if (!seen(a) || !seen(b)) continue;
      ctx.moveTo(a.x * width, a.y * height);
      ctx.lineTo(b.x * width, b.y * height);
    }
    ctx.stroke();
  }

  ctx.fillStyle = jointColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = unit * 0.4;
  for (const name of JOINT_NAMES) {
    const lm = point(name);
    if (!seen(lm)) continue;
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, unit * (name === 'nose' ? 1.6 : 1.1), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
