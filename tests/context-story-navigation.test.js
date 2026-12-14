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
