"use client";

import { useId, useRef } from "react";
import { ASSESSMENTS, DAYS, END, ON_COLOR, PHASES, SIGNAL, START, phaseStyle, type Phase } from "@/lib/plan";
import { daysBetween, fmt, type State } from "@/lib/store";
import { DUR, EASE, EASE_IO, burst, gsap, introSeen, markIntro, reducedMotion, useGSAP } from "@/lib/motion";
import { isDone } from "./ui";

const W = 1000;
const PAD = 44;
const SPAN = daysBetween(START, END);
const x = (d: string) => PAD + (Math.min(Math.max(daysBetween(START, d), 0), SPAN) / SPAN) * (W - PAD * 2);
const TRAIN_MIN = x(START) + 34; // never park the train on top of the terminus
const TRAIN_W = 52;

/** Geometry per size: the full line on wide screens, a window around today on phones. */
const SIZES = {
  wide: { H: 250, Y: 118, stroke: 16, name: 32, sub: 22, nameUp: 52, subUp: 84, nameDown: 80, subDown: 110, r: 22, ring: 9, view: 1000 },
  compact: { H: 196, Y: 92, stroke: 14, name: 25, sub: 18, nameUp: 40, subUp: 64, nameDown: 64, subDown: 86, r: 17, ring: 7, view: 560 },
};

/**
 * The whole training as one metro line. The train arrives at where you are (once per visit);
 * when today's stop is complete it hops on to the next one. Stations open the Line view.
 *
 * Rendering: the line is static SVG that only repaints when progress changes. The train and its
 * halo live in an HTML layer above it, so moving and pulsing them is compositor-only.
 */
