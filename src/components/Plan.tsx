"use client";

import { useEffect, useRef, useState } from "react";
import { BLOCKS, DAYS_OFF, INK, LIGHT, PHASES, tint, type Phase } from "@/lib/plan";
import { fmt, type State } from "@/lib/store";
import { EASE, gsap, reducedMotion } from "@/lib/motion";
import { ITEM_TOTAL, blockDone, blockNear, blockOn, doneIn, itemsDone } from "@/lib/insights";
import { BlockDetail, span } from "./Today";
import { Bar, Count } from "./ui";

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
  toggle: (id: string) => void;
  setNote: (date: string, v: string) => void;
  jump?: Phase | null;
  openDay?: string | null;
}) {
  const focus = blockNear(today).id;
  const target = openDay ? blockNear(openDay).id : null;
  const [open, setOpen] = useState<string | null>(target ?? blockOn(today)?.id ?? null);
  const focusRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (target) document.getElementById(`block-${target}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      else if (jump) document.getElementById(anchor(jump))?.scrollIntoView({ block: "start", behavior: "smooth" });
      else focusRef.current?.scrollIntoView({ block: "center" });
    }, 80);
    return () => clearTimeout(t);
  }, [jump, target]);

  const done = itemsDone(state);
  const phaseStats = PHASES.map((p) => {
    const blocks = BLOCKS.filter((b) => b.phase === p.name);
    return { ...p, blocks, n: blocks.reduce((a, b) => a + doneIn(b, state), 0), total: blocks.reduce((a, b) => a + b.items.length, 0) };
  });

  return (
    <div className="space-y-9">
      <header className="px-1">
        <h1 className="text-page font-bold leading-[1.05] tracking-[-0.03em]">The line</h1>
        <p className="mt-1.5 text-body font-semibold text-soft">
          <Count id="plan-done" value={done} className="text-ink" /> of {ITEM_TOTAL} done on Accenture&apos;s calendar, Dec 17 to Mar 22
        </p>
        <div className="mt-4">
          <Bar parts={phaseStats.map((p) => ({ color: INK, share: p.total, filled: p.n / p.total, label: p.name }))} />
        </div>
        <ul className="mt-5 flex flex-wrap gap-2">
          {phaseStats.map((p) => (
            <li key={p.name}>
              <a
                href={`#${anchor(p.name)}`}
                className="flex items-center gap-2 rounded-full bg-panel px-3.5 py-1.5 text-note font-bold shadow-[var(--shadow)] transition-transform hover:-translate-y-px active:scale-95"
              >
                {p.name}
                <span className="font-semibold text-soft">
                  {p.n}/{p.total}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {phaseStats.map((p, pi) => (
        <section key={p.name} id={anchor(p.name)} className="scroll-mt-2">
          <div className="sticky top-0 z-10 -mx-4 flex items-baseline justify-between bg-paper/85 px-5 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-7 lg:mx-0 lg:px-1">
            <h2 className="text-head font-bold tracking-[-0.01em]">
              {p.name}
            </h2>
            <span className="text-note font-semibold text-soft">
              {p.n} of {p.total} done
            </span>
          </div>

          <ol className="mt-1">
            {p.blocks.map((b, i) => {
              const dDone = blockDone(b, state);
              const isToday = blockOn(today) === b;
              const missed = b.end < today && !dDone;
              const expanded = open === b.id;
              const last = pi === PHASES.length - 1 && i === p.blocks.length - 1;
              const size = b.assessment ? 22 : 16;
              return (
                <li key={b.id} id={`block-${b.id}`} ref={b.id === focus ? focusRef : undefined} className="relative grid scroll-mt-16 grid-cols-[36px_1fr]">
                  <span
                    aria-hidden
                    className="absolute left-[16px] w-[5px]"
                    style={{
                      top: i === 0 && pi === 0 ? 22 : 0,
                      bottom: last ? "calc(100% - 22px)" : 0,
                      background: b.end < today ? INK : tint(INK, 30),
                    }}
                  />
                  <span
                    aria-hidden
                    className="relative z-[1] mt-[15px] justify-self-center rounded-full transition-colors duration-300"
                    style={{
                      width: size,
                      height: size,
                      background: dDone ? INK : "var(--paper)",
                      border: `${b.assessment ? 5 : 4}px solid ${dDone || b.start <= today ? INK : LIGHT}`,
                      boxShadow: isToday ? "0 0 0 3px var(--paper), 0 0 0 6px var(--signal)" : undefined,
                    }}
                  />
                  <div className="min-w-0 pb-1.5 pl-2">
                    <button
                      onClick={() => setOpen(expanded ? null : b.id)}
                      aria-expanded={expanded}
                      className={`flex w-full items-start gap-3 rounded-[16px] px-3.5 py-3 text-left transition-[background-color,box-shadow] duration-200 ${
                        isToday || expanded ? "bg-panel shadow-[var(--shadow)]" : "hover:bg-panel/70"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 text-note">
                          <span className={isToday ? "font-bold" : "font-semibold text-soft"}>
                            {isToday ? `Now, ${span(b)}` : span(b)}
                          </span>
                          {b.assessment && (
                            <span className="rounded-full px-2 text-tiny font-semibold" style={{ color: INK, background: tint(INK, 14) }}>
                              Assessment
                            </span>
                          )}
                          {missed && <span className="font-bold text-danger">Not finished</span>}
                        </span>
                        <span
                          className={`mt-0.5 block text-lead leading-snug transition-colors ${
                            dDone ? "text-soft line-through decoration-1" : "font-bold"
                          }`}
                        >
                          {b.title}
                        </span>
                      </span>
                      <span className="mt-0.5 shrink-0 text-note font-semibold text-soft">
                        <span className="text-ink">{doneIn(b, state)}</span>/{b.items.length}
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
                        <BlockDetail state={state} block={b} toggle={toggle} setNote={setNote} />
                      </Expand>
                    )}
                    {b.id === "w1" && (
                      <p className={`px-3.5 py-3 text-note text-soft ${DAYS_OFF[today] && today < "2027-01-04" ? "font-semibold text-ink" : ""}`}>
                        {fmt("2026-12-24", { month: "short", day: "numeric" })} to {fmt("2027-01-01", { month: "short", day: "numeric" })}: holidays and vacation
                      </p>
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
