import { useId } from 'react';
import type { Grade } from '../lib/taiso/judge';

interface Props {
  grade: Grade;
  size?: number;
  animate?: boolean;
}

const PETALS = 12;
const PETAL_RING = 46;

// 花丸のふちどり。円周を等分して、半円の花びらでつなぐ
function flowerPath(): string {
  const point = (i: number): string => {
    const angle = (i / PETALS) * Math.PI * 2;
    return `${(PETAL_RING * Math.cos(angle)).toFixed(2)} ${(PETAL_RING * Math.sin(angle)).toFixed(2)}`;
  };
  const radius = (PETAL_RING * Math.sin(Math.PI / PETALS)).toFixed(2);
  let d = `M ${point(0)}`;
  for (let i = 1; i <= PETALS; i += 1) d += ` A ${radius} ${radius} 0 0 1 ${point(i)}`;
  return `${d} Z`;
}

const FLOWER = flowerPath();

function fontSize(line: string, lines: number): number {
  if (line.length >= 5 || lines >= 3) return 14;
  return 19;
}

export default function Stamp({ grade, size = 160, animate = false }: Props) {
  const filterId = `ink-${useId().replace(/:/g, '')}`;
  const lineHeight = grade.lines.length >= 3 ? 17 : 21;
  const top = -((grade.lines.length - 1) * lineHeight) / 2;

  return (
    <svg
      viewBox="-60 -60 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`はんこ ${grade.label}`}
      className={animate ? 'animate-stamp' : undefined}
    >
      <defs>
        {/* 朱肉のかすれ。ノイズの濃い所だけインクを抜く */}
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.7"
            result="holes"
          />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </defs>
      <g transform="rotate(-9)" filter={`url(#${filterId})`} className="fill-none stroke-shu">
        {grade.key === 'hanamaru' ? (
          <path d={FLOWER} strokeWidth="4" strokeLinejoin="round" />
        ) : (
          <circle r="52" strokeWidth="5" />
        )}
        <circle r={grade.key === 'hanamaru' ? 41 : 45} strokeWidth="1.5" />
        {grade.lines.map((line, i) => (
          <text
            key={line}
            y={top + i * lineHeight}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={fontSize(line, grade.lines.length)}
            className="fill-shu stroke-none font-sans font-black"
          >
            {line}
          </text>
        ))}
      </g>
    </svg>
  );
}
