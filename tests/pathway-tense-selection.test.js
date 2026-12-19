const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = file => {
  if (file === "pathway/js/app.js") {
    return fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-data.js"), "utf8") + "\\n" +
      fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  }
  return fs.readFileSync(path.join(__dirname, "..", file), "utf8");
};

test("PATHWAY tense filter renders the selected lesson without a stale progress reference", () => {
  const app = read("pathway/js/app.js");
  const html = read("pathway/index.html");
  const shared = read("shared/data/language-data.js");
  const sw = read("sw.js");

  assert.match(shared, /window\.TENSE_LESSONS\s*=\s*\[/);
  assert.match(app, /const PATHWAY_TENSE_NAMES=\(Array\.isArray\(window\.TENSE_LESSONS\)\?window\.TENSE_LESSONS:\[\]\)\.map/);
  assert.match(app, /const selected=PATHWAY_TENSE_NAMES\.includes\(pathwayTenseName\)/);
  assert.match(app, /const content=selected\?stats\+explanation\+cardHtml:introduction/);
  assert.match(app, /pathwayTenseExplanationHtml\(\)/);
  assert.doesNotMatch(app, /learned\/visible\.length/);
  assert.doesNotMatch(app, /<div class="tense-study-progress">/);
  assert.match(html, /app-current\.css\?v=41/);
  assert.match(html, /app\.js\?v=\d+/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /pathway\/css\/app-current\.css\?v=41/);
  assert.match(sw, /pathway\/js\/app\.js\?v=\d+/);
});

test("PATHWAY tense filter has a stable, non-disruptive focus state on mobile Safari", () => {
  const css = read("pathway/css/app-current.css");
  assert.match(css, /\.tense-study-filter:focus-visible/);
  assert.match(css, /outline:none!important/);
  assert.match(css, /box-shadow:none!important/);
  assert.match(css, /border-color:#7186a8!important/);
});
