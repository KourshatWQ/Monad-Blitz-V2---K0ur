"use client";

import React from "react";
import { CheckCircle2, ExternalLink, X } from "lucide-react";
import { useNotifications } from "@/context/NotificationContext";
import { getExplorerTxUrl } from "@/config/contracts";
import { shortenAddress } from "@/lib/format";

export function TxToastStack() {
  const { notifications, dismissNotification } = useNotifications();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {notifications.map((n) => (
        <div
          key={n.id}
          className="animate-float-in rounded-xl border border-emerald-500/30 bg-[#0F131A]/95 p-4 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">{n.title}</p>
              {n.description && (
                <p className="mt-0.5 text-xs text-zinc-400">{n.description}</p>
              )}
              <div className="mt-2 flex items-center justify-between gap-2 rounded-md bg-black/30 px-2.5 py-1.5">
                <span className="font-mono-num text-[11px] text-zinc-400">
                  Tx: {shortenAddress(n.hash, 6)}
                </span>
                <a
                  href={getExplorerTxUrl(n.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Explorer
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(n.id)}
              className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 cursor-pointer"
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
