(function(){
  function activatePage(id){
    const target=document.getElementById(id);
    if(!target||!target.classList.contains("page")) return;
    document.querySelectorAll(".page").forEach(section=>section.classList.toggle("hidden",section!==target));
    document.querySelectorAll("#tabs [data-page]").forEach(button=>button.classList.toggle("active",button.dataset.page===id));
  }
  document.addEventListener("click",function(event){
    const tab=event.target.closest("#tabs [data-page]");
    if(tab){activatePage(tab.dataset.page);return;}
    const shortcut=event.target.closest("[data-go]");
    if(shortcut) activatePage(shortcut.dataset.go);
  });
})();

/* ---- Next original inline script ---- */

const lessons=(window.LINGUA_DATA&&window.LINGUA_DATA.getCollection("stories"))||window.A2_STORIES;
window.getSharedStoryTerm=function(item){return typeof item==="string"?item:item[0]};
window.getSharedStoryMeaning=function(item){
 const term=window.getSharedStoryTerm(item);
 const localMeaning=Array.isArray(item)?item[1]:"";
 if(localMeaning)return localMeaning;
 const entry=window.LEXIS_SHARED_DB&&window.LEXIS_SHARED_DB.getVocabulary(term);
 return entry?entry.meaning:"Anlam henüz eklenmedi";
};
if(Array.isArray(lessons)){
 lessons.forEach(story=>{
  if(!Array.isArray(story.questions)) return;
  story.questions.forEach(question=>{
   if(typeof question.c==="string"&&Array.isArray(question.a)){
    const correctText=question.c;
    const correctIndex=question.a.findIndex(option=>String(option).trim().toLowerCase()===correctText.trim().toLowerCase());
    if(correctIndex>=0){
     question.c=correctIndex;
     if(typeof question.why==="number") question.why="Doğru cevap: "+correctText;
    }
   }
  });
 });
}
let state={read:0,correct:0,answered:0,readDone:[],days:[],doneToday:[]};try{state={...state,...((window.LEARNING_PLATFORM_DB&&window.LEARNING_PLATFORM_DB.getModule("context"))||JSON.parse(localStorage.getItem("coach-state")||"{}"))}}catch(e){}if(!Array.isArray(state.readDone))state.readDone=[];if(!Array.isArray(state.days))state.days=[];if(!Array.isArray(state.doneToday))state.doneToday=[];if(!state.levelTrack||typeof state.levelTrack!=="object")state.levelTrack={reads:[],answered:0,correct:0};if(!Array.isArray(state.levelTrack.reads))state.levelTrack.reads=[];if(!Number.isFinite(state.levelTrack.answered))state.levelTrack.answered=0;if(!Number.isFinite(state.levelTrack.correct))state.levelTrack.correct=0;
// Preserve learner progress when stories move into CEFR order.
(function remapStoryProgress(){
 const map=window.CONTEXT_STORY_INDEX_REMAP;
 if(!Array.isArray(map)||!map.length)return;
 const remapIndex=value=>Number.isInteger(Number(value))&&map[Number(value)]!==undefined?map[Number(value)]:value;
 const remapList=value=>Array.isArray(value)?value.map(remapIndex):value;
 state.read=remapIndex(state.read);
 state.readDone=remapList(state.readDone);
 state.levelTrack.reads=remapList(state.levelTrack.reads);
 for(const key of ["storyDrafts","storyAttempts","storyResults"]){
  if(state[key]&&typeof state[key]==="object"&&!Array.isArray(state[key])){
   const next={};Object.keys(state[key]).forEach(oldKey=>{next[String(remapIndex(oldKey))]=state[key][oldKey]});state[key]=next;
  }
 }
 save();
})();
const $=id=>document.getElementById(id);function save(){if(window.LEARNING_PLATFORM_DB)window.LEARNING_PLATFORM_DB.setModule("context",state);else localStorage.setItem("coach-state",JSON.stringify(state))}
function today(){return new Date().toISOString().slice(0,10)}function touch(){if(!state.days.includes(today()))state.days.push(today());save()}
function level(){const t=state.levelTrack,reads=t.reads.length,answered=t.answered,accuracy=answered?t.correct/answered:0;if(reads>=20&&answered>=35&&accuracy>=.80)return "B1+";if(reads>=12&&answered>=20&&accuracy>=.75)return "B1";if(reads>=5&&answered>=8&&accuracy>=.65)return "A2+";return "A2 Başlangıç"}
function levelProgress(){const t=state.levelTrack,reads=t.reads.length,answered=t.answered,accuracy=answered?t.correct/answered:0;const current=level();if(current==="B1+")return {pct:100,detail:"B1+ düzeyine ulaştın."};let r,a,p,next;if(current==="A2 Başlangıç"){r=5;a=8;p=.65;next="A2+"}else if(current==="A2+"){r=12;a=20;p=.75;next="B1"}else{r=20;a=35;p=.80;next="B1+"}const pct=Math.round(Math.min(reads/r,answered/a,accuracy/p)*100);return {pct:Math.max(0,Math.min(99,pct)),detail:next+" için "+reads+"/"+r+" yeni okuma, "+answered+"/"+a+" yeni test sorusu ve %"+Math.round(accuracy*100)+" başarı (hedef %"+Math.round(p*100)+")"} }
function page(p){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("hidden",x.id!==p));document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("active",x.dataset.page===p));}
function markTask(k){const key=today()+":"+k;if(!state.doneToday.includes(key))state.doneToday.push(key);save()}
function speakVocabWord(word){if(!("speechSynthesis" in window))return;storySpeechRun++;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else window.speechSynthesis.cancel();const u=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(word,{rate:.94}):new SpeechSynthesisUtterance(word);u.lang="en-US";u.rate=.94;u.pitch=1.0;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.speak(u);else window.speechSynthesis.speak(u)}
function renderRead(){const l=lessons[state.read%lessons.length];$("readMeta").textContent="Öykü "+(state.read+1)+" / "+lessons.length+" · "+l.level+" · "+l.text.split(" ").length+" kelime";$("readTitle").textContent=l.title;
 $("readText").textContent=l.text;
 $("readMeta").textContent="Metin "+(state.read+1)+" · "+l.text.split(" ").length+" kelime";if($("storyFocus"))$("storyFocus").textContent=window.LINGUA_TEACHING?window.LINGUA_TEACHING.storyPrompt(l):"";$("readText").textContent=l.text;$("readTranslation").textContent=l.tr;$("readTranslation").style.display="none";$("showTranslation").textContent="Translate";$("showTranslation").setAttribute("aria-expanded","false");const vocab=$("vocab");vocab.innerHTML="";l.words.forEach(w=>{const word=window.getSharedStoryTerm(w);const button=document.createElement("button");button.type="button";button.className="word vocab-word";button.setAttribute("aria-label",word+" kelimesini İngilizce dinle");const term=document.createElement("b");term.textContent=word;const meaning=document.createElement("span");meaning.textContent=window.getSharedStoryMeaning(w);button.append(term,meaning);button.addEventListener("click",()=>speakVocabWord(word));vocab.appendChild(button)})}
