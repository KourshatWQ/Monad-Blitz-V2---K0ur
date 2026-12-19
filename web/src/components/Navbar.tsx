"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { AlertTriangle, Check, Copy, LogOut, ShieldCheck, Wallet } from "lucide-react";
import { MONAD_CHAIN_ID, MONAD_EXPLORER_URL, MONAD_RPC_URL, USE_MOCK } from "@/config/contracts";
import { shortenAddress } from "@/lib/format";
import { translateContractError } from "@/lib/errors";
import { MOCK_DEMO_ACCOUNT } from "@/context/MockProtocolContext";
import { useLatestNoteId } from "@/hooks/useLatestNoteId";

export function Navbar() {
  const pathname = usePathname();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();

  const latestNoteId = useLatestNoteId();
  const [copied, setCopied] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  const isWrongChain = isConnected && chainId !== MONAD_CHAIN_ID;
  const displayAddress = address ?? (USE_MOCK ? MOCK_DEMO_ACCOUNT : undefined);

  const handleConnect = () => {
    setWalletError(null);
    const connector = connectors[0];
    if (!connector) {
      setWalletError("MetaMask veya uyumlu bir tarayıcı cüzdanı bulunamadı.");
      return;
    }
    connect(
      { connector },
      {
        onError: (err) => {
          setWalletError(translateContractError(err));
        },
      }
    );
  };

  const handleSwitchToMonad = async () => {
    setWalletError(null);
    try {
      await switchChainAsync({ chainId: MONAD_CHAIN_ID });
    } catch (err) {
      // Fallback: MetaMask'ta Monad Testnet tanımlı değilse eklemeyi teklif et
      const eth = (window as unknown as { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
      if (eth) {
        try {
          await eth.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: `0x${MONAD_CHAIN_ID.toString(16)}`,
                chainName: "Monad Testnet",
                nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
                rpcUrls: [MONAD_RPC_URL],
                blockExplorerUrls: [MONAD_EXPLORER_URL],
              },
            ],
          });
          return;
        } catch (addErr) {
          setWalletError(translateContractError(addErr));
          return;
        }
      }
      setWalletError(translateContractError(err));
    }
  };

  const handleCopy = async () => {
    if (!displayAddress) return;
    try {
      await navigator.clipboard.writeText(displayAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  // Son senet linki yalnızca zincirde gerçek bir senet varsa gösterilir.
  const navLinks = [
    { href: "/", label: "Genel Bakış" },
    { href: "/app", label: "Panel" },
    ...(latestNoteId !== null
      ? [{ href: `/note/${latestNoteId.toString()}`, label: `Son Senet #${latestNoteId.toString()}` }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080A0D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 transition group-hover:bg-emerald-500/20">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight text-white leading-none">
                CIRO
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500 mt-0.5">
                Monad Testnet
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-white/[0.07] text-white"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {USE_MOCK && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Simülasyon Modu
            </span>
          )}

          {isWrongChain && (
            <button
              type="button"
              onClick={handleSwitchToMonad}
              disabled={isSwitching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-60 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {isSwitching ? "Geçiliyor..." : "Monad Testnet'e Geç"}
            </button>
          )}

          {isConnected && address ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0F131A] p-1 pl-2.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="font-mono-num text-xs text-zinc-200">
                {shortenAddress(address)}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                title="Adresi kopyala"
                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => disconnect()}
                title="Bağlantıyı kes"
                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5" />
              {isConnecting ? "Bağlanıyor..." : "Cüzdan Bağla"}
            </button>
          )}
        </div>
      </div>

      {walletError && (
        <div className="border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-center text-xs text-rose-200">
          {walletError}
        </div>
      )}
    </header>
  );
}
