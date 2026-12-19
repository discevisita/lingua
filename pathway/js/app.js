const $=id=>document.getElementById(id);
function save(){if(window.LEARNING_PLATFORM_DB)window.LEARNING_PLATFORM_DB.setModule("pathway",progress);else localStorage.setItem(key,JSON.stringify(progress))}
function renderBars(){const skills=["grammar","vocabulary","reading","listening","speaking","writing"];const vals=skills.map(s=>{const done=Object.values(progress).filter(p=>p.completed&&p.skills&&p.skills.includes(s)).length;return Math.min(100,done*25)});$("skillBars").innerHTML=skills.map((s,i)=>'<div class="barline"><span>'+labels[s]+'</span><div class="track"><i style="width:'+vals[i]+'%"></i></div><b>'+vals[i]+'%</b></div>').join("");const levels=["A1","A2","B1","B2"];$("levelBars").innerHTML=levels.map(l=>{const total=lessons.filter(x=>x.level===l).length,done=lessons.filter(x=>x.level===l&&progress[x.id]?.completed).length;return '<div class="barline"><span>'+l+'</span><div class="track"><i style="width:'+(total?done/total*100:0)+'%"></i></div><b>'+done+'/'+total+'</b></div>'}).join("");const completed=lessons.filter(x=>progress[x.id]?.completed).length,pct=Math.round(completed/lessons.length*100),scores=Object.values(progress).filter(p=>typeof p.score==="number").map(p=>p.score);$("doneCount").textContent=completed;$("totalCount").textContent=lessons.length;$("overallScore").textContent=scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)+"%":"—";$("statusText").textContent=completed===0?"Başlangıç":completed===lessons.length?"Tamamlandı":"Devam ediyor";$("progressPct").textContent=pct+"%";$("progressRing").style.background="conic-gradient(var(--green) "+pct*3.6+"deg,#33445d 0deg)";$("progressCaption").textContent=completed+" / "+lessons.length+" ders tamamlandı. Küçük ama düzenli adımlarla ilerle."}
let selectedLevel=null,selectedUnit=null,selectedTenseLibrary=false;
const PATHWAY_TENSE_NAMES=(Array.isArray(window.TENSE_LESSONS)?window.TENSE_LESSONS:[]).map(lesson=>lesson.name);
const PATHWAY_TENSE_TR={"Simple Present":"Geniş Zaman","Present Continuous":"Şimdiki Zaman","Simple Past":"Geçmiş Zaman","Past Continuous":"Geçmişte Devam Eden Zaman","Present Perfect":"Geçmişin Bugünle Bağlantısı","Present Perfect Continuous":"Geçmişten Bugüne Süreklilik","Past Perfect":"Geçmişin Öncesi","Past Perfect Continuous":"Geçmişte Süreklilik","Future Simple (will)":"Gelecek Zaman (will)","Be going to":"Planlı Gelecek Zaman","Future Continuous":"Gelecekte Devam Eden Zaman","Future Perfect":"Gelecekte Tamamlanmış Zaman","Future Perfect Continuous":"Gelecekte Süreklilik"};
let pathwayTenseName=null,pathwayTenseIndex=0,pathwayTenseFlipped=false,pathwayTenseCards=[],pathwayTenseProgress={};
function pathwayTenseEscape(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function pathwayTenseLoadProgress(){try{const saved=JSON.parse(localStorage.getItem("pathway-tense-study-progress-v1")||"{}");pathwayTenseProgress=saved&&typeof saved==="object"?saved:{};}catch(e){pathwayTenseProgress={};}}
function pathwayTenseSaveProgress(){try{localStorage.setItem("pathway-tense-study-progress-v1",JSON.stringify(pathwayTenseProgress));}catch(e){}}
function pathwayTenseSourceCards(){
 const decks=window.LINGUA_DATA?.getDecks?.()||window.DECKS;
 const sentences=Array.isArray(decks?.sentences)?decks.sentences:[];
 return sentences.filter(card=>PATHWAY_TENSE_NAMES.includes(String(card.meaning||"").split(" — ")[0])).map(card=>({...card}));
}
function pathwayTenseVisibleCards(){return pathwayTenseCards.filter(card=>String(card.meaning||"").split(" — ")[0]===pathwayTenseName);}
function pathwayTenseCardKey(card){return String(card.id||pathwayTenseName+":"+card.front);}
function pathwayTenseExplanationHtml(){
 const lesson=(Array.isArray(window.TENSE_LESSONS)?window.TENSE_LESSONS:[]).find(item=>item.name===pathwayTenseName);
 if(!lesson)return '<p class="tense-study-missing">Bu zamanın konu anlatımı bulunamadı.</p>';
 const parts=[["Ne zaman kullanılır?",lesson.usage,""],["Cümle formülleri",lesson.forms,"tense-study-formula"],["Sık kullanılan zaman ifadeleri",lesson.markers,""],["Örnekler",lesson.examples,"tense-study-examples"],["Dikkat edilmesi gereken nokta",lesson.note,""],["Karıştırılan zamanla farkı",lesson.contrast,""]];
 return '<h2>'+pathwayTenseEscape(lesson.name)+' · '+pathwayTenseEscape(PATHWAY_TENSE_TR[lesson.name]||"")+'</h2>'+parts.map(([heading,body,cls])=>'<section class="tense-explanation-part"><h3>'+heading+'</h3><p class="'+cls+'">'+pathwayTenseEscape(body||"")+'</p></section>').join("");
}
function pathwayTenseRender(){
 const grid=$("courseGrid"),allCount=pathwayTenseCards.length,visible=pathwayTenseVisibleCards();
 if(pathwayTenseIndex>=visible.length)pathwayTenseIndex=0;
 if(pathwayTenseIndex<0)pathwayTenseIndex=0;
 const selected=PATHWAY_TENSE_NAMES.includes(pathwayTenseName);
 const card=visible[pathwayTenseIndex]||null;
 const picker='<label class="tense-study-filter-label" for="pathwayTenseFilter">Zamanı seç</label><select id="pathwayTenseFilter" class="tense-study-filter" aria-label="Zamana göre filtrele"><option value="" '+(!selected?"selected":"")+'>Tüm zamanlar</option>'+PATHWAY_TENSE_NAMES.map(name=>'<option value="'+pathwayTenseEscape(name)+'" '+(name===pathwayTenseName?"selected":"")+'>'+pathwayTenseEscape(name)+'</option>').join("")+'</select>';
 const introduction='<section class="tense-study-explanation tense-study-introduction"><h2>13 Zaman ve Gelecek Yapıları</h2><p>Önce yukarıdaki listeden bir zaman seç. Her derste kullanım amacı, olumlu-olumsuz-soru formülü, zaman ifadeleri, örnekler ve sık karıştırılan yapılar yer alır.</p><p class="tense-study-intro-order">Önerilen sıra: Simple Present → Present Continuous → Simple Past → Present Perfect → gelecek yapıları → perfect continuous yapılar.</p></section>';
 const stats="";
 const explanation='<section class="tense-study-explanation">'+pathwayTenseExplanationHtml()+'</section>';
 const meaning=card?String(card.meaning||"").replace(/^.{1,50}?\s+—\s+/,""):"";
 const cardHtml=card?'<section class="tense-study-card-area"><div class="tense-study-card-count">Kart '+(pathwayTenseIndex+1)+' / '+visible.length.toLocaleString("tr-TR")+'</div><button type="button" class="tense-study-flashcard '+(pathwayTenseFlipped?"is-flipped":"")+'" data-tense-flip aria-label="Kartı çevir"><span class="tense-study-card-front"><strong>'+pathwayTenseEscape(card.front)+'</strong><small>Çevirmek için dokun</small></span><span class="tense-study-card-back"><strong>'+pathwayTenseEscape(meaning)+'</strong>'+(card.example?'<span class="tense-study-example">'+pathwayTenseEscape(card.example)+'</span>':"")+(card.translation?'<span class="tense-study-translation">'+pathwayTenseEscape(card.translation)+'</span>':"")+'</span></button><div class="tense-study-navigation"><button type="button" data-tense-prev>← Önceki</button><button type="button" data-tense-next>Sonraki →</button></div></section>':'<p class="tense-study-missing">Bu filtrede kart bulunamadı.</p>';
 const content=selected?stats+explanation+cardHtml:introduction;
 grid.innerHTML='<button type="button" class="lesson-return pathway-level-return" data-pathway-home aria-label="PATHWAY ana ekrana dön"><span class="return-copy">← PATHWAY ana ekranı</span></button><div class="tense-study-shell">'+picker+content+'</div>';
}
function renderTenseStudyView(){
 pathwayTenseName=null;
 pathwayTenseCards=pathwayTenseSourceCards();
 pathwayTenseIndex=0;pathwayTenseFlipped=false;
 pathwayTenseRender();
}
function pathwayTenseMove(step){const visible=pathwayTenseVisibleCards();if(!visible.length)return;pathwayTenseIndex=(pathwayTenseIndex+step+visible.length)%visible.length;pathwayTenseFlipped=false;pathwayTenseRender();}
pathwayTenseLoadProgress();
function syncPathwayViewState(){
 document.body.classList.toggle("is-lesson-view",!!activeLesson);
 document.body.classList.toggle("is-level-list-view",!!(selectedLevel||selectedTenseLibrary)&&!activeLesson);
 document.body.classList.toggle("is-pathway-home-view",!selectedLevel&&!selectedTenseLibrary&&!activeLesson);
 $("courseGrid").classList.toggle("level-view",!!(selectedLevel||selectedTenseLibrary)&&!activeLesson);
}
function renderCourses(){
 const grid=$("courseGrid");
 grid.scrollTop=0;
 syncPathwayViewState();
 const levelOrder=["A1","A2","B1","B2"];
 
 
 if(selectedTenseLibrary){
  renderTenseStudyView();
  return;
 }
 if(!selectedLevel){
  $("courseGrid").innerHTML=levelOrder.map(level=>{
   const group=lessons.filter(l=>l.level===level);
   const content=level==="A1"
    ?{title:"Başlangıç (Elementary)",description:"Temel dil bilgisi, günlük ifadeler ve basit iletişim."}
    :level==="A2"
    ?{title:"Temel (Pre-Intermediate)",description:"Günlük yaşamda daha geniş konular, pratik iletişim ve temel yapılar."}
    :level==="B1"
    ?{title:"Orta (Intermediate)",description:"Daha karmaşık konular, detaylı anlatım ve akıcı iletişim."}
    :{title:"Orta Üstü (Upper-Intermediate)",description:"İleri düzey konular, daha doğal ve akıcı İngilizce kullanımı."};
   return '<button type="button" class="lesson-card lesson-button level-card" data-level="'+level+'"><span class="level-card-code">'+level+'</span><span class="level-card-content"><strong class="level-card-title">'+content.title+'</strong><span class="level-description">'+content.description+'</span></span><span class="level-count">'+group.length+' Ders</span></button>';
  }).join("")+'<button type="button" class="lesson-card lesson-button level-card tense-library-card" data-tense-library><span class="level-card-code" aria-hidden="true"></span><span class="level-card-content"><strong class="level-card-title">Zamanlar</strong></span><span class="level-count">630 Kart</span></button>';
  return;
 }
 const group=lessons.map((l,i)=>({l,i})).filter(x=>x.l.level===selectedLevel);
 $("courseGrid").innerHTML=
 '<button type="button" class="lesson-return pathway-level-return" data-pathway-levels aria-label="Seviyelere dön"><span class="return-copy">← Seviyelere dön</span></button>'+
 group.map(({l},i)=>'<button type="button" class="lesson-card lesson-button" data-open="'+l.id+'"><div class="lesson-top"><span class="pill">'+l.level+'</span><span class="lesson-number">'+String(i+1).padStart(2,"0")+'</span></div><h3>'+l.title+'</h3><p>'+(l.cardDescription||l.goal)+'</p></button>').join("");
 grid.scrollTop=0;
}
function closeLesson(){
 const panel=$("lessonDetail");
 const previousLesson=activeLesson;
 $("courseGrid").style.display="";
 panel.classList.remove("open");
 panel.style.display="none";
 panel.innerHTML="";
 activeLesson=null;
 renderCourses();
 const returnTarget=previousLesson?$("courseGrid").querySelector('[data-open="'+previousLesson+'"]'):null;
 if(returnTarget)returnTarget.focus();
}
function getLessonQuiz(lesson){
 // A2 and B1 use their authored quiz + review banks for the complete 15-question test.
 const authored=Array.isArray(lesson?.quiz)?lesson.quiz:[];
 if(["A2","B1"].includes(lesson?.level))return [...authored,...(Array.isArray(lesson.review)?lesson.review:[])];
 // A1 uses its authored 15-question bank; approved legacy add-ons remain supported.
 return [...authored,...(Array.isArray(quizExtension[lesson?.id])?quizExtension[lesson.id]:[])];
}
function isValidAssessmentQuestion(q){
 return !!q&&typeof q.q==="string"&&q.q.trim().length>0&&Array.isArray(q.opts)&&q.opts.length>=2&&q.opts.every(option=>typeof option==="string"&&option.trim().length>0)&&new Set(q.opts.map(option=>option.trim().toLocaleLowerCase("en-US"))).size===q.opts.length&&Number.isInteger(q.a)&&q.a>=0&&q.a<q.opts.length&&typeof q.why==="string"&&q.why.trim().length>0;
}
function buildSupplementalQuiz(lesson,currentCount){
 // Otomatik formül/cümle eşleştirmeleri konu dışı veya birden fazla doğruya açık
 // seçenek üretebildiğinden kullanılmaz. Her dersin en az altı editoryal sorusu bulunur.
 return [];
}
let speakingRecorder=null,speakingStream=null,speakingChunks=[],speakingObjectUrl=null,speakingAudio=null;


function releaseSpeakingStream(){if(speakingStream){speakingStream.getTracks().forEach(t=>t.stop());speakingStream=null;}}
let activeSpeechButton=null,activeSpeechUtterance=null,speechSequenceToken=0;
function stopLessonSpeech(){speechSequenceToken++;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else if("speechSynthesis" in window)window.speechSynthesis.cancel();if(activeSpeechButton){activeSpeechButton.textContent=activeSpeechButton.dataset.idleLabel||"Dinle";activeSpeechButton=null;}activeSpeechUtterance=null;}
function playLessonSequence(button,sentences){
 if(activeSpeechButton===button){stopLessonSpeech();return;}
 stopLessonSpeech();
 const lines=(sentences||[]).map(x=>String(x||"").trim()).filter(Boolean);
 if(!lines.length||!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return;
 const token=speechSequenceToken;
 activeSpeechButton=button;
 button.dataset.idleLabel=button.dataset.idleLabel||button.textContent;
 button.textContent="Durdur";
 let index=0;
 const next=()=>{
  if(token!==speechSequenceToken)return;
  if(index>=lines.length){button.textContent=button.dataset.idleLabel;activeSpeechButton=null;activeSpeechUtterance=null;return;}
  const utterance=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(lines[index],{rate:.88}):new SpeechSynthesisUtterance(lines[index]);
  utterance.lang="en-US";utterance.rate=.88;activeSpeechUtterance=utterance;
  utterance.onend=()=>{if(token===speechSequenceToken){index++;next();}};
  utterance.onerror=()=>{if(token===speechSequenceToken){index++;next();}};
  speakLessonUtterance(utterance);
 };
 next();
}
function speakLessonUtterance(utterance){if(window.LINGUA_SPEECH){window.LINGUA_SPEECH.speak(utterance);return;}window.speechSynthesis.speak(utterance);}
function toggleLessonSpeech(button,text,rate=0.86){if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return;if(activeSpeechButton===button){stopLessonSpeech();return;}stopLessonSpeech();const utterance=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(text,{rate}):new SpeechSynthesisUtterance(text);utterance.lang="en-US";utterance.rate=rate;activeSpeechButton=button;activeSpeechUtterance=utterance;button.dataset.idleLabel=button.dataset.idleLabel||button.textContent;button.textContent="Durdur";utterance.onend=()=>{if(activeSpeechUtterance===utterance){button.textContent=button.dataset.idleLabel;activeSpeechButton=null;activeSpeechUtterance=null;}};utterance.onerror=()=>{if(activeSpeechUtterance===utterance){button.textContent=button.dataset.idleLabel;activeSpeechButton=null;activeSpeechUtterance=null;}};speakLessonUtterance(utterance);}






function buildFourSkillPractice(l){
 const data=fourSkillData[l.id]||{};
 const safe=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const candidates=[],seen=new Set();
 const addSentence=item=>{
  let english="";
  if(Array.isArray(item))english=item[0]||"";
  else if(typeof item==="string")english=item.split(" — ")[0];
  english=String(english||"").trim();
  const key=english.toLocaleLowerCase("en");
  if(english&&/[A-Za-z]/.test(english)&&!seen.has(key)){seen.add(key);candidates.push(english);}
 };
 (Array.isArray(l.examples)?l.examples:[]).forEach(addSentence);
 (Array.isArray(l.units)?l.units:[]).forEach(unit=>(Array.isArray(unit?.x)?unit.x:[]).forEach(addSentence));
 (Array.isArray(topicDetails[l.id])?topicDetails[l.id]:[]).forEach(detail=>(Array.isArray(detail?.[2])?detail[2]:[]).forEach(addSentence));
 const reading=data.reading||{},listening=data.listening||{},speaking=data.speaking||{},writing=data.writing||{};
 const readingText=String(reading.text||"").trim()||candidates.slice(0,8).join(" ");
 const listeningText=String(listening.text||"").trim()||candidates.slice(8,16).join(" ");
 const questionHtml=(items,prefix)=>Array.isArray(items)?items.map((item,i)=>{
  const answerId="skill-answer-"+l.id+"-"+prefix+"-"+i;
  return '<div class="skill-question"><p><b>'+(i+1)+'.</b> '+safe(item.q)+'</p><button type="button" class="btn secondary" data-skill-answer aria-expanded="false" aria-controls="'+answerId+'">Cevabı göster</button><p id="'+answerId+'" class="skill-answer" hidden>'+safe(item.a)+'</p></div>';
 }).join(""):"";
 const writingHtml='<p>'+safe(writing.prompt||"Write a short text using the language from this lesson.")+'</p>'+
  (writing.starter?'<p lang="en-US">'+safe(writing.starter)+'</p>':"")+
  '<textarea class="skill-writing" data-skill-writing rows="6" aria-label="İngilizce yazma çalışması" placeholder="İngilizce metnini buraya yaz...">'+safe(progress[l.id]?.writingDraft||"")+'</textarea>'+
  '<small data-writing-status aria-live="polite">Yazın otomatik kaydedilir.</small>'+
  (Array.isArray(writing.checklist)&&writing.checklist.length?'<h5>Yazını kontrol et</h5><ul class="skill-checklist">'+writing.checklist.map(x=>'<li>'+safe(x)+'</li>').join("")+'</ul>':"");
 const speakingHtml='<p class="speaking-prompt">'+safe(speaking.prompt||"Speak about the topic using your own information.")+'</p>'+
  (speaking.starter?'<p lang="en-US"><b>Başlangıç kalıpları:</b> '+safe(speaking.starter)+'</p>':"")+
  (Array.isArray(speaking.targets)&&speaking.targets.length?'<ul class="speaking-steps">'+speaking.targets.map(x=>'<li>'+safe(x)+'</li>').join("")+'</ul>':"")+
  '<div class="speaking-recorder"><button type="button" class="btn primary" data-speaking-record>Kaydı başlat</button><button type="button" class="btn secondary" data-speaking-play disabled>Kaydı dinle</button><audio data-speaking-playback hidden></audio></div>';
 return '<section class="four-skill-practice" aria-label="Dört beceri çalışması">'+
  '<article class="skill-task reading-workshop"><h4>1. Reading</h4><div class="reading-text" lang="en-US"><p>'+safe(readingText||"Read the short text and identify the key information.")+'</p></div>'+
   (reading.focus?'<p class="skill-focus">'+safe(reading.focus)+'</p>':"")+questionHtml(reading.questions,"reading")+'</article>'+
  '<article class="skill-task listening-workshop"><h4>2. Listening</h4>'+
   (listening.focus?'<p class="skill-focus">'+safe(listening.focus)+'</p>':"")+
   '<div class="skill-transcript" lang="en-US" data-reading-listening-text hidden><div class="listening-text">'+safe(listeningText)+'</div></div>'+
   '<div class="skill-controls"><button type="button" class="btn secondary" data-skill-transcript aria-expanded="false">Metni göster</button><button type="button" class="btn secondary" data-skill-listen data-idle-label="Dinle">Dinle</button></div>'+
   questionHtml(listening.questions,"listening")+'</article>'+
  '<article class="skill-task speaking-workshop"><h4>3. Speaking</h4>'+speakingHtml+'</article>'+
  '<article class="skill-task writing-workshop"><h4>4. Writing</h4>'+writingHtml+'</article></section>';
}

// PATHWAY lesson contract: every A1/A2/B1/B2 lesson has exactly three learning windows.
// The explanation contains the complete, logically ordered teaching; examples and the final test stay separate.
const PATHWAY_STANDARD_LEVELS=Object.freeze(["A1","A2","B1","B2"]);
const PATHWAY_LESSON_WINDOWS=Object.freeze(["Konu Anlatımı","Örnekler","Ders Sonu Testi"]);
function isPathwayStandardLevel(level){return PATHWAY_STANDARD_LEVELS.includes(level);}
function buildStandardLessonPanels(explanationContent,examplesContent){
 return '<section class="lesson-explanation-window inner-study-window" aria-labelledby="lessonTitle"><h3 id="lessonTitle" tabindex="-1">'+PATHWAY_LESSON_WINDOWS[0]+'</h3>'+explanationContent+'</section>'+
  '<section class="lesson-examples-window inner-study-window" aria-labelledby="lessonExamplesTitle"><h3 id="lessonExamplesTitle">'+PATHWAY_LESSON_WINDOWS[1]+'</h3>'+examplesContent+'</section>';
}

function highlightTeachingTerms(html,unit={},lesson={}){
 const known=["Present Simple","Present Progressive","Present Continuous","Past Simple","Past Progressive","Past Continuous","Present Perfect","Past Perfect","Future Simple","Future Progressive","Future Perfect","First Conditional","Second Conditional","Third Conditional","Zero Conditional","Passive Voice","Reported Speech","Relative Clauses","Stative Verbs","Gerund","Infinitive","Comparative","Superlative","be going to","to be","be","going to","used to","be used to","get used to","have got","be","there is","there are","how much","how many","a few","a little","some","any","much","many","a lot of","too much","too many","enough","as ... as","will","would","could","should","must","might","may","can","have to","don't","doesn't","didn't","do","does","did","am","is","are","was","were","has","have","had","I'm","you're","he's","she's","we're","they're","Hi","Hello","Nice to meet you","What's your name","I'm from","I live in","years old","a","an","the","this","that","these","those","I","you","he","she","it","we","they","me","him","her","us","them","my","your","his","our","their","mine","yours","ours","theirs","usually","often","sometimes","hardly ever","never","always","already","yet","ever","for","since","just","still","because","although","however","therefore","when","while","before","after","until","as soon as","if","unless","who","which","that","whose","where","whose","than"];
 const candidates=[...known,...(Array.isArray(unit.keyTerms)?unit.keyTerms:[]),...(Array.isArray(unit.vocab)?unit.vocab:[]),unit.topic,...(Array.isArray(lesson.topics)?lesson.topics:[])];
 const formula=String(unit.f||"");
 candidates.push(...formula.split(/[·;|,]/).map(x=>x.trim()));
 const explanation=String(unit.e||"");
 for(const match of explanation.matchAll(/\(([^()]{2,70})\)/g)){
  const term=match[1].trim();
  if(/^[A-Za-z0-9 ,/'-]+$/.test(term))candidates.push(term);
 }
 const stop=new Set(["subject","object","verb","verbs","noun","nouns","clause","clauses","tense","form","forms","simple","progressive","perfect","voice","speech","structure","positive","negative","question","base","word","words","sentence","sentences","person","people","singular","plural","regular","irregular","consonant","vowel","sound","present","past","future","and","or","with","the"]);
 const terms=[...new Set(candidates.map(x=>String(x||"").trim()).filter(x=>x.length>1&&x.length<72&&!stop.has(x.toLowerCase())&&/[A-Za-z]/.test(x)&&!/^\d/.test(x)))].sort((a,b)=>b.length-a.length);
 if(!terms.length)return html;
 const escaped=terms.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
 const pattern=new RegExp("(^|[^A-Za-z0-9])("+escaped.join("|")+")(?=$|[^A-Za-z0-9])","gi");
 return String(html).replace(pattern,(match,prefix,word)=>prefix+'<strong class="teaching-term">'+word+'</strong>');
}

function buildNaturalLessonExplanation(l,units,details,coaching,emphasize){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const blocks=[];
 const add=(tag,html,attrs="")=>blocks.push("<"+tag+(attrs?" "+attrs:"")+">"+html+"</"+tag+">");
 const format=(value,unit)=>{
  const escaped=safe(value);
  const emphasized=emphasize?emphasize(escaped,unit||{},l):escaped;
  return emphasized.replace(/\n\s*\n/g,"</p><p>").replace(/\n/g," ");
 };
 const getPair=item=>{
  if(Array.isArray(item)&&item.length>=2)return [item[0],item[1]];
  if(typeof item==="string"){const m=item.match(/\\s+[—–]\\s+/);if(m){const i=item.indexOf(m[0]);return [item.slice(0,i).trim(),item.slice(i+m[0].length).trim()];}}
  if(item&&typeof item==="object"){const en=item.english||item.en||item.front||"",tr=item.turkish||item.tr||item.translation||item.meaning||"";if(en&&tr)return [en,tr];}
  return null;
 };
 const count=Math.max(units.length,details.length,1);
 for(let index=0;index<count;index++){
  const unit=units[index]||{};
  const detail=details[index]||[];
  const note=coaching[index]||[];
  const title=String(unit.topic||unit.h||unit.title||"").trim().replace(/^\s*\d+[.)]\s*/,"");
  const teaching=String(unit.e||detail[0]||(index===0?l.explain:"")||"").trim();
  const formula=String(unit.f||detail[1]||"").trim();
  const examples=Array.isArray(unit.x)?unit.x:(Array.isArray(detail[2])?detail[2]:[]);
  const context=String(unit.c||note[0]||"").trim();
  const mistake=String(unit.m||note[1]||"").trim();
  const practice=String(unit.t||note[2]||"").trim();
  if(title)add("h4",safe(title));
  if(teaching)add("p",format(teaching,unit));
  if(formula)add("p",format(formula,unit),'class="lesson-formula"');
  if(context)add("p",format(context,unit));
  if(mistake)add("p",format(mistake,unit));
  if(practice)add("p",format(practice,unit));
 }
 if(!blocks.length&&l.explain)add("p",safe(l.explain));
 return '<article class="lesson-topic-explanation">'+blocks.join("")+'</article>';
}
function buildA1Lesson01Content(l){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const explanation=[
  "<p><b>İlk tanışmada konuşmayı nasıl başlatırsın?</b> Önce kısa bir selam verirsin. <i>Hi</i> gündelik, <i>Hello</i> ise nötr ve her durumda güvenli bir selamdır. Ardından adını <i>I'm ...</i> veya <i>My name is ...</i> diyerek söylersin. Karşı tarafın adını öğrenmek için <i>What's your name?</i> diye sorabilirsin. İlk kez tanıştığında <i>Nice to meet you.</i> demek doğaldır. <i>I'm</i>, <i>I am</i> ifadesinin konuşmada çok kullanılan kısa biçimidir.</p>",
  "<p><b>Kimliğini ve durumunu anlatırken be fiilini kullanırsın.</b> İngilizcede <i>be</i> fiilinin biçimi özneye göre değişir: <i>I am</i>, <i>you are</i>, <i>he / she / it is</i>, <i>we are</i> ve <i>they are</i>. Kısaltmalar günlük konuşmada yaygındır: <i>I'm, you're, he's, she's, we're, they're</i>. Be fiili İngilizce cümlede atlanmaz; bu nedenle <i>I'm from Turkey</i> dersin, <i>I from Turkey</i> demezsin.</p>",
  "<p><b>Kişisel bilgileri verirken kalıpların anlamını birbirinden ayır.</b> Nereli olduğunu <i>I'm from + yer</i> ile, nerede yaşadığını <i>I live in + şehir</i> ile söylersin. Yaşını <i>I'm 28</i> veya <i>I'm 28 years old</i> biçiminde anlatırsın; Türkçedeki gibi <i>I have 28 years</i> denmez. Milliyet sıfatı tek başına kullanılır: <i>I'm Turkish</i>. Meslek veya öğrenci gibi tekil bir rolü isimle söylüyorsan <i>a / an</i> gerekir: <i>I'm a student</i>.</p>",
  "<p><b>Olumsuz cümle kurarken not kelimesini be fiilinden sonra getir.</b> Böylece <i>I'm not</i>, <i>he isn't</i>, <i>she isn't</i> ve <i>we aren't</i> gibi biçimler oluşur. Burada <i>do / does</i> kullanmazsın; çünkü cümlenin ana fiili be fiilidir. Örneğin <i>She isn't tired</i> doğrudur; <i>She doesn't be tired</i> yanlıştır.</p>",
  "<p><b>Soru sorarken be fiilini öznenin önüne al.</b> <i>You are ready.</i> cümlesi <i>Are you ready?</i> olur. Bilgi sorularında soru sözcüğü en başta yer alır: <i>Where are you from?</i> ve <i>How old are you?</i> Kısa cevapta özneyle be fiilini korursun: <i>Yes, I am.</i> veya <i>No, I'm not.</i> <i>Yes, I'm</i> tek başına doğru kısa cevap değildir.</p>"
 ].join("");
 const examples=[
  ["Hi!","Selam!"],
  ["Hello, I'm Ece.","Merhaba, ben Ece."],
  ["What's your name?","Adın ne?"],
  ["Nice to meet you.","Tanıştığıma memnun oldum."],
  ["I'm ready.","Hazırım."],
  ["She's from Turkey.","O Türkiye'den."],
  ["We're students.","Biz öğrenciyiz."],
  ["They're here.","Onlar burada."],
  ["I'm from Ankara.","Ankara'danım."],
  ["I'm 28 years old.","28 yaşındayım."],
  ["I live in Boston.","Boston'da yaşıyorum."],
  ["I'm a student.","Öğrenciyim."],
  ["I'm Turkish.","Türküm."],
  ["I'm not from the US.","ABD'den değilim."],
  ["She isn't tired.","O yorgun değil."],
  ["Are you a student?","Öğrenci misin?"],
  ["Yes, I am. / No, I'm not.","Evet. / Hayır."],
  ["Where are you from?","Nerelisin?"],
  ["How old are you?","Kaç yaşındasın?"]
 ];
 const exampleHtml=examples.map((item,i)=>'<article class="example sentence-example"><b class="sentence-en" lang="en-US">'+(i+1)+'. '+safe(item[0])+' <button type="button" class="speak-button" data-speak="'+safe(item[0])+'" aria-label="Yalnızca İngilizce cümleyi dinle">▶ Dinle</button></b><div class="sentence-translation-row"><span class="sentence-tr" lang="tr" hidden>'+safe(item[1])+'</span><button type="button" class="translation-toggle" data-translation-toggle aria-expanded="false">Türkçeyi göster</button></div></article>').join("");
 const emphasizedExplanation=highlightTeachingTerms(explanation,{topic:l.title,e:explanation,f:"",keyTerms:["Hi","Hello","I'm","My name is","What's your name","Nice to meet you","be","I am","you are","he is","she is","we are","they are","I'm from","I live in","years old","a student","I'm Turkish","I'm not","isn't","aren't","Are you","Where are you from","How old are you","Yes, I am","No, I'm not"]},l);
 return buildStandardLessonPanels('<h4>'+safe(l.title)+'</h4>'+emphasizedExplanation,exampleHtml);
}
function buildA1LessonContent(l){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const units=Array.isArray(l.content?.units)?l.content.units:(Array.isArray(l.units)?l.units:[]);
 const details=Array.isArray(l.content?.topicDetails)?l.content.topicDetails:(Array.isArray(topicDetails[l.id])?topicDetails[l.id]:[]);
 const coaching=Array.isArray(l.content?.topicCoaching)?l.content.topicCoaching:(Array.isArray(topicCoaching[l.id])?topicCoaching[l.id]:[]);
 const explanation=buildNaturalLessonExplanation(l,units,details,coaching,highlightTeachingTerms);
 const examples=[],seen=new Set();
 const addExample=item=>{
  let pair=null;
  if(Array.isArray(item))pair=[item[0],item[1]];
  else if(typeof item==="string"){const split=item.indexOf(" — ");if(split>=0)pair=[item.slice(0,split).trim(),item.slice(split+3).trim()];}
  else if(item&&typeof item==="object"){const en=item.english||item.en||item.front||"",tr=item.turkish||item.tr||item.translation||"";if(en&&tr)pair=[en,tr];}
  if(!pair)return;
  const en=String(pair[0]||"").trim(),tr=String(pair[1]||"").trim(),key=en.toLocaleLowerCase("en");
  if(!en||!tr||!/[A-Za-z]/.test(en)||seen.has(key))return;
  seen.add(key);examples.push([en,tr]);
 };
 units.forEach(unit=>(Array.isArray(unit?.x)?unit.x:[]).forEach(addExample));
 details.forEach(detail=>(Array.isArray(detail?.[2])?detail[2]:[]).forEach(addExample));
 (Array.isArray(l.examples)?l.examples:[]).forEach(addExample);
 const exampleHtml=examples.map((item,i)=>'<article class="example sentence-example"><b class="sentence-en" lang="en-US">'+(i+1)+'. '+safe(item[0])+' <button type="button" class="speak-button" data-speak="'+safe(item[0])+'" aria-label="Yalnızca İngilizce cümleyi dinle">▶ Dinle</button></b><div class="sentence-translation-row"><span class="sentence-tr" lang="tr" hidden>'+safe(item[1])+'</span><button type="button" class="translation-toggle" data-translation-toggle aria-expanded="false">Türkçeyi göster</button></div></article>').join("");
 return buildStandardLessonPanels('<h4>'+safe(l.title)+'</h4>'+explanation,exampleHtml);
}

function buildB1B2LessonContent(l){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const units=Array.isArray(l.content?.units)?l.content.units:(Array.isArray(l.units)?l.units:[]);
 const details=Array.isArray(l.content?.topicDetails)?l.content.topicDetails:(Array.isArray(topicDetails[l.id])?topicDetails[l.id]:[]);
 const coaching=Array.isArray(l.content?.topicCoaching)?l.content.topicCoaching:(Array.isArray(topicCoaching[l.id])?topicCoaching[l.id]:[]);
 const emphasize=(value,unit)=>{
  let html=value;
  const coreTerms=["Present Simple","Present Progressive","Present Continuous","Present Perfect","Present Perfect Simple","Present Perfect Progressive","Past Simple","Past Progressive","Past Continuous","Past Perfect","Past Perfect Simple","Past Perfect Progressive","Future Progressive","Future Perfect","Stative Verbs","Relative Clauses","Passive Voice","Reported Speech","Gerund","Infinitive","First Conditional","Second Conditional","Third Conditional","Zero Conditional","Causative","had better","would rather","should have","could have","might have","must have","can't have","have to","get used to","be used to","used to","although","even though","despite","in spite of","unless","as soon as","by the time","so that","in order to","as long as","provided that","whether or not","already","yet","ever","just","still","for","since","who","which","whose","where","when","while","before","after","until","because","however","therefore","as a result","so...that","such...that","V-ing","V3","have/has + V3","had + V3","will have + V3","will be + V-ing","have/get something done"];
  const terms=[unit?.topic,...(Array.isArray(unit?.targetTerms)?unit.targetTerms:[]),...(Array.isArray(unit?.keyTerms)?unit.keyTerms:[]),...(Array.isArray(unit?.vocab)?unit.vocab:[]),...coreTerms].map(x=>String(x||"").trim()).filter(Boolean).sort((a,b)=>b.length-a.length);
  for(const term of terms){
   const escaped=term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
   html=html.replace(new RegExp("(^|[^A-Za-z0-9])("+escaped+")(?=$|[^A-Za-z0-9])","gi"),(match,prefix,word)=>prefix+'<strong class="teaching-term">'+word+"</strong>");
  }
  return html;
 };
 const explanation=buildNaturalLessonExplanation(l,units,details,coaching,emphasize);
 const examples=[],seen=new Set();
 const addExample=item=>{
  let pair=null;
  if(Array.isArray(item)&&item.length>=2)pair=[item[0],item[1]];
  else if(typeof item==="string"){const split=item.match(/\s+[—–]\s+/);if(split){const at=item.indexOf(split[0]);pair=[item.slice(0,at).trim(),item.slice(at+split[0].length).trim()];}}
  else if(item&&typeof item==="object"){const en=item.english||item.en||item.front||"",tr=item.turkish||item.tr||item.translation||item.meaning||"";if(en&&tr)pair=[en,tr];}
  if(!pair)return;
  const en=String(pair[0]||"").trim(),tr=String(pair[1]||"").trim(),key=en.toLocaleLowerCase("en");
  if(!en||!tr||!/[A-Za-z]/.test(en)||seen.has(key))return;
  seen.add(key);examples.push([en,tr]);
 };
 units.forEach(unit=>(Array.isArray(unit?.x)?unit.x:[]).forEach(addExample));
 details.forEach(detail=>(Array.isArray(detail?.[2])?detail[2]:[]).forEach(addExample));
 (Array.isArray(l.examples)?l.examples:[]).forEach(addExample);
 const exampleHtml=examples.map((item,i)=>'<article class="example sentence-example"><b class="sentence-en" lang="en-US">'+(i+1)+'. '+safe(item[0])+' <button type="button" class="speak-button" data-speak="'+safe(item[0])+'" aria-label="Yalnızca İngilizce cümleyi dinle">▶ Dinle</button></b><div class="sentence-translation-row"><span class="sentence-tr" lang="tr" hidden>'+safe(item[1])+'</span><button type="button" class="translation-toggle" data-translation-toggle aria-expanded="false">Türkçeyi göster</button></div></article>').join("");
 return buildStandardLessonPanels('<h4>'+safe(l.title)+'</h4>'+explanation,exampleHtml);
}

function openLesson(id){
 const l=lessons.find(x=>x.id===id);if(!l)return;
 const levelLessons=lessons.filter(x=>x.level===l.level);
 const lessonCode=l.level+"-"+(levelLessons.findIndex(x=>x.id===l.id)+1);
 $("courseGrid").style.display="none";
 const lessonPanel=$("lessonDetail");
 lessonPanel.style.display="block";
 activeLesson=id;syncPathwayViewState();progress[id]=progress[id]||{};progress[id].started=true;save();
 const baseQuiz=getLessonQuiz(l);
  const lessonQuiz=[...baseQuiz,...buildSupplementalQuiz(l,baseQuiz.length)];
 const isStandardLevel=isPathwayStandardLevel(l.level);
 const isThreeWindowLesson=isStandardLevel;
 const phraseBank=id==="a1-09"?[]:(phraseBanks[id]||[]);
 const fourSkillHtml=buildFourSkillPractice(l);
 const dialogues=id==="a1-09"?[]:(modelDialogues[id]||[]);
 const listeningItems=id==="a1-09"?[]:(listeningPractice[id]||[]);
 const listeningHtml=listeningItems.length?'<section class="listening-practice"><h3>Dinleme çalışması</h3>'+listeningItems.map((item,i)=>'<article class="listening-item"><b>Dinleme '+(i+1)+': '+item.title+'</b><div class="listening-transcript" lang="en-US" id="listenTranscript'+i+'">'+item.text+'</div><div class="listening-controls"><button type="button" data-listen-transcript="'+i+'" aria-expanded="true" aria-controls="listenTranscript'+i+'">Metni gizle</button><button type="button" data-listen-play="'+i+'">Dinle</button><button type="button" data-listen-answer="'+i+'" aria-expanded="false" aria-controls="listenAnswer'+i+'">Cevabı göster</button></div><p class="listening-question" lang="en-US">'+item.question+'</p><p class="listening-answer" lang="en-US" id="listenAnswer'+i+'" hidden>Kontrol: '+item.answer+'</p></article>').join("")+'</section>':"";
 const dialogueSpeechText=value=>{const text=String(value||"");const colon=text.indexOf(":");return colon>=0&&colon<32?text.slice(colon+1).trim():text.trim();};
 const dialogueHtml=dialogues.length
  ? '<section class="model-dialogues"><h3>Örnek diyaloglar</h3><p class="phrase-intro">Her konuşma ayrı bir çalışma penceresidir. Dinle düğmesi yalnızca İngilizce cümleyi okur.</p>'+dialogues.map(d=>'<article class="model-dialogue inner-study-window"><h4>'+d.title+'</h4>'+d.turns.map(t=>'<div class="dialogue-turn"><div class="phrase-en" lang="en-US">'+t[0]+' <button type="button" class="speak-button" data-speak="'+dialogueSpeechText(t[0]).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")+'" aria-label="Yalnızca İngilizce cümleyi dinle">▶ Dinle</button></div><div class="phrase-tr" lang="tr">'+t[1]+'</div></div>').join("")+'</article>').join("")+'</section>'
  : "";

 function getPathwayPhraseMeaning(phrase){const contentDB=window.LINGUA_DATA||window.LEXIS_SHARED_DB;const entry=contentDB&&contentDB.getVocabulary(phrase);return entry&&entry.meaning?entry.meaning:"Türkçe karşılık merkezî sözlükte bulunamadı";}

const phraseBankHtml=phraseBank.length
  ? '<section class="phrase-bank"><h3>Gerçek konuşmada kullanacağın kalıplar</h3><p class="phrase-intro">Tek tek kelime ezberlemek yerine bu ifadeleri bir bütün olarak öğren. Önce İngilizcesini sesli söyle, sonra Türkçesini kontrol et.</p>'+phraseBank.map((p,i)=>'<article class="phrase-item inner-study-window"><div class="phrase-en" lang="en-US">'+(i+1)+'. '+p[0]+' <button type="button" class="speak-button" data-speak="'+p[0].replace(/"/g,'&quot;')+'" aria-label="İngilizce ifadeyi dinle">▶ Dinle</button></div><div class="phrase-tr" lang="tr">'+getPathwayPhraseMeaning(p[0])+'</div>'+(p[2]&&String(p[2]).trim()&&p[2]!=="undefined"?'<div class="phrase-context">'+p[2]+'</div>':"")+'</article>').join("")+'</section>'
  : "";

 const topicButtons=l.topics.map((t,i)=>'<button type="button" class="topic-button '+(i===0?"active":"")+'" data-lesson-topic="'+i+'" aria-pressed="'+(i===0?"true":"false")+'" aria-controls="lessonTopicContent">' +t+'</button>').join("");
 $("lessonDetail").classList.add("open");
 $("lessonDetail").setAttribute("aria-labelledby","lessonTitle");
 const lessonIntro=''+
  (isThreeWindowLesson?"":'<p><b>Ders hedefi:</b> '+l.goal+'</p><div class="example lesson-reinforcement"><b>Pekiştirme notu</b><p>'+(l.explain||((topicDetails[l.id]||[]).map(d=>d[0]).filter(Boolean).join(" "))||"Konuyu örnekler üzerinden yeniden kur. Her cümlede anlamı, kullanılan yapıyı ve fiil biçimini kendin açıklamaya çalış.")+'</p><p><b>Kendini sına:</b> Konu başlıklarını kapatıp bu derste öğrendiğin yapıyı kendi hayatından üç farklı cümlede kullan. Ardından örneklerle karşılaştır; yalnızca doğru cevabı değil, neden doğru olduğunu da açıklayabiliyor musun?</p></div>');
 const topicNavigation=isThreeWindowLesson?"":'<h3>Konular</h3><div class="filters lesson-topic-filters" id="lessonTopicFilters">'+topicButtons+'</div>';
 $("lessonDetail").innerHTML='<button type="button" class="lesson-return top" data-pathway-return aria-label="'+l.level+' derslerine dön"><span class="return-copy">← '+l.level+' Derslerine dön</span><span class="lesson-return-code">'+lessonCode+'</span></button>'+lessonIntro+topicNavigation+'<div id="lessonTopicContent"></div>'+'<section class="quiz inner-study-window" aria-label="Ders sonu testi"><h3>'+PATHWAY_LESSON_WINDOWS[2]+'</h3><div id="quizQuestions">'+lessonQuiz.map((q,i)=>'<div class="q" data-q="'+i+'" role="group" aria-labelledby="quizQuestion'+i+'"><p id="quizQuestion'+i+'">'+(i+1)+'. '+q.q+'</p>'+q.opts.map((o,j)=>'<button type="button" class="option '+(Number(progress[l.id]?.quizAnswers?.[i])===j?"selected":"")+'" data-answer="'+j+'" aria-pressed="'+(Number(progress[l.id]?.quizAnswers?.[i])===j?"true":"false")+'">'+o+'</button>').join("")+'<div class="feedback" id="feedback'+i+'"></div></div>').join("")+'</div><div class="quiz-actions"><button type="button" class="btn primary" id="checkQuiz">Testi değerlendir</button><button type="button" class="btn secondary" id="resetQuiz" hidden>Yenile</button>'+(lessons[lessons.findIndex(item=>item.id===l.id)+1]?'<button type="button" class="btn secondary" id="nextLessonButton">Sonraki Ders</button>':'')+'</div><div id="quizResult" class="feedback" aria-live="polite"></div></section>'+'<button type="button" class="lesson-return bottom lesson-bottom-back" data-pathway-return aria-label="'+l.level+' derslerine dön"><span class="return-copy">← '+l.level+' Derslerine dön</span></button>';
 lessonPanel.scrollTop=0;
 function showTopic(index){
  if(l.level==="A1"||l.level==="A2"){
   const lessonContent = l.id === "a1-09" ? buildA1Lesson01Content(l) : buildA1LessonContent(l);
   $("lessonTopicContent").innerHTML = lessonContent;
   return;
  }
  if(l.level==="B1"||l.level==="B2"){
   $("lessonTopicContent").innerHTML=buildB1B2LessonContent(l);
   return;
  }
  const topic=l.topics[index], unit=Array.isArray(l.units)?l.units[index]:null;
  const detail=topicDetails[l.id]?.[index]||(unit?[unit.e,unit.f,unit.x]:null);
  const coaching=topicCoaching[l.id]?.[index]||(unit?[unit.c,unit.m,unit.t]:[]);
  $("lessonTopicFilters").querySelectorAll("[data-lesson-topic]").forEach(x=>{const active=Number(x.dataset.lessonTopic)===index;x.classList.toggle("active",active);x.setAttribute("aria-pressed",String(active));});
  if(!detail){$("lessonTopicContent").innerHTML='<p class="feedback">Bu konu içeriği bulunamadı.</p>';return;}
  // topicDetails içindeki örnekler "English — Türkçe" biçiminde metin;
  // lessons içindeki örnekler ise [English, Türkçe] dizisidir. İkisini güvenle ayır.
  const topicExamples=detail[2].map(item=>{
   if(Array.isArray(item))return item;
   const split=item.indexOf(" — ");
   return split>=0?[item.slice(0,split).trim(),item.slice(split+3).trim()]:[item,"Çeviri kontrol edilmeli"];
  });
  // Genel ders örneklerini yalnızca ilk alt konuda göster; her konuda tekrar etme.
  const sharedExamples=(unit?[]:(Array.isArray(l.examples)?l.examples:[]))
   .filter((_,exampleIndex)=>exampleIndex%Math.max(1,l.topics.length)===index)
   .map(item=>{
    if(Array.isArray(item))return item;
    if(item&&typeof item==="object"){
     const english=item.english||item.en||item.front||"";
     const turkish=item.turkish||item.tr||item.translation||"";
     return english&&turkish?[String(english),String(turkish)]:null;
    }
    if(typeof item==="string"){
     const split=item.indexOf(" — ");
     return split>=0?[item.slice(0,split).trim(),item.slice(split+3).trim()]:null;
    }
    return null;
   }).filter(Boolean);
  // Unit examples are the source of truth for expanded lessons; avoid rendering
  // the same example twice when the normalized lesson.examples mirrors units.
  const exampleKey=value=>String(value[0]||"").trim().toLocaleLowerCase("en");
  const seenExamples=new Set();
  const examples=[...topicExamples,...sharedExamples].filter(value=>{
   const key=exampleKey(value);
   if(!key||seenExamples.has(key))return false;
   seenExamples.add(key);
   return true;
  });
  const clarity=topicClarity[l.id]?.[index]||"Önce cümlenin ne anlatmak istediğini belirle; sonra bu anlamı veren yapıyı seç.";
  const sequenceButton='<button type="button" class="btn secondary" data-speak-sequence="'+index+'">Örnekleri sırayla dinle</button>';
  $("lessonTopicContent").innerHTML=
   '<section class="topic-inner-window"><div class="example topic-subwindow"><div class="eyebrow">KONU ODAĞI</div><h3>'+topic+'</h3><p>'+detail[0]+'</p><p>'+clarity+'</p></div>'+
   '<h3>Cümle yapısı</h3><div class="example"><b class="formula">'+detail[1]+'</b><p>Formülü bir ezber listesi gibi değil, cümlenin iskeleti gibi düşün. Önce özneyi, sonra gereken yardımcı fiili, en son ana fiilin doğru biçimini yerleştir.</p></div>'+
   '<h3>Kullanım bağlamı</h3><div class="example"><p>'+(coaching[0]||"Yapıyı cümlenin anlamına ve konuşma bağlamına göre seç.")+'</p></div>'+
   sequenceButton+'<h3>Örnekler ve Türkçe karşılıkları</h3>'+examples.map(e=>'<div class="example sentence-example inner-study-window"><b class="sentence-en" lang="en-US">'+e[0]+' <button type="button" class="speak-button" data-speak="'+e[0].replace(/"/g,'&quot;')+'" aria-label="Örnek cümleyi dinle">▶ Dinle</button></b><span class="sentence-tr" lang="tr">'+e[1]+'</span></div>').join("")+
   '<h3>Sık yapılan hata</h3><div class="example"><p>'+(coaching[1]||"Yardımcı fiil ile ana fiilin görevlerini karıştırma; her ikisinin de biçimini ayrı ayrı kontrol et.")+'</p></div>'+
   
   '</section>';
 } showTopic(0);
 const nextLesson=lessons[lessons.findIndex(item=>item.id===l.id)+1];
 const nextLessonButton=$("nextLessonButton");
 if(nextLessonButton)nextLessonButton.onclick=()=>{
  openLesson(nextLesson.id);
  const nextPanel=$("lessonDetail");
  if(nextPanel){
   nextPanel.scrollTop=0;
   requestAnimationFrame(()=>nextPanel.scrollIntoView({block:"start",behavior:"auto"}));
  }
 };
 if($("lessonTitle"))$("lessonTitle").focus();
 if($("lessonTopicFilters"))$("lessonTopicFilters").onclick=e=>{const btn=e.target.closest("[data-lesson-topic]");if(btn)showTopic(Number(btn.dataset.lessonTopic));};
 if(lessonQuiz.some(q=>!isValidAssessmentQuestion(q))){$("quizResult").textContent="Bu dersin testinde eksik veya hatalı soru verisi var. İçerik denetimi gerekiyor.";$("quizResult").style.color="var(--gold)";$("checkQuiz").disabled=true;}
 $("checkQuiz").onclick=()=>checkQuiz(l);
 const savedAttempt=progress[l.id]?.lastAttempt;
 if(savedAttempt){
  $("quizResult").textContent="Son deneme: Doğru "+savedAttempt.correct+" · Boş "+savedAttempt.blank+" · Yanlış "+(savedAttempt.wrong?.length?savedAttempt.wrong.join("; "):"Yok")+(savedAttempt.complete?" · Puan: "+savedAttempt.score+"/100":" · Teste devam edebilirsin.");
  $("quizResult").style.color=savedAttempt.wrong?.length?"var(--gold)":"var(--green)";
 }
 if(progress[l.id]?.completed){
  $("quizQuestions").querySelectorAll(".option").forEach(button=>button.disabled=true);
  $("checkQuiz").disabled=true;
  $("checkQuiz").textContent="Test tamamlandı";
  $("resetQuiz").hidden=false;
 }
 $("resetQuiz").onclick=()=>{
  const saved={...(progress[l.id]||{})};
  delete saved.quizAnswers;
  delete saved.lastAttempt;
  delete saved.score;
  delete saved.knowledgeScore;
  delete saved.completed;
  delete saved.skills;
  progress[l.id]=saved;
  save();
  $("quizQuestions").querySelectorAll(".q").forEach(box=>{
   box.querySelectorAll(".option").forEach(button=>{
    button.disabled=false;
    button.classList.remove("selected");
    button.setAttribute("aria-pressed","false");
   });
   const feedback=box.querySelector(".feedback");
   if(feedback)feedback.textContent="";
  });
  $("checkQuiz").disabled=false;
  $("checkQuiz").textContent="Testi değerlendir";
  $("resetQuiz").hidden=true;
  $("quizResult").textContent="";
  renderCourses();
  $("quizQuestions").scrollIntoView({behavior:"smooth",block:"start"});
 };
}
function checkQuiz(l){
 const root=$("lessonDetail"),result=$("quizResult");
 if(!l||!root||!result)return;
 const baseQuiz=getLessonQuiz(l);
 const quiz=[...baseQuiz,...buildSupplementalQuiz(l,baseQuiz.length)];
 if(!quiz.length){result.textContent="Bu dersin test soruları yüklenemedi. Dersi yeniden açmayı dene.";return;}
 if(quiz.some(q=>!isValidAssessmentQuestion(q))){result.textContent="Test içeriğinde eksik veya hatalı soru verisi var. Sonuç kaydedilmedi.";result.style.color="var(--gold)";return;}
 let correct=0,answered=0,missing=false;const wrong=[];
 quiz.forEach((q,i)=>{const box=root.querySelector('[data-q="'+i+'"]'),selected=box?.querySelector(".option.selected"),feedback=$("feedback"+i);if(!box||!feedback){missing=true;return;}feedback.textContent="";if(selected){answered++;const ok=Number(selected.dataset.answer)===Number(q.a);if(ok)correct++;else wrong.push((i+1)+"-"+q.opts[q.a]);if(["A1","A2","B1"].includes(l.level))feedback.textContent=(ok?"Doğru. ":"Yanlış. Doğru cevap: "+q.opts[q.a]+". ")+q.why;}else if(["A1","A2","B1"].includes(l.level)){feedback.textContent="Boş bırakıldı. Doğru cevap: "+q.opts[q.a]+". "+q.why;}});
 if(missing){result.textContent="Test içeriğinde eksik soru alanı var. Dersi yeniden aç.";return;}
 const blank=quiz.length-answered;
 const answerSnapshot=quiz.map((q,i)=>{
  const selected=root.querySelector('[data-q="'+i+'"] .option.selected');
  return selected?Number(selected.dataset.answer):null;
 });
 const totalScore=answered===quiz.length?Math.round(correct/quiz.length*100):null;
 const passed=totalScore!==null&&totalScore>=70;
 progress[l.id]={...progress[l.id],started:true,quizAnswers:answerSnapshot,lastAttempt:{correct,answered,blank,total:quiz.length,wrong:wrong.slice(),score:totalScore,complete:blank===0},...(blank===0?{score:totalScore,knowledgeScore:totalScore,completed:passed,skills:l.skills||[l.category||"grammar"]}:{})};
 save();
 result.textContent="Doğru: "+correct+" · Boş: "+blank+" · Yanlış: "+(wrong.length?wrong.join("; "):"Yok");
 result.style.color=wrong.length?"var(--gold)":"var(--green)";
 if(blank>0)return;
 if(passed){root.querySelectorAll(".quiz .option").forEach(button=>button.disabled=true);$("checkQuiz").disabled=true;}
 renderCourses();
}
$("lessonDetail").addEventListener("click",e=>{const back=e.target.closest("[data-pathway-return]");if(back){e.preventDefault();closeLesson();}});
$("courseGrid").addEventListener("click",e=>{
 const tenseFlip=e.target.closest("[data-tense-flip]");
 if(tenseFlip){pathwayTenseFlipped=!pathwayTenseFlipped;pathwayTenseRender();return;}
 if(e.target.closest("[data-tense-prev]")){pathwayTenseMove(-1);return;}
 if(e.target.closest("[data-tense-next]")){pathwayTenseMove(1);return;}

 const home=e.target.closest("[data-pathway-home]");
 if(home){e.preventDefault();selectedTenseLibrary=false;selectedLevel=null;selectedUnit=null;renderCourses();$("courseGrid").scrollTop=0;return;}
 const tenseLibrary=e.target.closest("[data-tense-library]");
 if(tenseLibrary){selectedTenseLibrary=true;selectedLevel=null;selectedUnit=null;renderCourses();$("courseGrid").scrollTop=0;return;}
 const back=e.target.closest("[data-pathway-levels]");
 if(back){e.preventDefault();selectedLevel=null;selectedUnit=null;renderCourses();$("courseGrid").scrollTop=0;return;}
 const level=e.target.closest("[data-level]");
 if(level){selectedLevel=level.dataset.level;selectedTenseLibrary=false;selectedUnit=null;const grid=$("courseGrid");grid.scrollTop=0;renderCourses();grid.scrollTop=0;return;}
 const b=e.target.closest("[data-open]");if(b)openLesson(b.dataset.open);
});

$("courseGrid").addEventListener("change",e=>{
 if(e.target?.id==="pathwayTenseFilter"){pathwayTenseName=e.target.value;pathwayTenseIndex=0;pathwayTenseFlipped=false;pathwayTenseRender();}
});
// Capture translation-button clicks before nested lesson controls can intercept them.
$("lessonDetail").addEventListener("click",e=>{
 const target=e.target?.closest?.("[data-translation-toggle]");
 if(!target)return;
 const row=target.closest(".sentence-translation-row");
 const translation=row?.querySelector(".sentence-tr");
 if(!translation)return;
 translation.hidden=!translation.hidden;
 target.textContent=translation.hidden?"Türkçeyi göster":"Türkçeyi gizle";
 target.setAttribute("aria-expanded",String(!translation.hidden));
 e.preventDefault();
 e.stopImmediatePropagation();
},true);

$("lessonDetail").addEventListener("input",e=>{const field=e.target.closest("[data-skill-writing]");if(field&&activeLesson){progress[activeLesson]={...(progress[activeLesson]||{}),writingDraft:field.value};save();const status=field.closest(".writing-workshop")?.querySelector("[data-writing-status]");if(status)status.textContent="Kaydedildi."; }});

$("lessonDetail").addEventListener("click",e=>{
 const answer=e.target.closest("[data-skill-answer]");
 if(answer){const id=answer.getAttribute("aria-controls"),panel=id?$(id):null;if(!panel)return;panel.hidden=!panel.hidden;answer.textContent=panel.hidden?"Cevabı göster":"Cevabı gizle";answer.setAttribute("aria-expanded",String(!panel.hidden));return;}
 const transcript=e.target.closest("[data-skill-transcript]");
 if(transcript){const panel=transcript.closest(".skill-task")?.querySelector("[data-reading-listening-text]");if(!panel)return;panel.hidden=!panel.hidden;transcript.textContent=panel.hidden?"Metni Göster":"Metni Gizle";transcript.setAttribute("aria-expanded",String(!panel.hidden));return;}
 const listen=e.target.closest("[data-skill-listen]");
 if(listen){const text=listen.closest(".skill-task")?.querySelector(".listening-text")?.textContent||"";toggleLessonSpeech(listen,text,0.86);return;}
 const record=e.target.closest("[data-speaking-record]");
 if(record){
  const box=record.closest(".speaking-recorder"),play=box.querySelector("[data-speaking-play]");
  if(speakingRecorder&&speakingRecorder.state==="recording"){record.disabled=true;speakingRecorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){record.textContent="Kayıt desteklenmiyor";return;}
  record.disabled=true;
  navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
   speakingStream=stream;speakingChunks=[];
   const opts={};
   if(MediaRecorder.isTypeSupported("audio/mp4"))opts.mimeType="audio/mp4";
   else if(MediaRecorder.isTypeSupported("audio/webm;codecs=opus"))opts.mimeType="audio/webm;codecs=opus";
   speakingRecorder=new MediaRecorder(stream,opts);
   speakingRecorder.ondataavailable=ev=>{if(ev.data?.size)speakingChunks.push(ev.data);};
   speakingRecorder.onstop=()=>{
    const blob=new Blob(speakingChunks,{type:speakingRecorder.mimeType||"audio/webm"});
    if(speakingObjectUrl)URL.revokeObjectURL(speakingObjectUrl);
    speakingObjectUrl=URL.createObjectURL(blob);
    const player=box.querySelector("[data-speaking-playback]");
    player.src=speakingObjectUrl;play.disabled=false;
    record.disabled=false;record.textContent="Kaydı başlat";
    releaseSpeakingStream();
   };
   speakingRecorder.start();
   record.disabled=false;record.textContent="Kaydı durdur";play.disabled=true;
  }).catch(()=>{record.disabled=false;record.textContent="Kaydı başlat";});
  return;
 }
 const play=e.target.closest("[data-speaking-play]");
 if(play){const player=play.parentElement.querySelector("[data-speaking-playback]");if(!player.src)return;if(speakingAudio===player&&!player.paused){player.pause();play.textContent="Dinle";return;}if(speakingAudio&&speakingAudio!==player){speakingAudio.pause();}speakingAudio=player;player.currentTime=0;play.textContent="Durdur";player.onended=()=>{play.textContent="Dinle";};player.play().catch(()=>{play.textContent="Dinle";});return;}
});
$("lessonDetail").addEventListener("click",e=>{const sequence=e.target.closest("[data-speak-sequence]");
 if(sequence){
  const lesson=lessons.find(x=>x.id===activeLesson);
  const index=Number(sequence.dataset.speakSequence);
  const unit=lesson?.units?.[index];
  const detail=topicDetails[activeLesson]?.[index];
  const raw=unit?.x||detail?.[2]||[];
  const sentences=raw.map(item=>Array.isArray(item)?item[0]:String(item).split(" — ")[0]);
  playLessonSequence(sequence,sentences);return;
 }
 const speak=e.target.closest("[data-speak]");if(speak){const phrase=speak.dataset.speak;if(!phrase)return;toggleLessonSpeech(speak,phrase,0.88);return;}const play=e.target.closest("[data-listen-play]");if(play){const item=listeningPractice[activeLesson]?.[Number(play.dataset.listenPlay)];if(!item)return;toggleLessonSpeech(play,item.text,0.88);return;}const transcript=e.target.closest("[data-listen-transcript]");if(transcript){const panel=$("listenTranscript"+transcript.dataset.listenTranscript);if(panel){panel.hidden=!panel.hidden;transcript.textContent=panel.hidden?"Metni göster":"Metni gizle";}return;}const answer=e.target.closest("[data-listen-answer]");if(answer){const panel=$("listenAnswer"+answer.dataset.listenAnswer);if(panel){panel.hidden=!panel.hidden;answer.textContent=panel.hidden?"Cevabı göster":"Cevabı gizle";answer.setAttribute("aria-expanded",String(!panel.hidden));}return;}const b=e.target.closest("[data-answer]");if(!b)return;const box=b.closest(".q");box.querySelectorAll(".option").forEach(x=>{x.classList.remove("selected");x.setAttribute("aria-pressed","false");});b.classList.add("selected");b.setAttribute("aria-pressed","true");if(activeLesson){const questionIndex=Number(box.dataset.q);const saved=progress[activeLesson]||{};const answers=Array.isArray(saved.quizAnswers)?saved.quizAnswers.slice():[];answers[questionIndex]=Number(b.dataset.answer);saved.quizAnswers=answers;delete saved.lastAttempt;progress[activeLesson]=saved;save();const result=$("quizResult");if(result)result.textContent=""}});


renderCourses();

