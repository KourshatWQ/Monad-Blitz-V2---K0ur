"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Address, Hash } from "viem";
import {
  AlertOctagon,
  ArrowRight,
  Banknote,
  ExternalLink,
  GitCommitHorizontal,
  Loader2,
  Repeat,
  Tag,
  X,
} from "lucide-react";
import { type NoteRecord, NoteStatus } from "@/types/ciro";
import {
  calcAnnualizedYield,
  calcCollateralAmount,
  calcDiscountPercent,
  formatDateTR,
  formatUSDC,
  parseUSDC,
  shortenAddress,
} from "@/lib/format";
import { getExplorerTxUrl, isValidAddress } from "@/config/contracts";
import { translateContractError } from "@/lib/errors";
import { StatusBadge } from "@/components/StatusBadge";
import { CountdownTimer } from "@/components/CountdownTimer";
import { TwoStepAction } from "@/components/TwoStepAction";

interface MyNotesTabProps {
  notes: NoteRecord[];
  activeAddress?: Address;
  allowance: bigint;
  endorseCollateralBps: bigint;
  disabled: boolean;
  onApprove: (amount: bigint) => Promise<Hash>;
  onEndorse: (id: bigint, to: Address) => Promise<Hash>;
  onList: (id: bigint, askPrice: bigint) => Promise<Hash>;
  onCancelListing: (id: bigint) => Promise<Hash>;
  onRepay: (id: bigint) => Promise<Hash>;
}

type ActionModalState =
  | { type: "endorse"; note: NoteRecord }
  | { type: "list"; note: NoteRecord }
  | { type: "repay"; note: NoteRecord }
  | null;

