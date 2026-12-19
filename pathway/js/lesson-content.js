"use strict";

/*
 * PATHWAY single-source content catalogue.
 * The legacy lesson declarations are composed once at startup into this
 * normalized registry. Renderers and assessments consume the same records.
 * New/rewritten lessons can be registered directly by stable lesson ID.
 */
(function attachPathwayLessonContent(root) {
  const SCHEMA_VERSION = 2;
  const registry = root.PATHWAY_LESSON_CONTENT || {
    schemaVersion: SCHEMA_VERSION,
    lessons: Object.create(null),
    authoredIds: new Set()
  };
  registry.schemaVersion = SCHEMA_VERSION;
  registry.authoredIds = registry.authoredIds || new Set();

  const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const asArray = value => Array.isArray(value) ? value : [];
  const normalizeQuiz = item => ({
    question: String(item?.question ?? item?.q ?? ""),
    options: copy(asArray(item?.options ?? item?.opts)),
    answer: Number(item?.answer ?? item?.a),
    explanation: String(item?.explanation ?? item?.why ?? "")
  });
  const normalizeExamples = (...groups) => {
    const result = [], seen = new Set();
    for (const group of groups) for (const item of asArray(group)) {
      let pair = null;
      if (Array.isArray(item)) pair = item;
      else if (typeof item === "string") {
        const match = item.match(/\s+[—–]\s+/);
        if (match) { const at = item.indexOf(match[0]); pair = [item.slice(0, at), item.slice(at + match[0].length)]; }
      } else if (item && typeof item === "object") {
        pair = [item.english || item.en || item.front || "", item.turkish || item.tr || item.translation || item.meaning || ""];
      }
      if (!pair) continue;
      const en = String(pair[0] ?? "").trim(), tr = String(pair[1] ?? "").trim();
      const key = en.toLocaleLowerCase("en");
      if (!en || !tr || seen.has(key)) continue;
      seen.add(key); result.push([en, tr]);
    }
    return result;
  };

  function validateLesson(entry) {
    const errors = [];
    if (!entry || typeof entry !== "object") return ["lesson must be an object"];
    if (typeof entry.id !== "string" || !entry.id.trim()) errors.push("id is required");
    if (typeof entry.title !== "string" || !entry.title.trim()) errors.push("title is required");
    if (typeof entry.goal !== "string" || entry.goal.trim().length < 20) errors.push("goal must describe a meaningful learning outcome");
    if (typeof entry.explanation !== "string" || entry.explanation.trim().length < 80) errors.push("explanation must contain at least 80 characters");
    if (!Array.isArray(entry.examples) || entry.examples.length < 4) errors.push("at least four translated examples are required");
    else entry.examples.forEach((pair, i) => {
      if (!Array.isArray(pair) || pair.length < 2 || !String(pair[0] || "").trim() || !String(pair[1] || "").trim()) errors.push("example " + (i + 1) + " needs English and Turkish");
    });
    if (!Array.isArray(entry.quiz) || entry.quiz.length < 5) errors.push("at least five quiz questions are required");
    else entry.quiz.forEach((q, i) => {
      if (!q || !String(q.question || "").trim()) errors.push("question " + (i + 1) + " has no prompt");
      if (!Array.isArray(q.options) || q.options.length < 2) errors.push("question " + (i + 1) + " needs at least two options");
      if (!Number.isInteger(q.answer) || q.answer < 0 || !Array.isArray(q.options) || q.answer >= q.options.length) errors.push("question " + (i + 1) + " has an invalid answer");
      if (!String(q.explanation || "").trim()) errors.push("question " + (i + 1) + " needs feedback");
    });
    return errors;
  }

  function freezeEntry(entry) {
    return Object.freeze({
      ...entry,
      examples: Object.freeze(asArray(entry.examples).map(pair => Object.freeze(pair.slice(0, 2)))),
      quiz: Object.freeze(asArray(entry.quiz).map(q => Object.freeze({ ...q, options: Object.freeze(asArray(q.options).slice()) }))),
      units: Object.freeze(asArray(entry.units).map(unit => Object.freeze(copy(unit)))),
      topicDetails: Object.freeze(copy(entry.topicDetails || [])),
      topicCoaching: Object.freeze(copy(entry.topicCoaching || [])),
      topicClarity: Object.freeze(copy(entry.topicClarity || [])),
      quizExtension: Object.freeze(copy(entry.quizExtension || []))
    });
  }

  function registerLesson(entry) {
    const errors = validateLesson(entry);
    if (errors.length) throw new Error("Invalid PATHWAY lesson " + (entry?.id || "(unknown)") + ": " + errors.join("; "));
    const saved = freezeEntry(entry);
    registry.lessons[entry.id] = saved;
    registry.authoredIds.add(entry.id);
    return saved;
  }

  function composeCatalog(lessons, sources = {}) {
    if (!Array.isArray(lessons)) throw new TypeError("Expected the active PATHWAY lesson list");
    const authored = Object.create(null);
    for (const id of registry.authoredIds) if (registry.lessons[id]) authored[id] = registry.lessons[id];
    const ids = new Set();
    const details = sources.topicDetails || {};
    const coaching = sources.topicCoaching || {};
    const clarity = sources.topicClarity || {};
    const extensions = sources.quizExtension || {};
    const catalog = Object.create(null);
    for (const lesson of lessons) {
      if (!lesson?.id || ids.has(lesson.id)) throw new Error("Missing or duplicate PATHWAY lesson ID: " + (lesson?.id || "(empty)"));
      ids.add(lesson.id);
      const units = copy(asArray(lesson.units));
      const topicDetails = copy(asArray(details[lesson.id]));
      const topicCoaching = copy(asArray(coaching[lesson.id]));
      const topicClarity = copy(asArray(clarity[lesson.id]));
      const quizExtension = copy(asArray(extensions[lesson.id]));
      const unitExamples = units.flatMap(unit => asArray(unit?.x));
      const detailExamples = topicDetails.flatMap(detail => asArray(detail?.[2]));
      const examples = normalizeExamples(lesson.examples, unitExamples, detailExamples);
      const quiz = [...asArray(lesson.quiz), ...asArray(lesson.review), ...quizExtension].map(normalizeQuiz);
      const entry = freezeEntry({
        id: lesson.id, level: lesson.level, title: lesson.title, category: lesson.category,
        minutes: lesson.minutes, goal: lesson.goal, explanation: lesson.explain || "",
        formula: lesson.formula || "", topics: copy(asArray(lesson.topics)),
        examples, quiz, review: copy(asArray(lesson.review)), units,
        topicDetails, topicCoaching, topicClarity, quizExtension,
        cardDescription: lesson.cardDescription || ""
      });
      catalog[lesson.id] = entry;
    }
    for (const [id, entry] of Object.entries(authored)) {
      if (!catalog[id]) throw new Error("Authored PATHWAY content references unknown lesson ID: " + id);
      catalog[id] = freezeEntry({ ...catalog[id], ...entry });
    }
    registry.lessons = catalog;
    registry.levelCounts = Object.freeze(lessons.reduce((counts, lesson) => {
      counts[lesson.level] = (counts[lesson.level] || 0) + 1; return counts;
    }, {}));
    for (const lesson of lessons) {
      const content = registry.lessons[lesson.id];
      lesson.content = content;
      lesson.explain = content.explanation;
      lesson.examples = copy(content.examples);
      lesson.units = copy(content.units);
      details[lesson.id] = copy(content.topicDetails);
      coaching[lesson.id] = copy(content.topicCoaching);
      clarity[lesson.id] = copy(content.topicClarity);
      extensions[lesson.id] = copy(content.quizExtension);
      if (registry.authoredIds.has(lesson.id)) {
        lesson.title = content.title; lesson.goal = content.goal;
        lesson.quiz = content.quiz.map(q => ({ q:q.question, opts:copy(q.options), a:q.answer, why:q.explanation }));
        lesson.pathwayAuthored = true;
      }
    }
    return Object.freeze({
      schemaVersion: SCHEMA_VERSION,
      total: lessons.length,
      levels: registry.levelCounts,
      lessons: registry.lessons
    });
  }

  function applyToLegacyLessons(lessons) {
    if (!Array.isArray(lessons)) throw new TypeError("Expected the active PATHWAY lesson list");
    for (const [id, entry] of Object.entries(registry.lessons)) {
      const target = lessons.find(lesson => lesson.id === id);
      if (!target) {
        if (registry.authoredIds.has(id)) throw new Error("Authored PATHWAY content references unknown lesson ID: " + id);
        continue;
      }
      target.content = entry;
      target.title = entry.title;
      target.goal = entry.goal;
      target.explain = entry.explanation;
      target.examples = copy(entry.examples);
      target.quiz = entry.quiz.map(q => ({ q:q.question, opts:copy(q.options), a:q.answer, why:q.explanation }));
      target.pathwayAuthored = registry.authoredIds.has(id);
    }
    return lessons;
  }

  // Backward-compatible bridge for focused unit tests and incremental migration.
  function applyToLegacyLessons(legacyLessons) {
    if (!Array.isArray(legacyLessons)) throw new TypeError("Expected the legacy lesson catalogue");
    for (const id of registry.authoredIds) {
      const entry = registry.lessons[id];
      const target = legacyLessons.find(lesson => lesson.id === id);
      if (!target) throw new Error("PATHWAY content references unknown lesson: " + id);
      target.title = entry.title;
      target.goal = entry.goal;
      target.explain = entry.explanation;
      target.examples = copy(entry.examples);
      target.quiz = entry.quiz.map(q => ({ q:q.question, opts:copy(q.options), a:q.answer, why:q.explanation }));
      target.pathwayAuthored = true;
    }
    return legacyLessons;
  }

  function getLesson(id) { return registry.lessons[id] || null; }
  function getAll() { return Object.values(registry.lessons); }
  function getCoverage() {
    const all = getAll();
    return {
      total: all.length,
      levels: { ...(registry.levelCounts || {}) },
      missingExplanation: all.filter(x => !String(x.explanation || "").trim()).map(x => x.id),
      lowExampleCount: all.filter(x => asArray(x.examples).length < 4).map(x => x.id),
      lowQuizCount: all.filter(x => asArray(x.quiz).length < 5).map(x => x.id)
    };
  }

  root.PATHWAY_LESSON_CONTENT = registry;
  root.PATHWAY_LESSON_CONTENT_API = Object.freeze({
    schemaVersion: SCHEMA_VERSION, validateLesson, registerLesson, composeCatalog, applyToLegacyLessons, applyToLegacyLessons,
    getLesson, getAll, getCoverage
  });
})(typeof window !== "undefined" ? window : globalThis);
