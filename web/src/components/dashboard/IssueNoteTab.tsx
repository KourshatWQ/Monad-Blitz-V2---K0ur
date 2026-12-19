"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Address, Hash } from "viem";
import { ArrowRight, CalendarClock, ExternalLink, FilePlus2, Loader2 } from "lucide-react";
import { isValidAddress, getExplorerTxUrl } from "@/config/contracts";
import { calcCollateralAmount, formatDateTR, formatUSDC, parseUSDC, shortenAddress } from "@/lib/format";
import { translateContractError } from "@/lib/errors";

interface IssueNoteTabProps {
  activeAddress?: Address;
  endorseCollateralBps: bigint;
  disabled: boolean;
  onIssue: (payee: Address, amount: bigint, maturity: bigint) => Promise<{ hash: Hash; noteId?: bigint }>;
}

const MATURITY_OPTIONS = [
  { key: "2m", label: "2 dakika (demo)", seconds: 120, hint: "Temerrüt tahsilatını hemen test etmek için" },
  { key: "1d", label: "1 gün", seconds: 86_400, hint: "Kısa vadeli ticari işlem" },
  { key: "30d", label: "30 gün", seconds: 30 * 86_400, hint: "Standart aylık ticari senet" },
  { key: "90d", label: "90 gün", seconds: 90 * 86_400, hint: "Çeyrek dönem vadeli alacak" },
] as const;

const AMOUNT_PRESETS = ["25000", "50000", "100000", "250000"];
const SAMPLE_PAYEE = "0x22C8F104D9A6732B51E490C38B127D650E4441E7";

