"use client";

import { GOALS, type GoalStatus } from "@/lib/plan";
import { fmt, type State } from "@/lib/store";
import { Meter } from "./ui";

const ORDER: GoalStatus[] = ["Not started", "In progress", "Done"];
const LOOK: Record<GoalStatus, React.CSSProperties> = {
  "Not started": { background: "var(--well)", color: "var(--soft)" },
  "In progress": { background: "color-mix(in srgb, #2563c9 16%, transparent)", color: "#2563c9" },
  Done: { background: "#2a9d5c", color: "#fff" },
};

export default function Goals({
  state,
  today,
  setGoal,
}: {
  state: State;
  today: string;
  setGoal: (id: string, s: GoalStatus) => void;
}) {
  const status = (id: string) => state.goals[id] ?? "Not started";
  const done = GOALS.filter((g) => status(g.id) === "Done").length;

  return (
    <div className="space-y-6">
      <section className="px-1">
        <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em]">Milestones</h1>
        <p className="mt-1 text-[15px] text-soft">
          {done} of {GOALS.length} reached. Tap a status to move it along.
        </p>
        <div className="mt-3">
          <Meter value={done / GOALS.length} color="#2a9d5c" />
        </div>
      </section>

      <ol className="divide-y divide-rule rounded-[20px] bg-panel">
        {GOALS.map((g) => {
          const s = status(g.id);
          const late = s !== "Done" && g.by < today;
          return (
            <li key={g.id} className="grid grid-cols-[52px_1fr_auto] items-start gap-3 px-4 py-4">
              <span className={`pt-0.5 text-sm leading-tight ${late ? "font-bold text-[#c2332f]" : "text-soft"}`}>
                {fmt(g.by, { month: "short" })}
                <span className="block text-xl font-extrabold leading-none">{fmt(g.by, { day: "numeric" })}</span>
              </span>
              <div className="min-w-0">
                <p className={`font-semibold leading-snug ${s === "Done" ? "text-soft line-through decoration-1" : ""}`}>
                  {g.title}
                </p>
                {g.measure && <p className="mt-1 text-[15px] leading-snug text-soft">{g.measure}</p>}
                {late && <p className="mt-1 text-sm font-semibold text-[#c2332f]">Past due</p>}
              </div>
              <button
                onClick={() => setGoal(g.id, ORDER[(ORDER.indexOf(s) + 1) % ORDER.length])}
                aria-label={`${g.title}: ${s}. Change status`}
                className="mt-0.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-transform active:scale-95"
                style={LOOK[s]}
              >
                {s}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
