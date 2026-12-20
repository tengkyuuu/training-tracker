"use client";

import { useEffect, useRef, useState } from "react";
import { DAYS, PHASES, tint } from "@/lib/plan";
import { fmt, type Part, type State } from "@/lib/store";
import { DayDetail } from "./Today";
import { Meter, isDone } from "./ui";

const anchor = (name: string) => `line-${name.replace(/\W+/g, "").toLowerCase()}`;

export default function Plan({
  state,
  today,
  toggle,
  setNote,
}: {
  state: State;
  today: string;
  toggle: (date: string, part: Part) => void;
  setNote: (date: string, v: string) => void;
}) {
  const focus = DAYS.find((d) => d.date >= today)?.date ?? DAYS[DAYS.length - 1].date;
  const [open, setOpen] = useState<string | null>(null);
  const focusRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const t = setTimeout(() => focusRef.current?.scrollIntoView({ block: "center" }), 60);
    return () => clearTimeout(t);
  }, []);

  const done = DAYS.filter((d) => isDone(d, state)).length;

  return (
    <div className="space-y-8">
      <section className="px-1">
        <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em]">The line</h1>
        <p className="mt-1 text-[15px] text-soft">
          {done} of {DAYS.length} stops done, Dec 17 to Mar 22
        </p>
        <div className="mt-3">
          <Meter value={done / DAYS.length} />
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5">
          {PHASES.map((p) => {
            const days = DAYS.filter((d) => d.phase === p.name);
            const n = days.filter((d) => isDone(d, state)).length;
            return (
              <li key={p.name}>
                <a href={`#${anchor(p.name)}`} className="flex items-center gap-2.5 text-[15px]">
                  <span className="h-1.5 w-5 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="flex-1 truncate font-semibold">{p.name}</span>
                  <span className="text-soft">
                    {n}/{days.length}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      {PHASES.map((p, pi) => {
        const days = DAYS.filter((d) => d.phase === p.name);
        const n = days.filter((d) => isDone(d, state)).length;
        return (
          <section key={p.name} id={anchor(p.name)} className="scroll-mt-4">
            <div className="sticky top-0 z-10 -mx-4 flex items-baseline justify-between bg-paper/90 px-5 py-2 backdrop-blur">
              <h2 className="text-lg font-extrabold" style={{ color: p.color }}>
                {p.name}
              </h2>
              <span className="text-sm text-soft">
                {n} of {days.length} done
              </span>
            </div>

            <ol>
              {days.map((d, i) => {
                const dDone = isDone(d, state);
                const isToday = d.date === today;
                const missed = d.date < today && !dDone;
                const expanded = open === d.date;
                const last = pi === PHASES.length - 1 && i === days.length - 1;
                const size = d.assessment ? 22 : 16;
                return (
                  <li
                    key={d.date}
                    ref={d.date === focus ? focusRef : undefined}
                    className="relative grid grid-cols-[36px_1fr]"
                  >
                    {/* track */}
                    <span
                      aria-hidden
                      className="absolute left-[16px] w-[5px]"
                      style={{
                        top: i === 0 && pi === 0 ? 22 : 0,
                        bottom: last ? "calc(100% - 22px)" : 0,
                        background: d.date < today ? p.color : tint(p.color, 35),
                      }}
                    />
                    {/* stop */}
                    <span
                      aria-hidden
                      className="relative z-[1] mt-[14px] justify-self-center rounded-full"
                      style={{
                        width: size,
                        height: size,
                        background: dDone ? p.color : "var(--paper)",
                        border: `${d.assessment ? 5 : 4}px solid ${p.color}`,
                        boxShadow: isToday ? "0 0 0 3px var(--paper), 0 0 0 6px var(--ink)" : undefined,
                      }}
                    />
                    <div className="min-w-0 pb-1 pl-2">
                      <button
                        onClick={() => setOpen(expanded ? null : d.date)}
                        aria-expanded={expanded}
                        className={`w-full rounded-[14px] px-3 py-2.5 text-left transition-colors ${
                          isToday || expanded ? "bg-panel" : "hover:bg-panel/60"
                        }`}
                      >
                        <span className="flex flex-wrap items-center gap-x-2 text-sm">
                          <span className={isToday ? "font-bold" : "text-soft"}>
                            {isToday ? "Today" : fmt(d.date, { weekday: "short", month: "short", day: "numeric" })}
                          </span>
                          {d.assessment && (
                            <span className="font-semibold" style={{ color: p.color }}>
                              Assessment
                            </span>
                          )}
                          {missed && <span className="font-semibold text-[#c2332f]">Not finished</span>}
                        </span>
                        <span
                          className={`mt-0.5 block text-[16px] leading-snug ${
                            dDone ? "text-soft line-through decoration-1" : "font-semibold"
                          }`}
                        >
                          {d.course}
                        </span>
                      </button>
                      {expanded && (
                        <div className="mt-1 pb-3">
                          <DayDetail state={state} day={d} toggle={toggle} setNote={setNote} />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
