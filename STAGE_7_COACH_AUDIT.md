# Stage 7 — Akıllı Öğrenme Koçu

## Kapsam
- Context ekranına kişisel günlük çalışma planı eklendi.
- Koç, ortak öğrenme veritabanındaki Lexis, Context ve Pathway kayıtlarını birlikte okur.
- Öneriler mevcut verilere göre önceliklendirilir:
  - Lexis: zamanı gelmiş aralıklı tekrar kayıtları varsa ilk sıraya alınır; yoksa aktif hatırlama önerilir.
  - Context: tamamlanmamış okuma/anlama testlerinden sıradaki metin önerilir; tüm testler bitmişse tekrar önerilir.
  - Pathway: başlanmış fakat tamamlanmamış ders varsa ona dönülür; yoksa tamamlanmamış ilk ders önerilir.
- Son yedi gündeki Context çalışma günleri ve modül ilerlemeleri özetlenir.
- Koç dil bilgisi öğretmez; yalnızca çalışma yönlendirmesi yapar.

## Veri ve güvenlik
- Tek kaynak `LEARNING_PLATFORM_DB.getSnapshot()` ile mevcut ortak veritabanıdır; ayrı bir ilerleme deposu oluşturulmaz.
- Öğrenci verileri tarayıcı/cihaz yerelinde kalır. Sunucuya gönderilmez.
- Arayüz metinleri DOM `textContent` ile oluşturulur; öğrenci verisi HTML olarak yorumlanmaz.
- Kayıt bulunmadığında varsayılan/boş durum gösterilir; ilerleme uydurulmaz.

## Sınırlamalar
- Öneri motoru açıklanabilir, kural tabanlı bir ilk sürümdür; üretken yapay zekâ sohbeti değildir.
- Lexis'te yalnızca tekrar planına kaydedilmiş ve vadesi gelmiş kartlar sayaçta görünür. İlk kez çalışılacak kartlar için ayrı bir toplam sayı iddiası üretilmez.
- Pathway özetinde yalnızca ortak depoda kayıtlı ders ilerlemeleri sayılır.
- Bu panel CEFR seviye tespiti, öğretmen değerlendirmesi veya dört beceriyi ölçen bir sınav değildir.

## Doğrulama kontrol listesi
- [ ] Context ekranında koç paneli açılır.
- [ ] Ortak depoda kayıt yokken hata vermeden başlangıç önerileri gösterilir.
- [ ] Lexis tekrar vadesi geldiğinde Lexis görevi öncelik kazanır.
- [ ] Context tamamlanan test sayısı ve sıradaki metin doğru gösterilir.
- [ ] Pathway devam eden ders önerisi, depodaki gerçek kayıtla eşleşir.
- [ ] Lexis, Context ve Pathway mevcut ilerleme kayıtları değiştirilmeden kalır.
- [ ] Mobil görünümde kartlar taşma yapmaz.


## Product scope update (2026-12-06)
The Smart Learning Coach has been removed from the active LINGUA product scope and learner interface. This document remains only as a historical record of the earlier implementation; no coach panel or daily plan is required in any module.