function chooseEnglishVoice(){
 return window.LINGUA_SPEECH?window.LINGUA_SPEECH.americanVoice():null;
}
let storySpeechRun=0;
function speakEnglishWithPauses(text,pauseMs=650){const run=++storySpeechRun;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else window.speechSynthesis.cancel();const parts=text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[text];let i=0;function next(){if(run!==storySpeechRun||i>=parts.length)return;const part=parts[i++].trim();if(!part){next();return;}const u=window.LINGUA_SPEECH?window.LINGUA_SPEECH.create(part,{rate:.94}):new SpeechSynthesisUtterance(part);u.lang="en-US";u.rate=.94;u.pitch=1.0;u.onend=()=>{if(run===storySpeechRun){if(i<parts.length)setTimeout(next,pauseMs);else if(storySpeechButton){storySpeechButton.textContent="Listen";storySpeechButton.setAttribute("aria-pressed","false");storySpeechButton=null;}}};u.onerror=()=>{if(run===storySpeechRun&&storySpeechButton){storySpeechButton.textContent="Listen";storySpeechButton.setAttribute("aria-pressed","false");storySpeechButton=null;}};if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.speak(u);else window.speechSynthesis.speak(u)}next()}
let storyAudio=null,storySpeechButton=null;
function stopStoryPlayback(){storySpeechRun++;if(window.LINGUA_SPEECH)window.LINGUA_SPEECH.cancel();else if("speechSynthesis" in window)window.speechSynthesis.cancel();if(storyAudio){storyAudio.pause();storyAudio.currentTime=0;}if(storySpeechButton){storySpeechButton.textContent="Listen";storySpeechButton.setAttribute("aria-pressed","false");storySpeechButton=null;}}
$("listenStory").onclick=()=>{
 const button=$("listenStory"),current=lessons[state.read%lessons.length];
 if(storySpeechButton===button){stopStoryPlayback();return;}
 stopStoryPlayback();storySpeechButton=button;button.textContent="Stop";button.setAttribute("aria-pressed","true");
 if(current.audioFile){
   storyAudio=new Audio(current.audioFile);
   storyAudio.onended=()=>{if(storySpeechButton===button){button.textContent="Listen";button.setAttribute("aria-pressed","false");storySpeechButton=null;}};
   storyAudio.play().catch(()=>{button.textContent="Listen";button.setAttribute("aria-pressed","false");storySpeechButton=null;$("readMeta").textContent="Ses dosyası açılamadı. Dosyanın uygulamaya yüklendiğini kontrol et.";});
   return;
 }
 if(!("speechSynthesis" in window)){button.textContent="Listen";button.setAttribute("aria-pressed","false");storySpeechButton=null;$("readMeta").textContent="Bu tarayıcı seslendirmeyi desteklemiyor.";return;}
 speakEnglishWithPauses(current.text,700)
};
$("showTranslation").onclick=()=>{const el=$("readTranslation");const show=el.style.display==="none";el.style.display=show?"block":"none";$("showTranslation").textContent=show?"Hide":"Translate";$("showTranslation").setAttribute("aria-expanded",String(show))};
$("nextRead").onclick=()=>{if(!state.readDone.includes(state.read))state.readDone.push(state.read);if(!state.levelTrack.reads.includes(state.read))state.levelTrack.reads.push(state.read);stopStoryPlayback();state.read=(state.read+1)%lessons.length;markTask("read");touch();save();renderRead()};
$("prevRead").onclick=()=>{stopStoryPlayback();state.read=(state.read-1+lessons.length)%lessons.length;renderRead()};
$("prevReadTop").onclick=()=>{$("prevRead").click()};
$("nextReadTop").onclick=()=>{$("nextRead").click()};



