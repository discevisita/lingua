const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
function load(file, window = {}) {
  vm.runInNewContext(read(file), { window }, { timeout: 15000 });
  return window;
}
const normalize = value => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

test("Oxford 3000 batch 7 adds 25 complete cards in descending SUBTLEX-US order", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const words = window.DECKS.words;
  const cards = words.filter(card => card.expansionBatch === "2026-12-08-07");
  assert.equal(cards.length, 25);
  assert.equal(words.length, 1658);
  assert.equal(new Set(words.map(card => normalize(card.front))).size, words.length);
  const ids = words.map(card => card.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(cards.every(card => card.meaning && card.example && card.translation && card.level && card.category));
  assert.ok(cards.every(card => card.source === "Oxford 3000 (American English)" && card.oxford3000 === true));
  assert.ok(cards.every(card => Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US"));
  assert.ok(cards.every((card, index) => index === 0 || cards[index - 1].frequencyCount >= card.frequencyCount));
  const examples = words.map(card => normalize(card.example).replace(/[.!?…]+$/, ""));
  assert.equal(new Set(examples).size, examples.length, "word cards must not reuse example sentences");
  for (const deck of ["verbs", "sentences"]) {
    const normalized = window.DECKS[deck].map(card => normalize(card.example).replace(/[.!?…]+$/, ""));
    assert.equal(new Set(normalized).size, normalized.length, deck + " cards must not reuse example sentences");
  }
  const priority = window.WORD_DISPLAY_PRIORITY || [];
  const prioritySet = new Set(priority.map(normalize));
  assert.ok(cards.every(card => prioritySet.has(normalize(card.front))), "all batch-7 cards must be in the display priority list");
});

test("Stage 2 metadata aligns POS and CEFR without guessing missing verb levels", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-content.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  const metadata = window.LEXIS_FILTER_METADATA;
  const collections = [...window.DECKS.words, ...window.DECKS.verbs, ...window.DECKS.sentences, ...window.SPOKEN_SUPPLEMENT];
  const mismatches = collections.flatMap(card => {
    const entry = metadata[normalize(card.front)] || {};
    const issues = [];
    if (entry.category && card.category && entry.category !== card.category) issues.push(card.front + " POS");
    if (entry.level && card.level && entry.level !== card.level) issues.push(card.front + " CEFR");
    return issues;
  });
  assert.deepEqual(mismatches, []);
  const levels = {
    treat: "B1", van: "B2", tight: "B1", bar: "A1", truck: "A1",
    pants: "A1", engineer: "A2", upon: "B1", within: "B1",
    whenever: "B2", though: "B2", unlikely: "B2"
  };
  for (const [front, level] of Object.entries(levels)) {
    assert.equal(metadata[front]?.level, level, front + " Oxford CEFR level");
    assert.match(metadata[front]?.levelSource || "", /Oxford 3000 American English/);
  }
  for (const front of ["membership", "mechanism"]) {
    assert.equal(metadata[front]?.level, "B2", front + " Oxford 5000 level");
    assert.equal(metadata[front]?.levelSource, "Oxford 5000 (American English)");
  }
  const verbCategories = {};
  for (const card of window.DECKS.verbs) {
    const category = metadata[normalize(card.front)]?.verbCategory;
    assert.ok(category, "missing reviewed verb POS metadata: " + card.front);
    verbCategories[category] = (verbCategories[category] || 0) + 1;
  }
  assert.equal(window.DECKS.verbs.length, 569);
  assert.deepEqual(verbCategories, { verb: 348, phrasal: 168, grammar: 46, other: 7 });
  const missingVerbLevels = window.DECKS.verbs.filter(card => !card.level && !metadata[normalize(card.front)]?.level);
  assert.equal(missingVerbLevels.length, 316, "unverified verb CEFR levels must remain explicitly unresolved");
});

test("Stage 2 corrects legacy taught-sense POS and preserves noun/verb homographs", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const byFront = new Map(window.DECKS.words.map(card => [normalize(card.front), card]));
  const corrections = {
    membership: "noun", mechanism: "noun", year: "noun", rack: "noun",
    surprise: "verb", confirm: "verb", up: "adverb", allergic: "adjective",
    nut: "noun", mist: "noun", cross: "verb", hidden: "adjective",
    beside: "preposition", toasted: "adjective", dressing: "noun",
    housekeeping: "noun", cathedral: "noun", chose: "verb", hiking: "noun",
    frustrated: "adjective", refreshed: "adjective", grilled: "adjective"
  };
  for (const [front, category] of Object.entries(corrections)) {
    assert.equal(byFront.get(front)?.category, category, front + " taught-sense POS");
  }
});

test("Stage 2 shared scripts load in all modules and are precached", () => {
  const lexis = read("lexis/index.html");
  const context = read("context/index.html");
  const pathway = read("pathway/index.html");
  const sw = read("sw.js");
  assert.match(lexis, /lexis-stage2-content\.js\?v=1/);
  assert.match(lexis, /lexis-stage2-metadata\.js\?v=1/);
  assert.match(context, /lexis-stage2-content\.js\?v=1/);
  assert.match(pathway, /lexis-stage2-content\.js\?v=1/);
  assert.match(sw, /lingua-platform-v241/);
  assert.match(sw, /lexis-stage2-content\.js\?v=1/);
  assert.match(sw, /lexis-stage2-metadata\.js\?v=1/);
});
