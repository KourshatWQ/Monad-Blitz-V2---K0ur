"use client";

import { useReadContract } from "wagmi";
import type { Address } from "viem";
import { CIRO_PROTOCOL_ADDRESS, MONAD_CHAIN_ID, USE_MOCK, isContractsConfigured } from "@/config/contracts";
import { CIRO_PROTOCOL_ABI } from "@/lib/abi";
import { useMockProtocol } from "@/context/MockProtocolContext";

/**
 * Zincirdeki en son düzenlenen senedin id'sini döndürür (id'ler 0'dan başlar → nextId - 1).
 * Hiç senet yoksa ya da veri henüz okunmadıysa null döner; çağıran bileşen linki gizlemelidir.
 */
export function useLatestNoteId(): bigint | null {
  const mock = useMockProtocol();
  const enabled = !USE_MOCK && isContractsConfigured();

  const { data } = useReadContract({
    address: CIRO_PROTOCOL_ADDRESS as Address,
    abi: CIRO_PROTOCOL_ABI,
    functionName: "nextId",
    chainId: MONAD_CHAIN_ID,
    query: { enabled, refetchInterval: 15_000 },
  });

  if (USE_MOCK) {
    if (mock.notes.length === 0) return null;
    return mock.notes.reduce((max, n) => (n.id > max ? n.id : max), mock.notes[0].id);
  }

  const nextId = typeof data === "bigint" ? data : null;
  if (nextId === null || nextId === 0n) return null;
  return nextId - 1n;
}
