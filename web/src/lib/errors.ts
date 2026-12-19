export function translateContractError(err: unknown): string {
  const raw = extractErrorMessage(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes("user rejected") ||
    lower.includes("user denied") ||
    lower.includes("rejected the request") ||
    lower.includes("action_rejected") ||
    lower.includes("4001")
  ) {
    return "İşlem cüzdanınızda iptal edildi.";
  }

  if (
    lower.includes("notfinancier") ||
    lower.includes("not financier") ||
    lower.includes("only financier") ||
    lower.includes("onlyfinancier") ||
    lower.includes("unauthorized financier")
  ) {
    return "Bu senedi yalnızca onaylı finans kurumları satın alabilir.";
  }

  if (
    lower.includes("notowner") ||
    lower.includes("not owner") ||
    lower.includes("only owner") ||
    lower.includes("onlyowner") ||
    lower.includes("not note owner")
  ) {
    return "Bu işlem yalnızca senedin mevcut sahibi tarafından yapılabilir.";
  }

  if (
    lower.includes("notdebtor") ||
    lower.includes("not debtor") ||
    lower.includes("only debtor")
  ) {
    return "Bu işlem yalnızca senedin borçlusu tarafından yapılabilir.";
  }

  if (
    lower.includes("notmatured") ||
    lower.includes("not matured") ||
    lower.includes("maturity not reached") ||
    lower.includes("before maturity") ||
    lower.includes("too early")
  ) {
    return "Senedin vadesi henüz dolmadı. Temerrüt tahsilatı vade geçtikten sonra başlatılabilir.";
  }

  if (
    lower.includes("expired") ||
    lower.includes("already matured") ||
    lower.includes("past maturity") ||
    lower.includes("invalid maturity")
  ) {
    return "Geçersiz vade tarihi veya senedin vadesi geçmiş durumda.";
  }

  if (
    lower.includes("insufficient allowance") ||
    lower.includes("erc20insufficientallowance") ||
    lower.includes("allowance")
  ) {
    return "mUSDC harcama izni yetersiz. Önce 'Onayla' adımını tamamlayın.";
  }

  if (
    lower.includes("insufficient balance") ||
    lower.includes("erc20insufficientbalance") ||
    lower.includes("transfer amount exceeds balance")
  ) {
    return "Cüzdanınızdaki mUSDC bakiyesi bu işlem için yetersiz. 'Test mUSDC Al' ile bakiye alabilirsiniz.";
  }

  if (lower.includes("insufficient funds for gas") || lower.includes("insufficient funds")) {
    return "İşlem ücreti (gas) için cüzdanınızda yeterli Monad Testnet MON bulunmuyor.";
  }

  if (
    lower.includes("notlisted") ||
    lower.includes("not listed") ||
    lower.includes("invalidstatus") ||
    lower.includes("invalid status") ||
    lower.includes("wrong status")
  ) {
    return "Senedin mevcut durumu bu işleme izin vermiyor.";
  }

  if (lower.includes("already paid") || lower.includes("alreadypaid")) {
    return "Bu senet zaten ödenmiş.";
  }

  if (lower.includes("already defaulted") || lower.includes("alreadydefaulted")) {
    return "Bu senet için temerrüt tahsilatı zaten tamamlanmış.";
  }

  if (
    lower.includes("self") ||
    lower.includes("same address") ||
    lower.includes("cannot endorse to self")
  ) {
    return "Kendi adresinize senet düzenleyemez veya ciro edemezsiniz.";
  }

  if (lower.includes("zero address") || lower.includes("invalid address")) {
    return "Geçersiz cüzdan adresi girdiniz.";
  }

  if (lower.includes("askprice") || lower.includes("ask price") || lower.includes("invalid price")) {
    return "Satış fiyatı sıfırdan büyük ve senet tutarından düşük olmalıdır.";
  }

  if (
    lower.includes("chain mismatch") ||
    lower.includes("wrong network") ||
    lower.includes("10143")
  ) {
    return "Cüzdanınız yanlış ağda. Lütfen Monad Testnet (Chain ID: 10143) ağına geçin.";
  }

  if (lower.includes("connector not connected") || lower.includes("no provider")) {
    return "Lütfen önce MetaMask cüzdanınızı bağlayın.";
  }

  if (lower.includes("not configured") || lower.includes("kontrat adresi")) {
    return "Kontrat adresleri henüz tanımlanmamış. Lütfen web/src/config/contracts.ts dosyasını güncelleyin veya Mock Mod'u kullanın.";
  }

  if (raw.length > 0 && raw.length < 180) {
    return `İşlem başarısız oldu: ${raw}`;
  }

  return "İşlem gerçekleştirilirken beklenmeyen bir hata oluştu. Lütfen parametreleri ve cüzdan bağlantınızı kontrol edin.";
}

function extractErrorMessage(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const e = err as Record<string, unknown>;
    if (typeof e.shortMessage === "string" && e.shortMessage) return e.shortMessage;
    if (typeof e.details === "string" && e.details) return e.details;
    if (typeof e.reason === "string" && e.reason) return e.reason;
    if (e.cause && typeof e.cause === "object") {
      const nested = extractErrorMessage(e.cause);
      if (nested) return nested;
    }
    if (typeof e.message === "string") return e.message;
  }
  return "";
}
