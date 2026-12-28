"use client";

import { useSyncExternalStore } from "react";

/** Installing the web app: what this device is, and Chrome's install prompt when it offers one. */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  // fires early, often before React mounts, so listen from module load
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isAndroid = () => /Android/.test(navigator.userAgent);
/** Running as the installed app, not in a browser tab. */
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

async function install() {
  const e = deferred;
  if (!e) return;
  deferred = null; // a prompt can only be used once
  await e.prompt();
  await e.userChoice;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribe, () => !!deferred, () => false);
  const done = useSyncExternalStore(subscribe, () => installed, () => false);
  const device = useSyncExternalStore(subscribe, () => (isIOS() ? "ios" : isAndroid() ? "android" : "computer"), () => "computer");
  const standalone = useSyncExternalStore(subscribe, isStandalone, () => false);
  return { canPrompt, installed: done, device, standalone, install };
}
