"use client";

import React from "react";
import type { Address } from "viem";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { type CollateralSeizedEvent, type NoteRecord, NoteStatus } from "@/types/ciro";
import {
  calcCollateralAmount,
  formatShortDateTR,
  formatUSDC,
  shortenAddress,
} from "@/lib/format";
import { getExplorerAddressUrl } from "@/config/contracts";

interface ChainNode {
  key: string;
  role: string;
  address: Address;
  dateUnix?: number;
  collateral?: bigint;
  isDebtor?: boolean;
  isEndorser?: boolean;
  isOwner?: boolean;
  endorserIndex?: number; // 0-based index in note.endorsers
}

interface EndorsementTimelineProps {
  note: NoteRecord;
  endorseCollateralBps: bigint;
  seizedEvents: CollateralSeizedEvent[];
  /** Number of seized events currently revealed during animation (from last endorser backwards) */
  revealedSeizureCount: number;
  isAnimatingSeizure: boolean;
  onReplayAnimation?: () => void;
}

export function EndorsementTimeline({
  note,
  endorseCollateralBps,
  seizedEvents,
  revealedSeizureCount,
  isAnimatingSeizure,
  onReplayAnimation,
}: EndorsementTimelineProps) {
  const defaultCollateral = calcCollateralAmount(note.amount, endorseCollateralBps);

  // Build ordered horizontal chain: Borçlu -> Lehtar/Cirantalar -> Mevcut Sahip / Finansör
  const nodes: ChainNode[] = [];

  // 1. Borçlu
  nodes.push({
    key: `debtor-${note.debtor}`,
    role: "Borçlu",
    address: note.debtor,
    dateUnix: Number(note.issuedAt),
    isDebtor: true,
  });

  // 2. Endorsers (if any)
  if (note.endorsers.length > 0) {
    note.endorsers.forEach((addr, idx) => {
      const isPayee = idx === 0 && addr.toLowerCase() === note.payee.toLowerCase();
      const col = note.endorsementCollaterals?.[addr.toLowerCase()] ?? defaultCollateral;
      const dateUnix = note.endorsementDates?.[addr.toLowerCase()];

      nodes.push({
        key: `endorser-${idx}-${addr}`,
        role: isPayee ? "Lehtar · Ciranta 1" : `Ciranta ${idx + 1}`,
        address: addr,
        dateUnix,
        collateral: col,
        isEndorser: true,
        endorserIndex: idx,
      });
    });
  } else if (note.payee.toLowerCase() !== note.owner.toLowerCase()) {
    nodes.push({
      key: `payee-${note.payee}`,
      role: "Lehtar",
      address: note.payee,
      dateUnix: Number(note.issuedAt),
    });
  }

  // 3. Final owner / Financier (avoid duplicate if already last node)
  const lastNode = nodes[nodes.length - 1];
  const isFinancierOwner =
    note.status === NoteStatus.Financed ||
    ((note.status === NoteStatus.Paid || note.status === NoteStatus.Defaulted) && note.askPrice > 0n);

  if (!lastNode || lastNode.address.toLowerCase() !== note.owner.toLowerCase()) {
    nodes.push({
      key: `owner-${note.owner}`,
      role: isFinancierOwner
        ? "Onaylı Finans Kurumu"
        : note.endorsers.length === 0
        ? "Lehtar · Mevcut Sahip"
        : "Mevcut Sahip",
      address: note.owner,
      dateUnix: note.financedAt ?? (note.endorsers.length === 0 ? Number(note.issuedAt) : undefined),
      isOwner: true,
    });
  } else {
    lastNode.isOwner = true;
  }

  // Map revealed seized events by endorser address (and orderIndex)
  const revealedEvents = seizedEvents.slice(0, revealedSeizureCount);
  const seizedByAddress = new Map<string, { event: CollateralSeizedEvent; stepNumber: number }>();
  revealedEvents.forEach((ev, idx) => {
    const key = ev.endorser.toLowerCase();
    const existing = seizedByAddress.get(key);
    if (existing) {
      seizedByAddress.set(key, {
        event: { ...existing.event, amount: existing.event.amount + ev.amount },
        stepNumber: idx + 1,
      });
    } else {
      seizedByAddress.set(key, { event: ev, stepNumber: idx + 1 });
    }
  });

  const activeSeizedStep =
    isAnimatingSeizure && revealedSeizureCount > 0
      ? seizedEvents[revealedSeizureCount - 1]
      : null;

  const showReverseFlow =
    (note.status === NoteStatus.Defaulted || isAnimatingSeizure) && revealedSeizureCount > 0;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0F131A] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
            Ciro Zinciri Zaman Çizelgesi
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Soldan sağa devir akışı:{" "}
            <span className="text-zinc-200">Borçlu → Lehtar → Cirantalar → Mevcut Sahip</span>
            {showReverseFlow && (
              <span className="ml-2 font-medium text-rose-300">
                · Temerrüt rücu akışı sondan başa aktif
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {note.status === NoteStatus.Defaulted && seizedEvents.length > 0 && onReplayAnimation && (
            <button
              type="button"
              onClick={onReplayAnimation}
              disabled={isAnimatingSeizure}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isAnimatingSeizure ? "animate-spin" : ""}`} />
              Tahsilat Akışını Tekrar Oynat
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Timeline Track */}
      <div className="mt-6 overflow-x-auto pb-4">
        <div className="flex min-w-[760px] items-stretch gap-0">
          {nodes.map((node, index) => {
            const seizedInfo = node.isEndorser
              ? seizedByAddress.get(node.address.toLowerCase())
              : undefined;
            const isCurrentlyHit =
              Boolean(activeSeizedStep) &&
              node.isEndorser &&
              activeSeizedStep?.endorser.toLowerCase() === node.address.toLowerCase();

            const remainingCollateral =
              node.collateral !== undefined && seizedInfo
                ? node.collateral > seizedInfo.event.amount
                  ? node.collateral - seizedInfo.event.amount
                  : 0n
                : undefined;

            // Should the connector to the RIGHT of this node show animated reverse flow?
            const nextNode = nodes[index + 1];
            const railActiveReverse =
              showReverseFlow &&
              index > 0 && // debtor rail doesn't seize from debtor collateral
              nextNode &&
              (Boolean(seizedInfo) ||
                (node.isEndorser &&
                  revealedEvents.some((ev) => {
                    const evIdx = nodes.findIndex(
                      (n) => n.isEndorser && n.address.toLowerCase() === ev.endorser.toLowerCase()
                    );
                    return evIdx >= 0 && evIdx <= index;
                  })));

            let cardBorder = "border-white/[0.1] bg-[#141A24]";
            if (seizedInfo) {
              cardBorder = "border-rose-500/60 bg-rose-500/[0.08]";
            } else if (note.status === NoteStatus.Paid && node.isEndorser) {
              cardBorder = "border-emerald-500/40 bg-emerald-500/[0.06]";
            } else if (node.isOwner) {
              cardBorder = "border-emerald-500/45 bg-emerald-500/[0.08]";
            }

            return (
              <React.Fragment key={node.key}>
                {/* Node Card */}
                <div
                  className={`relative flex w-56 shrink-0 flex-col justify-between rounded-xl border p-4 transition-all duration-300 ${cardBorder} ${
                    isCurrentlyHit ? "animate-seize-ring scale-[1.02]" : ""
                  }`}
                >
                  {/* Top Step Pill */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          seizedInfo
                            ? "text-rose-300"
                            : node.isOwner
                            ? "text-emerald-300"
                            : "text-zinc-400"
                        }`}
                      >
                        {node.role}
                      </span>
                      <span className="font-mono-num text-[10px] text-zinc-500">
                        #{index + 1}
                      </span>
                    </div>

                    {/* Address */}
                    <a
                      href={getExplorerAddressUrl(node.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-white hover:text-emerald-300"
                    >
                      {shortenAddress(node.address, 5)}
                      <ExternalLink className="h-3 w-3 text-zinc-500" />
                    </a>

                    {/* Date */}
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {node.dateUnix ? formatShortDateTR(node.dateUnix) : "Zincir Kaydı"}
                    </p>
                  </div>

                  {/* Collateral / Status footer inside node */}
                  <div className="mt-4 border-t border-white/[0.07] pt-3">
                    {node.isDebtor && (
                      <div className="text-[11px] text-zinc-400">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Sorumluluk
                        </span>
                        <span className="font-mono-num font-semibold text-zinc-200">
                          {formatUSDC(note.amount, { maxDecimals: 0 })}
                        </span>
                      </div>
                    )}

                    {node.isEndorser && node.collateral !== undefined && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-500">Teminat</span>
                          <span className="font-mono-num font-semibold text-zinc-200">
                            {formatUSDC(node.collateral, { maxDecimals: 0 })}
                          </span>
                        </div>

                        {seizedInfo ? (
                          <div className="animate-float-in space-y-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-rose-200">
                              <span className="inline-flex items-center gap-1">
                                <ShieldAlert className="h-3 w-3" />
                                Sıra #{seizedInfo.stepNumber}
                              </span>
                              <span className="font-mono-num">
                                -{formatUSDC(seizedInfo.event.amount, { showSymbol: false, maxDecimals: 0 })}
                              </span>
                            </div>
                            <p className="text-[10px] text-rose-200/80">
                              {remainingCollateral && remainingCollateral > 0n
                                ? `Kalan ${formatUSDC(remainingCollateral, { maxDecimals: 0 })} iade edildi`
                                : "Teminatın tamamı tahsil edildi"}
                            </p>
                          </div>
                        ) : note.status === NoteStatus.Paid ? (
                          <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2 py-1 text-[11px] font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Teminat İade Edildi
                          </div>
                        ) : (
                          <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-black/25 px-2 py-1 text-[11px] text-zinc-400">
                            <Lock className="h-3 w-3 text-emerald-400" />
                            Kontratta Kilitli
                          </div>
                        )}
                      </div>
                    )}

                    {node.isOwner && !node.isEndorser && (
                      <div className="space-y-1">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          {note.status === NoteStatus.Defaulted
                            ? "Tahsilat Alıcısı"
                            : "Alacak Hakkı"}
                        </span>
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {note.status === NoteStatus.Defaulted && revealedEvents.length > 0
                            ? `+${formatUSDC(
                                revealedEvents.reduce((s, e) => s + e.amount, 0n),
                                { maxDecimals: 0 }
                              )}`
                            : note.status === NoteStatus.Paid
                            ? "Tam Ödeme Alındı"
                            : "Aktif Hak Sahibi"}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Connector Rail between nodes */}
                {index < nodes.length - 1 && (
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center px-1">
                    {railActiveReverse ? (
                      <div className="w-full space-y-1">
                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-rose-500/20">
                          <div className="animate-reverse-flow absolute inset-y-0 w-10 rounded-full bg-gradient-to-r from-rose-400 via-rose-500 to-transparent" />
                        </div>
                        <div className="flex items-center justify-center text-rose-400">
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex w-full items-center">
                        <div className="h-px flex-1 bg-white/[0.15]" />
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      </div>
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Direction Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
          Normal Devir Yönü (Ciro Zinciri)
        </span>
        <span className="inline-flex items-center gap-1.5 text-rose-300/90">
          <ArrowLeft className="h-3.5 w-3.5" />
          Temerrüt Tahsilat Yönü (Son Cirantadan İlk Lehtara Doğru)
        </span>
      </div>
    </div>
  );
}
