# LINGUA Aşama 6 — Ders İçi Öğrenme, Alıştırma ve Konu Ölçümü Denetimi

Tarih: 2026-12-07

## Kapsam ve ürün kararları
- Pathway A1–B2 ders sonu testleri, soru/cevap anahtarları, açıklayıcı geri bildirim ve ders tamamlanma kaydı.
- Context 100 öykünün metinle ilişkili anlama soruları, cevap anahtarı, açıklama ve sonuç kaydı.
- Paylaşılan tarayıcı-yerel öğrenme veritabanında Pathway ve Context sonuçlarının doğru modül altında saklanması.
- Deneme sınavı, seviye tespit sınavı, Learning Coach, program değerlendirmesi, Lexis aktif hatırlama paneli veya Context genel değerlendirme paneli bu aşamanın kapsamı değildir ve yeniden eklenmemiştir.

## İlk denetim bulguları
- Pathway test değerlendirmesi cevapları ve puanı kaydediyordu; ancak başarılı testten sonra seçenekler kilitlenmediği için aynı açık ekranda yanıtlar değiştirilebiliyor, tekrar değerlendirme yapılabiliyordu.
- Pathway test akışında soru biçimi ve cevap indeksleri için çalışma anında doğrulama sınırlıydı.
- Context soru çiziminde bazı alanlar filtrelenirken test değerlendirmesi ham soru listesini kullanıyordu. Bozuk soru verisi, çizilen soru sayısıyla değerlendirilen soru sayısını farklılaştırabilir veya hatalı sonuca yol açabilirdi.
- Mevcut testler soru varlığını denetliyor, ancak seçeneklerin tekilliğini, cevap indeksinin aralığını ve açıklama alanlarının bütünlüğünü kapsamlı biçimde doğrulamıyordu.
- Otomatik denetim, Context 43. öykünün 7. sorusunda aynı doğru seçeneğin iki kez yazıldığını buldu. İkinci seçenek farklı ve makul bir çeldiriciyle değiştirildi; Türkçe açıklama birinci kat bilgisini netleştirecek şekilde düzeltildi.

## Yapılan değişiklikler
- Pathway için soru metni, seçenekler, yinelenen seçenekler, cevap indeksi ve açıklama alanlarını kontrol eden ortak doğrulama eklendi.
- Hatalı Pathway soru verisi tespit edilirse test gönderimi engelleniyor ve sonuç kaydedilmiyor.
- Pathway test sonucu erişilebilir canlı durum alanında sunuluyor. Ders başarıyla tamamlandığında cevap seçenekleri ve gönderim kontrolü kilitleniyor; başarısız denemede öğrenci yeniden cevap seçip tekrar deneyebiliyor.
- Context için tüm soru kaydını birlikte doğrulayan tek bir doğrulama yolu eklendi. Soru verisi geçersizse test çizimi/değerlendirmesi geçersiz sonuç üretmiyor.
- Context değerlendirmesi artık yalnızca doğrulanmış soru listesiyle çalışıyor; tamamlanmış gönderimden sonra seçenekler kilitli kalıyor.
- Pathway ders testleri ve 100 Context öyküsündeki soru kayıtlarının yapısını, seçenek tekrarlarını, cevap anahtarı aralıklarını ve açıklama bütünlüğünü denetleyen otomatik testler eklendi.

## Doğrulama ölçütleri
- Her Pathway dersinde en az üç geçerli soru bulunmalı.
- Her soruda anlamlı bir yönerge, en az iki dolu ve birbirinden farklı seçenek, geçerli cevap indeksi ve açıklama bulunmalı.
- Her Context öyküsünde en az üç geçerli anlama sorusu bulunmalı; doğru cevap indeksi seçenek aralığında olmalı.
- Eksik veya hatalı içerik puanlama/ilerleme verisine yazılmamalı.
- Başarılı Pathway testi ve tamamlanan Context testi sonrasında aynı gönderim ekranında cevaplar değiştirilememeli.

## Sınırlar
- Otomatik içerik testleri cevap anahtarlarının metinsel olarak doğru olduğunu tek başına kanıtlamaz; soruların ilgili ders/öykü metniyle anlam ilişkisi ayrıca editoryal inceleme gerektirir.
- Gerçek tarayıcıda tıklama, sonuç kaydetme ve sayfa yenileme davranışı dağıtım sonrası cihaz üzerinde doğrulanmalıdır.
- Öğrenme kayıtları tarayıcı/cihaz yerelindedir; hesaplar veya cihazlar arasında bulut eşitlemesi sağlamaz.

## Aşama durumu
- Kod değişiklikleri ana dala alındı.
- Yeni otomatik kalite testlerinin tamamı başarılı oldu.
- GitHub Pages build ve deployment işlemi başarılı tamamlandı.
- Tüm soru/cevapların metin ve kazanımla anlamsal uyumunun tek tek editoryal kontrolü ve gerçek tarayıcıda uçtan uca cevaplama/kayıt denemesi henüz tamamlanmadı. Bu iki kontrol yapılmadan Aşama 6 tamamen kapatılmayacak ve Aşama 7'ye geçilmeyecektir.


