pitch.md
# Ciro — 1 Dakikalık Sunum ve Jüri Soru-Cevap

## 1 Dakikalık Sözlü Sunum
Yaklaşık 130 kelime — sakin bir tempoda 55–60 saniye sürer.

> Türkiye'de esnaf vadeli satış yaptığında elinde senet kalır. Paraya bugün ihtiyacı varsa senedi kırdırmak zorunda; bu pahalı, yavaş ve sahte senet riski taşır. Senet ödenmezse cirantalardan tahsilat aylarca mahkeme ve icra demektir.
>
> Biz **Ciro**'yu geliştirdik: Türk usulü cirolu senedi Monad testnet'e taşıyan bir protokol. Senet zincirde düzenlenir; aynı senedin iki kişiye birden satılması engellenir ve geçmiş değiştirilemez. Her ciroda ciro eden kişi teminat bırakır. Senedi yalnızca kontratta onaylı lisanslı finans kurumları indirimli alabilir; satıcının parası saniyeler içinde gelir. Borçlu vadede öderse teminatlar iade edilir. Ödemezse akıllı kontrat ciro zincirinde sondan başa doğru teminatlardan otomatik tahsilat yapar.
>
> Brezilya ve Arjantin kaydı dijitalleştirdi, bazı projeler fatura faktoringi yapıyor; biz ciranta sorumluluğunu koda bağladık. Monad'ın hızı ve düşük ücreti küçük esnaf senetlerini de ekonomik kılar. Gelirimiz senet başı sabit ücret ve finansmandan yüzde bir. Bugün testnet prototipiyiz.

## Jüri Soruları ve Kısa Cevaplar (8 Soru)

* **1. Bu senet kırdırma ya da tefecilik değil mi?**
  Hayır. Platform para vermez ve senet satın almaz. Kontratta senedi iskontoyla alabilen tek taraf onaylı lisanslı finans kurumlarıdır; bireyler arası senet kırdırma yoktur. Bu bir testnet prototipidir, hukuki tavsiye değildir; ürünleşme öncesi avukat görüşü ve lisanslı ortaklık şarttır.

* **2. Brezilya ve Arjantin zaten yapıyor, farkınız ne?**
  Brezilya (`duplicata escritural`) ve Arjantin (`ECHEQ`) senedi dijital kayda aldı. Centrifuge ve Huma gibi projeler de zincirde fatura faktoringi yapıyor. Bizim farkımız ödenmeyen senedin tahsilatını, yani kanundaki ciranta sorumluluğunu teminatlı biçimde doğrudan akıllı kontrata bağlamamız.

* **3. Borçlu hiç ödemezse ve teminat yetmezse ne olur?**
  Kontrat önce ciro zincirinde sondan başa doğru kilitli teminatların tamamını tahsil eder. Teminat borcu kapatmaya yetmezse kalan kısım zincir dışı yasal takip ve icra sürecine kalır; gerçek üründe bu süreci lisanslı faktoring ortağı yürütür.

* **4. Neden blokzincir, neden Monad?**
  Blokzincir aynı senedin iki kişiye birden satılmasını engeller ve değiştirilemez işlem geçmişi sağlar. Monad'ın hızı ve düşük işlem ücreti ise küçük tutarlı esnaf senetlerini de ekonomik hale getirir ve nakde çevirme süresini saniyelere indirir.

* **5. 2 ay sonra bunu kim kullanır?**
  Hedefimiz önce lisanslı bir faktoring ortağıyla küçük ölçekli pilot kurmak ve stablecoin ile ödemenin yasal olduğu pazarlardaki ticari tedarik zincirlerine açılmak. Türkiye'ye giriş ise TL stablecoin veya Dijital TL düzenlemesine bağlıdır.

* **6. Her ciroda teminat kilitlemek esnafın işini zorlaştırmaz mı?**
  Teminat her adımda senedin tamamı kadar olmak zorunda değildir; risk paylaşımına göre oransal belirlenir. Borçlu vadede ödediğinde tüm teminatlar geri döner. Ayrıca nakit ihtiyacı olan satıcı senedi onaylı kuruma devredip parasına saniyeler içinde ulaşabilir.

* **7. Demodaki 2 dakikalık vade gerçek hayatta nasıl işliyor?**
  2 dakika sadece canlı demo ve jüri testi için kısaltılmış bir vadedir. Akıllı kontrat zaman damgası kullanır; gerçek ticarette 30, 60 veya 90 günlük vadelerle çalışır.

* **8. Gelir modeliniz sürdürülebilir mi?**
  Senet başına sabit ücret ve her finansman işleminden %1 alıyoruz. Monad'da işlem maliyetleri düşük kaldığı için küçük tutarlı senetlerde bile platform ekonomisi dengede kalır.
