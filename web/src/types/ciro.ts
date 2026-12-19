import type { Address, Hash } from "viem";

export enum NoteStatus {
  Active = 0,
  Listed = 1,
  Financed = 2,
  Paid = 3,
  Defaulted = 4,
}

export interface CollateralSeizedEvent {
  noteId: bigint;
  endorser: Address;
  amount: bigint;
  orderIndex: number;
  txHash?: Hash;
  timestamp?: number;
}

export interface NoteRecord {
  id: bigint;
  debtor: Address;
  payee: Address;
  amount: bigint; // 6 decimals (mUSDC)
  maturity: bigint; // uint64 unix seconds
  askPrice: bigint; // 6 decimals (mUSDC)
  status: NoteStatus;
  issuedAt: bigint; // unix seconds
  owner: Address;
  endorsers: Address[];
  /** Opsiyonel zaman damgaları (event veya mock verisinden) */
  endorsementDates?: Record<string, number>;
  endorsementCollaterals?: Record<string, bigint>;
  financedAt?: number;
  repaidAt?: number;
  defaultedAt?: number;
  seizedEvents?: CollateralSeizedEvent[];
}

export interface CreditProfile {
  paidCount: bigint;
  defaultCount: bigint;
}

export interface TxNotification {
  id: string;
  title: string;
  description?: string;
  hash: Hash;
  timestamp: number;
}