// Öykü ekranının ilk çizimi aşağıdaki renderStory fonksiyonunda yapılır.

/* ---- Next original inline script ---- */

(function(){

const $=id=>document.getElementById(id);
function renderStory(){
 state.read=((Number(state.read)||0)%lessons.length+lessons.length)%lessons.length;
 const l=lessons[state.read];
 const position=$("storyPosition");
 if(position)position.textContent="Öykü "+(state.read+1)+" / "+lessons.length+" · "+(l.level||"A2");
 $("readMeta").textContent="Öykü "+(state.read+1)+" / "+lessons.length+" · "+l.text.trim().split(/\s+/).filter(Boolean).length+" kelime";
 const levelCode=String(l.level||"A2").toUpperCase().replace(/\s+.*/,"");
 $("storyLevelBadge").textContent=levelCode;
 $("readTitle").textContent=l.title;
 if($("storyFocus"))$("storyFocus").textContent="";
 $("readText").textContent=l.text;
 
 $("readTranslation").textContent=l.tr;
 $("readTranslation").style.display="none";
 $("showTranslation").textContent="Translate";$("showTranslation").setAttribute("aria-expanded","false");
 const vocab=$("vocab");vocab.replaceChildren();
 try{
  const words=Array.isArray(l.words)?l.words:[];
  const storyText=String(l.text||"").toLocaleLowerCase("en-US");
  const orderedWords=words.map((w,i)=>{
   const term=String(window.getSharedStoryTerm(w)||"").trim().replace(/\\s+/g," ");
   const escaped=term.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\  const words=Array.isArray(l.words)?l.words:[];
  const storyText=String(l.text||"").toLocaleLowerCase("en");
  const orderedWords=words.map((w,i)=>{const term=window.getSharedStoryTerm(w);return {w,term,i,pos:storyText.indexOf(String(term).toLocaleLowerCase("en"))}}).sort((a,b)=>{const ap=a.pos<0?Number.MAX_SAFE_INTEGER:a.pos;const bp=b.pos<0?Number.MAX_SAFE_INTEGER:b.pos;return ap-bp||a.i-b.i;});
  const addVocabularyGroup=(label,items)=>{
   if(!items.length)return;
   const heading=document.createElement("h3");heading.className="vocab-group-title";heading.textContent=label;vocab.append(heading);
   items.forEach(({w,term})=>{const b=document.createElement("button");b.type="button";b.className="word vocab-word";b.setAttribute("aria-label",term+" ifadesini İngilizce dinle");const a=document.createElement("b");a.textContent=term;const m=document.createElement("span");m.textContent=window.getSharedStoryMeaning(w);b.append(a,m);b.onclick=()=>speakVocabWord(term);vocab.append(b)});
  };
  addVocabularyGroup("Useful expressions",orderedWords.filter(item=>String(item.term).trim().includes(" ")));
  addVocabularyGroup("Key words",orderedWords.filter(item=>!String(item.term).trim().includes(" ")));
  if(!words.length)vocab.textContent="Bu hikâyenin kelime listesi yüklenemedi.";");
   const match=escaped?new RegExp("(?<![a-z])"+escaped+"(?![a-z])","i").exec(storyText):null;
   return {w,term,i,pos:match?match.index:-1};
  }).filter(item=>item.term&&item.pos>=0)
    .sort((a,b)=>a.pos-b.pos||a.i-b.i);
  orderedWords.forEach(({w,term})=>{
   const b=document.createElement("button");b.type="button";b.className="word vocab-word";
   b.setAttribute("aria-label",term+" ifadesini İngilizce dinle");
   const a=document.createElement("b");a.textContent=term;
   const m=document.createElement("span");m.textContent=window.getSharedStoryMeaning(w);
   b.append(a,m);b.onclick=()=>speakVocabWord(term);vocab.append(b);
  });
  if(!orderedWords.length)vocab.textContent="Bu hikâyenin kelime listesi yüklenemedi.";
 }catch(error){console.error("Kelime listesi çizilemedi:",error);vocab.textContent="Kelime listesi yüklenirken hata oluştu."}
 try{renderQuestion()}catch(error){console.error("Sorular çizilemedi:",error);$("storyQuestions").textContent="Sorular yüklenirken hata oluştu."}
 $("nextRead").textContent="Next Story";
 
}
function getValidStoryQuestions(story){
 const questions=story&&Array.isArray(story.questions)?story.questions:[];
 const valid=questions.length>0&&questions.every(q=>q&&typeof q.q==="string"&&q.q.trim().length>0&&Array.isArray(q.a)&&q.a.length>=2&&q.a.every(option=>typeof option==="string"&&option.trim().length>0)&&new Set(q.a.map(option=>option.trim().toLocaleLowerCase("en-US"))).size===q.a.length&&Number.isInteger(Number(q.c))&&Number(q.c)>=0&&Number(q.c)<q.a.length&&typeof q.why==="string"&&q.why.trim().length>0);
 return valid?questions:[];
}
function renderQuestion(){
 const questions=getValidStoryQuestions(lessons[state.read]);
 $("storyQuestionCount").textContent=questions.length+" çoktan seçmeli soru. Tüm soruları yanıtladıktan sonra testi değerlendir.";
 const root=$("storyQuestions");root.replaceChildren();
 if(!questions.length){root.textContent="Bu hikâyenin soruları yüklenemedi.";return;}
 questions.forEach((q,i)=>{
  const box=document.createElement("article");box.className="q";box.dataset.q=String(i);box.setAttribute("role","group");box.setAttribute("aria-labelledby","storyQuestionTitle"+i);
  const title=document.createElement("p");title.id="storyQuestionTitle"+i;title.textContent=(i+1)+". "+q.q;box.append(title);
  q.a.forEach((option,j)=>{const b=document.createElement("button");b.type="button";b.className="option";b.dataset.answer=String(j);const savedAnswer=state.storyDrafts?.[state.read]?.[i];if(Number(savedAnswer)===j){b.classList.add("selected");b.setAttribute("aria-pressed","true");}else b.setAttribute("aria-pressed","false");b.textContent=option;b.addEventListener("click",()=>{box.querySelectorAll(".option").forEach(x=>{x.classList.remove("selected");x.setAttribute("aria-pressed","false");});b.classList.add("selected");b.setAttribute("aria-pressed","true");if(!state.storyDrafts)state.storyDrafts={};if(!Array.isArray(state.storyDrafts[state.read]))state.storyDrafts[state.read]=[];state.storyDrafts[state.read][i]=j;if(state.storyAttempts)delete state.storyAttempts[state.read];save();});box.append(b)});
  const feedback=document.createElement("div");feedback.className="feedback";feedback.id="storyFeedback"+i;feedback.setAttribute("role","status");feedback.setAttribute("aria-live","polite");feedback.setAttribute("aria-atomic","true");feedback.setAttribute("aria-label","Soru "+(i+1)+" geri bildirimi");box.append(feedback);root.append(box);
 });
 $("storyFeedback").textContent="";$("storyFeedback").setAttribute("role","status");$("storyFeedback").setAttribute("aria-live","polite");$("storyCheck").disabled=false;$("storyCheck").textContent="Check Answers";
 const completed=state.storyResults?.[state.read];
 const attempt=state.storyAttempts?.[state.read];
 if(completed?.complete){
  $("storyFeedback").textContent="Kaydedilmiş sonuç: "+completed.correct+"/"+completed.total+" doğru · %"+completed.score;
  $("storyCheck").disabled=true;$("storyCheck").textContent="Test Completed";
  root.querySelectorAll(".option").forEach(button=>button.disabled=true);
 }else if(attempt){
  $("storyFeedback").textContent="Son deneme: Doğru "+attempt.correct+" · Boş "+attempt.blank+" · Yanlış "+(attempt.wrong.length?attempt.wrong.join("; "):"Yok")+" · Kalan soruları yanıtlayıp tekrar değerlendir.";
 }
}
$("storyCheck").onclick=()=>{
 if($("storyCheck").disabled)return;
 const questions=getValidStoryQuestions(lessons[state.read]);let correct=0,answeredCount=0;const wrong=[];
 if(!questions.length){$("storyFeedback").textContent="Bu öykünün soru verileri eksik veya hatalı. Sonuç kaydedilmedi.";$("storyFeedback").style.color="var(--bad)";return;}
 questions.forEach((q,i)=>{const box=$("storyQuestions").querySelector('[data-q="'+i+'"]');const selected=box.querySelector(".option.selected");const feedback=$("storyFeedback"+i);
 feedback.classList.remove("correct","wrong","unanswered");
 if(selected){answeredCount++;const ok=Number(selected.dataset.answer)===Number(q.c);if(ok){correct++;feedback.textContent="Doğru.";feedback.classList.add("correct");feedback.dataset.result="correct";}else{wrong.push((i+1)+"-"+q.a[q.c]);feedback.textContent="Yanlış. Doğru yanıt: "+q.a[q.c];feedback.classList.add("wrong");feedback.dataset.result="wrong";}}else{feedback.textContent="Yanıtlanmadı. Doğru yanıt: "+q.a[q.c];feedback.classList.add("unanswered");feedback.dataset.result="unanswered";}
 });
 const blank=questions.length-answeredCount;
 if(!state.storyAttempts)state.storyAttempts={};
 state.storyAttempts[state.read]={correct,answered:answeredCount,blank,total:questions.length,wrong:wrong.slice(),complete:blank===0,score:blank===0?Math.round(correct/questions.length*100):null};
 save();
 $("storyFeedback").textContent="Doğru: "+correct+" · Boş: "+blank+" · Yanlış: "+(wrong.length?wrong.join("; "):"Yok");
 $("storyFeedback").style.color=wrong.length?"var(--bad)":"var(--good)";
 if(blank>0)return;
 const score=Math.round(correct/questions.length*100);
 if(!state.storyResults)state.storyResults={};
 if(!Array.isArray(state.readDone))state.readDone=[];if(!state.readDone.includes(state.read))state.readDone.push(state.read);
 if(!Array.isArray(state.levelTrack.reads))state.levelTrack.reads=[];if(!state.levelTrack.reads.includes(state.read))state.levelTrack.reads.push(state.read);
 state.storyResults[state.read]={complete:true,score,total:questions.length,correct};
 state.storyAttempts[state.read]={correct,answered:answeredCount,blank:0,total:questions.length,wrong:wrong.slice(),complete:true,score};
 const completedResults=Object.values(state.storyResults).filter(x=>x&&x.complete);
 state.levelTrack.answered=completedResults.reduce((n,x)=>n+(Number(x.total)||0),0);
 state.levelTrack.correct=completedResults.reduce((n,x)=>n+(Number.isFinite(Number(x.correct))?Number(x.correct):Math.round((Number(x.score)||0)*(Number(x.total)||0)/100)),0);
 state.answered=state.levelTrack.answered;state.correct=state.levelTrack.correct;
 markTask("read");touch();save();
 $("storyCheck").disabled=true;$("storyCheck").textContent="Test Completed";
 $("storyQuestions").querySelectorAll(".option").forEach(b=>b.disabled=true);
};
$("nextRead").onclick=()=>{state.read=(state.read+1)%lessons.length;save();renderRead()};


renderRead=renderStory;
const storyPositionButton=$("storyPosition");
const storyList=$("storyList");
function closeStoryList(){
 if(!storyList||!storyPositionButton)return;
 storyList.hidden=true;
 storyPositionButton.setAttribute("aria-expanded","false");
}
function toggleStoryList(){
 if(!storyList||!storyPositionButton)return;
 const opening=storyList.hidden;
 if(!opening){closeStoryList();return;}
 storyList.replaceChildren();
 lessons.forEach((story,index)=>{
  const option=document.createElement("button");
  option.type="button";
  option.className="story-list-option";
  option.setAttribute("role","option");
  option.setAttribute("aria-selected",String(index===state.read));
  option.textContent=(index+1)+". "+story.title;
  option.addEventListener("click",()=>{
   state.read=index;
   stopStoryPlayback();
   save();
   renderStory();
   closeStoryList();
   scrollContextPageToStart();
  });
  storyList.append(option);
 });
 storyList.hidden=false;
 storyPositionButton.setAttribute("aria-expanded","true");
}
storyPositionButton?.addEventListener("click",toggleStoryList);
document.addEventListener("click",event=>{
 if(storyList&&!storyList.hidden&&!event.target.closest("#storyPosition")&&!event.target.closest("#storyList"))closeStoryList();
});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeStoryList();});
function scrollContextPageToStart(){
 const panel=$("reading")?.querySelector(".panel");
 const shell=document.querySelector("body.context-page > .module-shell");
 const reset=()=>{
  const targets=new Set([shell,document.scrollingElement,document.documentElement,document.body]);
  document.querySelectorAll("body.context-page *").forEach(node=>{
   const style=window.getComputedStyle?window.getComputedStyle(node):null;
   if(node.scrollHeight>node.clientHeight+1||(style&&/(auto|scroll)/.test(style.overflowY)))targets.add(node);
  });
  targets.forEach(target=>{if(!target)return;target.scrollTop=0;if(typeof target.scrollTo==="function")target.scrollTo(0,0);});
  if(panel&&typeof panel.scrollIntoView==="function")panel.scrollIntoView({block:"start",behavior:"auto"});
 };
 reset();
 requestAnimationFrame(()=>{reset();requestAnimationFrame(reset);});
 window.setTimeout(reset,100);
}
function navigateStory(delta){
 const total=lessons.length;
 if(!total)return;
 const current=((Number(state.read)||0)%total+total)%total;
 if(delta>0){
  if(!state.readDone.includes(current))state.readDone.push(current);
  if(!state.levelTrack.reads.includes(current))state.levelTrack.reads.push(current);
  markTask("read");
  touch();
 }
 state.read=(current+delta+total)%total;
 stopStoryPlayback();
 save();
 renderStory();
 scrollContextPageToStart();
}
$("prevRead").onclick=()=>navigateStory(-1);
$("nextRead").onclick=()=>navigateStory(1);
$("prevReadTop").onclick=()=>navigateStory(-1);
$("nextReadTop").onclick=()=>navigateStory(1);

renderRead();

})();
