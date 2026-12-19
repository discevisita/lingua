"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadPathwayData() {
  const window = { LEARNING_PLATFORM_DB: null };
  const localStorage = {
    getItem(key) {
      if (key === "pathway_progress_fix_a1_01_v1") return "1";
      if (key === "pathway_progress_v1") return "{}";
      return null;
    },
    setItem() {}
  };
  const sandbox = { window, localStorage };
  const apiSource = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-content.js"), "utf8");
  const dataSource = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-data.js"), "utf8");
  vm.runInNewContext(apiSource, sandbox, { timeout: 5000 });
  vm.runInNewContext(dataSource + "\n;globalThis.__pathwayAudit = { lessons, topicDetails, topicCoaching, topicClarity, quizExtension, fourSkillData, modelDialogues, listeningPractice, phraseBanks };", sandbox, { timeout: 15000 });
  return { ...sandbox.__pathwayAudit, api: window.PATHWAY_LESSON_CONTENT_API };
}

test("all active PATHWAY lesson content is owned by the single lesson-data source", () => {
  const app = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
  const data = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-data.js"), "utf8");
  for (const declaration of ["const lessons=", "const topicDetails=", "const topicCoaching=", "const topicClarity=", "const quizExtension=", "let modelDialogues", "const a1WelcomeLessonContent="]) {
    assert.ok(data.includes(declaration), "lesson-data.js must own " + declaration);
    assert.ok(!app.includes(declaration), "app.js must not duplicate " + declaration);
  }
  assert.ok(data.includes("const a1WelcomeLessonContent="));
  assert.ok(!app.includes("İlk kez tanışırken konuşmayı kısa bir selamla başlatırsın."));
  assert.ok(data.includes('modelDialogues["a1-17"]'));
  assert.ok(data.includes('listeningPractice["a1-17"]'));
  assert.ok(!app.includes('modelDialogues["a1-17"]'));
});

test("every active A1-B2 lesson has a natural explanation, translated examples, and a valid final test", () => {
  const { lessons, topicDetails, topicCoaching, quizExtension } = loadPathwayData();
  assert.ok(lessons.length >= 50, "expected the full PATHWAY course catalogue");
  const ids = lessons.map(lesson => lesson.id);
  assert.equal(new Set(ids).size, ids.length, "lesson IDs must be unique");
  assert.deepEqual([...new Set(lessons.map(lesson => lesson.level))].sort(), ["A1", "A2", "B1", "B2"]);

  const missing = [];
  const shortExplanations = [];
  const weakExamples = [];
  const weakTests = [];
  for (const lesson of lessons) {
    const units = Array.isArray(lesson.units) ? lesson.units : [];
    const details = Array.isArray(topicDetails[lesson.id]) ? topicDetails[lesson.id] : [];
    const prose = [
      lesson.explain,
      ...units.map(unit => unit?.e),
      ...details.map(detail => detail?.[0]),
      ...(Array.isArray(topicCoaching[lesson.id]) ? topicCoaching[lesson.id].flat() : [])
    ].filter(value => typeof value === "string" && value.trim()).join(" ");
    if (!prose.trim()) missing.push(lesson.id);
    else if (prose.replace(/\s+/g, " ").trim().length < 120) shortExplanations.push(lesson.id);

    const examples = Array.isArray(lesson.content?.examples) ? lesson.content.examples : [];
    if (examples.filter(pair => Array.isArray(pair) && pair[0]?.trim() && pair[1]?.trim()).length < 4) weakExamples.push(lesson.id);

    const quiz = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(["A2", "B1"].includes(lesson.level) && Array.isArray(lesson.review) ? lesson.review : []),
      ...(Array.isArray(quizExtension[lesson.id]) ? quizExtension[lesson.id] : [])
    ];
    if (quiz.length < 5 || quiz.some(q => !q?.q?.trim() || !Array.isArray(q.opts) || q.opts.length < 2 || !Number.isInteger(q.a) || q.a < 0 || q.a >= q.opts.length || !q.why?.trim())) weakTests.push(lesson.id);
  }
  assert.deepEqual(missing, [], "lessons without an explanation");
  assert.deepEqual(shortExplanations, [], "lessons whose teaching prose is too short");
  assert.deepEqual(weakExamples, [], "lessons with fewer than four translated examples");
  assert.deepEqual(weakTests, [], "lessons with incomplete or invalid final tests");
});

test("PATHWAY teaching renderer avoids forced subtopic headings and numbered teaching stages", () => {
  const app = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
  const engine = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
  const start = engine.indexOf("function buildNaturalLessonExplanation(");
  const end = engine.indexOf("\n  root.PATHWAY_LESSON_ENGINE", start);
  assert.ok(start >= 0 && end > start, "natural lesson renderer must exist");
  const renderer = engine.slice(start, end);
  assert.ok(!renderer.includes('add("h4"'), "lesson subtopics must not become forced headings");
  assert.ok(!renderer.includes("Aşama"), "lesson explanations must not be divided into artificial stages");
  assert.ok(renderer.includes("Cümlenin temel kuruluşu"), "grammar patterns should be explained naturally in the prose");
  for (const windowTitle of ["Konu Anlatımı", "Örnekler", "Ders Sonu Testi"]) assert.ok(engine.includes(windowTitle));
});
