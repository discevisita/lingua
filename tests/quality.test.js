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
    assert.doesNotMatch(html, /speech-practice\\.js|linguaSpeechControls|linguaSpeechVoice|linguaSpeechRate/);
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
  assert.match(html, /american-speech\\.js/);
  assert.match(app, /data-skill-transcript/);
  assert.match(app, /data-skill-listen/);
  assert.match(app, /data-speaking-record/);
  assert.match(app, /data-speaking-playback/);
  assert.match(app, /getUserMedia/);
  assert.match(app, /data-skill-writing/);
});
