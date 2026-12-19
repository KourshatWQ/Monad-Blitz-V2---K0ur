"use client";

import React, { useEffect, useState } from "react";
import { Clock, AlertOctagon } from "lucide-react";
import { formatRemainingTime } from "@/lib/format";

interface CountdownTimerProps {
  maturity: bigint;
  compact?: boolean;
}

export function CountdownTimer({ maturity, compact = false }: CountdownTimerProps) {
  const [nowUnix, setNowUnix] = useState<number>(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = setInterval(() => {
      setNowUnix(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const rem = formatRemainingTime(maturity, nowUnix);

  if (rem.expired) {
    if (compact) {
      return (
        <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-rose-400">
          <AlertOctagon className="h-3.5 w-3.5" />
          Vade Doldu
        </span>
      );
    }
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3.5 py-2 text-rose-300">
        <AlertOctagon className="h-4 w-4 shrink-0" />
        <span className="text-sm font-semibold">Vade Doldu</span>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono-num text-xs text-zinc-300">
        <Clock className="h-3.5 w-3.5 text-emerald-400" />
        {rem.days > 0 ? `${rem.days}g ` : ""}
        {pad(rem.hours)}:{pad(rem.minutes)}:{pad(rem.seconds)}
      </span>
    );
  }

  const cells = [
    { label: "GÜN", value: pad(rem.days) },
    { label: "SAAT", value: pad(rem.hours) },
    { label: "DK", value: pad(rem.minutes) },
    { label: "SN", value: pad(rem.seconds) },
  ];

  return (
    <div className="flex items-center gap-2">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="flex min-w-[54px] flex-col items-center rounded-lg border border-white/[0.08] bg-[#141A24] px-2.5 py-1.5"
        >
          <span className="font-mono-num text-lg font-bold text-white leading-tight">
            {cell.value}
          </span>
          <span className="text-[9px] font-semibold tracking-wider text-zinc-500">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
}
