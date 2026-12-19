"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useConnect, useSwitchChain } from "wagmi";
import {
  AlertTriangle,
  Building2,
  Coins,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";
import { useCiroProtocol } from "@/hooks/useCiroProtocol";
import { formatUSDC, shortenAddress } from "@/lib/format";
import { translateContractError } from "@/lib/errors";
import { getExplorerTxUrl, MONAD_CHAIN_ID, MONAD_EXPLORER_URL, MONAD_RPC_URL } from "@/config/contracts";
import { IssueNoteTab } from "@/components/dashboard/IssueNoteTab";
import { MyNotesTab } from "@/components/dashboard/MyNotesTab";
import { FinancierMarketTab } from "@/components/dashboard/FinancierMarketTab";
import { NoteStatus } from "@/types/ciro";

type DashboardTab = "my-notes" | "issue" | "market";

export default function AppDashboardPage() {
  const protocol = useCiroProtocol();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();

  const [activeTab, setActiveTab] = useState<DashboardTab>("my-notes");
  const [faucetLoading, setFaucetLoading] = useState(false);
  const [faucetError, setFaucetError] = useState<string | null>(null);
  const [lastFaucetHash, setLastFaucetHash] = useState<string | null>(null);

  const handleFaucet = async () => {
    setFaucetError(null);
    setFaucetLoading(true);
    try {
      const hash = await protocol.faucet();
      setLastFaucetHash(hash);
    } catch (err) {
      setFaucetError(translateContractError(err));
    } finally {
      setFaucetLoading(false);
    }
  };

  const handleSwitchNetwork = async () => {
    try {
      await switchChainAsync({ chainId: MONAD_CHAIN_ID });
    } catch {
      const eth = (
        window as unknown as {
          ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
        }
      ).ethereum;
      if (eth) {
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: `0x${MONAD_CHAIN_ID.toString(16)}`,
              chainName: "Monad Testnet",
              nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
              rpcUrls: [MONAD_RPC_URL],
              blockExplorers: [MONAD_EXPLORER_URL],
            },
          ],
        });
      }
    }
  };

  const totalCreditEvents = Number(protocol.credit.paidCount + protocol.credit.defaultCount);
  const creditScorePct =
    totalCreditEvents > 0
      ? Math.round((Number(protocol.credit.paidCount) / totalCreditEvents) * 100)
      : 100;

  const listedCount = protocol.notes.filter((n) => n.status === NoteStatus.Listed).length;
  // Zincirde vadesi geçmiş ve henüz kapanmamış gerçek bir senet varsa (en yenisi) ona link verilir; yoksa buton gizlenir.
  const nowSec = BigInt(Math.floor(Date.now() / 1000));
  const overdueNote = protocol.notes
    .filter(
      (n) =>
        n.maturity < nowSec &&
        (n.status === NoteStatus.Active || n.status === NoteStatus.Listed || n.status === NoteStatus.Financed)
    )
    .sort((a, b) => (b.id > a.id ? 1 : -1))[0];
  const actionsDisabled =
    !protocol.isMock && (!protocol.isWalletConnected || protocol.isWrongChain || !protocol.isConfigured);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
            Ciro Protokol Paneli
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Ticari Senet Yönetimi
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {protocol.isMock && (
            <button
              type="button"
              onClick={protocol.toggleMockFinancier}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0F131A] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-white cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-emerald-400" />
              Simülasyon Rolü: {protocol.isFinancier ? "Onaylı Kurum" : "Esnaf / Kullanıcı"}
            </button>
          )}
          {!protocol.isMock && (
            <button
              type="button"
              onClick={protocol.refetchAll}
              disabled={protocol.isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0F131A] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${protocol.isLoading ? "animate-spin" : ""}`} />
              Yenile
            </button>
          )}
          {overdueNote && (
            <Link
              href={`/note/${overdueNote.id.toString()}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              Vadesi Geçmiş Senet (#{overdueNote.id.toString()})
            </Link>
          )}
        </div>
      </div>

      {/* Warning Banners: Wrong Network / Wallet Not Connected / Missing Contracts */}
      {protocol.isWrongChain && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="text-sm font-semibold text-rose-200">
                Yanlış Ağdasınız — Monad Testnet Gerekli
              </p>
              <p className="text-xs text-rose-200/80">
                İşlem yapabilmek için cüzdanınızı Monad Testnet (Chain ID: 10143) ağına geçirin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSwitchNetwork}
            disabled={isSwitching}
            className="shrink-0 rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60 cursor-pointer"
          >
            {isSwitching ? "Geçiliyor..." : "Monad Testnet'e Geç"}
          </button>
        </div>
      )}

      {!protocol.isMock && !protocol.isWalletConnected && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-white">Cüzdanınızı Bağlayın</p>
              <p className="text-xs text-zinc-300">
                Monad Testnet üzerinde senet düzenlemek ve işlem yapmak için MetaMask cüzdanınızı bağlayın.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => connectors[0] && connect({ connector: connectors[0] })}
            disabled={isConnecting}
            className="shrink-0 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 cursor-pointer"
          >
            {isConnecting ? "Bağlanıyor..." : "Cüzdan Bağla"}
          </button>
        </div>
      )}

      {!protocol.isMock && !protocol.isConfigured && (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          Kontrat adresleri geçersiz. <code className="font-mono-num">web/src/config/contracts.ts</code>{" "}
          dosyasındaki adresleri kontrol edin.
        </div>
      )}

      {/* Account Overview Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* mUSDC Balance + Faucet */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5 sm:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-400">mUSDC Bakiyeniz</p>
              <p className="mt-1.5 font-mono-num text-3xl font-bold tracking-tight text-white">
                {formatUSDC(protocol.usdcBalance)}
              </p>
              <p className="mt-1 font-mono-num text-[11px] text-zinc-500">
                Aktif Adres: {shortenAddress(protocol.activeAddress)} · {protocol.nativeBalanceFormatted}
              </p>
            </div>

            <button
              type="button"
              onClick={handleFaucet}
              disabled={actionsDisabled || faucetLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
            >
              {faucetLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Coins className="h-3.5 w-3.5" />
              )}
              Test mUSDC Al (+10.000)
            </button>
          </div>

          {faucetError && (
            <p className="mt-2.5 text-xs text-rose-300">{faucetError}</p>
          )}
          {lastFaucetHash && (
            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-emerald-300">
              <span>Son Faucet Tx: {shortenAddress(lastFaucetHash, 6)}</span>
              <a
                href={getExplorerTxUrl(lastFaucetHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                Explorer <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>

        {/* Credit History */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
          <p className="text-xs font-medium text-zinc-400">Kredi Geçmişi</p>
          <div className="mt-2 flex items-baseline gap-4">
            <div>
              <span className="font-mono-num text-2xl font-bold text-emerald-400">
                {protocol.credit.paidCount.toString()}
              </span>
              <span className="ml-1.5 text-xs text-zinc-400">Ödenen</span>
            </div>
            <div className="h-5 w-px bg-white/[0.1]" />
            <div>
              <span
                className={`font-mono-num text-2xl font-bold ${
                  protocol.credit.defaultCount > 0n ? "text-rose-400" : "text-zinc-300"
                }`}
              >
                {protocol.credit.defaultCount.toString()}
              </span>
              <span className="ml-1.5 text-xs text-zinc-400">Ödenmeyen</span>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span>Ödeme Güveni</span>
              <span className="font-mono-num text-zinc-300">%{creditScorePct}</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${creditScorePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Role & Collateral Info */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
          <p className="text-xs font-medium text-zinc-400">Yetki ve Teminat</p>
          <div className="mt-2 flex items-center gap-2">
            <ShieldCheck
              className={`h-5 w-5 ${
                protocol.isFinancier ? "text-emerald-400" : "text-zinc-500"
              }`}
            />
            <span className="text-sm font-semibold text-white">
              {protocol.isFinancier ? "Onaylı Finans Kurumu" : "Ticari Kullanıcı"}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-zinc-400">
            Ciro teminat oranı:{" "}
            <span className="font-mono-num font-semibold text-white">
              %{(Number(protocol.endorseCollateralBps) / 100).toFixed(0)}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {protocol.isFinancier
              ? "Kurum Pazarında iskontolu alım yetkisi aktif."
              : "Senet düzenleyebilir, ciro edebilir ve listeleyebilirsiniz."}
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="mt-8 border-b border-white/[0.08]">
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: "issue" as const, label: "Senet Düzenle", icon: FilePlus2 },
            { id: "my-notes" as const, label: "Senetlerim", icon: FileSpreadsheet },
            {
              id: "market" as const,
              label: "Kurum Pazarı",
              icon: Store,
              badge: listedCount > 0 ? String(listedCount) : undefined,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "border-emerald-400 text-white"
                    : "border-transparent text-zinc-400 hover:border-white/[0.15] hover:text-zinc-200"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-emerald-400" : "text-zinc-500"}`} />
                {tab.label}
                {tab.badge && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-num text-[11px] text-emerald-300">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "issue" && (
          <IssueNoteTab
            activeAddress={protocol.activeAddress}
            endorseCollateralBps={protocol.endorseCollateralBps}
            disabled={actionsDisabled}
            onIssue={protocol.issueNote}
          />
        )}

        {activeTab === "my-notes" && (
          <MyNotesTab
            notes={protocol.notes}
            activeAddress={protocol.activeAddress}
            allowance={protocol.allowance}
            endorseCollateralBps={protocol.endorseCollateralBps}
            disabled={actionsDisabled}
            onApprove={protocol.approveUsdc}
            onEndorse={protocol.endorse}
            onList={protocol.listForFinancing}
            onCancelListing={protocol.cancelListing}
            onRepay={protocol.repay}
          />
        )}

        {activeTab === "market" && (
          <FinancierMarketTab
            notes={protocol.notes.filter((n) => {
              // Kendi borçlu ya da alacaklı olduğun senetleri pazarda gösterme / satın aldırma
              const me = protocol.activeAddress?.toLowerCase();
              if (!me) return true;
              return n.owner.toLowerCase() !== me && n.debtor.toLowerCase() !== me;
            })}
            isFinancier={protocol.isFinancier}
            allowance={protocol.allowance}
            endorseCollateralBps={protocol.endorseCollateralBps}
            disabled={actionsDisabled}
            onApprove={protocol.approveUsdc}
            onBuy={protocol.buyNote}
          />
        )}
      </div>
    </div>
  );
}
