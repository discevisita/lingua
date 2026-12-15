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

test("Lexis word search ranks headword prefixes and substrings before definition fallback", () => {
  assert.match(source, /const starts=rows\.filter\(row=>frontOf\(row\)\.startsWith\(q\)/);
  assert.match(source, /if\(starts\.length\)return starts/);
  assert.match(source, /const frontContains=rows\.filter\(row=>frontOf\(row\)\.includes\(q\)\)/);
  assert.match(source, /return rows\.filter\(row=>norm\(\[row\.c\.meaning,row\.c\.example,row\.c\.translation\]/);
});

test("Both vocabulary and sentence searches use relevance-first matching", () => {
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/);
  assert.match(source, /const matchedRows=rankSearchRows\(rows,q\)/g);
  assert.match(source, /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
});

test("Lexis script and service worker cache are refreshed", () => {
  assert.match(html, /app\.js\?v=44/);
  assert.match(sw, /lingua-platform-v361/);
  assert.match(sw, /lexis\/js\/app\.js\?v=44/);
});
