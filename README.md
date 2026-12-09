# English Learning Platform

**Lexis + Context + Pathway** — aynı seviyede konumlanan, birbirini tamamlayan üç bağımsız İngilizce öğrenme modülü.

## Uygulamalar

- [Ana Sayfa — English Learning Platform](https://discevisita.github.io/lingua/)
- [Lexis — Kelime ve dil kalıpları](https://discevisita.github.io/lingua/lexis/)
- [Context — Okuma ve bağlam içinde öğrenme](https://discevisita.github.io/lingua/context/)
- [Pathway — Seviyeli ders programı ve ilerleme](https://discevisita.github.io/lingua/pathway/)

Her uygulama aynı klasör standardını kullanır: `<uygulama-adı>/index.html`. Kök dizindeki `index.html` yalnızca üç uygulamaya eşit erişim sağlayan platform giriş sayfasıdır; uygulamalardan hiçbiri ana uygulama değildir.

## Ortak altyapı

Üç modül de ortak `shared-language-data.js` veri kaynağını kullanır. Kelime, fiil, ifade, temel yapı ve Context kelime havuzu tek merkezden yönetilir; Pathway ve Context bu sözlükteki kayıtları yeniden kullanır. Yeni seviye etiketli cümle ve yapılar A1 → A2 → B1 → B2 sırasına göre gösterilir.

Öğrenme ilerlemesi `shared-learning-store.js` üzerinden tek bir `lexis-context-learning-db-v1` deposunda tutulur. Lexis, Context ve Pathway ilerlemeleri aynı veritabanı kapsayıcısında ayrı modül alanları olarak saklanır. Önceki sürümlerdeki yerel ilerleme kayıtları ilk açılışta otomatik taşınır. Bu statik GitHub Pages sürümünde kayıtlar tarayıcı/cihaz yerelindedir; hesap tabanlı bulut senkronizasyonu değildir.

## İçerik standardı

İçerik standardı; gerçek kullanım sıklığı, doğal İngilizce, doğru kalıp kullanımı ve Türkçe açıklamaların tutarlılığı üzerine kuruludur.


## Kalıcı kullanıcı arayüzü kararları

Aşağıdaki kaldırma kararları ürün gereksinimidir; sonraki bakım, tasarım yenileme ve özellik güncellemelerinde kullanıcı açıkça yeniden istemedikçe geri eklenmemelidir:

- **Lexis:** “Aktif hatırlama ve aralıklı tekrar” paneli kaldırılmıştır.
- **Context:** “Okuma ve anlama değerlendirmesi” özet penceresi kaldırılmıştır. Öykü metni, kelime çalışmaları, gezinme ve öykü içindeki anlama soruları korunur.
- **Pathway:** Learning Coach, program değerlendirmesi, ses seçenekleri ve konuşma hızı seçenekleri arayüzden çıkarılmıştır. Reading–Listening tek bölüm olarak kalır; metin ilk açılışta görünür, “Metni gizle” ile gizlenip “Metni göster” ile geri açılır. Speaking yalnızca kayıt başlatma/kaydı dinleme kontrollerini, Writing yalnızca yazı alanını içerir.

## Project structure

Lexis, Context and Pathway are peer modules of Lingua. Shared language data and learner progress infrastructure live in `shared/`; each module owns its interface, styles, scripts and assets. The root `sw.js` remains at the repository root so its service-worker scope covers all modules.


## Zorunlu geliştirme ve veri kalitesi protokolü

Bu bölüm, sonraki tüm bakım ve içerik geliştirme çalışmalarında bağlayıcı proje kuralıdır. Geliştirici veya yapay zekâ asistanı bu adımları kullanıcıya tekrar sordurmadan uygular.

### Her görevden önce
1. Varsayılan dalın en güncel hâlini, ilgili kaynak dosyalarını, testleri ve son CI sonuçlarını oku. Eski sohbet özetini veya önceki commit'i güncel kaynak kod yerine kullanma.
2. Kullanıcının daha önce onayladığı ürün kararlarını ve kaldırma taleplerini koru. Kullanıcı açıkça istemedikçe kaldırılmış özellikleri geri getirme.
3. Üzerinde uzlaşılan dokuz aşamalı kalite planını sırasıyla uygula. Bir aşamayı tamamlamadan sonraki aşamaya geçme; aşama geçişi için kullanıcının açık onayını bekle.
4. Kapsamı belirle; ortak veri kaynağına dokunan değişikliklerin Lexis, Context ve Pathway üzerindeki etkisini birlikte incele.

### Lexis ortak kelime verisi için değişmez kurallar
- Tek doğruluk kaynağı `shared/data/language-data.js` dosyasıdır. Lexis, Context ve Pathway için paralel/çelişkili kelime listeleri oluşturma.
- Her yeni kelime kaydı `front`, `meaning`, `example`, `translation`, benzersiz ve kalıcı `id`, doğru `category` ve doğrulanmış `level` alanlarını taşımalıdır.
- Örnekler doğal, güncel Amerikan İngilizcesi olmalı; gerçek iletişim amacı ve bağlamı göstermelidir. Türkçe anlam ve cümle çevirisi İngilizce kaynakla anlam bakımından örtüşmelidir.
- CEFR seviyesi tahminle veya kelimenin görünüşüne göre atanmaz. Oxford 3000 / güvenilir CEFR kaynağıyla doğrula; belirsiz kaydı doğrulanana kadar Oxford etiketiyle yayımlama.
- `oxford3000: true` yalnızca doğrulanmış Oxford 3000 girdilerinde kullanılabilir. Bu kayıtlarda `source: "Oxford 3000 (American English)"`, A1/A2/B1/B2 seviyesi ve doğru sözcük türü zorunludur.
- `frequencyCount` yalnızca gerçek SUBTLEX-US verisinden alınır ve `frequencySource: "SUBTLEX-US"` ile birlikte saklanır. Sayı uydurma, tahmin etme veya başka veri kümesini SUBTLEX-US diye etiketleme.
- Görüntüleme sıralaması `WORD_DISPLAY_PRIORITY` ile ortak veri kaynağında tutarlı olmalı; bilinen sıklık sayıları azalan sırada olmalı. Sıklık verisi bulunmayan kaydı ölçülmüş gibi sıralama.
- Yinelenen kelime/ifade ekleme. Büyük-küçük harf ve gereksiz boşlukları normalize ederek çakışma kontrolü yap; mevcut kartların kimliklerini ve öğrenme ilerlemesiyle ilişkili ID'lerini değiştirme.
- Sözcük türü sınıflandırmasını bağlam ve kullanım üzerinden doğrula. Çok anlamlı kelimelerde kartın örneğinde öğretilen anlamı esas al; tek bir sözcük türünü tüm anlamlara genelleme.
- Eski kayıtların eksik metadata'sını sessizce uydurarak doldurma. Eksikleri ölç, raporla ve güvenilir kaynakla doğrulandıkça azalt. Eksik metadata borcu artmamalıdır.


### SUBTLEX-US veri kaynağı ve izlenebilirlik
- Kelime sıklıkları, 51 milyon kelimelik Amerikan İngilizcesi film altyazısı derleminden türetilen SUBTLEXus sayımlarına dayanır.
- Projede kullanılan dağıtım kopyası: [subtlex-word-frequencies](https://github.com/words/subtlex-word-frequencies) (74.286 madde; ISC lisansı). Paket açıklaması, verinin SUBTLEXus film altyazılarından geldiğini ve sayım alanının ham görünüm sayısı olduğunu belirtir.
- Özgün araştırma/veri kaynağı: [Ghent University — SUBTLEX-US](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexus).
- Yalnızca birebir eşleşen madde başlıklarına sayım yazılır. Eşleşmeyen biçimler (ör. apostrof, çok sözcüklü ifade veya yazım farkı) tahmin edilmez; kaynakta bulunmayan sayımlar boş bırakılır.

### Her değişiklikten sonra zorunlu doğrulama
1. JavaScript sözdizimi, yerel dosya yolları, veri şeması ve yinelenen kayıt kontrollerini çalıştır.
2. Kelime sayısı, benzersiz ID/başlık, CEFR, kategori, kaynak ve sıklık alanlarını denetle.
3. Oxford kayıtlarının kaynak, seviye, sözcük türü ve SUBTLEX-US sıklık kanıtını tek tek doğrula.
4. Lexis, Context ve Pathway'in aynı ortak veri dosyasını yüklediğini ve mevcut kart/öykü/ders işlevlerinin bozulmadığını kontrol et.
5. Tüm otomatik testleri ve GitHub Actions kalite iş akışını çalıştır. Başarısız test varsa düzeltmeden işi tamamlandı veya yayına hazır olarak bildirme.
6. Service worker önbellek sürümünü ve dosya sürümlerini yalnızca gerekli olduğunda birlikte güncelle.
7. Yayın sonrası gerçek GitHub Pages adresinde açılış, veri yükleme, filtreleme ve temel gezinmeyi doğrula. CI başarısı tek başına canlı yayının doğrulandığı anlamına gelmez.
8. Kullanıcıya yalnızca gerçekten yapılan değişiklikleri, test sonuçlarını, kalan eksikleri ve yayın durumunu bildir. Yapılmamış işi tamamlandı gibi sunma.

### Çalışma biçimi
- Kullanıcı daha önce verdiği talimatları tekrar etmek zorunda bırakılmaz; bu protokol otomatik uygulanır.
- Bir sonraki aşamaya geçiş, kapsam genişletme veya ürün kararı gerekmiyorsa gereksiz onay soruları sorma.
- Bir iş engellenirse yalnızca engeli ve gereken tek kararı açıkça belirt; yapılabilen güvenli işleri durdurma.

## Sabit marka üst satırı — değiştirilemez proje kuralı

Bu kural kullanıcı açıkça yeni bir talimat vererek değiştirmedikçe geçerlidir.

- Ana sayfa, Pathway, Lexis ve Context aynı lingua-logo.jpg görselini, aynı .lingua-logo-slot sınıfını ve aynı ortak CSS ölçülerini kullanır.
- Logo sayfanın kullanılabilir genişliğinin tamamını kaplar (width:100%, max-width:none). Paylaşılan yükseklik masaüstünde clamp(112px,20vw,220px), mobilde clamp(104px,29vw,142px) olarak kalır.
- Görsel object-fit:cover ve object-position:center 45% ile gösterilir. Logo alanı, boyutları, kırpma konumu, oran davranışı veya üst boşluğu kullanıcı açıkça istemedikçe değiştirilmez; eski CSS kalıntıları veya modül bazlı istisnalar eklenmez.
- Dört sayfada da logo bağlantısı ana sayfaya gider: kök sayfada ./, alt modüllerde ../. Alt sayfada logoya dokunmak ana sayfayı açmalıdır.
- Bu sözleşme tests/quality.test.js içinde otomatik regresyon testiyle korunur. Logo değişikliği yapan her PR bu testi geçmek zorundadır.
