README.md
# Ciro

Türk usulü cirolu senedi **Monad testnet** ağına taşıyan akıllı kontrat ve web protokolü.

## Proje Özeti
Esnaf vadeli satış yaptığında elinde kâğıt senet kalır. Parayı bugün almak istediğinde senedi kırdırmak zorunda kalır; bu süreç pahalıdır, yavaştır ve sahte senet riski taşır. Senet vadesinde ödenmezse cirantalardan tahsilat aylarca mahkeme ve icra anlamına gelir.

**Ciro** bu akışı zincire taşır:
* Senet Monad zincirinde düzenlenir; geçmiş kayıt değiştirilemez ve aynı senedin iki kişiye birden satılması engellenir.
* Senet her ciro edildiğinde ciro eden taraf teminat bırakır.
* Senedi yalnızca kontratta onaylı **lisanslı finans kurumları** iskontolu satın alabilir; satıcının parası saniyeler içinde gelir.
* Borçlu vadede öderse teminatlar iade edilir. Ödemezse akıllı kontrat ciro zincirinde sondan başa doğru teminatlardan otomatik tahsilat yapar.

### Farkımız ve Neden Monad
* **Diğer örnekler:** Brezilya (`duplicata escritural`) ve Arjantin (`ECHEQ`) senedi dijital kayda aldı. Centrifuge ve Huma gibi projeler zincirde fatura faktoringi yapıyor.
* **Ciro'nun farkı:** Ödenmeyen senedin tahsilatını, yani kanundaki ciranta sorumluluğunu, teminatlı şekilde doğrudan akıllı kontrata bağlar.
* **Neden Monad:** Zincir güvenliği (çift satış ve sahte kayıt engelleme, değiştirilemez geçmiş) ile düşük işlem ücreti ve yüksek hız sayesinde küçük tutarlı esnaf senetleri bile ekonomik olur; nakde çevirme saniyeler sürer.

## Nasıl Çalışır (Adım Adım)
1. **Düzenleme:** Borçlu, tutarı ve vadeyi girerek senedi Monad testnet üzerinde oluşturur. (Canlı demoda vade 2 dakika olarak ayarlanır.)
2. **Ciro ve Teminat:** Senedi devreden her ciranta belirlenen teminatı kontrata kilitler.
3. **İskontolu Finansman:** Yalnızca kontratta onaylı bir lisanslı finans kurumu senedi indirimli satın alır; ödeme satıcıya saniyeler içinde ulaşır.
4. **Vade Sonu:**
   * **Borçlu öderse:** Finansör alacağını alır, kilitli teminatlar cirantalara iade edilir.
   * **Borçlu ödemezse:** Akıllı kontrat ciro zincirinde sondan başa doğru teminatlardan otomatik tahsilat yapar.

## Mimari
* `contracts/` — Akıllı kontratlar, senet yaşam döngüsü, ciro/teminat mantığı, onaylı finans kurumu kontrolü ve testler.
* `web/` — Borçlu, Ciranta ve Finansör cüzdanlarıyla etkileşim sağlayan web arayüzü.
* `docs/` — Sunum, video metni, canlı demo rehberi, test listesi ve hata kayıtları.
  * `docs/video-script.md`
  * `docs/pitch.md`
  * `docs/demo-runbook.md`
  * `docs/test-checklist.md`
  * `docs/bugs.md`

## Canlı Site ve Kontrat Adresi
* **Ağ:** Monad Testnet
* **Canlı Site URL:** _yayın sonrası eklenecek_
* **Kontrat Adresi:** _testnet dağıtımı sonrası eklenecek_
* **Block Explorer Bağlantısı:** _testnet dağıtımı sonrası eklenecek_

## Kurulum
```bash
git clone [https://github.com/KourshatWQ/Monad-Blitz-V2---K0ur.git](https://github.com/KourshatWQ/Monad-Blitz-V2---K0ur.git)
cd Monad-Blitz-V2---K0ur
git checkout docs
```
* Akıllı kontrat kurulum ve dağıtım komutları için `contracts/` klasöründeki yapılandırma dosyasına bakın.
* Web arayüzünü yerel olarak çalıştırmak ve ortam değişkenlerini (RPC ve kontrat adresi) tanımlamak için `web/` klasöründeki `package.json` komutlarını kullanın.
* MetaMask cüzdanınızda Monad testnet ağının ekli ve gas için test MON bakiyenizin hazır olması gerekir.

## Gelir Modeli
* Senet düzenleme başına sabit ücret.
* Her finansman işleminden **%1** komisyon.

## Hukuki Not
Platform para vermez ve senet satın almaz. Senedi iskontoyla alabilen tek taraf akıllı kontratta onaylı lisanslı finans kurumlarıdır; bu nedenle bireyler arası senet kırdırma yoktur. Bu repo bir **testnet prototipidir**. Gerçek bir ürün için lisanslı faktoring ortağı ve stablecoin ile ödemenin yasal olduğu pazarlar gerekir. Türkiye'ye giriş TL stablecoin / Dijital TL düzenlemesine bağlıdır. Buradaki bilgiler hukuki tavsiye değildir; ürünleşme öncesinde avukat görüşü alınacaktır.

## Yol Haritası
* **Şimdi:** Monad testnet üzerinde çalışan prototip ve hackathon canlı demosu.
* **Kısa vade:** Kontrat güvenlik incelemesi, hata düzeltmeleri ve hukuki görüş alınması.
* **Orta vade:** Lisanslı faktoring ortağıyla pilot çalışma ve stablecoin ödemesinin yasal olduğu pazarlarda denemeler.
* **Uzun vade:** Düzenlemeler netleştiğinde (TL stablecoin / Dijital TL) Türkiye pazarına uyum.

## Ekip
* **Üye 1:** _isim ve rol eklenecek_
* **Üye 2:** _isim ve rol eklenecek_
