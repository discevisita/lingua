const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../lexis/js/app.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../lexis/index.html"), "utf8");
const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
const dataSource = fs.readFileSync(path.join(__dirname, "../shared/data/language-data.js"), "utf8");

function searchFunctions() {
  const start = source.indexOf("function searchTextMatches");
  const end = source.indexOf("let selectedPhraseDomain", start);
  assert.notEqual(start, -1, "searchTextMatches must exist");
  assert.notEqual(end, -1, "rankSearchRows must exist");
  const normalize = value => String(value || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  return new Function("norm", source.slice(start, end) + "; return { searchTextMatches, rankSearchRows };")(normalize);
}

test("Lexis word search prioritizes exact English headword matches", () => {
  assert.match(source, /function rankSearchRows\\(rows,q\\)/);
  assert.match(source, /const exact=rows\\.filter\\(row=>frontOf\\(row\\)===q\\)/);
  assert.match(source, /if\\(exact\\.length\\)return exact/);
});

test("Turkish search uses whole words and avoids misleading substrings", () => {
  const { searchTextMatches } = searchFunctions();
  assert.equal(searchTextMatches("facility", "aci"), false);
  assert.equal(searchTextMatches("acı biber", "aci"), true);
  assert.equal(searchTextMatches("acılı sos", "aci"), true);\n  assert.equal(searchTextMatches("açı", "aci"), false, "acı and açı must remain distinct");
  assert.equal(searchTextMatches("acımasız", "aci"), false);
  assert.equal(searchTextMatches("I have a headache", "head", true), true);
  assert.equal(searchTextMatches("pain and spicy food", "pain spi"), false);
  assert.equal(searchTextMatches("painful spicy food", "pain spi", true), true);
});

test("Searching acı returns the four intended meanings with clear examples", () => {
  const window = {};
  vm.runInNewContext(dataSource, { window });
  const { rankSearchRows } = searchFunctions();
  const words = window.DECKS.words;
  const rows = words.map((c, i) => ({ c, i }));
  const results = rankSearchRows(rows, "aci");
  assert.deepEqual(results.map(row => row.c.front), ["pain", "suffering", "bitter", "spicy"]);
  for (const row of results) {
    assert.ok(row.c.example && row.c.translation, row.c.front + " must have an example and translation");
  }
});

test("Meaning search does not return facility for acı", () => {
  const window = {};
  vm.runInNewContext(dataSource, { window });
  const { rankSearchRows } = searchFunctions();
  const results = rankSearchRows(window.DECKS.words.map((c, i) => ({ c, i })), "aci");
  assert.equal(results.some(row => row.c.front === "facility"), false);
});

test("Both vocabulary and sentence searches use relevance-first matching", () => {
  assert.match(source, /const matchedRows=rankSearchRows\\(rows,q\\)/);
  assert.match(source, /frequencyRankByFront\\.get\\(norm\\(a\\.c\\.front\\)\\)/);
});

test("Lexis script and service worker cache are refreshed", () => {
  assert.match(html, /app\\.js\\?v=46/);
  assert.match(sw, /lingua-platform-v363/);
  assert.match(sw, /lexis\\/js\\/app\\.js\\?v=46/);
});
