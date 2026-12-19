import { createConfig, http, injected } from "wagmi";
import { defineChain, fallback } from "viem";
import { monadTestnet as viemMonadTestnet } from "viem/chains";
import { MONAD_CHAIN_ID, MONAD_EXPLORER_URL, MONAD_RPC_URL } from "./contracts";

export const monadTestnet = defineChain({
  ...viemMonadTestnet,
  id: MONAD_CHAIN_ID,
  name: "Monad Testnet",
  nativeCurrency: {
    name: "MON",
    symbol: "MON",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [MONAD_RPC_URL],
    },
  },
  blockExplorers: {
    default: {
      name: "Monad Explorer",
      url: MONAD_EXPLORER_URL,
    },
  },
  testnet: true,
});

export const wagmiConfig = createConfig({
  chains: [monadTestnet],
  connectors: [injected()],
  transports: {
    [monadTestnet.id]: fallback(
      [
        http("https://monad-testnet.drpc.org", { retryCount: 1 }),
        http("https://rpc.ankr.com/monad_testnet", { retryCount: 1 }),
        http(MONAD_RPC_URL, { retryCount: 1 }),
      ],
      { rank: false }
    ),
  },
  ssr: true,
});
