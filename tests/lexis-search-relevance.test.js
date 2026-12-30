const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../lexis/js/app.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../lexis/index.html"), "utf8");
const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
const dataSource = fs.readFileSync(path.join(__dirname, "../shared/data/language-data.js"), "utf8");

function normalizeSearch(value) {
  return String(value || "").toLocaleLowerCase("tr").normalize("NFC");
}

function searchFunctions() {
  const start = source.indexOf("function searchTextMatches");
  const end = source.indexOf("let selectedPhraseDomain", start);
  assert.notEqual(start, -1, "searchTextMatches must exist");
  assert.notEqual(end, -1, "rankSearchRows must exist");
  return new Function("norm", "searchNorm", source.slice(start, end) +
    "; return { searchTextMatches, rankSearchRows };")(normalizeSearch, normalizeSearch);
}

function getWords() {
  const window = {};
  vm.runInNewContext(dataSource, { window });
  return Array.from(window.DECKS.words, c => c);
}

test("Lexis word search prioritizes exact English headword matches", () => {
  assert.match(source, /function rankSearchRows\(rows,q\)/);
  assert.match(source, /const exact=rows\.filter\(row=>frontOf\(row\)===q\)/);
  assert.match(source, /if\(exact\.length\)return exact/);
});

test("Turkish search uses whole words and preserves Turkish letter distinctions", () => {
  const { searchTextMatches } = searchFunctions();
  assert.equal(searchTextMatches("facility", "acı"), false);
  assert.equal(searchTextMatches("acı biber", "acı"), true);
  assert.equal(searchTextMatches("acılı sos", "acı"), true);
  assert.equal(searchTextMatches("acımasız", "acı"), false);
  assert.equal(searchTextMatches("açı", "acı"), false, "acı and açı must remain distinct");
  assert.equal(searchTextMatches("I have a headache", "head", true), true);
  assert.equal(searchTextMatches("sık", "sik"), false, "dotless ı and dotted i must remain distinct");
  assert.equal(searchTextMatches("ışık", "isik"), false, "ı/i distinction must be preserved in every Turkish query");
  assert.equal(searchTextMatches("çay", "cay"), false, "ç/c distinction must be preserved");
  assert.equal(searchTextMatches("gül", "gul"), false, "ü/u distinction must be preserved");
  assert.equal(searchTextMatches("pain and spicy food", "pain spi"), false);
  assert.equal(searchTextMatches("painful spicy food", "pain spi", true), true);
});

test("Searching acı returns four meanings with clear English examples", () => {
  const { rankSearchRows } = searchFunctions();
  const rows = getWords().map((c, i) => ({ c, i }));
  const results = rankSearchRows(rows, normalizeSearch("acı"));
  assert.deepEqual(results.map(row => row.c.front), ["pain", "bitter", "spicy", "suffering"]);
  for (const row of results) {
    assert.ok(row.c.example && row.c.translation, row.c.front + " must have an example and translation");
  }
});

test("Meaning search excludes facility, açı and unrelated partial matches", () => {
  const { rankSearchRows } = searchFunctions();
  const rows = getWords().map((c, i) => ({ c, i }));
  const results = rankSearchRows(rows, normalizeSearch("acı"));
  const fronts = results.map(row => row.c.front);
  assert.equal(fronts.includes("facility"), false);
  assert.equal(fronts.includes("aspect"), false);
  assert.equal(fronts.includes("angle"), false);
  assert.equal(fronts.includes("painful"), false);
});

test("Both vocabulary and sentence searches use relevance-first matching", () => {
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/);
  assert.match(source, /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
});

test("Lexis script, data and service worker cache are refreshed", () => {
  assert.match(html, /app\.js\?v=61/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /language-data\.js\?v=47/);
  assert.match(sw, /lexis\/js\/app\.js\?v=61/);
});


test("Turkish meaning matches outrank incidental matches in examples and translations", () => {
  const { rankSearchRows } = searchFunctions();
  const rows = getWords().map((c, i) => ({ c, i }));
  const results = rankSearchRows(rows, normalizeSearch("iş"));
  assert.ok(results.length > 0, "iş should return Turkish meaning matches");
  assert.equal(results[0].c.front, "business");
  assert.ok(results.some(row => row.c.front === "work"), "work should also be found by its Turkish meaning");
  assert.equal(results.some(row => row.c.front === "great"), false,
    "great must not appear when the query only occurs in its example/translation");
});

test("Translation matches are used only when no Turkish meaning matches exist", () => {
  const { rankSearchRows } = searchFunctions();
  const rows = [
    { c: { front: "first", meaning: "başka", translation: "iş burada", example: "" }, i: 0 },
    { c: { front: "second", meaning: "iş", translation: "başka", example: "" }, i: 1 }
  ];
  assert.deepEqual(rankSearchRows(rows, normalizeSearch("iş")).map(row => row.c.front), ["second"]);
});
