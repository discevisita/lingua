"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

function walk(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, result);
    else result.push(full);
  }
  return result;
}

test("all repository JavaScript files parse", () => {
  const files = walk(ROOT).filter((file) => file.endsWith(".js"));
  assert.ok(files.length >= 8, "expected the app and shared JavaScript files to be included");
  for (const file of files) {
    assert.doesNotThrow(() => new vm.Script(fs.readFileSync(file, "utf8"), { filename: path.relative(ROOT, file) }));
  }
});

test("HTML local script and stylesheet references resolve", () => {
  const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html"));
  assert.ok(htmlFiles.length >= 4);
  for (const file of htmlFiles) {
    const source = fs.readFileSync(file, "utf8");
    const refs = [
      ...[...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]),
      ...[...source.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1])
    ];
    for (const ref of refs) {
      if (/^(?:https?:)?\/\//i.test(ref) || ref.startsWith("data:") || ref.startsWith("#")) continue;
      const clean = decodeURIComponent(ref.split(/[?#]/)[0]);
      const target = clean.startsWith("/")
        ? path.join(ROOT, clean.slice(1))
        : path.resolve(path.dirname(file), clean);
      assert.ok(fs.existsSync(target), path.relative(ROOT, file) + " references missing asset: " + ref);
    }
  }
});

test("canonical language data and Context stories have valid structure", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const decks = window.DECKS;
  assert.ok(decks && Array.isArray(decks.words) && Array.isArray(decks.verbs) && Array.isArray(decks.sentences));
  for (const deckName of ["words", "verbs", "sentences"]) {
    assert.ok(decks[deckName].length > 0, deckName + " deck should not be empty");
    for (const [index, card] of decks[deckName].entries()) {
      assert.equal(typeof card.front, "string", deckName + "[" + index + "] missing front");
      assert.ok(card.front.trim(), deckName + "[" + index + "] has empty front");
      assert.equal(typeof card.meaning, "string", deckName + "[" + index + "] missing meaning");
      assert.ok(card.meaning.trim(), deckName + "[" + index + "] has empty meaning");
    }
  }
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.ok(Array.isArray(stories));
  assert.equal(stories.length, 100, "Context story collection should contain the 100 authored stories");
  for (const [index, story] of stories.entries()) {
    assert.ok(story.title && story.text && story.tr, "story " + (index + 1) + " is missing title, English text, or Turkish translation");
    assert.ok(Array.isArray(story.questions) && story.questions.length > 0, "story " + (index + 1) + " has no comprehension questions");
  }
});

test("shared learning store isolates modules, clones values, and migrates legacy progress", () => {
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const window = {};
  vm.runInNewContext(read("shared/core/learning-store.js"), { window, localStorage, Date });
  const db = window.LEARNING_PLATFORM_DB;
  assert.equal(db.version, 1);
  assert.equal(db.setModule("lexis", { known: [1, 2] }), true);
  assert.equal(db.setModule("context", { readDone: [3] }), true);
  assert.equal(db.setModule("pathway", { "a1-01": { completed: true } }), true);

  const lexisCopy = db.getModule("lexis");
  lexisCopy.known.push(99);
  assert.deepEqual(Array.from(db.getModule("lexis").known), [1, 2]);
  assert.deepEqual(Array.from(db.getSnapshot().modules.context.readDone), [3]);
  assert.equal(db.getSnapshot().modules.pathway["a1-01"].completed, true);

  values.clear();
  values.set("coach-state", JSON.stringify({ readDone: [1, 4] }));
  const migrated = db.getModule("context");
  assert.deepEqual(Array.from(migrated.readDone), [1, 4]);
  assert.ok(values.has("coach-state"), "migration must preserve the legacy source key");
  assert.deepEqual(JSON.parse(values.get(db.storageKey)).modules.context.readDone, [1, 4]);
  assert.equal(db.setModule("", {}), false);
});

function mockNode() {
  return {
    children: [], className: "", textContent: "", href: "",
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; }
  };
}

test("smart coach prioritizes due Lexis reviews and uses shared module records", () => {
  const root = mockNode();
  const document = { readyState: "complete", getElementById: (id) => id === "learningCoach" ? root : null, createElement: mockNode, addEventListener() {} };
  const window = {
    LINGUA_DATA: { getCollection: () => [{ title: "Story one" }, { title: "Story two" }], getDecks: () => ({ words: Array(10).fill({}), pronouns: [], structures: [], tenses: [], phrases: [], sentences: [] }) },
    LEARNING_PLATFORM_DB: { getSnapshot: () => ({ modules: {
      lexis: { words: [0, 1], pronouns: [], structures: [], tenses: [], phrases: [], sentences: [], recall: { items: { due: { due: 1 }, future: { due: Date.now() + 86400000 } } } },
      context: { storyResults: { "0": { complete: true, total: 2, correct: 2, score: 100 } }, readDone: [0], days: [] },
      pathway: { "a1-01": { started: true, completed: false } }
    } }) },
    addEventListener() {}
  };
  vm.runInNewContext(read("shared/core/learning-coach.js"), { window, document, Date }, { timeout: 3000 });
  assert.equal(root.children.length, 6);
  const metrics = root.children.find((node) => node.className === "coach-metrics");
  assert.equal(metrics.children[1].children[1].textContent, "1 tekrar");
  assert.equal(metrics.children[0].children[1].textContent, "2 / 10");
  assert.equal(metrics.children[3].children[1].textContent, "%100");
  const tasks = root.children.find((node) => node.className === "coach-task-list").children;
  assert.match(tasks[0].children[1].children[0].textContent, /Lexis/);
  assert.match(tasks[1].children[1].children[0].textContent, /Pathway/);
  assert.match(tasks[2].children[1].children[0].textContent, /Context/);
});

