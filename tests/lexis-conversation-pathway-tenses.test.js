const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pathway = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
const pathwayHtml = fs.readFileSync(path.join(__dirname, "../pathway/index.html"), "utf8");
const pathwayCss = fs.readFileSync(path.join(__dirname, "../pathway/css/app-current.css"), "utf8");
const lexis = fs.readFileSync(path.join(__dirname, "../lexis/index.html"), "utf8");
const lexisApp = fs.readFileSync(path.join(__dirname, "../lexis/js/app.js"), "utf8");
const shared = fs.readFileSync(path.join(__dirname, "../shared/data/language-data.js"), "utf8");
const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");

test("Lexis retains its original independent Tenses card deck alongside conversation patterns", () => {
  assert.match(lexis, /data-deck="tenses"[^>]*>4\. Zamanlar/);
  assert.match(lexisApp, /tenses:'4\. Zamanlar'/);
  assert.match(lexisApp, /decks\.tenses=originalSentences\.filter/);
  assert.match(lexisApp, /function renderTenseLesson\(\)/);
  assert.match(lexis, /data-deck="structures"[^>]*>3\. Günlük Konuşma Kalıpları/);
  assert.match(lexis, /data-deck="phrases"[^>]*>4\. İfadeler ve Hazır Kalıplar/);
  assert.match(lexisApp, /structures:'3\. Günlük Konuşma Kalıpları'/);
  assert.doesNotMatch(lexisApp, /tenses:'4\. Zamanlar'/);
});

test("Pathway has a dedicated tense index linked to existing curriculum lessons", () => {
  assert.match(pathway, /data-tense-library/);
  assert.match(pathway, /selectedTenseLibrary/);
  assert.match(pathway, /data-tense-lesson/);
  assert.match(pathway, /window\.TENSE_LESSONS/);
  const names = [
    "Simple Present","Present Continuous","Simple Past","Past Continuous",
    "Present Perfect","Present Perfect Continuous","Past Perfect","Past Perfect Continuous",
    "Future Simple (will)","Be going to","Future Continuous","Future Perfect","Future Perfect Continuous"
  ];
  for (const name of names) assert.ok(pathway.includes('"'+name+'"'), "Missing Pathway mapping: "+name);
  for (const id of ["a1-01","a1-02","a1-04","a2-05","a2p-01","b1-06","b2-02","a2-06","a2-01","b2-04"]) {
    assert.ok(pathway.includes('id:"'+id+'"'), "Mapped lesson not found: "+id);
  }
});

test("Tense shortcuts open existing Pathway lessons and return to the tense list", () => {
  assert.match(pathway, /if\(tense\)\{const target=tenseLessonTargets\[tense\.dataset\.tenseLesson\];if\(target\)openLesson\(target\.id\)/);
  assert.match(pathway, /function closeLesson\(\)[\s\S]*?renderCourses\(\)/);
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
  assert.match(pathwayHtml, /app-current\.css\?v=32/);
  assert.match(pathwayHtml, /app\.js\?v=118/);
  assert.match(lexis, /app\.js\?v=42/);
  assert.match(sw, /lingua-platform-v344/);
  assert.match(sw, /pathway\/js\/app\.js\?v=118/);
  assert.match(sw, /lexis\/js\/app\.js\?v=42/);
});
