"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadEngine() {
  const window = {};
  const source = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
  vm.runInNewContext(source, { window, Object, Array, String, Number, Set, RegExp }, { timeout: 3000 });
  return window.PATHWAY_LESSON_ENGINE;
}

test("shared engine defines the four CEFR levels and exactly three lesson windows", () => {
  const engine = loadEngine();
  assert.deepEqual(Array.from(engine.standardLevels), ["A1", "A2", "B1", "B2"]);
  assert.deepEqual(Array.from(engine.windowTitles), ["Konu Anlatımı", "Örnekler", "Ders Sonu Testi"]);
  assert.equal(engine.isStandardLevel("B2"), true);
  assert.equal(engine.isStandardLevel("C1"), false);
});

test("shared example normalization keeps bilingual pairs and removes duplicates", () => {
  const engine = loadEngine();
  const examples = engine.normalizeExamples(
    [["I work here.", "Burada çalışırım."], ["I work here.", "Burada çalışırım."]],
    ["She is ready. — O hazır."],
    [{ en: "Are you free?", tr: "Müsait misin?" }],
    [["No translation", ""]]
  );
  assert.deepEqual(JSON.parse(JSON.stringify(examples)), [
    ["I work here.", "Burada çalışırım."],
    ["She is ready.", "O hazır."],
    ["Are you free?", "Müsait misin?"]
  ]);
});

test("shared example renderer preserves translation and speech controls and escapes content", () => {
  const engine = loadEngine();
  const html = engine.renderExamples([['I say "hello".', "Merhaba <dünya>."]]);
  assert.match(html, /data-translation-toggle/);
  assert.match(html, /data-speak="I say &quot;hello&quot;."/);
  assert.match(html, /Merhaba &lt;dünya&gt;/);
  assert.match(html, /Türkçeyi göster/);
});

test("shared assessment validator rejects ambiguous or invalid answer data", () => {
  const engine = loadEngine();
  assert.equal(engine.validateAssessmentQuestion({
    q: "Choose the correct form.", opts: ["go", "goes"], a: 1, why: "She takes the third-person form."
  }), true);
  assert.equal(engine.validateAssessmentQuestion({
    q: "Choose.", opts: ["go", "go"], a: 0, why: "Duplicate choices."
  }), false);
  assert.equal(engine.validateAssessmentQuestion({
    q: "Choose.", opts: ["go", "goes"], a: 2, why: "Out of range."
  }), false);
});

test("Pathway loads the engine before app.js and includes it in the service-worker asset list", () => {
  const html = fs.readFileSync(path.join(__dirname, "../pathway/index.html"), "utf8");
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
  assert.ok(html.indexOf("./js/lesson-engine.js?v=6") > html.indexOf("./js/lesson-data.js?v=10"));
  assert.ok(html.indexOf("./js/app.js?v=151") > html.indexOf("./js/lesson-engine.js?v=6"));
  assert.ok(sw.includes("./pathway/js/lesson-engine.js?v=6"));
  assert.ok(sw.includes("./pathway/js/lesson-data.js?v=10"));
  assert.equal((app.match(/PATHWAY_LESSON_ENGINE\.renderA1WelcomeLesson|PATHWAY_LESSON_ENGINE\.renderA1Lesson|PATHWAY_LESSON_ENGINE\.renderB1B2Lesson/g) || []).length, 3);
});

test("shared engine renders the first two windows separately and keeps the assessment as the third", () => {
  const engine = loadEngine();
  const lesson = engine.renderLessonWindows("<p>Natural explanation.</p>", "<p>Example.</p>");
  const quiz = engine.renderAssessmentWindow([
    { q: "Choose.", opts: ["A", "B"] }
  ], [1], true);
  assert.equal((lesson.match(/inner-study-window/g) || []).length, 2);
  assert.ok(lesson.includes("Konu Anlatımı"));
  assert.ok(lesson.includes("Örnekler"));
  assert.ok(!lesson.includes("Ders Sonu Testi"));
  assert.ok(quiz.includes("Ders Sonu Testi"));
  assert.ok(quiz.includes('class="option selected" data-answer="1"'));
  assert.ok(quiz.includes('id="nextLessonButton"'));
  assert.ok(quiz.includes('id="checkQuiz"'));
});

test("shared engine builds natural topic explanations from each lesson's own teaching details", () => {
  const engine = loadEngine();
  const html = engine.buildNaturalLessonExplanation(
    { explain: "A general explanation." },
    [{ e: "Use this form for a real purpose.", f: "subject + verb", c: "This is the context.", m: "Do not use the wrong form.", t: "Try it in your own sentence." }],
    [],
    [],
    value => value
  );
  assert.ok(html.includes("Use this form for a real purpose."));
  assert.ok(html.includes("subject + verb"));
  assert.ok(html.includes("This is the context."));
  assert.ok(html.includes("Do not use the wrong form."));
  assert.ok(html.includes("Try it in your own sentence."));
  assert.ok(html.includes("lesson-topic-unit"));
  assert.ok(html.includes("lesson-formula-line"));
  assert.ok(html.includes("lesson-common-error"));
});

test("shared engine owns A1 welcome, A1/A2 and B1/B2 lesson rendering", () => {
  const engine = loadEngine();
  const highlight = value => value;
  const welcome = engine.renderA1WelcomeLesson(
    { title: "Selamlaşma ve To Be" },
    { explanation: "<p>Nice to meet you.</p>", examples: [["Nice to meet you.", "Tanıştığıma memnun oldum."]] },
    highlight
  );
  assert.ok(welcome.includes("Selamlaşma ve To Be"));
  assert.ok(welcome.includes("Örnekler"));
  const lesson = {
    id: "fixture-a1", level: "A1", title: "Present Simple",
    units: [{ topic: "Present Simple", e: "Present Simple alışkanlıkları anlatır.", f: "subject + V1", c: "Günlük rutinlerde kullanılır.", m: "He work yanlıştır.", t: "Kendi rutinini anlat.", x: [["I work here.", "Burada çalışırım."]] }]
  };
  const a1 = engine.renderA1Lesson(lesson, {}, {}, highlight);
  assert.ok(a1.includes("Present Simple alışkanlıkları anlatır."));
  assert.ok(a1.includes("I work here."));
  const b1 = engine.renderB1B2Lesson({
    ...lesson, level: "B1",
    units: [{ ...lesson.units[0], topic: "Past Simple", e: "Past Simple geçmişte tamamlanan olayları anlatır.", f: "subject + V2", c: "Bitmiş olaylar için kullanılır.", m: "Did went yanlıştır.", t: "Dün yaptığın bir şeyi anlat." }]
  }, {}, {});
  assert.ok(b1.includes('class="teaching-term">Past Simple</strong>'));
  assert.ok(b1.includes("Örnekler"));
});
