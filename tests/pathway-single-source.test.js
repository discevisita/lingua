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
  vm.runInNewContext(dataSource + "\n;globalThis.__pathwayAudit = { lessons, topicDetails, topicCoaching, topicClarity, quizExtension, fourSkillData, modelDialogues, listeningPractice, phraseBanks, a1WelcomeLessonContent };", sandbox, { timeout: 15000 });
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

test("PATHWAY teaching renderer presents each authored topic as a structured teaching section", () => {
  const app = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
  const engine = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
  const start = engine.indexOf("function buildNaturalLessonExplanation(");
  const end = engine.indexOf("\n  root.PATHWAY_LESSON_ENGINE", start);
  assert.ok(start >= 0 && end > start, "natural lesson renderer must exist");
  const renderer = engine.slice(start, end);
  assert.ok(renderer.includes("lesson-topic-unit"), "each authored topic should have its own visible section");
  assert.ok(renderer.includes("<h5>"), "authored topic headings should remain visible");
  assert.doesNotMatch(renderer, /<h5>\\s*\\d+\\./, "topic headings must not be mechanically numbered");
  assert.ok(renderer.includes("lesson-formula-line"), "the authored form should remain visible");
  assert.ok(renderer.includes("lesson-common-error"), "authored common-error guidance should remain visible");
  for (const windowTitle of ["Konu Anlatımı", "Örnekler", "Ders Sonu Testi"]) assert.ok(engine.includes(windowTitle));
});

