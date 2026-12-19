"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Hash } from "viem";
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitCommitHorizontal,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCiroProtocol } from "@/hooks/useCiroProtocol";
import { type CollateralSeizedEvent, NoteStatus } from "@/types/ciro";
import {
  calcAnnualizedYield,
  calcCollateralAmount,
  calcDiscountPercent,
  formatDateTR,
  formatUSDC,
  shortenAddress,
} from "@/lib/format";
import { getExplorerAddressUrl, getExplorerTxUrl } from "@/config/contracts";
import { translateContractError } from "@/lib/errors";
import { StatusBadge } from "@/components/StatusBadge";
import { CountdownTimer } from "@/components/CountdownTimer";
import { EndorsementTimeline } from "@/components/note/EndorsementTimeline";
import { TwoStepAction } from "@/components/TwoStepAction";

export default function NoteDetailPage() {
  const params = useParams<{ id: string }>();
  const protocol = useCiroProtocol();

  const noteId = useMemo(() => {
    try {
      return BigInt(params?.id ?? "1");
    } catch {
      return null;
    }
  }, [params?.id]);

  const note = useMemo(
    () => (noteId !== null ? protocol.notes.find((n) => n.id === noteId) : undefined),
    [noteId, protocol.notes]
  );

  const [nowUnix, setNowUnix] = useState<number>(() => Math.floor(Date.now() / 1000));
  const [seizedEvents, setSeizedEvents] = useState<CollateralSeizedEvent[]>([]);
  const [revealedCount, setRevealedCount] = useState<number>(0);
  const [isAnimatingSeizure, setIsAnimatingSeizure] = useState<boolean>(false);

  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimTxHash, setClaimTxHash] = useState<Hash | null>(null);

  const animTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const t = setInterval(() => setNowUnix(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const clearAnimTimers = useCallback(() => {
    animTimersRef.current.forEach((t) => clearTimeout(t));
    animTimersRef.current = [];
  }, []);

  const runSeizureAnimation = useCallback(
    (events: CollateralSeizedEvent[]) => {
      clearAnimTimers();
      if (events.length === 0) {
        setRevealedCount(0);
        setIsAnimatingSeizure(false);
        return;
      }

      setRevealedCount(0);
      setIsAnimatingSeizure(true);

      events.forEach((_, idx) => {
        const timer = setTimeout(() => {
          setRevealedCount(idx + 1);
          if (idx === events.length - 1) {
            const doneTimer = setTimeout(() => {
              setIsAnimatingSeizure(false);
            }, 900);
            animTimersRef.current.push(doneTimer);
          }
        }, 450 + idx * 950);
        animTimersRef.current.push(timer);
      });
    },
    [clearAnimTimers]
  );

  useEffect(() => {
    return () => clearAnimTimers();
  }, [clearAnimTimers]);

  // Load CollateralSeized events when opening an already-Defaulted note
  useEffect(() => {
    let active = true;
    if (!note || note.status !== NoteStatus.Defaulted) {
      setSeizedEvents([]);
      setRevealedCount(0);
      return;
    }

    protocol.fetchNoteSeizedEvents(note.id).then((events) => {
      if (!active) return;
      setSeizedEvents(events);
      if (events.length > 0 && revealedCount === 0 && !isAnimatingSeizure) {
        runSeizureAnimation(events);
      }
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note?.id, note?.status]);

  if (noteId === null) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">Geçersiz Senet Numarası</h1>
        <Link href="/app" className="mt-4 inline-block text-sm text-emerald-400 hover:underline">
          Panele Dön
        </Link>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">
          Senet #{noteId.toString()} Bulunamadı
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {protocol.isLoading
            ? "Zincir verileri yükleniyor..."
            : "Bu numaraya ait bir senet mevcut değil veya henüz yüklenmedi."}
        </p>
        <Link
          href="/app"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Panele Dön
        </Link>
      </div>
    );
  }

  const me = protocol.activeAddress?.toLowerCase();
  const isOwner = Boolean(me && note.owner.toLowerCase() === me);
  const isDebtor = Boolean(me && note.debtor.toLowerCase() === me);
  const isOverdue = Number(note.maturity) <= nowUnix;

  const canClaimDefault =
    isOverdue &&
    note.status !== NoteStatus.Paid &&
    note.status !== NoteStatus.Defaulted;

  const actionsDisabled =
    !protocol.isMock &&
    (!protocol.isWalletConnected || protocol.isWrongChain || !protocol.isConfigured);

  const handleClaimDefault = async () => {
    setClaimError(null);
    setClaiming(true);
    try {
      const res = await protocol.claimDefault(note.id);
      setClaimTxHash(res.hash);
      setSeizedEvents(res.seizedEvents);
      runSeizureAnimation(res.seizedEvents);
    } catch (err) {
      setClaimError(translateContractError(err));
    } finally {
      setClaiming(false);
    }
  };

  const defaultColPerEndorser = calcCollateralAmount(note.amount, protocol.endorseCollateralBps);
  const totalLockedCollateral = defaultColPerEndorser * BigInt(note.endorsers.length);

  const revealedEvents = seizedEvents.slice(0, revealedCount);
  const revealedTotalSeized = revealedEvents.reduce((sum, ev) => sum + ev.amount, 0n);
  const recoveryPct =
    note.amount > 0n
      ? Math.min(100, Math.round((Number(revealedTotalSeized) / Number(note.amount)) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Back & Quick-Switch Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Panele Dön
        </Link>

        {/* Quick switch between available notes for smooth hackathon demo */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">Hızlı Geçiş:</span>
          {protocol.notes.slice(0, 5).map((item) => {
            const active = item.id === note.id;
            return (
              <Link
                key={item.id.toString()}
                href={`/note/${item.id.toString()}`}
                className={`rounded-md border px-2.5 py-1 font-mono-num text-[11px] font-medium transition ${
                  active
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-white/[0.08] bg-[#0F131A] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                #{item.id.toString()}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Note Hero Header */}
      <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#0F131A] p-6 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono-num text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Senet #{note.id.toString()}
              </h1>
              <StatusBadge status={note.status} isOverdue={isOverdue} size="md" />
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-8 gap-y-3">
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Senet Tutarı
                </span>
                <p className="mt-0.5 font-mono-num text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {formatUSDC(note.amount)}
                </p>
              </div>

              {note.askPrice > 0n && (
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    {note.status === NoteStatus.Listed ? "İskontolu Satış Fiyatı" : "Finansman Tutarı"}
                  </span>
                  <p className="mt-0.5 font-mono-num text-xl font-semibold text-emerald-400">
                    {formatUSDC(note.askPrice)}
                    <span className="ml-2 text-xs text-zinc-400">
                      (%{calcDiscountPercent(note.amount, note.askPrice).toFixed(2)} iskonto)
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Countdown & Maturity */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Vadeye Kalan Süre
            </span>
            {note.status === NoteStatus.Paid ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Vadesinde Ödendi
              </div>
            ) : note.status === NoteStatus.Defaulted ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3.5 py-2 text-sm font-semibold text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                Temerrüt · Tahsil Edildi
              </div>
            ) : (
              <CountdownTimer maturity={note.maturity} />
            )}
            <span className="font-mono-num text-xs text-zinc-400">
              Vade: {formatDateTR(note.maturity)}
            </span>
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-5 text-xs sm:grid-cols-4">
          <div>
            <span className="text-zinc-500">Borçlu</span>
            <a
              href={getExplorerAddressUrl(note.debtor)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 flex items-center gap-1 font-mono-num font-medium text-zinc-200 hover:text-emerald-300"
            >
              {shortenAddress(note.debtor, 5)}
              <ExternalLink className="h-3 w-3 text-zinc-500" />
            </a>
          </div>
          <div>
            <span className="text-zinc-500">Mevcut Sahip</span>
            <a
              href={getExplorerAddressUrl(note.owner)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 flex items-center gap-1 font-mono-num font-medium text-emerald-300 hover:underline"
            >
              {shortenAddress(note.owner, 5)}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div>
            <span className="text-zinc-500">Toplam Ciro Teminatı</span>
            <p className="mt-0.5 font-mono-num font-semibold text-white">
              {formatUSDC(totalLockedCollateral, { maxDecimals: 0 })}
              <span className="ml-1.5 text-zinc-500">({note.endorsers.length} ciranta)</span>
            </p>
          </div>
          <div>
            <span className="text-zinc-500">Düzenlenme Tarihi</span>
            <p className="mt-0.5 font-mono-num text-zinc-200">{formatDateTR(note.issuedAt)}</p>
          </div>
        </div>
      </div>

      {/* PAID BANNER: Teminatlar İade Edildi */}
      {note.status === NoteStatus.Paid && (
        <div className="mt-6 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <h2 className="text-base font-semibold text-emerald-200">
                  Senet Ödendi — Tüm Ciro Teminatları İade Edildi
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-emerald-200/80">
                  Borçlu {formatUSDC(note.amount)} tutarındaki ödemeyi eksiksiz tamamladı. Akıllı
                  kontrat, zincirdeki {note.endorsers.length} cirantanın toplam{" "}
                  <strong className="font-mono-num">{formatUSDC(totalLockedCollateral)}</strong>{" "}
                  teminatını otomatik olarak cüzdanlarına iade etti.
                </p>
              </div>
            </div>
            {note.repaidAt && (
              <span className="shrink-0 font-mono-num text-xs text-emerald-300">
                Ödeme: {formatDateTR(note.repaidAt)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* OVERDUE ACTION CALLOUT: Teminatlardan Tahsil Et */}
      {canClaimDefault && (
        <div className="mt-6 rounded-2xl border border-rose-500/45 bg-gradient-to-r from-rose-500/15 via-[#0F131A] to-[#0F131A] p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
                <AlertOctagon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  Vade Doldu ve Borçlu Ödeme Yapmadı
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-300">
                  Akıllı kontrat, ciro zincirindeki{" "}
                  <strong className="text-white">{note.endorsers.length} cirantadan sondan başa</strong>{" "}
                  giderek kilitli teminatlardan (toplam{" "}
                  <span className="font-mono-num text-rose-200">
                    {formatUSDC(totalLockedCollateral, { maxDecimals: 0 })}
                  </span>
                  ) alacağınızı tek işlemde otomatik olarak tahsil edebilir.
                </p>
                {!isOwner && (
                  <p className="mt-2 text-xs font-medium text-rose-300">
                    Not: Bu işlem yalnızca senedin mevcut sahibi ({shortenAddress(note.owner)}) tarafından
                    tetiklenebilir.
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch sm:items-end gap-2">
              <button
                type="button"
                onClick={handleClaimDefault}
                disabled={actionsDisabled || !isOwner || claiming}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-400 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
              >
                {claiming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Teminatlar Tahsil Ediliyor...
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4" />
                    Teminatlardan Tahsil Et
                  </>
                )}
              </button>
            </div>
          </div>

          {claimError && (
            <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
              {claimError}
            </div>
          )}
        </div>
      )}

      {/* HORIZONTAL ENDORSEMENT CHAIN TIMELINE — HERO VISUAL */}
      <div className="mt-6">
        <EndorsementTimeline
          note={note}
          endorseCollateralBps={protocol.endorseCollateralBps}
          seizedEvents={seizedEvents}
          revealedSeizureCount={revealedCount}
          isAnimatingSeizure={isAnimatingSeizure}
          onReplayAnimation={() => runSeizureAnimation(seizedEvents)}
        />
      </div>

      {/* COLLATERAL SEIZED WATERFALL BREAKDOWN (after claimDefault or on Defaulted note) */}
      {(note.status === NoteStatus.Defaulted || seizedEvents.length > 0) && (
        <div className="mt-6 rounded-2xl border border-rose-500/30 bg-[#0F131A] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-rose-400">
                <Sparkles className="h-4 w-4" />
                CollateralSeized · Sondan Başa Tahsilat Akışı
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Kontratın <code className="font-mono-num text-zinc-300">CollateralSeized</code>{" "}
                eventlerinden okunan gerçek tahsilat sırası ve tutarları:
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="block text-[11px] text-zinc-500">Tahsil Edilen Toplam</span>
              <span className="font-mono-num text-2xl font-bold text-emerald-400">
                {formatUSDC(revealedTotalSeized)}
              </span>
              <span className="ml-2 font-mono-num text-xs text-zinc-400">(%{recoveryPct})</span>
            </div>
          </div>

          {/* Live animated recovery progress bar */}
          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-emerald-500 to-emerald-400 transition-all duration-700"
                style={{ width: `${recoveryPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-zinc-500">
              <span>0 mUSDC</span>
              <span>Hedef Senet Tutarı: {formatUSDC(note.amount)}</span>
            </div>
          </div>

          {/* Step-by-step CollateralSeized Event Rows */}
          {revealedEvents.length > 0 ? (
            <div className="mt-5 space-y-2.5">
              {revealedEvents.map((ev, idx) => (
                <div
                  key={`${ev.endorser}-${idx}`}
                  className="animate-float-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/20 font-mono-num text-xs font-bold text-rose-200">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Ciranta{" "}
                        <a
                          href={getExplorerAddressUrl(ev.endorser)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-num text-rose-200 hover:underline"
                        >
                          {shortenAddress(ev.endorser, 6)}
                        </a>{" "}
                        teminatından çekildi
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Event: <code className="font-mono-num">CollateralSeized</code> · Sondan{" "}
                        {idx + 1}. halka
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-base font-bold text-rose-300">
                      -{formatUSDC(ev.amount)}
                    </span>
                    {(ev.txHash ?? claimTxHash) && (
                      <a
                        href={getExplorerTxUrl((ev.txHash ?? claimTxHash) as string)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-black/30 px-2.5 py-1 font-mono-num text-[11px] text-emerald-400 hover:underline"
                      >
                        Tx <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-white/[0.08] bg-black/25 p-4 text-xs text-zinc-400">
              {isAnimatingSeizure
                ? "Ciro zincirinden sondan başa tahsilat başlatılıyor..."
                : "Bu senette tahsil edilecek ciranta teminatı bulunmuyor."}
            </div>
          )}

          {claimTxHash && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-xs">
              <span className="font-mono-num text-zinc-400">
                Tahsilat İşlemi: {shortenAddress(claimTxHash, 8)}
              </span>
              <a
                href={getExplorerTxUrl(claimTxHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:underline"
              >
                Monad Explorer&apos;da İncele <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Contextual Action Cards for Debtor (Repay) or Financier (Buy) right on detail page */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Debtor Repay Card */}
        {isDebtor &&
          note.status !== NoteStatus.Paid &&
          note.status !== NoteStatus.Defaulted && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0F131A] p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Borçlu Ödeme Paneli
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">
                Senedi ödediğinizde tutar mevcut sahibine aktarılır ve zincirdeki tüm teminatlar
                sahiplerine geri döner.
              </p>
              <div className="mt-4">
                <TwoStepAction
                  requiredAmount={note.amount}
                  currentAllowance={protocol.allowance}
                  onApprove={protocol.approveUsdc}
                  onSubmit={() => protocol.repay(note.id)}
                  submitLabel="Senedi Öde"
                  disabled={actionsDisabled}
                />
              </div>
            </div>
          )}

        {/* Listed Note Institutional Purchase Card */}
        {note.status === NoteStatus.Listed && !isOverdue && (
          <div className="rounded-2xl border border-emerald-500/25 bg-[#0F131A] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
                Kurumsal İskontolu Alım
              </div>
              <span className="font-mono-num text-xs font-semibold text-emerald-400">
                Yıllık %{calcAnnualizedYield(note.amount, note.askPrice, note.maturity, nowUnix).toFixed(1)}
              </span>
            </div>

            {protocol.isFinancier ? (
              <div className="mt-4">
                <TwoStepAction
                  requiredAmount={note.askPrice}
                  currentAllowance={protocol.allowance}
                  onApprove={protocol.approveUsdc}
                  onSubmit={() => protocol.buyNote(note.id)}
                  submitLabel="Senedi Satın Al"
                  disabled={actionsDisabled}
                />
              </div>
            ) : (
              <p className="mt-3 rounded-lg border border-white/[0.08] bg-black/25 p-3.5 text-xs text-zinc-400">
                Bu senedi yalnızca onaylı finans kurumları satın alabilir.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
