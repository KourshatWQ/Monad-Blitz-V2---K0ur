# Ciro — Kontratlar (Foundry)

Arayüz: [INTERFACE.md](INTERFACE.md) · Adresler: [deployments/monad-testnet.json](deployments/monad-testnet.json)

## Kurulum

```bash
cd contracts
forge install --no-git OpenZeppelin/openzeppelin-contracts@v5.1.0 foundry-rs/forge-std@v1.9.4
forge test
```

## Deploy (Monad testnet, chain id 10143)

```bash
cp .env.example .env   # PRIVATE_KEY'i doldur, .env asla commit edilmez
source .env
forge script script/Deploy.s.sol --rpc-url monad_testnet --broadcast
```

## Finansör ekleme (yalnızca owner)

```bash
cast send <CiroProtocol> "addFinancier(address)" <CUZDAN> --rpc-url monad_testnet --private-key $PRIVATE_KEY
```