test("coach renders a safe empty-state plan without learner records", () => {
  const root = mockNode();
  const document = { readyState: "complete", getElementById: (id) => id === "learningCoach" ? root : null, createElement: mockNode, addEventListener() {} };
  const window = { LINGUA_DATA: { getCollection: () => [] }, LEARNING_PLATFORM_DB: { getSnapshot: () => ({ modules: {} }) }, addEventListener() {} };
  assert.doesNotThrow(() => vm.runInNewContext(read("shared/core/learning-coach.js"), { window, document, Date }, { timeout: 3000 }));
  assert.equal(root.children.length, 6);
  assert.match(root.children[0].children[1].textContent, /Akıllı Öğrenme Koçu/);
});


test("obsolete voice and speaking-speed settings are absent while American playback remains", () => {
  for (const file of ["lexis/index.html", "context/index.html", "pathway/index.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /speech-practice\.js|linguaSpeechControls|linguaSpeechVoice|linguaSpeechRate/);
  }

  const voices = [
    { name: "US English", lang: "en-US" },
    { name: "UK English", lang: "en-GB" }
  ];
  const window = {
    speechSynthesis: { getVoices: () => voices, cancel() {}, speak() {} }
  };
  class SpeechSynthesisUtterance {
    constructor(text) { this.text = text; }
  }
  vm.runInNewContext(read("shared/core/american-speech.js"), { window, SpeechSynthesisUtterance });
  assert.equal(window.LINGUA_SPEECH.americanVoice().name, "US English");
  assert.equal(window.LINGUA_SPEECH.create("Hello").lang, "en-US");
});

test("Pathway four-skill lesson interactions remain in source", () => {
  const html = read("pathway/index.html");
  const app = read("pathway/js/app.js");
  assert.match(html, /american-speech\.js/);
  assert.match(app, /data-skill-transcript/);
  assert.match(app, /data-skill-listen/);
  assert.match(app, /data-speaking-record/);
  assert.match(app, /data-speaking-playback/);
  assert.match(app, /getUserMedia/);
  assert.match(app, /data-skill-writing/);
});


test("hotel service language uses the American front desk expression", () => {
  const pathway = read("pathway/js/app.js");
  const lexicon = read("shared/data/language-data.js");
  assert.match(pathway, /hotel front desk/);
  assert.doesNotMatch(pathway, /hotel reception/);
  assert.doesNotMatch(lexicon, /hotel reception/);
  assert.doesNotMatch(pathway, /could we have the bill when we're ready/i);
  assert.match(pathway, /could we have the check when we're ready/i);
  assert.doesNotMatch(lexicon, /Could we have the bill separately/);
});

test("restaurant language and hotel reservation questions are natural American English", () => {
  const pathway = read("pathway/js/app.js");
  const lexicon = read("shared/data/language-data.js");
  assert.match(pathway, /Could we have the check, please/);
  assert.match(pathway, /opts:\["the check","the gate","the passport"\]/);
  assert.doesNotMatch(pathway, /Could we have the bill/);
  assert.doesNotMatch(lexicon, /Could we have the bill/);
  assert.match(lexicon, /Could we have the check, please/);
  assert.match(pathway, /I have reservation under name Yılmaz/);
  assert.doesNotMatch(pathway, /I have the reservation under Yılmaz/);
});

test("Pathway everyday and travel vocabulary follows American usage", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /take out the trash/);
  assert.match(source, /do the laundry/);
  assert.match(source, /sidewalk/);
  assert.match(source, /one-way\/round-trip ticket/);
  assert.match(source, /a round-trip ticket/);
  assert.match(source, /Which bay does the bus leave from\?/);
  assert.doesNotMatch(source, /\b(?:rubbish|pavement|timetable|trousers|single ticket|return ticket)\b/i);
});

test("American English examples avoid remaining British informal terms", () => {
  const lexicon = read("shared/data/language-data.js");
  const pathway = read("pathway/js/app.js");
  assert.doesNotMatch(lexicon, /\bloo\b/i);
  assert.doesNotMatch(pathway, /Hey mate,/);
  assert.match(pathway, /Hey there,/);
});

test("all modules load the latest shared American English vocabulary", () => {
  assert.match(read("lexis/index.html"), /language-data\.js\?v=19/);
  assert.match(read("context/index.html"), /language-data\.js\?v=17/);
  assert.match(read("pathway/index.html"), /language-data\.js\?v=17/);
});

test("Lexis shared vocabulary avoids British-only wording in core examples", () => {
  const source = read("shared/data/language-data.js");
  assert.doesNotMatch(source, /Britanya|British English|\\bBrE\\b/);
  for (const term of ["queue", "rubbish", "pavement", "timetable", "pushchair", "petrol", "motorway", "knackered", "chemist's", "postcode", "single ticket", "return ticket"]) {
    assert.equal(source.toLowerCase().includes(term.toLowerCase()), false, "British term remains: " + term);
  }
  assert.match(source, /wait in line for tickets/);
  assert.match(source, /take out the trash/);
  assert.match(source, /take the elevator/);
  assert.match(source, /gas station/);
  assert.match(source, /round-trip ticket/);
  assert.match(source, /on vacation/);
});
test("Pathway and Context core content consistently use American English spelling", () => {
  const pathway = read("pathway/js/app.js");
  const context = read("context/stories.js");
  const lexicon = read("shared/data/language-data.js");
  const examples = read("shared/data/lexis-context-examples.js");
  for (const [name, source] of [["Pathway", pathway], ["Context", context], ["Lexis", lexicon], ["Context examples", examples]]) {
    assert.doesNotMatch(source, /\b(?:travelling|travelled|centre|organise|organised|realise|realised|apologise|apologised|practise|practised|licence|colour|colourful|favourite)\b/i, name + " contains British spelling");
  }
  assert.match(pathway, /I'm here on vacation/);
  assert.match(pathway, /on the weekend/);
  assert.match(pathway, /city center/);
  assert.match(context, /soccer game/);
  assert.match(examples, /driver's license/);
});

test("Pathway airport check-in phrase has an exact shared Lexis translation", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const card = window.LINGUA_DATA.getVocabulary("I'm here to check in.");
  assert.ok(card, "the Pathway phrase must resolve through the shared Lexis dictionary");
  assert.match(card.meaning, /check-in işlemi yaptırmak/);
  assert.match(card.example, /check in for my flight/);
});

test("Lexis shared vocabulary includes the Pathway phrasal verb carry out", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const card = window.LINGUA_DATA.getVocabulary("carry out");
  assert.ok(card, "carry out should be available in the shared Lexis vocabulary");
  assert.equal(card.category, "phrasal");
  assert.match(card.meaning, /gerçekleştirmek|yürütmek/);
  assert.match(card.example, /carried out a survey/);
});

test("Pathway phrasal-verb questions use natural collocations", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /The committee will ___ the survey next week\.",opts:\["look after","carry out","turn down"\],a:1/);
  assert.doesNotMatch(source, /The committee will ___ the proposal next week\.",opts:\["look after","carry out","turn down"\]/);
});

test("A2 shopping and work assessments use natural, unambiguous English", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /Can I ___ this jacket on\?",opts:\["try","wear","make"\]/);
  assert.match(source, /I returned the shoes and got a full ___\.",opts:\["receipt","refund","size"\]/);
  assert.match(source, /I have a ___ at a hospital\. I work as a nurse\.",opts:\["work","working","job"\]/);
  assert.doesNotMatch(source, /Can I ___ this jacket on\?",opts:\["try","wear","put"\]/);
  assert.doesNotMatch(source, /My ___ is a nurse\. She works at a hospital\./);
});

test("Pathway lesson assessments have valid, unambiguous questions and answer keys", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0, "lesson data boundary should exist");
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__ASSESSMENT_DATA__ = { lessons, quizExtension };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const { lessons, quizExtension } = window.__ASSESSMENT_DATA__;
  assert.ok(Array.isArray(lessons) && lessons.length >= 30, "the A1–B2 lesson bank should be present");
  const failures = [];
  const answerPositions = [0, 0, 0];
  for (const lesson of lessons) {
    const questions = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(Array.isArray(quizExtension[lesson.id]) ? quizExtension[lesson.id] : [])
    ];
    const promptKeys = questions.map(q => String(q.q || "").trim().toLocaleLowerCase("en-US"));
    if (new Set(promptKeys).size !== promptKeys.length) failures.push(lesson.id + ": duplicate assessment prompts");
    if (questions.length < 3) failures.push(lesson.id + ": fewer than 3 questions");
    questions.forEach((q, index) => {
      const options = q && q.opts;
      if (!q || typeof q.q !== "string" || !q.q.trim()) failures.push(lesson.id + " Q" + (index + 1) + ": missing prompt");
      if (!Array.isArray(options) || options.length < 2 || options.some(x => typeof x !== "string" || !x.trim())) failures.push(lesson.id + " Q" + (index + 1) + ": invalid options");
      else {
        const normalized = options.map(x => x.trim().toLocaleLowerCase("en-US"));
        if (new Set(normalized).size !== normalized.length) failures.push(lesson.id + " Q" + (index + 1) + ": duplicate options");
        if (!Number.isInteger(q.a) || q.a < 0 || q.a >= options.length) failures.push(lesson.id + " Q" + (index + 1) + ": answer index out of range");
        else if (options.length === 3) answerPositions[q.a]++;
      }
      if (typeof q.why !== "string" || !q.why.trim()) failures.push(lesson.id + " Q" + (index + 1) + ": missing answer explanation");
    });
  }
  assert.deepEqual(failures, [], failures.slice(0, 30).join("\n"));
  assert.ok(Math.max(...answerPositions) - Math.min(...answerPositions) <= 1, "Pathway correct answers should be evenly distributed across three option positions: " + JSON.stringify(answerPositions));
});

