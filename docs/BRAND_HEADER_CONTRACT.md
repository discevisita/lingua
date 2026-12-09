# LINGUA sabit marka üst satırı sözleşmesi

**Kullanıcı açıkça yeni bir talimat vererek değiştirmedikçe bu tasarım sabittir.**

- Ana sayfa, Pathway, Lexis ve Context aynı lingua-logo.jpg dosyasını kullanır.
- Ortak sınıf: .lingua-logo-slot.
- Genişlik: 100%; maksimum genişlik sınırı yoktur.
- Masaüstü yükseklik: clamp(112px,20vw,220px).
- Mobil yükseklik: clamp(104px,29vw,142px).
- Görsel: object-fit:cover, object-position:center 45%.
- Modüllere özel logo ölçüsü, kırpma, boşluk veya farklı üst satır CSS'i eklenmez.
- Dört sayfanın logo alanı tıklanabilir ana sayfa bağlantısıdır. Ana sayfada hedef ./, alt sayfalarda ../ olur.
- Logo boyutunu veya konumunu değiştirmek için kullanıcının açık talimatı gerekir.
- tests/quality.test.js bu ölçüleri ve ana sayfa bağlantılarını korur. Test başarısızsa değişiklik tamamlanmış sayılmaz.
