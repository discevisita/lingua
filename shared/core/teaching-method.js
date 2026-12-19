(function(){
 "use strict";
 const clean=value=>String(value==null?"":value).trim();
 const deckNames={words:"kelime",pronouns:"zamir",structures:"cümle yapısı",tenses:"zaman",phrases:"günlük konuşma kalıbı",sentences:"tam cümle"};
 function lessonSequence(goal){
  const purpose=clean(goal);
  return purpose
   ? "Önce bu derste hangi iletişim ihtiyacını karşılayacağını anlayacaksın: "+purpose+" Ardından örneklerde insanların bunu nasıl söylediğini görecek, en son cümle yapısını fark edeceksin."
   : "Önce konuşanın ne anlatmak istediğini anla. Sonra örneklerden kullanılan ifadeyi fark et ve cümle yapısını incele.";
 }
 function cardPrompt(deck,card){
  const kind=deckNames[deck]||"dil";
  const example=clean(card&&card.example);
  if(deck==="words")return "Bu "+kind+"yi yalnızca Türkçe karşılığıyla ezberleme. Örnekte hangi nesneyi, eylemi veya durumu anlattığını fark et; ardından kendi hayatından benzer bir cümle kur.";
  if(deck==="phrases"||deck==="structures")return "Bu kalıp, belirli bir iletişim amacına hizmet eder. Önce ne zaman söylendiğini düşün; sonra kalıbı sesli tekrar edip kendi durumuna uyarla.";
  if(deck==="sentences")return "Cümleyi tek parça olarak dinle. Kimin ne söylediğini ve hangi amaçla söylediğini anla; ardından özne veya yer bilgisini değiştirerek yeniden kur.";
  if(deck==="tenses")return "Önce olayın ne zaman gerçekleştiğini ve konuşanın zaman bakışını anla. Sonra örnek cümlede bu anlamı hangi kelimelerin ve yapının verdiğini fark et.";
  if(deck==="pronouns")return "Bu kelimenin cümlede kimi veya neyi temsil ettiğini bul. Ardından aynı cümleyi başka bir kişi ya da nesneyle yeniden söyle.";
  return example?"Örneği dinle, anlamı bağlamdan çıkar ve kendi cümleni kur.":"Kartı anlamı ve kullanım amacıyla birlikte öğren.";
 }
 function storyPrompt(story){
  const unit=clean(story&&story.unit);
  const level=clean(story&&story.level);
  const prefix=unit?"Konu: "+unit+". ":"";
  return prefix+(level?level+" düzeyinde ":"")+"önce öykünün tamamında ne olduğunu anlamaya çalış. Her bilinmeyen kelimede durma. Sonra çok sözcüklü ifadeleri bir bütün olarak, tek kelimeleri de metindeki görevleriyle incele. Son olarak öyküyü kendi cümlelerinle anlat.";
 }
 window.LINGUA_TEACHING=Object.freeze({lessonSequence,cardPrompt,storyPrompt});
})();