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
 const safe=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const paragraphs=[];
 const format=(value,unit)=>{
  const escaped=safe(value);
  const emphasized=emphasize?emphasize(escaped,unit||{},l):escaped;
  return emphasized.split(/\n\s*\n/).map(part=>part.replace(/\n/g," ").trim()).filter(Boolean);
 };
 const count=Math.max(units.length,details.length,1);
 for(let index=0;index<count;index++){
  const unit=units[index]||{};
  const detail=details[index]||[];
  const note=coaching[index]||[];
  const teaching=String(unit.e||detail[0]||(index===0?l.explain:"")||"").trim();
  const formula=String(unit.f||detail[1]||"").trim();
  const context=String(unit.c||note[0]||"").trim();
  const mistake=String(unit.m||note[1]||"").trim();
  const practice=String(unit.t||note[2]||"").trim();
  const parts=[];
  if(teaching)parts.push(...format(teaching,unit));
  if(formula)parts.push("Cümlenin temel kuruluşu şöyledir: <span class=\"lesson-formula\">"+safe(formula)+"</span>.");
  if(context)parts.push(...format(context,unit));
  if(mistake)parts.push(...format(mistake,unit));
  if(practice)parts.push(...format(practice,unit));
  paragraphs.push(...parts.map(part=>"<p>"+part+"</p>"));
 }
 if(!paragraphs.length&&l.explain)paragraphs.push("<p>"+safe(l.explain)+"</p>");
 return '<article class="lesson-topic-explanation">'+paragraphs.join("")+'</article>';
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
    validateAssessmentQuestion
  });
})(typeof window !== "undefined" ? window : globalThis);
