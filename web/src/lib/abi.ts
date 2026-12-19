import type { Abi } from "viem";
import rawCiroAbi from "@/abi/CiroProtocol.json";
import rawUsdcAbi from "@/abi/MockUSDC.json";

/**
 * Kontrat ekibi ABI dosyasına doğrudan ABI dizisi ([...]) veya
 * Foundry/Hardhat artifact nesnesi ({ abi: [...] }) koyarsa her iki formatı da destekler.
 */
function unwrapAbi(raw: unknown): Abi {
  if (Array.isArray(raw)) {
    return raw as Abi;
  }
  if (raw && typeof raw === "object" && "abi" in raw && Array.isArray((raw as { abi: unknown }).abi)) {
    return (raw as { abi: Abi }).abi;
  }
  return [] as Abi;
}

export const CIRO_PROTOCOL_ABI: Abi = unwrapAbi(rawCiroAbi);
export const MOCK_USDC_ABI: Abi = unwrapAbi(rawUsdcAbi);
