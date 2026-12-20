"use client";

import type { Day } from "@/lib/plan";
import type { Part, State } from "@/lib/store";

export const PARTS: { key: Part; label: string }[] = [
  { key: "course", label: "Course" },
  { key: "stretch", label: "Stretch goal" },
  { key: "practice", label: "Practice" },
];

export function partsOf(d: Day): Part[] {
  return PARTS.filter((p) => !!d[p.key]).map((p) => p.key);
}

export function isDone(d: Day, s: State) {
  const c = s.checks[d.date] ?? {};
  return partsOf(d).every((p) => c[p]);
}

/** A route stop that doubles as a checkbox. */
export function Stop({
  on,
  onClick,
  color,
  label,
  size = 28,
}: {
  on: boolean;
  onClick: () => void;
  color: string;
  label: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className="relative grid shrink-0 place-items-center rounded-full transition-transform active:scale-90"
      style={{
        width: size,
        height: size,
        border: `3px solid ${color}`,
        background: on ? color : "var(--panel)",
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.55}
        height={size * 0.55}
        fill="none"
        stroke="#fff"
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ opacity: on ? 1 : 0, transition: "opacity .15s" }}
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </button>
  );
}

export function Meter({ value, color = "var(--ink)" }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-well">
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[10px] bg-well p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`flex-1 rounded-[7px] px-2 py-2 text-[15px] transition-colors ${
            value === o ? "bg-panel font-semibold shadow-[0_1px_2px_rgba(20,33,61,.12)]" : "text-soft"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Heading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between px-1">
      <h2 className="text-[15px] font-bold">{children}</h2>
      {aside && <span className="text-sm text-soft">{aside}</span>}
    </div>
  );
}
