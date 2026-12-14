const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Context previous and next story buttons reset every page scroll container after rendering", () => {
  const source = read("context/js/app.js");
  assert.ok(source.includes("function navigateStory(delta)"));
  assert.ok(source.includes("function scrollContextPageToStart(picker)"));
  assert.ok(source.includes('document.querySelector("body.context-page > .module-shell")'));
  assert.ok(source.includes("picker.focus({preventScroll:true})"));
  assert.ok(source.includes("const targets=new Set([shell,document.scrollingElement,document.documentElement,document.body])"));
  assert.ok(source.includes("window.getComputedStyle?window.getComputedStyle(node).overflowY"));
  assert.ok(source.includes("target.scrollTop=0"));
  assert.ok(source.includes("target.scrollTo(0,0)"));
  assert.ok(source.includes("requestAnimationFrame(()=>{reset();requestAnimationFrame(reset);})"));
  assert.ok(source.includes("window.setTimeout(reset,100)"));
  const navigation = source.slice(source.indexOf("function navigateStory(delta)"));
  assert.ok(navigation.indexOf("renderStory();") < navigation.indexOf("scrollContextPageToStart(picker)"));
  assert.ok(!source.includes("picker.scrollIntoView"));
  for (const [id, delta] of [["prevRead",-1],["nextRead",1],["prevReadTop",-1],["nextReadTop",1]]) {
    assert.ok(source.includes('$("' + id + '").onclick=()=>navigateStory(' + delta + ')'));
  }
});

test("Context scroll anchoring is disabled and refreshed navigation assets bypass stale caches", () => {
  const css = read("context/css/app.css");
  const html = read("context/index.html");
  const sw = read("sw.js");
  assert.match(css, /body\.context-page > \.module-shell\{overflow-anchor:none!important/);
  assert.match(html, /\.\/css\/app\.css\?v=22/);
  assert.match(html, /\.\/js\/app\.js\?v=21/);
  assert.match(sw, /lingua-platform-v338/);
  assert.match(sw, /\.\/context\/css\/app\.css\?v=22/);
  assert.match(sw, /\.\/context\/js\/app\.js\?v=21/);
});
