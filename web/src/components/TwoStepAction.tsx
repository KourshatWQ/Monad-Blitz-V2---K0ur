"use client";

import React, { useState } from "react";
import type { Hash } from "viem";
import { ArrowRight, Check, ExternalLink, Loader2 } from "lucide-react";
import { formatUSDC, shortenAddress } from "@/lib/format";
import { translateContractError } from "@/lib/errors";
import { getExplorerTxUrl } from "@/config/contracts";

interface TwoStepActionProps {
  requiredAmount: bigint;
  currentAllowance: bigint;
  onApprove: (amount: bigint) => Promise<Hash>;
  onSubmit: () => Promise<Hash>;
  submitLabel: string;
  disabled?: boolean;
  disabledReason?: string;
  onSuccess?: (hash: Hash) => void;
}

export function TwoStepAction({
  requiredAmount,
  currentAllowance,
  onApprove,
  onSubmit,
  submitLabel,
  disabled = false,
  disabledReason,
  onSuccess,
}: TwoStepActionProps) {
  const [approving, setApproving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvedLocally, setApprovedLocally] = useState(false);
  const [approveHash, setApproveHash] = useState<Hash | null>(null);
  const [submitHash, setSubmitHash] = useState<Hash | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isApproved = currentAllowance >= requiredAmount || approvedLocally;

  const handleApprove = async () => {
    setError(null);
    setApproving(true);
    try {
      const hash = await onApprove(requiredAmount);
      setApproveHash(hash);
      setApprovedLocally(true);
    } catch (err) {
      setError(translateContractError(err));
    } finally {
      setApproving(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const hash = await onSubmit();
      setSubmitHash(hash);
      onSuccess?.(hash);
    } catch (err) {
      setError(translateContractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs">
        <span className="text-zinc-400">Gerekli mUSDC Tutarı</span>
        <span className="font-mono-num font-semibold text-white">
          {formatUSDC(requiredAmount)}
        </span>
      </div>

      {/* İki adımlı buton akışı: Onayla → Gönder */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <button
          type="button"
          onClick={handleApprove}
          disabled={disabled || isApproved || approving || submitting}
          className={`flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
            isApproved
              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300 cursor-default"
              : "border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          }`}
        >
          {approving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Onaylanıyor...
            </>
          ) : isApproved ? (
            <>
              <Check className="h-3.5 w-3.5" />
              1. Onaylandı
            </>
          ) : (
            <>1. Onayla (mUSDC İzni)</>
          )}
        </button>

        <div className="hidden sm:flex justify-center text-zinc-600">
          <ArrowRight className="h-4 w-4" />
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled || !isApproved || approving || submitting}
          className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Gönderiliyor...
            </>
          ) : (
            <>2. Gönder · {submitLabel}</>
          )}
        </button>
      </div>

      {disabled && disabledReason && (
        <p className="text-xs text-zinc-400">{disabledReason}</p>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {(approveHash || submitHash) && (
        <div className="space-y-1 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-[11px]">
          {approveHash && (
            <div className="flex items-center justify-between text-zinc-300">
              <span>Onay Tx: {shortenAddress(approveHash, 6)}</span>
              <a
                href={getExplorerTxUrl(approveHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
              >
                Explorer <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
          {submitHash && (
            <div className="flex items-center justify-between text-emerald-300 font-medium">
              <span>İşlem Tx: {shortenAddress(submitHash, 6)}</span>
              <a
                href={getExplorerTxUrl(submitHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
              >
                Explorer <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
