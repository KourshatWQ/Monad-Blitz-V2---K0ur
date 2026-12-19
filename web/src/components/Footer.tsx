import React from "react";
import { ShieldAlert } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.08] bg-[#06080B]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-start gap-2.5 text-xs text-zinc-400">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/80" />
          <p className="leading-relaxed">
            Monad testnet prototipidir. Gerçek para kullanılmaz. Gerçek üründe senet alımı yalnızca lisanslı finans kurumlarınca yapılır.
          </p>
        </div>
        <div className="shrink-0 text-[11px] font-mono-num text-zinc-500">
          CIRO PROTOKOLÜ · CHAIN ID 10143
        </div>
      </div>
    </footer>
  );
}
