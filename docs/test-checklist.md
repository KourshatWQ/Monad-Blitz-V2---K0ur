test-checklist.md
# Ciro — Yayın Sonrası Uçtan Uca Test Kontrol Listesi

Site yayına çıktığında aşağıdaki maddeleri sırayla deneyin. Karşılaştığınız her hatayı `docs/bugs.md` dosyasına kaydedin.

## 1. Bağlantı ve Ağ Kontrolü
- [ ] Canlı site URL'i hatasız açılıyor ve konsolda kritik hata görünmüyor.
- [ ] `Borçlu`, `Ciranta` ve `Finansör` cüzdanları MetaMask ile bağlanıp ayrılabiliyor.
- [ ] Yanlış ağdayken kullanıcıyı Monad testnet ağına geçmeye yönlendiren uyarı çalışıyor.
- [ ] Cüzdan değiştirildiğinde arayüzdeki aktif adres ve rol bilgisi yenileme gerektirmeden güncelleniyor.
- [ ] Üç cüzdanda da demo için yeterli gas (test MON) bakiyesi var.

## 2. Yetki ve Geçerlilik Kuralları
- [ ] Onaysız bir cüzdan (ör. Borçlu veya Ciranta) senedi iskontolu satın almaya çalıştığında işlem reddediliyor.
- [ ] Aynı senet ikinci kez başka birine satılmaya veya tekrar ciro edilmeye çalışıldığında reddediliyor.
- [ ] Sıfır, negatif tutar veya geçmiş vade tarihiyle senet düzenleme engelleniyor.
- [ ] Teminat onayı veya bakiyesi yetersizken ciro işlemi açık ve anlaşılır hata veriyor.
- [ ] Vade dolmadan temerrüt tahsilat butonu çalışmıyor veya kontrat işlemi reddediyor.

## 3. Mutlu Yol (Vadesinde Ödeme)
- [ ] `Borçlu` cüzdanıyla yeni senet düzenlendi ve listede göründü.
- [ ] `Ciranta` cüzdanıyla teminat kilitlenerek ciro yapıldı; geçmiş kaydı doğru oluştu.
- [ ] `Finansör` cüzdanıyla senet iskontolu satın alındı; satıcı bakiyesi arttı.
- [ ] `Borçlu` vade dolmadan borcu ödedi.
- [ ] Kilitli teminatlar ilgili cirantalara geri iade edildi ve senet "ödendi/kapandı" durumuna geçti.

## 4. Temerrüt Yolu (Canlı Demo Senaryosu — 2 dk Vade)
- [ ] `Borçlu` yeni bir senet ve **2 dakikalık vade** ile düzenledi.
- [ ] `Ciranta` ciro etti; teminat kilitli olarak doğrulandı.
- [ ] `Finansör` senedi iskontolu satın aldı; satıcı ödemesi saniyeler içinde geldi.
- [ ] 2 dakikalık geri sayım bittiğinde ödeme yapılmamış senet "vadesi doldu" durumuna geçti.
- [ ] Tahsilat tetiklendi; akıllı kontrat ciro zincirinde sondan başa doğru teminatlardan tahsilat yaptı.
- [ ] Tüm işlem bağlantıları Explorer üzerinde doğru açılıyor ve durumlar sayfa yenilendikten sonra korunuyor.

## 5. Arayüz ve Sunum Hazırlığı
- [ ] Tüm hata ve durum mesajları sade Türkçe ile görünüyor.
- [ ] `docs/demo-runbook.md` içindeki buton isimleri canlı arayüzdeki gerçek adlarla eşleşiyor.
- [ ] `README.md` içine canlı site URL'i, kontrat adresi ve ekip bilgileri eklendi.
- [ ] Gerçek banka, faktoring şirketi veya yasaklı kurum adı hiçbir ekranda veya metinde geçmiyor.
- [ ] Ekran `%110`–`%125` yakınlaştırmada projektör için okunaklı görünüyor.
- [ ] 90 saniyelik yedek demo videosu ve çalışan bir örnek Explorer bağlantısı kaydedildi.
