import type { Address } from "viem";

/**
 * Kontrat adresleri — Kontrat ekibi dağıtımı tamamladığında bu adresleri doldurun
 * (veya web/.env.local içinde NEXT_PUBLIC_CIRO_PROTOCOL_ADDRESS / NEXT_PUBLIC_MOCK_USDC_ADDRESS tanımlayın).
 */
export const CIRO_PROTOCOL_ADDRESS: Address | "" =
  (process.env.NEXT_PUBLIC_CIRO_PROTOCOL_ADDRESS as Address | undefined) || "";

export const MOCK_USDC_ADDRESS: Address | "" =
  (process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS as Address | undefined) || "";

/**
 * Mock Mod: Kontratlar hazır olana kadar NEXT_PUBLIC_USE_MOCK=true ise
 * uygulama gerçekçi sahte veriler ve interaktif simülasyonla çalışır.
 * Kontrat adresleri girilip NEXT_PUBLIC_USE_MOCK=false yapıldığında
 * doğrudan Monad Testnet kontratlarıyla etkileşime geçer.
 */
export const USE_MOCK: boolean = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export const MONAD_CHAIN_ID = 10143;
export const MONAD_RPC_URL = "https://testnet-rpc.monad.xyz";
export const MONAD_EXPLORER_URL = "https://testnet.monadexplorer.com";

export function isValidAddress(addr: string): addr is Address {
  return /^0x[a-fA-F0-9]{40}$/.test(addr);
}

export function isContractsConfigured(): boolean {
  return isValidAddress(CIRO_PROTOCOL_ADDRESS) && isValidAddress(MOCK_USDC_ADDRESS);
}

export function getExplorerTxUrl(hash: string): string {
  return `${MONAD_EXPLORER_URL}/tx/${hash}`;
}

export function getExplorerAddressUrl(address: string): string {
  return `${MONAD_EXPLORER_URL}/address/${address}`;
}