export default function Route({
  today,
  state,
  onStation,
  compact = false,
}: {
  today: string;
  state: State;
  onStation?: (phase: Phase) => void;
  compact?: boolean;
}) {
  const S = compact ? SIZES.compact : SIZES.wide;
  const { H, Y } = S;
  const root = useRef<HTMLDivElement>(null);
  const clip = useId().replace(/:/g, "");
  const introKey = `route-${compact ? "c" : "w"}`;

  const segs = PHASES.map((p, i) => {
    const first = DAYS.find((d) => d.phase === p.name)!.date;
    const nextFirst = PHASES[i + 1] ? DAYS.find((d) => d.phase === PHASES[i + 1].name)!.date : END;
    return { color: p.color, x1: i === 0 ? x(START) : x(first), x2: x(nextFirst) };
  });

  const todayDay = DAYS.find((d) => d.date === today);
  const next = DAYS.find((d) => d.date > today);
  const departed = !!todayDay && !!next && isDone(todayDay, state);
  const here = today > END ? END : today < START ? START : departed ? next!.date : today;
  const tx = Math.max(x(here), TRAIN_MIN);
  const travelled = today < START ? x(START) : x(today > END ? END : today);

  // phone window: a little behind the train, then forward through the next stations
  const vx = compact ? Math.min(Math.max(tx - 90, 0), W - S.view) : 0;
  const pct = (u: number) => ((u - vx) / S.view) * 100;

  // keep station labels inside the visible window: pin them to an edge instead of clipping
  const EDGE = 6;
  const halfWidth = (name: string, sub: string) => Math.max(name.length * S.name, sub.length * S.sub) * 0.29;
  const side = (cx: number, name: string, sub: string) =>
    cx + halfWidth(name, sub) > vx + S.view - EDGE ? "end" : cx - halfWidth(name, sub) < vx + EDGE ? "start" : "middle";
  const labelX = (cx: number, name: string, sub: string) => {
    const s = side(cx, name, sub);
    return s === "end" ? vx + S.view - EDGE : s === "start" ? vx + EDGE : cx;
  };

  const prevDeparted = useRef(departed);
  const unitsToPx = (u: number) => (u / S.view) * (root.current?.clientWidth ?? 0);

  // arrival: the train glides out to where you are, once per visit
  useGSAP(
    () => {
      const el = root.current!;
      if (reducedMotion() || introSeen(introKey) || el.offsetParent === null) return;
      const tl = gsap.timeline({ defaults: { ease: EASE }, onComplete: () => markIntro(introKey) });
      tl.fromTo(".travel", { attr: { width: x(START) } }, { attr: { width: travelled }, duration: DUR.hero }, 0)
        .fromTo(".train", { x: unitsToPx(TRAIN_MIN - tx) }, { x: 0, duration: DUR.hero }, 0)
        .fromTo(".stations", { opacity: 0 }, { opacity: 1, duration: DUR.slow, ease: "power1.out" }, 0.15)
        .fromTo(".stops", { opacity: 0 }, { opacity: 1, duration: DUR.slow, ease: "power1.out" }, 0.3);
    },
    { scope: root },
  );

  // departure: today's stop lights up and the train hops to the next stop
  useGSAP(
    () => {
      if (prevDeparted.current === departed) return;
      prevDeparted.current = departed;
      if (reducedMotion() || root.current!.offsetParent === null) return;
      const train = root.current!.querySelector(".train");
      const body = root.current!.querySelector(".train-body");
      const fromTx = departed ? Math.max(x(today), TRAIN_MIN) : Math.max(x(next?.date ?? today), TRAIN_MIN);
      const tl = gsap.timeline();
      if (departed) {
        const lit = root.current!.querySelector(`[data-stop="${today}"]`);
        tl.fromTo(lit, { scale: 0.2 }, { scale: 1, duration: DUR.slow, transformOrigin: "50% 50%", ease: "elastic.out(1, 0.5)" }, 0);
      }
      tl.fromTo(train, { x: unitsToPx(fromTx - tx) }, { x: 0, duration: 0.7, ease: EASE_IO }, departed ? 0.15 : 0);
      if (departed) {
        tl.to(body, { y: -unitsToPx(compact ? 22 : 30), duration: 0.35, ease: "power2.out" }, 0.15)
          .to(body, { y: 0, duration: 0.45, ease: "bounce.out" }, 0.5)
          .add(() => burst(body, [phaseStyle(todayDay!.phase).color, SIGNAL]), 0.85);
      }
    },
    { dependencies: [departed], scope: root },
  );

  return (
    <div ref={root} className={`relative ${compact ? "overflow-hidden" : ""}`}>
      <svg viewBox={`${vx} 0 ${S.view} ${H}`} className="block w-full overflow-visible" role="group" aria-label="Training route with assessment stations">
        <defs>
          <clipPath id={clip}>
            <rect className="travel" x="0" y="0" width={travelled} height={H} />
          </clipPath>
        </defs>

        <g strokeWidth={S.stroke} strokeLinecap="round">
          {segs.map((s, i) => (
            <line key={i} x1={s.x1} x2={s.x2} y1={Y} y2={Y} stroke={`color-mix(in srgb, ${s.color} 22%, var(--paper))`} />
          ))}
        </g>
        <g strokeWidth={S.stroke} strokeLinecap="round" clipPath={`url(#${clip})`}>
          {segs.map((s, i) => (
            <line key={i} x1={s.x1} x2={s.x2} y1={Y} y2={Y} stroke={s.color} />
          ))}
        </g>

        {/* every day is a stop: lit when done, hollow when passed and unfinished */}
        <g className="stops">
          {DAYS.filter((d) => !d.assessment).map((d) => {
            const done = isDone(d, state);
            const missed = !done && d.date < today;
            return (
              <circle
                key={d.date}
                data-stop={d.date}
                cx={x(d.date)}
                cy={Y}
                r={done ? 4.4 : 3.2}
                fill={done ? ON_COLOR : missed ? "none" : `color-mix(in srgb, ${ON_COLOR} 50%, transparent)`}
                stroke={missed ? ON_COLOR : "none"}
                strokeWidth={missed ? 1.8 : 0}
              />
            );
          })}
        </g>

        <rect x={x(START) - 5} y={Y - 26} width="10" height="52" rx="5" fill="var(--ink)" />
        <rect x={x(END) - 5} y={Y - 26} width="10" height="52" rx="5" fill="var(--ink)" />

        <g className="stations">
          {ASSESSMENTS.map((a, i) => {
            const cx = x(a.start);
            const color = phaseStyle(a.phase).color;
            const above = i % 2 === 0;
            const away = daysBetween(today, a.start);
            const passed = today > a.end;
            const at = today >= a.start && !passed;
            const sub = at
              ? "Today"
              : passed
                ? "Passed"
                : `${fmt(a.start, { month: "short", day: "numeric" })}, ${away === 1 ? "tomorrow" : `in ${away} days`}`;
            return (
              <g
                key={a.name}
                role="button"
                tabIndex={0}
                aria-label={`${a.name} assessment, ${sub}. Open on the line`}
                onClick={() => onStation?.(a.phase)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onStation?.(a.phase))}
                className="group cursor-pointer outline-none"
              >
                <circle
                  className="transition-transform duration-300 ease-out-expo [transform-box:fill-box] [transform-origin:center] group-hover:scale-110 group-focus-visible:scale-110"
                  cx={cx}
                  cy={Y}
                  r={S.r}
                  fill={passed ? color : "var(--panel)"}
                  stroke={color}
                  strokeWidth={S.ring}
                />
                <g textAnchor={side(cx, a.name, sub)} visibility={cx < vx || cx > vx + S.view ? "hidden" : undefined}>
                  <text x={labelX(cx, a.name, sub)} y={above ? Y - S.nameUp : Y + S.nameDown} fontSize={S.name} fontWeight="700" fill="var(--ink)" letterSpacing="-0.3">
                    {a.name}
                  </text>
                  <text x={labelX(cx, a.name, sub)} y={above ? Y - S.subUp : Y + S.subDown} fontSize={S.sub} fontWeight="600" fill={at ? color : "var(--soft)"}>
                    {sub}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* the train: you are here (HTML layer, compositor-animated) */}
      <div
        className="train pointer-events-none absolute will-change-transform"
        style={{ left: `${pct(tx)}%`, top: `${(Y / H) * 100}%`, width: `${(TRAIN_W / S.view) * 100}%`, translate: "-50% -50%" }}
        aria-label="You are here"
        role="img"
      >
        <span
          className="halo absolute left-1/2 top-1/2 aspect-square w-[120%] rounded-full"
          style={{ background: SIGNAL, translate: "-50% -50%" }}
        />
        <svg className="train-body relative block w-full will-change-transform" viewBox="0 0 52 34" aria-hidden>
          <rect x="2.5" y="2.5" width="47" height="29" rx="10" fill="var(--accent)" stroke="var(--paper)" strokeWidth="5" paintOrder="stroke" />
          <rect x="10" y="9" width="22" height="10" rx="3" fill="var(--paper)" opacity="0.9" />
          <circle cx="41" cy="20" r="4.5" fill="var(--lamp)" />
        </svg>
      </div>
    </div>
  );
}
