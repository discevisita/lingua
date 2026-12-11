const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const mappings = [["feel like","A2","feel like sth"],["get back","A2","get back"],["get lost","A2","get lost"],["get out","A2","get out"],["get out of","A2","get out of sth"],["give up","A2","give up"],["go down","A2","go down"],["go for","A2","go for sth"],["have a look","A2","have a look"],["have got to","A2","have got to"],["instead of","A2","instead of"],["look after","A2","look after sb/sth/yourself"],["look up","A2","look sth up"],["make a mistake","A2","make a mistake"],["make money","A2","make money"],["make sense","A2","make sense"],["make sure","A2","make sure"],["pay attention","A2","pay attention"],["pick up","A2","pick sb/sth up"],["put on","A2","put sth on"],["save money","A2","save money"],["so that","A2","so that…"],["take care of","A2","take care of sb/sth/yourself"],["take off","A2","take off"],["take place","A2","take place"],["turn off","A2","turn sth off"],["turn on","A2","turn sth on"],["work out","A2","work out"],["would love to","A2","would love to do sth"],["be about to","B1","be about to do sth"],["break up","B1","break up"],["come up with","B1","come up with sth"],["end up","B1","end up"],["even though","B1","even though"],["get used to","B1","get used to sth"],["go ahead","B1","go ahead"],["look forward to","B1","look forward to sth"],["look out","B1","look out"],["make up","B1","make sth up"],["manage to","B1","manage to do sth"],["move on","B1","move on"],["point out","B1","point out"],["put up","B1","put sth up"],["rather than","B1","rather than"],["run out of","B1","run out of sth"],["set up","B1","set sth up"],["take up","B1","take up sth"],["turn out","B1","turn out"],["as long as","B2","as long as…"],["be expected to","B2","be expected to do sth"],["bring up","B2","bring sb up"],["come across","B2","come across sb/sth"],["figure out","B2","figure sb/sth out"],["get in","B2","get in"],["get over","B2","get over sth/sb"],["get rid of","B2","get rid of sb/sth"],["go off","B2","go off"],["go through","B2","go through sth"],["had better","B2","had better"],["put together","B2","put sth together"],["take over","B2","take over"],["take advantage of","B2","take advantage of sb/sth"],["get away with","C1","get away with sth"],["take part in","A2","take part in sth"],["look for","A1","look for sb/sth"],["look at","A1","look at sb/sth"],["come on","A2","Come on!"],["come back","A2","come back"],["happen to","A2","happen to sb/sth"],["carry on","A2","carry on"],["check in","A2","check in"],["check out","A2","check out"],["take on","B1","take sb/sth on"],["turn into","B2","turn into sth"],["turn out to be","B1","turn out to be sth"],["break up with","B1","break up with sb"],["keep in touch","B1","keep in touch"],["be allowed to","A2","be allowed to do sth"],["be likely to","B1","likely to do sth"],["be sure to","B1","sure to do sth"],["be entitled to","C1","be entitled to sth"],["would rather","B2","would rather…"],["in case","B1","in case…"],["in order to","B1","in order to do sth"],["as soon as","A2","as soon as"],["as if","B1","as if…"],["spend time","A1","spend time"],["fail to","B1","fail to do sth"],["be worried about","A2","worried about sb/sth"],["have no idea","B1","have no idea"],["carry out","A2","carry sth out"],["be able to","A2","able to do sth"],["be in charge of","B1","in charge of sb/sth"],["be meant to","C1","be meant to do sth"]];

function load(file, window) {
  vm.runInNewContext(read(file), { window }, { timeout: 15000 });
}

test("Oxford Phrase List CEFR mappings cover 94 verified verb and pattern records", () => {
  const window = {};
  load("shared/data/language-data.js", window);
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  const verbs = new Map(window.DECKS.verbs.map(card => [card.front.toLowerCase(), card]));
  assert.equal(mappings.length, 94);
  assert.equal(new Set(mappings.map(([front]) => front)).size, 94);
  for (const [front, level, sourceForm] of mappings) {
    assert.ok(verbs.has(front), "Missing verb/pattern record: " + front);
    const metadata = window.LEXIS_FILTER_METADATA[front];
    assert.equal(metadata?.level, level, front + " CEFR");
    assert.equal(metadata?.levelSource, "Oxford Phrase List", front + " source");
    assert.equal(metadata?.levelSourceForm, sourceForm, front + " exact Oxford source form");
  }
  const missing = window.DECKS.verbs.filter(card => {
    const metadata = window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()] || {};
    return !card.level && !metadata.level;
  });
  assert.equal(missing.length, 222, "Unverified patterns must remain unlevelled");
});

test("Lexis loads the versioned Oxford Phrase List metadata and service-worker cache", () => {
  const html = read("lexis/index.html");
  const sw = read("sw.js");
  assert.match(html, /lexis-stage2-metadata\.js\?v=2/);
  assert.match(sw, /lingua-platform-v256/);
  assert.match(sw, /lexis-stage2-metadata\.js\?v=2/);
});


test("Oxford 5000 C1 items stay out of A1-B2 and inflected headword mappings retain provenance", () => {
  const window = {};
  load("shared/data/language-data.js", window);
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  load("shared/data/lexis-stage2-content.js", window);
  const metadata = window.LEXIS_FILTER_METADATA;
  const words = window.DECKS.words;
  const c1 = words.filter(card => {
    const item = metadata[String(card.front).trim().toLowerCase()] || {};
    return item.officialCefr === "C1";
  });
  assert.equal(c1.length, 27);
  assert.equal(metadata.accessible.officialCefr, "C1");
  assert.equal(metadata.accessible.officialCefrSource, "Oxford 5000 (American English)");
  assert.ok(c1.every(card => metadata[card.front.toLowerCase()].officialCefrSource === "Oxford 5000 (American English)"));
  const unresolved = words.filter(card => {
    const item = metadata[String(card.front).trim().toLowerCase()] || {};
    return !card.level && !item.level && item.officialCefr !== "C1";
  });
  assert.equal(unresolved.length, 101, "unverified A1-B2 word levels must remain unresolved");
  assert.equal(metadata.discounted.level, "B2");
  assert.equal(metadata.discounted.levelSource, 'Oxford 3000 American English; inflected form mapped to headword "discount"');
  assert.equal(metadata.unfolded.level, "B2");
  assert.equal(metadata.unfolded.levelSource, 'Oxford 5000 American English; inflected form mapped to headword "unfold"');
});
