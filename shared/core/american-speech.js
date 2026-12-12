/* LINGUA shared American English speech support.
   Prefer the clearest available US English system voice and wait for iOS/browser voices to load. */
(function(){
 "use strict";
 let selectedVoice=null,speechGeneration=0;
 function voices(){try{return "speechSynthesis" in window?window.speechSynthesis.getVoices():[]}catch(e){return [];}}
 function rank(v){
  const name=String(v.name||"").toLowerCase();
  if(/enhanced|premium|natural|neural| siri/.test(name))return 0;
  if(/\b(ava|evan|samantha|allison|nicky)\b/.test(name))return 1;
  if(!v.default)return 2;
  return 3;
 }
 function americanVoice(){
  const us=voices().filter(v=>/^en-US(?:-|$)/i.test(String(v.lang||"")));
  if(!us.length)return null;
  if(!selectedVoice||!us.includes(selectedVoice)){
   us.sort((a,b)=>rank(a)-rank(b)||String(a.name||"").localeCompare(String(b.name||"")));
   selectedVoice=us[0];
  }
  return selectedVoice;
 }
 function supported(){return "speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;}
 function create(text,options){
  const u=new SpeechSynthesisUtterance(String(text||""));
  u.lang="en-US";
  u.rate=options&&Number.isFinite(options.rate)?Math.min(1.1,Math.max(.75,options.rate)):.94;
  u.pitch=options&&Number.isFinite(options.pitch)?options.pitch:1;
  u.volume=1;
  const voice=americanVoice();if(voice)u.voice=voice;
  return u;
 }
 function waitForVoice(){
  if(americanVoice())return Promise.resolve(americanVoice());
  return new Promise(resolve=>{
   let finished=false;
   const done=()=>{if(finished)return;finished=true;if(window.speechSynthesis.removeEventListener)window.speechSynthesis.removeEventListener("voiceschanged",done);resolve(americanVoice());};
   if(window.speechSynthesis.addEventListener)window.speechSynthesis.addEventListener("voiceschanged",done,{once:true});
   setTimeout(done,1500);
  });
 }
 function speak(utterance){
  if(!supported())return Promise.resolve(false);
  const ticket=speechGeneration;
  return waitForVoice().then(voice=>{
   if(ticket!==speechGeneration)return false;
   utterance.lang="en-US";
   if(voice)utterance.voice=voice;
   if(!Number.isFinite(utterance.rate))utterance.rate=.94;
   utterance.rate=Math.min(1.1,Math.max(.75,utterance.rate));
   if(!Number.isFinite(utterance.pitch))utterance.pitch=1;
   utterance.volume=1;
   window.speechSynthesis.speak(utterance);return true;
  });
 }
 function cancel(){speechGeneration++;if(supported())window.speechSynthesis.cancel();}
 if(supported()&&window.speechSynthesis.addEventListener)window.speechSynthesis.addEventListener("voiceschanged",()=>{selectedVoice=null;americanVoice();});
 window.LINGUA_SPEECH={supported,voices,americanVoice,create,speak,cancel};
})();