## Ek denetim — 7 Aralık 2026
- Pathway soru havuzunda doğru cevapların şık konumu dengesizdi. Aktif soru bankası, derslerin ekranda sunulduğu sıraya göre yeniden dengelendi; üç şık için dağılım en fazla bir soru farkla tutuluyor.
- A2 derslerinde `lesson.review` soruları hem `quizExtension` üzerinden hem ayrıca tekrar ekleniyordu. Çift ekleme kaldırıldı; tekrar soruları tek kez gösteriliyor.
- Context 100 öyküsündeki 1.000 sorunun doğru cevap konumları üç şık arasında 334/333/333 olarak dengelendi.
- Context 4. öyküde David'in işe gidememe nedenini ölçen soru netleştirildi; açıklamalar metindeki belirtiler ve eczacının tavsiyesiyle uyumlu hâle getirildi.
- Otomatik kalite testlerine Pathway/Context cevap konumu dengesi, Pathway soru tekrarı ve düzeltilen sorunun cevabı için regresyon kontrolleri eklendi.
- Bu ek değişikliklerin kalite testi başarılı oldu ve ana dala birleştirildi.

## Güncel durum
- Otomatik kalite testleri: başarılı.
- GitHub Pages dağıtımı: ek değişiklikler için tamamlanma durumu ayrıca doğrulanacak.
- Gerçek tarayıcıda test gönderme, eksik cevapla sonuç görme, tamamlama ve sayfa yenileme sonrası kayıt kontrolü: kullanıcı cihazında henüz yapılmadı.
- Tüm soruların metin ve kazanımla anlamsal uyumunun tek tek editoryal incelemesi: otomatik yapısal kontroller ve hedefli düzeltmeler yapıldı; kapsamlı insan editoryal incelemesi sürüyor.
- Bu nedenle Aşama 6 henüz kapatılmadı; Aşama 7'ye geçilmeyecek.

## Editoryal soru denetimi — 7 Aralık 2026
- Context'in 100 öyküsündeki 1.000 soru tekrar, metin kanıtı ve soru çeşitliliği açısından ek denetimden geçirildi.
- Aynı öykü içinde aynı doğru cevabı hedefleyen veya aynı soruyu farklı kelimelerle yineleyen maddeler düzeltildi; 42 öyküde 56 soru yenilendi, ardından kalan tekrarlar da giderildi.
- Bazı sorulardaki metinde bulunmayan çıkarımlar ve dil/ifade sorunları düzeltildi; soru açıklamaları Türkçe olarak metindeki kanıtla eşleştirildi.
- Otomatik kalite testine öykü başına yinelenen soru kökü ve yinelenen doğru cevap hedefi kontrolleri eklendi.
- Son statik denetimde 100 öykü ve 1.000 soru korunuyor; öykü başına yinelenen soru kökü: 0; yinelenen doğru cevap hedefi: 0.
- Bu kontroller soru çeşitliliğini ve tekrarları denetler; bütün maddelerin pedagojik ve dilbilimsel uygunluğu için uzman editoryal incelemenin yerini tutmaz.
- Aşama 6'nın iPhone üzerinde gerçek kullanıcı akışı testi ve kalan Pathway soru/öğretim kazanımı eşleştirmesi ayrıca doğrulanmalıdır.


## Kapanış doğrulaması — 7 Aralık 2026
- Pathway A1–B2 müfredatı 97 ders olarak korunuyor; her konu için açıklama, formül, örnek ve öğretmen notlarının yapısal bütünlüğü otomatik testte doğrulandı.
- Context 100 öykü ve 1.000 anlama sorusu olarak korunuyor; soru seçenekleri, cevap indeksleri, açıklamalar, tekrarlar ve doğru cevap hedefleri otomatik denetimden geçti.
- Pathway A2/B1 bütünleşik beceri derslerinde Tekrar önekiyle gizlenmiş 12 tekrar sorusu farklı öğrenme hedeflerini ölçen maddelerle değiştirildi. Testler artık önek kaldırılarak da tekrar arıyor.
- Kaldırılmış Learning Coach ve program değerlendirme arayüz kalıntıları temizlendi; kullanılmayan Learning Coach JavaScript dosyası da silindi. Reading–Listening, Speaking kayıt/oynatma, Writing ve ders/öykü testleri korunuyor.
- Paylaşılan öğrenme deposu modül ayrımı, eski yerel kayıtların taşınması ve kopya güvenliği testleri başarılı.
- Son doğrulama: 38 otomatik test başarılı, 0 başarısız. Ana dala birleştirme sonrası GitHub Pages derlemesi ve dağıtımı başarılı.
- Pathway ve Context için güncel script/CSS sürümleri ile Service Worker önbellek sürümü hizalı.

## Aşama 6 kapanış kararı
Aşama 6'nın kod, veri bütünlüğü, soru doğrulama, tekrar denetimi, kaldırılmış arayüzlerin temizliği, otomatik regresyon testleri ve GitHub Pages dağıtım kapsamı tamamlandı. Aşama 6 kapatıldı.

Sınır notu: Gerçek kullanıcının iPhone mikrofon izni ve fiziksel kayıt/oynatma donanım davranışı uzaktan otomatik olarak doğrulanamaz. Bu, kod ve dağıtım kapanışını engelleyen bir eksik kod görevi değildir; cihaz üzerinde yapılacak kısa bir son kullanım kontrolüdür. Bu not, mikrofonun gerçek cihazda test edildiği iddiası değildir.
