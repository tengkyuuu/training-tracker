"use client";

import { useSyncExternalStore } from "react";

/** Saved per device, not synced: a phone and a laptop can differ. No saved value means "System". */
export const THEMES = ["System", "Light", "Dark"] as const;
export type Theme = (typeof THEMES)[number];

const KEY = "training-tracker:theme";
const PAPER = { light: "#f4f1ea", dark: "#14171c" };
const listeners = new Set<() => void>();

function saved(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "Light" || v === "Dark") return v;
  } catch {}
  return "System";
}

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const resolve = (): "light" | "dark" => {
  const t = saved();
  return t === "System" ? (systemDark() ? "dark" : "light") : t === "Dark" ? "dark" : "light";
};

function apply() {
  const mode = resolve();
  document.documentElement.dataset.theme = mode;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", PAPER[mode]));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  if (!listeners.size) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
    window.addEventListener("storage", onStorage);
  }
  listeners.add(l);
  return () => {
    listeners.delete(l);
    if (listeners.size) return;
    window.matchMedia("(prefers-color-scheme: dark)").removeEventListener("change", apply);
    window.removeEventListener("storage", onStorage);
  };
}
const onStorage = (e: StorageEvent) => e.key === KEY && apply();

export function setTheme(t: Theme) {
  try {
    if (t === "System") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {}
  apply();
}

/** Keep the browser's own bar in step with a saved choice on first load. */
export const syncTheme = apply;

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, saved, () => "System" as Theme);
  const mode = useSyncExternalStore(subscribe, resolve, () => "light" as const);
  return { theme, mode };
}
