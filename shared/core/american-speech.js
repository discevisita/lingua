/* LINGUA shared American English speech support.
   Free quality-first voice selection using voices supplied by the user's OS/browser. */
(function(){
 "use strict";
 let selectedVoice=null,speechGeneration=0;
 const BAD_VOICE=/\b(eloquence|espeak|mbrola|robot|whisper|novelty|zarvox|trinoids|boing|bubbles|compact)\b/i;
 const PREMIUM_VOICE=/\b(enhanced|premium|natural|neural|siri)\b/i;
 const PREFERRED_VOICE=/\b(ava|samantha|allison|nicky|evan|daniel|karen|alex)\b/i;
 function voices(){try{return "speechSynthesis" in window?window.speechSynthesis.getVoices():[];}catch(e){return [];}}
 function language(v){return String(v&&v.lang||"").replace(/_/g,"-").toLowerCase();}
 function score(v){
  const name=String(v&&v.name||""),lang=language(v);let value=0;
  if(lang==="en-us")value+=100;else if(lang.startsWith("en-us-"))value+=90;else return -1000;
  if(BAD_VOICE.test(name))value-=150;
  if(PREMIUM_VOICE.test(name))value+=45;
  if(PREFERRED_VOICE.test(name))value+=25;
  if(v&&v.localService===true)value+=4;
  if(v&&v.default)value+=2;
  if(/\b(standard|basic|default)\b/i.test(name))value-=8;
  return value;
 }
 function americanVoice(){
  const candidates=voices().filter(v=>score(v)>-1000);
  if(!candidates.length){selectedVoice=null;return null;}
  candidates.sort((a,b)=>score(b)-score(a)||String(a.name||"").localeCompare(String(b.name||"")));
  if(!selectedVoice||!candidates.includes(selectedVoice))selectedVoice=candidates[0];
  return selectedVoice;
 }
 function supported(){return "speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;}
 function create(text,options){
  const settings=options||{},u=new SpeechSynthesisUtterance(String(text||""));
  u.lang="en-US";
  u.rate=Number.isFinite(settings.rate)?Math.min(1.08,Math.max(.78,settings.rate)):.92;
  u.pitch=Number.isFinite(settings.pitch)?Math.min(1.15,Math.max(.9,settings.pitch)):1;
  u.volume=1;
  const voice=americanVoice();if(voice)u.voice=voice;
  return u;
 }
 function waitForVoice(){
  const current=americanVoice();if(current)return Promise.resolve(current);
  return new Promise(resolve=>{
   let finished=false;
   const done=()=>{if(finished)return;finished=true;
    if(window.speechSynthesis.removeEventListener)window.speechSynthesis.removeEventListener("voiceschanged",done);
    resolve(americanVoice());
   };
   if(window.speechSynthesis.addEventListener)window.speechSynthesis.addEventListener("voiceschanged",done,{once:true});
   setTimeout(done,1200);
  });
 }
 function speak(utterance){
  if(!supported())return Promise.resolve(false);
  const ticket=speechGeneration;
  return waitForVoice().then(voice=>{
   if(ticket!==speechGeneration)return false;
   utterance.lang="en-US";if(voice)utterance.voice=voice;
   if(!Number.isFinite(utterance.rate))utterance.rate=.92;
   utterance.rate=Math.min(1.08,Math.max(.78,utterance.rate));
   if(!Number.isFinite(utterance.pitch))utterance.pitch=1;
   utterance.pitch=Math.min(1.15,Math.max(.9,utterance.pitch));
   utterance.volume=1;window.speechSynthesis.speak(utterance);return true;
  });
 }
 function cancel(){speechGeneration++;if(supported())window.speechSynthesis.cancel();}
 function voiceInfo(){const voice=americanVoice();return voice?{name:voice.name,lang:voice.lang,local:voice.localService===true,qualityScore:score(voice)}:null;}
 if(supported()&&window.speechSynthesis.addEventListener)
  window.speechSynthesis.addEventListener("voiceschanged",()=>{selectedVoice=null;americanVoice();});
 window.LINGUA_SPEECH={supported,voices,americanVoice,create,speak,cancel,voiceInfo};
})();