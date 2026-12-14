const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Context previous and next story buttons reset the module scroll area to its top", () => {
  const source = read("context/js/app.js");
  assert.match(source, /function navigateStory\(delta\)/);
  assert.match(source, /const scrollArea=document\.querySelector\("body\.module-page \.module-shell"\)/);
  assert.match(source, /scrollArea\.scrollTop=0/);
  assert.match(source, /scrollArea\.scrollTo\(\{top:0,left:0,behavior:"smooth"\}\)/);
  assert.match(source, /requestAnimationFrame\(\(\)=>\{scrollArea\.scrollTop=0;\}\)/);
  assert.match(source, /\$\("prevRead"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextRead"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /\$\("prevReadTop"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextReadTop"\)\.onclick=\(\)=>navigateStory\(1\)/);
});

// Regression coverage is shared by desktop and mobile because both use the same module scroll root.

// Keep this assertion file version-independent for cache-only releases.
