"use client";

import { useEffect, useState } from "react";
import type { Sync } from "@/lib/store";

/**
 * Reminders: push notifications worked out on the server from your synced progress.
 * Morning plan, an evening nudge only when today is still open, and a Sunday week review.
 */
type Prefs = { morning: string | null; evening: string | null; weekly: boolean };
const DEFAULTS: Prefs = { morning: "08:30", evening: "20:00", weekly: true };
const KEY = "training-tracker:reminders";

type Saved = { code: string; prefs: Prefs };
const load = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};

function keyBytes(b64: string) {
  const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

type Env = "checking" | "ok" | "unsupported" | "ios-install" | "no-worker";

async function post(code: string, body: object) {
  const res = await fetch(`/api/push/${code}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
  return json;
}

function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="relative h-[28px] w-[46px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40"
      style={{ background: on ? "var(--accent)" : "var(--rule)" }}
    >
      <span
        className="absolute top-[3px] size-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-[left] duration-200 ease-out"
        style={{ left: on ? 21 : 3 }}
      />
    </button>
  );
}

export function Reminders({ sync }: { sync: Sync }) {
  const [env, setEnv] = useState<Env>("checking");
  const [perm, setPerm] = useState<NotificationPermission>("default");
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(() => (typeof window === "undefined" ? DEFAULTS : (load()?.prefs ?? DEFAULTS)));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (live) setEnv(ios && !standalone ? "ios-install" : "unsupported");
        return;
      }
      setPerm(Notification.permission);
      // on a first visit the worker may still be registering, so give it a moment
      const reg =
        (await navigator.serviceWorker.getRegistration()) ??
        (await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>((r) => setTimeout(() => r(undefined), 4000))]));
      if (!reg) {
        if (live) setEnv("no-worker");
        return;
      }
      const s = await reg.pushManager.getSubscription();
      if (!live) return;
      setSub(s);
      setEnv("ok");
    })().catch(() => live && setEnv("unsupported"));
    return () => {
      live = false;
    };
  }, []);

  // a subscription made under another sync code moves to the current one
  useEffect(() => {
    if (!sub || !sync.code) return;
    const saved = load();
    if (saved && saved.code !== sync.code) {
      post(saved.code, { action: "unsubscribe", endpoint: sub.endpoint }).catch(() => {});
      post(sync.code, { action: "subscribe", subscription: sub.toJSON(), tz: tz(), prefs })
        .then(() => localStorage.setItem(KEY, JSON.stringify({ code: sync.code, prefs })))
        .catch(() => {});
    }
  }, [sub, sync.code, prefs]);

  const code = sync.code;

  async function turnOn() {
    if (!code) return;
    setBusy(true);
    setMsg(null);
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p !== "granted") {
        setMsg({ text: "Notifications are blocked for this site. Allow them in your browser or phone settings, then try again.", bad: true });
        return;
      }
      const res = await fetch("/api/push/key");
      const { key, error } = (await res.json()) as { key?: string; error?: string };
      if (!key) throw new Error(error ?? "Reminders aren't available on this server");
      const reg = await navigator.serviceWorker.ready;
      const s =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
      await post(code, { action: "subscribe", subscription: s.toJSON(), tz: tz(), prefs });
      localStorage.setItem(KEY, JSON.stringify({ code, prefs }));
      setSub(s);
      setMsg({ text: "Reminders are on for this device." });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't turn reminders on", bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    if (!sub) return;
    setBusy(true);
    setMsg(null);
    try {
      if (code) await post(code, { action: "unsubscribe", endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
      localStorage.removeItem(KEY);
      setSub(null);
      setMsg({ text: "Reminders are off for this device." });
    } finally {
      setBusy(false);
    }
  }

  async function change(next: Prefs) {
    setPrefs(next);
    if (!sub || !code) return;
    try {
      await post(code, { action: "subscribe", subscription: sub.toJSON(), tz: tz(), prefs: next });
      localStorage.setItem(KEY, JSON.stringify({ code, prefs: next }));
      setMsg(null);
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't save that", bad: true });
    }
  }

  async function test() {
    if (!sub || !code) return;
    setBusy(true);
    setMsg(null);
    try {
      await post(code, { action: "test", endpoint: sub.endpoint, tz: tz() });
      setMsg({ text: "Sent. It should arrive in a few seconds." });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't send a test", bad: true });
    } finally {
      setBusy(false);
    }
  }

  const rows: { label: string; hint: string; key: "morning" | "evening" }[] = [
    { label: "Morning plan", hint: "Today's stop and tasks, plus any catch-up", key: "morning" },
    { label: "Evening nudge", hint: "Only if today still has open tasks", key: "evening" },
  ];

  let body: React.ReactNode;
  if (!code) {
    body = <p className="mt-1 text-[14px] leading-snug text-soft">Turn on sync first. Reminders are worked out from your synced progress, so they know what you&rsquo;ve already done.</p>;
  } else if (env === "checking") {
    body = <p className="mt-1 text-[14px] text-soft">Checking this device&hellip;</p>;
  } else if (env === "ios-install") {
    body = (
      <p className="mt-1 text-[14px] leading-snug text-soft">
        On iPhone and iPad, reminders work in the installed app. Add Training Line to your Home Screen, open it from there, and
        turn reminders on.
      </p>
    );
  } else if (env === "unsupported") {
    body = <p className="mt-1 text-[14px] leading-snug text-soft">This browser can&rsquo;t receive notifications. Try Chrome, Edge, Firefox or the installed app.</p>;
  } else if (env === "no-worker") {
    body = <p className="mt-1 text-[14px] leading-snug text-soft">Reminders need the app&rsquo;s offline worker, which runs on the live site. Open Training Line from its web address or the installed app.</p>;
  } else if (!sub) {
    body = (
      <>
        <p className="mt-1 text-[14px] leading-snug text-soft">
          A short note each morning with today&rsquo;s plan, a nudge in the evening only if something&rsquo;s still open, and
          your week on Sunday.
        </p>
        {perm === "denied" ? (
          <p className="mt-2 text-[13px] font-semibold text-danger">
            Notifications are blocked for this site. Allow them in your browser or phone settings first.
          </p>
        ) : (
          <button
            onClick={turnOn}
            disabled={busy}
            className="mt-3 w-full rounded-[14px] cobalt py-3 font-bold transition-transform active:scale-[0.98]"
          >
            {busy ? "Turning on…" : "Turn on reminders"}
          </button>
        )}
      </>
    );
  } else {
    body = (
      <>
        <ul className="mt-2 divide-y divide-rule">
          {rows.map((r) => {
            const on = prefs[r.key] !== null;
            return (
              <li key={r.key} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold">{r.label}</p>
                  <p className="text-[12.5px] leading-snug text-soft">{r.hint}</p>
                </div>
                {on && (
                  <input
                    type="time"
                    value={prefs[r.key]!}
                    aria-label={`${r.label} time`}
                    onChange={(e) => e.target.value && change({ ...prefs, [r.key]: e.target.value })}
                    className="rounded-[10px] raised text-accent-ink px-2 py-1.5 text-[14px] font-bold tabular-nums outline-none focus:ring-2 focus:ring-accent"
                  />
                )}
                <Switch on={on} label={r.label} onChange={(v) => change({ ...prefs, [r.key]: v ? DEFAULTS[r.key] : null })} />
              </li>
            );
          })}
          <li className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold">Sunday review</p>
              <p className="text-[12.5px] leading-snug text-soft">Your week in one line, Sunday at 6 pm</p>
            </div>
            <Switch on={prefs.weekly} label="Sunday review" onChange={(v) => change({ ...prefs, weekly: v })} />
          </li>
        </ul>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={test} disabled={busy} className="rounded-[14px] raised text-accent-ink py-3 text-[15px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50">
            Send a test
          </button>
          <button onClick={turnOff} disabled={busy} className="rounded-[14px] raised py-3 text-[15px] font-bold text-soft transition-transform active:scale-[0.98] disabled:opacity-50">
            Turn off
          </button>
        </div>
        <p className="mt-2 text-[12.5px] leading-snug text-soft">Times are in {tz().replace(/_/g, " ")}. Reminders usually arrive within an hour of the time you pick.</p>
      </>
    );
  }

  return (
    <section className="mt-6 border-t border-rule pt-5">
      <h3 className="font-bold">Reminders</h3>
      {body}
      {msg && (
        <p role="status" className={`mt-2 text-[13px] font-semibold ${msg.bad ? "text-danger" : "text-soft"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
