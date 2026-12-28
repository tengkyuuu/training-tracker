"use client";

import { useRef, useState } from "react";
import { ASSESSMENTS, DAYS, END, PHASES, SIGNAL, START } from "@/lib/plan";
import { daysBetween, fmt, type State } from "@/lib/store";
import { DUR, EASE, EASE_IO, burst, gsap, introSeen, markIntro, reducedMotion, useGSAP } from "@/lib/motion";
import { isDone, partsOf } from "./ui";

/* ---------- geometry: one bent line, sampled once so the stops sit exactly on it ---------- */

const W = 1000;
const H = 198;
const PAD = 30;
const HI = 84; // the upper track
const LO = 130; // the lower track
const SPAN = daysBetween(START, END);
const x = (d: string) => PAD + (Math.min(Math.max(daysBetween(START, d), 0), SPAN) / SPAN) * (W - PAD * 2);

type Pt = [number, number];

/** 45 degree bends in the gaps between stations; consecutive stations sit on opposite tracks. */
const POINTS: Pt[] = (() => {
  const corners: Pt[] = [[x(START), HI]];
  ASSESSMENTS.slice(1).forEach((a, i) => {
    const from = i % 2 ? LO : HI;
    const to = i % 2 ? HI : LO;
    const mid = (x(ASSESSMENTS[i].end) + x(a.start)) / 2;
    const run = Math.abs(to - from) / 2;
    corners.push([mid - run, from], [mid + run, to]);
  });
  corners.push([x(END), corners[corners.length - 1][1]]);

  const R = 16;
  return corners.flatMap((c, i): Pt[] => {
    if (i === 0 || i === corners.length - 1) return [c];
    const toward = (p: Pt): Pt => {
      const len = Math.hypot(p[0] - c[0], p[1] - c[1]);
      return [c[0] + ((p[0] - c[0]) / len) * R, c[1] + ((p[1] - c[1]) / len) * R];
    };
    const a = toward(corners[i - 1]);
    const b = toward(corners[i + 1]);
    return Array.from({ length: 11 }, (_, k): Pt => {
      const t = k / 10;
      const q = (n: 0 | 1) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * c[n] + t ** 2 * b[n];
      return [q(0), q(1)];
    });
  });
})();

const yAt = (u: number) => {
  const i = Math.max(1, POINTS.findIndex((p) => p[0] >= u));
  const [a, b] = [POINTS[i - 1], POINTS[i]];
  return a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
};

const slice = (from: number, to: number) =>
  "M" + [[from, yAt(from)], ...POINTS.filter((p) => p[0] > from && p[0] < to), [to, yAt(to)]].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");

const STOPS = DAYS.map((d) => ({ day: d, x: x(d.date), y: yAt(x(d.date)) }));

const PHASE_PATH = Object.fromEntries(
  PHASES.map((p, i) => {
    const first = (n: number) => x(DAYS.find((d) => d.phase === PHASES[n].name)!.date);
    return [p.name, slice(i ? first(i) : x(START), PHASES[i + 1] ? first(i + 1) : x(END))];
  }),
);

/** Tones of ink on paper. Cobalt is kept for the one thing that is "now". */
const tone = (pct: number) => `color-mix(in srgb, var(--ink) ${pct}%, var(--paper))`;

const inDays = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? `in ${n} days` : `${-n} days ago`);

const CARD = 264;

/**
 * The whole training as a transit map in ink. The travelled part is solid, exams are interchange
 * capsules as long as their exam window, and the cobalt marker is where you are.
 *
 * Move along the line (mouse, tap or arrow keys) to read any day; click, tap again or Enter opens it.
 * Phones get the same map at a readable size, scrolled to today.
 */