export function IssueNoteTab({
  activeAddress,
  endorseCollateralBps,
  disabled,
  onIssue,
}: IssueNoteTabProps) {
  const [payee, setPayee] = useState("");
  const [amountInput, setAmountInput] = useState("100000");
  const [maturityKey, setMaturityKey] = useState<(typeof MATURITY_OPTIONS)[number]["key"]>("2m");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ hash: Hash; noteId?: bigint } | null>(null);

  const selectedMaturity = useMemo(
    () => MATURITY_OPTIONS.find((m) => m.key === maturityKey) ?? MATURITY_OPTIONS[0],
    [maturityKey]
  );

  const parsedAmount = useMemo(() => parseUSDC(amountInput), [amountInput]);
  const estimatedMaturityUnix = Math.floor(Date.now() / 1000) + selectedMaturity.seconds;
  const futureCollateral = parsedAmount
    ? calcCollateralAmount(parsedAmount, endorseCollateralBps)
    : 0n;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmedPayee = payee.trim();
    if (!isValidAddress(trimmedPayee)) {
      setError("Geçerli bir lehtar (0x...) cüzdan adresi girin.");
      return;
    }
    if (activeAddress && trimmedPayee.toLowerCase() === activeAddress.toLowerCase()) {
      setError("Kendi adresinize senet düzenleyemezsiniz.");
      return;
    }
    if (!parsedAmount || parsedAmount <= 0n) {
      setError("Sıfırdan büyük geçerli bir mUSDC tutarı girin.");
      return;
    }

    const maturityUnix = BigInt(Math.floor(Date.now() / 1000) + selectedMaturity.seconds);

    setSubmitting(true);
    try {
      const res = await onIssue(trimmedPayee as Address, parsedAmount, maturityUnix);
      setResult(res);
      setPayee("");
    } catch (err) {
      setError(translateContractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-white/[0.08] bg-[#0F131A] p-6 lg:col-span-7"
      >
        <div>
          <h2 className="text-lg font-semibold text-white">Yeni Ticari Senet Düzenle</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Borçlu olarak lehtar adına dijital senet oluşturun. Senet zincir üzerinde lehtara atanır.
          </p>
        </div>

        {/* Lehtar adresi */}
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="payee" className="text-xs font-medium text-zinc-300">
              Lehtar Adresi (Alacaklı)
            </label>
            <button
              type="button"
              onClick={() => setPayee(SAMPLE_PAYEE)}
              className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              Örnek adres doldur
            </button>
          </div>
          <input
            id="payee"
            type="text"
            value={payee}
            onChange={(e) => setPayee(e.target.value)}
            placeholder="0x..."
            className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#141A24] px-3.5 py-2.5 font-mono-num text-sm text-white placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        {/* Tutar */}
        <div>
          <label htmlFor="amount" className="text-xs font-medium text-zinc-300">
            Senet Tutarı (mUSDC)
          </label>
          <div className="relative mt-1.5">
            <input
              id="amount"
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="100000"
              className="w-full rounded-lg border border-white/[0.1] bg-[#141A24] px-3.5 py-2.5 pr-20 font-mono-num text-base font-semibold text-white placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono-num text-xs font-semibold text-zinc-400">
              mUSDC
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {AMOUNT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountInput(preset)}
                className={`rounded-md border px-2.5 py-1 font-mono-num text-xs transition cursor-pointer ${
                  amountInput === preset
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-white/[0.08] bg-[#141A24] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200"
                }`}
              >
                {Number(preset).toLocaleString("tr-TR")}
              </button>
            ))}
          </div>
        </div>

        {/* Vade seçimi */}
        <div>
          <label className="text-xs font-medium text-zinc-300">Vade Süresi</label>
          <div className="mt-1.5 grid grid-cols-2 gap-2.5">
            {MATURITY_OPTIONS.map((opt) => {
              const selected = opt.key === maturityKey;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setMaturityKey(opt.key)}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left transition cursor-pointer ${
                    selected
                      ? "border-emerald-500/60 bg-emerald-500/12 text-white"
                      : "border-white/[0.08] bg-[#141A24] text-zinc-300 hover:border-white/[0.16]"
                  }`}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className="mt-0.5 text-[11px] text-zinc-400">{opt.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={disabled || submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Senet Oluşturuluyor...
            </>
          ) : (
            <>
              <FilePlus2 className="h-4 w-4" />
              Senedi Düzenle
            </>
          )}
        </button>

        {result && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
            <p className="font-semibold text-emerald-300">
              {result.noteId
                ? `Senet #${result.noteId.toString()} başarıyla düzenlendi.`
                : "Senet başarıyla düzenlendi."}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <a
                href={getExplorerTxUrl(result.hash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono-num text-emerald-300 hover:underline"
              >
                Tx: {shortenAddress(result.hash, 6)} <ExternalLink className="h-3 w-3" />
              </a>
              {result.noteId !== undefined && (
                <Link
                  href={`/note/${result.noteId.toString()}`}
                  className="inline-flex items-center gap-1 font-semibold text-white hover:text-emerald-300"
                >
                  Senet Detayına Git <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Özet Kartı */}
      <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0F131A] p-6 lg:col-span-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <CalendarClock className="h-4 w-4" />
            Senet Önizleme
          </div>

          <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#141A24] p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Nominal Tutar</p>
            <p className="mt-1 font-mono-num text-3xl font-bold text-white">
              {parsedAmount ? formatUSDC(parsedAmount) : "0,00 mUSDC"}
            </p>
          </div>

          <dl className="mt-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <dt className="text-zinc-400">Borçlu (Siz)</dt>
              <dd className="font-mono-num text-zinc-200">{shortenAddress(activeAddress)}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <dt className="text-zinc-400">Lehtar</dt>
              <dd className="font-mono-num text-zinc-200">
                {isValidAddress(payee.trim()) ? shortenAddress(payee.trim()) : "Girilmedi"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <dt className="text-zinc-400">Tahmini Vade Tarihi</dt>
              <dd className="font-mono-num text-zinc-200">{formatDateTR(estimatedMaturityUnix)}</dd>
            </div>
            <div className="flex items-center justify-between pb-1">
              <dt className="text-zinc-400">
                Sonraki Ciro Teminatı (%{(Number(endorseCollateralBps) / 100).toFixed(0)})
              </dt>
              <dd className="font-mono-num font-semibold text-emerald-400">
                {formatUSDC(futureCollateral)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 rounded-lg border border-white/[0.06] bg-black/25 p-3.5 text-[11px] leading-relaxed text-zinc-400">
          Senet düzenlemek için teminat kilitlemeniz gerekmez. Ancak vade tarihinde borçlu olarak{" "}
          <span className="text-zinc-200 font-medium">tam tutarı ödememeniz</span> durumunda kredi
          sicilinize temerrüt kaydı işlenir ve cirantaların teminatlarından tahsilat yapılır.
        </div>
      </div>
    </div>
  );
}
