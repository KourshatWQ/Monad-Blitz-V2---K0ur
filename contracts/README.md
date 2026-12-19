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

## Monad testnet deploy (chain id 10143)

| Kontrat | Adres | Explorer (doğrulanmış) |
|---|---|---|
| CiroProtocol | `0xFA785B40378060b5fb4EF0C464ae7583e2D66635` | https://testnet.monadvision.com/address/0xFA785B40378060b5fb4EF0C464ae7583e2D66635 |
| MockUSDC | `0x3ed70B53Ab4725ce8d6b0a3458bbD0662105536c` | https://testnet.monadvision.com/address/0x3ed70B53Ab4725ce8d6b0a3458bbD0662105536c |

Owner / ilk finansör: `0x45c041c9Df5341Bd49973503467fAF4E6C700DFe`
