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
