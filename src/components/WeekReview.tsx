"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmt, type State, type Sync } from "@/lib/store";
import { START } from "@/lib/plan";
import { mondayOf, weekReview } from "@/lib/review";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import { Count } from "./ui";

const addDays = (k: string, n: number) => {
  const d = new Date(k + "T00:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type Coach = { status: "idle" | "loading" | "done" | "error"; text: string };

/** Week review: the numbers, what went well, what slipped, the focus for next week, and an optional coach note. */
export function WeekReview({ state, today, sync, close, openSync }: { state: State; today: string; sync: Sync; close: () => void; openSync: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const first = mondayOf(START);
  const last = mondayOf(today);
  const [monday, setMonday] = useState(last);
  const r = useMemo(() => weekReview(state, today, monday), [state, today, monday]);
  const [ai, setAi] = useState(false);
  const [coach, setCoach] = useState<Record<string, Coach>>({});
  const note = coach[monday] ?? { status: "idle", text: "" };

  useEffect(() => {
    fetch("/api/review/status")
      .then((res) => (res.ok ? res.json() : { ai: false }))
      .then((j: { ai?: boolean }) => setAi(Boolean(j.ai)))
      .catch(() => setAi(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>(".panel button")?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [close]);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.25 });
      gsap.from(".panel", { y: 32, opacity: 0, duration: 0.45, ease: EASE });
      gsap.from(".rv > *", { y: 12, opacity: 0, duration: 0.5, ease: EASE, stagger: 0.05, delay: 0.08, clearProps: "opacity,transform" });
    },
    { scope: root },
  );

  // switching weeks: the body settles in place. Skipped on open, where the intro
  // stagger already animates this block and two tweens would fight over it.
  const shownWeek = useRef(monday);
  useGSAP(
    () => {
      if (shownWeek.current === monday) return;
      shownWeek.current = monday;
      if (reducedMotion()) return;
      gsap.fromTo(".rv-week", { opacity: 0.2, y: 4 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "opacity,transform" });
    },
    { scope: root, dependencies: [monday] },
  );

  async function ask() {
    if (!sync.code) return;
    setCoach((c) => ({ ...c, [monday]: { status: "loading", text: "" } }));
    try {
      const res = await fetch(`/api/review/${sync.code}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone, monday }),
      });
      const j = (await res.json().catch(() => ({}))) as { note?: string; error?: string };
      if (!res.ok || !j.note) throw new Error(j.error ?? "The coach couldn't write a note right now.");
      setCoach((c) => ({ ...c, [monday]: { status: "done", text: j.note! } }));
    } catch (e) {
      setCoach((c) => ({ ...c, [monday]: { status: "error", text: e instanceof Error ? e.message : "Something went wrong." } }));
    }
  }

  const range = `${fmt(r.from, { month: "short", day: "numeric" })} – ${fmt(r.to, r.from.slice(5, 7) === r.to.slice(5, 7) ? { day: "numeric" } : { month: "short", day: "numeric" })}`;
  const started = r.stops.planned > 0 || r.problems.logged > 0;

  const tiles = [
    { label: "Stops", value: r.stops.done, of: r.stops.planned },
    { label: "Tasks", value: r.tasks.done, of: r.tasks.total },
    { label: "Solved", value: r.problems.solved, of: r.problems.logged || null },
    { label: "Best mock", value: r.mocks.best, suffix: "%" },
  ];

  const lists: { title: string; items: string[]; color: string }[] = [
    { title: "Went well", items: r.wins, color: "var(--ink)" },
    { title: "Slipped", items: r.slips, color: "var(--danger)" },
    { title: r.current ? "Focus next" : "Focus for the next week", items: r.focus, color: "var(--signal)" },
  ];

  return (
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="panel relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-lg overflow-y-auto rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rv">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="review-title" className="text-[22px] font-bold tracking-[-0.02em]">
                Week review
              </h2>
              <div className="mt-1 flex items-center gap-1">
                <button
                  onClick={() => setMonday(addDays(monday, -7))}
                  disabled={monday <= first}
                  aria-label="Previous week"
                  className="-ml-1.5 grid size-7 place-items-center rounded-full text-soft hover:bg-well hover:text-ink disabled:opacity-25"
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </button>
                <span className="min-w-[7.5rem] text-center text-[14px] font-bold tabular-nums text-soft" aria-live="polite">
                  {r.current ? "This week" : range}
                </span>
                <button
                  onClick={() => setMonday(addDays(monday, 7))}
                  disabled={monday >= last}
                  aria-label="Next week"
                  className="grid size-7 place-items-center rounded-full text-soft hover:bg-well hover:text-ink disabled:opacity-25"
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
            <button onClick={close} aria-label="Close" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-soft hover:bg-well hover:text-ink">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="rv-week">
            {!started ? (
              <p className="mt-5 rounded-[18px] pressed p-4 text-[15px] leading-snug text-soft">
                Nothing on the line this week yet. Your first stop is {fmt(START, { weekday: "long", month: "long", day: "numeric" })}.
              </p>
            ) : (
              <>
                <dl className="mt-5 grid grid-cols-4 gap-2">
                  {tiles.map((t) => (
                    <div key={t.label} className="rounded-[18px] pressed px-2 py-3 text-center">
                      <dd className="text-[22px] font-bold leading-none tracking-[-0.02em] tabular-nums">
                        {t.value === null ? (
                          <span className="text-faint">–</span>
                        ) : (
                          <>
                            <Count value={t.value} />
                            {t.suffix}
                            {"of" in t && t.of ? <span className="text-[14px] font-bold text-soft">/{t.of}</span> : null}
                          </>
                        )}
                      </dd>
                      <dt className="mt-1.5 text-[11.5px] font-bold uppercase tracking-[0.04em] text-soft">{t.label}</dt>
                    </div>
                  ))}
                </dl>

                <div className="mt-5 space-y-4">
                  {lists
                    .filter((l) => l.items.length)
                    .map((l) => (
                      <section key={l.title}>
                        <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-soft">{l.title}</h3>
                        <ul className="mt-1.5 space-y-1.5">
                          {l.items.map((it) => (
                            <li key={it} className="flex gap-2.5 text-[15px] leading-snug">
                              <span className="mt-[7px] size-2 shrink-0 rounded-full" style={{ background: l.color }} aria-hidden />
                              {it}
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                </div>
              </>
            )}

            {/* coach note */}
            {started && ai && (
              <section className="mt-5 rounded-[18px] border border-rule p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-bold">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
                    </svg>
                    Coach note
                  </h3>
                  {sync.code && note.status !== "loading" && (
                    <button onClick={ask} className="rounded-full cobalt px-3.5 py-1.5 text-[13px] font-semibold transition-transform active:scale-95">
                      {note.status === "done" ? "Ask again" : "Ask the coach"}
                    </button>
                  )}
                </div>
                {!sync.code ? (
                  <p className="mt-1.5 text-[14px] leading-snug text-soft">
                    The AI coach reads your synced progress.{" "}
                    <button onClick={openSync} className="font-bold text-ink underline underline-offset-2">
                      Turn on sync
                    </button>{" "}
                    to ask for a note on your week.
                  </p>
                ) : note.status === "loading" ? (
                  <div className="mt-3 space-y-2" aria-label="Writing a note" role="status">
                    {[92, 100, 70].map((w) => (
                      <div key={w} className="h-3 animate-pulse rounded-full bg-well" style={{ width: `${w}%` }} />
                    ))}
                  </div>
                ) : note.status === "done" ? (
                  <p className="mt-2 text-[15px] leading-relaxed">{note.text}</p>
                ) : note.status === "error" ? (
                  <p className="mt-1.5 text-[14px] font-semibold text-danger">{note.text}</p>
                ) : (
                  <p className="mt-1.5 text-[14px] leading-snug text-soft">A few sentences on this week from an AI coach, based only on the numbers above.</p>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
