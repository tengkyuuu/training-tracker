"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderSVG } from "uqr";
import type { Sync } from "@/lib/store";
import { CODE_RE, normalizeCode } from "@/lib/sync";
import { useInstall } from "@/lib/install";
import { Mark } from "./ui";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";

const HIDE_KEY = "training-tracker:install-hidden";

/** Accepts a full sync link or just the code. */
export const readCode = (s: string) => normalizeCode(s.includes("sync=") ? s.split("sync=")[1].split("&")[0] : s);

function Phone() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.6" />
      <path d="M12 7v6M9.5 10.8L12 13.3l2.5-2.5M10.8 18.3h2.4" />
    </svg>
  );
}

/** Sidebar link on a laptop. Hidden inside the installed app. */
export function InstallLink({ onClick, small }: { onClick: () => void; small?: boolean }) {
  const { standalone } = useInstall();
  if (standalone) return null;
  return (
    <button
      onClick={onClick}
      title={small ? "Get the phone app" : undefined}
      className="flex min-h-11 items-center gap-3 overflow-hidden whitespace-nowrap rounded-full px-4 py-2 text-left text-[15px] font-medium text-soft transition-colors hover:bg-panel hover:text-ink"
    >
      <span className="shrink-0">
        <Phone />
      </span>
      <span className={small ? "sr-only" : ""}>Get the phone app</span>
    </button>
  );
}

/** A dismissible card on Today, only on a phone browser. */
export function InstallCard({ onClick }: { onClick: () => void }) {
  const { standalone, device, installed } = useInstall();
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === "1");
  if (standalone || installed || hidden || device === "computer") return null;
  return (
    <section aria-label="Install the app" className="sheet mb-7 flex items-center gap-3.5 p-4">
      <Mark size={40} />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-bold">Get the app</span>
        <span className="block text-[13px] text-soft">Opens like any other app</span>
      </span>
      <button onClick={onClick} className="cobalt shrink-0 rounded-full px-4 py-2.5 text-[14px] font-semibold active:scale-95">
        Install
      </button>
      <button
        onClick={() => {
          localStorage.setItem(HIDE_KEY, "1");
          setHidden(true);
        }}
        aria-label="Hide this"
        className="-mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-soft hover:text-ink"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </section>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="mt-5 space-y-3.5">
      {items.map((x, i) => (
        <li key={i} className="flex gap-3 text-[15px] leading-snug">
          <span className="pressed grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold">{i + 1}</span>
          <span className="pt-0.5">{x}</span>
        </li>
      ))}
    </ol>
  );
}

const B = ({ children }: { children: React.ReactNode }) => <strong className="font-bold">{children}</strong>;

