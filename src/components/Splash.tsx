"use client";

import { useRef, useState } from "react";
import { preload } from "react-dom";
import { appDrawn, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import { Mark } from "./ui";

const NAME = "Training Line";
const R = 56;
const IN = "M-260 -44H-150L-106 0H0";
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * The opening, once per launch. The entrance is CSS (globals.css), so it starts with the first
 * paint instead of waiting for scripts. When it has played and the app is drawn underneath, the
 * station ring widens into a window onto it. A tap skips ahead.
 */
export default function Splash() {
  preload("/mark.png", { as: "image", crossOrigin: "anonymous" });
  const root = useRef<HTMLDivElement>(null);
  const skip = useRef(() => {});
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const el = root.current!;
      let live = true;
      const finish = () => {
        sessionStorage.setItem("splash", "1");
        setGone(true);
      };
      if (document.documentElement.dataset.splash === "off") return finish();

      // hold the app's own entrances until there is something to see them through
      gsap.globalTimeline.pause();
      const played = Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)).catch(() => {});
      const skipped = new Promise<void>((r) => (skip.current = r));

      Promise.all([appDrawn, Promise.race([played, skipped, wait(3000)])]).then(() => {
        if (!live) return;
        gsap.globalTimeline.resume();
        if (reducedMotion()) return finish();

        // a tap can land mid-entrance: jump to its end so nothing fights the exit
        el.getAnimations({ subtree: true }).forEach((a) => a.finish());
        const { width, height } = el.getBoundingClientRect();
        const ring = el.querySelector<SVGCircleElement>(".splash-ring")!;
        const hole = { r: 0 };
        el.dataset.open = "";
        gsap
          .timeline({ onComplete: finish })
          .to(".splash-mark", { scale: 0.6, opacity: 0, duration: 0.22, ease: "power2.in" }, 0)
          .to(".splash-name", { y: 14, opacity: 0, duration: 0.24, ease: "power2.in" }, 0)
          .to(hole, { r: R, duration: 0.22, ease: "power2.in", onUpdate: () => el.style.setProperty("--hole", `${hole.r}px`) }, 0.08)
          .to(
            hole,
            {
              r: Math.hypot(width / 2, height * 0.56) + 12,
              duration: 0.75,
              ease: "expo.inOut",
              onUpdate: () => {
                el.style.setProperty("--hole", `${hole.r}px`);
                ring.setAttribute("r", String(hole.r + 3));
              },
            },
            0.3,
          );
      });

      return () => {
        live = false;
        gsap.globalTimeline.resume();
      };
    },
    { scope: root },
  );

  if (gone) return null;

  return (
    <div ref={root} className="splash" aria-hidden onClick={() => skip.current()}>
      <div className="splash-stage">
        <svg viewBox="-1200 -200 2400 400" width="2400" height="400" className="-left-[1200px] -top-[200px] max-w-none" fill="none" strokeWidth="13" strokeLinejoin="round">
          <path d="M-1200 -44H-150L-106 0H106L150 44H1200" stroke="color-mix(in srgb, var(--ink) 17%, var(--paper))" />
          <path d="M-1200 -44H-260" stroke="var(--ink)" />
          <path className="splash-line" d={IN} pathLength="1" stroke="var(--ink)" />
          <circle r={R} fill="var(--paper)" stroke="color-mix(in srgb, var(--ink) 17%, var(--paper))" strokeWidth="6" />
          <circle className="splash-ring" r={R} pathLength="1" stroke="var(--ink)" strokeWidth="6" transform="rotate(180)" />
        </svg>
        <span className="splash-wave" />
        <span className="splash-dot" />
        <span className="splash-mark">
          <Mark size={72} />
        </span>
        <span className="splash-name">
          {[...NAME].map((c, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>
              {c}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
