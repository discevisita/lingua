"use strict";

/*
 * PATHWAY shared lesson engine.
 * Shared presentation and assessment primitives live here; level-specific
 * teaching choices remain in the lesson content and thin app adapters.
 */
(function attachPathwayLessonEngine(root) {
  const STANDARD_LEVELS = Object.freeze(["A1", "A2", "B1", "B2"]);
  const WINDOW_TITLES = Object.freeze(["Konu Anlatımı", "Örnekler", "Ders Sonu Testi"]);

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeExamples(...groups) {
    const result = [];
    const seen = new Set();
    for (const group of groups) {
      if (!Array.isArray(group)) continue;
      for (const item of group) {
        let pair = null;
        if (Array.isArray(item)) pair = item;
        else if (typeof item === "string") {
          const match = item.match(/\s+[—–]\s+/);
          if (match) {
            const at = item.indexOf(match[0]);
            pair = [item.slice(0, at), item.slice(at + match[0].length)];
          }
        } else if (item && typeof item === "object") {
          pair = [item.english || item.en || item.front || "",
            item.turkish || item.tr || item.translation || item.meaning || ""];
        }
        if (!pair) continue;
        const english = String(pair[0] ?? "").trim();
        const turkish = String(pair[1] ?? "").trim();
        const key = english.toLocaleLowerCase("en");
        if (!english || !turkish || !/[A-Za-z]/.test(english) || seen.has(key)) continue;
        seen.add(key);
        result.push([english, turkish]);
      }
    }
    return result;
  }

  function renderExamples(examples) {
    return (Array.isArray(examples) ? examples : []).map((item, index) => {
      const english = escapeHtml(item?.[0] ?? "");
      const turkish = escapeHtml(item?.[1] ?? "");
      return '<article class="example sentence-example"><b class="sentence-en" lang="en-US">' +
        (index + 1) + '. ' + english +
        ' <button type="button" class="speak-button" data-speak="' + english +
        '" aria-label="Yalnızca İngilizce cümleyi dinle">▶ Dinle</button></b>' +
        '<div class="sentence-translation-row"><span class="sentence-tr" lang="tr" hidden>' +
        turkish + '</span><button type="button" class="translation-toggle" data-translation-toggle ' +
        'aria-expanded="false">Türkçeyi göster</button></div></article>';
    }).join("");
  }

  function validateAssessmentQuestion(question) {
    return !!question &&
      typeof question.q === "string" && question.q.trim().length > 0 &&
      Array.isArray(question.opts) && question.opts.length >= 2 &&
      question.opts.every(option => typeof option === "string" && option.trim().length > 0) &&
      new Set(question.opts.map(option => option.trim().toLocaleLowerCase("en-US"))).size === question.opts.length &&
      Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length &&
      typeof question.why === "string" && question.why.trim().length > 0;
  }


  function renderLessonWindows(explanationContent, examplesContent, titles = WINDOW_TITLES) {
    return '<section class="lesson-explanation-window inner-study-window" aria-labelledby="lessonTitle"><h3 id="lessonTitle" tabindex="-1">' +
      titles[0] + '</h3>' + explanationContent + '</section>' +
      '<section class="lesson-examples-window inner-study-window" aria-labelledby="lessonExamplesTitle"><h3 id="lessonExamplesTitle">' +
      titles[1] + '</h3>' + examplesContent + '</section>';
  }

  function renderAssessmentWindow(questions, selectedAnswers, hasNextLesson, title = WINDOW_TITLES[2]) {
    const items = Array.isArray(questions) ? questions : [];
    const answers = Array.isArray(selectedAnswers) ? selectedAnswers : [];
    if (!items.length) return '<section class="quiz inner-study-window" aria-label="Ders sonu testi"><h3>' + title +
      '</h3><div id="quizQuestions"></div><div class="quiz-actions" hidden><button type="button" class="btn primary" id="checkQuiz">Testi değerlendir</button><button type="button" class="btn secondary" id="resetQuiz" hidden>Yenile</button></div><div id="quizResult" class="feedback" aria-live="polite" hidden></div></section>';
    return '<section class="quiz inner-study-window" aria-label="Ders sonu testi"><h3>' + title +
      '</h3><div id="quizQuestions">' + items.map((question, index) =>
        '<div class="q" data-q="' + index + '" role="group" aria-labelledby="quizQuestion' + index +
        '"><p id="quizQuestion' + index + '">' + (index + 1) + '. ' + question.q + '</p>' +
        question.opts.map((option, optionIndex) => '<button type="button" class="option ' +
          (Number(answers[index]) === optionIndex ? "selected" : "") + '" data-answer="' + optionIndex +
          '" aria-pressed="' + (Number(answers[index]) === optionIndex ? "true" : "false") + '">' +
          option + '</button>').join("") + '<div class="feedback" id="feedback' + index +
        '"></div></div>').join("") + '</div><div class="quiz-actions">' +
      '<button type="button" class="btn primary" id="checkQuiz">Testi değerlendir</button>' +
      '<button type="button" class="btn secondary" id="resetQuiz" hidden>Yenile</button>' +
      (hasNextLesson ? '<button type="button" class="btn secondary" id="nextLessonButton">Sonraki Ders</button>' : '') +
      '</div><div id="quizResult" class="feedback" aria-live="polite"></div></section>';
  }

function buildNaturalLessonExplanation(l,units,details,coaching,emphasize){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const sections=[];
 const format=(value,unit)=>{
  const escaped=safe(value);
  const emphasized=emphasize?emphasize(escaped,unit||{},l):escaped;
  return emphasized.split(/\n\s*\n/).map(part=>part.replace(/\n/g," ").trim()).filter(Boolean);
 };
 const count=Math.max(units.length,details.length,Array.isArray(l.topics)?l.topics.length:0,1);
 for(let index=0;index<count;index++){
  const unit=units[index]||{};
  const detail=details[index]||[];
  const note=coaching[index]||[];
  const topic=String(unit.topic||(Array.isArray(l.topics)?l.topics[index]:"")||detail.topic||"").trim();
  const topicLabel=topic.replace(/^\s*\d+[.)]\s*/,"");
  const teaching=String(unit.e||detail[0]||(index===0?l.explain:"")||"").trim();
  const formula=String(unit.f||detail[1]||"").trim();
  const context=String(unit.c||note[0]||"").trim();
  const mistake=String(unit.m||note[1]||"").trim();
  const practice=String(unit.t||note[2]||"").trim();
  const parts=[];
  if(teaching)parts.push(...format(teaching,unit).map(part=>"<p>"+part+"</p>"));
  if(formula)parts.push('<p class="formula lesson-formula-line">'+safe(formula)+'</p>');
  if(context)parts.push(...format(context,unit).map(part=>'<p class="lesson-context-note">'+part+'</p>'));
  if(mistake)parts.push(...format(mistake,unit).map(part=>'<p class="lesson-common-error">'+part+'</p>'));
  if(practice)parts.push(...format(practice,unit).map(part=>'<p class="lesson-transfer-prompt">'+part+'</p>'));
  if(parts.length){
   const heading=topicLabel?'<h5>'+safe(topicLabel)+'</h5>':'';
   sections.push('<section class="lesson-topic-unit">'+heading+parts.join("")+'</section>');
  }
 }
 if(!sections.length&&l.explain)sections.push('<section class="lesson-topic-unit"><p>'+safe(l.explain)+'</p></section>');
 return '<article class="lesson-topic-explanation">'+sections.join("")+'</article>';
}

function renderA1WelcomeLesson(l,welcomeContent,highlight,windowTitles=WINDOW_TITLES){
  const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const explanation=welcomeContent.explanation;
  const examples=welcomeContent.examples;
  const exampleHtml=renderExamples(examples);
  const emphasizedExplanation=highlight(explanation,{topic:l.title,e:explanation,f:"",keyTerms:["Hi","Hello","I'm","My name is","What's your name","Nice to meet you","be","I am","you are","he is","she is","we are","they are","I'm from","I live in","years old","a student","I'm Turkish","I'm not","isn't","aren't","Are you","Where are you from","How old are you","Yes, I am","No, I'm not"]},l);
  return renderLessonWindows('<h4>'+safe(l.title)+'</h4>'+emphasizedExplanation,exampleHtml,windowTitles);
}

function renderA1Lesson(l,topicDetails,topicCoaching,highlight,windowTitles=WINDOW_TITLES){
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const units=Array.isArray(l.content?.units)?l.content.units:(Array.isArray(l.units)?l.units:[]);
 const details=Array.isArray(l.content?.topicDetails)?l.content.topicDetails:(Array.isArray(topicDetails[l.id])?topicDetails[l.id]:[]);
 const coaching=Array.isArray(l.content?.topicCoaching)?l.content.topicCoaching:(Array.isArray(topicCoaching[l.id])?topicCoaching[l.id]:[]);
 const explanation=buildNaturalLessonExplanation(l,units,details,coaching,highlight);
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
 const exampleHtml=renderExamples(examples);
 return renderLessonWindows('<h4>'+safe(l.title)+'</h4>'+explanation,exampleHtml,windowTitles);
}


function renderB1B2Lesson(l,topicDetails,topicCoaching,windowTitles=WINDOW_TITLES){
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
 const exampleHtml=renderExamples(examples);
 return renderLessonWindows('<h4>'+safe(l.title)+'</h4>'+explanation,exampleHtml,windowTitles);
}


  root.PATHWAY_LESSON_ENGINE = Object.freeze({
    standardLevels: STANDARD_LEVELS,
    windowTitles: WINDOW_TITLES,
    isStandardLevel: level => STANDARD_LEVELS.includes(level),
    escapeHtml,
    normalizeExamples,
    renderExamples,
    renderLessonWindows,
    buildNaturalLessonExplanation,
    renderAssessmentWindow,
    renderA1WelcomeLesson,
    renderA1Lesson,
    renderB1B2Lesson,
    validateAssessmentQuestion
  });
})(typeof window !== "undefined" ? window : globalThis);
