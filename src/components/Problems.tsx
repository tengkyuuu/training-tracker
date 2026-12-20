"use client";

import { useState } from "react";
import { daysBetween, fmt, type Platform, type Problem, type Result, type State } from "@/lib/store";
import { Heading, Meter, Segmented } from "./ui";

const PLATFORMS = ["Codility", "LeetCode", "CodingBat"] as const;
const RESULTS = ["Solved", "With help", "Not yet"] as const;
const TARGET = 40;
const TARGET_BY = "2027-01-15";

const LOOK: Record<Result, React.CSSProperties> = {
  Solved: { color: "#2a9d5c" },
  "With help": { color: "#b7791f" },
  "Not yet": { color: "#c2332f" },
};

const field =
  "w-full rounded-[10px] border border-rule bg-paper px-3.5 py-3 text-[16px] outline-none placeholder:text-soft focus:border-ink";

export default function Problems({
  state,
  today,
  add,
  remove,
  setResult,
}: {
  state: State;
  today: string;
  add: (p: Problem) => void;
  remove: (id: string) => void;
  setResult: (id: string, r: Result) => void;
}) {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<Platform>("Codility");
  const [result, setRes] = useState<Result>("Solved");
  const [minutes, setMinutes] = useState("");
  const [topic, setTopic] = useState("");
  const [learned, setLearned] = useState("");
  const [more, setMore] = useState(false);
  const [saved, setSaved] = useState("");

  const list = [...state.problems].sort((a, b) => b.date.localeCompare(a.date));
  const solved = state.problems.filter((p) => p.result === "Solved").length;
  const week = state.problems.filter((p) => daysBetween(p.date, today) < 7).length;
  const timed = state.problems.filter((p) => p.minutes);
  const avg = timed.length ? Math.round(timed.reduce((s, p) => s + (p.minutes ?? 0), 0) / timed.length) : null;
  const redo = state.problems.filter((p) => p.result !== "Solved" && daysBetween(p.date, today) >= 3);
  const left = daysBetween(today, TARGET_BY);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    add({
      id: crypto.randomUUID(),
      date: today,
      name: name.trim(),
      platform,
      topic: topic.trim(),
      minutes: minutes ? Number(minutes) : null,
      result,
      learned: learned.trim(),
    });
    setSaved(name.trim());
    setName("");
    setMinutes("");
    setTopic("");
    setLearned("");
    setRes("Solved");
    setMore(false);
  }

  return (
    <div className="space-y-8">
      <section className="px-1">
        <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em]">
          {solved} of {TARGET} solved
        </h1>
        <p className="mt-1 text-[15px] text-soft">
          {left > 0
            ? `${left} days left to hit ${TARGET} before ${fmt(TARGET_BY, { month: "short", day: "numeric" })}.`
            : "Keep one or two a day to stay sharp."}{" "}
          {week} logged this week{avg ? `, ${avg} min on average` : ""}.
        </p>
        <div className="mt-3">
          <Meter value={solved / TARGET} color="#d62839" />
        </div>
      </section>

      <section>
        <Heading>Log a problem</Heading>
        <form onSubmit={submit} className="space-y-3 rounded-[20px] bg-panel p-4">
          <label className="block">
            <span className="sr-only">Problem name</span>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved("");
              }}
              placeholder="Problem name, like BinaryGap"
              className={field}
            />
          </label>
          <Segmented label="Platform" options={PLATFORMS} value={platform} onChange={setPlatform} />
          <Segmented label="Result" options={RESULTS} value={result} onChange={setRes} />
          {more ? (
            <>
              <div className="flex gap-2">
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Topic, like HashMap"
                  aria-label="Topic"
                  className={`${field} min-w-0 flex-1`}
                />
                <input
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  placeholder="Minutes"
                  aria-label="Minutes"
                  className={`${field} !w-28`}
                />
              </div>
              <textarea
                value={learned}
                onChange={(e) => setLearned(e.target.value)}
                placeholder="What you learned"
                aria-label="What you learned"
                rows={2}
                className={`${field} resize-none`}
              />
            </>
          ) : (
            <button type="button" onClick={() => setMore(true)} className="px-1 text-[15px] font-semibold text-soft">
              Add topic, time and notes
            </button>
          )}
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full rounded-[10px] bg-ink py-3 text-[16px] font-bold text-paper transition-opacity disabled:opacity-30"
          >
            Log problem
          </button>
          {saved && (
            <p role="status" className="text-center text-sm text-soft">
              Logged {saved}.
            </p>
          )}
        </form>
      </section>

      {redo.length > 0 && (
        <section>
          <Heading aside="3 days later">Try these again</Heading>
          <ul className="divide-y divide-rule rounded-[20px] bg-panel px-4">
            {redo.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-sm text-soft">
                    {p.platform}, {fmt(p.date, { month: "short", day: "numeric" })}
                  </p>
                </div>
                <button
                  onClick={() => setResult(p.id, "Solved")}
                  className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-paper"
                >
                  Mark solved
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <Heading aside={list.length ? `${list.length} total` : undefined}>History</Heading>
        {list.length ? (
          <ul className="divide-y divide-rule rounded-[20px] bg-panel px-4">
            {list.map((p) => (
              <li key={p.id}>
                <details className="py-3">
                  <summary className="flex cursor-pointer list-none items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="text-sm text-soft">
                        {fmt(p.date, { month: "short", day: "numeric" })}, {p.platform}
                        {p.topic && `, ${p.topic}`}
                        {p.minutes ? `, ${p.minutes} min` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold" style={LOOK[p.result]}>
                      {p.result}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-3">
                    {p.learned && <p className="text-[15px]">{p.learned}</p>}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-1.5">
                        {RESULTS.map((r) => (
                          <button
                            key={r}
                            onClick={() => setResult(p.id, r)}
                            aria-pressed={p.result === r}
                            className={`rounded-full border px-2.5 py-1 text-[13px] ${
                              p.result === r ? "border-ink font-semibold" : "border-rule text-soft"
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                      <button onClick={() => remove(p.id)} className="text-[13px] font-semibold text-[#c2332f]">
                        Delete
                      </button>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[20px] border-2 border-dashed border-rule px-5 py-6 text-[15px] text-soft">
            Nothing logged yet. Do Codility Lesson 1, BinaryGap, and log it above.
          </p>
        )}
      </section>
    </div>
  );
}