export default function Route({ today, state, goDay }: { today: string; state: State; goDay: (date: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const [sel, setSel] = useState<{ i: number; left: number; top: number; pinned: boolean } | null>(null);

  const todayDay = DAYS.find((d) => d.date === today);
  const next = DAYS.find((d) => d.date > today);
  const departed = !!todayDay && !!next && isDone(todayDay, state);
  const riding = today >= START && today <= END;
  const tx = x(departed ? next!.date : today);
  const ty = yAt(tx);
  const nextStation = ASSESSMENTS.find((a) => a.end >= today);

  /* ---------- exploring ---------- */

  const select = (i: number, pinned: boolean) => {
    const scale = map.current!.clientWidth / W;
    const width = root.current!.clientWidth;
    const card = Math.min(CARD, width);
    const px = STOPS[i].x * scale - scroller.current!.scrollLeft;
    setSel({ i, pinned, left: Math.min(Math.max(px - card / 2, 0), width - card), top: STOPS[i].y * scale + 24 });
  };

  const nearest = (clientX: number) => {
    const box = map.current!.getBoundingClientRect();
    const u = ((clientX - box.left) / box.width) * W;
    return STOPS.reduce((best, s, i) => (Math.abs(s.x - u) < Math.abs(STOPS[best].x - u) ? i : best), 0);
  };

  const home = Math.max(0, DAYS.findIndex((d) => d.date >= today));

  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = sel?.i ?? home;
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: STOPS.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      const i = Math.min(Math.max(to, 0), STOPS.length - 1);
      const el = scroller.current!;
      el.scrollLeft = (STOPS[i].x / W) * map.current!.clientWidth - el.clientWidth / 2;
      select(i, true);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goDay(STOPS[at].day.date);
    } else if (e.key === "Escape") setSel(null);
  };

  const onClick = (e: React.MouseEvent) => {
    const i = nearest(e.clientX);
    if (touch.current && sel?.i !== i) select(i, true);
    else goDay(STOPS[i].day.date);
  };

  /* ---------- motion ---------- */

  const ride = (from: number, to: number, vars: gsap.TweenVars) => {
    const marker = root.current!.querySelector<HTMLElement>(".marker")!;
    const line = root.current!.querySelector(".travelled")!;
    const scale = map.current!.clientWidth / W;
    const pos = { u: from };
    const draw = () => {
      line.setAttribute("d", slice(x(START), Math.max(pos.u, x(START) + 0.1)));
      gsap.set(marker, { x: (pos.u - to) * scale, y: (yAt(pos.u) - yAt(to)) * scale });
    };
    draw();
    return gsap.to(pos, { u: to, onUpdate: draw, ...vars });
  };

  useGSAP(
    () => {
      const el = scroller.current!;
      const left = (tx / W) * map.current!.clientWidth - el.clientWidth * 0.3;
      // a nudge this small would only crop the start label
      el.scrollLeft = left < 90 ? 0 : left;
      if (reducedMotion() || introSeen("route")) return;
      gsap.fromTo(".station", { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: DUR.slow, stagger: 0.07, delay: 0.15, ease: EASE });
      ride(x(START), tx, { duration: DUR.hero, ease: EASE, onComplete: () => markIntro("route") });
    },
    { scope: root },
  );

  // today's stop is finished: the marker rides on to the next one
  const prevDeparted = useRef(departed);
  useGSAP(
    () => {
      if (prevDeparted.current === departed) return;
      prevDeparted.current = departed;
      if (reducedMotion() || !next) return;
      const marker = root.current!.querySelector(".marker");
      const [a, b] = departed ? [today, next.date] : [next.date, today];
      ride(x(a), x(b), { duration: 0.8, ease: EASE_IO, onComplete: () => departed && burst(marker, ["var(--ink)", SIGNAL]) });
    },
    { dependencies: [departed], scope: root },
  );

  const picked = sel && STOPS[sel.i];
  const parts = picked ? partsOf(picked.day) : [];
  const checks = picked ? (state.checks[picked.day.date] ?? {}) : {};
  const doneParts = parts.filter((p) => checks[p]).length;
  const labelBelow = ty < (HI + LO) / 2;

  return (
    <div
      ref={root}
      className="@container relative"
      onPointerLeave={() => !touch.current && setSel(null)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSel(null)}
    >
      <div
        ref={scroller}
        onScroll={(e) => {
          e.currentTarget.dataset.scrolled = String(e.currentTarget.scrollLeft > 8);
          if (touch.current) setSel(null);
        }}
        className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [--fade:0px] data-[scrolled=true]:[--fade:24px] @max-[600px]:[mask-image:linear-gradient(90deg,transparent,#000_var(--fade),#000_calc(100%-14px),transparent)]"
      >
        <div ref={map} className="relative w-[840px] @min-[600px]:w-full">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden>
            <g fill="none" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
              <path d={slice(x(START), x(END))} stroke={tone(17)} />
              {picked && <path d={PHASE_PATH[picked.day.phase]} stroke={tone(32)} strokeLinecap="butt" />}
              <path className="travelled" d={slice(x(START), Math.max(tx, x(START) + 0.1))} stroke="var(--ink)" />
            </g>

            {ASSESSMENTS.map((a, i) => {
              const x1 = x(a.start);
              const x2 = x(a.end);
              const cx = (x1 + x2) / 2;
              const y = yAt(x1);
              const above = i % 2 === 0;
              const passed = today > a.end;
              const at = today >= a.start && !passed;
              const isNext = a === nextStation;
              const sub = at ? "Exam window open" : passed ? "Passed" : `${fmt(a.start, { month: "short", day: "numeric" })}, ${inDays(daysBetween(today, a.start))}`;
              return (
                <g key={a.name} className="station">
                  <rect
                    x={x1 - 15}
                    y={y - 15}
                    width={x2 - x1 + 30}
                    height="30"
                    rx="15"
                    fill={passed ? "var(--ink)" : "var(--paper)"}
                    stroke={at ? "var(--accent)" : isNext || passed ? "var(--ink)" : tone(48)}
                    strokeWidth={isNext ? 5 : 3.5}
                  />
                  <g textAnchor="middle">
                    <text
                      x={cx}
                      y={above ? y - 49 : y + 43}
                      className="text-[21px] @min-[600px]:@max-[840px]:text-[25px]"
                      fontWeight="700"
                      letterSpacing="-0.5"
                      fill={isNext ? "var(--ink)" : "var(--soft)"}
                    >
                      {a.name}
                    </text>
                    <text x={cx} y={above ? y - 27 : y + 64} className="text-[16.5px] @min-[600px]:@max-[840px]:text-[18px]" fontWeight="500" fill="var(--soft)">
                      {sub}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* every day is a stop: solid when done, hollow when passed and unfinished */}
            {STOPS.map(({ day, x: cx, y }) => {
              const done = isDone(day, state);
              const past = day.date < today;
              const missed = past && !done;
              const inStation = ASSESSMENTS.find((a) => day.date >= a.start && day.date <= a.end);
              const onInk = inStation ? today > inStation.end : cx <= tx;
              const color = onInk ? "var(--paper)" : done ? "var(--ink)" : tone(50);
              return <circle key={day.date} cx={cx} cy={y} r={missed ? 2.7 : done ? 3.6 : 2.4} fill={missed ? "none" : color} stroke={missed ? color : "none"} strokeWidth="1.5" />;
            })}

            <g className="text-[16.5px] @min-[600px]:@max-[840px]:text-[18px]" fontWeight="500" fill="var(--soft)">
              <text x={x(START) - 6} y={HI - 20}>
                {fmt(START, { month: "short", day: "numeric" })}
              </text>
              {tx < 880 && (
                <text x={x(END) + 6} y={yAt(x(END)) - 20} textAnchor="end">
                  Finish
                </text>
              )}
              {riding && (
                <text x={tx} y={labelBelow ? ty + 35 : ty - 25} textAnchor="middle" fontWeight="700" fill="var(--accent-ink)">
                  {departed ? "Next" : "Today"}
                </text>
              )}
            </g>

            {picked && (
              <circle
                className="transition-transform duration-200 ease-out-expo"
                r="10"
                fill="var(--paper)"
                stroke="var(--ink)"
                strokeWidth="4"
                style={{ transform: `translate(${picked.x}px, ${picked.y}px)` }}
              />
            )}
          </svg>

          {/* you are here (HTML layer, compositor-animated) */}
          <span
            aria-hidden
            className="marker pointer-events-none absolute -ml-[11px] -mt-[11px] size-[22px]"
            style={{ left: `${(tx / W) * 100}%`, top: `${(ty / H) * 100}%` }}
          >
            <span className="halo absolute inset-0 rounded-full bg-signal" />
            <span className="absolute inset-0 rounded-full border-4 border-paper bg-accent" />
          </span>

          <div
            role="slider"
            tabIndex={0}
            aria-label="Explore the training line. Arrow keys move between days, Enter opens one"
            aria-valuemin={1}
            aria-valuemax={STOPS.length}
            aria-valuenow={(sel?.i ?? home) + 1}
            aria-valuetext={`${fmt(STOPS[sel?.i ?? home].day.date, { weekday: "long", month: "long", day: "numeric" })}: ${STOPS[sel?.i ?? home].day.course}`}
            className="absolute inset-0 cursor-pointer rounded-[18px]"
            onPointerDown={(e) => {
              touch.current = e.pointerType !== "mouse";
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              touch.current = false;
              const i = nearest(e.clientX);
              if (i !== sel?.i || sel.pinned) select(i, false);
            }}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && select(home, true)}
            onKeyDown={onKeyDown}
            onClick={onClick}
          />
        </div>
      </div>

      {sel && picked && (
        <button
          tabIndex={-1}
          onClick={() => goDay(picked.day.date)}
          className={`absolute z-20 rounded-[18px] bg-panel p-4 text-left shadow-[var(--shadow-lift),inset_0_0_0_1px_var(--rule)] transition-[left,top] duration-200 ease-out-expo ${sel.pinned ? "" : "pointer-events-none"}`}
          style={{ left: sel.left, top: sel.top, width: `min(${CARD}px, 100%)` }}
        >
          <span className="flex justify-between gap-3 text-meta font-medium text-soft">
            <span>{fmt(picked.day.date, { weekday: "short", month: "short", day: "numeric" })}</span>
            <span>{picked.day.assessment ? "Exam" : picked.day.phase}</span>
          </span>
          <span className="mt-1 line-clamp-2 text-body font-bold leading-snug">{picked.day.course}</span>
          <span className="mt-3 flex gap-1" aria-hidden>
            {parts.map((p) => (
              <span key={p} className={`h-1 flex-1 rounded-full ${checks[p] ? "bg-ink" : "bg-rule"}`} />
            ))}
          </span>
          <span className="mt-2 flex justify-between gap-3 text-meta font-medium text-soft">
            <span>{doneParts === parts.length ? "Done" : `${doneParts} of ${parts.length} done`}</span>
            <span className="text-accent-ink">Open day</span>
          </span>
        </button>
      )}
    </div>
  );
}
