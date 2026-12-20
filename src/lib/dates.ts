/** Date keys (YYYY-MM-DD). No React, so server code can use them too. */

export function todayKey(): string {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("date");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  }
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const toDate = (k: string) => new Date(k + "T00:00:00");

export function daysBetween(a: string, b: string) {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
}

export function fmt(k: string, opts: Intl.DateTimeFormatOptions) {
  return toDate(k).toLocaleDateString("en-US", opts);
}
