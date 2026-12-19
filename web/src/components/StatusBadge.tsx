import React from "react";
import { NoteStatus } from "@/types/ciro";
import { STATUS_META } from "@/lib/format";

interface StatusBadgeProps {
  status: NoteStatus;
  isOverdue?: boolean;
  size?: "sm" | "md";
}

export function StatusBadge({ status, isOverdue = false, size = "sm" }: StatusBadgeProps) {
  const meta = STATUS_META[status] ?? STATUS_META[NoteStatus.Active];
  const padding = size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]";

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${padding} ${meta.badgeClass}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
        {meta.label}
      </span>
      {isOverdue && status !== NoteStatus.Paid && status !== NoteStatus.Defaulted && (
        <span
          className={`inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 font-semibold text-rose-300 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
          Vadesi Geçti
        </span>
      )}
    </div>
  );
}
