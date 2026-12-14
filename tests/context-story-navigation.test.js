const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../context/js/app.js"), "utf8");

test("Context Previous/Next changes the story and never focuses the native story picker", () => {
  assert.match(source, /function navigateStory\(delta\)/);
  assert.match(source, /state\.read=\(current\+delta\+total\)%total/);
  assert.match(source, /stopStoryPlayback\(\);\s*save\(\);\s*renderStory\(\);/);
  assert.match(source, /scrollContextPageToStart\(\)/);
  assert.doesNotMatch(source, /picker\.focus\s*\(/);
  assert.match(source, /\$\("prevReadTop"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextReadTop"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /picker\.onchange=\(\)=>\{stopStoryPlayback\(\);state\.read=Number\(picker\.value\)/);
});

test("Context navigation scroll helper does not reference an out-of-scope picker or activate its native menu", () => {
  const helper = source.slice(source.indexOf("function scrollContextPageToStart()"), source.indexOf("function navigateStory(delta)"));
  assert.match(helper, /document\.scrollingElement/);
  assert.match(helper, /window\.scrollTo\(0,0\)/);
  assert.match(helper, /picker\.value=String\(state\.read\)/);
  assert.doesNotMatch(helper, /picker\.focus|picker\.click|\.showPicker\(/);
  assert.doesNotMatch(helper, /let node=picker|const node=picker/);
});

test("Context deploy uses a new app script and service-worker cache version", () => {
  const html = fs.readFileSync(path.join(__dirname, "../context/index.html"), "utf8");
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  assert.match(html, /\.\/js\/app\.js\?v=22/);
  assert.match(sw, /lingua-platform-v339/);
  assert.match(sw, /\.\/context\/js\/app\.js\?v=22/);
});

test("Context story header is read-only and contains no native select picker", () => {
  const html = fs.readFileSync(path.join(__dirname, "../context/index.html"), "utf8");
  assert.match(html, /id="storyPosition"[^>]*aria-live="polite"/);
  assert.doesNotMatch(html, /id="storyPicker"|<select[^>]*story/i);
  assert.doesNotMatch(source, /storyPicker|picker\.onchange|picker\.focus|showPicker/);
  assert.match(source, /position\.textContent="Öykü "/);
});

test("Previous and Next controls still navigate and reset the page to the story start", () => {
  assert.match(source, /\$\("prevReadTop"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextReadTop"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /\$\("prevRead"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextRead"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /panel\.scrollIntoView\(\{block:"start",behavior:"auto"\}\)/);
});
