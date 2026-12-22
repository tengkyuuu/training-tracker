"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderSVG } from "uqr";
import type { Progress, State, Sync, SyncStatus } from "@/lib/store";
import { CODE_RE, newCode, normalizeCode, prettyCode } from "@/lib/sync";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import { Reminders } from "./Reminders";

/* ---------- status ---------- */

const LOOK: Record<SyncStatus, { label: string; color: string; pulse?: boolean }> = {
  off: { label: "Sync off", color: "var(--faint)" },
  syncing: { label: "Syncing", color: "var(--progress)", pulse: true },
  synced: { label: "Synced", color: "var(--ok)" },
  offline: { label: "Offline", color: "var(--warn)" },
  error: { label: "Can't sync", color: "var(--warn)" },
  unavailable: { label: "Sync unavailable", color: "var(--faint)" },
};

function ago(t: number | null, now: number) {
  if (!t) return "";
  const s = Math.round((now - t) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

function Dot({ status }: { status: SyncStatus }) {
  const l = LOOK[status];
  return (
    <span className="relative grid size-2.5 place-items-center" aria-hidden>
      {l.pulse && <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: l.color }} />}
      <span className="relative size-2.5 rounded-full" style={{ background: l.color }} />
    </span>
  );
}

/** The sidebar / header button: what sync is doing, opens the sheet. */
export function SyncButton({ sync, onClick, compact }: { sync: Sync; onClick: () => void; compact?: boolean }) {
  const l = LOOK[sync.status];
  return compact ? (
    <button
      onClick={onClick}
      aria-label={`Sync and backup: ${l.label}`}
      className="raised relative grid size-10 place-items-center rounded-full text-soft hover:text-ink"
    >
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.3A3.9 3.9 0 0 1 17.4 18.5z" />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 grid size-3.5 place-items-center rounded-full bg-paper">
        <Dot status={sync.status} />
      </span>
    </button>
  ) : (
    <button
      onClick={onClick}
      className="mt-auto flex items-center gap-3 rounded-full px-4 py-2 text-left text-[15px] font-medium text-soft transition-colors hover:bg-panel hover:text-ink"
    >
      <span className="grid size-[22px] place-items-center">
        <Dot status={sync.status} />
      </span>
      <span>
        Sync &amp; backup
        <span className="block text-[12px] font-semibold">{l.label}</span>
      </span>
    </button>
  );
}

/* ---------- install ---------- */

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
  });
}

function useInstall() {
  const [env] = useState(() => {
    if (typeof window === "undefined") return { standalone: false, ios: false };
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return { standalone, ios };
  });
  const [canPrompt, setCanPrompt] = useState(() => !!deferred);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      deferred = e as InstallEvent;
      setCanPrompt(true);
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    setCanPrompt(false);
  };
  return { ...env, canPrompt, install };
}

/* ---------- the sheet ---------- */

