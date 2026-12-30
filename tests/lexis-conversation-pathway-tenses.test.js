const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pathway = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-data.js"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
const pathwayHtml = fs.readFileSync(path.join(__dirname, "../pathway/index.html"), "utf8");
const pathwayCss = fs.readFileSync(path.join(__dirname, "../pathway/css/app-current.css"), "utf8");
const lexis = fs.readFileSync(path.join(__dirname, "../lexis/index.html"), "utf8");
const lexisApp = fs.readFileSync(path.join(__dirname, "../lexis/js/app.js"), "utf8");
const shared = fs.readFileSync(path.join(__dirname, "../shared/data/language-data.js"), "utf8");
const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");

test("Lexis retains its original independent Tenses card deck alongside conversation patterns", () => {
  assert.match(lexis, /data-deck="tenses"[^>]*>4\. Zamanlar/);
  assert.match(lexisApp, /decks\.tenses=originalSentences\.filter/);
  assert.match(lexisApp, /decks\.tenses=originalSentences\.filter/);
  assert.match(lexisApp, /function renderTenseLesson\(\)/);
  assert.match(lexis, /data-deck="structures"[^>]*>3\. Cümle Yapıları/);
  assert.match(lexis, /data-deck="phrases"[^>]*>5\. Günlük Konuşma Kalıpları/);
  assert.match(lexisApp, /structures:'3\. Cümle Yapıları'/);
  assert.match(lexisApp, /decks\.tenses=originalSentences\.filter/);
});

test("Pathway tense library is an independent study view sourced from Lexis sentence data", () => {
  assert.match(pathway, /function pathwayTenseSourceCards\(\)/);
  assert.match(pathway, /decks\?\.sentences/);
  assert.match(pathway, /PATHWAY_TENSE_NAMES\.includes/);
  assert.match(pathway, /function pathwayTenseVisibleCards\(\)/);
  assert.match(pathway, /function pathwayTenseRender\(\)/);
  assert.match(pathway, /pathway-tense-study-progress-v1/);
  assert.match(pathway, /data-tense-flip/);
  assert.doesNotMatch(pathway, /data-tense-known/);
  assert.doesNotMatch(pathway, /data-tense-unknown/);
});

test("Pathway tense selection filters the independent study deck and preserves return navigation", () => {
  assert.match(pathway, /selectedTenseLibrary/);
  assert.match(pathway, /renderTenseStudyView\(\)/);
  assert.match(pathway, /pathwayTenseVisibleCards\(\)/);
  assert.match(pathway, /data-tense-library/);
  assert.match(pathway, /data-pathway-home/);
});
test("Future Perfect Continuous is taught and assessed in the B2 Pathway lesson", () => {
  assert.match(pathway, /topics:\["Future Continuous","Future Perfect","Future Perfect Continuous","degrees of certainty"\]/);
  assert.match(pathway, /will have been \+ V-ing/);
  assert.match(pathway, /How long will you have been living in London by then\?/);
  assert.match(pathway, /Future Perfect Continuous\) By next July/);
  const b2 = pathway.slice(pathway.indexOf('id:"b2-04"'), pathway.indexOf('id:"b2-05"'));
  const assessedQuiz = b2.slice(b2.indexOf("quiz:[{"), b2.indexOf("review:[{"));
  assert.match(assessedQuiz, /Future Perfect Continuous/);
});

test("Pathway and Lexis assets use fresh cache versions", () => {
  assert.match(pathwayHtml, /app-current\.css\?v=42/);
  assert.match(pathwayHtml, /app\.js\?v=\d+/);
  assert.match(lexis, /app\.js\?v=61/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /pathway\/js\/app\.js\?v=\d+/);
  assert.match(sw, /lexis\/js\/app\.js\?v=61/);
});
