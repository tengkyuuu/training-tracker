"use client";

import { useEffect, useRef, useState } from "react";
import { DAYS, PHASES, tint, type Phase } from "@/lib/plan";
import { fmt, type Part, type State } from "@/lib/store";
import { EASE, gsap, reducedMotion } from "@/lib/motion";
import { DayDetail } from "./Today";
import { Bar, Count, isDone } from "./ui";

const anchor = (name: string) => `line-${name.replace(/\W+/g, "").toLowerCase()}`;

export default function Plan({
  state,
  today,
  toggle,
  setNote,
  jump,
  openDay,
}: {
  state: State;
  today: string;
  toggle: (date: string, part: Part) => void;
  setNote: (date: string, v: string) => void;
  jump?: Phase | null;
  openDay?: string | null;
}) {
  const focus = DAYS.find((d) => d.date >= today)?.date ?? DAYS[DAYS.length - 1].date;
  const [open, setOpen] = useState<string | null>(openDay ?? null);
  const focusRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (openDay) document.getElementById(`day-${openDay}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      else if (jump) document.getElementById(anchor(jump))?.scrollIntoView({ block: "start", behavior: "smooth" });
      else focusRef.current?.scrollIntoView({ block: "center" });
    }, 80);
    return () => clearTimeout(t);
  }, [jump, openDay]);

  const done = DAYS.filter((d) => isDone(d, state)).length;
  const phaseStats = PHASES.map((p) => {
    const days = DAYS.filter((d) => d.phase === p.name);
    return { ...p, days, n: days.filter((d) => isDone(d, state)).length };
  });

  return (
    <div className="space-y-9">
      <header className="px-1">
        <h1 className="text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">The line</h1>
        <p className="mt-1.5 text-[15px] font-semibold text-soft">
          <Count id="plan-done" value={done} className="text-ink" /> of {DAYS.length} stops done, Dec 17 to Mar 22
        </p>
        <div className="mt-4">
          <Bar parts={phaseStats.map((p) => ({ color: p.color, share: p.days.length, filled: p.n / p.days.length, label: p.name }))} />
        </div>
        <ul className="mt-5 flex flex-wrap gap-2">
          {phaseStats.map((p) => (
            <li key={p.name}>
              <a
                href={`#${anchor(p.name)}`}
                className="flex items-center gap-2 rounded-full bg-panel py-1.5 pl-2.5 pr-3 text-[14px] font-bold shadow-[var(--shadow)] transition-transform hover:-translate-y-px active:scale-95"
              >
                <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                {p.name}
                <span className="font-semibold text-soft">
                  {p.n}/{p.days.length}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {phaseStats.map((p, pi) => (
        <section key={p.name} id={anchor(p.name)} className="scroll-mt-2">
          <div className="sticky top-0 z-10 -mx-4 flex items-baseline justify-between bg-paper/85 px-5 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-7 lg:mx-0 lg:px-1">
            <h2 className="flex items-center gap-2.5 text-[19px] font-extrabold tracking-[-0.01em]">
              <span className="h-2 w-5 rounded-full" style={{ background: p.color }} />
              {p.name}
            </h2>
            <span className="text-sm font-semibold text-soft">
              {p.n} of {p.days.length} done
            </span>
          </div>

          <ol className="mt-1">
            {p.days.map((d, i) => {
              const dDone = isDone(d, state);
              const isToday = d.date === today;
              const missed = d.date < today && !dDone;
              const expanded = open === d.date;
              const last = pi === PHASES.length - 1 && i === p.days.length - 1;
              const size = d.assessment ? 22 : 16;
              return (
                <li key={d.date} id={`day-${d.date}`} ref={d.date === focus ? focusRef : undefined} className="relative grid scroll-mt-16 grid-cols-[36px_1fr]">
                  <span
                    aria-hidden
                    className="absolute left-[16px] w-[5px]"
                    style={{
                      top: i === 0 && pi === 0 ? 22 : 0,
                      bottom: last ? "calc(100% - 22px)" : 0,
                      background: d.date < today ? p.color : tint(p.color, 30),
                    }}
                  />
                  <span
                    aria-hidden
                    className="relative z-[1] mt-[15px] justify-self-center rounded-full transition-colors duration-300"
                    style={{
                      width: size,
                      height: size,
                      background: dDone ? p.color : "var(--paper)",
                      border: `${d.assessment ? 5 : 4}px solid ${p.color}`,
                      boxShadow: isToday ? "0 0 0 3px var(--paper), 0 0 0 6px var(--signal)" : undefined,
                    }}
                  />
                  <div className="min-w-0 pb-1.5 pl-2">
                    <button
                      onClick={() => setOpen(expanded ? null : d.date)}
                      aria-expanded={expanded}
                      className={`flex w-full items-start gap-3 rounded-[16px] px-3.5 py-3 text-left transition-[background-color,box-shadow] duration-200 ${
                        isToday || expanded ? "bg-panel shadow-[var(--shadow)]" : "hover:bg-panel/70"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 text-sm">
                          <span className={isToday ? "font-extrabold" : "font-semibold text-soft"}>
                            {isToday ? "Today" : fmt(d.date, { weekday: "short", month: "short", day: "numeric" })}
                          </span>
                          {d.assessment && (
                            <span className="rounded-full px-2 text-[12px] font-bold" style={{ color: p.color, background: tint(p.color, 14) }}>
                              Assessment
                            </span>
                          )}
                          {missed && <span className="font-bold text-danger">Not finished</span>}
                        </span>
                        <span
                          className={`mt-0.5 block text-[16px] leading-snug transition-colors ${
                            dDone ? "text-soft line-through decoration-1" : "font-bold"
                          }`}
                        >
                          {d.course}
                        </span>
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        className={`mt-1 shrink-0 text-faint transition-transform duration-300 ease-out-expo ${expanded ? "rotate-180" : ""}`}
                        aria-hidden
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    {expanded && (
                      <Expand>
                        <DayDetail state={state} day={d} toggle={toggle} setNote={setNote} />
                      </Expand>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Expand({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current || reducedMotion()) return;
    const tw = gsap.from(el.current, { height: 0, opacity: 0, duration: 0.45, ease: EASE, clearProps: "height,opacity" });
    return () => {
      tw.kill();
    };
  }, []);
  return (
    <div ref={el} className="overflow-hidden">
      <div className="pb-3 pt-1.5">{children}</div>
    </div>
  );
}
