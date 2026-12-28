"use client";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);
// Keep tweens on the compositor and avoid sub-pixel shimmer on text.
gsap.config({ force3D: true });
gsap.ticker.lagSmoothing(500, 33);

export { gsap, useGSAP };

/** One motion vocabulary for the whole app. */
export const EASE = "expo.out";
export const EASE_IO = "power3.inOut";
export const SPRING = "back.out(1.6)";
export const DUR = { fast: 0.18, base: 0.32, slow: 0.6, hero: 1.2 } as const;

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The splash waits for this before it opens: the app calls it once its first screen is drawn. */
let signal = () => {};
export const appDrawn = new Promise<void>((r) => (signal = r));
export const markDrawn = () => signal();

/**
 * Intros (the train arriving, rings sweeping in, numbers rolling up) play once per visit.
 * Coming back to a tab shows the finished state; only real changes animate after that.
 * An intro counts as seen once it has finished, so React's dev double-mount still plays it.
 */
const seen = new Set<string>();
export const introSeen = (key: string) => seen.has(key);
export const markIntro = (key: string) => seen.add(key);

/**
 * A burst of confetti from an element. "small" for a single check, "big" for a finished day,
 * station or milestone. Particles are their own compositor layers and are removed when done.
 */
export function burst(origin: Element | null, colors: string[], size: "small" | "big" = "small") {
  if (!origin || reducedMotion()) return;
  const r = origin.getBoundingClientRect();
  if (!r.width && !r.height) return; // hidden (e.g. the other breakpoint's copy)
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const big = size === "big";
  const count = big ? 36 : 10;
  const spread = big ? 190 : 40;

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden;contain:strict";
  document.body.appendChild(layer);

  const tl = gsap.timeline({ onComplete: () => layer.remove() });
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    const w = big ? gsap.utils.random(6, 10) : gsap.utils.random(4, 5.5);
    const round = !big || Math.random() < 0.4;
    p.style.cssText = `position:absolute;left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${round ? w : w * 0.42}px;border-radius:${round ? "50%" : "1.5px"};background:${colors[i % colors.length]};will-change:transform,opacity`;
    layer.appendChild(p);

    const angle = (i / count) * Math.PI * 2 + gsap.utils.random(-0.25, 0.25);
    const dist = gsap.utils.random(spread * 0.5, spread);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - (big ? 70 : 8);
    const flight = big ? gsap.utils.random(0.55, 0.75) : 0.4;

    tl.fromTo(p, { x: 0, y: 0, scale: 0.3, rotation: 0 }, { x: dx, y: dy, scale: 1, rotation: gsap.utils.random(-220, 220), duration: flight, ease: "expo.out" }, 0);
    tl.to(p, { y: `+=${big ? gsap.utils.random(120, 220) : 14}`, opacity: 0, duration: big ? gsap.utils.random(0.8, 1.2) : 0.28, ease: "power2.in" }, flight * 0.7);
  }
}