export function MyNotesTab({
  notes,
  activeAddress,
  allowance,
  endorseCollateralBps,
  disabled,
  onApprove,
  onEndorse,
  onList,
  onCancelListing,
  onRepay,
}: MyNotesTabProps) {
  const [filter, setFilter] = useState<"all" | "owned" | "debtor">("all");
  const [modal, setModal] = useState<ActionModalState>(null);

  // Form states inside drawers
  const [endorseTo, setEndorseTo] = useState("");
  const [askPriceInput, setAskPriceInput] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<bigint | null>(null);
  const [listSubmitting, setListSubmitting] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [listTxHash, setListTxHash] = useState<Hash | null>(null);

  const nowUnix = Math.floor(Date.now() / 1000);

  const myNotes = useMemo(() => {
    if (!activeAddress) return [];
    const me = activeAddress.toLowerCase();
    return notes.filter((n) => {
      const isOwner = n.owner.toLowerCase() === me;
      const isDebtor = n.debtor.toLowerCase() === me;
      if (filter === "owned") return isOwner;
      if (filter === "debtor") return isDebtor;
      return isOwner || isDebtor;
    });
  }, [activeAddress, filter, notes]);

  const openEndorse = (note: NoteRecord) => {
    setEndorseTo("");
    setModal({ type: "endorse", note });
  };

  const openList = (note: NoteRecord) => {
    const defaultAsk = (note.amount * 94n) / 100n;
    setAskPriceInput((Number(defaultAsk) / 1_000_000).toFixed(0));
    setListError(null);
    setListTxHash(null);
    setModal({ type: "list", note });
  };

  const openRepay = (note: NoteRecord) => {
    setModal({ type: "repay", note });
  };

  const handleCancelListing = async (note: NoteRecord) => {
    setActionLoadingId(note.id);
    try {
      await onCancelListing(note.id);
    } catch {
      // toast/error handled
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleListSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal || modal.type !== "list") return;
    setListError(null);
    const parsed = parseUSDC(askPriceInput);
    if (!parsed || parsed <= 0n || parsed >= modal.note.amount) {
      setListError("Satış fiyatı sıfırdan büyük ve senet tutarından düşük olmalıdır.");
      return;
    }
    setListSubmitting(true);
    try {
      const hash = await onList(modal.note.id, parsed);
      setListTxHash(hash);
      setTimeout(() => setModal(null), 900);
    } catch (err) {
      setListError(translateContractError(err));
    } finally {
      setListSubmitting(false);
    }
  };

  const parsedAskPrice = modal?.type === "list" ? parseUSDC(askPriceInput) : null;

  return (
    <div className="space-y-5">
      {/* Sub-filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0F131A] p-1">
          {[
            { id: "all" as const, label: "Tüm Senetlerim" },
            { id: "owned" as const, label: "Sahibi Olduklarım" },
            { id: "debtor" as const, label: "Borçlusu Olduklarım" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === tab.id
                  ? "bg-white/[0.09] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono-num text-xs text-zinc-500">
          {myNotes.length} senet listeleniyor
        </span>
      </div>

      {myNotes.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Bu görünümde henüz senet bulunmuyor.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            &ldquo;Senet Düzenle&rdquo; sekmesinden yeni bir ticari senet oluşturabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {myNotes.map((note) => {
            const me = activeAddress?.toLowerCase();
            const isOwner = note.owner.toLowerCase() === me;
            const isDebtor = note.debtor.toLowerCase() === me;
            const isOverdue = Number(note.maturity) <= nowUnix;
            const canEndorseOrList = isOwner && note.status === NoteStatus.Active && !isOverdue;
            const canCancel = isOwner && note.status === NoteStatus.Listed;
            const canRepay =
              isDebtor &&
              note.status !== NoteStatus.Paid &&
              note.status !== NoteStatus.Defaulted;
            const canClaimDefault =
              isOwner &&
              isOverdue &&
              note.status !== NoteStatus.Paid &&
              note.status !== NoteStatus.Defaulted;

            return (
              <div
                key={note.id.toString()}
                className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5 transition hover:border-white/[0.15]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-sm font-bold text-white">
                        Senet #{note.id.toString()}
                      </span>
                      <StatusBadge status={note.status} isOverdue={isOverdue} />
                      {isOwner && (
                        <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                          Sahibi
                        </span>
                      )}
                      {isDebtor && (
                        <span className="rounded-md border border-white/[0.12] bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-300">
                          Borçlu
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Tutar
                        </span>
                        <span className="font-mono-num text-2xl font-bold text-white">
                          {formatUSDC(note.amount)}
                        </span>
                      </div>
                      {note.status === NoteStatus.Listed && note.askPrice > 0n && (
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                            Satış Fiyatı
                          </span>
                          <span className="font-mono-num text-base font-semibold text-emerald-400">
                            {formatUSDC(note.askPrice)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-400">
                      <span>
                        Borçlu:{" "}
                        <span className="font-mono-num text-zinc-200">
                          {shortenAddress(note.debtor)}
                        </span>
                      </span>
                      <span>
                        Sahip:{" "}
                        <span className="font-mono-num text-zinc-200">
                          {shortenAddress(note.owner)}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitCommitHorizontal className="h-3.5 w-3.5 text-emerald-400" />
                        {note.endorsers.length} ciranta
                      </span>
                      <span>Vade: {formatDateTR(note.maturity)}</span>
                      {note.status !== NoteStatus.Paid && note.status !== NoteStatus.Defaulted && (
                        <CountdownTimer maturity={note.maturity} compact />
                      )}
                    </div>
                  </div>

                  {/* Aksiyon butonları */}
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    {canClaimDefault && (
                      <Link
                        href={`/note/${note.id.toString()}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/45 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
                      >
                        <AlertOctagon className="h-3.5 w-3.5" />
                        Teminatlardan Tahsil Et
                      </Link>
                    )}

                    {canEndorseOrList && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEndorse(note)}
                          disabled={disabled}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#141A24] px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-50 cursor-pointer"
                        >
                          <Repeat className="h-3.5 w-3.5" />
                          Ciro Et
                        </button>
                        <button
                          type="button"
                          onClick={() => openList(note)}
                          disabled={disabled}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          <Tag className="h-3.5 w-3.5" />
                          Listele
                        </button>
                      </>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelListing(note)}
                        disabled={disabled || actionLoadingId === note.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#141A24] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-rose-500/40 hover:text-rose-200 disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoadingId === note.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                        Listelemeyi İptal Et
                      </button>
                    )}

                    {canRepay && (
                      <button
                        type="button"
                        onClick={() => openRepay(note)}
                        disabled={disabled}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Öde
                      </button>
                    )}

                    <Link
                      href={`/note/${note.id.toString()}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      Detay
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Drawer: Ciro Et / Listele / Öde */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#0F131A] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {modal.type === "endorse" && `Senet #${modal.note.id.toString()} · Ciro Et`}
                  {modal.type === "list" && `Senet #${modal.note.id.toString()} · Kurum Pazarında Listele`}
                  {modal.type === "repay" && `Senet #${modal.note.id.toString()} · Borç Ödemesi`}
                </h3>
                <p className="mt-0.5 font-mono-num text-xs text-zinc-400">
                  Senet Tutarı: {formatUSDC(modal.note.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modal.type === "endorse" && (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-300">
                      Ciro Edilecek Yeni Sahip Adresi
                    </label>
                    <button
                      type="button"
                      onClick={() => setEndorseTo("0x55F2C542A6D5139E86B743F61E058A934C7731D8")}
                      className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                    >
                      Örnek adres doldur
                    </button>
                  </div>
                  <input
                    type="text"
                    value={endorseTo}
                    onChange={(e) => setEndorseTo(e.target.value)}
                    placeholder="0x..."
                    className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#141A24] px-3.5 py-2.5 font-mono-num text-sm text-white placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">
                  Ciro işlemi sırasında senet tutarının{" "}
                  <span className="font-mono-num font-semibold text-white">
                    %{(Number(endorseCollateralBps) / 100).toFixed(0)}
                  </span>{" "}
                  oranında mUSDC teminatı akıllı kontratta kilitlenir. Borçlu vadede ödediğinde
                  teminatınız otomatik iade edilir.
                </p>

                <TwoStepAction
                  requiredAmount={calcCollateralAmount(modal.note.amount, endorseCollateralBps)}
                  currentAllowance={allowance}
                  onApprove={onApprove}
                  onSubmit={() => onEndorse(modal.note.id, endorseTo.trim() as Address)}
                  submitLabel="Ciro Et"
                  disabled={disabled || !isValidAddress(endorseTo.trim())}
                  disabledReason={
                    !isValidAddress(endorseTo.trim())
                      ? "Devam etmek için geçerli bir alıcı adresi (0x...) girin."
                      : undefined
                  }
                  onSuccess={() => setTimeout(() => setModal(null), 900)}
                />
              </div>
            )}

            {modal.type === "list" && (
              <form onSubmit={handleListSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    İskontolu Satış Fiyatı (mUSDC)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={askPriceInput}
                    onChange={(e) => setAskPriceInput(e.target.value)}
                    placeholder="94000"
                    className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#141A24] px-3.5 py-2.5 font-mono-num text-base font-semibold text-white focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>

                {parsedAskPrice && parsedAskPrice > 0n && parsedAskPrice < modal.note.amount && (
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#141A24] p-3.5 text-xs">
                    <div>
                      <span className="text-zinc-500">İskonto Oranı</span>
                      <p className="mt-0.5 font-mono-num text-base font-bold text-emerald-400">
                        %{calcDiscountPercent(modal.note.amount, parsedAskPrice).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <span className="text-zinc-500">Kurum Yıllık Getirisi (APR)</span>
                      <p className="mt-0.5 font-mono-num text-base font-bold text-white">
                        %{calcAnnualizedYield(modal.note.amount, parsedAskPrice, modal.note.maturity).toFixed(1)}
                      </p>
                    </div>
                  </div>
                )}

                {listError && (
                  <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {listError}
                  </div>
                )}

                {listTxHash && (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                    <span>Listeleme Tx: {shortenAddress(listTxHash, 6)}</span>
                    <a
                      href={getExplorerTxUrl(listTxHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Explorer <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={disabled || listSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  {listSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Listeleniyor...
                    </>
                  ) : (
                    "Kurum Pazarında Listele"
                  )}
                </button>
              </form>
            )}

            {modal.type === "repay" && (
              <div className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-zinc-400">
                  Senet tutarının tamamını ödediğinizde tutar mevcut senet sahibine aktarılır ve ciro
                  zincirindeki{" "}
                  <span className="font-semibold text-zinc-200">
                    {modal.note.endorsers.length} cirantanın tüm teminatları
                  </span>{" "}
                  otomatik olarak iade edilir.
                </p>

                <TwoStepAction
                  requiredAmount={modal.note.amount}
                  currentAllowance={allowance}
                  onApprove={onApprove}
                  onSubmit={() => onRepay(modal.note.id)}
                  submitLabel="Senedi Öde"
                  disabled={disabled}
                  onSuccess={() => setTimeout(() => setModal(null), 900)}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
