"use strict";

/*
 * PATHWAY lesson-content contract.
 * Authoritative, level-independent content registry. New/rewritten lessons belong
 * here; the legacy inline catalogue remains a compatibility fallback during migration.
 *
 * A lesson entry contains:
 *   id, title, goal, explanation (natural prose), examples [[English, Turkish]],
 *   quiz [{ question, options, answer, explanation }], optional topicNotes.
 * No presentation markup belongs in this file.
 */
(function attachPathwayLessonContent(root) {
  const SCHEMA_VERSION = 1;
  const registry = root.PATHWAY_LESSON_CONTENT || {
    schemaVersion: SCHEMA_VERSION,
    lessons: Object.create(null)
  };

  function validateLesson(entry) {
    const errors = [];
    if (!entry || typeof entry !== "object") return ["lesson must be an object"];
    if (typeof entry.id !== "string" || !entry.id.trim()) errors.push("id is required");
    if (typeof entry.title !== "string" || !entry.title.trim()) errors.push("title is required");
    if (typeof entry.goal !== "string" || !entry.goal.trim()) errors.push("goal is required");
    if (typeof entry.explanation !== "string" || entry.explanation.trim().length < 80) {
      errors.push("explanation must be authored prose of at least 80 characters");
    }
    if (!Array.isArray(entry.examples) || entry.examples.length < 4) {
      errors.push("at least four translated examples are required");
    } else {
      entry.examples.forEach((pair, index) => {
        if (!Array.isArray(pair) || pair.length < 2 ||
            typeof pair[0] !== "string" || !pair[0].trim() ||
            typeof pair[1] !== "string" || !pair[1].trim()) {
          errors.push("example " + (index + 1) + " must contain English and Turkish");
        }
      });
    }
    if (!Array.isArray(entry.quiz) || entry.quiz.length < 5) {
      errors.push("at least five lesson questions are required");
    } else {
      entry.quiz.forEach((question, index) => {
        if (!question || typeof question.question !== "string" || !question.question.trim()) {
          errors.push("question " + (index + 1) + " has no prompt");
        }
        if (!Array.isArray(question.options) || question.options.length < 2) {
          errors.push("question " + (index + 1) + " needs at least two options");
        }
        if (!Number.isInteger(question.answer) || question.answer < 0 ||
            !Array.isArray(question.options) || question.answer >= question.options.length) {
          errors.push("question " + (index + 1) + " has an invalid answer index");
        }
        if (typeof question.explanation !== "string" || !question.explanation.trim()) {
          errors.push("question " + (index + 1) + " needs answer feedback");
        }
      });
    }
    return errors;
  }

  function registerLesson(entry) {
    const errors = validateLesson(entry);
    if (errors.length) {
      throw new Error("Invalid PATHWAY lesson " + (entry && entry.id || "(unknown)") + ": " + errors.join("; "));
    }
    registry.lessons[entry.id] = Object.freeze({
      ...entry,
      examples: entry.examples.map(pair => Object.freeze(pair.slice(0, 2))),
      quiz: entry.quiz.map(item => Object.freeze({ ...item, options: Object.freeze(item.options.slice()) }))
    });
    return registry.lessons[entry.id];
  }

  function applyToLegacyLessons(legacyLessons) {
    if (!Array.isArray(legacyLessons)) throw new TypeError("Expected the legacy lesson catalogue");
    for (const [id, entry] of Object.entries(registry.lessons)) {
      const target = legacyLessons.find(lesson => lesson.id === id);
      if (!target) throw new Error("PATHWAY content references unknown lesson: " + id);
      target.title = entry.title;
      target.goal = entry.goal;
      target.explain = entry.explanation;
      target.examples = entry.examples.map(pair => pair.slice());
      target.quiz = entry.quiz.map(item => ({
        q: item.question,
        opts: item.options.slice(),
        a: item.answer,
        why: item.explanation
      }));
      target.pathwayAuthored = true;
    }
    return legacyLessons;
  }

  root.PATHWAY_LESSON_CONTENT = registry;
  root.PATHWAY_LESSON_CONTENT_API = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    validateLesson,
    registerLesson,
    applyToLegacyLessons,
    getLesson: id => registry.lessons[id] || null,
    getAll: () => Object.values(registry.lessons)
  });
})(typeof window !== "undefined" ? window : globalThis);
