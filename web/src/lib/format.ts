import { NoteStatus } from "@/types/ciro";

export const USDC_DECIMALS = 6;
export const USDC_UNIT = 1_000_000n;

export function formatUSDC(amount: bigint, options?: { showSymbol?: boolean; maxDecimals?: number }): string {
  const showSymbol = options?.showSymbol ?? true;
  const maxDecimals = options?.maxDecimals ?? 2;
  const isNegative = amount < 0n;
  const abs = isNegative ? -amount : amount;
  const whole = abs / USDC_UNIT;
  const frac = abs % USDC_UNIT;

  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fracPadded = frac.toString().padStart(USDC_DECIMALS, "0").slice(0, maxDecimals);
  const sign = isNegative ? "-" : "";
  const formatted = maxDecimals > 0 ? `${sign}${wholeFormatted},${fracPadded}` : `${sign}${wholeFormatted}`;
  return showSymbol ? `${formatted} mUSDC` : formatted;
}

export function parseUSDC(raw: string): bigint | null {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return null;

  // Accept both Turkish "100.000,50" and standard "100000.50"
  let normalized = trimmed;
  if (normalized.includes(",") && normalized.includes(".")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(",", ".");
  }

  if (!/^\d+(\.\d{0,6})?$/.test(normalized)) {
    return null;
  }

  const [wholePart, fracPart = ""] = normalized.split(".");
  const paddedFrac = fracPart.padEnd(USDC_DECIMALS, "0").slice(0, USDC_DECIMALS);
  try {
    return BigInt(wholePart) * USDC_UNIT + BigInt(paddedFrac);
  } catch {
    return null;
  }
}

export function shortenAddress(address?: string | null, chars = 4): string {
  if (!address) return "—";
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatDateTR(unixSeconds: bigint | number | undefined): string {
  if (unixSeconds === undefined || unixSeconds === null) return "—";
  const ms = Number(unixSeconds) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

export function formatShortDateTR(unixSeconds: bigint | number | undefined): string {
  if (unixSeconds === undefined || unixSeconds === null) return "—";
  const ms = Number(unixSeconds) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(ms));
}

export function calcDiscountPercent(amount: bigint, askPrice: bigint): number {
  if (amount <= 0n || askPrice <= 0n || askPrice >= amount) return 0;
  const diff = Number(amount - askPrice);
  const total = Number(amount);
  return (diff / total) * 100;
}

export function calcAnnualizedYield(
  amount: bigint,
  askPrice: bigint,
  maturityUnix: bigint,
  nowUnix: number = Math.floor(Date.now() / 1000)
): number {
  if (amount <= 0n || askPrice <= 0n || askPrice >= amount) return 0;
  const secondsLeft = Math.max(Number(maturityUnix) - nowUnix, 3600); // minimum 1 hour to avoid div/0 spike
  const daysLeft = Math.max(secondsLeft / 86400, 1);
  const profitRatio = Number(amount - askPrice) / Number(askPrice);
  return profitRatio * (365 / daysLeft) * 100;
}

export function calcCollateralAmount(amount: bigint, collateralBps: bigint): bigint {
  return (amount * collateralBps) / 10_000n;
}

export interface StatusDisplay {
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const STATUS_META: Record<NoteStatus, StatusDisplay> = {
  [NoteStatus.Active]: {
    label: "Aktif",
    shortLabel: "Aktif",
    description: "Senet dolaşımda. Ciro edilebilir, kurum pazarına listelenebilir veya vadede ödenebilir.",
    badgeClass: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
    dotClass: "bg-zinc-300",
  },
  [NoteStatus.Listed]: {
    label: "Listelendi",
    shortLabel: "Listelendi",
    description: "Onaylı finans kurumlarının iskontolu alımı için Kurum Pazarı'nda bekliyor.",
    badgeClass: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
    dotClass: "bg-emerald-400",
  },
  [NoteStatus.Financed]: {
    label: "Finanse Edildi",
    shortLabel: "Finanse Edildi",
    description: "Onaylı bir finans kurumu tarafından satın alındı. Vade tarihinde borçlu ödemesi bekleniyor.",
    badgeClass: "border-sky-500/35 bg-sky-500/12 text-sky-300",
    dotClass: "bg-sky-400",
  },
  [NoteStatus.Paid]: {
    label: "Ödendi",
    shortLabel: "Ödendi",
    description: "Borçlu tarafından eksiksiz ödendi. Ciro zincirindeki tüm teminatlar sahiplerine iade edildi.",
    badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
    dotClass: "bg-emerald-400",
  },
  [NoteStatus.Defaulted]: {
    label: "Temerrüt",
    shortLabel: "Temerrüt",
    description: "Vadesinde ödenmedi. Kontrat, ciro zincirinde sondan başa giderek teminatlardan otomatik tahsilat yaptı.",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    dotClass: "bg-rose-400",
  },
};

export function formatRemainingTime(maturityUnix: bigint, nowUnix: number) {
  const diff = Number(maturityUnix) - nowUnix;
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: diff };
  }
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;
  return { expired: false, days, hours, minutes, seconds, totalSeconds: diff };
}
