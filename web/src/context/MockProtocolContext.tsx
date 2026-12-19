"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Address, Hash } from "viem";
import {
  type CollateralSeizedEvent,
  type CreditProfile,
  type NoteRecord,
  NoteStatus,
} from "@/types/ciro";
import { calcCollateralAmount, USDC_UNIT } from "@/lib/format";

export const MOCK_DEMO_ACCOUNT: Address = "0x9A4F3821cB7E52D18a4B6201f3C98712A0E4D8B1";
const MOCK_DEBTOR_A: Address = "0x11A4E89B03C2471F96E182D04A735C228F9190B2";
const MOCK_PAYEE_A: Address = "0x22C8F104D9A6732B51E490C38B127D650E4441E7";
const MOCK_ENDORSER_1: Address = "0x33D1A725E8B3910C64F521D49C836E712A5577A4";
const MOCK_ENDORSER_2: Address = "0x44E9B631F7C4028D75A632E50D947F823B6655C1";
const MOCK_SELLER_B: Address = "0x55F2C542A6D5139E86B743F61E058A934C7731D8";
const MOCK_DEBTOR_B: Address = "0x66A1D453B5E6240F97C854A72F169B045D8819F0";
const MOCK_PAYEE_C: Address = "0x77B3E364C4F7351A08D965B83A270C156E9982E4";
const MOCK_ENDORSER_C: Address = "0x88C5F275D3A8462B19E076C94B381D267F0063A9";
const MOCK_FINANCIER_B: Address = "0xAA17D086E2B9573C20F187D05C492E378A1144F2";

const MOCK_COLLATERAL_BPS = 4000n; // %40 teminat

function randomMockHash(): Hash {
  const chars = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < 64; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out as Hash;
}