export function SyncSheet({
  state,
  replace,
  sync,
  close,
}: {
  state: State;
  replace: (s: Progress) => void;
  sync: Sync;
  close: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [joining, setJoining] = useState(false);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const inst = useInstall();

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.25 });
      gsap.from(".panel", { y: 32, opacity: 0, duration: 0.45, ease: EASE });
    },
    { scope: root },
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const iv = setInterval(() => setNow(Date.now()), 15_000);
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>(".panel button")?.focus();
    return () => {
      clearInterval(iv);
      window.removeEventListener("keydown", onKey);
    };
  }, [close]);

  const link = sync.code && typeof window !== "undefined" ? `${window.location.origin}/?sync=${sync.code}` : "";
  const qr = useMemo(
    () => (link ? renderSVG(link, { border: 1, whiteColor: "#ffffff", blackColor: "#242a32", ecc: "M" }) : ""),
    [link],
  );
  const typed = normalizeCode(input.includes("sync=") ? input.split("sync=")[1] : input);

  function download() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `training-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup downloaded.");
  }

  async function restore(f: File) {
    try {
      const data = JSON.parse(await f.text());
      if (typeof data !== "object" || !data || !("checks" in data)) throw new Error();
      replace(data);
      setMsg(sync.code ? "Backup restored and syncing to your other devices." : "Backup restored.");
    } catch {
      setMsg("That file isn't a Training Line backup. Pick the .json file you downloaded.");
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Training Line sync link", url: link });
        return;
      } catch {
        // cancelled: fall through to copy
      }
    }
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const l = LOOK[sync.status];

  return (
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-title"
        className="panel relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-md overflow-y-auto rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="sync-title" className="text-[22px] font-bold tracking-[-0.02em]">
            Sync &amp; backup
          </h2>
          <button onClick={close} aria-label="Close" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-soft hover:bg-well hover:text-ink">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* sync */}
        <section className="mt-4">
          {!sync.code ? (
            <>
              <p className="text-[15px] leading-snug text-soft">
                Keep your phone and laptop in step. No account needed: a private link connects your devices, and every
                checkmark merges on its own.
              </p>
              <div className="mt-4 space-y-2">
                <button
                  onClick={() => sync.connect(newCode())}
                  className="w-full rounded-[14px] cobalt py-3.5 font-bold transition-transform active:scale-[0.98]"
                >
                  Turn on sync
                </button>
                {joining ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (CODE_RE.test(typed)) sync.connect(typed);
                    }}
                  >
                    <input
                      autoFocus
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Paste a sync link or code"
                      aria-label="Sync link or code"
                      className="min-w-0 flex-1 rounded-[12px] border border-transparent pressed px-3.5 py-3 text-[16px] outline-none transition-colors placeholder:text-soft focus:border-accent focus:bg-panel"
                    />
                    <button
                      disabled={!CODE_RE.test(typed)}
                      className="shrink-0 rounded-[12px] cobalt px-4 font-bold transition-opacity"
                    >
                      Link
                    </button>
                  </form>
                ) : (
                  <button onClick={() => setJoining(true)} className="w-full rounded-[14px] raised text-accent-ink py-3.5 font-bold transition-transform active:scale-[0.98]">
                    I have a code from another device
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 rounded-[14px] pressed px-3.5 py-2.5">
                <span className="flex items-center gap-2.5 text-[14px] font-bold">
                  <Dot status={sync.status} />
                  {l.label}
                  {sync.status === "synced" && <span className="font-semibold text-soft">{ago(sync.lastSynced, now)}</span>}
                </span>
                <button onClick={sync.now} className="text-[13px] font-semibold text-soft hover:text-ink">
                  Sync now
                </button>
              </div>
              {sync.status === "unavailable" && (
                <p className="mt-2 text-[13px] font-semibold text-warn">
                  Sync storage isn&rsquo;t connected on the server yet. Your progress is safe on this device and will sync once
                  it is.
                </p>
              )}

              <div className="mt-4 flex items-center gap-4">
                <div
                  className="size-[132px] shrink-0 overflow-hidden rounded-[14px] bg-white p-1.5 [&>svg]:block [&>svg]:size-full"
                  role="img"
                  aria-label="QR code with your sync link"
                  dangerouslySetInnerHTML={{ __html: qr }}
                />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-snug">Scan this with your other device&rsquo;s camera, or send it the link.</p>
                  <button
                    onClick={share}
                    className="mt-2.5 rounded-full cobalt px-3.5 py-1.5 text-[13px] font-semibold transition-transform active:scale-95"
                  >
                    {copied ? "Link copied" : "Share link"}
                  </button>
                </div>
              </div>
              <p className="mt-3 text-[13px] text-soft">
                Code <span className="font-bold tracking-wide text-ink">{prettyCode(sync.code)}</span>. Anyone with it can see and
                change your progress, so keep it to your own devices.
              </p>
              <button onClick={sync.disconnect} className="mt-2 text-[13px] font-semibold text-soft hover:text-danger">
                Stop syncing on this device
              </button>
            </>
          )}
        </section>

        <Reminders sync={sync} />

        {/* install */}
        {!inst.standalone && (
          <section className="mt-6 border-t border-rule pt-5">
            <h3 className="font-bold">Install the app</h3>
            <p className="mt-1 text-[14px] leading-snug text-soft">
              {inst.ios
                ? "In Safari, tap Share, then Add to Home Screen. It opens full screen and your progress stays put."
                : inst.canPrompt
                  ? "Add Training Line to your home screen or dock. It opens in its own window and works offline."
                  : "Use Install in your browser's menu or address bar to add Training Line as an app."}
            </p>
            {inst.canPrompt && (
              <button onClick={inst.install} className="mt-3 w-full rounded-[14px] raised text-accent-ink py-3 font-bold transition-transform active:scale-[0.98]">
                Install Training Line
              </button>
            )}
          </section>
        )}

        {/* backup */}
        <section className="mt-6 border-t border-rule pt-5">
          <h3 className="font-bold">Backup file</h3>
          <p className="mt-1 text-[14px] leading-snug text-soft">A copy you keep yourself, in case you ever need to start over.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={download} className="rounded-[14px] raised text-accent-ink py-3 text-[15px] font-bold transition-transform active:scale-[0.98]">
              Download
            </button>
            <button onClick={() => fileRef.current?.click()} className="rounded-[14px] raised text-accent-ink py-3 text-[15px] font-bold transition-transform active:scale-[0.98]">
              Restore
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          <button
            onClick={() => {
              const where = sync.code ? " This also erases it on every synced device." : "";
              if (confirm(`Erase all progress?${where} Download a backup first if you might want it.`)) {
                replace({ checks: {}, notes: {}, goals: {}, problems: [], mocks: {} });
                setMsg("Progress erased.");
              }
            }}
            className="mt-2 w-full py-2.5 text-sm font-bold text-danger"
          >
            Erase all progress
          </button>
          {msg && (
            <p role="status" className="text-center text-sm text-soft">
              {msg}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------- opening a sync link ---------- */

export function JoinPrompt({ code, current, accept, dismiss }: { code: string; current: string | null; accept: () => void; dismiss: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!reducedMotion()) gsap.from(".panel", { y: 24, opacity: 0, duration: 0.4, ease: EASE });
    },
    { scope: root },
  );
  return (
    <div ref={root} className="fixed inset-0 z-40 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div role="dialog" aria-modal="true" aria-labelledby="join-title" className="panel relative m-3 w-full max-w-md rounded-[28px] bg-panel p-6 shadow-[var(--shadow-lift)]">
        <h2 id="join-title" className="text-[22px] font-bold tracking-[-0.02em]">
          Link this device?
        </h2>
        <p className="mt-1.5 text-[15px] leading-snug text-soft">
          {current
            ? "This device already syncs with a different code. Switching combines its progress into the new one."
            : "Progress on this device and on your other device will be combined, then kept in step from now on."}
        </p>
        <p className="mt-3 text-[13px] text-soft">
          Code <span className="font-bold tracking-wide text-ink">{prettyCode(code)}</span>
        </p>
        <div className="mt-5 space-y-2">
          <button onClick={accept} className="w-full rounded-[14px] cobalt py-3.5 font-bold transition-transform active:scale-[0.98]">
            Link device
          </button>
          <button onClick={dismiss} className="w-full rounded-[14px] raised text-accent-ink py-3.5 font-bold transition-transform active:scale-[0.98]">
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
