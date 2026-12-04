"use client";

import { useEffect, useState } from "react";

// Target launch date: Dec 4, 2026 13:30 (IST)
const LAUNCH_TIMESTAMP = new Date("2026-12-04T13:30:00+05:30").getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeTimeLeft(now: number): TimeLeft {
  const diff = Math.max(0, LAUNCH_TIMESTAMP - now);
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function LaunchCountdown() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const tick = () => setTimeLeft(computeTimeLeft(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const units = [
    { label: "Days", value: timeLeft ? String(timeLeft.days).padStart(2, "0") : "--" },
    { label: "Hours", value: timeLeft ? String(timeLeft.hours).padStart(2, "0") : "--" },
    { label: "Minutes", value: timeLeft ? String(timeLeft.minutes).padStart(2, "0") : "--" },
    { label: "Seconds", value: timeLeft ? String(timeLeft.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <div aria-label="Launch countdown" className="grid grid-cols-4 gap-3 sm:gap-4 max-w-md mx-auto w-full">
      {units.map((unit) => (
        <div
          key={unit.label}
          className="flex flex-col items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-3.5 shadow-xs transition-transform hover:-translate-y-0.5"
        >
          <span className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tabular-nums text-[var(--color-primary)]">
            {unit.value}
          </span>
          <span className="mt-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
