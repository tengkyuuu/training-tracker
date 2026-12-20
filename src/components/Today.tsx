"use client";

import { ASSESSMENTS, DAYS, END, HABITS, START, phaseStyle, tint, type Day } from "@/lib/plan";
import { daysBetween, fmt, type Part, type State } from "@/lib/store";
import Route from "./Route";
import { Heading, PARTS, Stop, isDone } from "./ui";

type Props = {
  state: State;
  today: string;
  toggle: (date: string, part: Part) => void;
  setNote: (date: string, v: string) => void;
};

export default function Today({ goPlan, ...p }: Props & { goPlan: () => void }) {
  const { state, today } = p;
  const day = DAYS.find((d) => d.date === today);
  const next = DAYS.find((d) => d.date > today);
  const behind = DAYS.filter((d) => d.date < today && !isDone(d, state)).length;

  const station = ASSESSMENTS.find((a) => a.end >= today);
  const atStation = station && station.start <= today;
  const away = station ? daysBetween(today, station.start) : 0;

  let status: string;
  if (today < START) status = "The line opens on Dec 17.";
  else if (today > END) status = "End of the line. You made it.";
  else if (atStation) status = `You're at the ${station!.name} station. You've prepared for this.`;
  else status = `${away} ${away === 1 ? "day" : "days"} to the ${station!.name} station.`;

  return (
    <div className="space-y-8">
      <section aria-label="Route">
        <p className="px-1 text-[15px] text-soft">{fmt(today, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="mt-1 px-1 text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em]">{status}</h1>
        <div className="-mx-1 mt-3">
          <Route today={today} />
        </div>
      </section>

      <section aria-label="Today's plan">
        {day ? (
          <DayDetail {...p} day={day} heading="Today" />
        ) : (
          <div className="rounded-[20px] bg-panel px-5 py-5">
            <h2 className="text-xl font-bold">No stop today</h2>
            <p className="mt-1 text-soft">
              Rest up. If you have energy, log one practice problem and keep the streak warm.
            </p>
          </div>
        )}
        {behind > 0 && (
          <button onClick={goPlan} className="mt-3 w-full px-1 text-left text-[15px] text-soft">
            {behind} earlier {behind === 1 ? "stop isn't" : "stops aren't"} fully checked off.{" "}
            <span className="font-semibold text-ink underline decoration-rule decoration-2 underline-offset-4">
              Catch up in the plan
            </span>
          </button>
        )}
      </section>

      {next && (
        <section>
          <Heading aside={fmt(next.date, { weekday: "short", month: "short", day: "numeric" })}>Next stop</Heading>
          <div className="flex gap-4 rounded-[20px] bg-panel px-5 py-4">
            <span
              className="mt-1.5 size-3 shrink-0 rounded-full"
              style={{ background: phaseStyle(next.phase).color }}
            />
            <div>
              <p className="font-semibold leading-snug">{next.course}</p>
              {next.stretch && <p className="mt-1 text-[15px] leading-snug text-soft">{next.stretch}</p>}
            </div>
          </div>
        </section>
      )}

      <section>
        <Heading>Every day</Heading>
        <ul className="divide-y divide-rule rounded-[20px] bg-panel px-5">
          {HABITS.map((h) => (
            <li key={h} className="py-3 text-[15px] leading-snug">
              {h}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function DayDetail({
  state,
  day,
  toggle,
  setNote,
  heading,
}: Omit<Props, "today"> & { day: Day; heading?: string }) {
  const color = phaseStyle(day.phase).color;
  const c = state.checks[day.date] ?? {};
  const done = isDone(day, state);
  const parts = PARTS.filter((p) => day[p.key]);

  return (
    <div className="overflow-hidden rounded-[20px] bg-panel">
      {heading && (
        <div className="flex items-center justify-between px-5 pt-4">
          <h2 className="text-[15px] font-bold">{heading}</h2>
          <span className="flex items-center gap-2 text-sm font-semibold" style={{ color }}>
            {day.assessment && (
              <span className="rounded-full px-2 py-0.5 text-[13px]" style={{ background: tint(color, 16) }}>
                Assessment
              </span>
            )}
            {day.phase}
          </span>
        </div>
      )}

      <ol className="relative px-5 pb-2 pt-3">
        {/* the line through the stops */}
        <span
          aria-hidden
          className="absolute bottom-8 left-[33px] top-8 w-[4px] rounded-full"
          style={{ background: tint(color, 35) }}
        />
        {parts.map((p) => (
          <li key={p.key} className="relative flex gap-4 py-2.5">
            <Stop on={!!c[p.key]} onClick={() => toggle(day.date, p.key)} color={color} label={`${p.label}: ${day[p.key]}`} />
            <div className="min-w-0 pt-0.5">
              <p className="text-[13px] font-semibold" style={{ color }}>
                {p.label}
              </p>
              <p
                className={`mt-0.5 text-[17px] leading-snug transition-colors ${
                  c[p.key] ? "text-soft line-through decoration-1" : ""
                }`}
              >
                {day[p.key]}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <label className="block border-t border-rule px-5 py-3">
        <span className="sr-only">Notes for this day</span>
        <textarea
          value={state.notes[day.date] ?? ""}
          onChange={(e) => setNote(day.date, e.target.value)}
          placeholder="Notes: what clicked, what didn't"
          rows={2}
          className="w-full resize-none bg-transparent text-[15px] outline-none placeholder:text-soft"
        />
      </label>

      {done && (
        <p className="px-5 py-3 text-[15px] font-semibold" style={{ background: tint(color, 14), color }}>
          Stop complete.
        </p>
      )}
    </div>
  );
}
