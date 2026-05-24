"use client";

import { useEffect, useState } from "react";

type CountdownTimerProps = {
  expiresAt: string;
  onExpired?: () => void;
};

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Expired";

  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function CountdownTimer({ expiresAt, onExpired }: CountdownTimerProps) {
  const [remainingMs, setRemainingMs] = useState(
    () => new Date(expiresAt).getTime() - Date.now(),
  );

  useEffect(() => {
    const tick = () => {
      const next = new Date(expiresAt).getTime() - Date.now();
      setRemainingMs(next);
      if (next <= 0) {
        onExpired?.();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt, onExpired]);

  const expired = remainingMs <= 0;

  return (
    <p
      className={`text-sm font-medium ${expired ? "text-amber-700" : "text-emerald-700"}`}
      aria-live="polite"
    >
      {expired ? "Reservation expired" : `Expires in ${formatRemaining(remainingMs)}`}
    </p>
  );
}
