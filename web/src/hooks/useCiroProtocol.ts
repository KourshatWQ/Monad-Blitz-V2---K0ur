"use client";

import { useCallback, useEffect, useState } from "react";
import {
  useAccount,
  useBalance,
  useChainId,
  usePublicClient,
  useWalletClient,
} from "wagmi";
import { parseEventLogs, type Address, type Hash } from "viem";
import {
  CIRO_PROTOCOL_ADDRESS,
  isContractsConfigured,
  MOCK_USDC_ADDRESS,
  MONAD_CHAIN_ID,
  USE_MOCK,
} from "@/config/contracts";
import { CIRO_PROTOCOL_ABI, MOCK_USDC_ABI } from "@/lib/abi";
import {
  type CollateralSeizedEvent,
  type CreditProfile,
  type NoteRecord,
  NoteStatus,
} from "@/types/ciro";
import { MOCK_DEMO_ACCOUNT, useMockProtocol } from "@/context/MockProtocolContext";
import { useNotifications } from "@/context/NotificationContext";

interface RawNoteStruct {
  id?: bigint;
  debtor?: Address;
  payee?: Address;
  amount?: bigint;
  maturity?: bigint | number;
  askPrice?: bigint;
  status?: number | bigint;
  issuedAt?: bigint | number;
  0?: bigint;
  1?: Address;
  2?: Address;
  3?: bigint;
  4?: bigint | number;
  5?: bigint;
  6?: number | bigint;
  7?: bigint | number;
}

function parseCreditResult(cred: unknown): CreditProfile {
  if (Array.isArray(cred)) {
    return {
      paidCount: BigInt((cred[0] as bigint | number | string | undefined) ?? 0n),
      defaultCount: BigInt((cred[1] as bigint | number | string | undefined) ?? 0n),
    };
  }
  if (cred && typeof cred === "object") {
    const obj = cred as { paidCount?: bigint | number | string; defaultCount?: bigint | number | string };
    return {
      paidCount: BigInt(obj.paidCount ?? 0n),
      defaultCount: BigInt(obj.defaultCount ?? 0n),
    };
  }
  return { paidCount: 0n, defaultCount: 0n };
}

function normalizeRawNote(raw: RawNoteStruct, fallbackId: bigint, owner: Address, endorsers: Address[]): NoteRecord {
  return {
    id: BigInt(raw.id ?? raw[0] ?? fallbackId),
    debtor: (raw.debtor ?? raw[1]) as Address,
    payee: (raw.payee ?? raw[2]) as Address,
    amount: BigInt(raw.amount ?? raw[3] ?? 0n),
    maturity: BigInt(raw.maturity ?? raw[4] ?? 0n),
    askPrice: BigInt(raw.askPrice ?? raw[5] ?? 0n),
    status: Number(raw.status ?? raw[6] ?? 0) as NoteStatus,
    issuedAt: BigInt(raw.issuedAt ?? raw[7] ?? 0n),
    owner,
    endorsers,
  };
}

function parseSeizedLogsFromLogs(
  logs: readonly unknown[],
  noteId: bigint,
  fallbackTxHash?: Hash
): CollateralSeizedEvent[] {
  try {
    const parsed = parseEventLogs({
      abi: CIRO_PROTOCOL_ABI,
      eventName: "CollateralSeized",
      logs: logs as Parameters<typeof parseEventLogs>[0]["logs"],
      strict: false,
    });

    const events: CollateralSeizedEvent[] = [];
    parsed.forEach((log, idx) => {
      const args = (log as { args?: Record<string, unknown> }).args ?? {};
      const logNoteId = args.id ?? args.noteId ?? args[0];
      if (logNoteId !== undefined && BigInt(logNoteId as bigint | number | string) !== noteId) {
        return;
      }
      const endorser = (args.endorser ?? args.from ?? args.account ?? args[1]) as Address | undefined;
      const amount = args.amount ?? args.seized ?? args.seizedAmount ?? args[2];
      if (endorser && amount !== undefined) {
        events.push({
          noteId,
          endorser,
          amount: BigInt(amount as bigint | number | string),
          orderIndex: idx,
          txHash: ((log as { transactionHash?: Hash }).transactionHash ?? fallbackTxHash) as Hash | undefined,
        });
      }
    });
    return events;
  } catch {
    return [];
  }
}

