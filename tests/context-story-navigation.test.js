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
  assert.match(source, /position\.textContent="Öykü "/);
});

test("Context navigation scroll helper does not reference an out-of-scope picker or activate its native menu", () => {
  const helper = source.slice(source.indexOf("function scrollContextPageToStart()"), source.indexOf("function navigateStory(delta)"));
  assert.match(helper, /document\.scrollingElement/);
  assert.match(helper, /panel\.scrollIntoView/);
  assert.match(helper, /panel\.scrollIntoView\(\{block:"start",behavior:"auto"\}\)/);
  assert.doesNotMatch(helper, /picker\.focus|picker\.click|\.showPicker\(/);
  assert.doesNotMatch(helper, /let node=picker|const node=picker/);
});

test("Context deploy uses a new app script and service-worker cache version", () => {
  const html = fs.readFileSync(path.join(__dirname, "../context/index.html"), "utf8");
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  assert.match(html, /\.\/js\/app\.js\?v=28/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /\.\/context\/js\/app\.js\?v=28/);
});

test("Context existing story header opens a selectable list of all 110 stories", () => {
  const html = fs.readFileSync(path.join(__dirname, "../context/index.html"), "utf8");
  const stories = fs.readFileSync(path.join(__dirname, "../context/stories.js"), "utf8");
  assert.match(html, /id="storyPosition"[^>]*aria-haspopup="listbox"/);
  assert.match(html, /id="storyList"[^>]*role="listbox"/);
  assert.doesNotMatch(html, /<select[^>]*story/i);
  assert.equal((stories.match(/"title":"/g) || []).length, 110);
  assert.match(source, /function toggleStoryList\(\)/);
  assert.match(source, /lessons\.forEach\(\(story,index\)=>/);
  assert.match(source, /state\.read=index/);
  assert.match(source, /storyPositionButton\?\.addEventListener\("click",toggleStoryList\)/);
  assert.match(source, /event\.key==="Escape"/);
});

test("Story selector and list options keep neutral borders on focus and tap", () => {
  const css = fs.readFileSync(path.join(__dirname, "../context/css/app.css"), "utf8");
  assert.match(css, /\.story-picker:focus-visible[\s\S]*?border-color:var\(--line\)!important/);
  assert.match(css, /\.story-list-option:focus-visible[\s\S]*?border-color:var\(--line\)!important/);
  assert.match(css, /box-shadow:none!important/);
});

test("Previous and Next controls still navigate and reset the page to the story start", () => {
  assert.match(source, /\$\("prevReadTop"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextReadTop"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /\$\("prevRead"\)\.onclick=\(\)=>navigateStory\(-1\)/);
  assert.match(source, /\$\("nextRead"\)\.onclick=\(\)=>navigateStory\(1\)/);
  assert.match(source, /panel\.scrollIntoView\(\{block:"start",behavior:"auto"\}\)/);
});


test("Context empty focus text does not leave a blank gap above the story", () => {
  const css = fs.readFileSync(path.join(__dirname, "../context/css/app.css"), "utf8");
  assert.match(css, /#storyFocus:empty\s*\{\s*display:none!important\s*\}/);
  assert.match(css, /#readTitle\s*\{[^}]*margin-top:0!important/);
  assert.match(css, /#readText\.reading\s*\{\s*margin-top:0!important/);
});

test("Context story options expand directly under the selector across the full row", () => {
  const css = fs.readFileSync(path.join(__dirname, "../context/css/app.css"), "utf8");
  const desktop = fs.readFileSync(path.join(__dirname, "../context/css/stories-desktop.css"), "utf8");
  assert.match(css, /\.story-list\s*\{[\s\S]*?width:100%/);
  assert.match(desktop, /body\.context-page #storyPosition,[\s\S]*?grid-column:\s*1\s*\/\s*-1/);
});

test("Context Key Words legend sits on the upper border without excess top padding", () => {
  const css = fs.readFileSync(path.join(__dirname, "../context/css/app.css"), "utf8");
  assert.match(css, /\.vocab-section\s*\{\s*padding:12px 15px 15px!important/);
  assert.match(css, /\.vocab-group-title\s*\{\s*top:-14px!important/);
});


test("Context story filter list is constrained to the reading panel and cannot open as a side popover", () => {
  const css = read("context/css/app.css");
  assert.match(css, /#reading > \.panel > #storyList\.story-list\s*\{[\s\S]*?position:static!important/);
  assert.match(css, /width:100%!important/);
  assert.match(css, /transform:none!important/);
});
