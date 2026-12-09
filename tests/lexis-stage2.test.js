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
test("Stage 2 Lexis restores the 25 reviewed Oxford batch-7 cards without duplicate fronts", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const cards = window.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-07");
  assert.equal(cards.length, 25);
  assert.equal(window.DECKS.words.length, 1658);
  const fronts = window.DECKS.words.map(card => String(card.front).trim().toLowerCase());
  assert.equal(new Set(fronts).size, fronts.length);
  assert.ok(cards.every(card => card.source === "Oxford 3000 (American English)" && card.frequencySource === "SUBTLEX-US" && card.id));
  const priority = window.WORD_DISPLAY_PRIORITY.map(value => String(value).trim().toLowerCase());
  assert.equal(new Set(priority).size, priority.length);
  const counts = new Map(window.DECKS.words.filter(card => Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US").map(card => [String(card.front).trim().toLowerCase(), card.frequencyCount]));
  const ranked = priority.filter(front => counts.has(front));
  for (let i = 1; i < ranked.length; i++) assert.ok(counts.get(ranked[i - 1]) >= counts.get(ranked[i]), "SUBTLEX-US order must be descending");
});
test("Stage 2 Lexis applies the reviewed 162-entry POS register and reconciles card metadata", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-pos-audit.js", window);
  const audit = window.LEXIS_POS_AUDIT;
  assert.equal(audit.uniqueUnclassifiedCount, 0);
  assert.equal(audit.entries.length, 162);
  assert.equal(new Set(audit.entries.map(item => item.front.toLowerCase())).size, 162);
  const allowed = new Set(["noun", "verb", "adjective", "adverb", "preposition", "phrasal", "grammar", "other"]);
  for (const item of audit.entries) {
    assert.equal(item.status, "reviewed");
    assert.ok(allowed.has(item.category));
    assert.equal(window.LEXIS_FILTER_METADATA[item.front.toLowerCase()]?.category, item.category);
  }
  for (const card of window.DECKS.words) {
    const metadata = window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()];
    if (metadata?.category && card.category) assert.equal(card.category, metadata.category, card.front + " POS");
    if (metadata?.level && card.level) assert.equal(card.level, metadata.level, card.front + " CEFR");
  }
  for (const card of window.DECKS.verbs) {
    const metadata = window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()];
    const normalizedCategory=card.category ? (card.category === "phrasal" ? "verb" : card.category) : metadata?.category;
    assert.ok(normalizedCategory || /^Tür:\s*/.test(card.meaning||""), card.front + " needs an explicit POS label or reviewed metadata");
    if(metadata?.category&&normalizedCategory) assert.equal(metadata.category, normalizedCategory, card.front + " metadata POS");
  }
});
test("Stage 2 Lexis corrects 48 taught-sense POS labels", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const expected = {"maximum":"adjective","minimum":"adjective","hidden":"adjective","beside":"preposition","toasted":"adjective","dressing":"noun","housekeeping":"noun","cathedral":"noun","chose":"verb","hiking":"noun","frustrated":"adjective","refreshed":"adjective","grilled":"adjective","icing":"noun","dancing":"noun","closed":"adjective","bomb":"noun","note":"noun","shop":"noun","band":"noun","magic":"noun","copy":"noun","warm":"adjective","pregnant":"adjective","treat":"verb","everywhere":"adverb","van":"noun","cup":"noun","taste":"verb","beg":"verb","duty":"noun","tight":"adjective","bottle":"noun","flying":"noun","united":"adjective","moon":"noun","hero":"noun","asleep":"adjective","fall":"verb","quieter":"adjective","nearest":"adjective","folded":"adjective","marked":"adjective","closer":"adverb","garlic":"noun","foggy":"adjective","unwell":"adjective","baggage":"noun"};
  for (const [front, category] of Object.entries(expected)) {
    const card = window.DECKS.words.find(item => item.front.toLowerCase() === front);
    assert.equal(card?.category, category, front);
    const metadata = window.LEXIS_FILTER_METADATA?.[front];
    if (metadata?.category) assert.equal(metadata.category, category, front + " metadata");
  }
});
test("Stage 2 Lexis applies 41 further Oxford/Cambridge CEFR labels", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  load("shared/data/lexis-filter-metadata.js", window);
  const expected = {"coins":"B1","strangers":"B1","curtains":"B1","seeds":"B1","downloaded":"A2","vegetables":"A1","forgotten":"A1","quieter":"A1","chose":"A1","folded":"B1","ingredients":"B1","delayed":"B2","fitted":"A2","shining":"B1","disliked":"B1","unfolded":"B2","removed":"A2","marked":"A2","disagreed":"A2","nearest":"A1","these":"A1","nuts":"A2","closer":"B1","luggage":"A2","garlic":"A2","mug":"A2","mushroom":"A2","suitcase":"A2","wallet":"A2","fountain":"B1","tray":"B2","postcard":"A2","guidebook":"A2","hallway":"A2","drawer":"A2","foggy":"A2","sunset":"B1","escalator":"B2","terrace":"B2","unwell":"B1","baggage":"B1"};
  for (const [front, level] of Object.entries(expected)) {
    const card = window.DECKS.words.find(item => item.front.toLowerCase() === front);
    assert.equal(card?.level, level, front + " card CEFR");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level, level, front + " metadata CEFR");
    const cambridgeSources=new Set(["luggage","garlic","mug","mushroom","suitcase","wallet","fountain","tray","postcard","guidebook","hallway","drawer","foggy","sunset","escalator","terrace","unwell","baggage"]);
    const expectedSource=front==="unfolded"?"Oxford 5000 (American English)":cambridgeSources.has(front)?"Cambridge Dictionary (CEFR)":"Oxford 3000 (American English)";
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.levelSource, expectedSource, front + " source");
  }
});
test("Stage 2 Lexis keeps adjectival participles in adjective and verb filters", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  for (const front of ["folded","marked"]) {
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.category,"adjective");
    assert.deepEqual(Array.from(card?.categories||[]).sort(),["adjective","verb"]);
  }
});
test("Stage 2 Lexis marks baggage as the preferred US term over luggage", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const baggage=window.DECKS.words.find(item=>item.front.toLowerCase()==="baggage");
  const luggage=window.DECKS.words.find(item=>item.front.toLowerCase()==="luggage");
  assert.equal(baggage?.category,"noun");
  assert.equal(baggage?.level,"B1");
  assert.match(luggage?.meaning||"",/baggage/);
});
test("Stage 2 Lexis preserves noun and verb senses for fall", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const card = window.DECKS.words.find(item => item.front.toLowerCase() === "fall");
  assert.equal(card?.category, "verb");
  assert.deepEqual(Array.from(card?.categories||[]).sort(), ["noun","verb"]);
});
test("Stage 2 Lexis retains multi-part-of-speech homographs and distinct meanings", () => {
  const app = read("lexis/js/app.js");
  assert.match(app, /explicitWordCategoriesByFront/);
  assert.match(app, /card\.categories=/);
  assert.match(app, /categories\.includes\(type\)/);
  assert.match(app, /Ayrıca fiil kullanımında:/);
});
test("Stage 2 Lexis taxonomy is unique and keeps book in the verb daily-life group", () => {
  const window = load("shared/data/lexis-filter-taxonomy.js");
  const taxonomy = window.LEXIS_FILTER_TAXONOMY;
  for (const groups of [taxonomy.wordGroups, taxonomy.verbGroups]) {
    const values = Object.values(groups).flat();
    assert.equal(new Set(values.map(value => value.toLowerCase())).size, values.length);
  }
  assert.ok(taxonomy.verbGroups["Daily Life"].includes("book"));
});
test("Stage 2 Lexis scripts are loaded and service-worker cached across the modules", () => {
  for (const file of ["lexis/index.html", "context/index.html", "pathway/index.html"]) assert.match(read(file), /lexis-stage2-content\.js\?v=1/);
  const html = read("lexis/index.html");
  const sw = read("sw.js");
  assert.ok(html.includes("lexis-pos-audit.js?v=3"));
  assert.ok(html.includes("lexis-filter-metadata.js?v=13"));
  assert.ok(html.includes("lexis-filter-taxonomy.js?v=3"));
  assert.match(html, /app\.js\?v=38/);
  assert.match(sw, /lingua-platform-v195/);
  assert.match(sw, /lexis-stage2-content\.js\?v=1/);
});
