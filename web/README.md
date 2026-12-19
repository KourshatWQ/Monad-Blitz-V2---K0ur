# Ciro — Frontend (`/web`)

Türk usulü cirolu ticari senet protokolü **Ciro** için Next.js (App Router) + TypeScript + Tailwind CSS + wagmi v2 + viem arayüzü.

## Hızlı Başlangıç

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

## Mock Mod → Canlı Monad Testnet Geçişi

1. Kontrat adreslerini `web/src/config/contracts.ts` dosyasına (veya `.env.local` içine `NEXT_PUBLIC_CIRO_PROTOCOL_ADDRESS` & `NEXT_PUBLIC_MOCK_USDC_ADDRESS`) ekleyin.
2. Kontrat ABI dosyalarını şu konumlara bırakın (hem ham ABI dizisi `[...]` hem Foundry/Hardhat `{ abi: [...] }` formatı desteklenir):
   - `web/src/abi/CiroProtocol.json`
   - `web/src/abi/MockUSDC.json`
3. `.env.local` (ve Vercel Environment Variables) içinde:
   ```env
   NEXT_PUBLIC_USE_MOCK=false
   ```

## Vercel Dağıtımı

- **Root Directory:** `web`
- **Build Command:** `npm run build`
- **Output:** Standart Next.js App Router