test("Pathway renders the complete A1-B2 course in its authored teaching sequence", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0, "lesson data boundary should exist");
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__COURSE_DATA__ = { lessons, quizExtension, a1TeachingOrder, a2TeachingOrder, b1TeachingOrder, b2TeachingOrder };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const data = window.__COURSE_DATA__;
  const expectedCounts = { A1: 18, A2: 39, B1: 22, B2: 18 };
  const seen = new Set();
  for (const level of ["A1", "A2", "B1", "B2"]) {
    const group = data.lessons.filter((lesson) => lesson.level === level);
    assert.equal(group.length, expectedCounts[level], level + " lesson count changed; review the curriculum before updating this guard");
    const order = data[level.toLowerCase() + "TeachingOrder"];
    assert.equal(Array.from(group, (lesson) => lesson.id).join("|"), Array.from(order).join("|"), level + " lessons must render in the authored teaching sequence");
  }
  for (const lesson of data.lessons) {
    assert.ok(lesson.id && lesson.title && lesson.goal, "every lesson needs a stable id, title, and learning goal");
    assert.ok(Number.isFinite(lesson.minutes) && lesson.minutes > 0, lesson.id + " needs a valid duration");
    assert.ok(Array.isArray(lesson.topics) && lesson.topics.length > 0, lesson.id + " needs visible topics");
    assert.ok(!seen.has(lesson.id), "duplicate lesson id: " + lesson.id);
    seen.add(lesson.id);
    const questions = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(Array.isArray(data.quizExtension[lesson.id]) ? data.quizExtension[lesson.id] : [])
    ];
    assert.ok(questions.length >= 3, lesson.id + " needs at least three assessment questions");
    for (const [index, question] of questions.entries()) {
      assert.ok(question.q && Array.isArray(question.opts) && question.opts.length >= 2, lesson.id + " Q" + (index + 1) + " has incomplete question data");
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, lesson.id + " Q" + (index + 1) + " has an invalid answer key");
      assert.ok(typeof question.why === "string" && question.why.trim(), lesson.id + " Q" + (index + 1) + " needs an explanation");
    }
  }
  assert.equal(data.lessons.length, 97, "unexpected total lesson count; review all CEFR levels");
});

