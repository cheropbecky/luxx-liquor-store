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

      {/* Large cursive Luxx wordmark with golden shine sweep */}
      <div className="relative flex flex-col items-center">
        <h1 className="splash-wordmark px-4 py-2 text-8xl font-normal leading-none sm:text-9xl md:text-[11rem]">
          Luxx
        </h1>

        {/* Subtle golden hairline timing sweep */}
        <div className="mt-4 h-px w-44 overflow-hidden bg-gold/20 sm:w-64">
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
