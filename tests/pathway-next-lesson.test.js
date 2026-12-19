const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../pathway/js/app.js"), "utf8");
const engine = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../pathway/index.html"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "../pathway/css/app-current.css"), "utf8");

test("Pathway lesson view renders a right-side Next Lesson button when another lesson exists", () => {
  assert.match(engine, /id="nextLessonButton">Sonraki Ders/);
  assert.match(source, /lessons\[lessons\.findIndex\(item=>item\.id===l\.id\)\+1\]/);
  assert.match(source, /nextLessonButton\.onclick=\(\)=>\{/);
  assert.match(source, /openLesson\(nextLesson\.id\)/);
});

test("Next Lesson opens the next lesson at its beginning", () => {
  assert.match(source, /nextPanel\.scrollTop=0/);
  assert.match(source, /nextPanel\.scrollIntoView\(\{block:"start",behavior:"auto"\}\)/);
});

test("Next Lesson uses standard secondary styling and current assets are cache-busted", () => {
  assert.match(engine, /class="btn secondary" id="nextLessonButton"/);
  assert.match(css, /#nextLessonButton[\s\S]*?height:42px/);
  assert.match(css, /justify-content:space-between/);
  assert.match(html, /app-current\.css\?v=41/);
  assert.match(html, /app\.js\?v=\d+/);
});
