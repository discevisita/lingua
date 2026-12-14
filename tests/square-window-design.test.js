const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("shared theme makes all main and nested content windows square", () => {
  const css = read("css/theme.css");
  assert.match(css, /LINGUA design standard — all main and nested content windows/);
  assert.match(css, /body\.home-page \.home-app/);
  assert.match(css, /\.lesson-explanation-window/);
  assert.match(css, /\.lesson-examples-window/);
  assert.match(css, /border-radius:0!important/);
  assert.match(css, /html body\.module-page \.module-shell \.course-grid\.level-view > \.lesson-button/);
  assert.match(css, /html body\.home-page \.home-app/);
});

test("every app entry point loads the refreshed shared theme", () => {
  for (const file of ["index.html", "lexis/index.html", "context/index.html", "pathway/index.html"]) {
    assert.match(read(file), /theme\.css\?v=59/, file);
  }
  assert.match(read("sw.js"), /theme\.css\?v=59/);
});
