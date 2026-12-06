/* LINGUA shared American English speech support. Uses the browser's installed en-US voice; never silently selects en-GB. */
(function(){
 "use strict";
 function voices(){try{return "speechSynthesis" in window?window.speechSynthesis.getVoices():[]}catch(e){return [];}}
 function americanVoice(){
  const us=voices().filter(v=>/^en-US$/i.test(v.lang));
  return us.find(v=>/^samantha$/i.test(v.name))||us.find(v=>v.default)||us.find(v=>/enhanced|premium|natural/i.test(v.name))||us[0]||null;
 }
 function supported(){return "speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;}
 function create(text,options){
  const u=new SpeechSynthesisUtterance(String(text||""));
  const voice=americanVoice();
  u.lang="en-US";u.rate=options&&Number.isFinite(options.rate)?options.rate:.9;u.pitch=options&&Number.isFinite(options.pitch)?options.pitch:1;
  if(voice)u.voice=voice;
  return u;
 }
 window.LINGUA_SPEECH={supported,voices,americanVoice,create,cancel:function(){if(supported())window.speechSynthesis.cancel();}};
 if(supported())window.speechSynthesis.onvoiceschanged=function(){americanVoice();};
})();