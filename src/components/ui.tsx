"use client";

import { useRef } from "react";
import { ON_COLOR, SIGNAL } from "@/lib/plan";
import { DUR, EASE, SPRING, burst, gsap, introSeen, markIntro, reducedMotion, useGSAP } from "@/lib/motion";

export { PARTS, isDone, partsOf } from "@/lib/insights";

/** Things-style round check. Fills with a spring, draws its tick, and sparks in the phase color. */
export function Check({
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
  const root = useRef<HTMLButtonElement>(null);
  const prev = useRef(on);

  useGSAP(
    () => {
      const fill = root.current!.querySelector(".fill");
      const tick = root.current!.querySelector(".tick");
      const changed = prev.current !== on;
      prev.current = on;
      // a quick tick and untick must not leave the older animation running, or it wins
      gsap.killTweensOf([fill, tick, root.current]);
      if (!changed || reducedMotion()) {
        gsap.set(fill, { scale: on ? 1 : 0 });
        gsap.set(tick, { strokeDashoffset: on ? 0 : 1 });
        return;
      }
      if (on) {
        gsap.timeline()
          .fromTo(fill, { scale: 0.2 }, { scale: 1, duration: DUR.base, ease: SPRING })
          .fromTo(tick, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.24, ease: "power2.out" }, 0.08)
          .fromTo(root.current, { scale: 0.92 }, { scale: 1, duration: DUR.slow, ease: "elastic.out(1, 0.6)" }, 0);
        burst(root.current, [color, color, SIGNAL]);
      } else {
        gsap.timeline()
          .to(tick, { strokeDashoffset: 1, duration: 0.12, ease: "power2.in" })
          .to(fill, { scale: 0, duration: DUR.fast, ease: "power2.in" }, 0.04)
          .to(root.current, { scale: 1, duration: DUR.fast }, 0);
      }
    },
    { dependencies: [on], scope: root },
  );

  return (
    <button
      ref={root}
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className="group relative grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, boxShadow: `inset 0 0 0 2px ${color}` }}
    >
      <span
        className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        style={{ background: `color-mix(in srgb, ${color} 14%, transparent)` }}
      />
      <span className="fill absolute inset-0 rounded-full will-change-transform" style={{ background: color, transform: `scale(${on ? 1 : 0})` }} />
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} className="relative" aria-hidden>
        <path
          className="tick"
          d="M5 12.5l4.5 4.5L19 7.5"
          pathLength={1}
          fill="none"
          stroke={ON_COLOR}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 1"
          strokeDashoffset={on ? 0 : 1}
        />
      </svg>
    </button>
  );
}

export type Ring = {
  label: string;
  value: number; // 0..1
  color: string;
  /** Optional colored segments that the ring fills through, shares summing to 1. */
  segments?: { color: string; share: number }[];
};

/**
 * Concentric activity rings. They sweep in the first time they appear in a visit,
 * then only animate when a value actually changes.
 */
