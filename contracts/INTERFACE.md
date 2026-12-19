# Ciro Protocol — Kontrat Arayüzü

Frontend bu isimlere göre yazılıyor. **Değiştirmeyin.**

- Ağ: Monad testnet (chain id `10143`, RPC `https://testnet-rpc.monad.xyz`)
- Para birimi: `MockUSDC` (mUSDC), **6 decimal**. `faucet()` çağırana 10.000 mUSDC basar.
- NFT: `CiroProtocol` — ERC-721 "Ciro Senet" / "SENET"
- Ödeme yapan her fonksiyondan önce kullanıcı mUSDC için `approve(CiroProtocol, miktar)` çağırmalı.
- Deploy adresleri: `contracts/deployments/monad-testnet.json`
- ABI'ler: `web/src/abi/CiroProtocol.json`, `web/src/abi/MockUSDC.json`

## Tipler

```solidity
enum Status { Active, Listed, Financed, Paid, Defaulted }

struct Note {
    uint256 id;
    address debtor;
    address payee;
    uint256 amount;
    uint64  maturity;   // unix timestamp (saniye)
    uint256 askPrice;
    Status  status;
    uint64  issuedAt;
}
```

## Fonksiyonlar

```solidity
// Yazan (state değiştiren)
function issueNote(address payee, uint256 amount, uint64 maturity) returns (uint256 id) // borçlu çağırır, issueFee (1 mUSDC) öder
function endorse(uint256 id, address to)               // sahip çağırır, tutarın endorseCollateralBps'i kadar teminat kilitler
function listForFinancing(uint256 id, uint256 askPrice) // sahip çağırır
function cancelListing(uint256 id)                     // sahip çağırır
function buyNote(uint256 id)                           // yalnızca finansör, askPrice öder
function repay(uint256 id)                             // herkes çağırabilir (genelde borçlu), amount öder
function claimDefault(uint256 id)                      // yalnızca sahip, vade geçmişse
function addFinancier(address)                         // onlyOwner
function removeFinancier(address)                      // onlyOwner
function withdrawTreasury(address to)                  // onlyOwner

// Okuyan (view)
function isFinancier(address) view returns (bool)
function getNote(uint256 id) view returns (Note)
function getEndorsers(uint256 id) view returns (address[])
function nextId() view returns (uint256)
function creditOf(address) view returns (uint256 paidCount, uint256 defaultCount)
function treasury() view returns (uint256)
function endorseCollateralBps() view returns (uint256)  // varsayılan 2000 = %20
function issueFee() view returns (uint256)              // 1_000_000 = 1 mUSDC
function financingFeeBps() view returns (uint256)       // 100 = %1
function ownerOf(uint256 id) view returns (address)     // senedin o anki sahibi (ERC-721)
```

## Eventler

```solidity
event NoteIssued(uint256 indexed id, address indexed debtor, address indexed payee, uint256 amount, uint64 maturity);
event NoteEndorsed(uint256 indexed id, address indexed from, address indexed to, uint256 collateral);
event NoteListed(uint256 indexed id, uint256 askPrice);
event NoteFinanced(uint256 indexed id, address indexed seller, address indexed financier, uint256 price, uint256 fee);
event NoteRepaid(uint256 indexed id, address indexed payer, address indexed holder, uint256 amount);
event CollateralSeized(uint256 indexed id, address indexed endorser, uint256 amount);
event NoteDefaulted(uint256 indexed id, uint256 recovered, uint256 shortfall);
event FinancierAdded(address indexed addr);
```

## Kurallar (özet)

- Standart ERC-721 transferleri kapalı. Senet yalnızca `endorse` ve `buyNote` ile el değiştirir.
- Ciro zinciri (endorsers) en fazla 5 kişi.
- `buyNote`: satıcıya giden = askPrice − satıcının teminatı − %1 ücret. Satıcı ciro zincirine eklenir.
- `repay`: tutar senedin o anki sahibine gider, tüm teminatlar iade edilir. Borçlunun `paidCount`'u artar.
- `claimDefault`: zincirde sondan başa teminatlar tahsil edilir, kalanlar iade edilir. Borçlunun `defaultCount`'u artar.
- Status akışı: `Active` → (`Listed` ↔ `Active`) → `Financed` → `Paid` / `Defaulted`. Finansör aldıktan sonra da tekrar ciro/liste edebilir.
