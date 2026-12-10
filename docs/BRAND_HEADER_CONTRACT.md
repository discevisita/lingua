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

## Yayındaki ana sayfa görsel düzeni — değiştirilemez temel

**Aşağıdaki kurallar, mevcut yayındaki ana sayfa görünümünün kalıcı tasarım sözleşmesidir. Yeni bir görsel düzenleme bu sözleşmeyi ancak kullanıcı açıkça yeni talimat verirse değiştirebilir.**

- Ana sayfanın logo alanı ekranın üstünde sabit kalır. Sayfa gövdesi kaydırılmaz; logo altındaki ana sayfa içeriği kendi alanının dışına taşamaz ve kartlar logo alanının arkasına kayamaz.
- Bu sabitleme ve kırpma kuralları yalnızca `body.home-page` kapsamındadır. Pathway, Lexis ve Context modüllerinin mevcut yerleşimi, kaydırma davranışı ve ders/çalışma alanları ana sayfa düzenlemesinden etkilenmez.
- Ana sayfada PATHWAY, LEXIS ve CONTEXT olmak üzere üç modül kartı bulunur. Kartların sırası, isimleri, bağlantıları, ikonları ve mevcut mavi/mor/turkuaz görsel kimlikleri korunur.
- Üç kart aynı satırda gösterildiğinde aynı yüksekliğe sahip olur. Mobil görünümde tek sütunda her kartın yüksekliği tam olarak 171px, satır yüksekliği de 171px olur. Masaüstü görünümde kart yüksekliği `clamp(220.5px,24.3vw,297px)` değeridir. Kartlar içerik uzunluğu nedeniyle birbirinden farklı boyuta dönüşemez.
- Kartların mevcut kenarlık, arka plan gradyanı, köşe yuvarlaklığı, gölge, metin hiyerarşisi, eylem düğmesi ve ikon oranları korunur. Kartların metinleri ve işlevleri değiştirilirken kart eşitliği ve taşma kontrolü bozulamaz.
- Ana sayfanın mevcut koyu mavi arka planı, dekoratif küre/ızgara görseli ve üç kartlı kompozisyonu korunur. Yeni görsel öğeler bu hiyerarşiyi veya kartların okunabilirliğini bozamaz.
- Ana sayfa CSS kuralları `html:has(body.home-page)` ve `body.home-page` ile sınırlandırılır; genel `html`, `body`, `main` veya modül seçicileri üzerinden modül sayfalarına yan etki oluşturulmaz.
- Logo dosyası, boyutları, oranı, kırpması, konumu ve tıklanınca ana sayfaya dönme davranışı mevcut üst satır sözleşmesine tabidir. Ana sayfa kartları için yapılan değişiklikler logoyu yeniden boyutlandıramaz veya yerinden oynatamaz.
- Bu sözleşmedeki ölçüler ve seçiciler `tests/quality.test.js` içinde otomatik denetlenir. Testler başarısızsa görsel değişiklik tamamlanmış veya yayına hazır sayılmaz.



## Değişmez ana kural: Masaüstü değişiklikleri iPhone sürümünü etkileyemez

**Masaüstü sürümü için yapılacak hiçbir geliştirme, düzeltme, tasarım veya kod değişikliği iPhone sürümünün görünümünü, ölçülerini, yerleşimini, içeriğini, davranışını ya da işlevlerini değiştiremez.**

- Masaüstü düzenlemeleri yalnızca açıkça masaüstüne ayrılmış medya sorguları ve seçiciler içinde yapılır; genel ve mobilde de geçerli CSS kurallarıyla masaüstü değişikliği yapılamaz.
- iPhone/mobil CSS kuralları masaüstü çalışmasının parçası olarak değiştirilmez. Ortak HTML veya JavaScript değişikliği gerekiyorsa iPhone davranışının aynı kaldığı ayrıca test edilmeden birleştirilmez.
- Her masaüstü değişikliği öncesinde ve sonrasında mobil/iPhone regresyon kontrolü yapılır. Mobil görünümde fark oluşursa değişiklik yayınlanmaz; önce mobil etkisi giderilir.
- Bu koruma yalnızca logo için değil; tüm sayfalar, modüller, kartlar, düğmeler, kaydırma davranışları, yazı tipleri ve diğer arayüz öğeleri için geçerlidir.
- Kullanıcının açıkça iPhone sürümünde değişiklik istemediği sürece iPhone sürümü değişmez. Masaüstü için verilen talimatlar iPhone'a uygulanamaz.

## Masaüstü ve iPhone logo koruma kuralı

- Masaüstü (viewport genişliği 681px ve üzeri): Ana sayfada logo alanı modül kartlarının kapsayıcı genişliğiyle (en fazla 1280px), Pathway, Lexis ve Context sayfalarında ise ders/içerik alanıyla (en fazla 1180px) aynı genişlikte ve ortalıdır. Üst logo ile altındaki içerik aynı sol ve sağ hizaya oturur.
- Masaüstünde logo görseli kendi doğal en-boy oranıyla gösterilir (`width:100%; height:auto; object-fit:contain`). Masaüstünde logo üst şeridi kompakt ve sabit bir yükseklikte tutulur (112–158px); görsel bu alan içinde `object-fit:contain` ile doğal oranında bütünüyle görünür. Böylece logo modüllerin görünür alanını aşağı itmez. Üst satır altındaki modül/ders panelleriyle aynı sol ve sağ sınırlara hizalanır.
- iPhone/mobil (viewport genişliği 680px ve altı): Mevcut yayındaki logo yüksekliği, genişliği, konumu ve `object-fit:cover` davranışı aynen korunur. Masaüstü düzeltmesi mobil CSS'e uygulanamaz.
- Bu ayrım yalnızca `@media(min-width:681px)` kapsamındadır. Mobil görünümü etkileyen ortak seçici veya genel kural eklenemez.
- Testler masaüstü hizalama/contain kuralını ve mobil cover kuralının korunmasını denetler.