export function useCiroProtocol() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: MONAD_CHAIN_ID });
  const { data: walletClient } = useWalletClient();
  const { data: nativeBalance } = useBalance({
    address,
    chainId: MONAD_CHAIN_ID,
    query: { enabled: Boolean(address) && !USE_MOCK },
  });

  const mock = useMockProtocol();
  const { pushTxNotification } = useNotifications();

  const [onChainNotes, setOnChainNotes] = useState<NoteRecord[]>([]);
  const [onChainUsdcBalance, setOnChainUsdcBalance] = useState<bigint>(0n);
  const [onChainAllowance, setOnChainAllowance] = useState<bigint>(0n);
  const [onChainCollateralBps, setOnChainCollateralBps] = useState<bigint>(4000n);
  const [onChainIsFinancier, setOnChainIsFinancier] = useState<boolean>(false);
  const [onChainCredit, setOnChainCredit] = useState<CreditProfile>({ paidCount: 0n, defaultCount: 0n });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const configured = isContractsConfigured();
  const effectiveMock = USE_MOCK;

  // Keep mock user synced with connected wallet address when in mock mode
  useEffect(() => {
    if (effectiveMock && address) {
      mock.syncUserAddress(address);
    }
  }, [effectiveMock, address, mock]);

  const activeAddress: Address | undefined = effectiveMock
    ? (address ?? MOCK_DEMO_ACCOUNT)
    : address;

  const isWrongChain = Boolean(isConnected && chainId !== MONAD_CHAIN_ID);

  const fetchOnChainData = useCallback(async () => {
    if (effectiveMock || !configured || !publicClient) return;
    const ciroAddr = CIRO_PROTOCOL_ADDRESS as Address;
    const usdcAddr = MOCK_USDC_ADDRESS as Address;

    setIsLoading(true);
    try {
      const [nextIdRaw, collateralBpsRaw] = await Promise.all([
        publicClient.readContract({
          address: ciroAddr,
          abi: CIRO_PROTOCOL_ABI,
          functionName: "nextId",
        }) as Promise<bigint>,
        publicClient
          .readContract({
            address: ciroAddr,
            abi: CIRO_PROTOCOL_ABI,
            functionName: "endorseCollateralBps",
          })
          .catch(() => 4000n) as Promise<bigint>,
      ]);

      setOnChainCollateralBps(BigInt(collateralBpsRaw ?? 4000n));

      const nextIdNum = Number(nextIdRaw ?? 0n);
      const idsToTry: bigint[] = [];
      for (let i = 0; i < Math.min(nextIdNum, 100); i++) {
        idsToTry.push(BigInt(i));
      }

      const fetchedNotes: NoteRecord[] = [];
      await Promise.all(
        idsToTry.map(async (id) => {
          try {
            const [rawNote, endorsers, owner] = await Promise.all([
              publicClient.readContract({
                address: ciroAddr,
                abi: CIRO_PROTOCOL_ABI,
                functionName: "getNote",
                args: [id],
              }) as Promise<RawNoteStruct>,
              publicClient
                .readContract({
                  address: ciroAddr,
                  abi: CIRO_PROTOCOL_ABI,
                  functionName: "getEndorsers",
                  args: [id],
                })
                .catch(() => []) as Promise<Address[]>,
              publicClient
                .readContract({
                  address: ciroAddr,
                  abi: CIRO_PROTOCOL_ABI,
                  functionName: "ownerOf",
                  args: [id],
                })
                .catch(() => "0x0000000000000000000000000000000000000000" as Address) as Promise<Address>,
            ]);

            const normalized = normalizeRawNote(rawNote, id, owner, endorsers ?? []);
            if (normalized.amount > 0n) {
              fetchedNotes.push(normalized);
            }
          } catch {
            // ID slot unused (e.g. 1-indexed contract skipping 0)
          }
        })
      );

      fetchedNotes.sort((a, b) => (b.id > a.id ? 1 : -1));
      setOnChainNotes(fetchedNotes);

      if (address) {
        const [bal, allow, fin, cred] = await Promise.all([
          publicClient
            .readContract({
              address: usdcAddr,
              abi: MOCK_USDC_ABI,
              functionName: "balanceOf",
              args: [address],
            })
            .catch(() => 0n) as Promise<bigint>,
          publicClient
            .readContract({
              address: usdcAddr,
              abi: MOCK_USDC_ABI,
              functionName: "allowance",
              args: [address, ciroAddr],
            })
            .catch(() => 0n) as Promise<bigint>,
          publicClient
            .readContract({
              address: ciroAddr,
              abi: CIRO_PROTOCOL_ABI,
              functionName: "isFinancier",
              args: [address],
            })
            .catch(() => false) as Promise<boolean>,
          publicClient
            .readContract({
              address: ciroAddr,
              abi: CIRO_PROTOCOL_ABI,
              functionName: "creditOf",
              args: [address],
            })
            .catch(() => [0n, 0n] as const) as Promise<readonly [bigint, bigint] | { paidCount: bigint; defaultCount: bigint }>,
        ]);

        setOnChainUsdcBalance(BigInt(bal ?? 0n));
        setOnChainAllowance(BigInt(allow ?? 0n));
        setOnChainIsFinancier(Boolean(fin));
        setOnChainCredit(parseCreditResult(cred));
      }
    } finally {
      setIsLoading(false);
    }
  }, [address, configured, effectiveMock, publicClient]);

  useEffect(() => {
    if (!effectiveMock && configured) {
      fetchOnChainData();
    }
  }, [effectiveMock, configured, fetchOnChainData]);

  const getCreditOf = useCallback(
    async (addr: Address): Promise<CreditProfile> => {
      if (effectiveMock) {
        return mock.getCredit(addr);
      }
      if (!configured || !publicClient) {
        return { paidCount: 0n, defaultCount: 0n };
      }
      try {
        const cred = await publicClient.readContract({
          address: CIRO_PROTOCOL_ADDRESS as Address,
          abi: CIRO_PROTOCOL_ABI,
          functionName: "creditOf",
          args: [addr],
        });
        return parseCreditResult(cred);
      } catch {
        return { paidCount: 0n, defaultCount: 0n };
      }
    },
    [configured, effectiveMock, mock, publicClient]
  );

  const fetchNoteSeizedEvents = useCallback(
    async (noteId: bigint): Promise<CollateralSeizedEvent[]> => {
      if (effectiveMock) {
        const found = mock.notes.find((n) => n.id === noteId);
        return found?.seizedEvents ?? [];
      }
      if (!configured || !publicClient) return [];
      try {
        const logs = await publicClient.getContractEvents({
          address: CIRO_PROTOCOL_ADDRESS as Address,
          abi: CIRO_PROTOCOL_ABI,
          eventName: "CollateralSeized",
          fromBlock: 0n,
          toBlock: "latest",
        });
        return parseSeizedLogsFromLogs(logs, noteId);
      } catch {
        return [];
      }
    },
    [configured, effectiveMock, mock.notes, publicClient]
  );

  const ensureLiveReady = useCallback(() => {
    if (!configured) {
      throw new Error("Kontrat adresleri henüz tanımlanmadı.");
    }
    if (!walletClient || !address || !publicClient) {
      throw new Error("Lütfen önce MetaMask cüzdanınızı bağlayın.");
    }
    if (chainId !== MONAD_CHAIN_ID) {
      throw new Error("Wrong network: 10143");
    }
    return {
      walletClient,
      publicClient,
      ciroAddr: CIRO_PROTOCOL_ADDRESS as Address,
      usdcAddr: MOCK_USDC_ADDRESS as Address,
      account: address,
    };
  }, [address, chainId, configured, publicClient, walletClient]);

  const approveUsdc = useCallback(
    async (amount: bigint): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.approveUsdc(amount);
        pushTxNotification("mUSDC Harcama İzni Onaylandı", hash, "Artık 2. adıma geçerek işlemi gönderebilirsiniz.");
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, usdcAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: usdcAddr,
        abi: MOCK_USDC_ABI,
        functionName: "approve",
        gas: 300_000n,
        args: [ciroAddr, amount],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification("mUSDC Harcama İzni Onaylandı", hash);
      await fetchOnChainData();
      return hash;
    },
    [effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const faucet = useCallback(async (): Promise<Hash> => {
    if (effectiveMock) {
      const hash = await mock.faucet();
      pushTxNotification("10.000 mUSDC Hesabınıza Aktarıldı", hash, "Test bakiyeniz güncellendi.");
      return hash;
    }
    const { walletClient: wc, publicClient: pc, usdcAddr, account } = ensureLiveReady();
    const hash = await wc.writeContract({
      address: usdcAddr,
      abi: MOCK_USDC_ABI,
      functionName: "faucet",
      gas: 300_000n,
      args: [],
      account,
    });
    await pc.waitForTransactionReceipt({ hash });
    pushTxNotification("10.000 mUSDC Test Bakiyesi Alındı", hash);
    await fetchOnChainData();
    return hash;
  }, [effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]);

  const issueNote = useCallback(
    async (payee: Address, amount: bigint, maturity: bigint) => {
      if (effectiveMock) {
        const res = await mock.issueNote(activeAddress ?? MOCK_DEMO_ACCOUNT, payee, amount, maturity);
        pushTxNotification(`Senet #${res.noteId.toString()} Düzenlendi`, res.hash, "Senet zincir üzerinde oluşturuldu.");
        return res;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      // Senet ücreti (issueFee) kontrat tarafından mUSDC olarak çekiliyor; önce onay vermek gerekir.
      const approveHash = await wc.writeContract({
        address: MOCK_USDC_ADDRESS as Address,
        abi: MOCK_USDC_ABI,
        functionName: "approve",
        gas: 300_000n,
        args: [ciroAddr, 1_000_000n * 1_000_000n],
        account,
      });
      const approveReceipt = await pc.waitForTransactionReceipt({ hash: approveHash });
      if (approveReceipt.status !== "success") {
        throw new Error("Ücret onayı zincirde başarısız oldu.");
      }
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "issueNote",
        gas: 2_000_000n,
        args: [payee, amount, maturity],
        account,
      });
      const receipt = await pc.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        throw new Error("Senet işlemi zincirde başarısız oldu (execution reverted).");
      }
      let noteId: bigint | undefined;
      try {
        const parsed = parseEventLogs({
          abi: CIRO_PROTOCOL_ABI,
          eventName: "NoteIssued",
          logs: receipt.logs,
          strict: false,
        });
        const firstArgs = (parsed[0] as { args?: Record<string, unknown> } | undefined)?.args;
        const rawId = firstArgs?.id ?? firstArgs?.noteId ?? firstArgs?.[0];
        if (rawId !== undefined) noteId = BigInt(rawId as bigint | number | string);
      } catch {
        // Ignore parse error
      }
      pushTxNotification(noteId ? `Senet #${noteId.toString()} Düzenlendi` : "Senet Düzenlendi", hash);
      await fetchOnChainData();
      return { hash, noteId };
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const endorse = useCallback(
    async (id: bigint, to: Address): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.endorse(activeAddress ?? MOCK_DEMO_ACCOUNT, id, to);
        pushTxNotification(`Senet #${id.toString()} Ciro Edildi`, hash, "Teminat kilitlendi ve senet yeni sahibine devredildi.");
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "endorse",
        gas: 2_000_000n,
        args: [id, to],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification(`Senet #${id.toString()} Ciro Edildi`, hash);
      await fetchOnChainData();
      return hash;
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const listForFinancing = useCallback(
    async (id: bigint, askPrice: bigint): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.listForFinancing(activeAddress ?? MOCK_DEMO_ACCOUNT, id, askPrice);
        pushTxNotification(`Senet #${id.toString()} Kurum Pazarında Listelendi`, hash);
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "listForFinancing",
        gas: 2_000_000n,
        args: [id, askPrice],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification(`Senet #${id.toString()} Listelendi`, hash);
      await fetchOnChainData();
      return hash;
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const cancelListing = useCallback(
    async (id: bigint): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.cancelListing(activeAddress ?? MOCK_DEMO_ACCOUNT, id);
        pushTxNotification(`Senet #${id.toString()} Listelemesi İptal Edildi`, hash);
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "cancelListing",
        gas: 2_000_000n,
        args: [id],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification(`Senet #${id.toString()} Listelemesi İptal Edildi`, hash);
      await fetchOnChainData();
      return hash;
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const buyNote = useCallback(
    async (id: bigint): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.buyNote(activeAddress ?? MOCK_DEMO_ACCOUNT, id);
        pushTxNotification(`Senet #${id.toString()} Satın Alındı`, hash, "Satıcıya nakit anında aktarıldı.");
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "buyNote",
        gas: 2_000_000n,
        args: [id],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification(`Senet #${id.toString()} Satın Alındı`, hash);
      await fetchOnChainData();
      return hash;
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const repay = useCallback(
    async (id: bigint): Promise<Hash> => {
      if (effectiveMock) {
        const hash = await mock.repay(activeAddress ?? MOCK_DEMO_ACCOUNT, id);
        pushTxNotification(`Senet #${id.toString()} Ödendi`, hash, "Ciro zincirindeki tüm teminatlar sahiplerine iade edildi.");
        return hash;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "repay",
        gas: 2_000_000n,
        args: [id],
        account,
      });
      await pc.waitForTransactionReceipt({ hash });
      pushTxNotification(`Senet #${id.toString()} Ödendi`, hash);
      await fetchOnChainData();
      return hash;
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const claimDefault = useCallback(
    async (id: bigint): Promise<{ hash: Hash; seizedEvents: CollateralSeizedEvent[] }> => {
      if (effectiveMock) {
        const res = await mock.claimDefault(activeAddress ?? MOCK_DEMO_ACCOUNT, id);
        pushTxNotification(
          `Senet #${id.toString()} Teminatlardan Tahsil Edildi`,
          res.hash,
          `${res.seizedEvents.length} cirantadan sondan başa otomatik tahsilat tamamlandı.`
        );
        return res;
      }
      const { walletClient: wc, publicClient: pc, ciroAddr, account } = ensureLiveReady();
      const hash = await wc.writeContract({
        address: ciroAddr,
        abi: CIRO_PROTOCOL_ABI,
        functionName: "claimDefault",
        gas: 2_000_000n,
        args: [id],
        account,
      });
      const receipt = await pc.waitForTransactionReceipt({ hash });
      const seizedEvents = parseSeizedLogsFromLogs(receipt.logs, id, hash);
      pushTxNotification(`Senet #${id.toString()} Temerrüt Tahsilatı Tamamlandı`, hash);
      await fetchOnChainData();
      return { hash, seizedEvents };
    },
    [activeAddress, effectiveMock, ensureLiveReady, fetchOnChainData, mock, pushTxNotification]
  );

  const notes = effectiveMock ? mock.notes : onChainNotes;
  const usdcBalance = effectiveMock ? mock.usdcBalance : onChainUsdcBalance;
  const allowance = effectiveMock ? mock.allowance : onChainAllowance;
  const endorseCollateralBps = effectiveMock ? mock.endorseCollateralBps : onChainCollateralBps;
  const isFinancier = effectiveMock ? mock.isFinancier : onChainIsFinancier;
  const credit = effectiveMock ? mock.getCredit(activeAddress) : onChainCredit;

  return {
    isMock: effectiveMock,
    isConfigured: configured,
    activeAddress,
    isWalletConnected: isConnected,
    isWrongChain,
    nativeBalanceFormatted: nativeBalance
      ? `${Number(nativeBalance.formatted).toFixed(4)} MON`
      : effectiveMock
      ? "2,4500 MON"
      : "0,0000 MON",
    usdcBalance,
    allowance,
    endorseCollateralBps,
    isFinancier,
    credit,
    notes,
    isLoading,
    refetchAll: fetchOnChainData,
    getCreditOf,
    fetchNoteSeizedEvents,
    approveUsdc,
    faucet,
    issueNote,
    endorse,
    listForFinancing,
    cancelListing,
    buyNote,
    repay,
    claimDefault,
    toggleMockFinancier: mock.toggleFinancier,
  };
}
