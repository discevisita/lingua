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
  decks.sentences=originalSentences.filter(c=>!tenseNames.includes((c.meaning||'').split(' — ')[0])&&!phraseIndexByFront.has(normalize(c.front))&&(!window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches||/\s/.test(String(c.front||'').trim())));
  const sentenceIndexByFront=new Map(decks.sentences.map((c,i)=>[normalize(c.front),i]));
  const tenseIndexByFront=new Map(decks.tenses.map((c,i)=>[normalize(c.front),i]));
  // US spelling: favorite. Keep American English lexical conventions.
  function categoryOf(card,source){
   const allowed=['noun','verb','adjective','adverb','preposition','phrasal','grammar','other'];
   if(allowed.includes(card.category))return card.category;
   return source==='verbs'?'verb':'unclassified';
  }
  const explicitWordCategories=new Map();
  [...originalWords,...originalVerbs,...spokenSupplement,...contextVocabulary].forEach(card=>{
   if(card&&card.category&&!explicitWordCategories.has(normalize(card.front)))explicitWordCategories.set(normalize(card.front),card.category);
  });
  const verbFronts=new Set(originalVerbs.map(card=>normalize(card.front)));
  combined.forEach(card=>{
   const key=normalize(card.front),explicit=explicitWordCategories.get(key);
   card.category=categoryOf({...card,category:explicit},verbFronts.has(key)?'verbs':'words',0);
  });
  // Bağlaç ve ünlem kartları ayrı filtre yerine Diğer kelimeler grubunda tutulur.
  combined.forEach(c=>{if(['conjunction','interjection'].includes(c.category))c.category='other';});
  const filterTaxonomy=window.LEXIS_FILTER_TAXONOMY||{};
  const makeMembershipIndex=groups=>{
   const index=new Map();
   Object.entries(groups||{}).forEach(([group,fronts])=>(fronts||[]).forEach(front=>{
    const key=normalize(front);
    if(index.has(key))throw new Error('Lexis filter taxonomy overlap: '+front);
    index.set(key,group);
   }));
   return index;
  };
  const wordGroupIndex=makeMembershipIndex(filterTaxonomy.wordGroups);
  const verbGroupIndex=makeMembershipIndex(filterTaxonomy.verbGroups);
  // Prefer reviewed shared metadata over heuristic POS guesses. This also fills verified
  // CEFR and SUBTLEX fields for cards that originated in older source collections.
  const reviewedFilterMetadata=window.LEXIS_FILTER_METADATA||{};
  combined.forEach(card=>{
   const metadata=reviewedFilterMetadata[normalize(card.front)];
   if(!metadata)return;
   if(metadata.category)card.category=metadata.category;
   if(metadata.level)card.level=metadata.level;
   if(Number.isFinite(metadata.frequencyCount)){
    card.frequencyCount=metadata.frequencyCount;
    card.frequencySource=metadata.frequencySource||'SUBTLEX-US';
   }
   if(metadata.verbGroup)card.verbGroup=metadata.verbGroup;
   if(metadata.semanticGroup)card.semanticGroup=metadata.semanticGroup;
   if(metadata.adjectiveGroup)card.adjectiveGroup=metadata.adjectiveGroup;
   if(metadata.adverbGroup)card.adverbGroup=metadata.adverbGroup;
   if(metadata.otherGroup)card.otherGroup=metadata.otherGroup;
  });
  phraseCards.forEach(card=>{const group=verbGroupIndex.get(normalize(card.front));if(group)card.verbGroup=group;});
  combined.forEach(card=>{
   const key=normalize(card.front);
   if(verbFronts.has(key))card.verbGroup=verbGroupIndex.get(key)||card.verbGroup||null;
   if(['noun','adjective','adverb'].includes(card.category)){
    card.wordGroup=wordGroupIndex.get(key)||null;
    card.wordBand=['A1','A2'].includes(card.level)?'A1-A2':['B1','B2'].includes(card.level)?'B1-B2':null;
   }
  });
  decks.words=combined;decks.verbs=[];
  // Sekme başlıkları gerçek çalışma destelerinin kart sayılarını gösterir.
  const deckTabLabels={words:'1. Kelimeler',pronouns:'2. Zamirler ve Belirleyiciler',structures:'3. Cümle Yapıları',tenses:'4. Zamanlar',phrases:'5. Günlük Konuşma Kalıpları',sentences:'6. En Çok Kullanılan Cümleler'};
  Object.entries(deckTabLabels).forEach(([key,label])=>{
   const button=$('tabs').querySelector('[data-deck="'+key+'"]');
   if(button)button.textContent=label+' ('+(decks[key]||[]).length.toLocaleString('tr-TR')+')';
  });
  let deck='words',idx=null,visible=[];
  let selectedSemanticGroups=new Set();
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
  function norm(s){return String(s||'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u0326\u0328-\u036f]/g,'').normalize('NFC')}
  // Search normalization deliberately preserves every Turkish letter (ı/i, c/ç, g/ğ, o/ö, s/ş, u/ü).
  // The general-purpose norm() remains unchanged for legacy IDs and frequency metadata.
  function searchNorm(s){return String(s||'').toLocaleLowerCase('tr').normalize('NFC')}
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
  function setup(){
   document.body.classList.add('card-style-standard');
   const f=$('tenseFilter'),q=$('cardSearch'),wordSearchPanel=$('wordSearchPanel'),lv=$('dailyLevelFilter'),pc=$('phraseCategoryFilter'),sc=$('structureCategoryFilter'),pn=$('pronounTypeFilter');
   const sentenceTopicSelect=$('sentenceTopicFilter');
   f.innerHTML='<option value="all">Tüm zamanlar</option>';names.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;f.appendChild(o)});
   f.style.display=deck==='tenses'?'block':'none';
   lv.style.display='none';lv.value='all';pc.style.display='none';$('phraseVerbSubgroupFilter').style.display='none';$('phraseVerbSubgroupFilter').value='all';$('phraseWorkspace').style.display=deck==='phrases'?'block':'none';$('phraseSearch').style.display=deck==='phrases'?'block':'none';$('phraseSearch').value='';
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
   wordSearchPanel.style.display=deck==='words'?'block':'none';q.style.display=deck==='words'?'block':'block';
   renderSemanticFilterGroups();
   const unresolved=combined.filter(c=>c.category==='unclassified').length;const nounUnassigned=combined.filter(c=>c.category==='noun'&&!c.semanticGroup).length;const verbUnassigned=combined.filter(c=>c.category==='verb'&&!c.verbGroup).length;const notes=[];if(unresolved)notes.push(unresolved+' kelimenin türü doğrulanmayı bekliyor');if(nounUnassigned)notes.push(nounUnassigned+' ismin alt grubu eksik');if(verbUnassigned)notes.push(verbUnassigned+' fiilin alt grubu eksik');$('semanticFilterAudit').textContent=notes.length?notes.join(' · ')+'. Tahminî atama yapılmaz.':'';
   $('semanticFilter').style.display=deck==='words'&&!window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches?'block':'none';
   sentenceTopicSelect.style.display=deck==='sentences'?'block':'none';sentenceTopicSelect.size=1;$('sentenceFilterPanel').style.display=deck==='sentences'?(window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches?'flex':'contents'):'none';sentenceTopicSelect.innerHTML='<option value="all">Tüm konular</option>';sentenceTopics.forEach(topic=>{const o=document.createElement('option');o.value=topic;o.textContent=topic;sentenceTopicSelect.appendChild(o)});sentenceTopicSelect.value='all';
   $('sentenceSearch').style.display=deck==='sentences'?'block':'none';$('sentenceSearch').value='';
   q.value='';lv.value='all';pc.value='all';sc.value='all';pn.value='all';if(deck!=='phrases'){selectedPhraseDomain='';selectedPhraseSubdomain='';}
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

  const semanticWordGroups=[
   'Family & Relationships','Home & Daily Routines','Food & Drink','Clothes & Appearance','Time, Numbers & Measurements','Weather & Seasons','Town, Places & Directions','Body & Health','Travel & Transport','Shopping & Money','Education','Work & Career','Hobbies, Sports & Arts','Feelings & Personality','Nature & Environment','Science, Tech & Media','Society, Law & Politics','Abstract Concepts & Linking Words','Other Nouns'
  ];
  const semanticRules=[
   ['Family & Relationships',/\b(family|relationship|mother|father|parent|child|son|daughter|brother|sister|husband|wife|partner|marriage|married|friend|relative|cousin|uncle|aunt|grandmother|grandfather|baby|kid|nephew|niece|neighbor|neighbour)\b|aile|anne|baba|ebeveyn|çocuk|oğul|kız|kardeş|eş|akraba|arkadaş|evlilik|komşu/i],
   ['Home & Daily Routines',/\b(home|house|room|kitchen|bathroom|bedroom|door|window|furniture|bed|table|chair|sofa|clean|tidy|cook|wash|wake|sleep|shower|bath|routine|housework|laundry|dish|garden|rent|apartment|flat)\b|ev|oda|mutfak|banyo|yatak|kapı|pencere|mobilya|temiz|yıka|uy[u]n|uyku|duş|çamaşır|bulaşık|bahçe|kira/i],
   ['Food & Drink',/\b(food|drink|meal|breakfast|lunch|dinner|snack|bread|rice|meat|fish|chicken|vegetable|fruit|apple|banana|milk|water|coffee|tea|juice|sugar|salt|cheese|egg|butter|oil|soup|salad|cake|dessert|hungry|thirsty|taste|recipe|restaurant|menu)\b|yemek|içecek|kahvaltı|öğle|akşam|ekmek|et|balık|tavuk|sebze|meyve|elma|muz|süt|su|kahve|çay|şeker|tuz|peynir|yumurta|tereyağı|çorba|salata|tatlı|açlık|susuz|lezzet|restoran|menü/i],
   ['Clothes & Appearance',/\b(clothes|clothing|shirt|t-shirt|trousers|pants|jeans|dress|skirt|coat|jacket|shoe|shoes|sock|hat|cap|scarf|glove|belt|wear|fashion|style|hair|beard|appearance|look|pretty|handsome|beautiful|ugly|tall|short|slim|thin|fat|weight|size|colour|color)\b|kıyafet|giysi|gömlek|pantolon|kot|elbise|etek|mont|ceket|ayakkabı|çorap|şapka|atkı|eldiven|kemer|saç|sakal|görünüş|güzel|yakışıklı|çirkin|uzun boylu|kısa|zayıf|şişman|beden|renk/i],
   ['Time, Numbers & Measurements',/\b(time|date|day|week|month|year|hour|minute|second|morning|afternoon|evening|night|today|tomorrow|yesterday|weekend|calendar|clock|number|amount|quantity|measurement|measure|length|height|weight|width|distance|temperature|degree|percent|half|quarter|twice|once|daily|weekly|monthly|annual|early|late|soon|recently|lately)\b|zaman|tarih|gün|hafta|ay|yıl|saat|dakika|saniye|sabah|öğleden sonra|akşam|gece|bugün|yarın|dün|takvim|sayı|miktar|ölçü|uzunluk|yükseklik|ağırlık|mesafe|sıcaklık|derece|yüzde|yarım|çeyrek|erken|geç|yakında/i],
   ['Weather & Seasons',/\b(weather|season|spring|summer|autumn|fall|winter|sun|sunny|cloud|cloudy|rain|rainy|snow|snowy|wind|windy|storm|stormy|fog|foggy|ice|icy|temperature|forecast|climate|hot|cold|warm|cool|freeze)\b|hava durumu|mevsim|ilkbahar|yaz|sonbahar|kış|güneş|bulut|yağmur|kar|rüzgar|fırtına|sis|buz|iklim|sıcak|soğuk|ılık|serin/i],
   ['Town, Places & Directions',/\b(town|city|village|street|road|avenue|square|building|shop|store|bank|post office|school|hospital|station|airport|park|museum|library|hotel|restaurant|church|bridge|market|supermarket|pharmacy|corner|address|map|direction|north|south|east|west|left|right|straight|near|far|opposite|behind|between|next to|across)\b|şehir|kasaba|köy|sokak|cadde|meydan|bina|dükkan|mağaza|banka|postane|okul|hastane|istasyon|havaalanı|park|müze|kütüphane|otel|kilise|köprü|market|eczane|köşe|adres|harita|yön|kuzey|güney|doğu|batı|sol|sağ|düz|yakın|uzak|karşı|arkasında|arasında|yanında/i],
   ['Body & Health',/\b(body|head|face|eye|ear|nose|mouth|tooth|teeth|neck|shoulder|arm|hand|finger|leg|foot|feet|back|stomach|heart|blood|skin|bone|muscle|health|healthy|ill|sick|pain|ache|fever|cold|cough|medicine|doctor|nurse|hospital|clinic|patient|disease|injury|exercise|tired|exhausted|sleepy)\b|vücut|baş|yüz|göz|kulak|burun|ağız|diş|boyun|omuz|kol|el|parmak|bacak|ayak|sırt|karın|kalp|kan|deri|kemik|kas|sağlık|hasta|ağrı|ateş|öksürük|ilaç|doktor|hemşire|klinik|hasta|hastalık|yaralanma|egzersiz|yorgun/i],
   ['Travel & Transport',/\b(travel|trip|journey|holiday|vacation|flight|plane|airplane|train|bus|taxi|car|vehicle|bicycle|bike|motorcycle|ship|boat|ferry|ticket|passport|visa|luggage|baggage|suitcase|platform|terminal|gate|departure|arrival|delay|route|traffic|drive|ride|fly|sail|tourist|tourism|destination|booking|reservation)\b|seyahat|gezi|tatil|uçuş|uçak|tren|otobüs|taksi|araba|araç|bisiklet|motosiklet|gemi|tekne|feribot|bilet|pasaport|vize|bagaj|valiz|peron|terminal|kapı|kalkış|varış|gecikme|rota|trafik|sürüş|turist|turizm|varış noktası|rezervasyon/i],
   ['Shopping & Money',/\b(money|cash|price|cost|cheap|expensive|pay|payment|bill|receipt|change|coin|note|bank|account|card|credit|debit|refund|discount|sale|shopping|shop|buy|sell|purchase|customer|cashier|wallet|purse|budget|salary|income|tax|fee|charge|afford|value|profit|loss|debt|loan|rent|market)\b|para|nakit|fiyat|maliyet|ucuz|pahalı|öde|ödeme|hesap|fiş|bozuk para|banknot|banka|hesap|kart|kredi|iade|indirim|satış|alışveriş|satın|sat|müşteri|kasiyer|cüzdan|bütçe|maaş|gelir|vergi|ücret|karşılamak|değer|kar|zarar|borç|kredi|kira|pazar/i],
   ['Education',/\b(education|school|university|college|student|teacher|class|classroom|lesson|course|study|learn|teach|exam|test|grade|degree|subject|homework|assignment|book|notebook|paper|knowledge|skill|training|lecture|research|science|language|grammar|vocabulary|pronunciation|scholarship|graduate)\b|eğitim|okul|üniversite|kolej|öğrenci|öğretmen|sınıf|ders|kurs|çalış|öğren|öğret|sınav|test|not|diploma|konu|ödev|kitap|defter|bilgi|beceri|eğitim|konferans|araştırma|bilim|dil|dilbilgisi|kelime|telaffuz|burs|mezun/i],
   ['Work & Career',/\b(work|job|career|office|business|company|corporation|employee|employer|boss|manager|colleague|staff|worker|profession|occupation|career|meeting|project|task|salary|wage|income|interview|hire|fire|resign|retire|promotion|department|industry|factory|customer|client|contract|deal|manufacturer|accountant|occupation|workplace|workshop)\b|iş|kariyer|ofis|şirket|çalışan|işveren|patron|müdür|meslektaş|personel|işçi|meslek|toplantı|proje|görev|maaş|ücret|gelir|mülakat|işe al|kov|istifa|emekli|terfi|departman|sanayi|fabrika|müşteri|sözleşme|anlaşma|üretici|muhasebeci|işyeri/i],
   ['Hobbies, Sports & Arts',/\b(hobby|sport|game|play|football|soccer|basketball|tennis|swim|run|dance|music|song|sing|singer|guitar|piano|instrument|art|artist|paint|painting|draw|drawing|photo|photograph|photography|movie|film|cinema|theatre|theater|actor|actress|show|concert|festival|museum|read|reading|write|writing|collect|collection|craft|hike|camp|camping|fishing|fishing|chess|exercise|gym)\b|hobi|spor|oyun|futbol|basketbol|tenis|yüz|dans|müzik|şarkı|şarkıcı|gitar|piyano|enstrüman|sanat|ressam|boya|çizim|fotoğraf|sinema|tiyatro|oyuncu|gösteri|konser|festival|oku|yaz|koleksiyon|el işi|doğa yürüyüşü|kamp|balıkçılık|satranç|spor salonu/i],
   ['Feelings & Personality',/\b(feeling|emotion|happy|sad|angry|upset|afraid|scared|nervous|anxious|worried|jealous|proud|shy|kind|kindness|friendly|rude|polite|honest|patient|impatient|brave|lazy|funny|serious|calm|quiet|confident|confidence|personality|mood|love|hate|fear|anger|anxiety|lonely|loneliness|excited|surprised|disappointed|embarrassed|curious|gentle|sensitive|stress|stressful)\b|duygu|his|mutlu|üzgün|kızgın|sinirli|kırgın|kork|endişe|kaygı|kıskanç|gurur|utangaç|nazik|kaba|kibar|dürüst|sabırlı|sabırsız|cesur|tembel|komik|ciddi|sakin|sessiz|özgüven|kişilik|ruh hali|sevgi|nefret|korku|öfke|yalnız|heyecan|şaşkın|hayal kırıklığı|mahcup|meraklı|stres/i],
   ['Nature & Environment',/\b(nature|environment|animal|plant|tree|flower|grass|forest|wood|mountain|hill|river|lake|sea|ocean|beach|island|field|farm|earth|world|sky|star|moon|sun|air|water|fire|land|soil|stone|rock|weather|climate|pollution|recycle|waste|energy|resource|wildlife|bird|dog|cat|horse|cow|sheep|insect|bee|fish|environmental|natural)\b|doğa|çevre|hayvan|bitki|ağaç|çiçek|çimen|orman|dağ|tepe|nehir|göl|deniz|okyanus|sahil|ada|tarla|çiftlik|dünya|gökyüzü|yıldız|ay|güneş|hava|su|ateş|toprak|taş|kaya|iklim|kirlilik|geri dönüşüm|atık|enerji|kaynak|yaban hayatı|kuş|köpek|kedi|at|inek|koyun|böcek|arı|balık|doğal/i],
   ['Science, Tech & Media',/\b(science|technology|tech|computer|internet|website|web|software|hardware|app|application|database|data|digital|device|machine|machinery|mechanism|system|network|phone|mobile|smartphone|screen|keyboard|mouse|file|program|programme|code|robot|AI|artificial intelligence|media|news|newspaper|magazine|radio|television|TV|program|channel|camera|video|photo|image|information|research|experiment|laboratory|lab|gene|gender|evolution|physics|chemistry|biology|math|mathematics)\b|bilim|teknoloji|bilgisayar|internet|web sitesi|yazılım|donanım|uygulama|veri tabanı|veri|dijital|cihaz|makine|mekanizma|sistem|ağ|telefon|mobil|ekran|klavye|fare|dosya|program|kod|robot|yapay zeka|medya|haber|gazete|dergi|radyo|televizyon|kamera|video|fotoğraf|görüntü|bilgi|araştırma|deney|laboratuvar|gen|evrim|fizik|kimya|biyoloji|matematik/i],
   ['Society, Law & Politics',/\b(society|social|law|legal|illegal|politics|political|government|state|country|nation|national|citizen|citizenship|democracy|democratic|election|vote|voter|president|minister|parliament|party|policy|police|court|judge|justice|crime|criminal|prison|jail|prisoner|lawyer|rights|freedom|refugee|immigrant|immigration|border|war|peace|army|military|protest|demonstration|reform|revolution|religion|culture|community|public|private|gender|race|equality|inequality|organization|institution|corporation|foundation|establishment)\b|toplum|sosyal|hukuk|yasal|yasadışı|siyaset|politik|hükümet|devlet|ülke|ulus|vatandaş|vatandaşlık|demokrasi|seçim|oy|başkan|bakan|parlamento|parti|politika|polis|mahkeme|yargıç|adalet|suç|hapishane|avukat|hak|özgürlük|mülteci|göçmen|göç|sınır|savaş|barış|ordu|askeri|protesto|gösteri|reform|devrim|din|kültür|topluluk|kamu|özel|cinsiyet|eşitlik|kurum|vakıf|kuruluş/i]
  ];
  const normalizeSemantic=s=>String(s||'').toLocaleLowerCase('en').replace(/[’']/g,"'").trim();
  const adjectiveGroups=['Appearance & Description','Feelings & Personality','Quality & Evaluation','Size, Amount & Degree','Age, Time & Condition','Other Adjectives'];
  const adverbGroups=['Time & Frequency','Manner','Degree & Intensity','Place & Direction','Comment & Probability','Other Adverbs'];
  const otherGroups=['Prepositions','Conjunctions & Linking Words','Interjections','Grammar & Function Words','Other Items'];
  const semanticGroupsByType={noun:semanticWordGroups,verb:['Physical Actions','Daily Life Verbs','Mental & Communication Verbs','State & Change Verbs','Other Verbs']};
  const conjunctionWords=new Set(['and','but','or','nor','if','because','although','while','when','where','as','than','unless','since','though','whether','yet','so']);
  const prepositionWords=new Set(['to','of','in','on','at','by','with','from','for','into','onto','upon','within','without','between','among','under','over','above','below','before','after','during','through','across','against','toward','towards','per','via','beside','beyond','around','behind','beneath','near','off','out']);
  const interjectionWords=new Set(['oh','hey','wow','oops','ouch','huh','yeah','yep','nope','ah','aha','well']);
  function semanticPOS(card){
   const metadata=reviewedFilterMetadata[normalizeSemantic(card.front)];
   const pos=metadata?.category||card.category;
   return pos==='phrasal'?'verb':pos;
  }
  function matchesSemanticType(card,type){
   const pos=semanticPOS(card);
   if(type==='all')return true;
   if(type==='other')return ['other','preposition','conjunction','interjection','grammar'].includes(pos);
   return pos===type;
  }
  function semanticGroupFor(card,type){
   const pos=semanticPOS(card);
   if(type==='verb')return card.verbGroup||classifyVerbGroup(card);
   if(type==='noun')return card.semanticGroup||'Other Nouns';
   if(type==='adjective')return card.adjectiveGroup||'Other Adjectives';
   if(type==='adverb')return card.adverbGroup||'Other Adverbs';
   if(type==='other')return card.otherGroup||(pos==='preposition'?'Prepositions':pos==='conjunction'?'Conjunctions & Linking Words':pos==='interjection'?'Interjections':pos==='grammar'?'Grammar & Function Words':'Other Items');
   return null;
  }
  let semanticGroupsExpanded=true;
  function renderSemanticFilterGroups(){
   const type=$('semanticFilterType').value,container=$('semanticFilterGroups'),toggle=$('semanticFilterGroupsToggle');
   if(!container)return;
   container.replaceChildren();
   const groups=semanticGroupsByType[type]||[];
   const available=groups.filter(group=>combined.some(card=>matchesSemanticType(card,type)&&semanticGroupFor(card,type)===group));
   available.forEach(group=>{
    const label=document.createElement('label');label.className='semantic-filter-group';
    const input=document.createElement('input');input.type='checkbox';input.value=group;input.checked=selectedSemanticGroups.has(group);
    const caption=document.createElement('span');caption.textContent=group;
    label.append(input,caption);container.appendChild(label);
   });
   if(type!=='all')semanticGroupsExpanded=true;
   const hasGroups=type!=='all'&&available.length>0;
   container.style.display=hasGroups&&semanticGroupsExpanded?'grid':'none';
   if(toggle){toggle.style.display=hasGroups?'inline-flex':'none';toggle.textContent=semanticGroupsExpanded?'Alt grupları gizle':'Alt grupları göster';toggle.setAttribute('aria-expanded',String(semanticGroupsExpanded));}
   const audit=$('semanticFilterAudit');
   if(audit&&type!=='all'&&!available.length)audit.textContent='Bu kelime türü için henüz alt grup bulunamadı.';
   else if(audit){const unresolved=combined.filter(card=>semanticPOS(card)==='unclassified').length;const nounUnassigned=combined.filter(card=>semanticPOS(card)==='noun'&&!card.semanticGroup).length;const verbUnassigned=combined.filter(card=>semanticPOS(card)==='verb'&&!card.verbGroup).length;const notes=[];if(unresolved)notes.push(unresolved+' kelimenin kelime türü doğrulanmayı bekliyor');if(nounUnassigned)notes.push(nounUnassigned+' ismin alt grubu doğrulanmayı bekliyor');if(verbUnassigned)notes.push(verbUnassigned+' fiilin alt grubu doğrulanmayı bekliyor');audit.textContent=notes.length?notes.join(' · ')+'. Bu kayıtlar tahminle sınıflandırılmaz.':'';}
  }
  const semanticVerbIndex=new Set([...originalVerbs.map(c=>normalizeSemantic(c.front)),...phraseCards.filter(c=>/^Tür:\s*(Phrasal verb|Fiil)/i.test(c.meaning||'')).map(c=>normalizeSemantic(c.front))]);
  function classifyVerbGroup(card){
   const text=normalizeSemantic(card.front);
   if(/(walk|run|jump|carry|push|pull|lift|throw|catch|hit|kick|cut|break|build|open|close|move|climb|swim|drive|ride|wear|wash|cook|eat|drink|take off|put on|pick up|drop off|turn on|turn off)/i.test(text))return 'Physical Actions';
   if(/(wake|sleep|work|study|clean|shop|buy|pay|travel|arrive|leave|book|reserve|order|cook|prepare|visit|wait|stay|rent|repair|fix|check in|check out|get ready|get dressed|have breakfast|do homework|make a reservation)/i.test(text))return 'Daily Life Verbs';
   if(/(think|know|believe|remember|forget|understand|learn|decide|mean|feel|hope|want|need|say|tell|ask|answer|speak|talk|listen|hear|explain|discuss|suggest|recommend|promise|apolog|argue|complain|inform|show|find out|figure out|point out|look for|look into)/i.test(text))return 'Mental & Communication Verbs';
   return 'Other Verbs';
  }
  const nonTargetFunctionWords=new Set(['a','an','the','i','you','he','she','it','we','they','me','him','her','us','them','my','your','his','its','our','their','mine','yours','ours','theirs','this','that','these','those','who','whom','whose','which','what','and','but','or','nor','if','because','although','while','when','where','as','than','to','of','in','on','at','by','with','from','for','into','onto','upon','within','without','between','among','under','over','above','below','before','after','during','through','across','against','toward','towards','per','via','can','could','may','might','must','shall','should','will','would','do','does','did','am','is','are','was','were','be','been','being']);
  function classifyPOS(card){
   const key=normalizeSemantic(card.front),metadata=reviewedFilterMetadata[key];
   if(['noun','adjective','adverb','verb','preposition','phrasal','grammar'].includes(metadata?.category))return metadata.category;
   if(conjunctionWords.has(key))return 'conjunction';
   if(prepositionWords.has(key))return 'preposition';
   if(interjectionWords.has(key))return 'interjection';
   if(metadata?.category==='other'||card.category==='other')return 'other';
   if(['noun','adjective','adverb','verb','preposition','phrasal','grammar'].includes(card.category))return card.category;
   if(semanticVerbIndex.has(key))return 'verb';
   if(nonTargetFunctionWords.has(key))return 'other';
   return 'unclassified';
  }
  combined.forEach(card=>{
   card.category=classifyPOS(card);
   if(card.category==='verb')card.verbGroup=card.verbGroup||verbGroupIndex.get(normalizeSemantic(card.front))||classifyVerbGroup(card);
   else if(card.category==='noun'){
    const hay=normalizeSemantic(card.front),rule=semanticRules.find(([,re])=>re.test(hay));
    card.semanticGroup=card.semanticGroup||(rule?rule[0]:null)||'Other Nouns';
   }else if(card.category==='adjective'){
    const hay=normalizeSemantic(card.front);
    card.adjectiveGroup=card.adjectiveGroup||(/\b(happy|sad|angry|afraid|worried|nervous|friendly|rude|polite|kind|honest|brave|shy|proud|jealous|lonely|excited|upset|calm|confident|anxious|scared|embarrassed|curious|disappointed)\b|duygu|mutlu|üzgün|kızgın|kork|endiş|nazik|kaba|dürüst|cesur|utangaç|gururlu|yalnız|heyecan|sakin|özgüven/i.test(hay)?'Feelings & Personality':
     /\b(big|small|large|little|huge|tiny|tall|short|long|wide|narrow|high|low|heavy|light|many|much|few|several|enough|numerous|considerable|slight)\b|büyük|küçük|uzun|kısa|geniş|dar|yüksek|alçak|ağır|hafif|çok|az|birkaç|yeterli/i.test(hay)?'Size, Amount & Degree':
     /\b(old|new|young|modern|ancient|recent|early|late|temporary|permanent|daily|annual|current|former|future|past)\b|eski|yeni|genç|modern|antik|yakın tarihli|geçici|kalıcı|güncel|önceki|gelecek/i.test(hay)?'Age, Time & Condition':
     /\b(beautiful|pretty|handsome|ugly|clean|dirty|bright|dark|red|blue|green|black|white|blond|curly|straight|fashionable|elegant|attractive)\b|güzel|yakışıklı|çirkin|temiz|kirli|parlak|koyu|kırmızı|mavi|yeşil|siyah|beyaz|sarışın|kıvırcık|düz|şık/i.test(hay)?'Appearance & Description':
     /\b(good|bad|great|excellent|poor|important|useful|useless|correct|wrong|true|false|possible|impossible|available|necessary|safe|dangerous|easy|difficult|simple|complex|common|special|appropriate|accurate|likely|unlikely)\b|iyi|kötü|harika|mükemmel|önemli|yararlı|doğru|yanlış|mümkün|imkânsız|gerekli|güvenli|tehlikeli|kolay|zor|basit|karmaşık|yaygın|özel|uygun/i.test(hay)?'Quality & Evaluation':'Other Adjectives' );
   }else if(card.category==='adverb'){
    const hay=normalizeSemantic(card.front+' '+(card.meaning||''));
    card.adverbGroup=card.adverbGroup||(/\b(now|then|today|tomorrow|yesterday|soon|later|early|late|already|still|yet|recently|lately|always|usually|often|sometimes|rarely|seldom|never|daily|weekly|monthly|annually|occasionally|frequently)\b|şimdi|sonra|bugün|yarın|dün|yakında|erken|geç|çoktan|hâlâ|henüz|son zamanlarda|daima|genellikle|sık sık|bazen|nadiren|asla/i.test(hay)?'Time & Frequency':
     /\b(quickly|slowly|carefully|easily|well|badly|quietly|loudly|clearly|safely|politely|happily|sadly|angrily|hard|fast|together|alone)\b|hızlıca|yavaşça|dikkatlice|kolayca|iyi|kötü|sessizce|yüksek sesle|açıkça|güvenle|nazikçe|birlikte|yalnız/i.test(hay)?'Manner':
     /\b(very|too|quite|rather|almost|nearly|enough|extremely|highly|completely|totally|absolutely|fairly|pretty|so|such)\b|çok|fazla|oldukça|neredeyse|yeterince|son derece|tamamen|kesinlikle|epey/i.test(hay)?'Degree & Intensity':
     /\b(here|there|everywhere|somewhere|nowhere|away|abroad|upstairs|downstairs|inside|outside|nearby|back|forward|overseas)\b|burada|orada|her yerde|bir yerde|hiçbir yerde|uzakta|yurt dışında|yukarıda|aşağıda|içeride|dışarıda|yakında|geri|ileri/i.test(hay)?'Place & Direction':
     /\b(probably|possibly|perhaps|maybe|definitely|certainly|obviously|fortunately|unfortunately|actually|apparently|clearly|honestly|personally|surprisingly)\b|muhtemelen|belki|kesinlikle|açıkça|neyse ki|maalesef|aslında|görünüşe göre|dürüstçe|kişisel olarak/i.test(hay)?'Comment & Probability':'Other Adverbs' );
   }else if(card.category==='preposition')card.otherGroup='Prepositions';
   else if(card.category==='conjunction')card.otherGroup='Conjunctions & Linking Words';
   else if(card.category==='interjection')card.otherGroup='Interjections';
   else if(card.category==='grammar')card.otherGroup='Grammar & Function Words';
   else if(card.category==='other')card.otherGroup=nonTargetFunctionWords.has(normalizeSemantic(card.front))?'Grammar & Function Words':'Other Items';
   else if(card.category==='phrasal')card.otherGroup='Other Items';
   else {card.semanticGroup=null;card.verbGroup=null;}
  });
  phraseCards.forEach(card=>{if(semanticVerbIndex.has(normalizeSemantic(card.front)))card.verbGroup=verbGroupIndex.get(normalizeSemantic(card.front))||classifyVerbGroup(card);});
  const frequencyRankByFront=new Map(decks.words.filter(card=>Number.isFinite(card.frequencyCount)&&card.frequencySource==='SUBTLEX-US').slice().sort((a,b)=>b.frequencyCount-a.frequencyCount).map((card,index)=>[normalize(card.front),index]));
  // Aynı İngilizce ifadeyi tek kartta göster; kaynak dizinlerini değiştirmeden ilerleme kayıtlarını koru.
  function uniqueFrontRows(rows){
   const seen=new Set();
   return rows.filter(({c})=>{const key=norm(c.front);if(!key||seen.has(key))return false;seen.add(key);return true;});
  }
  // Search complete tokens, not arbitrary substrings. English headwords allow
  // prefix lookup; Turkish meanings require a whole word or a reviewed suffix.
  // Thus "acı" can find "acı" / "acılı", but never the middle of "facility".
  function searchTextMatches(value,q,allowPrefix=false){
   const tokens=searchNorm(value).replace(/[’']/g,' ').match(/[a-z0-9çğıöşü]+/g)||[];
   const queryTokens=q.split(/\s+/).filter(Boolean);
   if(!queryTokens.length)return false;
   const matches=(token,part)=>token===part||(allowPrefix&&token.startsWith(part))||
    (part==='acı'&&/^(acılı|acıyı|acıya|acının|acıdan|acıyla)$/.test(token));
   if(queryTokens.length===1)return tokens.some(token=>matches(token,queryTokens[0]));
   for(let i=0;i<=tokens.length-queryTokens.length;i++){
    if(queryTokens.every((part,j)=>matches(tokens[i+j],part)))return true;
   }
   return false;
  }
  // Exact English headword first, then English headword prefix, then Turkish
  // meaning, example and translation. Every fallback is token-boundary safe.
  function rankSearchRows(rows,q){
   if(!q)return rows;
   const frontOf=row=>searchNorm(row.c.front).replace(/[’']/g,'');
   const exact=rows.filter(row=>frontOf(row)===q);
   if(exact.length)return exact;
   const starts=rows.filter(row=>searchTextMatches(frontOf(row),q,true));
   if(starts.length)return starts;
   return rows.filter(row=>searchTextMatches([row.c.meaning,row.c.example,row.c.translation].filter(Boolean).join(' '),q,false));
  }

  let selectedPhraseDomain='',selectedPhraseSubdomain='';
  const phraseDomains=[
   {id:'travel',label:'Seyahat, Turizm ve Günlük Hizmetler',subs:[
    {id:'police',label:'Polis ve güvenlik / acil durumlar',test:c=>/emergency|police|security|stolen|theft|lost (?:my )?(?:bag|passport)|report/i.test(phraseText(c))||/sorunlar ve acil durumlar/i.test(String(c.topic||''))},
    {id:'tourism',label:'Turizm, gezi ve müzeler',test:c=>/tour|museum|sightseeing|walking tour|audio guide|attraction|landmark|visit|gezi|müze|turizm/i.test(phraseText(c))},
    {id:'restaurant',label:'Restoran, kafe ve yemek',test:c=>/restoran ve kafe|restaurant|menu|table for|order|dish|meal|bill|waiter|coffee|food|drink|allerg/i.test(phraseText(c))},
    {id:'hotel',label:'Otel ve konaklama',test:c=>/otel|hotel|room|check.?in|check.?out|reception|booking|accommodation|breakfast included/i.test(phraseText(c))},
    {id:'transport',label:'Havaalanı ve ulaşım',test:c=>/airport|flight|passport|boarding|luggage|train|bus|taxi|station|platform|ticket|departure|arrival|transport|ulaşım/i.test(phraseText(c))},
    {id:'shopping',label:'Alışveriş ve ödeme',test:c=>/alışveriş ve ödeme|shop|shopping|buy|price|pay|payment|cash|card|refund|receipt|discount|exchange/i.test(phraseText(c))},
    {id:'family',label:'Aileyle seyahat ve çocuklarla gezi',test:c=>/family travel|aileyle seyahat|child|children|baby|pushchair|stroller|kids menu/i.test(phraseText(c))},
    {id:'other',label:'Diğer seyahat ve hizmet ihtiyaçları',test:()=>true}
   ]},
   {id:'social',label:'Günlük Sosyal İletişim',subs:[
    {id:'smalltalk',label:'Sohbet ve tanışma',test:c=>/sohbet|tanışma|misafirlik|hello|hi there|nice to meet|how are you|how have you been|what's up/i.test(phraseText(c))},
    {id:'feelings',label:'Duygular ve tepkiler',test:c=>/duygu|tepki|ilişki|happy|glad|pleased|excited|worried|afraid|surprised|unfortunately|that's great/i.test(phraseText(c))},
    {id:'daily',label:'Günlük yaşam ve rutinler',test:c=>/günlük rutin|daily routine|everyday life|wake up|go to bed/i.test(phraseText(c))},
    {id:'other',label:'Diğer sosyal konuşmalar',test:()=>true}
   ]},
   {id:'requests',label:'Rica, Nezaket ve Yardım',subs:[
    {id:'politeness',label:'Nezaket, teşekkür ve özür',test:c=>/rica ve nezaket|özür ve nezaket|sorry|excuse me|thank you|thanks|you're welcome|apolog/i.test(phraseText(c))},
    {id:'asking',label:'Rica ve yardım isteme',test:c=>/could you|can you|would you|would you mind|do you mind|could i|can i|help me|would it be possible/i.test(String(c.front||''))},
    {id:'offers',label:'Teklif etme ve yardım sunma',test:c=>/let me|can i help|would you like me to|shall i/i.test(String(c.front||''))},
    {id:'other',label:'Diğer rica ve nezaket kalıpları',test:()=>true}
   ]},
   {id:'opinions',label:'Fikirler ve Görüşler',subs:[
    {id:'opinion',label:'Fikir belirtme',test:c=>/fikir|opinion|i think|i believe|as far as i|i feel|it seems|i guess/i.test(phraseText(c))},
    {id:'agree',label:'Katılma ve itiraz',test:c=>/agree|disagree|you're right|that's true|not really|absolutely|exactly/i.test(phraseText(c))},
    {id:'advice',label:'Öneri ve tavsiye',test:c=>/tavsiye|öneri|you should|you could try|if i were you|you'd better|why don't we|how about/i.test(phraseText(c))},
    {id:'other',label:'Diğer fikir ve görüş kalıpları',test:()=>true}
   ]},
   {id:'planning',label:'Planlama ve Zaman',subs:[
    {id:'plans',label:'Plan yapma ve davet',test:c=>/plan|davet|going to|planning to|thinking of|shall we|let's|decided to|hope to/i.test(phraseText(c))},
    {id:'time',label:'Zaman, süre ve program',test:c=>/zaman|süre|how long|how often|what time|at the moment|as soon as|before|after/i.test(phraseText(c))},
    {id:'other',label:'Diğer planlama kalıpları',test:()=>true}
   ]},
   {id:'communication',label:'Soru Sorma ve Anlama',subs:[
    {id:'questions',label:'Bilgi ve yön sorma',test:c=>/^(what|where|when|why|who|whose|which|how|do you know|could you tell me)/i.test(String(c.front||''))},
    {id:'clarify',label:'Anlama, açıklama ve tekrar isteme',test:c=>/anlama|açıklama|repeat|what do you mean|could you explain|say that again|in other words|i didn't know/i.test(phraseText(c))},
    {id:'other',label:'Diğer soru ve anlama kalıpları',test:()=>true}
   ]},
   {id:'phone',label:'Telefon ve İletişim',subs:[
    {id:'calls',label:'Telefon görüşmeleri',test:c=>/telefon|call me|call back|phone|speak to|talk to|hold on|leave a message|wrong number|put you through/i.test(phraseText(c))},
    {id:'other',label:'Diğer iletişim kalıpları',test:()=>true}
   ]},
   {id:'language',label:'Bağlaçlar ve İfade Yapıları',subs:[
    {id:'linkers',label:'Bağlaçlar ve cümle bağlama',test:c=>/bağlaç|although|however|therefore|because|unless|as long as|even though|in addition/i.test(phraseText(c))},
    {id:'fixed',label:'Sabit ifadeler ve doğal kalıplar',test:c=>/collocation|phrasal|sabit ifade|edat kalıbı/i.test(phraseText(c))},
    {id:'other',label:'Diğer bağlayıcı yapılar',test:()=>true}
   ]}
  ];
  function phraseText(c){return [c.front,c.meaning,c.example,c.translation,c.topic,c.category].filter(Boolean).join(' ');}
  function phraseDomainFor(c){
   const topic=String(c.topic||'').toLocaleLowerCase('tr');
   if(/restoran|kafe|otel|havaalanı|pasaport|ulaşım|şehir gezisi|alışveriş ve ödeme|acil durum|aileyle seyahat|seyahat|turizm|gezi/.test(topic))return 'travel';
   if(/telefon/.test(topic))return 'phone';
   if(/rica ve nezaket|özür ve nezaket|yardım isteme/.test(topic))return 'requests';
   if(/fikir|tavsiye|öneri|tartışma|karar verme/.test(topic))return 'opinions';
   if(/plan|zaman|süre/.test(topic))return 'planning';
   if(/anlama|iletişim|soru ve|hafıza/.test(topic))return 'communication';
   if(/bağlaç|collocation|phrasal|sabit ifadeler/.test(topic))return 'language';
   if(/duygu|tepki|ilişki|misafirlik|sohbet|günlük|rutin/.test(topic))return 'social';
   const text=phraseText(c);
   if(/police|stolen|theft|emergency|airport|passport|hotel|restaurant|menu|table for|tour|museum|ticket|bus|train|taxi|shopping|payment/i.test(text))return 'travel';
   if(/phone|call back|leave a message/i.test(text))return 'phone';
   if(/sorry|excuse me|thank you|could you|would you mind|can you help/i.test(text))return 'requests';
   if(/i think|i believe|in my opinion|i agree|disagree|you should/i.test(text))return 'opinions';
   if(/going to|planning to|shall we|let's|how long|what time/i.test(text))return 'planning';
   if(/although|however|therefore|because|unless|as long as/i.test(text))return 'language';
   if(/what|where|when|why|how|explain|repeat/i.test(String(c.front||'')))return 'communication';
   return 'social';
  }
  function phraseSubdomainFor(c,domain){
   const d=phraseDomains.find(x=>x.id===domain);if(!d)return '';
   const match=d.subs.find(x=>x.test(c));return match?match.id:'';
  }
  function renderPhraseWorkspace(){
   const panel=$('phraseWorkspace');if(!panel)return;
   panel.style.display=deck==='phrases'?'block':'none';if(deck!=='phrases')return;
   const domainGrid=$('phraseDomainGrid'),subSection=$('phraseSubdomainSection'),subGrid=$('phraseSubdomainGrid'),list=$('phrasePatternList');
   domainGrid.querySelectorAll('[data-domain]').forEach(b=>b.classList.toggle('selected',b.dataset.domain===selectedPhraseDomain));
   subSection.style.display=selectedPhraseDomain?'block':'none';
   $('phrasePurposeBack').style.display=selectedPhraseDomain?'inline-flex':'none';
   if(!selectedPhraseDomain){$('phraseWorkspaceTitle').textContent='A. Önce kullanım alanını seç';$('phraseSubdomainHint').textContent='Önce yukarıdan bir ana başlık seç.';list.replaceChildren();return;}
   const domain=phraseDomains.find(x=>x.id===selectedPhraseDomain);
   $('phraseWorkspaceTitle').textContent='A. '+domain.label;
   $('phraseDomainHint').textContent=domain.label+' içinden bir alt konu seç.';
   subGrid.replaceChildren();
   domain.subs.forEach(sub=>{
    const count=decks.phrases.filter(c=>phraseDomainFor(c)===domain.id&&phraseSubdomainFor(c,domain.id)===sub.id).length;
    if(!count)return;
    const b=document.createElement('button');b.type='button';b.className='phrase-purpose phrase-subdomain'+(selectedPhraseSubdomain===sub.id?' selected':'');b.dataset.subdomain=sub.id;
    const title=document.createElement('strong');title.textContent=sub.label;
    const meta=document.createElement('small');meta.textContent=count+' kalıp';
    b.append(title,meta);subGrid.appendChild(b);
   });
   if(!selectedPhraseSubdomain){$('phraseSubdomainHint').textContent='Bir alt konu seçtiğinde ilgili cümle kalıpları aşağıda listelenir.';list.replaceChildren();return;}
   const sub=domain.subs.find(x=>x.id===selectedPhraseSubdomain);
   $('phraseSubdomainHint').textContent=sub.label+' · Bir cümle kalıbı seç.';
   const query=norm($('phraseSearch').value.trim());const rows=decks.phrases.map((card,index)=>({card,index})).filter(x=>phraseDomainFor(x.card)===domain.id&&phraseSubdomainFor(x.card,domain.id)===sub.id&&(!query||norm([x.card.front,x.card.meaning,x.card.example,x.card.translation,x.card.topic].join(' ')).includes(query)));
   list.replaceChildren();
   rows.forEach(({card,index})=>{
    const b=document.createElement('button');b.type='button';b.className='phrase-pattern-card'+(idx===index?' selected':'');
    const level=document.createElement('span');level.className='phrase-pattern-level';level.textContent='Günlük konuşma · '+(card.level||'A1–B1');
    const title=document.createElement('strong');title.textContent=card.front;
    const meaning=document.createElement('span');meaning.textContent=card.meaning||'';
    const example=document.createElement('span');example.className='phrase-pattern-example';example.textContent=card.example||'';
    b.append(level,title,meaning,example);b.addEventListener('click',()=>{idx=index;render();$('card').scrollIntoView({behavior:'smooth',block:'start'});});list.appendChild(b);
   });
  }
  function visibleCards(){
   const base=decks[deck];
   if(deck==='words'){
    const q=searchNorm($('cardSearch').value.trim()).replace(/[’']/g,'');
    const selectedType=$('semanticFilterType').value;
    const rows=base.map((c,i)=>({c,i})).filter(x=>{
     const pos=semanticPOS(x.c),group=semanticGroupFor(x.c,selectedType==='all'?pos:selectedType);
     return matchesSemanticType(x.c,selectedType)&&(selectedSemanticGroups.size===0||selectedSemanticGroups.has(group));
    });
    const matchedRows=rankSearchRows(rows,q);
    const uniqueRows=uniqueFrontRows(matchedRows);
    uniqueRows.sort((a,b)=>{
     const front=row=>norm(row.c.front).replace(/[’']/g,'');
     const matchRank=row=>front(row)===q?0:front(row).startsWith(q)||front(row).split(/\s+/).some(token=>token.startsWith(q))?1:front(row).includes(q)?2:3;
     return (q?matchRank(a)-matchRank(b):0)||(frequencyRankByFront.get(norm(a.c.front))??Number.MAX_SAFE_INTEGER)-(frequencyRankByFront.get(norm(b.c.front))??Number.MAX_SAFE_INTEGER)||a.i-b.i;
    });
    return uniqueRows.map(x=>x.i);
   }
   if(deck==='phrases'){
    const q=norm($('phraseSearch').value.trim());
    const rows=base.map((c,i)=>({c,i})).filter(x=>(!selectedPhraseDomain||(phraseDomainFor(x.c)===selectedPhraseDomain&&(!selectedPhraseSubdomain||phraseSubdomainFor(x.c,selectedPhraseDomain)===selectedPhraseSubdomain)))&&(!q||norm([x.c.front,x.c.meaning,x.c.example,x.c.translation,x.c.topic].join(' ')).includes(q)))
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
    const q=searchNorm($('sentenceSearch').value.trim()),topic=$('sentenceTopicFilter').value;
    const rows=base.map((c,i)=>({c,i})).filter(x=>topic==='all'||sentenceTopic(x.c)===topic);
    const matchedRows=rankSearchRows(rows,q);
    return uniqueFrontRows(matchedRows).sort((a,b)=>{
     const front=row=>norm(row.c.front);
     const matchRank=row=>front(row)===q?0:front(row).startsWith(q)||front(row).split(/\s+/).some(token=>token.startsWith(q))?1:front(row).includes(q)?2:3;
     return (q?matchRank(a)-matchRank(b):0)||window.LEXIS_SHARED_DB.levelRank(a.c.level)-window.LEXIS_SHARED_DB.levelRank(b.c.level)||a.i-b.i;
    }).map(x=>x.i);
   }
   return base.map((_,i)=>i);
  }
  function fitCardBack(){
   const back=$('inner').querySelector('.face.back');
   if(!back)return;
   back.style.setProperty('--card-fit-scale','1');
   const minScale=.52,step=.04;
   for(let scale=1;scale>=minScale;scale-=step){
    back.style.setProperty('--card-fit-scale',String(Math.max(minScale,scale)));
    if(back.scrollHeight<=back.clientHeight+1)break;
   }
  }
  function render(){const base=decks[deck];renderTenseLesson();renderPronounLesson();visible=visibleCards();const picker=$('picker');picker.innerHTML='';visible.forEach(n=>{const o=document.createElement('option');o.value=String(n);o.textContent=(visible.indexOf(n)+1)+'. '+base[n].front;picker.appendChild(o)});picker.style.display=(deck!=='words'||$('cardSearch').value.trim())?'block':'none';if(!visible.length){$('front').textContent='Aramada kart bulunamadı';$('meaning').textContent='';$('example').textContent='';$('translation').textContent='';$('counter').textContent='0 / 0';$('learned').textContent='Öğrenilen: 0';$('progress').style.width='0';$('inner').classList.remove('flip');renderPhraseWorkspace();return}if(!visible.includes(idx))idx=visible[0];const pos=visible.indexOf(idx),c=base[idx],p=progress(),done=p[deck],learned=visible.filter(n=>done.includes(n)).length,isSentence=deck==='sentences',isDesktopStudy=window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches&&['words','phrases','sentences'].includes(deck),isDesktopSentence=isSentence&&isDesktopStudy,isPhrase=deck==='phrases',isCover=false;picker.value=String(idx);$('coverTitle').textContent=isCover?(c.meaning||'').split(' — ')[0]:'';$('coverTitle').style.display=isCover?'block':'none';$('coverTurkish').textContent=isCover?(tr[(c.meaning||'').split(' — ')[0]]||''):'';$('coverTurkish').style.display=isCover?'block':'none';$('front').textContent=c.front;$('audio').textContent=(isCover||isDesktopSentence)?'🔊 Cümleyi dinle':'🔊 Dinle';$('backTitle').textContent='';$('card').classList.toggle('sentence-card',isDesktopSentence);$('card').classList.toggle('desktop-study-card',isDesktopStudy);$('card').classList.toggle('word-study-card',isDesktopStudy&&deck==='words');$('card').classList.toggle('phrase-study-card',isDesktopStudy&&deck==='phrases');let backMeaning=isDesktopSentence?(c.translation||c.meaning||''):(c.meaning||'');if(deck==='tenses')backMeaning=backMeaning.replace(/^(?:Simple Present|Present Continuous|Simple Past|Past Continuous|Present Perfect|Present Perfect Continuous|Past Perfect|Past Perfect Continuous|Future Simple \(will\)|Be going to|Future Continuous|Future Perfect|Future Perfect Continuous)\s*—\s*/,'');$('meaning').textContent=backMeaning;$('meaning').style.display=backMeaning?'block':'none';const exampleText=isDesktopSentence?'':(String(c.example||'').trim()||(/[.!?]/.test(c.front)?c.front:''));const translationText=isDesktopSentence?'':(String(c.translation||'').trim()||(/[.!?]/.test(c.front)?(c.meaning||''):''));$('example').textContent=exampleText;$('example').style.display=exampleText?'block':'none';const repeatedExample=(isSentence||isPhrase||deck==='tenses')&&norm(exampleText)===norm(c.front);$('exampleAudio').textContent=repeatedExample?'🔊 Cümleyi dinle':'🔊 Örneği dinle';$('exampleAudio').style.display=isDesktopSentence?'none':'inline-flex';$('translation').textContent=translationText;$('translation').style.display=translationText?'block':'none';fitCardBack();$('counter').textContent=(pos+1)+' / '+(visible.length).toLocaleString('tr-TR');$('learned').textContent='Öğrenilen: '+learned;$('progress').style.width=(learned/visible.length*100)+'%';$('inner').classList.remove('flip');renderPhraseWorkspace();const deckLabel=({words:'Kelimeler ve fiiller',pronouns:'Zamirler ve belirleyiciler',structures:'Günlük konuşma kalıpları',tenses:'Zamanlar',phrases:'Günlük ifadeler ve hazır kalıplar',sentences:'Günlük hayatta kullanılan tam cümleler'}[deck]||'Çalışma destesi');const teachingHint=window.LINGUA_TEACHING?window.LINGUA_TEACHING.cardPrompt(deck,c):'Örneği dinle, anlamı bağlamdan çıkar ve kendi cümleni kur.';$('note').textContent=deckLabel+' · '+visible.length.toLocaleString('tr-TR')+' kart. '+teachingHint+' İlerleme bu cihazda saklanır.'}
  function move(step){if(!visible.length)return;let p=visible.indexOf(idx);if(p<0)p=0;idx=visible[(p+step+visible.length)%visible.length];render()}
  function chooseEnglishVoice(){return window.LINGUA_SPEECH?window.LINGUA_SPEECH.americanVoice():null}let cardSpeechRun=0,activeCardSpeechButton=null;function stopCardSpeech(){cardSpeechRun++;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else if('speechSynthesis'in window)window.speechSynthesis.cancel();if(activeCardSpeechButton){activeCardSpeechButton.textContent=activeCardSpeechButton.dataset.idleLabel||'🔊 Dinle';activeCardSpeechButton=null;}}function say(text,button){if(!('speechSynthesis'in window))return;if(activeCardSpeechButton===button){stopCardSpeech();return;}stopCardSpeech();const run=++cardSpeechRun;const idle=button.dataset.idleLabel||button.textContent;button.dataset.idleLabel=idle;activeCardSpeechButton=button;button.textContent='Durdur';const parts=text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[text];let i=0;function next(){if(run!==cardSpeechRun||i>=parts.length)return;const part=parts[i++].trim();if(!part){next();return;}const u=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(part,{rate:.94}):new SpeechSynthesisUtterance(part);u.lang='en-US';u.rate=.94;u.pitch=1;u.onend=()=>{if(run===cardSpeechRun){if(i<parts.length)setTimeout(next,650);else{button.textContent=idle;activeCardSpeechButton=null;}}};u.onerror=()=>{if(run===cardSpeechRun){button.textContent=idle;activeCardSpeechButton=null;}};window.LINGUA_SPEECH?window.LINGUA_SPEECH.speak(u):window.speechSynthesis.speak(u)}next()}
  $('tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-deck]');if(!b)return;deck=b.dataset.deck;idx=null;document.querySelectorAll('#tabs button').forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});setup();render()});
  $('next').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();move(1)});$('prev').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();move(-1)});
  $('picker').addEventListener('change',()=>{idx=Number($('picker').value);render()});
  function setSemanticFilterOpen(open){
   $('semanticFilterPanel').hidden=!open;
   $('semanticFilterToggle').setAttribute('aria-expanded',String(open));
   $('semanticFilterToggle').textContent=open?'Kelime filtreleri açık':'Kelime filtrelerini göster';
   $('semanticFilterToggle').style.display=open?'none':'block';
  }
  $('semanticFilterToggle').addEventListener('click',()=>setSemanticFilterOpen(true));
  $('semanticFilterClose').addEventListener('click',()=>setSemanticFilterOpen(false));
  $('semanticFilterType').addEventListener('change',()=>{selectedSemanticGroups.clear();renderSemanticFilterGroups();idx=null;render()});
  $('semanticFilterGroupsToggle').addEventListener('click',()=>{semanticGroupsExpanded=!semanticGroupsExpanded;renderSemanticFilterGroups()});
  $('semanticFilterGroups').addEventListener('change',e=>{if(!e.target.matches('input[type="checkbox"]'))return;const value=e.target.value;if(e.target.checked)selectedSemanticGroups.add(value);else selectedSemanticGroups.delete(value);idx=null;render()});
  $('semanticFilterClear').addEventListener('click',()=>{$('semanticFilterType').value='all';selectedSemanticGroups.clear();renderSemanticFilterGroups();idx=null;render()});
  $('tenseFilter').addEventListener('change',()=>{idx=null;render()});$('dailyLevelFilter').addEventListener('change',()=>{idx=null;render()});$('phraseCategoryFilter').addEventListener('change',()=>{idx=null;render()});$('phraseVerbSubgroupFilter').addEventListener('change',()=>{idx=null;render()});$('phraseDomainGrid').addEventListener('click',e=>{const b=e.target.closest('[data-domain]');if(!b)return;selectedPhraseDomain=b.dataset.domain;selectedPhraseSubdomain='';idx=null;render()});$('phraseSubdomainGrid').addEventListener('click',e=>{const b=e.target.closest('[data-subdomain]');if(!b)return;selectedPhraseSubdomain=b.dataset.subdomain;idx=null;render()});$('phrasePurposeBack').addEventListener('click',()=>{selectedPhraseDomain='';selectedPhraseSubdomain='';idx=null;render()});$('phraseSearch').addEventListener('input',()=>{idx=null;render()});$('structureCategoryFilter').addEventListener('change',()=>{idx=null;render()});$('pronounTypeFilter').addEventListener('change',()=>{idx=null;render()});$('cardSearch').addEventListener('input',()=>{idx=null;render()});$('sentenceTopicFilter').addEventListener('change',()=>{idx=null;render()});$('sentenceSearch').addEventListener('input',()=>{idx=null;render()});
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