test("one shared engine renders all active A1-B2 lessons into the same three approved windows", () => {
  const { lessons, topicDetails, topicCoaching, quizExtension, a1WelcomeLessonContent } = loadPathwayData();
  const window = {};
  const engineSource = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
  vm.runInNewContext(engineSource, { window, Object, Array, String, Number, Set, RegExp }, { timeout: 5000 });
  const engine = window.PATHWAY_LESSON_ENGINE;
  const renderedLevels = new Set();

  for (const lesson of lessons) {
    if (!["A1", "A2", "B1", "B2"].includes(lesson.level)) continue;
    renderedLevels.add(lesson.level);
    const html = lesson.id === "a1-09"
      ? engine.renderA1WelcomeLesson(lesson, a1WelcomeLessonContent, value => value)
      : ["A1", "A2"].includes(lesson.level)
        ? engine.renderA1Lesson(lesson, topicDetails, topicCoaching, value => value)
        : engine.renderB1B2Lesson(lesson, topicDetails, topicCoaching);

    assert.equal((html.match(/class="lesson-explanation-window/g) || []).length, 1, lesson.id + " needs one explanation window");
    assert.equal((html.match(/class="lesson-examples-window/g) || []).length, 1, lesson.id + " needs one examples window");
    assert.ok((html.match(/class="example sentence-example"/g) || []).length >= 4, lesson.id + " needs bilingual examples");
    if (lesson.id !== "a1-09") {
      const teachingSections = (html.match(/class="lesson-topic-unit"/g) || []).length;
      assert.ok(teachingSections >= 1, lesson.id + " needs a visible topic-specific explanation section");
      assert.match(html, /<h5>[^<]+<\/h5>/, lesson.id + " needs visible, topic-specific headings");
      assert.ok(html.includes("lesson-formula-line") || html.includes("lesson-context-note"), lesson.id + " needs visible teaching content beyond its opening paragraph");
      assert.doesNotMatch(html, /<h5>\s*\d+\./, lesson.id + " must not mechanically number topic headings");
      if (lesson.id === "a2-core-05") {
        assert.equal(teachingSections, 5, "Past Continuous must be taught in five clear, topic-specific sections");
        for (const heading of ["Past Continuous ne anlatır?", "Olumlu cüm", "Olumsuz cüm", "When ve while", "Past Simple farkı"]) {
          assert.ok(html.includes(heading), "Past Continuous is missing " + heading);
        }
        assert.ok(html.includes("Dün saat 20.00"), "Past Continuous should include a concrete past-time reference");
      }
    }
    assert.doesNotMatch(html, /(?:Aşama|Adım)\s+\d+|lesson-summary-window/, lesson.id + " must not add artificial stages or a summary window");

    const questions = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(["A2", "B1"].includes(lesson.level) && Array.isArray(lesson.review) ? lesson.review : []),
      ...(Array.isArray(quizExtension[lesson.id]) ? quizExtension[lesson.id] : [])
    ];
    assert.ok(questions.length >= 5, lesson.id + " needs its end-of-lesson assessment");
    const assessment = engine.renderAssessmentWindow(questions, [], false);
    assert.equal((assessment.match(/class="q"/g) || []).length, questions.length, lesson.id + " must render every assessment question");
    assert.ok(assessment.includes("Ders Sonu Testi"), lesson.id + " needs the third approved window");
  }
  assert.deepEqual([...renderedLevels].sort(), ["A1", "A2", "B1", "B2"]);
});

test("all 20 systematic A1 lessons keep their own topic-specific explanation instead of a generic template", () => {
  const { lessons } = loadPathwayData();
  const a1 = lessons.filter(lesson => lesson.level === "A1");
  assert.equal(a1.length, 20, "the systematic A1 course must retain all 20 lessons");
  for (const lesson of a1) {
    const authored = lesson.units.map(unit => String(unit.e || "").trim()).filter(Boolean);
    assert.ok(authored.length >= 3, lesson.id + " needs its authored teaching paragraphs");
    assert.ok(lesson.explain && lesson.explain.includes(authored[0]), lesson.id + " explanation must be derived from its own topic content");
    assert.doesNotMatch(lesson.explain, /Bu ders, önce anlamı ve kullanım amacını|adım adım öğretir/, lesson.id + " must not use a generic staged explanation");
  }
});


test("all 22 A2 lessons use meaning-first, topic-specific teaching prose", () => {
  const { lessons } = loadPathwayData();
  const a2 = lessons.filter(lesson => lesson.level === "A2");
  assert.equal(a2.length, 22, "the active A2 course must retain all 22 lessons");
  for (const lesson of a2) {
    const authored = (Array.isArray(lesson.units) ? lesson.units : [])
      .map(unit => String(unit.e || "").trim()).filter(Boolean);
    assert.ok(authored.length >= 1, lesson.id + " needs authored teaching prose");
    assert.ok(authored.every(paragraph => paragraph.length >= 350), lesson.id + " needs a developed explanation, not a compressed rule summary");
    assert.doesNotMatch(authored[0], /^(?:Present Simple|Present Progressive|Past Simple|Past Progressive|First Conditional|Comparatives|Superlatives|Used To|Will|May|Might|Could)\s*(?:,|:|have|is|are|\+|alışkanlıkları|geçmişte)/i, lesson.id + " must not open with a grammar label or formula");
  }
});


test("all active B1 and B2 lessons open with topic-specific, meaning-first explanations", () => {
  const { lessons } = loadPathwayData();
  const expected = { B1: 17, B2: 18 };
  for (const [level, count] of Object.entries(expected)) {
    const levelLessons = lessons.filter(lesson => lesson.level === level);
    assert.equal(levelLessons.length, count, level + " must retain its approved active lesson count");
    for (const lesson of levelLessons) {
      const authored = [
        String(lesson.explain || "").trim(),
        ...(Array.isArray(lesson.units) ? lesson.units.map(unit => String(unit?.e || "").trim()) : [])
      ].filter(Boolean);
      assert.ok(authored.length > 0, lesson.id + " needs authored teaching prose");
      const opening = Array.isArray(lesson.units) && lesson.units.length
        ? String(lesson.units[0]?.e || "").trim()
        : String(lesson.explain || "").trim();
      assert.ok(opening.length >= 350, lesson.id + " needs a developed, topic-specific opening explanation");
      assert.doesNotMatch(opening, /^(?:First Conditional|Second Conditional|Past Perfect|Present Perfect|Passive voice|Reported speech|Future Perfect|Future Continuous|Wish|Gerunds|Infinitives|Narrative tenses|Advanced modals|Articles|Inversion|Participle clauses)\s*(?:,|:|\+|is|are|ana)/i, lesson.id + " must begin with the communication meaning, not a grammar label");
    }
  }
});


test("compressed B2 teaching units are expanded into complete, topic-specific explanations", () => {
  const { lessons } = loadPathwayData();
  const expected = [
    ["b2-08", 1, 700, ["must have", "might have", "can't have"]],
    ["b2-09", 2, 700, ["It-cleft", "What-cleft"]],
    ["b2-10", 1, 700, ["Having finished", "Having been warned"]],
    ["b2-13", 1, 700, ["ayrılabilir", "ayrılmaz"]]
  ];
  for (const [id, unitIndex, minimum, terms] of expected) {
    const lesson = lessons.find(item => item.id === id);
    assert.ok(lesson, "missing B2 lesson " + id);
    const explanation = String(lesson.units?.[unitIndex]?.e || "");
    assert.ok(explanation.length >= minimum, id + " unit " + (unitIndex + 1) + " needs a developed explanation");
    for (const term of terms) assert.ok(explanation.toLowerCase().includes(term.toLowerCase()), id + " is missing the teaching distinction " + term);
  }
});


test("all active B1 and B2 teaching units have fully developed topic-specific explanations", () => {
  const { lessons } = loadPathwayData();
  for (const [level, expectedCount] of [["B1", 17], ["B2", 18]]) {
    const levelLessons = lessons.filter(lesson => lesson.level === level);
    assert.equal(levelLessons.length, expectedCount, level + " must retain the complete active curriculum");
    for (const lesson of levelLessons) {
      assert.ok(Array.isArray(lesson.units) && lesson.units.length >= 3, lesson.id + " needs its full set of teaching sections");
      for (const [index, unit] of lesson.units.entries()) {
        const label = lesson.id + " unit " + (index + 1);
        assert.ok(String(unit.e || "").trim().length >= 350, label + " needs a developed explanation, not a compressed note");
        for (const field of ["f", "c", "m", "t"]) {
          assert.ok(String(unit[field] || "").trim(), label + " is missing its " + field + " teaching element");
        }
        assert.ok(Array.isArray(unit.x) && unit.x.length >= 2, label + " needs contextual examples");
      }
    }
  }
});
