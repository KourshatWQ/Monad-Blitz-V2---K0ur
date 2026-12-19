"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Hash } from "viem";
import {
  ArrowRight,
  Building2,
  GitCommitHorizontal,
  Lock,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";
import { type NoteRecord, NoteStatus } from "@/types/ciro";
import {
  calcAnnualizedYield,
  calcCollateralAmount,
  calcDiscountPercent,
  formatDateTR,
  formatUSDC,
  shortenAddress,
} from "@/lib/format";
import { CountdownTimer } from "@/components/CountdownTimer";
import { TwoStepAction } from "@/components/TwoStepAction";

interface FinancierMarketTabProps {
  notes: NoteRecord[];
  isFinancier: boolean;
  allowance: bigint;
  endorseCollateralBps: bigint;
  disabled: boolean;
  onApprove: (amount: bigint) => Promise<Hash>;
  onBuy: (id: bigint) => Promise<Hash>;
}

export function FinancierMarketTab({
  notes,
  isFinancier,
  allowance,
  endorseCollateralBps,
  disabled,
  onApprove,
  onBuy,
}: FinancierMarketTabProps) {
  const [selectedNote, setSelectedNote] = useState<NoteRecord | null>(null);
  const nowUnix = Math.floor(Date.now() / 1000);

  const listedNotes = useMemo(
    () =>
      notes.filter(
        (n) => n.status === NoteStatus.Listed && n.askPrice > 0n && Number(n.maturity) > nowUnix
      ),
    [notes, nowUnix]
  );

  if (!isFinancier) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#0F131A] p-8 sm:p-10">
        <div className="mx-auto max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-[#141A24] text-zinc-400">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-white">
            Kurum Pazarı Yalnızca Onaylı Finans Kurumlarına Açıktır
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Bağlı cüzdan adresi protokolde yetkili finans kurumu (<code className="font-mono-num text-zinc-300">isFinancier</code>)
            olarak kayıtlı değil. Gerçek üründe ve kontrat seviyesinde iskontolu senet alımı yalnızca
            lisanslı banka ve faktoring kuruluşlarınca gerçekleştirilebilir.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/25 px-4 py-2 text-xs text-zinc-400">
            <Building2 className="h-4 w-4 text-emerald-400" />
            Aktif listelenmiş senet sayısı:{" "}
            <span className="font-mono-num font-semibold text-white">{listedNotes.length}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3">
        <div className="flex items-center gap-2.5 text-xs text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            <strong>Onaylı Finans Kurumu Yetkisi Aktif:</strong> Listelenmiş senetleri iskontolu
            satın alarak satıcılara anında mUSDC likiditesi sağlayabilirsiniz.
          </span>
        </div>
        <span className="font-mono-num text-xs text-emerald-300">
          {listedNotes.length} fırsat
        </span>
      </div>

      {listedNotes.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Şu anda Kurum Pazarında listelenmiş aktif senet bulunmuyor.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Senet sahipleri &ldquo;Senetlerim&rdquo; sekmesinden senetlerini iskontolu satışa açabilir.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listedNotes.map((note) => {
            const discountPct = calcDiscountPercent(note.amount, note.askPrice);
            const aprPct = calcAnnualizedYield(note.amount, note.askPrice, note.maturity, nowUnix);
            const netProfit = note.amount - note.askPrice;
            const totalCollateral =
              calcCollateralAmount(note.amount, endorseCollateralBps) *
              BigInt(note.endorsers.length);
            const coveragePct =
              note.amount > 0n
                ? Math.min(100, Math.round((Number(totalCollateral) / Number(note.amount)) * 100))
                : 0;

            return (
              <div
                key={note.id.toString()}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0F131A] p-5 transition hover:border-emerald-500/35"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-sm font-bold text-white">
                        Senet #{note.id.toString()}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-emerald-300">
                        %{discountPct.toFixed(2)} İskonto
                      </span>
                    </div>
                    <CountdownTimer maturity={note.maturity} compact />
                  </div>

                  {/* Rakamlar */}
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.07] bg-[#141A24] p-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Satış Fiyatı (Ödenecek)
                      </span>
                      <p className="mt-1 font-mono-num text-xl font-bold text-emerald-400">
                        {formatUSDC(note.askPrice, { maxDecimals: 0 })}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Vade Tutarı (Alınacak)
                      </span>
                      <p className="mt-1 font-mono-num text-xl font-bold text-white">
                        {formatUSDC(note.amount, { maxDecimals: 0 })}
                      </p>
                    </div>
                  </div>

                  {/* Getiri ve Teminat */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2.5">
                      <span className="block text-[10px] text-zinc-500">Yıllık Getiri</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                        <TrendingUp className="h-3 w-3" />%{aprPct.toFixed(1)}
                      </span>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2.5">
                      <span className="block text-[10px] text-zinc-500">Net Kazanç</span>
                      <span className="mt-0.5 block font-mono-num font-semibold text-zinc-200">
                        +{formatUSDC(netProfit, { showSymbol: false, maxDecimals: 0 })}
                      </span>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2.5">
                      <span className="block text-[10px] text-zinc-500">Teminat Karşılığı</span>
                      <span className="mt-0.5 block font-mono-num font-semibold text-zinc-200">
                        %{coveragePct}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span>
                      Borçlu:{" "}
                      <span className="font-mono-num text-zinc-200">
                        {shortenAddress(note.debtor)}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitCommitHorizontal className="h-3.5 w-3.5 text-emerald-400" />
                      {note.endorsers.length} ciranta · {formatDateTR(note.maturity)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-white/[0.07] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    disabled={disabled}
                    className="flex-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                  >
                    Satın Al
                  </button>
                  <Link
                    href={`/note/${note.id.toString()}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#141A24] px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:text-white"
                  >
                    İncele
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Buy Note 2-Step Modal */}
      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#0F131A] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Senet #{selectedNote.id.toString()} · Kurumsal Alım
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Satıcı ({shortenAddress(selectedNote.owner)}) tutarı anında mUSDC olarak alır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#141A24] p-4 text-xs">
              <div>
                <span className="text-zinc-500">Ödenecek Tutar</span>
                <p className="mt-0.5 font-mono-num text-lg font-bold text-emerald-400">
                  {formatUSDC(selectedNote.askPrice)}
                </p>
              </div>
              <div>
                <span className="text-zinc-500">Vade Tahsilatı</span>
                <p className="mt-0.5 font-mono-num text-lg font-bold text-white">
                  {formatUSDC(selectedNote.amount)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <TwoStepAction
                requiredAmount={selectedNote.askPrice}
                currentAllowance={allowance}
                onApprove={onApprove}
                onSubmit={() => onBuy(selectedNote.id)}
                submitLabel="Senedi Satın Al"
                disabled={disabled}
                onSuccess={() => setTimeout(() => setSelectedNote(null), 900)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
