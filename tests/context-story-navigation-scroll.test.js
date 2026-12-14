const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("Context previous and next story buttons return the visible story selector to the top", () => {
  const source = read("context/js/app.js");
  assert.ok(source.includes("function navigateStory(delta)"));
  assert.ok(source.includes('const scrollArea=document.querySelector("body.module-page .module-shell");'));
  assert.ok(source.includes("scrollArea.scrollTop=0"));
  assert.ok(source.includes('picker.scrollIntoView({block:"start",inline:"nearest",behavior:"auto"});'));
  assert.ok(source.includes("requestAnimationFrame(()=>{"));
  for (const [id, delta] of [["prevRead",-1],["nextRead",1],["prevReadTop",-1],["nextReadTop",1]]) {
    assert.ok(source.includes('$("' + id + '").onclick=()=>navigateStory(' + delta + ')'));
  }
});