test("Every Pathway topic has complete teacher explanation, formula, and examples", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__TOPIC_DATA__ = { lessons, topicDetails, topicClarity, topicCoaching };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const data = window.__TOPIC_DATA__;
  const failures = [];
  for (const lesson of data.lessons) {
    const details = data.topicDetails[lesson.id] || [];
    const clarity = data.topicClarity[lesson.id] || [];
    const coaching = data.topicCoaching[lesson.id] || [];
    if (details.length !== lesson.topics.length) failures.push(lesson.id + ": topic details " + details.length + "/" + lesson.topics.length);
    if (clarity.length !== lesson.topics.length) failures.push(lesson.id + ": clarity notes " + clarity.length + "/" + lesson.topics.length);
    if (coaching.length !== lesson.topics.length) failures.push(lesson.id + ": coaching notes " + coaching.length + "/" + lesson.topics.length);
    details.forEach((detail, index) => {
      if (!Array.isArray(detail) || !detail[0]?.trim() || !detail[1]?.trim() || !Array.isArray(detail[2]) || !detail[2].length) {
        failures.push(lesson.id + " topic " + (index + 1) + ": missing explanation, formula, or examples");
      }
    });
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("Context story-comprehension questions have valid answer indexes and explanations", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const stories = window.A2_STORIES;
  assert.ok(Array.isArray(stories) && stories.length === 100);
  const failures = [];
  const answerPositions = [0, 0, 0];
  for (const [storyIndex, story] of stories.entries()) {
    const questions = story.questions;
    if (!Array.isArray(questions) || questions.length < 3) {
      failures.push("Story " + (storyIndex + 1) + ": fewer than 3 questions");
      continue;
    }
    const promptKeys = questions.map(q => String(q && q.q || "").trim().toLocaleLowerCase("en-US"));
    if (new Set(promptKeys).size !== promptKeys.length) failures.push("Story " + (storyIndex + 1) + ": duplicate question prompts");
    const answerKeys = questions.map(q => Array.isArray(q && q.a) ? String(q.a[Number(q.c)] || "").trim().toLocaleLowerCase("en-US") : "");
    if (new Set(answerKeys).size !== answerKeys.length) failures.push("Story " + (storyIndex + 1) + ": repeated correct-answer targets");
    questions.forEach((q, questionIndex) => {
      const options = q && q.a;
      if (!q || typeof q.q !== "string" || !q.q.trim()) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": missing prompt");
      if (!Array.isArray(options) || options.length < 2 || options.some(x => typeof x !== "string" || !x.trim())) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": invalid options");
      else {
        const normalized = options.map(x => x.trim().toLocaleLowerCase("en-US"));
        if (new Set(normalized).size !== normalized.length) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": duplicate options");
        if (!Number.isInteger(Number(q.c)) || Number(q.c) < 0 || Number(q.c) >= options.length) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": answer index out of range");
        else if (options.length === 3) answerPositions[Number(q.c)]++;
      }
      if (typeof q.why !== "string" || !q.why.trim()) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": missing explanation");
    });
  }
  assert.deepEqual(failures, [], failures.slice(0, 30).join("\n"));
  assert.ok(Math.max(...answerPositions) - Math.min(...answerPositions) <= 1, "Context correct answers should be evenly distributed across three option positions");
  assert.equal(stories[3].questions[0].q, "Why couldn't David go to work?");
  assert.equal(stories[3].questions[0].a[Number(stories[3].questions[0].c)], "He felt too unwell to travel.");
});