function buildInitialNotes(userAddress: Address): NoteRecord[] {
  const now = Math.floor(Date.now() / 1000);
  const hour = 3600;
  const day = 86400;

  const note1Amount = 120_000n * USDC_UNIT;
  const note1Col = calcCollateralAmount(note1Amount, MOCK_COLLATERAL_BPS); // 48.000 mUSDC

  const note2Amount = 250_000n * USDC_UNIT;
  const note2Col = calcCollateralAmount(note2Amount, MOCK_COLLATERAL_BPS); // 100.000 mUSDC

  const note3Amount = 85_000n * USDC_UNIT;
  const note3Col = calcCollateralAmount(note3Amount, MOCK_COLLATERAL_BPS); // 34.000 mUSDC

  const note4Amount = 100_000n * USDC_UNIT;
  const note4Col = calcCollateralAmount(note4Amount, MOCK_COLLATERAL_BPS);

  const note5Amount = 45_000n * USDC_UNIT;

  return [
    {
      // Senet #1: Vadesi geçmiş, ödenmemiş, 3 cirantalı — /note/1 demo ekranı için hazır!
      id: 1n,
      debtor: MOCK_DEBTOR_A,
      payee: MOCK_PAYEE_A,
      amount: note1Amount,
      maturity: BigInt(now - 2 * hour), // 2 saat önce vadesi doldu
      askPrice: 112_800n * USDC_UNIT,
      status: NoteStatus.Financed,
      issuedAt: BigInt(now - 35 * day),
      owner: userAddress,
      endorsers: [MOCK_PAYEE_A, MOCK_ENDORSER_1, MOCK_ENDORSER_2],
      endorsementDates: {
        [MOCK_PAYEE_A.toLowerCase()]: now - 30 * day,
        [MOCK_ENDORSER_1.toLowerCase()]: now - 22 * day,
        [MOCK_ENDORSER_2.toLowerCase()]: now - 14 * day,
      },
      endorsementCollaterals: {
        [MOCK_PAYEE_A.toLowerCase()]: note1Col,
        [MOCK_ENDORSER_1.toLowerCase()]: note1Col,
        [MOCK_ENDORSER_2.toLowerCase()]: note1Col,
      },
      financedAt: now - 10 * day,
    },
    {
      // Senet #2: Kurum Pazarında listelenmiş (iskontolu alıma hazır)
      id: 2n,
      debtor: MOCK_DEBTOR_B,
      payee: MOCK_PAYEE_C,
      amount: note2Amount,
      maturity: BigInt(now + 30 * day),
      askPrice: 235_000n * USDC_UNIT,
      status: NoteStatus.Listed,
      issuedAt: BigInt(now - 12 * day),
      owner: MOCK_SELLER_B,
      endorsers: [MOCK_PAYEE_C, MOCK_SELLER_B],
      endorsementDates: {
        [MOCK_PAYEE_C.toLowerCase()]: now - 8 * day,
        [MOCK_SELLER_B.toLowerCase()]: now - 3 * day,
      },
      endorsementCollaterals: {
        [MOCK_PAYEE_C.toLowerCase()]: note2Col,
        [MOCK_SELLER_B.toLowerCase()]: note2Col,
      },
    },
    {
      // Senet #3: Zamanında ödenmiş, tüm teminatlar iade edilmiş
      id: 3n,
      debtor: MOCK_DEBTOR_B,
      payee: MOCK_PAYEE_C,
      amount: note3Amount,
      maturity: BigInt(now - 5 * day),
      askPrice: 80_500n * USDC_UNIT,
      status: NoteStatus.Paid,
      issuedAt: BigInt(now - 45 * day),
      owner: MOCK_FINANCIER_B,
      endorsers: [MOCK_PAYEE_C, MOCK_ENDORSER_C],
      endorsementDates: {
        [MOCK_PAYEE_C.toLowerCase()]: now - 38 * day,
        [MOCK_ENDORSER_C.toLowerCase()]: now - 25 * day,
      },
      endorsementCollaterals: {
        [MOCK_PAYEE_C.toLowerCase()]: note3Col,
        [MOCK_ENDORSER_C.toLowerCase()]: note3Col,
      },
      financedAt: now - 20 * day,
      repaidAt: now - 6 * day,
    },
    {
      // Senet #4: Aktif — Kullanıcının sahip olduğu senet (ciro edilebilir / listelenebilir)
      id: 4n,
      debtor: MOCK_DEBTOR_A,
      payee: MOCK_ENDORSER_1,
      amount: note4Amount,
      maturity: BigInt(now + 45 * day),
      askPrice: 0n,
      status: NoteStatus.Active,
      issuedAt: BigInt(now - 5 * day),
      owner: userAddress,
      endorsers: [MOCK_ENDORSER_1],
      endorsementDates: {
        [MOCK_ENDORSER_1.toLowerCase()]: now - 2 * day,
      },
      endorsementCollaterals: {
        [MOCK_ENDORSER_1.toLowerCase()]: note4Col,
      },
    },
    {
      // Senet #5: Aktif — Kullanıcının borçlu olduğu senet (ödeme testi için)
      id: 5n,
      debtor: userAddress,
      payee: MOCK_SELLER_B,
      amount: note5Amount,
      maturity: BigInt(now + 14 * day),
      askPrice: 0n,
      status: NoteStatus.Active,
      issuedAt: BigInt(now - 3 * day),
      owner: MOCK_SELLER_B,
      endorsers: [],
      endorsementDates: {},
      endorsementCollaterals: {},
    },
  ];
}

interface MockProtocolContextValue {
  notes: NoteRecord[];
  usdcBalance: bigint;
  allowance: bigint;
  endorseCollateralBps: bigint;
  isFinancier: boolean;
  toggleFinancier: () => void;
  creditMap: Record<string, CreditProfile>;
  getCredit: (addr?: Address) => CreditProfile;
  approveUsdc: (amount: bigint) => Promise<Hash>;
  faucet: () => Promise<Hash>;
  issueNote: (debtor: Address, payee: Address, amount: bigint, maturity: bigint) => Promise<{ hash: Hash; noteId: bigint }>;
  endorse: (caller: Address, id: bigint, to: Address) => Promise<Hash>;
  listForFinancing: (caller: Address, id: bigint, askPrice: bigint) => Promise<Hash>;
  cancelListing: (caller: Address, id: bigint) => Promise<Hash>;
  buyNote: (caller: Address, id: bigint) => Promise<Hash>;
  repay: (caller: Address, id: bigint) => Promise<Hash>;
  claimDefault: (caller: Address, id: bigint) => Promise<{ hash: Hash; seizedEvents: CollateralSeizedEvent[] }>;
  syncUserAddress: (addr: Address) => void;
}

