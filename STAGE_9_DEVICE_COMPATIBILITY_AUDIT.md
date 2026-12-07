# LINGUA Aşama 9 — Son kalite kontrolü ve cihaz uyumluluğu

Tarih: 2026-12-07

## Kaynak kod denetimi
- Pathway A1–B2 ders ekranları ve Context öykü/test akışı incelendi.
- Pathway ders testlerinde seçilen yanıtlar artık ortak öğrenme deposundaki Pathway modülünde saklanıyor; ders tekrar açıldığında seçenekler geri yükleniyor.
- Pathway testine eksik yanıtla gönderim yapıldığında doğru/boş/yanlış özeti ve yanıt taslağı kaydediliyor. Eksik test ders tamamlanmış sayılmıyor. Tüm sorular cevaplandığında puan ve başarı durumu kaydediliyor.
- Context öykü testlerinde seçilen yanıtlar öykü bazında kaydediliyor; eksik gönderimde sonuç özeti ve taslak saklanıyor. Eksik deneme öyküyü tamamlandı saymıyor.
- Tamamlanmış Context sonuçları yeniden açıldığında gösteriliyor ve cevaplar kilitli kalıyor. Pathway başarıyla tamamlanmış testleri de yeniden açıldığında kilitli ve sonuçlu gösteriyor.
- Writing taslağının mevcut otomatik kaydı korundu.
- Pathway ve Context script sürümleri ile Service Worker önbellek sürümü güncellendi.

## Otomatik doğrulama
- Yanıt taslağı kaydetme/geri yükleme ve eksik testin tamamlandı sayılmaması için regresyon kontrolleri eklendi.
- Tamamlanmış sonuçların yeniden açılma/kilit davranışı ve varlık sürüm eşleşmesi kontrol edildi.
- GitHub Actions sonucu PR/commit üzerinde raporlanacaktır.

## Gerçek cihaz testi — henüz doğrulanmadı
Bu ortamda kullanıcının iPhone Safari tarayıcısına, mikrofonuna veya yerel depolamasına doğrudan erişim yoktur. Bu nedenle aşağıdaki kontrollerin yapıldığı iddia edilmez:
- iPhone Safari'de gerçek dokunma/ekran düzeni ve sekme/geri gezinme.
- Mikrofon izni, kayıt ve oynatma.
- iPhone'da Writing taslağı, Pathway cevapları ve Context cevap/sonuçlarının sayfa yenileme sonrasında korunması.
- Mobil cihazda çevrimdışı/önbellek davranışı.

## Kullanıcı cihazında kapanış kontrolü
1. Pathway > A2 > A2-04 dersini aç; dört konu başlığının görünmesini kontrol et.
2. Testte birkaç soruyu cevapla, bir soruyu boş bırak ve “Testi değerlendir”e dokun. Doğru/boş/yanlış özeti görünmeli; ders tamamlanmış sayılmamalı.
3. Sayfayı yenile. Seçtiğin cevaplar geri gelmeli. Kalan soruyu cevaplayıp tekrar değerlendir; puan ve tamamlanma durumu kaydedilmeli.
4. Context'te bir öyküyü aç, birkaç soruyu cevapla ve birini boş bırak. Değerlendirip sayfayı yenile; cevaplar ve son deneme özeti korunmalı.
5. Tüm soruları tamamla, sayfayı yenile; tamamlanmış sonuç görünmeli ve cevaplar kilitli kalmalı.
6. Pathway Writing alanına kısa bir taslak yazıp sayfayı yenile; metnin geri gelmesini kontrol et.
7. Speaking kayıt/oynatma ve Reading–Listening “Dinle” kontrolünü gerçek iPhone'da dene.

## Kapsam sınırı
Bu rapor kod ve otomatik regresyon kapsamını belgeler; gerçek iPhone donanım/tarayıcı denemesinin yerine geçmez. Aşama, kullanıcı cihazındaki son kontroller yapılmadan tamamen kapatılmış sayılmaz.