test("assessment results show only correct count, blank count, and wrong question numbers with correct answers", () => {
  const pathway = read("pathway/js/app.js");
  const context = read("context/js/app.js");
  assert.match(pathway, /"Doğru: "\+correct\+" · Boş: "\+blank\+" · Yanlış: "\+/);
  assert.match(pathway, /wrong\.push\(\(i\+1\)\+"-"\+q\.opts\[q\.a\]\)/);
  assert.match(pathway, /if\(blank>0\)return/);
  assert.match(pathway, /if\(passed\)\{root\.querySelectorAll\("\.quiz \.option"\)\.forEach\(button=>button\.disabled=true\)/);
  assert.match(pathway, /isValidAssessmentQuestion/);
  assert.match(context, /getValidStoryQuestions/);
  assert.match(context, /if\(\$\("storyCheck"\)\.disabled\)return/);
  assert.match(context, /"Doğru: "\+correct\+" · Boş: "\+blank\+" · Yanlış: "\+/);
  assert.match(context, /wrong\.push\(\(i\+1\)\+"-"\+q\.a\[q\.c\]\)/);
  assert.match(context, /if\(blank>0\)return/);
});

test("Pathway header badge shows Seviyeler, selected level, and active lesson code", () => {
  const app = read("pathway/js/app.js");
  assert.match(app, /selectedLevel\|\|"Seviyeler"/);
  assert.match(app, /badge\.hidden=false/);
  assert.ok(app.includes('current.level+"-"+String(lessons.filter'));
});
test("all LINGUA pages share the same dark canvas, including iOS Safari overscroll", () => {
  const pages = ["index.html", "lexis/index.html", "context/index.html", "pathway/index.html"];
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /(?:\.\.\/|\.\/)?css\/theme\.css\?v=1/, file + " must load the shared theme after its module stylesheet");
  }
  const theme = read("css/theme.css");
  assert.match(theme, /html\s*\{[^}]*background-color:\s*#10131b/s);
  assert.match(theme, /html\s*\{[^}]*background-image:\s*radial-gradient\(circle at top,#263653,#10131b 58%\)/s);
  assert.match(theme, /body\s*\{[^}]*min-height:\s*100dvh/s);
  assert.match(theme, /body\s*\{[^}]*background-image:\s*radial-gradient\(circle at top,#263653,#10131b 58%\)!important/s);
});

test("Lexis, Context, and Pathway share the same centered three-slot header geometry", () => {
  for (const file of ["lexis/css/app.css", "context/css/app.css", "pathway/css/app.css"]) {
    const css = read(file);
    assert.match(css, /grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)!important/);
    assert.match(css, /\.module-name-button\{[\s\S]*?border-radius:14px!important/);
    assert.match(css, /\.module-center-home\{[\s\S]*?justify-self:center!important/);
    assert.match(css, /\.active-lesson-badge\{[\s\S]*?border-radius:14px!important/);
  }
  assert.match(read("lexis/index.html"), /app\.css\?v=8/);
  assert.match(read("context/index.html"), /app\.css\?v=2/);
  assert.match(read("pathway/index.html"), /app\.css\?v=7/);
});
test("Pathway level badge shows selected level and lesson code", () => {
  const source = read("pathway/js/app.js");
  assert.ok(source.includes('selectedLevel||"Seviyeler"'));
  assert.ok(source.includes("badge.hidden=false"));
});

test("Context editorial fixes stay grounded in story text", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.equal(stories[2].questions[8].a[stories[2].questions[8].c], "Every evening");
  assert.equal(stories[7].questions[9].a[stories[7].questions[9].c], "Sunday lunches from their childhood");
  assert.equal(stories[8].questions[9].a[stories[8].questions[9].c], "An hour");
  assert.equal(stories[9].questions[7].why, "Evde buluşmayı Mia önerdi.");
});

test("Context batch 2 editorial fixes avoid unsupported inference and grammar errors", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.equal(stories[10].questions[6].q, "What had the manager always said about the apartment?");
  assert.equal(stories[10].questions[6].a[stories[10].questions[6].c], "It was empty.");
  assert.equal(stories[12].questions[2].a[stories[12].questions[2].c], "He was unsure how to use one.");
  assert.equal(stories[17].questions[7].q, "What did the neighbors bring the following weekend?");
});

test("Context travel dialogue uses consistent US place names and avoids invented gender", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.equal(stories[32].questions[9].a[stories[32].questions[9].c], "The host agrees to bring two menus.");
  assert.match(stories[33].title, /New York/);
  assert.match(stories[33].text, /Times Square/);
  assert.doesNotMatch(stories[33].text, /Piccadilly Circus/);
});

test("Context batch 3 preserves allergy uncertainty, US floor wording, and unique car-rental questions", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.match(stories[40].questions[9].a[stories[40].questions[9].c], /chef will confirm/);
  assert.match(stories[41].text, /I'll give you my number now/);
  assert.equal(stories[42].questions[7].why, "Yazıcı birinci kattaki iş merkezinin yakınında.");
  assert.equal(stories[46].questions[0].why, "Kahvaltı birinci kattaki otel restoranında servis ediliyor.");
  const carRentalPrompts = stories[49].questions.map(q => q.q.toLowerCase());
  assert.equal(new Set(carRentalPrompts).size, carRentalPrompts.length);
  assert.equal(stories[49].questions[8].q, "What does 'built-in' mean in this context?");
});

test("Context batch 4 resolves dietary ambiguity, privacy, duplicate prompts and US wording", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.match(stories[51].text, /doesn't contain cheese/);
  assert.match(stories[52].text, /I'll give you my number now/);
  assert.equal(new Set(stories[52].questions.map(q => q.q)).size, 10);
  assert.equal(new Set(stories[53].questions.map(q => q.q)).size, 10);
  assert.equal(stories[53].questions[9].a[stories[53].questions[9].c], "Will not establish a connection");
  assert.equal(stories[55].questions[4].a[stories[55].questions[4].c], "The waiter");
  assert.equal(new Set(stories[56].questions.map(q => q.q)).size, 10);
  assert.match(stories[58].text, /bellhop/);
});

test("Context batch 5 removes repeated details and tests added dialogue accurately", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.equal(stories[50].questions[7].q, "What information does the traveler give for possible delivery?");
  assert.equal(stories[51].questions[8].q, "What does 'side salad' mean?");
  assert.match(stories[53].text, /it's free for hotel guests/);
  assert.equal(stories[53].questions[5].a[stories[53].questions[5].c], "No, it's free for hotel guests");
});

test("Context stories 46 and 48 use natural American English and consistent details", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[45].text, /Does this bus go downtown\\?/);
  assert.doesNotMatch(stories[45].text, /go to the downtown/);
  assert.equal(stories[45].questions[6].a[stories[45].questions[6].c], "Two dollars");
  assert.match(stories[45].questions[6].why, /dolar/);
  assert.match(stories[47].text, /an ocean view/);
  assert.match(stories[47].text, /an ocean-view room/);
  assert.doesNotMatch(stories[47].text, /a ocean/);
});

test("Context travel and service stories use consistent US dollar amounts", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[31].text, /twenty dollars/);
  assert.doesNotMatch(stories[31].questions.flatMap(q => q.a).join(" "), /pounds?/i);
  assert.equal(stories[31].questions[5].a[stories[31].questions[5].c], "Twenty dollars");
  assert.match(stories[35].text, /twenty dollars per person/);
  assert.doesNotMatch(stories[35].questions.flatMap(q => q.a).join(" "), /pounds?/i);
  assert.equal(stories[35].questions[2].a[stories[35].questions[2].c], "$20 per person");
  assert.match(stories[37].text, /eight dollars and fifty cents/);
  assert.equal(stories[37].questions[9].a[stories[37].questions[9].c], "Eight dollars and fifty cents");
  assert.match(stories[49].text, /twelve dollars per day/);
  assert.equal(stories[49].questions[1].a[stories[49].questions[1].c], "$12");
  assert.equal(stories[63].text.includes("Here's ten dollars."), true);
  assert.equal(stories[63].questions[9].a[stories[63].questions[9].c], "Four dollars");
  assert.equal(stories[66].questions[0].q, "Where is the drugstore?");
});

