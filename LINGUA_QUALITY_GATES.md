# LINGUA — Kalıcı Ürün Kararları ve Kalite Kontrol Listesi

Bu belge, LINGUA'nın bakım ve geliştirme çalışmalarında bağlayıcı kullanıcı gereksinimlerini ve son kaynak-kod denetiminin kapsamını kaydeder.

**Temel kural:** Kullanıcının açıkça yeniden istemediği hiçbir kaldırılmış pencere, özellik veya kontrol sonraki güncellemelerde geri eklenmez. Yeni özellikler mevcut kararlarla çelişmemelidir. Her sürümde bu belge kontrol edilir.

## 1. Kalıcı arayüz kararları

### Lexis
- “Aktif hatırlama ve aralıklı tekrar” paneli arayüzde bulunmayacak.
- Kelime kartları, kelime/kalıp içerikleri ve mevcut Lexis öğrenme deneyimi korunacak.
- Panelin kaldırılması, kelime kartı ilerlemesini veya merkezi veri tabanını silmek anlamına gelmez.

### Context
- “Okuma ve anlama değerlendirmesi” adlı üst özet penceresi arayüzde bulunmayacak.
- Öykü metinleri, Türkçe çeviriler, kelime çalışmaları, öyküler arası gezinme ve öykülerin içindeki anlama soruları korunacak.
- Öykü içindeki anlama soruları, kaldırılan genel değerlendirme özetiyle karıştırılmamalı; kullanıcı bunların kaldırılmasını istemedi.

### Pathway
- Learning Coach / Öğrenme Koçu bulunmayacak.
- Program sonu değerlendirmesi bulunmayacak.
- Ses seçenekleri ve konuşma hızı ayar kontrolleri bulunmayacak.
- Reading–Listening tek bir bölüm olacak. Ders ilk açıldığında İngilizce örnek cümleler görünür olacak. “Metni gizle” bunları gizleyecek ve kontrol “Metni göster” olarak değişecek; tekrar basıldığında metin geri gelecek. “Dinle” kontrolü korunacak.
- Speaking bölümünde yalnızca “Kaydı başlat” ve “Kaydı dinle” kontrolleri bulunacak. Kayıt oynatma için gereken gizli audio elementi arayüzde görünür bir seçenek sayılmaz.
- Writing bölümünde yalnızca yazı alanı bulunacak; yazma taslağının otomatik kaydı korunacak.
- Bu düzenlemeler diğer modüllere yeni ses/hız ayarları eklemek için gerekçe oluşturmaz.

## 2. İçerik ve veri kalitesi ilkeleri

- Lexis ve Context aynı merkezi kelime/veri kaynağını kullanır.
- Yeni ders veya içerik çalışmasında eklenen uygun kelime ve kalıplar Lexis veri tabanına eklenmeli; kullanım sıklığı sıralaması güncellenmelidir.
- İngilizce içerik doğal, gerçek günlük Amerikan İngilizcesini yansıtmalı; kullanım sıklığı, bağlam ve anlam doğruluğu gözetilmelidir.
- Pathway A1–B2 öğretim sırası kapsamlı, tutarlı ve pedagojik olarak aşamalı olmalıdır.
- İngilizce örnekler ve Türkçe karşılıkları anlam ve bağlam bakımından doğrulanmalıdır.
- Veri bütünlüğü, ders içeriği doğruluğu ve öğretim kalitesi temel kabul kriterleridir.

## 3. Her güncellemede zorunlu regresyon kontrolü

- [ ] Lexis sayfasında “Aktif hatırlama ve aralıklı tekrar” paneli görünmüyor.
- [ ] Lexis kelime kartları ve mevcut ilerleme/veri kaydı çalışıyor.
- [ ] Context üst değerlendirme özeti görünmüyor.
- [ ] Context öykü metni, çeviri, kelimeler, gezinme ve öykü içi sorular korunuyor.
- [ ] Pathway'de Learning Coach ve program değerlendirmesi görünmüyor.
- [ ] Pathway'de ses seçeneği veya konuşma hızı ayarı görünmüyor.
- [ ] Reading–Listening metni ilk açılışta görünüyor; gizle/göster kontrolü iki yönde çalışıyor.
- [ ] “Dinle” kontrolü örnek cümleleri seslendiriyor.
- [ ] Speaking kaydı başlatma ve kaydı dinleme gerçek cihazda deneniyor.
- [ ] Writing alanı yazıyı kabul ediyor ve taslağı otomatik kaydediyor.
- [ ] Mobil görünümde taşma, üst üste binme veya kesilme yok.
- [ ] Merkezi veri kaynağı ve modüller arası ilerleme verisi bozulmamış.

**Test raporlama kuralı:** Kaynak kodda bir kontrolün bulunması, o kontrolün gerçek tarayıcıda çalıştığını kanıtlamaz. Kod denetimi ile cihaz/tarayıcı davranış testi ayrı ayrı raporlanmalıdır. Gerçek cihaz testi yapılmadıysa “çalışıyor” değil, “kodda mevcut; çalışma testi bekliyor” denmelidir.

## 4. Son denetim kaydı — 6 Aralık 2026

Kaynak kod taramasında:
- Lexis: kaldırılan hatırlama paneli HTML'de bulunmadı.
- Context: kaldırılan özet penceresi HTML'de bulunmadı. Eski özet hesaplama/render fonksiyonunun JavaScript'te atıl durumda kaldığı görüldü; görünür pencere oluşturmuyor.
- Pathway: Learning Coach ve program değerlendirmesi arayüz öğeleri bulunmadı. Reading–Listening, Speaking ve Writing istenen yapıda; “Metni gizle” olay işleyicisi ana dalda düzeltildi.
- Konuşma hızı ifadesi ders içeriğindeki bir örnek/öğretim ifadesinde geçebilir; bu tek başına kullanıcıya sunulan bir hız ayarı olduğu anlamına gelmez.
- Bu denetim kaynak kod incelemesidir. Mikrofon, ses oynatma, yazı otomatik kaydı ve farklı mobil tarayıcılardaki davranışın gerçek cihaz testi ayrıca yapılmalıdır.

Bu belge bir sonraki sürümden itibaren her görev başlangıcında ve tamamlanışında kontrol edilmelidir.
