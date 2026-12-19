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

  root.PATHWAY_LESSON_ENGINE = Object.freeze({
    standardLevels: STANDARD_LEVELS,
    windowTitles: WINDOW_TITLES,
    isStandardLevel: level => STANDARD_LEVELS.includes(level),
    escapeHtml,
    normalizeExamples,
    renderExamples,
    validateAssessmentQuestion
  });
})(typeof window !== "undefined" ? window : globalThis);
