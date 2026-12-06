# Stage 8 — Otomatik Yazılım Testleri

## Eklenen altyapı
- Node.js yerleşik test çalıştırıcısı (`node:test`); üçüncü taraf bağımlılık gerektirmez.
- `npm test` komutu.
- GitHub Actions iş akışı: `main` dalına push ve pull request sırasında otomatik test.

## Test kapsamı
1. Depodaki tüm JavaScript dosyalarının sözdizimi kontrolü.
2. HTML dosyalarındaki yerel script ve stylesheet bağlantılarının dosya sisteminde bulunması.
3. Merkezi dil verisindeki temel Lexis destelerinin dolu olması ve kartların İngilizce başlık/anlam alanlarının boş olmaması.
4. Context hikâye koleksiyonunun 100 kayıt içermesi; her kayıtta başlık, İngilizce metin, Türkçe çeviri ve anlama soruları bulunması.
5. Ortak öğrenme deposunda Lexis, Context ve Pathway kayıtlarının birbirinden ayrı tutulması, kopya güvenliği ve eski Context ilerlemesinin kayıpsız taşınması.
6. Akıllı koçun zamanı gelmiş Lexis tekrarlarını önceliklendirmesi ve Pathway/Context önerilerini ortak kayıtlardan üretmesi.
7. Öğrenci kaydı bulunmadığında koçun güvenli başlangıç durumu göstermesi.

## Çalıştırma
- Yerel: `npm test` (Node.js 20+).
- CI: `.github/workflows/quality.yml` otomatik çalışır.

## Sınırlar
- Bu aşama tarayıcı motorunda gerçek dokunma, ses aygıtı, ekran boyutu ve servis çalışanı davranışını uçtan uca test etmez.
- İçerik denetimi yapısal bütünlüğü kontrol eder; her kelimenin kullanım sıklığını veya her cümlenin anlamsal doğallığını otomatik olarak onaylamaz.
- GitHub Actions sonucu PR/iş akışı çalıştıktan sonra ayrıca izlenmelidir.
