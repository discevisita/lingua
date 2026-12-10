# LINGUA sabit marka üst satırı sözleşmesi

**Kullanıcı açıkça yeni bir talimat vererek değiştirmedikçe bu tasarım sabittir.**

- Ana sayfa, Pathway, Lexis ve Context aynı lingua-logo.jpg dosyasını kullanır.
- Ortak sınıf: .lingua-logo-slot.
- Genişlik: 100%; maksimum genişlik sınırı yoktur.
- Masaüstü yükseklik: clamp(80.64px,14.4vw,158.4px) (ilk ölçüye göre toplam %28 azaltılmış; son talimatla önceki ölçüden ayrıca %10 küçültülmüş hâli).
- Mobil yükseklik: clamp(74.88px,20.88vw,102.24px) (ilk ölçüye göre toplam %28 azaltılmış; son talimatla önceki ölçüden ayrıca %10 küçültülmüş hâli).
- Görsel: object-fit:cover, object-position:center 45%.
- Dört sayfada da logo üstte görünür kalır; sayfa gövdesi kaymaz, yalnızca logo altındaki içerik alanı dikey kaydırılır. Pathway'deki sabit üst alan davranışı dört sayfanın ortak standardıdır.
- Logo yüksekliği, ilk talimata göre önce %20, mevcut ölçü üzerinden son talimatla ayrıca %10 azaltılmıştır (birleşik azalma %28); genişlik, görsel oranı ve kırpma ayarı korunur.
- Modüllere özel logo ölçüsü, kırpma, boşluk veya farklı üst satır CSS'i eklenmez.
- Dört sayfanın logo alanı tıklanabilir ana sayfa bağlantısıdır. Ana sayfada hedef ./, alt sayfalarda ../ olur.
- Logo boyutunu veya konumunu değiştirmek için kullanıcının açık talimatı gerekir.
- tests/quality.test.js bu ölçüleri ve ana sayfa bağlantılarını korur. Test başarısızsa değişiklik tamamlanmış sayılmaz.

- LEXIS için ek güvence: `html.lexis-document` kaydırmayı kök belgede kapatır; `body.lexis-page` sabit ekran çerçevesidir; yalnızca `main.module-shell` dikey kaydırılır. Logo, kaydırma alanının dışında kalır.
