"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const SPLASH_STORAGE_KEY = "luxx_splash_seen";
const LIFT_AT_MS = 3250; // Starts 0.75s upward curtain lift at 3.25s => 4.0s total
const HIDE_AFTER_LIFT_MS = 780;

type SplashPhase = "idle" | "showing" | "lifting" | "done";

export function SplashScreen() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<SplashPhase>("idle");
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  const clearScheduled = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const dismiss = useCallback(() => {
    clearScheduled();
    try {
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing modes
    }
    setPhase("lifting");
    const hideId = window.setTimeout(() => {
      setPhase("done");
    }, HIDE_AFTER_LIFT_MS);
    timersRef.current.push(hideId);
  }, [clearScheduled]);

  useEffect(() => {
    if (pathname !== "/") return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    try {
      if (window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {
      // Proceed once if sessionStorage is unavailable
    }

    rafRef.current = window.requestAnimationFrame(() => {
      setPhase("showing");
    });

    const liftId = window.setTimeout(() => {
      setPhase("lifting");
      const hideId = window.setTimeout(() => {
        setPhase("done");
      }, HIDE_AFTER_LIFT_MS);
      timersRef.current.push(hideId);
    }, LIFT_AT_MS);

    timersRef.current.push(liftId);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearScheduled();
    };
  }, [pathname, clearScheduled, dismiss]);

  if (phase !== "showing" && phase !== "lifting") return null;

  const lifting = phase === "lifting";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Welcome to Luxx"
      onClick={dismiss}
      className={`splash-curtain fixed inset-0 z-[120] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-charcoal px-6 select-none ${
        lifting ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      {/* Subtle warm ambient gold halo */}
      <div
        aria-hidden="true"
        className="splash-glow pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(222,148,1,0.16)_0%,rgba(222,148,1,0.04)_42%,transparent_72%)]"
      />

      {/* Minimalist animated wine goblet + rising sparkle */}
      <div className="relative flex flex-col items-center">
        <svg
          width="88"
          height="112"
          viewBox="0 0 88 112"
          fill="none"
          aria-hidden="true"
          className="overflow-visible"
        >
          <defs>
            <clipPath id="luxx-goblet-clip">
              <path d="M20 24H68L64.8 49.5C63.6 60.4 55 68.5 44 68.5C33 68.5 24.4 60.4 23.2 49.5L20 24Z" />
            </clipPath>
            <linearGradient id="luxx-wine-grad" x1="44" y1="36" x2="44" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f2b84b" />
              <stop offset="55%" stopColor="#de9401" />
              <stop offset="100%" stopColor="#8a5a00" />
            </linearGradient>
          </defs>

          {/* Animated golden pour inside the goblet */}
          <g clipPath="url(#luxx-goblet-clip)">
            <g className="splash-wine-fill">
              <path
                d="M14 45C24 41 34 49 44 45C54 41 64 49 74 45V72H14V45Z"
                fill="url(#luxx-wine-grad)"
              />
            </g>
          </g>

          {/* Drawn wine glass bowl outline */}
          <path
            d="M20 24H68L64.8 49.5C63.6 60.4 55 68.5 44 68.5C33 68.5 24.4 60.4 23.2 49.5L20 24Z"
            stroke="#de9401"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="splash-glass-stroke"
          />

          {/* Stem & base */}
          <path
            d="M44 68.5V96"
            stroke="#de9401"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="splash-glass-stroke"
          />
          <path
            d="M28 96H60"
            stroke="#de9401"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="splash-glass-stroke"
          />

          {/* Fine sparkle above rim */}
          <g className="splash-spark">
            <path
              d="M44 8L45.4 12.6L50 14L45.4 15.4L44 20L42.6 15.4L38 14L42.6 12.6L44 8Z"
              fill="#F8F5EF"
              fillOpacity="0.9"
            />
            <circle cx="57" cy="18" r="1.4" fill="#de9401" />
            <circle cx="31" cy="16" r="1" fill="#F8F5EF" fillOpacity="0.7" />
          </g>
        </svg>

        {/* LUXX Display Wordmark with subtle liquid gold shimmer */}
        <h1 className="splash-wordmark mt-6 pl-[0.42em] font-display text-6xl font-semibold uppercase leading-none sm:text-7xl">
          Luxx
        </h1>

        {/* Hairline gold curtain progress bar */}
        <div className="mt-7 h-px w-48 overflow-hidden bg-gold/20 sm:w-56">
          <div className="splash-hairline h-full w-full bg-gold" />
        </div>
      </div>

      {/* Subtle golden bottom hem on the lifting curtain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent"
      />
    </div>
  );
}