test("Context stories 61-80 keep translations, answers, and questions aligned", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;

  assert.match(stories[71].tr, /New York/);
  assert.doesNotMatch(stories[71].tr, /Londra/);
  assert.equal(stories[75].questions[1].a[stories[75].questions[1].c], "Dark clouds appeared");
  assert.match(stories[76].questions[1].why, /bagaj hizmetleri/);
  assert.equal(stories[76].questions[7].a[stories[76].questions[7].c], "Reported the same mistake");
  assert.equal(stories[76].questions[8].a[stories[76].questions[8].c], "They continued their vacations");
  assert.equal(stories[79].questions[6].a[stories[79].questions[6].c], "Before the bus arrived");
  assert.equal(stories[79].questions[8].a[stories[79].questions[8].c], "It made his morning much easier");
  assert.equal(stories[60].questions[3].q, "What does the passenger say about the bus?");
});

test("Context stories 81-100 use natural, answerable questions and correct grammar", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[93].text, /A few weeks earlier, Daniel had received a job offer/);
  assert.doesNotMatch(stories[93].text, /had been offered a job/);
  assert.match(stories[93].tr, /Birkaç hafta önce/);
  assert.equal(stories[82].questions[9].q, "What does 'local information' mean?");
  assert.equal(stories[86].questions[9].q, "What does 'inconvenient' mean in this story?");
  assert.equal(stories[89].questions[9].q, "What does 'slightly different spelling' mean?");
  assert.equal(stories[90].questions[9].q, "What does 'familiar' mean in this story?");
  assert.equal(stories[99].questions[5].q, "Who did she want to spend more time with?");
});

test("New Context phrases are included in the central Lexis phrase deck", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const fronts = new Set(window.CONTEXT_VOCABULARY.map(phrase => phrase.front.toLowerCase()));
  for (const phrase of ["local information", "baggage service desk", "ocean pollution", "on foot", "slightly different spelling"]) {
    assert.ok(fronts.has(phrase), "Missing Lexis phrase: " + phrase);
  }
  const wordFronts = new Set(window.DECKS.words.map(word => word.front.toLowerCase()));
  for (const phrase of ["local information", "baggage service desk", "ocean pollution", "on foot", "slightly different spelling"]) {
    assert.ok(!wordFronts.has(phrase), "Multiword phrase duplicated in Lexis word deck: " + phrase);
  }
});

test("Early Context stories use distinct questions and natural American English", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[0].questions[6].q, "How did Emma feel about asking the driver for help?");
  assert.equal(stories[0].questions[9].a[stories[0].questions[9].c], "The city museum");
  assert.equal(stories[2].questions[6].q, "Who explained why the elderly guest played the tune?");
  assert.equal(stories[3].questions[9].q, "What did David do with his meetings?");
  assert.equal(stories[5].questions[1].a[stories[5].questions[1].c], "She had no phone and couldn't pay by card.");
  assert.equal(stories[6].questions[7].a[stories[6].questions[7].c], "Meet people");
  assert.equal(stories[12].questions[4].a[stories[12].questions[4].c], "A video call");
  assert.equal(stories[17].questions[8].a[stories[17].questions[8].c], "Neighbors began spending time together");
  assert.match(stories[1].text, /box of pastries/);
  assert.match(stories[4].text, /thrift store/);
  assert.match(stories[15].tr, /bir metre bile/);
  assert.match(stories[16].text, /Chicago/);
  assert.match(stories[16].text, /used bookstore/);
  assert.match(stories[18].text, /wished he could disappear/);
});

