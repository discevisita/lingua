(function(){
 "use strict";
 const clean=value=>String(value==null?"":value).trim();
 const deckNames={words:"kelime",verbs:"fiil",pronouns:"zamir",structures:"cümle yapısı",tenses:"zaman",phrases:"günlük konuşma kalıbı",sentences:"tam cümle"};
 function lessonSequence(goal,level){
  const purpose=clean(goal);
  const opening=purpose?"Bu derste gerçek bir konuşma ihtiyacını karşılayacaksın: "+purpose:"Önce konuşanın ne anlatmak istediğini ve neden söylediğini anla.";
  return opening+" Önce durumu ve anlamı kavra; sonra doğal İngilizce örnekleri dinle. Örneklerde tekrar eden ifadeyi fark ettikten sonra cümle yapısını incele ve aynı düşünceyi kendi hayatından bir örnekle söyle.";
 }
 function lessonStages(){
  return [
   {label:"Durumu anla",detail:"Kim konuşuyor, ne oluyor ve ne anlatılmak isteniyor?"},
   {label:"Doğal ifadeyi duy",detail:"Örneklerde kullanılan gerçek ve gündelik ifadeyi fark et."},
   {label:"Yapıyı keşfet",detail:"Anlamı taşıyan kelime sırasını ve dilbilgisi biçimini incele."},
   {label:"Kendin kullan",detail:"Aynı kalıbı yeni kişi, yer veya durumla yeniden söyle."}
  ];
 }
 function cardPrompt(deck,card){
  const kind=deckNames[deck]||"dil öğesi",usage=clean(card&&(card.usage||card.context||card.note));
  if(deck==="words"||deck==="verbs")return "Bu "+(deck==="verbs"?"fiili":"kelimeyi")+" yalnızca Türkçe karşılığıyla ezberleme. Hangi kişi, nesne, eylem veya durumu anlattığını ve hangi kelimelerle doğal biçimde kullanıldığını örnekte fark et; ardından kendi hayatından benzer bir cümle kur."+(usage?" Kullanım notu: "+usage:"");
  if(deck==="phrases"||deck==="structures")return "Bu kalıp tek tek kelimelerden çok, bir iletişim amacını karşılar. Hangi durumda söylendiğini düşün; sesli tekrar et ve kişi, zaman ya da ayrıntıyı değiştirerek kendine uyarla."+(usage?" Kullanım yeri: "+usage:"");
  if(deck==="sentences")return "Cümleyi tek parça olarak dinle. Kimin ne söylediğini, kime söylediğini ve amacını anla; ardından özne, yer veya zamanı değiştirerek yeniden kur."+(usage?" Bağlam: "+usage:"");
  if(deck==="tenses")return "Önce olayın ne zaman gerçekleştiğini ve konuşanın olaya hangi açıdan baktığını anla. Sonra zaman ifadesiyle fiil biçiminin birlikte nasıl anlam kurduğunu fark et ve aynı durumu başka bir zamanla anlat."+(usage?" Bağlam: "+usage:"");
  if(deck==="pronouns")return "Bu kelimenin cümlede kimi veya neyi temsil ettiğini bul. Ardından aynı cümleyi başka bir kişi ya da nesneyle yeniden söyle."+(usage?" Kullanım notu: "+usage:"");
  return "Örneği dinle, anlamı bağlamdan çıkar ve kendi cümleni kur.";
 }
 function storyPrompt(story){
  const unit=clean(story&&story.unit),level=clean(story&&story.level);
  const prefix=unit?"Konu: "+unit+". ":"";
  return prefix+(level?level+" düzeyinde ":"")+"öyküyü önce kesintisiz oku veya dinle; kimlerin nerede olduğunu, ne yaşandığını ve sonucun ne olduğunu yakala. İlk okumada her bilinmeyen kelimede durma. İkinci geçişte çok sözcüklü ifadeleri bir bütün olarak öğren, ardından tek kelimelerin metindeki görevine bak. Son olarak soruları yanıtla ve öyküyü kendi cümlelerinle yeniden anlat.";
 }
 window.LINGUA_TEACHING=Object.freeze({lessonSequence,lessonStages,cardPrompt,storyPrompt});
})();