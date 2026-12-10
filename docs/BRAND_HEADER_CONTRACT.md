# LINGUA sabit marka üst satırı sözleşmesi

**Kullanıcı açıkça yeni bir talimat vererek değiştirmedikçe bu tasarım sabittir.**

- Ana sayfa, Pathway, Lexis ve Context aynı lingua-logo.jpg dosyasını kullanır.
- Ortak sınıf: .lingua-logo-slot.
- Genişlik: 100%; maksimum genişlik sınırı yoktur.
- Masaüstü yükseklik: clamp(89.6px,16vw,176px) (önceki ölçünün %20 azaltılmış hâli).
- Mobil yükseklik: clamp(83.2px,23.2vw,113.6px) (önceki ölçünün %20 azaltılmış hâli).
- Görsel: object-fit:cover, object-position:center 45%.
- Dört sayfada da logo üstte görünür kalır; sayfa gövdesi kaymaz, yalnızca logo altındaki içerik alanı dikey kaydırılır. Pathway'deki sabit üst alan davranışı dört sayfanın ortak standardıdır.
- Logo yüksekliği, masaüstü ve mobil ölçülerin her birinde aynı oranda %20 azaltılmıştır; genişlik, görsel oranı ve kırpma ayarı korunur.
- Modüllere özel logo ölçüsü, kırpma, boşluk veya farklı üst satır CSS'i eklenmez.
- Dört sayfanın logo alanı tıklanabilir ana sayfa bağlantısıdır. Ana sayfada hedef ./, alt sayfalarda ../ olur.
- Logo boyutunu veya konumunu değiştirmek için kullanıcının açık talimatı gerekir.
- tests/quality.test.js bu ölçüleri ve ana sayfa bağlantılarını korur. Test başarısızsa değişiklik tamamlanmış sayılmaz.

- LEXIS için ek güvence: `html.lexis-document` kaydırmayı kök belgede kapatır; `body.lexis-page` sabit ekran çerçevesidir; yalnızca `main.module-shell` dikey kaydırılır. Logo, kaydırma alanının dışında kalır.