test("Early Context story questions test distinct facts and corrected details", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[9].questions[6].q, "Why did they decide not to cancel the plan?");
  assert.equal(stories[9].questions[8].q, "When did everyone arrive at Mia's house?");
  assert.equal(stories[31].questions[4].q, "What does 'late check-out' mean?");
  assert.equal(stories[31].questions[6].q, "How does the guest respond to the 1:30 check-out offer?");
  assert.equal(stories[40].questions[8].q, "What is the mushroom risotto made with?");
  assert.equal(stories[48].questions[9].q, "What does 'one-day ticket' mean?");
  assert.equal(stories[51].questions[7].q, "What does the waiter ask about the side salad?");
  assert.equal(stories[57].questions[8].a[stories[57].questions[8].c], "On the bed");
  assert.equal(stories[58].questions[5].a[stories[58].questions[5].c], "Away from the road");
  assert.equal(stories[59].questions[6].q, "What does 'take off' mean in this conversation?");
});

test("Context train dialogue answers match the revised US route", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const story = window.A2_STORIES[34];
  assert.equal(story.questions[2].q, "Which track should the passenger use?");
  assert.equal(story.questions[4].a[story.questions[4].c], "It is going to Providence.");
  assert.equal(story.questions[6].q, "When is the next train to Boston?");
  assert.match(story.text, /Boston/);
  assert.match(story.text, /Providence/);
  assert.doesNotMatch(story.text, /Windsor|Reading/);
});

test("Early Context stories use US units, retail terms, and rail terminology", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[8].text, /used bookstore/);
  assert.match(stories[22].text, /several miles to school/);
  assert.match(stories[23].text, /register would come up short/);
  assert.equal(stories[23].questions[7].q, "What does 'come up short' mean here?");
  assert.match(stories[34].text, /Boston/);
  assert.match(stories[34].text, /Providence/);
  assert.match(stories[34].text, /Track three/);
  assert.doesNotMatch(stories[34].text, /Windsor|Reading|platform/i);
});

test("Context stories 31-40 avoid repeated questions and preserve dialogue details", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[30].questions[7].a[stories[30].questions[7].c], "Change the connecting flight");
  assert.equal(stories[30].questions[8].q, "What does 'connecting flight' mean?");
  assert.equal(stories[31].questions[6].q, "How does the guest respond to the 1:30 check-out offer?");
  assert.equal(stories[32].questions[5].a[stories[32].questions[5].c], "Near the back, by the window");
  assert.match(stories[32].text, /quieter table near the back, by the window/);
  assert.equal(stories[33].questions[2].a[stories[33].questions[2].c], "A newsstand");
  assert.match(stories[33].text, /next to the newsstand/);
  assert.equal(stories[34].questions[3].q, "What does 'get off' mean in this conversation?");
  assert.equal(stories[35].questions[7].a[stories[35].questions[7].c], "A walking tour");
  assert.equal(stories[36].questions[4].q, "What does 'receipt' mean?");
  assert.equal(stories[37].questions[4].q, "What does 'oat milk' refer to?");
  assert.equal(stories[37].questions[8].q, "What does the barista say after the customer pays?");
  assert.equal(stories[38].questions[8].q, "What does 'make you sleepy' mean?");
  assert.equal(stories[39].questions[5].q, "What does 'boarding' mean?");
});

test("Context stories 41-60 keep answer details accurate and avoid repeated prompts", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[41].questions[4].a[stories[41].questions[4].c], "Safely");
  assert.equal(stories[42].questions[8].a[stories[42].questions[8].c], "Printing the boarding pass");
  assert.equal(stories[44].questions[6].q, "What does 'extra cover' mean in this conversation?");
  assert.equal(stories[45].questions[8].q, "What does 'tap-to-pay' mean?");
  assert.equal(stories[46].questions[4].q, "What does 'first floor' mean in American English?");
  assert.equal(stories[47].questions[8].q, "What does the receptionist advise about packing tonight?");
  assert.equal(stories[48].questions[3].q, "What does 'audio guide' refer to?");
  assert.equal(stories[50].questions[7].a[stories[50].questions[7].c], "The hotel address");
  assert.equal(stories[51].questions[7].a[stories[51].questions[7].c], "Whether the guest wants dressing");
  assert.equal(stories[52].questions[9].q, "What does the receptionist suggest while the guest waits?");
  assert.equal(stories[54].questions[4].q, "What does 'accessible restroom' mean?");
  assert.equal(stories[55].questions[8].q, "What does 'vegetarian options' mean?");
  assert.equal(stories[57].questions[5].q, "What does the receptionist say about the express service price?");
  assert.equal(stories[58].questions[3].q, "What does 'away from the road' mean?");
  assert.equal(stories[59].questions[4].q, "What does 'a separate tray' mean?");
  assert.match(stories[44].text, /driver's license/);
  assert.match(stories[49].text, /driver's license/);
});

test("American English Context vocabulary is synchronized with Lexis", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const phrases = new Set(window.CONTEXT_VOCABULARY.map(item => item.front.toLowerCase()));
  for (const phrase of ["newsstand", "tap-to-pay", "driver's license", "accessible restroom", "audio guide", "used bookstore", "come up short", "comfortable shoes", "old bridge", "dessert menu", "swallow plastic"]) {
    assert.ok(phrases.has(phrase), "Missing Context phrase in Lexis: " + phrase);
  }
  assert.ok(window.WORD_DISPLAY_PRIORITY.includes("newsstand"));
  assert.ok(window.WORD_DISPLAY_PRIORITY.includes("boarding"));
});

