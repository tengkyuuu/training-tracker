"use client";

import { ASSIGNMENT, assignmentProgress, type AssignmentProgress } from "@/lib/assignment";
import { PROBLEMS_COLOR, track } from "@/lib/plan";
import { fmt, type State } from "@/lib/store";
import { Check, Heading } from "./ui";

const RED = PROBLEMS_COLOR;
const by = fmt(ASSIGNMENT.by, { month: "short", day: "numeric" });

function Bar({ value }: { value: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full" style={{ background: track(RED) }}>
      <span
        className="block h-full origin-left rounded-full transition-transform duration-700 ease-out-expo"
        style={{ background: RED, transform: `scaleX(${value})` }}
      />
    </span>
  );
}

function status(a: AssignmentProgress) {
  if (!a.left) return "All done, nice work";
  if (a.daysLeft < 0) return `${a.left} left, was due ${by}`;
  if (a.daysLeft === 0) return `${a.left} left, due today`;
  return `${a.perDay} a day finishes it by ${by}`;
}

const External = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8 16L17 7M9 7h8v8" />
  </svg>
);

/** The full checklist, on Problems. Ticking a problem also logs it. */
export function AssignmentCard({ state, today, toggle }: { state: State; today: string; toggle: (set: string, task: string) => void }) {
  const a = assignmentProgress(state, today);
  return (
    <section aria-label="CodingBat assignment">
      <Heading aside={`${a.done} of ${a.total}, due ${by}`}>CodingBat assignment</Heading>
      <div className="sheet px-5 py-5">
        <Bar value={a.done / a.total} />
        <p className={`mt-2.5 text-[14px] font-semibold ${a.left && a.daysLeft < 0 ? "text-danger" : "text-soft"}`}>
          {status(a)}. Ticking one logs it as solved, so it counts toward your 40 too.
        </p>
        <div className="mt-3 divide-y divide-rule">
          {a.sets.map((s) => (
            <details key={s.name} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-4 py-3.5">
                <span className="w-24 shrink-0">
                  <span className="block font-bold leading-tight">{s.name}</span>
                  <span className="text-[13px] font-medium text-soft">{s.pick ? `Any ${s.need}` : `All ${s.need}`}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <Bar value={s.done / s.need} />
                </span>
                <span className="shrink-0 text-[14px] font-semibold text-soft">
                  <span className="text-ink">{s.done}</span>/{s.need}
                </span>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="shrink-0 text-soft transition-transform duration-300 group-open:rotate-180" aria-hidden>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <ul className="grid gap-x-6 pb-3 sm:grid-cols-2">
                {s.tasks.map((t) => {
                  const on = s.solved.has(t.name);
                  return (
                    <li key={t.name} className="flex min-w-0 items-center gap-3 py-1.5">
                      <Check on={on} onClick={() => toggle(s.name, t.name)} color={RED} label={`${s.name} ${t.name}, solved`} size={26} />
                      <a
                        href={t.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex min-h-9 min-w-0 flex-1 items-center justify-between gap-2 text-[15px] font-medium hover:text-accent-ink ${on ? "text-soft" : ""}`}
                      >
                        <span className="truncate">{t.name}</span>
                        <span className="shrink-0 text-soft">
                          <External />
                        </span>
                        <span className="sr-only">, opens CodingBat</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The short version, on Today: where you are and the next problem. Hidden once finished. */
export function AssignmentToday({ state, today, open }: { state: State; today: string; open: () => void }) {
  const a = assignmentProgress(state, today);
  if (!a.next) return null;
  return (
    <section aria-label="CodingBat assignment" className="sheet p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-bold tracking-[-0.025em]">CodingBat assignment</h2>
        <span className="shrink-0 text-[14px] font-semibold text-soft">
          <span className="text-ink">{a.done}</span>/{a.total}
        </span>
      </div>
      <div className="mt-3">
        <Bar value={a.done / a.total} />
      </div>
      <p className={`mt-2.5 text-[14px] font-medium ${a.daysLeft < 0 ? "text-danger" : "text-soft"}`}>{status(a)}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={a.next.task.url}
          target="_blank"
          rel="noreferrer"
          className="raised flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-semibold text-accent-ink active:scale-[0.97]"
        >
          {a.next.set}: {a.next.task.name}
          <External />
          <span className="sr-only">, opens CodingBat</span>
        </a>
        <button onClick={open} className="rounded-full px-3 py-2.5 text-[14px] font-semibold text-soft hover:text-ink">
          See all
        </button>
      </div>
    </section>
  );
}
