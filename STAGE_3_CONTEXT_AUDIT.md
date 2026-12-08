# LINGUA Aşama 3 — Context içerik kalitesi denetimi

Tarih: 8 Aralık 2026  
Durum: Devam ediyor; bu rapor ara denetim ve düzeltmeleri kaydeder, aşamanın tamamen kapandığını iddia etmez.

## Kaynak envanteri ve yapısal kontroller

- Context koleksiyonunda 100 öykü bulunuyor: 74 A2 ve 26 B1.
- Her öykü 10 anlama sorusu içeriyor; toplam 1.000 soru.
- Öykü başlıkları, metinler, Türkçe çeviriler, kelime listeleri ve soru kayıtları merkezi dosyada tutuluyor.
- Öykü kelime listelerinde geçen 1.046 benzersiz İngilizce kelime/ifadenin tamamı `CONTEXT_VOCABULARY` içinde eşleşiyor.
- Öykü başına kelime/ifade başlıklarında yinelenen kayıt bulunmadı.
- Context kelime havuzunda 1.280 kayıt var. Bunların 480'inde örnek cümle, 479'unda Türkçe örnek çevirisi doğrudan kart kaydında yer almıyor; eksik alanlar `LEXIS_CONTEXT_EXAMPLES` yedek kaynağından tamamlanıyor. Denetimde yedek kaynağı bulunmayan kart tespit edilmedi.
- Önceki Aşama 8 denetiminde 1.000 sorudaki yinelenen soru kökleri ve cevap anahtarı dağılımı ele alınmış; 13 tekrar kökü ve bir öykü içi yinelenen soru düzeltilmiş, doğru cevap konumları A=333, B=333, C=334 olarak dengelenmişti.

## Bu turda bulunan ve düzeltilen sorunlar

### Dilbilgisi odak etiketleri

Aşağıdaki öykülerin odak etiketleri, metinlerde gerçekten kullanılan yapılarla uyuşmadığı için düzeltildi:

- 76 — Past Continuous ile Simple Past arka plan/ana olay ayrımı
- 78 — Present Perfect yerine Past Perfect
- 82 — Past Continuous yerine Past Simple
- 83 — Present Simple yerine Past Simple
- 84 — Present Perfect yerine Past Simple ve Past Perfect
- 89 — Present Perfect yerine Past Perfect ve Past Simple
- 90 — nazik rica etiketi yerine otel rezervasyonu sorununu anlatan Past Simple/Past Perfect
- 92 — metinde bulunmayan Past Perfect yerine Past Simple
- 94 — First Conditional yerine `would` ile gelecekteki sonuçları değerlendirme
- 98 — Second Conditional yerine `could / might` ile kibar olasılık ve seçenek görüşme
- 99 — Present Perfect yerine Past Perfect
- 100 — genel Future Forms etiketi yerine Past Simple ve future-in-the-past

### Türkçe anlam ve doğallık düzeltmeleri

- Öykü 4: “too unwell to travel” karşılığı “yola çıkamayacak kadar kötü hissediyordu” olarak doğal hâle getirildi.
- Öykü 5: Paltonun bedene uygunluğunu anlatan ifade “Palto üzerine tam oturdu” olarak düzeltildi.
- Öykü 11: “the manager had always insisted that it was empty” cümlesinin Türkçesi “dairenin boş olduğu konusunda hep ısrar etmişti” olarak düzeltildi.
- Öykü 12: Büyükannenin fotoğrafını anlatan cümledeki anlam kayması giderildi; artık fotoğrafta büyükannenin kendisinin yer aldığı açıkça belirtiliyor.

## Regresyon testleri

- Dilbilgisi odak etiketlerinin düzeltilen 12 öyküde beklenen değerleri taşıdığına ilişkin test eklendi.
- Dört Türkçe düzeltmenin anlamı koruduğuna ilişkin test eklendi.
- Mevcut Context testleri 100 öyküyü, soru sayısını, soru köklerini, seçenekleri, cevap indekslerini, açıklamaları ve kelime eşleşmelerini yapısal olarak denetliyor.
- Yeni testlerin CI sonucu bu rapor yazılırken henüz alınmadı; başarılı olduğu varsayılmıyor.

## Açık kalan editoryal işler

- 100 öykünün tamamı için ana dili İngilizce olan konuşur doğallığı, Amerikan İngilizcesi kullanımı, CEFR düzeyi, Türkçe çeviri ve kelime açıklamalarının tek tek anlamsal incelemesi henüz tamamlanmış değildir.
- 1.000 sorunun her birinin ilgili öykü metninden tek ve tartışmasız biçimde cevaplanabildiğinin editoryal kontrolü tamamlanmış değildir. Yapısal testler tek başına anlamsal doğruluğu kanıtlamaz.
- A2/B1 düzey etiketleri ve öykülerin gerçek okuma güçlüğü arasındaki uyum için bütün koleksiyonun seviye bazlı incelemesi sürmelidir.
- Öyküler arası benzer olay örgüsü, tekrar eden kalıp ve yapay diyalog/ifade denetimi henüz tamamlanmamıştır.
- Gerçek tarayıcıda öykü gezinmesi, ses, çeviri aç/kapat ve soru gönderme akışları ayrıca cihaz üzerinde test edilmelidir.

## Aşama kararı

Aşama 3 tamamlanmış sayılmıyor. Bu turdaki kaynak düzeltmeleri ve regresyon testleri bir ara kalite paketidir. Kalan 100 öykü editoryal incelemesi, 1.000 sorunun anlamsal kontrolü ve tarayıcı/cihaz doğrulaması tamamlanmadan Aşama 4'e geçilmeyecektir.