test("Context stories 62, 65, 66, 70 and 76 test distinct details", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[61].questions[5].q, "What does the guide recommend wearing?");
  assert.equal(stories[64].questions[6].a[stories[64].questions[6].c], "The old bridge");
  assert.equal(stories[65].questions[7].q, "What does 'room service' mean?");
  assert.equal(stories[69].questions[7].a[stories[69].questions[7].c], "They didn't want any because they were full.");
  assert.match(stories[69].text, /they were full/);
  assert.equal(stories[75].questions[8].q, "Why had some of the sea turtles been rescued?");
  assert.match(stories[75].text, /swallowing plastic/);
});

test("Context stories 41-50 use American English and grounded non-duplicate checks", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[45].title, /Downtown/);
  assert.match(stories[45].text, /Two dollars/);
  assert.match(stories[45].text, /tap-to-pay card/);
  assert.match(stories[46].text, /Whole-wheat/);
  assert.match(stories[47].title, /Ocean-View/);
  assert.match(stories[48].title, /New York/);
  assert.match(stories[48].text, /Times Square/);
  assert.doesNotMatch(stories[48].text, /Tower of London|London/);
  assert.equal(stories[40].questions[9].a[stories[40].questions[9].c], "The risotto is vegetarian, and the chef will confirm the nut information.");
  assert.equal(stories[43].questions[4].a[stories[43].questions[4].c], "Willingness to help");
});

test("Context stories 47 and 49 retain corrected unique questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[46].questions[2].a[stories[46].questions[2].c], "Whole-wheat toast");
  assert.match(stories[46].questions[8].q, /served/);
  assert.equal(stories[48].questions[5].a[stories[48].questions[5].c], "As many times as they like");
  assert.equal(stories[48].questions[9].q, "What does 'one-day ticket' mean?");
});

test("Context stories 51-60 use American English and clearer question targets", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories[54].questions[4].q, "What does 'accessible restroom' mean?");
  assert.match(stories[54].questions[9].q, /nearby/);
  assert.match(stories[57].text, /Eight dollars/);
  assert.doesNotMatch(stories[57].text, /pounds/);
  assert.match(stories[58].questions[2].a[1], /\$10/);
  assert.match(stories[59].text, /full-size bottle of water/);
});

test("Lexis central vocabulary includes Context's US rail meaning of track", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const track = window.DECKS.words.find(card => card.front === "track");
  assert.ok(track, "track must be available in the main Lexis word deck");
  assert.match(track.meaning, /Tren hattı; ray hattı/);
  assert.equal(track.example, "The train leaves from track four.");
  assert.equal(window.LEXIS_SHARED_DB.getVocabulary("track").translation, "Tren dördüncü hattan kalkıyor.");
  assert.ok(window.CONTEXT_VOCABULARY.some(card => card.front === "track" && card.source === "Context"));
});

test("Context bus and Boston train stories keep US wording and grounded answers", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[60].text, /Does this bus go downtown\\?/);
  assert.doesNotMatch(stories[60].text, /go to the downtown/);
  assert.match(stories[73].title, /Boston/);
  assert.match(stories[73].tr, /Boston'a tren bileti/);
  assert.equal(stories[73].questions[0].a[stories[73].questions[0].c], "Boston");
  assert.equal(stories[73].questions[1].a[stories[73].questions[1].c], "Track four");
  assert.equal(stories[73].questions[6].a[stories[73].questions[6].c], "His sister");
  assert.match(stories[73].questions[6].why, /kız kardeşini/);
  assert.equal(stories[73].words.filter(w => /track/i.test(w[0])).map(w => w[1]).join("|"), "dördüncü hat|hat; ray hattı");
});

test("Context stories 61-70 follow American English conventions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[60].title, /Downtown/);
  assert.match(stories[60].text, /tap-to-pay cards/);
  assert.match(stories[61].text, /fifteen dollars/);
  assert.doesNotMatch(stories[61].text, /pounds/);
  assert.match(stories[63].text, /keychains/);
  assert.match(stories[63].text, /six dollars/);
  assert.match(stories[64].text, /Twenty-four dollars/);
  assert.match(stories[66].title, /Drugstore/);
  assert.doesNotMatch(stories[66].text, /pharmacy/);
  assert.match(stories[69].questions[9].q, /take the rest home/);
});

test("Context stories 71-80 include corrected US settings and clearer questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[71].title, /New York/);
  assert.match(stories[71].text, /New York/);
  assert.match(stories[73].title, /Boston/);
  assert.match(stories[73].text, /Boston/);
  assert.match(stories[70].questions[6].q, /relieved/);
  assert.match(stories[77].questions[5].q, /recognized/);
  assert.equal(stories[79].questions[5].a[stories[79].questions[5].c], "He could not read the small signs.");
  assert.equal(stories[79].questions[6].a[stories[79].questions[6].c], "Before the bus arrived");
});

test("Context stories 72-90 use US city and rail terms and correct language", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[71].title, /New York/);
  assert.match(stories[73].title, /Boston/);
  assert.match(stories[73].text, /track four/);
  assert.match(stories[76].text, /baggage service desk/);
  assert.match(stories[82].questions[0].why, /kurabiye/);
  assert.equal(stories[88].questions[2].a[stories[88].questions[2].c], "On weekends");
  assert.match(stories[89].title, /Front-Desk Clerk/);
  assert.match(stories[89].questions[8].q, /confirmation number/);
});
