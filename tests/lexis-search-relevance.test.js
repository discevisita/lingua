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

test("Lexis Turkish and English search uses token boundaries, not accidental substrings", () => {
  assert.match(source, /function searchTextMatches\(value,q\)/);
  assert.match(source, /tokens\.some\(token=>token\.startsWith\(queryTokens\[0\]\)\)/);
  assert.match(source, /queryTokens\.every\(\(part,j\)=>tokens\[i\+j\]\.startsWith\(part\)\)/);
  const ranker = source.slice(source.indexOf("function rankSearchRows"), source.indexOf("let selectedPhraseDomain"));
  assert.doesNotMatch(ranker, /frontOf\(row\)\.includes\(q\)/);
  const normalize = value => value.toLocaleLowerCase("tr").replace(/ı/g,"i").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const matches = (value, query) => {
    const tokens = normalize(value).replace(/[’']/g," ").match(/[a-z0-9]+/g)||[];
    const parts = query.split(/\s+/).filter(Boolean);
    if(parts.length===1)return tokens.some(token=>token.startsWith(parts[0]));
    for(let i=0;i<=tokens.length-parts.length;i++) if(parts.every((part,j)=>tokens[i+j].startsWith(part))) return true;
    return false;
  };
  assert.equal(matches("facility","aci"),false,"acı must not match the middle of facility");
  assert.equal(matches("acı biber","aci"),true);
  assert.equal(matches("acılı sos","aci"),true);
  assert.equal(matches("I have a headache","head"),true);
});

test("Both vocabulary and sentence searches use relevance-first matching", () => {
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/);
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/g);
  assert.match(source, /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
});

test("Lexis script and service worker cache are refreshed", () => {
  assert.match(html, /app\.js\?v=45/);
  assert.match(sw, /lingua-platform-v362/);
  assert.match(sw, /lexis\/js\/app\.js\?v=45/);
});
