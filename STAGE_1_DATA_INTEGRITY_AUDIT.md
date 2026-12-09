# Stage 1 — Merkezi veri tabanı ve veri bütünlüğü denetimi

**Tarih:** 9 Aralık 2026  
**Durum:** Kod ve veri bütünlüğü kontrolleri tamamlandı.  
**Doğrulama:** GitHub Actions run [#48345143569](https://github.com/discevisita/lingua/actions/runs/48345143569) — **135 test geçti, 0 başarısız**.

## Merkezi kaynak ve modül bağlantıları

- Lexis, Context ve PATHWAY aynı `shared/data/language-data.js?v=38` kaynağını yüklüyor.
- Üç modül de aynı `shared/core/learning-store.js?v=2` ilerleme deposunu yüklüyor.
- `window.LINGUA_DATA` ve `window.LEXIS_SHARED_DB` aynı API nesnesine işaret ediyor.
- `getDecks()` kanonik `window.DECKS` nesnesini döndürüyor.
- Kayıtlı koleksiyonlardaki her kaydın çalışma zamanı kimliği var; kimlikler kendi koleksiyonu içinde benzersiz.

## Merkezi koleksiyon envanteri

| Koleksiyon | Kayıt |
|---|---:|
| Kelime kartları | 1.633 |
| Fiiller | 569 |
| Cümleler | 1.788 |
| Spoken supplement | 262 |
| Daily patterns | 521 |
| Basic structures | 66 |
| Pronoun cards | 35 |
| Pronoun lessons | 5 |
| Tense lessons | 13 |
| Context vocabulary | 1.280 |
| Context öyküleri | 100 |
| **Toplam kayıt** | **6.272** |

## Modüller arası eşleştirme

### PATHWAY

PATHWAY konuşma phrase-bank kayıtlarının tamamı Lexis koleksiyonlarıyla karşılaştırıldı. Eksik bulunan 14 ifade `BASIC_STRUCTURES` koleksiyonuna A1 seviyesi, uygun kullanım kategorisi, Türkçe anlam, doğal İngilizce örnek ve Türkçe örnek çevirisiyle eklendi:

- `I'm ...`
- `Nice to meet you, too.`
- `I can speak English.`
- `I can't swim.`
- `Can you swim?`
- `Can I use your phone?`
- `Sure, go ahead.`
- `Sorry, you can't.`
- `Can you help me, please?`
- `Can you say that again, please?`
- `Excuse me, can you open the window?`
- `Can I help you?`
- `Yes, please.`
- `No, thanks. I'm okay.`

Böylece `BASIC_STRUCTURES` 52 kayıttan 66 kayda çıktı. Regresyon testi, PATHWAY phrase-bank içindeki her ifadenin Lexis koleksiyonlarında bulunmasını zorunlu kılıyor.

### Context

- 100 öykü ve öykülerdeki 1.781 kelime referansı kontrol edildi.
- 1.046 farklı öykü kelimesinin tamamı merkezi `getVocabularyAll()` API'si üzerinden çözümleniyor.
- Öykü koleksiyonu merkezi API'ye kayıtlı ve her öykünün benzersiz çalışma zamanı kimliği var.

## Yinelenen kayıtlar ve anlamların korunması

- Merkezi kelime indeksinde 7 koleksiyondan 4.366 kayıt bulunuyor.
- Normalize edilmiş 3.723 farklı terim anahtarı ve koleksiyonlar arasında tekrarlanan 614 anahtar (643 ek kayıt) var.
- Bu tekrarlar otomatik olarak silinmedi veya birleştirilmedi. Aynı başlığın isim/fiil işlevi, farklı anlamı veya Context kullanım kaydı ayrı tutuluyor.
- `getVocabularyAll()` tüm eşleşmeleri koruyor; `getVocabulary()` için ilk eşleşme davranışı sabit tutuluyor. Lexis kart görünümündeki tekrarların tekilleştirilmesine yönelik mevcut regresyon testleri de geçiyor.

## Sıklık ve ilerleme bütünlüğü

- `WORD_DISPLAY_PRIORITY` sıralamasının benzersizliği ve SUBTLEX-US sıralama kontrolleri geçti.
- Bu aşamada eklenen 14 kayıt tek kelime değil, konuşma kalıbı/cümle olduğu için tek kelimelik frekans sıralaması değiştirilmedi.
- Üç modülün aynı ilerleme deposunu yüklediği doğrulandı; mevcut kayıt, modül ayrımı ve eski kayıt geçiş testleri geçti.

## Aşama sınırı

Bu denetim merkezi veri kaynağını, modüller arası açık kelime/kalıp eşleştirmelerini, koleksiyon bütünlüğünü ve ilerleme deposu bağlantısını doğrular. Bütün kelimelerin CEFR/frekans metaverisinin veya her örneğin anlamsal doğallığının tamamlandığı anlamına gelmez; bunlar Aşama 2 ve sonraki içerik kalite aşamalarının kapsamındadır. Gerçek iPhone/tarayıcı davranış doğrulaması Aşama 9'da yapılacaktır.