const MockProtocolContext = createContext<MockProtocolContextValue | null>(null);

export function MockProtocolProvider({ children }: { children: React.ReactNode }) {
  const [ownerAddr, setOwnerAddr] = useState<Address>(MOCK_DEMO_ACCOUNT);
  const [notes, setNotes] = useState<NoteRecord[]>(() => buildInitialNotes(MOCK_DEMO_ACCOUNT));
  const [usdcBalance, setUsdcBalance] = useState<bigint>(320_000n * USDC_UNIT);
  const [allowance, setAllowance] = useState<bigint>(0n);
  const [isFinancier, setIsFinancier] = useState<boolean>(true);
  const [creditMap, setCreditMap] = useState<Record<string, CreditProfile>>({
    [MOCK_DEMO_ACCOUNT.toLowerCase()]: { paidCount: 6n, defaultCount: 0n },
    [MOCK_DEBTOR_A.toLowerCase()]: { paidCount: 3n, defaultCount: 1n },
    [MOCK_DEBTOR_B.toLowerCase()]: { paidCount: 9n, defaultCount: 0n },
  });

  const syncUserAddress = useCallback((addr: Address) => {
    setOwnerAddr((prev) => {
      if (prev.toLowerCase() === addr.toLowerCase()) return prev;
      setNotes((currentNotes) =>
        currentNotes.map((n) => ({
          ...n,
          owner: n.owner.toLowerCase() === prev.toLowerCase() ? addr : n.owner,
          debtor: n.debtor.toLowerCase() === prev.toLowerCase() ? addr : n.debtor,
        }))
      );
      setCreditMap((prevMap) => {
        const existing = prevMap[addr.toLowerCase()] ?? prevMap[prev.toLowerCase()] ?? { paidCount: 6n, defaultCount: 0n };
        return { ...prevMap, [addr.toLowerCase()]: existing };
      });
      return addr;
    });
  }, []);

  const getCredit = useCallback(
    (addr?: Address): CreditProfile => {
      if (!addr) return { paidCount: 0n, defaultCount: 0n };
      return creditMap[addr.toLowerCase()] ?? { paidCount: 2n, defaultCount: 0n };
    },
    [creditMap]
  );

  const toggleFinancier = useCallback(() => {
    setIsFinancier((prev) => !prev);
  }, []);

  const delay = () => new Promise((r) => setTimeout(r, 450));

  const approveUsdc = useCallback(async (amount: bigint): Promise<Hash> => {
    await delay();
    setAllowance((prev) => (amount > prev ? amount : prev + amount));
    return randomMockHash();
  }, []);

  const faucet = useCallback(async (): Promise<Hash> => {
    await delay();
    setUsdcBalance((prev) => prev + 10_000n * USDC_UNIT);
    return randomMockHash();
  }, []);

  const issueNote = useCallback(
    async (debtor: Address, payee: Address, amount: bigint, maturity: bigint) => {
      await delay();
      if (debtor.toLowerCase() === payee.toLowerCase()) {
        throw new Error("Cannot issue note to self");
      }
      if (amount <= 0n) {
        throw new Error("Amount must be positive");
      }
      const now = BigInt(Math.floor(Date.now() / 1000));
      let createdId = 1n;
      setNotes((prev) => {
        const maxId = prev.reduce((acc, item) => (item.id > acc ? item.id : acc), 0n);
        createdId = maxId + 1n;
        const nextNote: NoteRecord = {
          id: createdId,
          debtor,
          payee,
          amount,
          maturity,
          askPrice: 0n,
          status: NoteStatus.Active,
          issuedAt: now,
          owner: payee,
          endorsers: [],
          endorsementDates: {},
          endorsementCollaterals: {},
        };
        return [nextNote, ...prev];
      });
      return { hash: randomMockHash(), noteId: createdId };
    },
    []
  );

  const endorse = useCallback(
    async (caller: Address, id: bigint, to: Address): Promise<Hash> => {
      await delay();
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.owner.toLowerCase() !== caller.toLowerCase()) throw new Error("NotOwner");
      if (to.toLowerCase() === caller.toLowerCase()) throw new Error("Cannot endorse to self");
      if (target.status !== NoteStatus.Active) throw new Error("InvalidStatus");

      const collateral = calcCollateralAmount(target.amount, MOCK_COLLATERAL_BPS);
      if (usdcBalance < collateral) throw new Error("ERC20InsufficientBalance");
      if (allowance < collateral) throw new Error("ERC20InsufficientAllowance");

      setUsdcBalance((b) => b - collateral);
      setAllowance((a) => (a >= collateral ? a - collateral : 0n));

      const now = Math.floor(Date.now() / 1000);
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          return {
            ...n,
            owner: to,
            endorsers: [...n.endorsers, caller],
            endorsementDates: {
              ...(n.endorsementDates ?? {}),
              [caller.toLowerCase()]: now,
            },
            endorsementCollaterals: {
              ...(n.endorsementCollaterals ?? {}),
              [caller.toLowerCase()]: collateral,
            },
          };
        })
      );
      return randomMockHash();
    },
    [allowance, notes, usdcBalance]
  );

  const listForFinancing = useCallback(
    async (caller: Address, id: bigint, askPrice: bigint): Promise<Hash> => {
      await delay();
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.owner.toLowerCase() !== caller.toLowerCase()) throw new Error("NotOwner");
      if (target.status !== NoteStatus.Active) throw new Error("InvalidStatus");
      if (askPrice <= 0n || askPrice >= target.amount) throw new Error("Invalid ask price");

      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, askPrice, status: NoteStatus.Listed } : n))
      );
      return randomMockHash();
    },
    [notes]
  );

  const cancelListing = useCallback(
    async (caller: Address, id: bigint): Promise<Hash> => {
      await delay();
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.owner.toLowerCase() !== caller.toLowerCase()) throw new Error("NotOwner");
      if (target.status !== NoteStatus.Listed) throw new Error("InvalidStatus");

      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, askPrice: 0n, status: NoteStatus.Active } : n))
      );
      return randomMockHash();
    },
    [notes]
  );

  const buyNote = useCallback(
    async (caller: Address, id: bigint): Promise<Hash> => {
      await delay();
      if (!isFinancier) throw new Error("NotFinancier");
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.status !== NoteStatus.Listed) throw new Error("NotListed");
      if (usdcBalance < target.askPrice) throw new Error("ERC20InsufficientBalance");
      if (allowance < target.askPrice) throw new Error("ERC20InsufficientAllowance");

      setUsdcBalance((b) => b - target.askPrice);
      setAllowance((a) => (a >= target.askPrice ? a - target.askPrice : 0n));

      const now = Math.floor(Date.now() / 1000);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                owner: caller,
                status: NoteStatus.Financed,
                financedAt: now,
              }
            : n
        )
      );
      return randomMockHash();
    },
    [allowance, isFinancier, notes, usdcBalance]
  );

  const repay = useCallback(
    async (caller: Address, id: bigint): Promise<Hash> => {
      await delay();
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.debtor.toLowerCase() !== caller.toLowerCase()) throw new Error("NotDebtor");
      if (target.status === NoteStatus.Paid || target.status === NoteStatus.Defaulted) {
        throw new Error("InvalidStatus");
      }
      if (usdcBalance < target.amount) throw new Error("ERC20InsufficientBalance");
      if (allowance < target.amount) throw new Error("ERC20InsufficientAllowance");

      setUsdcBalance((b) => b - target.amount);
      setAllowance((a) => (a >= target.amount ? a - target.amount : 0n));

      const now = Math.floor(Date.now() / 1000);
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: NoteStatus.Paid, repaidAt: now } : n))
      );
      setCreditMap((prev) => {
        const key = target.debtor.toLowerCase();
        const curr = prev[key] ?? { paidCount: 0n, defaultCount: 0n };
        return { ...prev, [key]: { ...curr, paidCount: curr.paidCount + 1n } };
      });
      return randomMockHash();
    },
    [allowance, notes, usdcBalance]
  );

  const claimDefault = useCallback(
    async (caller: Address, id: bigint) => {
      await delay();
      const target = notes.find((n) => n.id === id);
      if (!target) throw new Error("Senet bulunamadı");
      if (target.owner.toLowerCase() !== caller.toLowerCase()) throw new Error("NotOwner");
      if (target.status === NoteStatus.Paid || target.status === NoteStatus.Defaulted) {
        throw new Error("InvalidStatus");
      }
      const now = Math.floor(Date.now() / 1000);
      if (Number(target.maturity) > now) {
        throw new Error("NotMatured");
      }

      const hash = randomMockHash();
      const defaultCol = calcCollateralAmount(target.amount, MOCK_COLLATERAL_BPS);
      let remaining = target.amount;
      const seizedEvents: CollateralSeizedEvent[] = [];

      // Sondan başa ciro zincirinden otomatik tahsilat
      const reversedEndorsers = [...target.endorsers].reverse();
      reversedEndorsers.forEach((endorser, index) => {
        if (remaining <= 0n) return;
        const available = target.endorsementCollaterals?.[endorser.toLowerCase()] ?? defaultCol;
        const taken = available >= remaining ? remaining : available;
        if (taken > 0n) {
          remaining -= taken;
          seizedEvents.push({
            noteId: target.id,
            endorser,
            amount: taken,
            orderIndex: index,
            txHash: hash,
            timestamp: now,
          });
        }
      });

      const totalRecovered = seizedEvents.reduce((acc, ev) => acc + ev.amount, 0n);
      setUsdcBalance((b) => b + totalRecovered);

      setNotes((prev) =>
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                status: NoteStatus.Defaulted,
                defaultedAt: now,
                seizedEvents,
              }
            : n
        )
      );

      setCreditMap((prev) => {
        const key = target.debtor.toLowerCase();
        const curr = prev[key] ?? { paidCount: 0n, defaultCount: 0n };
        return { ...prev, [key]: { ...curr, defaultCount: curr.defaultCount + 1n } };
      });

      return { hash, seizedEvents };
    },
    [notes]
  );

  const value = useMemo<MockProtocolContextValue>(
    () => ({
      notes,
      usdcBalance,
      allowance,
      endorseCollateralBps: MOCK_COLLATERAL_BPS,
      isFinancier,
      toggleFinancier,
      creditMap,
      getCredit,
      approveUsdc,
      faucet,
      issueNote,
      endorse,
      listForFinancing,
      cancelListing,
      buyNote,
      repay,
      claimDefault,
      syncUserAddress,
    }),
    [
      notes,
      usdcBalance,
      allowance,
      isFinancier,
      toggleFinancier,
      creditMap,
      getCredit,
      approveUsdc,
      faucet,
      issueNote,
      endorse,
      listForFinancing,
      cancelListing,
      buyNote,
      repay,
      claimDefault,
      syncUserAddress,
    ]
  );

  // Avoid unused warning for ownerAddr
  void ownerAddr;

  return <MockProtocolContext.Provider value={value}>{children}</MockProtocolContext.Provider>;
}

export function useMockProtocol() {
  const ctx = useContext(MockProtocolContext);
  if (!ctx) {
    throw new Error("useMockProtocol must be used within MockProtocolProvider");
  }
  return ctx;
}
