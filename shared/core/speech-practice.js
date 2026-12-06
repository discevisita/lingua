(function(){
 "use strict";
 const STORAGE_KEY="lingua-speech-settings-v1";
 function readSettings(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}")}catch(e){return {}}}
 function saveSettings(value){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(value))}catch(e){}}
 function voices(){
  if(!("speechSynthesis" in window))return [];
  return window.speechSynthesis.getVoices().filter(v=>/^en(-|$)/i.test(v.lang)).sort((a,b)=>{
   const au=/^en-US$/i.test(a.lang)?0:1,bu=/^en-US$/i.test(b.lang)?0:1;
   return au-bu||a.name.localeCompare(b.name);
  });
 }
 function chooseVoice(){
  const list=voices(),settings=readSettings();
  return list.find(v=>v.name===settings.voice)||list.find(v=>/^en-US$/i.test(v.lang))||list[0]||null;
 }
 function getRate(){
  const rate=Number(readSettings().rate);
  return Number.isFinite(rate)&&rate>=0.65&&rate<=1.15?rate:0.88;
 }
 function mountControls(){
  const host=document.getElementById("linguaSpeechControls");
  if(!host)return;
  const settings=readSettings();
  host.innerHTML='<div class="lingua-speech-settings"><label>Ses (Amerikan İngilizcesi)<select id="linguaSpeechVoice" aria-label="İngilizce ses seç"></select></label><label>Konuşma hızı<select id="linguaSpeechRate" aria-label="Konuşma hızı"><option value="0.72">Yavaş</option><option value="0.88">Doğal – yavaş</option><option value="1">Normal</option><option value="1.08">Biraz hızlı</option></select></label><p>Listede cihazında yüklü olan İngilizce sesler görünür. Ses seçenekleri cihaza ve tarayıcıya göre değişir.</p></div>';
  const voiceSelect=document.getElementById("linguaSpeechVoice"),rateSelect=document.getElementById("linguaSpeechRate");
  function refresh(){
   const current=voiceSelect.value||settings.voice||"";
   const list=voices();
   voiceSelect.replaceChildren();
   if(!list.length){const option=document.createElement("option");option.value="";option.textContent="Tarayıcının varsayılan sesi";voiceSelect.append(option);}
   else list.forEach(v=>{const option=document.createElement("option");option.value=v.name;option.textContent=v.name+" · "+v.lang;voiceSelect.append(option)});
   if(current&&[...voiceSelect.options].some(o=>o.value===current))voiceSelect.value=current;
   else {const us=list.find(v=>/^en-US$/i.test(v.lang));if(us)voiceSelect.value=us.name;}
  }
  refresh();
  if("speechSynthesis" in window)window.speechSynthesis.addEventListener?.("voiceschanged",refresh);
  rateSelect.value=String(settings.rate||"0.88");
  voiceSelect.addEventListener("change",()=>saveSettings({...readSettings(),voice:voiceSelect.value}));
  rateSelect.addEventListener("change",()=>saveSettings({...readSettings(),rate:rateSelect.value}));
 }
 function speak(text,options={}){
  if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return null;
  const utterance=new SpeechSynthesisUtterance(String(text||""));
  const voice=chooseVoice();utterance.lang="en-US";utterance.rate=options.rate||getRate();utterance.pitch=1;
  if(voice)utterance.voice=voice;
  if(options.onend)utterance.onend=options.onend;
  if(options.onerror)utterance.onerror=options.onerror;
  window.speechSynthesis.speak(utterance);return utterance;
 }
 function compareWords(expected,actual){
  const clean=s=>String(s||"").toLowerCase().replace(/[^a-z0-9' ]/g," ").split(/\s+/).filter(Boolean);
  const a=clean(expected),b=clean(actual);if(!a.length)return 0;
  const prev=new Array(b.length+1).fill(0),rows=[prev];
  for(let i=1;i<=a.length;i++){const row=new Array(b.length+1).fill(0);row[0]=i;for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));rows.push(row);}
  const errors=rows[a.length][b.length];return Math.max(0,Math.round((1-errors/Math.max(a.length,b.length))*100));
 }
 function checkPronunciation(expected){
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition)return Promise.reject(new Error("Bu tarayıcı konuşmayı metne dönüştürme özelliğini desteklemiyor. Cihazındaki ses kaydı ve tekrar dinleme özelliğini kullanabilirsin."));
  return new Promise((resolve,reject)=>{
   const recognition=new Recognition();recognition.lang="en-US";recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
   let settled=false;
   recognition.onresult=event=>{const transcript=event.results?.[0]?.[0]?.transcript||"";settled=true;resolve({transcript,match:compareWords(expected,transcript)});};
   recognition.onerror=event=>{if(settled)return;settled=true;reject(new Error(event.error==="not-allowed"?"Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofon izni ver.":event.error==="no-speech"?"Ses algılanmadı. Daha net ve biraz daha yüksek sesle tekrar dene.":"Konuşma tanıma şu anda kullanılamıyor ("+event.error+")."));};
   recognition.onend=()=>{if(!settled){settled=true;reject(new Error("Konuşma algılanamadı. Tekrar dene."));}};
   try{recognition.start();}catch(e){reject(e);}
  });
 }
 function addStyles(){
  if(document.getElementById("linguaSpeechStyles"))return;
  const style=document.createElement("style");style.id="linguaSpeechStyles";style.textContent=".lingua-speech-settings{display:flex;flex-wrap:wrap;gap:9px;align-items:end;padding:10px 12px;margin:10px 0 14px;border:1px solid rgba(130,155,195,.35);border-radius:12px;background:rgba(35,48,72,.55)}.lingua-speech-settings label{display:flex;flex:1 1 145px;flex-direction:column;gap:5px;font-size:12px;font-weight:700;color:inherit}.lingua-speech-settings select{width:100%;min-width:0;min-height:38px}.lingua-speech-settings p{flex-basis:100%;margin:0;font-size:11px;opacity:.75;line-height:1.4}";
  document.head.append(style);
 }
 window.LINGUA_SPEECH={voices,chooseVoice,getRate,speak,checkPronunciation,compareWords,mountControls};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{addStyles();mountControls()},{once:true});else{addStyles();mountControls();}
})();