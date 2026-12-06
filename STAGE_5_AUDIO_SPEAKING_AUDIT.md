# LINGUA Aşama 5 — Dört Beceri Etkileşimleri Denetimi

Tarih: 2026-12-07

## Kapsam kararı
- Aşama, Pathway derslerindeki Reading–Listening, Speaking ve Writing etkinliklerini; Context öykü dinletimini ve Lexis kelime/örnek dinletimini kapsar.
- Kullanıcının istemediği ses seçimi ve konuşma hızı ayarları hiçbir modülde gösterilmez. Bu ayarlar Aşama 5'in kapsamı değildir.
- Sesli içerik oynatma, dinleme etkinliği ve Pathway'in kullanıcı başlatmalı ses kaydı işlevi korunur. Bu işlevler, ses seçimi veya hız ayarı ekranı değildir.

## Kod denetimi ve yapılan değişiklikler
- Üç modülün HTML yükleme zinciri incelendi.
- Kullanılmayan `shared/core/speech-practice.js` dosyası kaldırıldı. Bu dosya ses seçimi ve konuşma hızı kontrollerini otomatik oluşturan eski arayüzü içeriyordu.
- Lexis, Context ve Pathway sayfalarından eski yardımcı dosyanın script bağlantıları çıkarıldı.
- Amerikan İngilizcesi seslendirme için `shared/core/american-speech.js` korundu. Bu yardımcı ses seçimi paneli göstermez; mevcut dinletim işlevlerinin en-US sesini tercih etmesini sağlar.
- Pathway'in `getUserMedia` / `MediaRecorder` kayıt ve kaydı dinleme akışı korundu.
- Reading–Listening metin göster/gizle, Dinle kontrolü ve Writing taslak kaydı korunmuştur.
- Service worker önbellek sürümü artırıldı ve önbelleğe alınan modül varlıklarının sürüm numaraları güncel HTML ile eşitlendi.

## Otomatik doğrulama kapsamı
- Üç modülün hiçbirinde eski ses ayarı script'i veya ses/hız ayarı kapsayıcısı referansı kalmadığını doğrulayan test eklendi.
- Ortak ses yardımcısının en-US sesini tercih etmesi ve en-US dil etiketiyle utterance üretmesi test ediliyor.
- Pathway'in transcript göster/gizle, dinletim, mikrofon kaydı, kayıt oynatma ve yazı taslağı olay akışlarının kodda bulunduğunu doğrulayan kontroller eklendi.
- Tüm JavaScript sözdizimi ve yerel HTML varlık bağlantıları mevcut kalite testleriyle denetleniyor.

## Sınırlar
- Kaynak kod ve otomatik testler, gerçek cihazda mikrofon izninin verildiğini veya sesin duyulduğunu kanıtlamaz.
- Tarayıcı/işletim sistemi ses sentezi ve mikrofon desteği cihaza bağlıdır. Pathway kaydı telaffuz puanlaması yapmaz; kullanıcı kendi kaydını dinler.
- Gerçek iPhone/Android ve masaüstü tarayıcı testleri dağıtım sonrası ayrıca yapılmalıdır.

## Aşama durumu
Kod düzeyindeki kapsam ve otomatik kontroller tamamlandı. Gerçek cihaz testi henüz yapılmadığından cihaz uyumluluğu doğrulandı olarak işaretlenmemiştir.