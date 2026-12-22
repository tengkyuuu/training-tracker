"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DAYS } from "@/lib/plan";
import type { Profile, State } from "@/lib/store";
import { streak } from "@/lib/insights";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import { THEMES, setTheme, useTheme } from "@/lib/theme";
import { Segmented, isDone } from "./ui";

/* ---------- photo ---------- */

/** Photos sync as one entry, so they must stay under the per-entry limit (20,000 characters). */
const MAX_PHOTO = 19_000;

/** Center-crop to a square and shrink until it is small enough to sync. */
async function toPhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  try {
    for (const px of [256, 192, 144, 96]) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = px;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff"; // transparent images get a clean ground
      ctx.fillRect(0, 0, px, px);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, px, px);
      for (const q of [0.86, 0.74, 0.6]) {
        const url = canvas.toDataURL("image/jpeg", q);
        if (url.length <= MAX_PHOTO) return url;
      }
    }
  } finally {
    img.close();
  }
  throw new Error("too large");
}

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => Array.from(w)[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("")
    .toUpperCase();

export function Avatar({ profile, size }: { profile: Profile; size: number }) {
  const photo = profile.photo?.startsWith("data:image/") ? profile.photo : null;
  const letters = initials(profile.name);
  return (
    <span className="raised grid shrink-0 place-items-center overflow-hidden rounded-full text-accent-ink" style={{ width: size, height: size }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" width={size} height={size} className="size-full object-cover" />
      ) : letters ? (
        <span className="font-semibold" style={{ fontSize: size * 0.36 }}>
          {letters}
        </span>
      ) : (
        <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
        </svg>
      )}
    </span>
  );
}

/* ---------- theme ---------- */

/** One tap between light and dark. "System" lives in the profile sheet. */
export function ThemeButton() {
  const { mode } = useTheme();
  const next = mode === "dark" ? "Light" : "Dark";
  return (
    <button
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next.toLowerCase()} mode`}
      title={`Switch to ${next.toLowerCase()} mode`}
      className="raised grid size-10 shrink-0 place-items-center rounded-full text-soft hover:text-ink active:scale-95"
    >
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {mode === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" />
        )}
      </svg>
    </button>
  );
}

/* ---------- the sheet ---------- */

const FIELDS = [
  { key: "name", label: "Name", max: 60, auto: "name", hint: "What should we call you?" },
  { key: "role", label: "Role", max: 60, auto: "organization-title", hint: "Software Engineer Trainee" },
  { key: "team", label: "Company or team", max: 60, auto: "organization", hint: "Where you're training" },
  { key: "location", label: "Location", max: 60, auto: "off", hint: "City" },
] as const;

const FIELD = "pressed mt-1.5 w-full rounded-[14px] border border-transparent px-3.5 py-3 text-[16px] outline-none placeholder:text-soft focus:border-accent";

export function ProfileSheet({
  state,
  today,
  synced,
  change,
  close,
}: {
  state: State;
  today: string;
  synced: boolean;
  change: (patch: Partial<Profile>) => void;
  close: () => void;
}) {
  const p = state.profile;
  const root = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { theme } = useTheme();

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.25 });
      gsap.from(".panel", { y: 32, opacity: 0, duration: 0.45, ease: EASE });
    },
    { scope: root },
  );

  // the parent passes a new close each render; focus should only move once, on open
  const closing = useRef(close);
  useEffect(() => {
    closing.current = close;
  });
  const dismiss = useCallback(() => closing.current(), []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>(".panel button")?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, [dismiss]);

  async function pick(f: File) {
    setBusy(true);
    setErr("");
    try {
      change({ photo: await toPhoto(f) });
    } catch {
      setErr("That photo couldn't be opened. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  const stats = [
    { label: "Stops done", value: DAYS.filter((d) => isDone(d, state)).length },
    { label: "Day streak", value: streak(state, today) },
    { label: "Solved", value: state.problems.filter((x) => x.result === "Solved").length },
  ];

  return (
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        className="panel relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-md overflow-y-auto rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="profile-title" className="text-[22px] font-bold tracking-[-0.03em]">
            Your profile
          </h2>
          <button onClick={close} aria-label="Close" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-soft hover:bg-well hover:text-ink">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="mt-5 flex items-center gap-5">
          <Avatar profile={p} size={92} />
          <div className="flex flex-col items-start gap-2">
            <button
              onClick={() => file.current?.click()}
              disabled={busy}
              className="raised rounded-full px-4 py-2.5 text-[14px] font-semibold text-accent-ink active:scale-[0.97] disabled:opacity-60"
            >
              {busy ? "Preparing photo" : p.photo ? "Change photo" : "Add a photo"}
            </button>
            {p.photo && (
              <button onClick={() => change({ photo: "" })} className="px-4 py-1 text-[13px] font-semibold text-soft hover:text-danger">
                Remove
              </button>
            )}
          </div>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = ""; // so the same file can be picked again
              if (f) void pick(f);
            }}
          />
        </div>
        {err && (
          <p role="alert" className="mt-3 text-[14px] font-medium text-danger">
            {err}
          </p>
        )}

        <dl className="pressed mt-6 grid grid-cols-3 rounded-[18px] py-3.5 text-center">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-[12px] font-medium text-soft">{s.label}</dt>
              <dd className="text-[22px] font-bold leading-tight tracking-[-0.03em]">{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className="block text-[13px] font-semibold text-soft">
              {f.label}
              <input
                value={p[f.key] ?? ""}
                onChange={(e) => change({ [f.key]: e.target.value })}
                maxLength={f.max}
                autoComplete={f.auto}
                placeholder={f.hint}
                className={`${FIELD} font-medium text-ink`}
              />
            </label>
          ))}
          <label className="block text-[13px] font-semibold text-soft sm:col-span-2">
            About
            <textarea
              value={p.about ?? ""}
              onChange={(e) => change({ about: e.target.value })}
              maxLength={300}
              rows={3}
              placeholder="What you want out of this training"
              className={`${FIELD} resize-none font-medium text-ink`}
            />
          </label>
        </div>

        <h3 className="mb-2 mt-6 text-[13px] font-semibold text-soft">Appearance on this device</h3>
        <Segmented options={THEMES} value={theme} onChange={setTheme} label="Appearance" />

        <button onClick={close} className="cobalt mt-6 w-full rounded-full py-3.5 font-semibold active:scale-[0.98]">
          Done
        </button>
        <p className="mt-3 text-center text-[13px] text-soft">
          {synced ? "Saved as you type, and synced to your other devices." : "Saved as you type, on this device only. Turn on sync to share it."}
        </p>
      </div>
    </div>
  );
}
