const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../lexis/js/app.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../lexis/index.html"), "utf8");
const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");

test("Lexis word search prioritizes exact English headword matches", () => {
  assert.match(source, /function rankSearchRows\(rows,q\)/);
  assert.match(source, /const exact=rows\.filter\(row=>frontOf\(row\)===q\)/);
  assert.match(source, /if\(exact\.length\)return exact/);
});

test("Lexis Turkish and English search uses real token-boundary matching", () => {
  const start = source.indexOf("function searchTextMatches");
  const end = source.indexOf("let selectedPhraseDomain", start);
  assert.notEqual(start, -1, "searchTextMatches must exist");
  assert.notEqual(end, -1, "rankSearchRows must exist");
  const normalize = value => String(value || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const { searchTextMatches, rankSearchRows } = new Function("norm", source.slice(start, end) + "; return { searchTextMatches, rankSearchRows };")(normalize);

  assert.equal(searchTextMatches("facility", "aci"), false, "acı must not match the middle of facility");
  assert.equal(searchTextMatches("acı biber", "aci"), true);
  assert.equal(searchTextMatches("acılı sos", "aci"), true, "prefix mode remains available for English/headword searches");
  assert.equal(searchTextMatches("acil servis", "aci", false), false, "Turkish fallback requires a complete token");
  assert.equal(searchTextMatches("acımasız bir söz", "aci", false), false);
  assert.equal(searchTextMatches("acı biber", "aci", false), true);
  assert.equal(searchTextMatches("I have a headache", "head"), true);
  assert.equal(searchTextMatches("pain and spicy food", "pain spi"), false, "multiword query tokens must be adjacent");
  assert.equal(searchTextMatches("painful spicy food", "pain spi"), true);

  const rows = [
    { c: { front: "facility", meaning: "tesis" } },
    { c: { front: "pain", meaning: "acı, ağrı" } },
    { c: { front: "spicy", meaning: "acı, baharatlı" } }
  ];
  assert.deepEqual(rankSearchRows(rows, "aci").map(row => row.c.front), ["pain", "spicy"]);
  const noisyRows = [
    { c: { front: "urgent", meaning: "acil" } },
    { c: { front: "acid", meaning: "asit" } },
    { c: { front: "starving", meaning: "acıkmak" } },
    { c: { front: "cruel", meaning: "acımasız" } },
    { c: { front: "pain", meaning: "acı, ağrı" } },
    { c: { front: "bitter", meaning: "acı tat" } },
    { c: { front: "spicy", meaning: "acı biberli" } }
  ];
  assert.deepEqual(rankSearchRows(noisyRows, "aci").map(row => row.c.front), ["pain", "bitter"]);
  assert.deepEqual(rankSearchRows(rows, "facility").map(row => row.c.front), ["facility"]);
});

test("Both vocabulary and sentence searches use relevance-first matching", () => {
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/);
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/g);
  assert.match(source, /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
});

test("Lexis script and service worker cache are refreshed", () => {
  assert.match(html, /app\.js\?v=46/);
  assert.match(sw, /lingua-platform-v362/);
  assert.match(sw, /lexis\/js\/app\.js\?v=46/);
});
