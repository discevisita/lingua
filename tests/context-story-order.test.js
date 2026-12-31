"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("Context stories are always ordered A2 before B1 and retain order within each level", () => {
  const window = { LINGUA_DATA: { registerCollection(name, items) { this.collection = items; } } };
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.collection;
  assert.equal(stories.length, 110);
  assert.deepEqual(Array.from(new Set(stories.map((story) => story.level))), ["A2", "B1"]);
  assert.ok(stories.slice(0, 84).every((story) => story.level === "A2"));
  assert.ok(stories.slice(84).every((story) => story.level === "B1"));
  assert.equal(stories[84].title, "A Difficult Conversation");
  assert.equal(stories[109].title, "A New Chapter in Life");
  assert.equal(window.CONTEXT_STORY_INDEX_REMAP[100], 74, "the first of the misplaced final ten A2 stories moves directly after the original A2 block");
  assert.equal(window.CONTEXT_STORY_INDEX_REMAP[74], 84, "the first B1 story follows all A2 stories");
});

test("Context app migrates saved story indexes when CEFR ordering changes", () => {
  const app = read("context/js/app.js");
  assert.match(app, /window\.CONTEXT_STORY_INDEX_REMAP/);
  assert.match(app, /state\.readDone=remapList\(state\.readDone\)/);
  assert.match(app, /state\.levelTrack\.reads=remapList\(state\.levelTrack\.reads\)/);
  for (const key of ["storyDrafts", "storyAttempts", "storyResults"]) {
    assert.ok(app.includes('"'+key+'"'), key + " indexes must be migrated");
  }
});


test("first Context story Key Words are selective, unique, and ordered by first appearance", () => {
  const window = { LINGUA_DATA: { registerCollection(name, items) { this.collection = items; } } };
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const first = window.LINGUA_DATA.collection[0];
  assert.deepEqual(Array.from(first.words, item => item[0]), [
    "heading to", "in a hurry", "got on", "by mistake", "realized",
    "wrong direction", "get off", "next stop", "at least"
  ]);
  assert.ok(!first.words.some(item => item[0] === "city museum"));
  const text = first.text.toLowerCase();
  const positions = first.words.map(item => text.indexOf(item[0].toLowerCase()));
  assert.ok(positions.every(position => position >= 0));
  assert.equal(positions.join(","), [...positions].sort((a,b) => a-b).join(","));
  assert.equal(new Set(first.words.map(item => item[0].toLowerCase())).size, first.words.length);
});

test("Context vocabulary renders one Key Words heading and never splits expressions into groups", () => {
  const app = read("context/js/app.js");
  assert.match(app, /heading\.textContent="Key Words"/);
  assert.doesNotMatch(app, /Useful expressions/);
  assert.doesNotMatch(app, /addVocabularyGroup/);
  assert.match(app, /orderedWords\.forEach/);
  const html = read("context/index.html");
  assert.match(html, /class="vocab-section"[\s\S]*?<h3[^>]*>Key Words<\/h3>/);
});
