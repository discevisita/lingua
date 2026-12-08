(function(){
 'use strict';
 function init(){
  const decks=(window.LINGUA_DATA&&window.LINGUA_DATA.getDecks())||window.DECKS;
  const $=id=>document.getElementById(id);
  if(!decks||!Array.isArray(decks.words)||!Array.isArray(decks.sentences)||!Array.isArray(decks.verbs)){
   $('note').textContent='Kart verileri yüklenemedi. Sayfayı yeniden açın.';return;
  }
  // Üç ayrı çalışma destesi: kelimeler, tam cümleler ve bağımsız ifade/kalıplar.
  const originalWords=decks.words.slice(),originalVerbs=decks.verbs.slice(),originalSentences=decks.sentences.slice();
  const normalize=s=>String(s||'').trim().toLocaleLowerCase('en').replace(/[.!?…]+$/,'');
  const combined=[],combinedIndex=new Map(),sourceMap={words:[],verbs:[]};
  function addCard(card,source,index){
   const key=normalize(card.front);let target=combinedIndex.get(key);
   if(target===undefined){target=combined.length;combinedIndex.set(key,target);combined.push({...card});}
   else{
    const current=combined[target];
    if(source==='verbs'){
     const richerMeaning=String(card.meaning||'').replace(/^Tür:\s*Temel fiil\.\s*/,'');
     if(richerMeaning.length>String(current.meaning||'').length+8)current.meaning=richerMeaning;
    }
    // Aynı kelimenin başka kaynağında daha dolu örnek varsa boş alanları tamamla.
    ['meaning','example','translation'].forEach(field=>{if(!String(current[field]||'').trim()&&String(card[field]||'').trim())current[field]=card[field];});
   }
   sourceMap[source][index]=target;
  }
  const dailyPhraseCards=Array.isArray(window.DAILY_PATTERNS)?window.DAILY_PATTERNS:[];
  const basicStructureCards=Array.isArray(window.BASIC_STRUCTURES)?window.BASIC_STRUCTURES:[];
  const dailyPhraseFronts=new Set(dailyPhraseCards.map(c=>normalize(c.front)));
  // İfade kartı olarak ayrılan tek sözcüklü bağlayıcılar kelime destesinden çıkarılır.
  originalWords.forEach((c,i)=>{if(!dailyPhraseFronts.has(normalize(c.front)))addCard(c,'words',i)});
  // Aynı kalıplar fiil destesinden de çıkarılır; tek yerde, ifade destesine taşınır.
  originalVerbs.forEach((c,i)=>{if(!dailyPhraseFronts.has(normalize(c.front)))addCard(c,'verbs',i)});
  // Yeni konuşma kelimeleri, eski kart indekslerini ve öğrenme ilerlemesini bozmadan sona eklenir.
  const spokenSupplement=Array.isArray(window.SPOKEN_SUPPLEMENT)?window.SPOKEN_SUPPLEMENT:[];
  spokenSupplement.forEach((c,i)=>addCard(c,'words',originalWords.length+i));
  // Okuma bölümünün kelimeleri aynı merkezi kaynaktan gelir; tek sözcükler kelime destesine eklenir.
  const contextVocabulary=Array.isArray(window.CONTEXT_VOCABULARY)?window.CONTEXT_VOCABULARY:[];
  const contextExamples=window.LEXIS_CONTEXT_EXAMPLES||{};
  function enrichContextCard(card){
   const copy={...card};
   if(normalize(copy.front)==='repaired the problem'){copy.front='fixed the problem';copy.meaning='Sorunu çözdü';}
   copy.meaning=String(copy.meaning||'').replace(/^Tür:\s*[^.]*\.\s*/,'');
   const extra=contextExamples[normalize(copy.front)]||contextExamples[normalize(card.front)];
   if(extra){copy.example=String(copy.example||'').trim()||extra.example;copy.translation=String(copy.translation||'').trim()||extra.translation;}
   return copy;
  }
  contextVocabulary.filter(c=>!String(c.front||'').trim().includes(' ')).forEach((c,i)=>addCard(enrichContextCard(c),'words',originalWords.length+spokenSupplement.length+i));
  // Canonical vocabulary is the single source consumed by Lexis. Keep source-index maps
  // so learners' progress from the former split word/verb decks migrates safely.
  if(Array.isArray(window.LEXIS_VOCABULARY)){
   const canonicalIndex=new Map();
   combined.splice(0,combined.length);
   combinedIndex.clear();
   window.LEXIS_VOCABULARY.filter(card=>card.translationStatus!=='pending'&&!card.excludeFromWordDeck).forEach(card=>{
    const copy={...card};delete copy.normalizedFront;delete copy.levelGroup;
    const key=normalize(copy.front);if(!key||combinedIndex.has(key))return;
    canonicalIndex.set(key,combined.length);combinedIndex.set(key,combined.length);combined.push(copy);
   });
   sourceMap.words=[
    ...originalWords.map(c=>canonicalIndex.get(normalize(c.front))),
    ...spokenSupplement.map(c=>canonicalIndex.get(normalize(c.front))),
    ...contextVocabulary.filter(c=>!String(c.front||'').trim().includes(' ')).map(c=>canonicalIndex.get(normalize(enrichContextCard(c).front)))
   ];
   sourceMap.verbs=originalVerbs.map(c=>canonicalIndex.get(normalize(c.front)));
  }
  // Önceki sürümdeki iki bölümlü sayaçları doğru eşlemek için eski kart sırası korunur.
  const legacyNormalize=s=>String(s||'').trim().toLocaleLowerCase('en');
  const legacyDailyFronts=new Set(dailyPhraseCards.slice(0,321).map(c=>legacyNormalize(c.front)));
  const legacyCombined=[],legacySeen=new Set();
  [...originalWords,...originalVerbs.filter(c=>!legacyDailyFronts.has(legacyNormalize(c.front)))].forEach(c=>{
   const key=legacyNormalize(c.front);if(!legacySeen.has(key)){legacySeen.add(key);legacyCombined.push(key);}
  });
  const phraseCards=dailyPhraseCards.map(c=>({...c}));
  // Çok sözcüklü Context ifadeleri ayrı ifade destesine alınır; var olan kartlar tekrarlanmaz.
  const contextPhraseSeen=new Set([...dailyPhraseCards,...basicStructureCards,...(Array.isArray(window.PRONOUN_CARDS)?window.PRONOUN_CARDS:[])].map(c=>normalize(c.front)));
  contextVocabulary.filter(c=>String(c.front||'').trim().includes(' ')).forEach(c=>{const enriched=enrichContextCard(c),key=normalize(enriched.front);if(key&&!contextPhraseSeen.has(key)){contextPhraseSeen.add(key);phraseCards.push({...enriched,category:'Sabit İfadeler ve Edat Kalıpları',level:c.level||'A2–B1'});}});
  // Cümle kurma yapıları ve zamirler ayrı ana çalışma desteleridir.
  const phraseFrontSet=new Set(phraseCards.map(c=>normalize(c.front)));
  const structureCards=basicStructureCards.filter(c=>!phraseFrontSet.has(normalize(c.front))).map(c=>({...c,structureCategory:c.category,category:"Cümle Kurma Yapıları"}));
  const pronounCards=(Array.isArray(window.PRONOUN_CARDS)?window.PRONOUN_CARDS:[]).map(c=>({...c,category:"Zamirler ve Belirleyiciler"}));
  // Önceki sürümlerde bu üç grup tek phrase destesindeydi; ilerlemeyi kaybetmemek için eski sıra saklanır.
  const legacyPhraseCards=[...phraseCards,...structureCards,...pronounCards];
  const structureIndexByFront=new Map(structureCards.map((c,i)=>[normalize(c.front),i]));
  const pronounIndexByKey=new Map(pronounCards.map((c,i)=>[normalize(c.front)+"|"+c.pronounType,i]));
  const phraseIndexByFront=new Map(legacyPhraseCards.map((c,i)=>[normalize(c.front),i]));
  const originalSentenceFronts=new Set(originalSentences.map(c=>normalize(c.front)));
  // Aynı ifade tam cümleler destesindeyse yalnızca ifade destesindeki kartı tut.
  decks.sentences=originalSentences.filter(c=>!phraseIndexByFront.has(normalize(c.front)));
  const legacySentenceCards=originalSentences.filter(c=>!phraseIndexByFront.has(normalize(c.front)));
  const legacyAppendedDaily=dailyPhraseCards.filter(c=>!originalSentenceFronts.has(normalize(c.front)));
  decks.phrases=phraseCards;
  decks.structures=structureCards;
  decks.pronouns=pronounCards;
  const tenseNames=['Simple Present','Present Continuous','Simple Past','Past Continuous','Present Perfect','Present Perfect Continuous','Past Perfect','Past Perfect Continuous','Future Simple (will)','Be going to','Future Continuous','Future Perfect','Future Perfect Continuous'];
  decks.tenses=originalSentences.filter(c=>tenseNames.includes((c.meaning||'').split(' — ')[0]));
  decks.sentences=originalSentences.filter(c=>!tenseNames.includes((c.meaning||'').split(' — ')[0])&&!phraseIndexByFront.has(normalize(c.front)));
  const sentenceIndexByFront=new Map(decks.sentences.map((c,i)=>[normalize(c.front),i]));
  const tenseIndexByFront=new Map(decks.tenses.map((c,i)=>[normalize(c.front),i]));
  function categoryOf(card,source,index){
   const key=normalize(card.front),parts=key.split(/\s+/);
   // Bağlaç ve ünlem için ayrı filtre tutulmaz; bu kartlar Diğer kelimeler altında gösterilir.
   if(['conjunction','interjection','grammar'].includes(card.category))return 'other';
   if(['noun','verb','adjective','adverb','preposition','phrasal','grammar','other'].includes(card.category))return card.category;
   const speech=new Set(["would you mind...?","do you mind if...?","could you possibly...?","would you like to...?","shall we...?","why don't we...?","let me...","how about...?","what if...?","as far as i know","to be honest","it depends on","by the way","would it be possible to...?","could you tell me...?","i would appreciate it if..."]);
   const prep=new Set(["to","of","in","for","on","with","at","by","from","about","above","across","after","against","along","among","around","before","behind","below","beneath","beside","between","beyond","despite","down","during","except","inside","into","near","off","onto","opposite","outside","over","past","since","through","throughout","till","toward","towards","under","underneath","until","up","upon","via","within","without","as"]);
   if(parts.length===1&&prep.has(key))return 'preposition';
   const adverbs=new Set(["again","almost","alone","already","also","always","away","early","enough","ever","here","however","just","later","least","less","never","now","often","once","only","perhaps","quite","rather","really","so","sometimes","still","together","too","very","well","yet","usually","actually","especially","exactly","probably","approximately","ahead","anywhere","anyway","certainly","clearly","completely","currently","definitely","easily","eventually","fortunately","gently","hopefully","incredibly","lately","nearly","obviously"]);
   if(parts.length===1&&(adverbs.has(key)||(key.endsWith('ly')&&!new Set(['family','friendly','lovely','lonely','silly','ugly','likely']).has(key))))return 'adverb';
   const heads=new Set(["get","take","make","put","look","come","go","turn","give","break","find","run","pick","drop","carry","end","point","check"]);
   const particles=new Set(["up","down","out","in","on","off","over","away","back","through","across","around","about","after","along","apart","by","for","from","into","to","with","without","against","ahead","together","forward"]);
   if(source==='verbs'&&parts.length>=2&&heads.has(parts[0])&&particles.has(parts[1]))return 'phrasal';
   // Fiil kaynağı üyeliği kullanılır; dizi konumuna dayalı sınıflandırma yapılmaz.
   if(source==='verbs'&&parts.length===1)return 'verb';
   const suffixes=["able","ible","ful","less","ous","ive","ic","ish","ary"];
   const adjectives=new Set(["able","afraid","available","bad","beautiful","big","best","better","blue","careful","certain","clean","clear","common","correct","dark","dangerous","different","difficult","early","easy","enough","expensive","fast","favorite","foreign","free","fresh","full","good","great","heavy","high","honest","huge","important","large","late","little","local","long","main","medical","modern","necessary","new","old","open","other","patient","poor","possible","private","public","real","recent","rich","safe","short","simple","single","small","special","strong","sure","true","whole","white","wonderful","young","accurate","active","additional","alive","ancient","annual","appropriate","average","basic","bright","central","financial","individual","international","likely","messy","neat","nervous","organized","unpleasant","friendly","lovely","lonely","silly","ugly","daily"]);
   if(parts.length===1&&(adjectives.has(key)||suffixes.some(x=>key.endsWith(x))))return 'adjective';
   const nounSuffixes=["tion","sion","ment","ness","ity","ship","ance","ence","er","or","ist","ism","age","hood","dom","ure"];
   const commonNouns=new Set(["animal","boy","business","case","child","city","company","country","day","family","food","friend","girl","group","hand","home","house","idea","information","job","life","man","money","month","name","night","number","people","person","place","problem","question","room","school","team","thing","time","way","week","woman","world","year","account","action","advice","amount","area","book","breakfast","chance","class","college","culture","data","decision","detail","door","dream","education","effort","event","experience","fact","field","flight","future","government","health","history","hour","husband","image","industry","language","law","letter","level","machine","market","message","moment","nature","news","office","paper","parent","passenger","phone","picture","price","process","product","project","purpose","reason","relationship","result","service","skill","society","space","system","technology","voice","water","weekend","work","ability","access","accident","achievement","activity","address","adventure","agency","agreement","aim","alarm","analysis","anger","announcement","apartment","appearance","application","appointment","approach","approval","argument","arrangement","arrival","article","artist","aspect","assessment","assistant","atmosphere","attention","attitude","audience","author","background","balance","benefit","bill","birth","board","brain","brand","bridge","budget","career","cash","challenge","character","charge","choice","climate","coast","code","community","competition","condition","conference","confidence","connection","consequence","contact","context","contract","contribution","conversation","corner","customer","damage","danger","daughter","debate","debt","decade","degree","demand","department","departure","destination","device","difference","direction","discount","discussion","distance","document","doubt","economy","edge","energy","engine","environment","equipment","error","exam","exchange","exercise","expense","expert","factory","failure","feature","fee","figure","file","freedom","generation","goal","growth","guide","holiday","identity","impact","income","individual","influence","instruction","insurance","investment","issue","item","journey","knowledge","location","management","manager","material","meeting","member","method","museum","network","opportunity","option","package","pain","payment","period","permission","population","position","potential","pressure","priority","procedure","profit","property","quality","quantity","quarter","rate","reaction","record","region","request","resource","responsibility","route","safety","salary","schedule","section","selection","situation","solution","source","standard","statement","strategy","structure","subject","success","summary","survey","target","task","term","tool","topic","tradition","training","transport","trend","truth","university","user","variety","vehicle","version","visitor","arrival","familiarity","intention","kindness","loneliness","nervousness"]);
   if(parts.length===1&&(commonNouns.has(key)||nounSuffixes.some(x=>key.endsWith(x))))return 'noun';
   return 'other';
  }
  // Tüm kelime kaynaklarını tek sınıflandırma geçişinde değerlendir.
  // Açık kategori bilgisi korunur; eksik etiketler fiil kaynağı ve dilsel ipuçlarıyla tamamlanır.
  const explicitWordCategories=new Map();
  [...originalWords,...originalVerbs,...spokenSupplement,...contextVocabulary].forEach(card=>{
   if(card&&card.category&&!['other','conjunction','interjection','grammar'].includes(card.category)&&!explicitWordCategories.has(normalize(card.front)))explicitWordCategories.set(normalize(card.front),card.category);
  });
  const verbFronts=new Set([...originalVerbs.map(card=>normalize(card.front)),...combined.filter(card=>card.verbSubcategory).map(card=>normalize(card.front))]);
  combined.forEach(card=>{
   const key=normalize(card.front),explicit=explicitWordCategories.get(key);
   card.category=categoryOf({...card,category:explicit},verbFronts.has(key)?'verbs':'words',0);
  });
  // Bağlaç ve ünlem kartları ayrı filtre yerine Diğer kelimeler grubunda tutulur.
  combined.forEach(c=>{if(['conjunction','interjection'].includes(c.category))c.category='other';});
  decks.words=combined;decks.verbs=[];
  // Sekme toplamlarını sabit yazmak yerine oluşturulan gerçek destelerden hesapla.
  const deckTabLabels={words:'1. Kelimeler',pronouns:'2. Zamirler ve Belirleyiciler',structures:'3. Cümle Kurma Yapıları',tenses:'4. Zamanlar',phrases:'5. İfadeler ve Kalıplar',sentences:'6. En Çok Kullanılan Cümleler'};
  Object.entries(deckTabLabels).forEach(([key,label])=>{
   const button=$('tabs').querySelector('[data-deck="'+key+'"]');
   if(button)button.textContent=label+' ('+(decks[key]||[]).length.toLocaleString('tr-TR')+')';
  });
  let deck='words',idx=null,visible=[];
  const names=['Simple Present','Present Continuous','Simple Past','Past Continuous','Present Perfect','Present Perfect Continuous','Past Perfect','Past Perfect Continuous','Future Simple (will)','Be going to','Future Continuous','Future Perfect','Future Perfect Continuous'];
  const tr={'Simple Present':'Geniş Zaman','Present Continuous':'Şimdiki Zaman','Simple Past':'Geçmiş Zaman','Past Continuous':'Geçmişte Devam Eden Zaman','Present Perfect':'Geçmişin Bugünle Bağlantısı','Present Perfect Continuous':'Geçmişten Bugüne Süreklilik','Past Perfect':'Geçmişin Öncesi','Past Perfect Continuous':'Geçmişte Süreklilik','Future Simple (will)':'Gelecek Zaman (will)','Be going to':'Planlı Gelecek Zaman','Future Continuous':'Gelecekte Devam Eden Zaman','Future Perfect':'Gelecekte Tamamlanmış Zaman','Future Perfect Continuous':'Gelecekte Süreklilik'};
  function progress(){
   const keys=['words','pronouns','structures','tenses','phrases','sentences'];
   const valid=(a,max)=>Array.isArray(a)?a.filter(n=>Number.isInteger(n)&&n>=0&&n<max):[];
   const sizes={words:decks.words.length,pronouns:decks.pronouns.length,structures:decks.structures.length,tenses:decks.tenses.length,phrases:decks.phrases.length,sentences:decks.sentences.length};
   const done={words:new Set(),pronouns:new Set(),structures:new Set(),tenses:new Set(),phrases:new Set(),sentences:new Set()};
   const addStructure=card=>{if(!card)return;const n=structureIndexByFront.get(normalize(card.front));if(n!==undefined)done.structures.add(n)};
   const addLegacyPhrase=card=>{
    if(!card)return;
    const key=normalize(card.front);
    if(card.category==='Cümle Kurma Yapıları'){addStructure(card);return;}
    if(card.category==='Zamirler ve Belirleyiciler'||card.category==='Kişi Zamirleri ve İyelik'){
     const n=pronounIndexByKey.get(key+'|'+card.pronounType);if(n!==undefined)done.pronouns.add(n);return;
    }
    const n=phraseCards.findIndex(x=>normalize(x.front)===key);if(n>=0)done.phrases.add(n);
   };
   let current=null;try{current=window.LEARNING_PLATFORM_DB?window.LEARNING_PLATFORM_DB.getModule('lexis'):null;if(!current)current=JSON.parse(localStorage.getItem('ik-progress-six-section')||'null')}catch(e){}
   if(current&&keys.every(k=>Array.isArray(current[k]))){
    return Object.fromEntries(keys.map(k=>[k,valid(current[k],sizes[k])]));
   }
   let previous=null;try{previous=JSON.parse(localStorage.getItem('ik-progress-five-section')||'null')}catch(e){}
   if(previous&&Array.isArray(previous.words)&&Array.isArray(previous.phrases)){
    previous.words.forEach(n=>{if(Number.isInteger(n)&&n>=0&&n<sizes.words)done.words.add(n)});
    previous.phrases.forEach(n=>addLegacyPhrase(legacyPhraseCards[n]));
    (previous.structures||[]).forEach(n=>addStructure(basicStructureCards[n]));
    (previous.tenses||[]).forEach(n=>{if(Number.isInteger(n)&&n>=0&&n<sizes.tenses)done.tenses.add(n)});
    (previous.sentences||[]).forEach(n=>{if(Number.isInteger(n)&&n>=0&&n<sizes.sentences)done.sentences.add(n)});
   }else{
    let prior=null;try{prior=JSON.parse(localStorage.getItem('ik-progress-three-section')||'null')}catch(e){}
    if(prior){
     (prior.words||[]).forEach(n=>{if(combined[n])done.words.add(n)});
     (prior.phrases||[]).forEach(n=>addLegacyPhrase(legacyPhraseCards[n]));
     (prior.sentences||[]).forEach(n=>{
      const card=legacySentenceCards[n];if(!card)return;const key=normalize(card.front);
      if(tenseIndexByFront.has(key))done.tenses.add(tenseIndexByFront.get(key));
      else if(sentenceIndexByFront.has(key))done.sentences.add(sentenceIndexByFront.get(key));
     });
    }else{
     let old={};try{old=JSON.parse(localStorage.getItem('ik-progress')||'{}')||{}}catch(e){}
     (old.words||[]).forEach(n=>{if(sourceMap.words[n]!==undefined)done.words.add(sourceMap.words[n])});
     (old.verbs||[]).forEach(n=>{if(sourceMap.verbs[n]!==undefined)done.words.add(sourceMap.verbs[n])});
     (old.sentences||[]).forEach(n=>{const c=originalSentences[n];if(!c)return;const key=normalize(c.front);if(tenseIndexByFront.has(key))done.tenses.add(tenseIndexByFront.get(key));else if(sentenceIndexByFront.has(key))done.sentences.add(sentenceIndexByFront.get(key));});
    }
   }
   const migrated=Object.fromEntries(keys.map(k=>[k,[...done[k]]]));save(migrated);return migrated;
  }
  function save(p){try{if(window.LEARNING_PLATFORM_DB){const current=window.LEARNING_PLATFORM_DB.getModule('lexis')||{};window.LEARNING_PLATFORM_DB.setModule('lexis',{...current,...p,recall:current.recall||recallState});}else localStorage.setItem('ik-progress-six-section',JSON.stringify(p))}catch(e){}}
  function norm(s){return String(s||'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  // Aktif hatırlama: Türkçe ipucundan İngilizce karşılığı üret; aralıklı tekrar verisini eski kart ilerlemesinden ayrı sakla.
  const recallState=(()=>{try{const stored=window.LEARNING_PLATFORM_DB&&window.LEARNING_PLATFORM_DB.getModule('lexis');return stored&&stored.recall&&typeof stored.recall==='object'?stored.recall:{items:{}}}catch(e){return {items:{}}}})();
  if(!recallState.items||typeof recallState.items!=='object')recallState.items={};
  let recallCurrent=null;
  function persistRecall(){try{const current=window.LEARNING_PLATFORM_DB?window.LEARNING_PLATFORM_DB.getModule('lexis')||{}:{};if(window.LEARNING_PLATFORM_DB)window.LEARNING_PLATFORM_DB.setModule('lexis',{...current,recall:recallState});else localStorage.setItem('lexis-recall-v1',JSON.stringify(recallState));}catch(e){}}
  function recallCards(){const rows=[];['words','pronouns','structures','tenses','phrases','sentences'].forEach(key=>(decks[key]||[]).forEach((card,index)=>{const prompt=String(card.meaning||card.translation||'').trim();const answer=String(card.front||'').trim();if(prompt&&answer)rows.push({id:key+':'+normalize(answer),deck:key,index,prompt,answer});}));return rows;}
  function recallDueRows(){const now=Date.now();return recallCards().filter(row=>!recallState.items[row.id]||!Number.isFinite(recallState.items[row.id].due)||recallState.items[row.id].due<=now).sort((a,b)=>(recallState.items[a.id]?.due||0)-(recallState.items[b.id]?.due||0));}
  function recallMessage(message){const el=$('recallFeedback');if(el)el.textContent=message;}
  function renderRecallCount(){const el=$('recallCount');if(el)el.textContent=recallDueRows().length.toLocaleString('tr-TR')+' kart tekrar için hazır';}
  function startRecall(){const rows=recallDueRows();if(!rows.length){recallCurrent=null;$('recallPrompt').textContent='Şu anda tekrar zamanı gelen kart yok. Daha sonra yeniden kontrol et.';$('recallAnswer').disabled=true;$('recallCheck').disabled=true;recallMessage('Planlı tekrarların tamamlandı.');renderRecallCount();return;}recallCurrent=rows[0];$('recallPrompt').textContent=recallCurrent.prompt;$('recallAnswer').value='';$('recallAnswer').disabled=false;$('recallCheck').disabled=false;$('recallAnswer').focus();recallMessage('İngilizce karşılığı kendin yaz. Büyük/küçük harf ve sondaki noktalama işaretleri sonucu etkilemez.');}
  function checkRecall(){if(!recallCurrent)return;const typed=normalize($('recallAnswer').value),expected=normalize(recallCurrent.answer);if(!typed){recallMessage('Önce cevabını yaz.');return;}const correct=typed===expected;const prior=recallState.items[recallCurrent.id]||{reps:0,lapses:0};const now=Date.now();if(correct){const intervals=[1,3,7,14,30];const reps=Math.min((prior.reps||0)+1,intervals.length);recallState.items[recallCurrent.id]={reps,lapses:prior.lapses||0,last:now,due:now+intervals[reps-1]*86400000};recallMessage('Doğru: '+recallCurrent.answer+'. Sonraki tekrar '+intervals[reps-1]+' gün sonra.');}else{recallState.items[recallCurrent.id]={reps:0,lapses:(prior.lapses||0)+1,last:now,due:now+10*60*1000};recallMessage('Henüz oturmamış. Doğru cevap: '+recallCurrent.answer+'. Bu kart 10 dakika sonra yeniden gelecek.');}persistRecall();$('recallAnswer').disabled=true;$('recallCheck').disabled=true;$('recallNext').disabled=false;renderRecallCount();}
  function nextRecall(){startRecall();$('recallNext').disabled=true;}
  // Kelime kartları, fiil destesindeki aynı kelime yüzünden gizlenmez. İki deste ayrı çalışma hedefidir.
  function setup(){
   document.body.classList.add('card-style-standard');
   const f=$('tenseFilter'),q=$('cardSearch'),a=$('alphaFilter'),cat=$('categoryFilter'),wordSort=$('wordSortFilter'),lv=$('dailyLevelFilter'),pc=$('phraseCategoryFilter'),sc=$('structureCategoryFilter'),pn=$('pronounTypeFilter');
   const wordMainCategory=$('wordMainCategoryFilter'),wordLevel=$('wordLevelFilter'),wordTopic=$('wordTopicFilter'),verbGroup=$('verbGroupFilter');
   const sentenceTopicSelect=$('sentenceTopicFilter');
   f.innerHTML='<option value="all">Tüm zamanlar</option>';names.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;f.appendChild(o)});
   f.style.display=deck==='tenses'?'block':'none';
   lv.style.display='none';lv.value='all';pc.style.display=deck==='phrases'?'block':'none';
   sc.style.display=deck==='structures'?'block':'none';
   pn.style.display=deck==='pronouns'?'block':'none';
   const phraseCategories=['Sohbet ve Günlük İletişim','Rica ve Nezaket','Anlama ve İletişim','Fikirler ve Tepkiler','Planlar ve Zaman','Seyahat ve Günlük İhtiyaçlar','Bağlaçlar ve Bağlayıcı Yapılar','Sabit İfadeler ve Edat Kalıpları'];
   lv.innerHTML='<option value="all">Tüm seviyeler</option>';
   [...new Set(dailyPhraseCards.map(c=>c.level).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en')).forEach(level=>{const o=document.createElement('option');o.value=level;o.textContent=level;lv.appendChild(o)});
   pc.innerHTML='<option value="all">Tüm başlıklar</option>';
   phraseCategories.forEach(category=>{const o=document.createElement('option');o.value=category;o.textContent=category;pc.appendChild(o)});
   sc.innerHTML='<option value="all">Tüm yapı türleri</option>';
   [...new Set(structureCards.map(c=>c.structureCategory).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')).forEach(category=>{const o=document.createElement('option');o.value=category;o.textContent=category;sc.appendChild(o)});
   pn.innerHTML='<option value="all">Tüm zamir türleri</option>';
   [...new Set(pronounCards.map(c=>c.pronounType).filter(Boolean))].forEach(category=>{const o=document.createElement('option');o.value=category;o.textContent=category;pn.appendChild(o)});
   cat.style.display=deck==='words'?'block':'none';q.style.display=deck==='words'?'block':'none';a.style.display=deck==='words'?'block':'none';wordSort.style.display=deck==='words'?'block':'none';wordSort.value='priority';
   [wordMainCategory,wordLevel,wordTopic].forEach(el=>{if(el)el.style.display=deck==='words'?'block':'none'});
   if(wordLevel){wordLevel.innerHTML='<option value="all">Tüm seviyeler</option><option value="A1-A2">A1–A2</option><option value="B1-B2">B1–B2</option>';wordLevel.value='all';}
   if(wordTopic){
    wordTopic.innerHTML='<option value="all">Tüm konu başlıkları</option>';
    const topicGroups=[
     {label:'Grup A · Temel seviye odaklı',topics:["Aile, İnsan ve İlişkiler","Ev, Eşyalar ve Günlük Rutinler","Yiyecek, İçecek ve Mutfak","Kıyafetler ve Dış Görünüş","Zaman, Sayılar ve Ölçüler","Hava Durumu ve Mevsimler","Şehir, Mekanlar ve Yönler"]},
     {label:'Grup B · Her iki seviyeye uygun',topics:["Vücut ve Sağlık","Seyahat ve Ulaşım","Alışveriş ve Para","Eğitim ve Okul","İş Hayatı ve Meslekler","Hobiler, Spor ve Sanat","Duygular ve Karakter"]},
     {label:'Grup C · Orta seviye soyut konular',topics:["Doğa ve Çevre Sorunları","Bilim, Teknoloji ve Medya","Toplum, Hukuk ve Siyaset","Soyut Kavramlar ve Bağlaçlar"]}
    ];
    topicGroups.forEach(group=>{const optgroup=document.createElement('optgroup');optgroup.label=group.label;group.topics.forEach(topic=>{const o=document.createElement('option');o.value=topic;o.textContent=topic;optgroup.appendChild(o)});wordTopic.appendChild(optgroup)});
    const other=document.createElement('option');other.value='Diğer / Konu denetimi';other.textContent='Diğer / Konu denetimi';wordTopic.appendChild(other);
    wordTopic.value='all';
   }
   if(verbGroup){
    verbGroup.innerHTML='<option value="all">Tüm fiil alt grupları</option>';
    Object.keys({"Temel Hareket ve Fiziksel Eylemler":"run walk move carry push pull break fix repair lift drop throw catch climb jump kick hit hold shake turn bend stretch drag cut open close touch grab throw drive ride swim fly dance","Günlük Yaşam ve Rutin Fiilleri":"wake sleep get up wash clean cook bake eat drink shop pay buy sell wear dress shower brush shave work study travel commute rest relax","Zihinsel Süreç ve İletişim Fiilleri":"think know believe understand remember forget imagine decide choose learn explain describe ask answer tell say speak talk listen hear discuss argue agree disagree suggest recommend promise refuse reject admit apologize persuade","Durum ve Değişim Fiilleri":"be become seem stay remain grow increase decrease reduce rise fall change improve develop continue maintain last disappear appear exist happen occur depend include contain consist result cause affect allow prevent transform"}).forEach(group=>{const o=document.createElement('option');o.value=group;o.textContent=group;verbGroup.appendChild(o)});
    verbGroup.value='all';
   }
   const categoryLabels={noun:'İsimler',adjective:'Sıfatlar',adverb:'Zarflar',verb:'Fiiller',phrasal:'Phrasal verbs',pronoun:'Zamirler',preposition:'Edatlar',conjunction:'Bağlaçlar',interjection:'Ünlemler',other:'Diğer kelimeler'};
   const availableCategories=new Set(decks.words.map(card=>card.category).filter(Boolean));
   if(wordMainCategory){
    wordMainCategory.innerHTML='<option value="all">Tüm kelimeler</option><option value="nouns-adjectives-adverbs">İsimler, Sıfatlar ve Zarflar</option><option value="verbs">Fiiller</option><option value="function">Zamirler ve Diğer Görevler</option>';
    wordMainCategory.value='all';
   }
   function refreshWordSubfilters(){
    const main=wordMainCategory?wordMainCategory.value:'all';
    const order=main==='nouns-adjectives-adverbs'?['noun','adjective','adverb']:main==='function'?['pronoun','preposition','conjunction','interjection','other']:['noun','adjective','adverb','verb','phrasal','pronoun','preposition','conjunction','interjection','other'];
    const previous=cat.value;
    cat.innerHTML='<option value="all">Tüm kelime türleri</option>';
    order.filter(key=>availableCategories.has(key)).forEach(key=>{
     const option=document.createElement('option');option.value=key;option.textContent=categoryLabels[key]||key;cat.appendChild(option);
    });
    cat.value=order.includes(previous)?previous:'all';
    cat.style.display=deck==='words'&&main!=='verbs'?'block':'none';
    if(verbGroup)verbGroup.style.display=deck==='words'&&main==='verbs'?'block':'none';
   }
   refreshWordSubfilters();
   if(wordMainCategory&&!wordMainCategory.dataset.listenerBound){
    wordMainCategory.addEventListener('change',()=>{
     refreshWordSubfilters();
     if(verbGroup)verbGroup.value='all';
     idx=null;render();
    });
    wordMainCategory.dataset.listenerBound='true';
   }
   sentenceTopicSelect.style.display=deck==='sentences'?'block':'none';sentenceTopicSelect.innerHTML='<option value="all">Tüm konular</option>';sentenceTopics.forEach(topic=>{const o=document.createElement('option');o.value=topic;o.textContent=topic;sentenceTopicSelect.appendChild(o)});sentenceTopicSelect.value='all';
   $('sentenceSearch').style.display=deck==='sentences'?'block':'none';$('sentenceSearch').value='';
   q.value='';cat.value='all';a.innerHTML='<option value="all">Tüm harfler (A–Z)</option>';
   const letters=[...new Set(decks.words.map(c=>norm((c.front||'').trim()).charAt(0).toUpperCase()).filter(ch=>/^[A-Z]$/.test(ch)))].sort();
   letters.forEach(ch=>{const o=document.createElement('option');o.value=ch;o.textContent=ch;a.appendChild(o)});
   a.value='all';lv.value='all';pc.value='all';sc.value='all';pn.value='all';if(wordLevel)wordLevel.value='all';if(wordTopic)wordTopic.value='all';if(verbGroup)verbGroup.value='all';
  }
  
  function renderPronounLesson(){
   const panel=$('pronounLesson');
   const reference=$('pronounReference');
   if(deck!=='pronouns'){panel.style.display='none';panel.innerHTML='';reference.style.display='none';return;}
   panel.style.display='block';reference.style.display='block';
   const selected=$('pronounTypeFilter').value;
   reference.querySelectorAll('[data-pronoun-group]').forEach(group=>{
    group.style.display=(selected==='all'||group.dataset.pronounGroup===selected)?'block':'none';
   });
   $('pronounReferenceTitle').textContent=selected==='all'?'Beş Zamir Grubu':selected;
   const lessons=Array.isArray(window.PRONOUN_LESSONS)?window.PRONOUN_LESSONS:[];
   const lesson=lessons.find(x=>x.name===selected);
   panel.replaceChildren();
   const heading=document.createElement('h2');
   heading.textContent=lesson?lesson.name:'Zamirler ve Belirleyiciler';
   panel.appendChild(heading);
   const add=(title,value,cls='')=>{
    const h=document.createElement('h3');h.textContent=title;panel.appendChild(h);
    const p=document.createElement('p');p.textContent=value;p.className=cls;panel.appendChild(p);
   };
   if(!lesson){
    add('Bu bölüm nasıl çalışılır?','Yukarıdaki tür filtresinden bir zamir grubu seç. Seçtiğin gruba ait konu anlatımı, cümle kalıpları, örnekler ve sık yapılan hatalar burada gösterilir.');
    add('Beş ana grup','Özne zamirleri: işi yapan kişi veya varlık.\nNesne zamirleri: fiilden/edattan etkilenen kişi veya varlık.\nİyelik sıfatları: ardından isim gelir.\nİyelik zamirleri: ismin yerine tek başına geçer.\nDönüşlülük zamirleri: özne ve nesne aynı kişidir.');
    add('Önemli ayrım','my book → mine; I saw him → he saw me; I did it myself → myself vurgu veya dönüşlülük bildirir. Her grupta zamirin cümledeki görevine dikkat et.');
    add('Çalışma sırası','Özne → Nesne → İyelik sıfatları → İyelik zamirleri → Dönüşlülük zamirleri. Her grupta önce anlatımı oku, ardından kartları örneklerle pekiştir.','lesson-tip');
    return;
   }
   add('Ne zaman ve neden kullanılır?',lesson.usage);
   add('Kullanım kalıbı',lesson.forms,'lesson-forms');
   add('Örnek cümleler',lesson.examples);
   add('Dikkat edilmesi gerekenler',lesson.note,'lesson-note');
   add('Karıştırılan yapılarla farkı',lesson.contrast,'lesson-contrast');
  }

  function renderTenseLesson(){
   const panel=$('tenseLesson');
   if(deck!=='tenses'){panel.style.display='none';panel.innerHTML='';return;}
   panel.style.display='block';
   const selected=$('tenseFilter').value;
   const lessons=Array.isArray(window.TENSE_LESSONS)?window.TENSE_LESSONS:[];
   const lesson=lessons.find(x=>x.name===selected);
   if(!lesson){
    panel.innerHTML='<h2>13 Zaman ve Gelecek Yapıları</h2><p>Önce yukarıdaki listeden bir zaman seç. Her derste kullanım amacı, olumlu-olumsuz-soru formülü, zaman ifadeleri, örnekler ve sık karıştırılan yapılar yer alır.</p><p class="lesson-tip">Önerilen sıra: Simple Present → Present Continuous → Simple Past → Present Perfect → gelecek yapıları → perfect continuous yapılar.</p>';
    return;
   }
   const heading=document.createElement('h2');heading.textContent=lesson.name+' · '+(tr[lesson.name]||'');panel.replaceChildren(heading);
   const add=(title,value,cls='')=>{const h=document.createElement('h3');h.textContent=title;panel.appendChild(h);const p=document.createElement('p');p.textContent=value;p.className=cls;panel.appendChild(p)};
   add('Ne zaman kullanılır?',lesson.usage);
   add('Cümle formülleri',lesson.forms);
   add('Sık kullanılan zaman ifadeleri',lesson.markers);
   add('Örnekler',lesson.examples);
   add('Dikkat edilmesi gereken nokta',lesson.note,'lesson-note');
   add('Karıştırılan zamanla farkı',lesson.contrast,'lesson-contrast');
  }
  // Cümle konuları: İngilizce sözcük sınırları ve Türkçe sözcük token'ları ayrı taranır.
  const sentenceTopics=['Havaalanı ve Uçuş','Konaklama ve Otel','Restoran ve Yiyecek','Ulaşım ve Yol Tarifi','Alışveriş ve Ödeme','İş ve Eğitim','Sağlık ve Acil Durum','Ev ve Aile','Seyahat ve Gezi','Dil Öğrenimi','Zaman ve Planlama','Günlük İletişim'];
  function sentenceTopic(card){
   const s=[card.front,card.meaning,card.example,card.translation].join(' ');
   const tr=s.toLocaleLowerCase('tr');
   const tokens=new Set(tr.match(/[a-zçğıöşü]+/g)||[]);
   const hasTr=(...terms)=>terms.some(term=>term.includes(' ')?tr.includes(term):tokens.has(term));
   if(/\b(flight|airport|boarding|luggage|baggage|passport|passport control|security|gate|terminal|check-in|check in|departure|arrival|delayed|airline|plane|customs)\b/i.test(s)||hasTr('uçuş','havaalanı','havalimanı','pasaport','bagaj','uçak','gümrük'))return 'Havaalanı ve Uçuş';
      if(/\b(restaurant|menu|bill|dish|meal|breakfast|lunch|dinner|coffee|tea|food|drink|table|waiter|order|dessert|allergic|nuts|tip|pay separately|split the bill)\b/i.test(s)||hasTr('restoran','menü','hesap','yemek','kahvaltı','öğle','akşam','kahve','çay','masa','garson','sipariş','tatlı','alerji','bahşiş'))return 'Restoran ve Yiyecek';
   if(/\b(hotel|room|reception|reservation|booking|booked|check-out|check-in|key card|accommodation|guest|single room|double room|breakfast included)\b/i.test(s)||hasTr('otel','konaklama','resepsiyon','rezervasyon','oda'))return 'Konaklama ve Otel';
      if(/\b(work|office|job|manager|meeting|file|email|task|project|colleague|school|lesson|teacher|student|homework|course|study|exam|university)\b/i.test(s)||hasTr('iş','ofis','müdür','toplantı','dosya','görev','proje','okul','ders','öğretmen','öğrenci','ödev','kurs','sınav','üniversite'))return 'İş ve Eğitim';
   if(/\b(train|station|bus|taxi|underground|platform|street|road|turn left|turn right|straight|directions|map|walk|drive|ticket|stop|city centre|museum|nearby|distance)\b/i.test(s)||hasTr('tren','istasyon','otobüs','taksi','metro','peron','sokak','cadde','yol','bilet','durak','müze','yakın'))return 'Ulaşım ve Yol Tarifi';
   if(/\b(shop|shopping|buy|purchase|price|cost|cash|card|refund|receipt|discount|size|exchange|supermarket|groceries|pharmacy|wallet|jacket|scarf|expensive)\b/i.test(s)||hasTr('alışveriş','satın','fiyat','nakit','kart','iade','fiş','indirim','beden','değişim','market','eczane','cüzdan','ceket','pahalı'))return 'Alışveriş ve Ödeme';
   if(/\b(doctor|hospital|medicine|pain|ill|sick|emergency|pharmacy|allergy|allergic|injury|ambulance)\b/i.test(s)||hasTr('doktor','hastane','ilaç','ağrı','hasta','acil','alerji','yaralanma','ambulans'))return 'Sağlık ve Acil Durum';
   if(/\b(home|house|family|mother|father|parent|child|children|son|daughter|wife|husband|kitchen|bedroom|clean|cook|wake up|shower|garden)\b/i.test(s)||hasTr('ev','aile','anne','baba','ebeveyn','çocuk','oğul','kızım','eşim','mutfak','temizle','uyan','duş','bahçe'))return 'Ev ve Aile';
   if(/\b(journey|trip|travel|holiday|suitcase|packed|packing|photos|photo|sightseeing|visit this place|cinema|birthday party)\b/i.test(s)||hasTr('yolculuk','seyahat','gezi','tatil','bavul','valiz','fotoğraf','ziyaret'))return 'Seyahat ve Gezi';
   if(/\b(pronunciation|pronounce|grammar|word|phrase|sentence|english|turkish|exercise|lesson|meaning|vocabulary)\b/i.test(s)||hasTr('telaffuz','okunuş','dilbilgisi','kelime','kalıp','cümle','ingilizce','türkçe','alıştırma','anlam'))return 'Dil Öğrenimi';
   if(/\b(time|today|tomorrow|yesterday|tonight|weekend|schedule|plan|later|soon|early|late|appointment|on time|minute|hour|date|weather|calendar)\b/i.test(s)||hasTr('saat','bugün','yarın','dün','hafta','program','plan','sonra','yakında','erken','geç','randevu','zaman','dakika','tarih','hava','takvim'))return 'Zaman ve Planlama';
   return 'Günlük İletişim';
  }
  const wordDisplayRank=new Map((window.WORD_DISPLAY_PRIORITY||[]).map((word,i)=>[normalize(word),i]));
  // Aynı İngilizce ifadeyi tek kartta göster; kaynak dizinlerini değiştirmeden ilerleme kayıtlarını koru.
  function uniqueFrontRows(rows){
   const seen=new Set();
   return rows.filter(({c})=>{const key=norm(c.front);if(!key||seen.has(key))return false;seen.add(key);return true;});
  }
  function visibleCards(){
   const base=decks[deck];
   if(deck==='words'){
    const q=norm($('cardSearch').value.trim()).replace(/[’']/g,''),letter=$('alphaFilter').value,category=$('categoryFilter').value;
    const rows=base.map((c,i)=>({c,i})).filter(x=>{
     const key=norm(x.c.front);
     const searchable=norm([x.c.front,x.c.meaning,x.c.example,x.c.translation].filter(Boolean).join(' ')).replace(/[’']/g,'');
     const level=$('wordLevelFilter')?.value||'all',topic=$('wordTopicFilter')?.value||'all',verbGroupValue=$('verbGroupFilter')?.value||'all',mainGroup=$('wordMainCategoryFilter')?.value||'all';
     const cardPos=Array.isArray(x.c.oxfordPartsOfSpeech)&&x.c.oxfordPartsOfSpeech.length?x.c.oxfordPartsOfSpeech:[x.c.category].filter(Boolean);
     const senseLevels=Array.isArray(x.c.oxfordSenseLevels)&&x.c.oxfordSenseLevels.length?x.c.oxfordSenseLevels.map(s=>s.level):[x.c.oxfordLevel||x.c.level].filter(Boolean);
     const levelMatch=level==='all'||(level==='A1-A2'?senseLevels.some(v=>['A1','A2'].includes(String(v).toUpperCase())):senseLevels.some(v=>['B1','B2'].includes(String(v).toUpperCase())));
     const verbLike=cardPos.includes('verb')||x.c.category==='phrasal';
     const coreLike=cardPos.some(p=>['noun','adjective','adverb'].includes(p));
     const mainMatch=mainGroup==='all'||(mainGroup==='nouns-adjectives-adverbs'&&coreLike)||(mainGroup==='verbs'&&verbLike)||(mainGroup==='function'&&!coreLike&&!verbLike);
     const categoryMatch=mainGroup==='verbs'||category==='all'||cardPos.includes(category)||x.c.category===category;
     const verbGroupMatch=mainGroup!=='verbs'||verbGroupValue==='all'||(verbLike&&x.c.verbSubcategory===verbGroupValue);
     return (!q||searchable.includes(q))&&(letter==='all'||key.charAt(0).toUpperCase()===letter)&&mainMatch&&categoryMatch&&levelMatch&&(topic==='all'||x.c.topic===topic)&&verbGroupMatch;
    });
    const uniqueRows=uniqueFrontRows(rows);
    if($('wordSortFilter').value==='alphabetical')uniqueRows.sort((a,b)=>a.c.front.localeCompare(b.c.front,'en')||a.i-b.i);
    else uniqueRows.sort((a,b)=>{
     const af=Number.isFinite(a.c.subtlexCount)?a.c.subtlexCount:-1,bf=Number.isFinite(b.c.subtlexCount)?b.c.subtlexCount:-1;
     if(af!==bf)return bf-af;
     const ac=Number.isFinite(a.c.subtlexCDcount)?a.c.subtlexCDcount:-1,bc=Number.isFinite(b.c.subtlexCDcount)?b.c.subtlexCDcount:-1;
     if(ac!==bc)return bc-ac;
     return (wordDisplayRank.get(norm(a.c.front))??Number.MAX_SAFE_INTEGER)-(wordDisplayRank.get(norm(b.c.front))??Number.MAX_SAFE_INTEGER)||a.i-b.i;
    });
    return uniqueRows.map(x=>x.i);
   }
   if(deck==='phrases'){
    const category=$('phraseCategoryFilter').value,level=$('dailyLevelFilter').value;
    const rows=base.map((c,i)=>({c,i})).filter(x=>(category==='all'||x.c.category===category)&&(level==='all'||x.c.level===level))
     .sort((a,b)=>window.LEXIS_SHARED_DB.levelRank(a.c.level)-window.LEXIS_SHARED_DB.levelRank(b.c.level)||a.i-b.i);
    return uniqueFrontRows(rows).map(x=>x.i);
   }
   if(deck==='structures'){
    const category=$('structureCategoryFilter').value;
    return base.map((c,i)=>({c,i})).filter(x=>category==='all'||x.c.structureCategory===category)
     .sort((a,b)=>window.LEXIS_SHARED_DB.levelRank(a.c.level)-window.LEXIS_SHARED_DB.levelRank(b.c.level)||a.i-b.i)
     .map(x=>x.i);
   }
   if(deck==='pronouns'){
    const type=$('pronounTypeFilter').value;
    return base.map((c,i)=>({c,i})).filter(x=>type==='all'||x.c.pronounType===type).map(x=>x.i);
   }
   if(deck==='tenses'){const selected=$('tenseFilter').value;return base.map((c,i)=>({c,i})).filter(x=>selected==='all'||(x.c.meaning||'').split(' — ')[0]===selected).map(x=>x.i);}
   if(deck==='sentences'){
    const q=norm($('sentenceSearch').value.trim()),topic=$('sentenceTopicFilter').value;
    const rows=base.map((c,i)=>({c,i})).filter(x=>(topic==='all'||sentenceTopic(x.c)===topic)&&(!q||norm([x.c.front,x.c.meaning,x.c.example,x.c.translation].join(' ')).includes(q)))
     .sort((a,b)=>window.LEXIS_SHARED_DB.levelRank(a.c.level)-window.LEXIS_SHARED_DB.levelRank(b.c.level)||a.i-b.i);
    return uniqueFrontRows(rows).map(x=>x.i);
   }
   return base.map((_,i)=>i);
  }
  function render(){const base=decks[deck];renderTenseLesson();renderPronounLesson();visible=visibleCards();const picker=$('picker');picker.innerHTML='';visible.forEach(n=>{const o=document.createElement('option');o.value=String(n);o.textContent=(visible.indexOf(n)+1)+'. '+base[n].front;picker.appendChild(o)});picker.style.display=(deck!=='words'||$('cardSearch').value.trim()||$('alphaFilter').value!=='all')?'block':'none';if(!visible.length){$('front').textContent='Bu filtrede kart bulunamadı';$('meaning').textContent='';$('example').textContent='';$('translation').textContent='';$('counter').textContent='0 / 0';$('learned').textContent='Öğrenilen: 0';$('progress').style.width='0';$('inner').classList.remove('flip');return}if(!visible.includes(idx))idx=visible[0];const pos=visible.indexOf(idx),c=base[idx],p=progress(),done=p[deck],learned=visible.filter(n=>done.includes(n)).length,isSentence=deck==='sentences',isPhrase=deck==='phrases',isCover=false;picker.value=String(idx);$('coverTitle').textContent=isCover?(c.meaning||'').split(' — ')[0]:'';$('coverTitle').style.display=isCover?'block':'none';$('coverTurkish').textContent=isCover?(tr[(c.meaning||'').split(' — ')[0]]||''):'';$('coverTurkish').style.display=isCover?'block':'none';$('front').textContent=c.front;$('audio').textContent=isCover?'🔊 Cümleyi dinle':'🔊 Dinle';$('backTitle').textContent='';let backMeaning=c.meaning||'';if(deck==='tenses')backMeaning=backMeaning.replace(/^(?:Simple Present|Present Continuous|Simple Past|Past Continuous|Present Perfect|Present Perfect Continuous|Past Perfect|Past Perfect Continuous|Future Simple \(will\)|Be going to|Future Continuous|Future Perfect|Future Perfect Continuous)\s*—\s*/,'');$('meaning').textContent=backMeaning;$('meaning').style.display=backMeaning?'block':'none';const exampleText=String(c.example||'').trim()||(/[.!?]/.test(c.front)?c.front:'');const translationText=String(c.translation||'').trim()||(/[.!?]/.test(c.front)?(c.meaning||''):'');$('example').textContent=exampleText;$('example').style.display=exampleText?'block':'none';const repeatedExample=(isSentence||isPhrase||deck==='tenses')&&norm(exampleText)===norm(c.front);$('exampleAudio').textContent=repeatedExample?'🔊 Cümleyi dinle':'🔊 Örneği dinle';$('translation').textContent=translationText;$('translation').style.display=translationText?'block':'none';$('counter').textContent=(pos+1)+' / '+(visible.length).toLocaleString('tr-TR');$('learned').textContent='Öğrenilen: '+learned;$('progress').style.width=(learned/visible.length*100)+'%';$('inner').classList.remove('flip');$('note').textContent=({words:'Kelimeler ve fiiller',pronouns:'Zamirler ve belirleyiciler',structures:'Cümle kurma yapıları',tenses:'Zamanlar ve gelecek yapıları',phrases:'Günlük ifadeler ve kalıplar',sentences:'Günlük hayatta kullanılan tam cümleler'}[deck]||'Çalışma destesi')+' · '+visible.length.toLocaleString('tr-TR')+' kart. İlerleme bu cihazda saklanır.'}
  function move(step){if(!visible.length)return;let p=visible.indexOf(idx);if(p<0)p=0;idx=visible[(p+step+visible.length)%visible.length];render()}
  function chooseEnglishVoice(){return window.LINGUA_SPEECH?window.LINGUA_SPEECH.americanVoice():null}let cardSpeechRun=0,activeCardSpeechButton=null;function stopCardSpeech(){cardSpeechRun++;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else if('speechSynthesis'in window)window.speechSynthesis.cancel();if(activeCardSpeechButton){activeCardSpeechButton.textContent=activeCardSpeechButton.dataset.idleLabel||'🔊 Dinle';activeCardSpeechButton=null;}}function say(text,button){if(!('speechSynthesis'in window))return;if(activeCardSpeechButton===button){stopCardSpeech();return;}stopCardSpeech();const run=++cardSpeechRun;const idle=button.dataset.idleLabel||button.textContent;button.dataset.idleLabel=idle;activeCardSpeechButton=button;button.textContent='Durdur';const parts=text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[text];let i=0;function next(){if(run!==cardSpeechRun||i>=parts.length)return;const part=parts[i++].trim();if(!part){next();return;}const u=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(part,{rate:.94}):new SpeechSynthesisUtterance(part);u.lang='en-US';u.rate=.94;u.pitch=1;u.onend=()=>{if(run===cardSpeechRun){if(i<parts.length)setTimeout(next,650);else{button.textContent=idle;activeCardSpeechButton=null;}}};u.onerror=()=>{if(run===cardSpeechRun){button.textContent=idle;activeCardSpeechButton=null;}};window.LINGUA_SPEECH?window.LINGUA_SPEECH.speak(u):window.speechSynthesis.speak(u)}next()}
  $('tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-deck]');if(!b)return;deck=b.dataset.deck;idx=null;document.querySelectorAll('#tabs button').forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});setup();render()});
  $('next').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();move(1)});$('prev').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();move(-1)});
  $('picker').addEventListener('change',()=>{idx=Number($('picker').value);render()});
  $('wordSortFilter').addEventListener('change',()=>{idx=null;render()});['wordLevelFilter','wordTopicFilter','verbGroupFilter'].forEach(id=>$(id).addEventListener('change',()=>{idx=null;render()}));$('tenseFilter').addEventListener('change',()=>{idx=null;render()});$('dailyLevelFilter').addEventListener('change',()=>{idx=null;render()});$('phraseCategoryFilter').addEventListener('change',()=>{idx=null;render()});$('structureCategoryFilter').addEventListener('change',()=>{idx=null;render()});$('pronounTypeFilter').addEventListener('change',()=>{idx=null;render()});$('categoryFilter').addEventListener('change',()=>{idx=null;render()});$('cardSearch').addEventListener('input',()=>{idx=null;render()});$('alphaFilter').addEventListener('change',()=>{idx=null;render()});$('sentenceTopicFilter').addEventListener('change',()=>{idx=null;render()});$('sentenceSearch').addEventListener('input',()=>{idx=null;render()});
  let suppressCardClickUntil=0;
  const cardSurface=$('card'),cardInner=$('inner');
  function flipCardFace(){
   const flipped=cardInner.classList.toggle('flip');
   cardSurface.setAttribute('aria-label',flipped?'Kartın arka yüzü. '+$('meaning').textContent+' '+$('example').textContent:'Kartın ön yüzü. '+$('front').textContent+'. Çevirmek için Enter veya Boşluk tuşuna bas.');
  }
  cardSurface.addEventListener('click',e=>{
   if(Date.now()<suppressCardClickUntil)return;
   if(e.target.closest('button,select,input,a'))return;
   flipCardFace();
  });
  cardSurface.addEventListener('keydown',e=>{
   if(e.target!==cardSurface||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();flipCardFace();}
  });
  $('audio').addEventListener('click',e=>{e.stopPropagation();say($('front').textContent,e.currentTarget)});
  $('exampleAudio').addEventListener('click',e=>{e.stopPropagation();say($('example').style.display==='none'?$('front').textContent:$('example').textContent,e.currentTarget)});
  function mark(known){const p=progress();if(known&&!p[deck].includes(idx))p[deck].push(idx);if(!known)p[deck]=p[deck].filter(n=>n!==idx);save(p);move(1)}
  $('know').addEventListener('click',()=>mark(true));$('miss').addEventListener('click',()=>mark(false));
  let startX=null,startY=null;
  $('card').addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY},{passive:true});
  $('card').addEventListener('touchend',e=>{
   if(startX===null||startY===null)return;
   const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
   startX=null;startY=null;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)){suppressCardClickUntil=Date.now()+500;move(dx<0?1:-1)}
  },{passive:true});
  renderRecallCount();const recallStart=$('recallStart'),recallCheckButton=$('recallCheck'),recallNextButton=$('recallNext');if(recallStart)recallStart.addEventListener('click',startRecall);if(recallCheckButton)recallCheckButton.addEventListener('click',checkRecall);if(recallNextButton)recallNextButton.addEventListener('click',nextRecall);if($('recallAnswer'))$('recallAnswer').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('recallCheck').disabled)checkRecall();});
  try {
   setup();
   render();
  } catch(error) {
   const note=document.getElementById('note');
   if(note) note.textContent='LEXIS açılış hatası: '+(error&&error.message?error.message:String(error));
   console.error('LEXIS startup error',error);
  }
  window.addEventListener('error',event=>{
   const note=document.getElementById('note');
   if(note) note.textContent='LEXIS JavaScript hatası: '+(event.message||'Bilinmeyen hata');
  });
  if('serviceWorker' in navigator){navigator.serviceWorker.register('../sw.js').catch(()=>{});}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
