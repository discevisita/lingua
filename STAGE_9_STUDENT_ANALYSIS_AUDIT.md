# Stage 9 — Öğrenci Gelişim Analizi

## Eklenenler
- Akıllı Öğrenme Koçu, Lexis, Context ve Pathway kayıtlarını tek ekranda birleştiren gelişim göstergeleri sunar.
- Lexis: öğrenildi olarak işaretlenen kart sayısı (mevcut altı deste üzerinden) ve zamanı gelen aralıklı tekrar sayısı.
- Context: tamamlanan okuma testleri, toplam okuma metni ilerlemesi, tamamlanan testlerde soru doğruluğu ve test puanı.
- Pathway: en az bir test puanı kaydedilmiş derslerin ortalama puanı ve başarı eşiğini (70/100) geçen tamamlanmış ders sayısı.
- Son yedi takvim günündeki kayıtlı çalışma günü sayısı.
- Öğrenci verisi bulunmayan göstergeler için "Henüz ölçülmedi" durumu; sıfır başarı gibi yanıltıcı varsayımlar yapılmaz.

## Yorumlama ve sınırlar
- Göstergeler yalnızca tarayıcı/cihazdaki kayıtlı ilerlemeyi özetler; cihazlar arasında eşitlenmez.
- Lexis sayısı kartın öğrenildi olarak işaretlenmesini gösterir; bağımsız bir kelime yeterlilik sınavı değildir.
- Context doğruluğu yalnızca tamamlanan okuma testlerindeki kaydedilmiş soruları kapsar.
- Pathway ortalaması puan kaydı olan ders testlerini kapsar; standartlaştırılmış sınav sonucu değildir.
- Konuşma, telaffuz, dinleme performansı ve serbest yazma için doğrulanmış puanlama bulunmadığından bu beceriler hakkında başarı iddiası üretilmez.
- Bu özet CEFR seviye tespiti veya öğretmen değerlendirmesi değildir.

## Doğrulama
- Stage 8 otomatik testleri, öğrenci analitiği metrikleri ve koçun boş veri durumları için genişletildi.
- GitHub Actions, PR üzerinde tüm testleri çalıştırır.

- CI regression test: verified learned-card totals and Context test accuracy in the Smart Coach metrics.


## Product scope update (2026-12-06)
The cross-module student analytics dashboard previously displayed through the Smart Learning Coach is excluded from the active product scope. No consolidated coach dashboard or associated learner-facing metrics panel is required.
