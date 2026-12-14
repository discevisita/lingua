const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Context previous and next story buttons return the scroll container to the visible story start", () => {
  const source = read("context/js/app.js");
  const navigation = source.slice(source.indexOf("function navigateStory(delta)"), source.indexOf('$("prevRead").onclick='));
  assert.match(navigation, /const scrollArea=document\.querySelector\("body\.module-page \.module-shell"\)/);
  assert.match(navigation, /const storyStart=\$\("storyPicker"\)\|\|\$\("readTitle"\)/);
  assert.match(navigation, /scrollArea\.scrollTo\(\{top:Math\.max\(0,target\),behavior:"smooth"\}\)/);
  assert.doesNotMatch(navigation, /story-section-label/);
  assert.match(source, /\$\("prevRead"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextRead"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /\$\("prevReadTop"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextReadTop"\)\.onclick=\(\)=>navigateStory\(1\)/);
});