export function Rings({
  id,
  rings,
  size = 150,
  stroke = 16,
  gap = 4,
}: {
  id: string;
  rings: Ring[];
  size?: number;
  stroke?: number;
  gap?: number;
}) {
  const root = useRef<SVGSVGElement>(null);
  const current = useRef<number[] | null>(null);
  const c = size / 2;
  const geo = rings.map((_, i) => {
    const r = c - stroke / 2 - i * (stroke + gap);
    return { r, C: 2 * Math.PI * r };
  });

  function paint(i: number, v: number) {
    const svg = root.current;
    if (!svg) return;
    const { C } = geo[i];
    const ring = rings[i];
    if (ring.segments) {
      let start = 0;
      ring.segments.forEach((s, j) => {
        const el = svg.querySelector<SVGCircleElement>(`[data-seg="${i}-${j}"]`);
        const len = Math.min(Math.max(v - start, 0), s.share) * C;
        el?.setAttribute("stroke-dasharray", `${len} ${C}`);
        el?.setAttribute("stroke-dashoffset", `${-start * C}`);
        start += s.share;
      });
      svg.querySelector(`[data-cap="${i}"]`)?.setAttribute("opacity", v > 0 ? "1" : "0");
    } else {
      const el = svg.querySelector<SVGCircleElement>(`[data-ring="${i}"]`);
      el?.setAttribute("stroke-dasharray", `${Math.max(v * C, 0.001)} ${C}`);
      el?.setAttribute("opacity", v > 0 ? "1" : "0");
    }
  }

  useGSAP(
    () => {
      const targets = rings.map((r) => Math.min(1, Math.max(0, r.value)));
      const settle = () => {
        current.current = targets;
        targets.forEach((v, i) => paint(i, v));
      };
      const mounting = current.current === null;
      const intro = mounting && !introSeen(id);
      // remounting after the intro already played (e.g. switching back to this tab): just show it
      if (mounting && !intro) return settle();
      if (mounting) current.current = targets.map(() => 0);
      if (reducedMotion() || current.current!.every((v, i) => v === targets[i])) return settle();
      const tl = gsap.timeline({ onComplete: () => markIntro(id) });
      targets.forEach((target, i) => {
        const proxy = { v: current.current![i] };
        tl.to(
          proxy,
          {
            v: target,
            duration: intro ? DUR.hero : 0.8,
            ease: EASE,
            onUpdate: () => {
              current.current![i] = proxy.v;
              paint(i, proxy.v);
            },
          },
          intro ? i * 0.08 : 0,
        );
      });
    },
    { dependencies: [rings.map((r) => r.value.toFixed(4)).join(",")], scope: root },
  );

  return (
    <svg ref={root} viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden className="shrink-0 -rotate-90">
      {rings.map((ring, i) => {
        const { r, C } = geo[i];
        return (
          <g key={ring.label} fill="none" strokeWidth={stroke}>
            <circle cx={c} cy={c} r={r} stroke={`color-mix(in srgb, ${ring.color} var(--track-pct), var(--track-base))`} />
            {ring.segments ? (
              <>
                {ring.segments.map((s, j) => (
                  <circle key={j} data-seg={`${i}-${j}`} cx={c} cy={c} r={r} stroke={s.color} strokeDasharray={`0 ${C}`} />
                ))}
                <circle data-cap={i} cx={c + r} cy={c} r={stroke / 2} fill={ring.segments[0].color} stroke="none" opacity={0} />
              </>
            ) : (
              <circle data-ring={i} cx={c} cy={c} r={r} stroke={ring.color} strokeLinecap="round" strokeDasharray={`0 ${C}`} opacity={0} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** A number that rolls up on its first appearance in a visit and when it changes. */
export function Count({ id, value, className, style }: { id?: string; value: number; className?: string; style?: React.CSSProperties }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);
  useGSAP(
    () => {
      const node = el.current!;
      const first = shown.current === null;
      const from = first ? (id && !introSeen(id) ? 0 : value) : shown.current!;
      if (reducedMotion() || from === value) {
        shown.current = value;
        node.textContent = String(value);
        return;
      }
      const proxy = { v: from };
      gsap.to(proxy, {
        v: value,
        duration: first ? 1 : 0.6,
        ease: EASE,
        onUpdate: () => {
          shown.current = proxy.v;
          node.textContent = String(Math.round(proxy.v));
        },
        onComplete: () => {
          shown.current = value;
          if (id) markIntro(id);
        },
      });
    },
    { dependencies: [value] },
  );
  return (
    <span ref={el} className={className} style={style}>
      {value}
    </span>
  );
}

/** Straight progress bar, optionally split into colored segments with their own fill. */
export function Bar({ parts, height = 8 }: { parts: { color: string; share: number; filled: number; label?: string }[]; height?: number }) {
  return (
    <div className="flex w-full gap-[3px]" style={{ height }}>
      {parts.map((p, i) => (
        <div
          key={i}
          title={p.label}
          className="relative h-full overflow-hidden rounded-full"
          style={{ flexGrow: p.share, flexBasis: 0, background: `color-mix(in srgb, ${p.color} var(--track-pct), var(--track-base))` }}
        >
          <div
            className="absolute inset-0 origin-left rounded-full transition-transform duration-700 ease-out-expo will-change-transform"
            style={{ background: p.color, transform: `scaleX(${Math.min(1, Math.max(0, p.filled))})` }}
          />
        </div>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  counts,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(0, options.indexOf(value));
  return (
    <div role="radiogroup" aria-label={label} className="relative flex rounded-full pressed p-1">
      <span
        aria-hidden
        className="absolute bottom-1 top-1 rounded-full bg-raised shadow-[var(--shadow-soft)] transition-transform duration-300 ease-out-expo will-change-transform"
        style={{ left: 4, width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`relative flex-1 rounded-full px-2 py-1.5 text-[14px] transition-colors duration-200 ${
            value === o ? "font-semibold text-accent-ink" : "font-medium text-soft hover:text-ink"
          }`}
        >
          {o}
          {counts?.[o] != null && <span className="ml-1.5 text-[12px] font-semibold text-soft">{counts[o]}</span>}
        </button>
      ))}
    </div>
  );
}

/** The app's mark in the current text color: charcoal on ivory, ivory at night. */
export function Mark({ size }: { size: number }) {
  const mask = "url(/mark.png) center / contain no-repeat";
  return <span aria-hidden className="block shrink-0 bg-current" style={{ width: size, height: size, mask, WebkitMask: mask }} />;
}

export function Heading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
      <h2 className="text-[19px] font-bold tracking-[-0.025em]">{children}</h2>
      {aside && <span className="text-[13px] font-medium text-soft">{aside}</span>}
    </div>
  );
}

const TONE = { ok: "var(--ok)", warn: "var(--warn)", bad: "var(--danger)", neutral: "var(--soft)" } as const;

/** A compact status pill in Anda's raised style: the reading is in the words, the tone in the icon. */
export function Pill({ tone = "neutral", children, icon }: { tone?: keyof typeof TONE; children: React.ReactNode; icon?: React.ReactNode }) {
  const c = TONE[tone];
  return (
    <span className="raised inline-flex items-center gap-1.5 rounded-full py-1.5 pl-2.5 pr-3 text-[13px] font-semibold text-ink">
      <span className="grid place-items-center" style={{ color: c }}>
        {icon ?? <span className="size-1.5 rounded-full" style={{ background: c }} />}
      </span>
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="grid h-5 min-w-5 place-items-center rounded-[6px] border border-rule bg-panel px-1 font-sans text-[11px] font-semibold text-soft">
      {children}
    </kbd>
  );
}

export const icons = {
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-.5-5.5.5-8z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  pace: <path d="M4 15a8 8 0 1 1 16 0M12 15l4-5" />,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>,
  retry: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />,
};

export function Icon({ children, size = 16, width = 2.2 }: { children: React.ReactNode; size?: number; width?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}