export function InstallSheet({ sync, close }: { sync: Sync; close: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const { canPrompt, device, installed, install } = useInstall();
  const [copied, setCopied] = useState(false);
  const { code, ensure } = sync;

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.25 });
      gsap.from(".panel", { y: 32, opacity: 0, duration: 0.45, ease: EASE });
    },
    { scope: root },
  );

  // the installed app joins the same progress, so there has to be a code to hand over
  useEffect(() => ensure(), [ensure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  useEffect(() => {
    root.current?.querySelector<HTMLButtonElement>(".panel button")?.focus();
  }, []);

  const link = `${window.location.origin}/?${code ? `sync=${code}&` : ""}install=1`;
  const qr = useMemo(() => renderSVG(link, { border: 1, whiteColor: "#ffffff", blackColor: "#242a32", ecc: "M" }), [link]);

  let body: React.ReactNode;
  if (installed) {
    body = <p className="mt-4 text-[15px] leading-snug">Installed. Open Training Line from your home screen. Your progress is already in it.</p>;
  } else if (device === "ios") {
    body = (
      <>
        <Steps
          items={[
            <>
              Tap <B>Share</B>, the square with an arrow. On newer iPhones it&rsquo;s inside the <B>•••</B> menu.
            </>,
            <>
              Scroll down and tap <B>Add to Home Screen</B>, then <B>Add</B>.
            </>,
            <>Open Training Line from your home screen. It links itself to your progress.</>,
          ]}
        />
        {code && (
          <p className="mt-5 text-[13px] leading-snug text-soft">
            If the app asks for a code, paste this one.{" "}
            <button
              onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}
              className="font-semibold text-accent-ink"
            >
              {copied ? "Copied" : "Copy my code"}
            </button>
          </p>
        )}
      </>
    );
  } else if (device === "android") {
    body = canPrompt ? (
      <>
        <p className="mt-3 text-[15px] leading-snug text-soft">It gets its own icon, opens full screen and works offline. Your progress comes with it.</p>
        <button onClick={install} className="cobalt mt-5 w-full rounded-full py-3.5 font-semibold active:scale-[0.98]">
          Install Training Line
        </button>
      </>
    ) : (
      <Steps
        items={[
          <>
            Open this page in <B>Chrome</B> if you aren&rsquo;t already.
          </>,
          <>
            Tap the <B>⋮</B> menu, then <B>Add to Home screen</B> or <B>Install app</B>.
          </>,
          <>Open Training Line from your home screen. Your progress is already in it.</>,
        ]}
      />
    );
  } else {
    body = (
      <>
        <div
          className="mx-auto mt-5 size-[196px] overflow-hidden rounded-[18px] bg-white p-2 [&>svg]:block [&>svg]:size-full"
          role="img"
          aria-label="QR code that opens Training Line on your phone"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <Steps
          items={[
            <>Point your phone&rsquo;s camera at this code and open the link.</>,
            <>Follow the install steps it shows for your phone.</>,
          ]}
        />
        {code && (
          <p className="mt-5 text-[13px] leading-snug text-soft">
            The code links your phone to this progress. Only scan it with your own devices, and don&rsquo;t share a picture of it.
          </p>
        )}
        {canPrompt && (
          <button onClick={install} className="raised mt-5 w-full rounded-full py-3.5 font-semibold text-accent-ink active:scale-[0.98]">
            Install on this computer too
          </button>
        )}
      </>
    );
  }

  return (
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="panel relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-md overflow-y-auto rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="install-title" className="text-[22px] font-bold tracking-[-0.03em]">
            {device === "computer" ? "Get it on your phone" : "Install the app"}
          </h2>
          <button onClick={close} aria-label="Close" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-soft hover:bg-well hover:text-ink">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {body}
      </div>
    </div>
  );
}

/** First open of an installed iPhone app that didn't receive a code: ask before starting a separate copy. */
export function ConnectPrompt({ sync }: { sync: Sync }) {
  const [input, setInput] = useState("");
  const code = readCode(input);
  const ok = CODE_RE.test(code);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div role="dialog" aria-modal="true" aria-labelledby="connect-title" className="relative m-3 w-full max-w-md rounded-[28px] bg-panel p-6 shadow-[var(--shadow-lift)]">
        <h2 id="connect-title" className="text-[22px] font-bold tracking-[-0.03em]">
          Bring in your progress
        </h2>
        <p className="mt-1.5 text-[15px] leading-snug text-soft">
          Paste your sync code. You&rsquo;ll find it under Sync &amp; backup on your laptop or in Safari.
        </p>
        <form
          className="mt-4 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) sync.connect(code);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Sync code or link"
            aria-label="Sync code or link"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="pressed w-full rounded-[14px] border border-transparent px-3.5 py-3 text-[16px] outline-none placeholder:text-soft focus:border-accent"
          />
          <button disabled={!ok} className="cobalt w-full rounded-full py-3.5 font-semibold active:scale-[0.98]">
            Link this app
          </button>
        </form>
        <button onClick={sync.startNew} className="mt-2 w-full py-2.5 text-[14px] font-semibold text-soft hover:text-ink">
          I don&rsquo;t have one, start here
        </button>
      </div>
    </div>
  );
}
