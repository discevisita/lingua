const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Context story workspace uses a desktop-only two-column reading and vocabulary layout", () => {
  const css = read("context/css/stories-desktop.css");
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[^{]*\(pointer:\s*fine\)/);
  assert.match(css, /body\.context-page\s*>\s*\.module-shell[\s\S]*?max-width:\s*1480px/);
  assert.match(css, /#reading\s*>\s*\.panel[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1\.65fr\)\s+minmax\(300px,\s*0\.95fr\)/);
  assert.match(css, /\.vocab-section[\s\S]*?grid-column:\s*2/);
  assert.match(css, /#readText[\s\S]*?grid-column:\s*1/);
  assert.match(css, /#prevReadTop[\s\S]*?justify-self:\s*start/);
  assert.match(css, /#nextReadTop[\s\S]*?justify-self:\s*end/);
  assert.match(css, /\.story-top-navigation \.context-story-nav[\s\S]*?width:\s*clamp\(150px,\s*22%,\s*230px\)/);
});

test("Context desktop story stylesheet is loaded only by Context and precached", () => {
  const html = read("context/index.html");
  const sw = read("sw.js");
  assert.match(html, /\.\/css\/stories-desktop\.css\?v=1/);
  assert.match(sw, /\.\/context\/css\/stories-desktop\.css\?v=1/);
  assert.match(sw, /lingua-platform-v250/);
});
