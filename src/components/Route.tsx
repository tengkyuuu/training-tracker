"use client";

import { ASSESSMENTS, DAYS, END, PHASES, START, phaseStyle } from "@/lib/plan";
import { daysBetween } from "@/lib/store";

const W = 1000;
const PAD = 40;
const Y = 110;
const SPAN = daysBetween(START, END);
const x = (d: string) => PAD + (Math.min(Math.max(daysBetween(START, d), 0), SPAN) / SPAN) * (W - PAD * 2);

/** The whole training drawn as one metro line. */
export default function Route({ today }: { today: string }) {
  const segs = PHASES.map((p, i) => {
    const first = DAYS.find((d) => d.phase === p.name)!.date;
    const nextFirst = PHASES[i + 1] ? DAYS.find((d) => d.phase === PHASES[i + 1].name)!.date : END;
    return { color: p.color, x1: i === 0 ? x(START) : x(first), x2: x(nextFirst) };
  });
  const tx = x(today);

  return (
    <svg viewBox={`0 0 ${W} 220`} className="block w-full" role="img" aria-label="Training route with assessment stations">
      <defs>
        <clipPath id="travelled">
          <rect x="0" y="0" width={tx} height="220" />
        </clipPath>
      </defs>

      <g strokeWidth="16" strokeLinecap="round" opacity="0.28">
        {segs.map((s, i) => (
          <line key={i} x1={s.x1} x2={s.x2} y1={Y} y2={Y} stroke={s.color} />
        ))}
      </g>
      <g strokeWidth="16" strokeLinecap="round" clipPath="url(#travelled)">
        {segs.map((s, i) => (
          <line key={i} x1={s.x1} x2={s.x2} y1={Y} y2={Y} stroke={s.color} />
        ))}
      </g>

      {/* termini */}
      <rect x={x(START) - 5} y={Y - 26} width="10" height="52" rx="5" fill="var(--ink)" />
      <rect x={x(END) - 5} y={Y - 26} width="10" height="52" rx="5" fill="var(--ink)" />

      {ASSESSMENTS.map((a, i) => {
        const cx = x(a.start);
        const color = phaseStyle(a.phase).color;
        const above = i % 2 === 0;
        return (
          <g key={a.name}>
            <circle cx={cx} cy={Y} r="22" fill="var(--panel)" stroke={color} strokeWidth="9" />
            <text
              x={cx}
              y={above ? Y - 44 : Y + 72}
              textAnchor="middle"
              fontSize="34"
              fontWeight="700"
              fill="var(--ink)"
            >
              {a.name}
            </text>
          </g>
        );
      })}

      {today >= START && today <= END && (
        <g>
          <circle cx={tx} cy={Y} r="17" fill="var(--ink)" stroke="var(--panel)" strokeWidth="7" />
        </g>
      )}
    </svg>
  );
}
