demo-runbook.md
# Ciro — Canlı Demo Akış Rehberi (Runbook)

Bu rehber canlı demoda izlenecek adımları ve olası aksaklıklarda B planını içerir. Buton adları yayınlanan arayüze göre test sırasında (`docs/test-checklist.md`) birebir güncellenmelidir.

## Gerekli 3 Cüzdan
* **Cüzdan 1 — Borçlu (Mehmet):** Senedi düzenler ve vadesi geldiğinde ödemesi gereken taraftır.
* **Cüzdan 2 — Ciranta (Ahmet / Hasan):** Senedi devralır, teminat bırakarak ciro eder ve finansman sonrası nakit alır.
* **Cüzdan 3 — Finansör (Onaylı Kurum):** Kontratta yetkili lisanslı finans kurumu rolündedir; senedi iskontolu satın alır.

## Demo Öncesi Hazırlık (Sahneden 10 dk Önce)
* MetaMask'ta 3 hesap sırayla `Borçlu`, `Ciranta`, `Finansör` olarak adlandırılmış olmalı.
* Üç cüzdan da **Monad testnet** ağına bağlı olmalı.
* Üç cüzdanda da işlem ücreti (gas) ve demo teminat/ödeme akışı için yeterli test varlığı bulunmalı.
* **Finansör** cüzdanının kontratta onaylı kurum olarak tanımlı olduğu önceden doğrulanmalı.
* Tarayıcıda gereksiz sekmeler ve bildirimler kapatılmalı; yazı boyutunun okunaklı olması için yakınlaştırma `%110`–`%125` yapılmalı.
* Yedek olarak önceden çekilmiş 90 saniyelik ekran kaydı videosu ve daha önce tamamlanmış bir testnet işlem linki ayrı bir sekmede/klasörde hazır tutulmalı.

## Adım Adım Canlı Demo

### Adım 1 — Senet Düzenle
* **Cüzdan:** Borçlu
* **Buton / Aksiyon:** Siteye cüzdan bağlanır → **Senet Düzenle** (yeni senet oluşturma formu) seçilir → tutar, ilk alacaklı (**Ciranta** adresi) ve **2 dakikalık vade** girilir → oluşturma butonuna basılır ve MetaMask işlemi onaylanır.
* **Beklenen sonuç:** İşlem saniyeler içinde onaylanır. Senet listede aktif/oluşturuldu durumunda görünür; vade geri sayımı ve işlem bağlantısı (Explorer) oluşur.

### Adım 2 — Senedi Ciro Et ve Teminat Kilitle
* **Cüzdan:** Ciranta
* **Buton / Aksiyon:** MetaMask'tan **Ciranta** hesabına geçilir (arayüzün hesabı güncellediği kontrol edilir) → oluşan senet açılır → **Ciro Et** (teminat kilitleme/onay adımı gerekiyorsa önce onay, ardından ciro işlemi) seçilir → MetaMask onaylanır.
* **Beklenen sonuç:** Ciro halkası zincir geçmişine eklenir ve teminat tutarı kontratta kilitli olarak görünür.

### Adım 3 — Kurum Senedi İskontolu Satın Alır
* **Cüzdan:** Finansör
* **Buton / Aksiyon:** MetaMask'tan **Finansör** hesabına geçilir → ciro edilmiş senet seçilir → **Satın Al / Finanse Et** butonuna basılır ve işlem onaylanır.
* **Beklenen sonuç:** İşlem Monad üzerinde saniyeler içinde kesinleşir. Satıcının cüzdan bakiyesi iskontolu tutar kadar artar; senedin yeni sahibi Finansör olarak güncellenir.
* *(Opsiyonel 5 saniyelik ek kontrol)* Aynı senedi **Ciranta** cüzdanıyla tekrar satmaya veya yetkisiz cüzdanla almaya çalışırsanız işlemin reddedildiği gösterilebilir (vakit varsa yapın).

### Adım 4 — 2 Dakikalık Vadenin Dolması
* **Cüzdan:** İşlem gerekmez (ekranda **Borçlu** ödeme yapmaz).
* **Buton / Aksiyon:** Geri sayımın bitmesi beklenir. Bu sürede boş beklememek için Brezilya/Arjantin farkı, gelir modeli (%1 + sabit ücret) ve hukuki çerçeve kısaca anlatılır.
* **Beklenen sonuç:** Sayaç sıfırlanır; senet "Vadesi Doldu / Ödenmedi" durumuna düşer ve tahsilat butonu aktif olur.

### Adım 5 — Zincirden Otomatik Tahsilat
* **Cüzdan:** Finansör
* **Buton / Aksiyon:** **Tahsilat Yap / Temerrüt Çalıştır** butonuna basılır ve MetaMask işlemi onaylanır.
* **Beklenen sonuç:** Akıllı kontrat ciro zincirinde sondan başa doğru ilerleyerek kilitli teminatları tahsil eder. Senedin durumu "Tahsil Edildi / Kapatıldı" benzeri son duruma geçer ve Explorer işlem kaydı görünür.

## Bir Şey Ters Giderse — B Planı
* **MetaMask işlemi bekliyor veya RPC yanıt vermiyor:** Sayfayı yenileyip tekrar denemeden önce en fazla 15 saniye bekleyin. Düzelmezse zaman kaybetmeden hazır tutulan kayıtlı demo videosuna geçin ve canlı testnet üzerindeki önceki başarılı işlem linkini gösterin.
* **Yanlış cüzdanla işlem denendi ve hata verdi:** Onaysız bir cüzdan işlem yapmaya çalışırken hata aldıysanız: *"Az önce gördüğünüz gibi kontrat yalnızca onaylı cüzdanların bu adımı çalıştırmasına izin veriyor."* deyip doğru hesaba geçin.
* **Testnet bakiyesi yetersiz çıktı:** Yedek fonlanan cüzdandan gas gönderin; sahnede vakit yoksa önceden tamamlanmış işlem geçmişi sekmesine ve videoya geçin.
* **Vade sayacı sıfırlandı ama buton aktif olmadı:** Sayfayı bir kez yenileyin. Zincir zamanı yerel saatten birkaç saniye geride olabilir; 10 saniye bekleyip tekrar deneyin. Yine açılmazsa önceki tamamlanmış işlemin Explorer çıktısına geçin.
* **Canlı site açılmıyor veya çöktü:** Yerel yedek sunucuyu (varsa) veya doğrudan 90 saniyelik ekran kaydı videosunu oynatın. Sunuma kesintisiz devam edin.
