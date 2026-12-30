"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const read = (file) => {
  if (file === "pathway/js/app.js") {
    return fs.readFileSync(path.join(ROOT, "pathway/js/lesson-data.js"), "utf8") + "\n" +
      fs.readFileSync(path.join(ROOT, file), "utf8");
  }
  return fs.readFileSync(path.join(ROOT, file), "utf8");
};

function readAssignedArrayForB1(app) {
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) return JSON.parse(app.slice(start, i + 1));
  }
  throw new Error("Unclosed B1 lesson array");
}

function walk(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, result);
    else result.push(full);
  }
  return result;
}

test("all repository JavaScript files parse", () => {
  const files = walk(ROOT).filter((file) => file.endsWith(".js"));
  assert.ok(files.length >= 8, "expected the app and shared JavaScript files to be included");
  for (const file of files) {
    try { new vm.Script(fs.readFileSync(file, "utf8"), { filename: path.relative(ROOT, file) }); } catch (error) { throw new Error(path.relative(ROOT, file) + ": " + error.stack); }
  }
});

test("HTML local script and stylesheet references resolve", () => {
  const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html"));
  assert.ok(htmlFiles.length >= 4);
  for (const file of htmlFiles) {
    const source = fs.readFileSync(file, "utf8");
    const refs = [
      ...[...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]),
      ...[...source.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1])
    ];
    for (const ref of refs) {
      if (/^(?:https?:)?\/\//i.test(ref) || ref.startsWith("data:") || ref.startsWith("#")) continue;
      const clean = decodeURIComponent(ref.split(/[?#]/)[0]);
      const target = clean.startsWith("/")
        ? path.join(ROOT, clean.slice(1))
        : path.resolve(path.dirname(file), clean);
      assert.ok(fs.existsSync(target), path.relative(ROOT, file) + " references missing asset: " + ref);
    }
  }
});

test("canonical language data and Context stories have valid structure", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const decks = window.DECKS;
  assert.ok(decks && Array.isArray(decks.words) && Array.isArray(decks.verbs) && Array.isArray(decks.sentences));
  for (const deckName of ["words", "verbs", "sentences"]) {
    const keys = decks[deckName].map(card => String(card.front).trim().toLocaleLowerCase("en"));
    assert.equal(new Set(keys).size, keys.length, deckName + " must not contain duplicate front entries");
  }
  assert.ok(Array.isArray(window.SPOKEN_SUPPLEMENT) && window.SPOKEN_SUPPLEMENT.every(card => card && !Array.isArray(card) && card.front), "spoken supplement entries must be flat, valid cards");
  assert.ok(Array.isArray(window.DAILY_PATTERNS));
  const patternKeys = window.DAILY_PATTERNS.map(card => String(card.front).trim().toLocaleLowerCase("en"));
  assert.equal(new Set(patternKeys).size, patternKeys.length, "daily pattern entries must be unique");
  for (const deckName of ["words", "verbs", "sentences"]) {
    assert.ok(decks[deckName].length > 0, deckName + " deck should not be empty");
    for (const [index, card] of decks[deckName].entries()) {
      assert.equal(typeof card.front, "string", deckName + "[" + index + "] missing front");
      assert.ok(card.front.trim(), deckName + "[" + index + "] has empty front");
      assert.equal(typeof card.meaning, "string", deckName + "[" + index + "] missing meaning");
      assert.ok(card.meaning.trim(), deckName + "[" + index + "] has empty meaning");
    }
  }
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  assert.equal(window.LINGUA_DATA, window.LEXIS_SHARED_DB, "legacy and canonical facades must be the same shared API");
  assert.equal(window.LINGUA_DATA.getDecks(), window.DECKS, "Lexis must expose the canonical deck object");
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.ok(Array.isArray(stories));
  assert.equal(stories.length, 110, "Context story collection should contain all 110 authored stories");
  const registeredCollections = ["words","verbs","sentences","spokenSupplement","dailyPatterns","basicStructures","pronouns","pronounLessons","tenseLessons","contextVocabulary","stories"];
  for (const name of registeredCollections) {
    const collection = window.LINGUA_DATA.getCollection(name);
    assert.ok(Array.isArray(collection), name + " must be registered in the shared content API");
    const ids = collection.map(item => item.id);
    assert.ok(ids.every(id => typeof id === "string" && id.length > 0), name + " records need stable runtime IDs");
    assert.equal(new Set(ids).size, ids.length, name + " IDs must be unique within the collection");
  }
  const repeatedPronoun = window.LINGUA_DATA.getVocabularyAll("I");
  assert.ok(repeatedPronoun.length >= 2, "all grammatical records for I must remain available");
  assert.equal(window.LINGUA_DATA.getVocabulary("I"), repeatedPronoun[0], "legacy first-match lookup must remain stable");
  const missingStoryLookups = stories.flatMap(story => story.words || [])
    .map(item => Array.isArray(item) ? item[0] : item)
    .filter(term => window.LINGUA_DATA.getVocabularyAll(term).length === 0);
  assert.equal(missingStoryLookups.length, 0, "every Context story word must resolve through the shared vocabulary index");
  for (const [index, story] of stories.entries()) {
    assert.ok(story.title && story.text && story.tr, "story " + (index + 1) + " is missing title, English text, or Turkish translation");
    assert.ok(Array.isArray(story.questions) && story.questions.length > 0, "story " + (index + 1) + " has no comprehension questions");
  }
  const normalizeTerm = (value) => String(value || "").toLocaleLowerCase("en").trim().replace(/[.!?…]+$/g, "").replace(/\s+/g, " ");
  const sharedTerms = new Set([
    ...window.DECKS.words, ...window.DECKS.verbs, ...window.DECKS.sentences,
    ...window.SPOKEN_SUPPLEMENT, ...window.DAILY_PATTERNS, ...window.BASIC_STRUCTURES,
    ...window.PRONOUN_CARDS, ...window.CONTEXT_VOCABULARY
  ].map(card => normalizeTerm(card.front)));
  const missingStoryTerms = stories.flatMap(story => story.words || [])
    .map(item => Array.isArray(item) ? item[0] : item)
    .filter(term => !sharedTerms.has(normalizeTerm(term)));
  assert.equal(missingStoryTerms.length, 0, "every Context story vocabulary item must exist in the shared language database");
  const photograph = stories.find(story => story.title === "The Photograph in the Drawer");
  const bus = stories.find(story => story.title === "Taking the Bus Downtown");
  const train = stories.find(story => story.title === "The Train to Boston");
  assert.ok(photograph.words.some(item => item[0] === "several miles" && item[1] === "birkaç mil"));
  assert.ok(bus.words.some(item => item[0] === "one-way fare" && item[1] === "tek yön bilet ücreti"));
  assert.ok(train.words.some(item => item[0] === "track four" && item[1].startsWith("4 numaralı hat")));
  assert.equal(window.DAILY_PATTERNS.find(item => item.front === "I'd rather...").level, "B1");
  assert.equal(window.CONTEXT_VOCABULARY.find(item => item.front === "Could you say that again, please?").level, "A2");
});

test("Lexis word cards retain reviewed metadata without exposing manual category filters", () => {
  const source = read("lexis/js/app.js"), html = read("lexis/index.html");
  assert.match(source, /const explicitWordCategories=new Map\(\)/);
  assert.match(source, /const verbFronts=new Set\(originalVerbs\.map/);
  assert.match(source, /frequencyRankByFront/);
  assert.match(source, /function rankSearchRows\(rows,q\)/);
  assert.doesNotMatch(source, /categoryFilter|wordGroupFilter|verbSubgroupFilter/);
  for (const id of ["wordFilters", "categoryFilter", "wordGroupFilter", "verbSubgroupFilter"]) assert.doesNotMatch(html, new RegExp('id="' + id + '"'));
  assert.match(html, /id="cardSearch"/);
});

test("shared learning store isolates modules, clones values, and migrates legacy progress", () => {
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const window = {};
  vm.runInNewContext(read("shared/core/learning-store.js"), { window, localStorage, Date });
  const db = window.LEARNING_PLATFORM_DB;
  assert.equal(db.version, 1);
  assert.equal(db.setModule("lexis", { known: [1, 2] }), true);
  assert.equal(db.setModule("context", { readDone: [3] }), true);
  assert.equal(db.setModule("pathway", {
    "a1-01": { completed: true },
    "a1-09": { completed: true },
    "a2-01": { completed: true }
  }), true);

  const lexisCopy = db.getModule("lexis");
  lexisCopy.known.push(99);
  assert.deepEqual(Array.from(db.getModule("lexis").known), [1, 2]);
  assert.deepEqual(Array.from(db.getSnapshot().modules.context.readDone), [3]);
  assert.equal(db.getSnapshot().modules.pathway["a1-01"].completed, true, "active A1-1 progress must be preserved");
  assert.equal(db.getSnapshot().modules.pathway["a1-09"], undefined, "retired A1 progress must be purged");
  assert.equal(db.getSnapshot().modules.pathway["a2-01"].completed, true, "A2 progress must be preserved");

  values.clear();
  values.set("coach-state", JSON.stringify({ readDone: [1, 4] }));
  const migrated = db.getModule("context");
  assert.deepEqual(Array.from(migrated.readDone), [1, 4]);
  assert.ok(values.has("coach-state"), "migration must preserve the legacy source key");
  assert.deepEqual(JSON.parse(values.get(db.storageKey)).modules.context.readDone, [1, 4]);

  values.clear();
  values.set("pathway_progress_v1", JSON.stringify({
    "a1-01": { started: true },
    "a1-09": { completed: true },
    "a2-core-01": { completed: true }
  }));
  const migratedPathway = db.getModule("pathway");
  assert.equal(migratedPathway["a1-01"].started, true, "active A1-1 progress must survive migration");
  assert.equal(migratedPathway["a1-09"], undefined, "retired A1 progress must be purged during migration");
  assert.equal(migratedPathway["a2-core-01"].completed, true, "legacy A2 progress must survive migration");
  assert.equal(JSON.parse(values.get("pathway_progress_v1"))["a1-01"].started, true, "legacy backup must preserve A1-1 progress");
  assert.equal(JSON.parse(values.get("pathway_progress_v1"))["a1-09"], undefined, "legacy backup must not retain retired A1 progress");
  assert.equal(db.setModule("", {}), false);
  assert.equal(db.setModule("unknown", {}), false);
  assert.equal(db.setModule("lexis", []), false);
  assert.equal(db.getModule("unknown"), null);

  values.set(db.storageKey, JSON.stringify({ version: 1, modules: [] }));
  values.set("pathway_progress_v1", JSON.stringify({ "a2-core-01": { completed: true } }));
  assert.equal(db.getModule("pathway")["a2-core-01"].completed, true, "malformed shared data should fall back to the legacy progress key");
});

test("Pathway example translations and first-tap speech controls work", () => {
  const html = read("pathway/index.html");
  const app = read("pathway/js/app.js");
  const css = read("pathway/css/app.css");
  const sw = read("sw.js");
  assert.ok(html.includes("./css/app-current.css?v=42"));
  assert.ok(/\.\/js\/app\.js\?v=\d+/.test(html));
  assert.ok(html.includes("../shared/core/teaching-method.js?v=2"));
  assert.ok(app.includes("data-translation-toggle"));
  assert.ok(app.includes("translation.hidden=!translation.hidden"));
  assert.ok(app.includes("e.stopImmediatePropagation()"));
  assert.ok(app.includes("},true);"));
  assert.ok(css.includes(".sentence-example .sentence-tr[hidden]{display:none!important;}"));
  assert.match(css, /\.speak-button\{[^}]*min-width:44px;min-height:44px/);
  assert.match(css, /\.translation-toggle\{[^}]*min-width:44px;min-height:44px/);
  assert.match(css, /\.speak-button\{[^}]*touch-action:manipulation/);
  assert.match(css, /\.translation-toggle\{[^}]*touch-action:manipulation/);
  assert.ok(app.includes("function speakLessonUtterance(utterance)"));
  assert.ok(app.includes("window.speechSynthesis.speak(utterance)"));
  assert.ok(app.includes("window.LINGUA_SPEECH.speak(utterance)"));
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.match(sw, /const CACHE='lingua-platform-v436'/);
  assert.ok(sw.includes("./pathway/js/lesson-data.js?v=11"), "service worker must cache the same PATHWAY lesson-data version as the page");
  assert.ok(sw.includes("./pathway/js/lesson-engine.js?v=6"), "service worker must cache the current PATHWAY lesson engine");
  assert.ok(sw.includes("./pathway/css/app-current.css?v=42"));
  assert.ok(/\.\/pathway\/js\/app\.js\?v=\d+/.test(sw));
  assert.ok(sw.includes("./shared/core/teaching-method.js?v=2"));
});

test("shared broadcast-inspired teaching method is integrated without changing module windows", () => {
  const method = read("shared/core/teaching-method.js");
  const pathway = read("pathway/js/app.js");
  const lexis = read("lexis/js/app.js");
  const context = read("context/js/app.js");
  const pathwayHtml = read("pathway/index.html");
  const lexisHtml = read("lexis/index.html");
  const contextHtml = read("context/index.html");
  assert.match(method, /lessonSequence/);
  assert.match(method, /lessonStages/);
  assert.match(method, /öyküyü önce kesintisiz oku veya dinle/);
  assert.match(method, /cardPrompt/);
  assert.match(method, /storyPrompt/);
  assert.doesNotMatch(pathway, /Önce anlam ve iletişim amacı|teaching-stage-list|Durumu anla|Doğal ifadeyi duy|Yapıyı keşfet|Kendin kullan/);
  assert.doesNotMatch(pathway, /Cümle kalıbı|İngilizcede bunu nasıl ifade edersin|Önce durum|Karıştırma/);
  assert.match(pathway, /buildNaturalLessonExplanation/);
  assert.match(lexis, /LINGUA_TEACHING\.cardPrompt/);
  assert.match(context, /LINGUA_TEACHING\.storyPrompt/);
  assert.match(context, /Useful expressions/);
  assert.match(context, /Key words/);
  for (const html of [pathwayHtml, lexisHtml, contextHtml]) {
    assert.ok(html.includes("../shared/core/teaching-method.js?v=2"));
  }
  assert.match(contextHtml, /id="storyFocus"/);
  assert.match(pathway, /PATHWAY_LESSON_WINDOWS\[0\]/);
  assert.match(pathway, /PATHWAY_LESSON_WINDOWS\[1\]/);
  assert.match(pathway, /PATHWAY_LESSON_WINDOWS\[2\]/);
});

test("removed coaching and program-evaluation interfaces stay absent", () => {
  const contextHtml = read("context/index.html");
  const contextApp = read("context/js/app.js");
  const contextCss = read("context/css/app.css");
  const pathwayHtml = read("pathway/index.html");
  const pathwayApp = read("pathway/js/app.js");
  const pathwayCss = read("pathway/css/app.css");

  assert.doesNotMatch(contextHtml + contextApp + contextCss, /learning-coach|learningCoach|coach-metrics|coach-task-list|renderAssessmentSummary|assessmentSummary/i);
  assert.equal(fs.existsSync(path.join(ROOT, "shared/core/learning-coach.js")), false, "the removed coach implementation must not remain as dead code");
  assert.doesNotMatch(pathwayHtml + pathwayApp + pathwayCss, /assessment-hub|application-assessment|application-task|assessmentSummary/i);
  assert.match(contextHtml, /id="storyCheck"/, "Context comprehension tests must remain");
  assert.match(read("pathway/js/lesson-engine.js"), /id="checkQuiz"/, "Pathway lesson quizzes must remain");
  assert.match(pathwayApp, /data-speaking-record/);
  assert.match(pathwayApp, /data-speaking-playback/);
});


test("obsolete voice and speaking-speed settings are absent while American playback remains", () => {
  for (const file of ["lexis/index.html", "context/index.html", "pathway/index.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /speech-practice\.js|linguaSpeechControls|linguaSpeechVoice|linguaSpeechRate/);
  }

  const voices = [
    { name: "Default US", lang: "en-US", default: true },
    { name: "Samantha Enhanced", lang: "en-US", default: false },
    { name: "UK English", lang: "en-GB", default: false }
  ];
  const window = {
    speechSynthesis: { getVoices: () => voices, cancel() {}, speak() {}, addEventListener() {} }
  };
  class SpeechSynthesisUtterance {
    constructor(text) { this.text = text; }
  }
  vm.runInNewContext(read("shared/core/american-speech.js"), { window, SpeechSynthesisUtterance, setTimeout });
  assert.equal(window.LINGUA_SPEECH.americanVoice().name, "Samantha Enhanced");
  assert.equal(window.LINGUA_SPEECH.create("Hello", { rate: .86 }).lang, "en-US");
  assert.equal(window.LINGUA_SPEECH.create("Hello", { rate: .86 }).rate, .86);
  assert.match(read("shared/core/american-speech.js"), /utterance\.volume=1/);
  for (const file of ["lexis/js/app.js", "context/js/app.js", "pathway/js/app.js"]) {
    const app = read(file);
    if (file === "pathway/js/app.js") {
      assert.match(app, /window\.LINGUA_SPEECH\.speak\(utterance\)/);
      assert.match(app, /window\.LINGUA_SPEECH\?window\.LINGUA_SPEECH\.create/);
    } else {
      assert.match(app, /LINGUA_SPEECH\.speak/);
    }
    assert.match(app, /LINGUA_SPEECH\.cancel/);
  }
});


test("A1 quality standard is documented and A1 teaching order remains complete and unique", () => {
  const standard = read("pathway/A1_QUALITY_STANDARD.md");
  const curriculum = read("pathway/CURRICULUM.md");
  const app = read("pathway/js/app.js");
  for (const requirement of [
    "form, meaning, and use",
    "American conversation",
    "at least six",
    "1. **Reading:**",
    "2. **Listening:**",
    "3. **Speaking:**",
    "4. **Writing:**",
    "shared Lexis database",
    "Learner progress",
    "three sibling windows",
    "Reading, Listening, Speaking, and Writing are skill areas, not additional lesson windows",
    "A2 and B1 work may proceed within their approved scope"
  ]) assert.ok(standard.includes(requirement), "A1 quality standard is missing: " + requirement);
  assert.match(curriculum, /A1 quality gate — normative standard/);
  assert.match(curriculum, /exactly three sibling windows/);
  assert.match(curriculum, /58 active PATHWAY lesson records/);
  assert.doesNotMatch(curriculum, /A2 work is blocked/);
  const order = app.match(/const b1TeachingOrder=\[([^\]]+)\]/);
  assert.ok(order, "A1 teaching order must be explicit");
  const ids = [...order[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length, "A1 teaching order must not repeat lesson IDs");
  for (const id of ids) assert.ok(app.includes('id:"' + id + '"') || app.includes('"id":"' + id + '"'), "A1 teaching order references missing lesson: " + id);
});


test("CEFR teaching-order counts match the documented active curriculum", () => {
  const app = read("pathway/js/app.js");
  const curriculum = read("pathway/CURRICULUM.md");
  const counts = {};
  for (const level of ["a1", "a2", "b1", "b2"]) {
    const match = app.match(new RegExp("const " + level + "TeachingOrder=\\[([^\\]]+)\\]"));
    assert.ok(match, level + " teaching order must exist");
    const ids = [...match[1].matchAll(/"([^"]+)"/g)].map(item => item[1]);
    assert.equal(new Set(ids).size, ids.length, level + " teaching order must contain unique IDs");
    counts[level] = ids.length;
  }
  assert.deepEqual(counts, { a1: 1, a2: 22, b1: 17, b2: 18 });
  assert.match(curriculum, /58 active PATHWAY lesson records/);
  assert.match(curriculum, /1 A1, 22 A2, 17 B1 and 18 B2/);
});

test("A1 opens directly to its complete lesson list without an experimental unit screen", () => {
  const source = read("pathway/js/app.js");
  assert.doesNotMatch(source, /a1UnitDefinitions\.map\(/);
  assert.doesNotMatch(source, /data-unit=/);
  assert.match(source, /const group=lessons\.map\(\(l,i\)=>\(\{l,i\}\)\)\.filter\(x=>x\.l\.level===selectedLevel\)/);
  assert.match(source, /class="level-count"/);
});

test("Pathway four-skill lesson interactions remain in source", () => {
  const html = read("pathway/index.html");
  const app = read("pathway/js/app.js");
  assert.match(html, /american-speech\.js/);
  assert.match(app, /data-skill-transcript/);
  assert.match(app, /data-skill-listen/);
  assert.ok(app.includes('querySelector(".listening-text")?.textContent'));
  assert.match(app, /data-speaking-record/);
  assert.match(app, /data-speaking-playback/);
  assert.match(app, /getUserMedia/);
  assert.match(app, /data-skill-writing/);
});


test("hotel service language uses the American front desk expression", () => {
  const pathway = read("pathway/js/app.js");
  const lexicon = read("shared/data/language-data.js");
  assert.match(pathway, /hotel front desk/);
  assert.doesNotMatch(pathway, /hotel reception/);
  assert.doesNotMatch(lexicon, /hotel reception/);
  assert.doesNotMatch(pathway, /could we have the bill when we're ready/i);
  assert.match(pathway, /could we have the check when we're ready/i);
  assert.doesNotMatch(lexicon, /Could we have the bill separately/);
});

test("restaurant language and hotel reservation questions are natural American English", () => {
  const pathway = read("pathway/js/app.js");
  const lexicon = read("shared/data/language-data.js");
  assert.match(pathway, /Could we have the check, please/);
  assert.match(pathway, /opts:\["the check","the gate","the passport"\]/);
  assert.doesNotMatch(pathway, /Could we have the bill/);
  assert.doesNotMatch(lexicon, /Could we have the bill/);
  assert.match(lexicon, /Could we have the check, please/);
  assert.match(pathway, /I have reservation under name Yılmaz/);
  assert.doesNotMatch(pathway, /I have the reservation under Yılmaz/);
});

test("Pathway everyday and travel vocabulary follows American usage", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /take out the trash/);
  assert.match(source, /do the laundry/);
  assert.match(source, /sidewalk/);
  assert.match(source, /one-way\/round-trip ticket/);
  assert.match(source, /a round-trip ticket/);
  assert.match(source, /Which bay does the bus leave from\?/);
  assert.doesNotMatch(source, /\b(?:rubbish|pavement|timetable|trousers|single ticket|return ticket)\b/i);
});

test("American English examples avoid remaining British informal terms", () => {
  const lexicon = read("shared/data/language-data.js");
  const pathway = read("pathway/js/app.js");
  assert.doesNotMatch(lexicon, /\bloo\b/i);
  assert.doesNotMatch(pathway, /Hey mate,/);
  assert.match(pathway, /Hey there,/);
});

test("all modules load the same canonical content and progress stores", () => {
  const pages = ["lexis/index.html", "context/index.html", "pathway/index.html"].map(read);
  for (const [index, page] of pages.entries()) {
    assert.match(page, /language-data\.js\?v=47/, "module " + index + " must load the shared language payload");
    assert.match(page, /learning-store\.js\?v=4/, "module " + index + " must load the shared progress store");
  }
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
});

test("Lexis shared vocabulary avoids British-only wording in core examples", () => {
  const source = read("shared/data/language-data.js");
  assert.doesNotMatch(source, /Britanya|British English|\\bBrE\\b/);
  for (const term of ["queue", "rubbish", "pavement", "timetable", "pushchair", "petrol", "motorway", "knackered", "chemist's", "postcode", "single ticket", "return ticket"]) {
    assert.equal(source.toLowerCase().includes(term.toLowerCase()), false, "British term remains: " + term);
  }
  assert.match(source, /wait in line for tickets/);
  assert.match(source, /take out the trash/);
  assert.match(source, /take the elevator/);
  assert.match(source, /gas station/);
  assert.match(source, /round-trip ticket/);
  assert.match(source, /on vacation/);
});
test("Pathway and Context core content consistently use American English spelling", () => {
  const pathway = read("pathway/js/app.js");
  const context = read("context/stories.js");
  const lexicon = read("shared/data/language-data.js");
  const examples = read("shared/data/lexis-context-examples.js");
  for (const [name, source] of [["Pathway", pathway], ["Context", context], ["Lexis", lexicon], ["Context examples", examples]]) {
    assert.doesNotMatch(source, /\b(?:travelling|travelled|centre|organise|organised|realise|realised|apologise|apologised|practise|practised|licence|colour|colourful|favourite)\b/i, name + " contains British spelling");
  }
  assert.match(pathway, /I'm here on vacation/);
  assert.match(pathway, /on the weekend/);
  assert.match(pathway, /city center/);
  assert.match(context, /soccer game/);
  assert.match(examples, /driver's license/);
});


// PATHWAY phrase-bank items are teachable expressions and must remain searchable in Lexis.
test("every Pathway speaking phrase-bank entry exists in the shared Lexis collections", () => {
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0, "Pathway content-data boundary should exist");
  const harness = source.slice(0, boundary) + "\nwindow.__PATHWAY_PHRASE_BANKS__ = phraseBanks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const phraseBanks = window.__PATHWAY_PHRASE_BANKS__;
  const normalize = value => String(value || "").toLocaleLowerCase("en").trim().replace(/[.!?…]+$/g, "").replace(/\s+/g, " ");
  const sharedTerms = new Set([
    ...window.DECKS.words, ...window.DECKS.verbs, ...window.DECKS.sentences,
    ...window.SPOKEN_SUPPLEMENT, ...window.DAILY_PATTERNS, ...window.BASIC_STRUCTURES,
    ...window.PRONOUN_CARDS, ...window.CONTEXT_VOCABULARY
  ].map(card => normalize(card.front)));
  const entries = Object.values(phraseBanks).flat();
  const missing = entries.filter(([phrase]) => !sharedTerms.has(normalize(phrase)));
  assert.equal(missing.length, 0, "Pathway phrase-bank terms missing from Lexis: " + missing.map(x => x[0]).join(", "));
});
test("Pathway airport check-in phrase has an exact shared Lexis translation", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const card = window.LINGUA_DATA.getVocabulary("I'm here to check in.");
  assert.ok(card, "the Pathway phrase must resolve through the shared Lexis dictionary");
  assert.match(card.meaning, /check-in işlemi yaptırmak/);
  assert.match(card.example, /check in for my flight/);
});

test("Lexis shared vocabulary includes the Pathway phrasal verb carry out", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const card = window.LINGUA_DATA.getVocabulary("carry out");
  assert.ok(card, "carry out should be available in the shared Lexis vocabulary");
  assert.equal(card.category, "phrasal");
  assert.match(card.meaning, /gerçekleştirmek|yürütmek/);
  assert.match(card.example, /carried out a survey/);
});

test("Pathway phrasal-verb questions use natural collocations", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /The committee will ___ the survey next week\.",opts:\["look after","carry out","turn down"\],a:1/);
  assert.doesNotMatch(source, /The committee will ___ the proposal next week\.",opts:\["look after","carry out","turn down"\]/);
});

test("A2 shopping and work assessments use natural, unambiguous English", () => {
  const source = read("pathway/js/app.js");
  assert.match(source, /Can I ___ this jacket on\?",opts:\["try","wear","make"\]/);
  assert.match(source, /I returned the shoes and got a full ___\.",opts:\["receipt","refund","size"\]/);
  assert.match(source, /I have a ___ at a hospital\. I work as a nurse\.",opts:\["work","working","job"\]/);
  assert.doesNotMatch(source, /Can I ___ this jacket on\?",opts:\["try","wear","put"\]/);
  assert.doesNotMatch(source, /My ___ is a nurse\. She works at a hospital\./);
});

test("Pathway lesson assessments have valid, unambiguous questions and answer keys", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0, "lesson data boundary should exist");
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__ASSESSMENT_DATA__ = { lessons, quizExtension };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const { lessons, quizExtension } = window.__ASSESSMENT_DATA__;
  assert.ok(Array.isArray(lessons) && lessons.length >= 30, "the A1–B2 lesson bank should be present");
  const failures = [];
  for (const lesson of lessons) {
    const questions = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(["A2", "B1"].includes(lesson.level) && Array.isArray(lesson.review) ? lesson.review : []),
      ...(Array.isArray(quizExtension[lesson.id]) ? quizExtension[lesson.id] : [])
    ];
    const promptKeys = questions.map(q => String(q.q || "").trim().toLocaleLowerCase("en-US"));
    if (new Set(promptKeys).size !== promptKeys.length) failures.push(lesson.id + ": duplicate assessment prompts");
    const normalizedPromptKeys = promptKeys.map(prompt => prompt.replace(/^tekrar:\s*/, ""));
    if (new Set(normalizedPromptKeys).size !== normalizedPromptKeys.length) failures.push(lesson.id + ": repeated prompts hidden by a review prefix");
    if (["A1", "A2", "B1"].includes(lesson.level) && lesson.id !== "a1-01" && questions.length < 15) failures.push(lesson.id + ": fewer than 15 active assessment questions for " + lesson.level);
    questions.forEach((q, index) => {
      const options = q && q.opts;
      if (!q || typeof q.q !== "string" || !q.q.trim()) failures.push(lesson.id + " Q" + (index + 1) + ": missing prompt");
      if (!Array.isArray(options) || options.length < 2 || options.some(x => typeof x !== "string" || !x.trim())) failures.push(lesson.id + " Q" + (index + 1) + ": invalid options");
      else {
        const normalized = options.map(x => x.trim().toLocaleLowerCase("en-US"));
        if (new Set(normalized).size !== normalized.length) failures.push(lesson.id + " Q" + (index + 1) + ": duplicate options");
        if (!Number.isInteger(q.a) || q.a < 0 || q.a >= options.length) failures.push(lesson.id + " Q" + (index + 1) + ": answer index out of range");
      }
      if (typeof q.why !== "string" || !q.why.trim()) failures.push(lesson.id + " Q" + (index + 1) + ": missing answer explanation");
    });
  }
  assert.deepEqual(failures, [], failures.slice(0, 30).join("\n"));
  // Correct-answer balance is verified per lesson/level, not across the entire mixed-level bank.
});

test("A1 number lesson keeps phone, room, and price guidance in the centralized lesson source", () => {
  const source = read("pathway/js/lesson-data.js");
  assert.ok(source.includes("Telefon numarasını rakam rakam, gerekirse kısa gruplar hâlinde söyle; karşı tarafın doğru kaydettiğini teyit et."));
  assert.ok(source.includes("My room number is 204. That's two-oh-four."));
  assert.ok(source.includes("The ticket costs thirty dollars."));
  assert.ok(source.includes("The room costs eighty-five dollars a night."));
  assert.ok(source.includes("Telefon numaranı, bir oda numarasını ve bir fiyatı İngilizce söyle."));
  assert.ok(!source.includes("oda numarası ile fiyatı karıştırma"));
});

test("Pathway renders the complete A1-B2 course in its authored teaching sequence", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0, "lesson data boundary should exist");
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__COURSE_DATA__ = { lessons, quizExtension, a1TeachingOrder, a2TeachingOrder, b1TeachingOrder, b2TeachingOrder };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const data = window.__COURSE_DATA__;
  const expectedCounts = { A1: 1, A2: 22, B1: 17, B2: 18 };
  const a1UnitsStart = source.indexOf("const a1UnitDefinitions=");
  const a1UnitsEnd = source.indexOf("const a1LessonDescriptions=", a1UnitsStart);
  assert.ok(a1UnitsStart >= 0 && a1UnitsEnd > a1UnitsStart, "A1 unit map should exist");
  const a1UnitsSource = source.slice(a1UnitsStart, a1UnitsEnd);
  assert.equal((a1UnitsSource.match(/"id":"u\d+"/g) || []).length, 9, "A1 should contain exactly nine units");
  const a1UnitLessonIds = Array.from(a1UnitsSource.matchAll(/"lessons":\[([^\]]+)\]/g)).flatMap((match) => Array.from(match[1].matchAll(/"([^"]+)"/g), (item) => item[1]));
  assert.equal(a1UnitLessonIds.length, 20, "A1 units should contain exactly twenty lesson placements");
  assert.equal(new Set(a1UnitLessonIds).size, 20, "A1 unit map must not repeat lesson IDs");
  const seen = new Set();
  assert.deepEqual(Array.from(data.lessons.filter(lesson => lesson.level === "A1"), lesson => lesson.id), ["a1-01"], "only A1-1 sentence structure should remain active");
  assert.equal(data.lessons.find(lesson => lesson.id === "a1-01")?.title, "To Be (Am / Is / Are)");
  for (const level of ["A1", "A2", "B1", "B2"]) {
    const group = data.lessons.filter((lesson) => lesson.level === level);
    assert.equal(group.length, expectedCounts[level], level + " lesson count changed; review the curriculum before updating this guard");
    const order = data[level.toLowerCase() + "TeachingOrder"];
    assert.equal(Array.from(group, (lesson) => lesson.id).join("|"), Array.from(order).join("|"), level + " lessons must render in the authored teaching sequence");
  }
  for (const lesson of data.lessons) {
    assert.ok(lesson.id && lesson.title && lesson.goal, "every lesson needs a stable id, title, and learning goal");
    assert.ok(Number.isFinite(lesson.minutes) && lesson.minutes > 0, lesson.id + " needs a valid duration");
    assert.ok(Array.isArray(lesson.topics) && lesson.topics.length > 0, lesson.id + " needs visible topics");
    assert.ok(!seen.has(lesson.id), "duplicate lesson id: " + lesson.id);
    seen.add(lesson.id);
    const questions = [
      ...(Array.isArray(lesson.quiz) ? lesson.quiz : []),
      ...(["A2", "B1"].includes(lesson.level) && Array.isArray(lesson.review) ? lesson.review : []),
      ...(Array.isArray(data.quizExtension[lesson.id]) ? data.quizExtension[lesson.id] : [])
    ];
    if (["A2", "B1"].includes(lesson.level)) assert.ok(questions.length >= 15, lesson.id + " needs at least 15 active assessment questions");
    for (const [index, question] of questions.entries()) {
      assert.ok(question.q && Array.isArray(question.opts) && question.opts.length >= 2, lesson.id + " Q" + (index + 1) + " has incomplete question data");
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, lesson.id + " Q" + (index + 1) + " has an invalid answer key");
      assert.ok(typeof question.why === "string" && question.why.trim(), lesson.id + " Q" + (index + 1) + " needs an explanation");
    }
  }
  assert.equal(data.lessons.length, 58, "unexpected active lesson count with A1-1 restored");
});

test("Every Pathway topic has complete teacher explanation, formula, and examples", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__TOPIC_DATA__ = { lessons, topicDetails, topicClarity, topicCoaching };";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const data = window.__TOPIC_DATA__;
  const failures = [];
  for (const lesson of data.lessons) {
    const details = data.topicDetails[lesson.id] || [];
    const clarity = data.topicClarity[lesson.id] || [];
    const coaching = data.topicCoaching[lesson.id] || [];
    if (details.length !== lesson.topics.length) failures.push(lesson.id + ": topic details " + details.length + "/" + lesson.topics.length);
    if (clarity.length !== lesson.topics.length) failures.push(lesson.id + ": clarity notes " + clarity.length + "/" + lesson.topics.length);
    if (coaching.length !== lesson.topics.length) failures.push(lesson.id + ": coaching notes " + coaching.length + "/" + lesson.topics.length);
    details.forEach((detail, index) => {
      const examplesRequired = lesson.id !== "a1-01";
      if (!Array.isArray(detail) || !detail[0]?.trim() || !detail[1]?.trim() || !Array.isArray(detail[2]) || (examplesRequired && !detail[2].length)) {
        failures.push(lesson.id + " topic " + (index + 1) + ": missing explanation, formula, or required examples");
      }
    });
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("Context story-comprehension questions have valid answer indexes and explanations", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const stories = window.A2_STORIES;
  assert.ok(Array.isArray(stories) && stories.length === 110);
  const failures = [];
  const answerPositions = [0, 0, 0];
  for (const [storyIndex, story] of stories.entries()) {
    const questions = story.questions;
    const storyAnswerPositions = [0, 0, 0];
    if (!Array.isArray(questions) || questions.length < 3) {
      failures.push("Story " + (storyIndex + 1) + ": fewer than 3 questions");
      continue;
    }
    const promptKeys = questions.map(q => String(q && q.q || "").trim().toLocaleLowerCase("en-US"));
    if (new Set(promptKeys).size !== promptKeys.length) failures.push("Story " + (storyIndex + 1) + ": duplicate question prompts");
    const answerKeys = questions.map(q => Array.isArray(q && q.a) ? String(q.a[Number(q.c)] || "").trim().toLocaleLowerCase("en-US") : "");
    if (new Set(answerKeys).size !== answerKeys.length) failures.push("Story " + (storyIndex + 1) + ": repeated correct-answer targets");
    questions.forEach((q, questionIndex) => {
      const options = q && q.a;
      if (!q || typeof q.q !== "string" || !q.q.trim()) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": missing prompt");
      if (!Array.isArray(options) || options.length < 2 || options.some(x => typeof x !== "string" || !x.trim())) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": invalid options");
      else {
        const normalized = options.map(x => x.trim().toLocaleLowerCase("en-US"));
        if (new Set(normalized).size !== normalized.length) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": duplicate options");
        if (!Number.isInteger(Number(q.c)) || Number(q.c) < 0 || Number(q.c) >= options.length) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": answer index out of range");
        else if (options.length === 3) { answerPositions[Number(q.c)]++; storyAnswerPositions[Number(q.c)]++; }
      }
      if (typeof q.why !== "string" || !q.why.trim()) failures.push("Story " + (storyIndex + 1) + " Q" + (questionIndex + 1) + ": missing explanation");
    });
    if (questions.length !== 10) failures.push("Story " + (storyIndex + 1) + ": expected exactly 10 questions");
    if (Math.max(...storyAnswerPositions) - Math.min(...storyAnswerPositions) > 1) failures.push("Story " + (storyIndex + 1) + ": correct answers are not balanced across A/B/C");
  }
  assert.deepEqual(failures, [], failures.slice(0, 30).join("\n"));
  assert.ok(Math.max(...answerPositions) - Math.min(...answerPositions) <= 1, "Context correct answers should be evenly distributed across three option positions");
  assert.equal(stories[3].questions[0].q, "Why couldn't David go to work?");
  assert.equal(stories[3].questions[0].a[Number(stories[3].questions[0].c)], "He felt too unwell to travel.");
});

test("assessment results show only correct count, blank count, and wrong question numbers with correct answers", () => {
  const pathway = read("pathway/js/app.js");
  const context = read("context/js/app.js");
  assert.match(pathway, /"Doğru: "\+correct\+" · Boş: "\+blank\+" · Yanlış: "\+/);
  assert.match(pathway, /wrong\.push\(\(i\+1\)\+"-"\+q\.opts\[q\.a\]\)/);
  assert.match(pathway, /if\(blank>0\)return/);
  assert.match(pathway, /if\(passed\)\{root\.querySelectorAll\("\.quiz \.option"\)\.forEach\(button=>button\.disabled=true\)/);
  assert.match(pathway, /isValidAssessmentQuestion/);
  assert.match(context, /getValidStoryQuestions/);
  assert.match(context, /if\(\$\("storyCheck"\)\.disabled\)return/);
  assert.match(context, /"Doğru: "\+correct\+" · Boş: "\+blank\+" · Yanlış: "\+/);
  assert.match(context, /wrong\.push\(\(i\+1\)\+"-"\+q\.a\[q\.c\]\)/);
  assert.match(context, /if\(blank>0\)return/);
});

test("all LINGUA pages share the same dark canvas, including iOS Safari overscroll", () => {
  const pages = ["index.html","lexis/index.html","context/index.html","pathway/index.html"];
  for (const file of pages) {
    const html = read(file);
    assert.ok(html.includes("theme.css?v=62"), file + " must load the current shared theme after its module stylesheet");
  }
  const theme = read("css/theme.css");
  assert.match(theme, /html\s*\{[^}]*background-color:\s*#10131b/s);
  assert.match(theme, /html\s*\{[^}]*background-image:\s*radial-gradient\(circle at top,#263653,#10131b 58%\)/s);
  assert.match(theme, /body\s*\{[^}]*min-height:\s*100dvh/s);
  assert.match(theme, /body\s*\{[^}]*background-color:\s*#10131b!important/s);
});

test("module pages share a responsive desktop content width and grid standard", () => {
  for (const file of ["lexis/index.html", "context/index.html", "pathway/index.html"]) {
    const html = read(file);
    assert.match(html, /<main class="module-shell">/);
    assert.ok(html.includes("theme.css?v=62"));
  }
  const theme = read("css/theme.css");
  assert.match(theme, /\.module-shell\{[\s\S]*?width:min\(100%,1180px\)!important/);
  assert.match(theme, /@media\(min-width:1100px\)[\s\S]*?course-grid:not\(\.level-view\)[\s\S]*?repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(theme, /course-grid\.level-view\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
  assert.match(theme, /\.module-shell \.reading\{width:min\(100%,980px\)/);
});

test("Pathway lesson return bars match at the top and after the final lesson content",()=>{
 const source=read("pathway/js/app.js"),css=read("pathway/css/app-current.css");
 assert.ok(source.includes('class="lesson-return top"'));
 assert.ok(source.includes('class="lesson-return bottom lesson-bottom-back"'));
 assert.ok(source.includes('class="lesson-return top"')&&source.includes('lesson-return-code'));
 assert.doesNotMatch(source,/lesson-return bottom lesson-bottom-back[^<]*<span class="lesson-return-code"/);
 assert.ok(!source.includes('Ders listesine geri dön'));
 assert.ok(source.includes('closeLesson()'));
 assert.match(css,/lesson-return\.top\{[\s\S]*?margin:0 0 3px!important/);
 assert.match(css,/height:45px!important;min-height:45px!important;max-height:45px!important/);
 assert.match(css,/lesson-return\.bottom\.lesson-bottom-back[\s\S]*?position:relative!important/);
 assert.match(css,/lesson-return-code\{/);
 assert.match(css,/FINAL Pathway lesson return-bar standard: identical square navy bars/);
 assert.match(css,/lesson-return\.top,[\s\S]*?lesson-return\.bottom\.lesson-bottom-back\{[\s\S]*?border:1px solid #7186A8!important;border-radius:0!important;[\s\S]*?background:#17243D!important;color:#F5F7FF!important/);
 assert.match(css,/lesson-return\.top\{[\s\S]*?position:sticky!important;top:0!important;[\s\S]*?margin:0 0 3px!important/);
 assert.match(css,/lesson-return\.bottom\.lesson-bottom-back\{[\s\S]*?position:relative!important;[\s\S]*?margin:20px 0 4px!important/);
 assert.match(css,/lesson-return-code\{[\s\S]*?margin:0 0 0 auto!important;[\s\S]*?border:0!important;border-radius:0!important;background:transparent!important/);
});

test("Context travel dialogue uses consistent US place names and avoids invented gender", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.LINGUA_DATA.getCollection("stories");
  assert.equal(stories[32].questions[9].a[stories[32].questions[9].c], "The host agrees to bring two menus.");
  assert.match(stories[33].title, /New York/);
  assert.match(stories[33].text, /Times Square/);
  assert.doesNotMatch(stories[33].text, /Piccadilly Circus/);
});

test("Context stories 61-80 keep translations, answers, and questions aligned", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;

  assert.match(stories[71].tr, /New York/);
  assert.doesNotMatch(stories[71].tr, /Londra/);
  assert.equal(stories[75].questions[1].a[stories[75].questions[1].c], "Dark clouds appeared");
  assert.match(stories[76].questions[1].why, /bagaj hizmetleri/);
  assert.equal(stories[76].questions[7].a[stories[76].questions[7].c], "Reported the same mistake");
  assert.equal(stories[76].questions[8].a[stories[76].questions[8].c], "Their luggage tags.");
  assert.equal(stories[79].questions[6].a[stories[79].questions[6].c], "Before the bus arrived");
  assert.equal(stories[79].questions[8].a[stories[79].questions[8].c], "It made his morning much easier");
  assert.equal(stories[60].questions[3].q, "What does the passenger say about the bus?");
});

test("New Context phrases are included in the central Lexis phrase deck", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const fronts = new Set(window.CONTEXT_VOCABULARY.map(phrase => phrase.front.toLowerCase()));
  for (const phrase of ["local information", "baggage service desk", "ocean pollution", "on foot", "slightly different spelling"]) {
    assert.ok(fronts.has(phrase), "Missing Lexis phrase: " + phrase);
  }
  const wordFronts = new Set(window.DECKS.words.map(word => word.front.toLowerCase()));
  for (const phrase of ["local information", "baggage service desk", "ocean pollution", "on foot", "slightly different spelling"]) {
    assert.ok(!wordFronts.has(phrase), "Multiword phrase duplicated in Lexis word deck: " + phrase);
  }
});

test("Context train dialogue answers match the revised US route", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const story = window.A2_STORIES[34];
  assert.equal(story.questions[2].q, "Which track should the passenger use?");
  assert.equal(story.questions[4].a[story.questions[4].c], "At the next station");
  assert.equal(story.questions[6].q, "What does the staff member say about the current ticket?");
  assert.match(story.text, /Boston/);
  assert.match(story.text, /Providence/);
  assert.doesNotMatch(story.text, /Windsor|Reading/);
});

test("Early Context stories use US units, retail terms, and rail terminology", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[8].text, /used bookstore/);
  assert.match(stories[22].text, /several miles to school/);
  assert.match(stories[23].text, /checked the register/);
  assert.equal(stories[23].questions[7].q, "What does 'come up short' mean here?");
  assert.match(stories[34].text, /Boston/);
  assert.match(stories[34].text, /Providence/);
  assert.match(stories[34].text, /Track three/);
  assert.doesNotMatch(stories[34].text, /Windsor|Reading|platform/i);
});

test("American English Context vocabulary is synchronized with Lexis", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 5000 });
  const phrases = new Set(window.CONTEXT_VOCABULARY.map(item => item.front.toLowerCase()));
  for (const phrase of ["newsstand", "tap-to-pay", "driver's license", "accessible restroom", "audio guide", "used bookstore", "come up short", "comfortable shoes", "old bridge", "dessert menu", "swallow plastic"]) {
    assert.ok(phrases.has(phrase), "Missing Context phrase in Lexis: " + phrase);
  }
  assert.ok(window.WORD_DISPLAY_PRIORITY.includes("newsstand"));
  assert.ok(window.WORD_DISPLAY_PRIORITY.includes("boarding"));
});

test("Context bus and Boston train stories keep US wording and grounded answers", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[60].text, /Does this bus go downtown\\?/);
  assert.doesNotMatch(stories[60].text, /go to the downtown/);
  assert.match(stories[73].title, /Boston/);
  assert.match(stories[73].tr, /Boston'a tren bileti/);
  assert.equal(stories[73].questions[0].a[stories[73].questions[0].c], "Boston");
  assert.equal(stories[73].questions[1].a[stories[73].questions[1].c], "Track four");
  assert.equal(stories[73].questions[6].a[stories[73].questions[6].c], "His sister");
  assert.match(stories[73].questions[6].why, /kız kardeşini/);
  assert.equal(stories[73].words.filter(w => /track/i.test(w[0])).map(w => w[1]).join("|"), "4 numaralı hat|hat; ray hattı");
});

test("Context stories 61-70 follow American English conventions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[60].title, /Downtown/);
  assert.match(stories[60].text, /tap-to-pay cards/);
  assert.match(stories[61].text, /fifteen dollars/);
  assert.doesNotMatch(stories[61].text, /pounds/);
  assert.match(stories[63].text, /keychains/);
  assert.match(stories[63].text, /six dollars/);
  assert.match(stories[64].text, /Twenty-four dollars/);
  assert.match(stories[66].title, /Drugstore/);
  assert.doesNotMatch(stories[66].text, /pharmacy/);
  assert.match(stories[69].questions[9].q, /take the rest home/);
});

test("Context stories 72-90 use US city and rail terms and correct language", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.match(stories[71].title, /New York/);
  assert.match(stories[73].title, /Boston/);
  assert.match(stories[73].text, /Track four/);
  assert.match(stories[76].text, /baggage service desk/);
  assert.match(stories[82].questions[0].why, /kurabiye/);
  assert.equal(stories[88].questions[2].a[stories[88].questions[2].c], "On weekends");
  assert.match(stories[89].title, /Front-Desk Clerk/);
  assert.match(stories[89].questions[8].q, /confirmation number/);
});

test("Merged Context stories and Lexis vocabulary remain structurally sound", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const stories = window.A2_STORIES;
  assert.equal(stories.length, 110);
  assert.equal(stories.reduce((n, story) => n + story.questions.length, 0), 1100);
  const positions = [0, 0, 0];
  for (const [storyIndex, story] of stories.entries()) {
    const prompts = new Set();
    for (const [questionIndex, question] of story.questions.entries()) {
      assert.equal(question.a.length, 3, "Story " + (storyIndex + 1) + " Q" + (questionIndex + 1));
      assert.equal(new Set(question.a.map(x => x.toLowerCase().trim())).size, 3);
      assert.ok(Number.isInteger(question.c) && question.c >= 0 && question.c < 3);
      assert.ok(question.why && question.why.trim());
      const prompt = question.q.toLowerCase().replace(/[?!.,]/g, "").trim();
      assert.ok(!prompts.has(prompt), "Duplicate prompt in story " + (storyIndex + 1));
      prompts.add(prompt);
      positions[question.c]++;
    }
  }
  assert.deepEqual(positions.sort((a,b) => a-b), [366, 367, 367]);
  const phrases = new Set(window.CONTEXT_VOCABULARY.map(item => item.front.toLowerCase()));
  for (const phrase of ["track", "baggage service desk", "slightly different spelling", "newsstand", "tap-to-pay", "accessible restroom", "used bookstore", "come up short", "comfortable shoes", "old bridge", "dessert menu", "swallow plastic"]) {
    assert.ok(phrases.has(phrase), "Missing Lexis phrase: " + phrase);
  }
});

test("Context Stories 1–110 vocabulary is grounded in each story and ordered by first appearance", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const expectedByStory = [["in a hurry","got on","by mistake","realized","wrong direction","get off","next stop","at least"],["invited","turn up empty-handed","bakery","You didn't have to","even though","board game","cupboard","for ages","by the time","relaxed","come round"],["checked into","sunset","receptionist","looked out over","harbor","tune","join him","somehow","unfamiliar"],["headache","sore throat","cough","wouldn't go away","make it in","come down with something","pharmacy","fever","pharmacist","suggested","plenty of water","canceled"],["second-hand","noticed","sewn inside","folded note","tucked underneath","belonged to","elderly woman","recognized","given it away","ages ago"],["stayed late","by the time","was due","realized","muttered","to make things worse","ticket machine","wouldn't take her bank card","starting to panic","cleaner","nearby","noticed","change","caught the train","I wanted to"],["moved into","next door","ran into","hallway","struggling with","heavy bags","offered to carry","know my way around","community center","check it out","settle in"],["clear out","smaller apartment","wooden spoon","stove","claimed","chopped them up","grinning","one more time","smelled","amazing","mentioned"],["wrong turn","ended up","folded map","take the little streets","hand-drawn","route","used bookstore","travel diaries","got so caught up","violinist","already gone","found out"],["planned","pouring","calling it off","agreed","turned up","spread a blanket","living-room floor","wet grass","minded","by the end","improved"],["noticed a light","across the courtyard","Sorry to bother you","come back","pick up","worn her out","leave them behind"],["spotted","picked it up","worried sick","sigh of relief","offered","shook her head","got back to you"],["slipped from his hand","hands were shaking","hadn't spoken in almost three years","video call","admitted","hesitated","pressed the button","his face lit up","reconnect"],["bland","messed it up","talk me through","hang on","let it simmer","taking your time"],["running late","left it behind","grabbed it","noticed a small label","recognized it straight away","found its way back"],["room with a view","put that request in","confirmation email","isn't the room I booked","wasn't updated properly","almost full","swap rooms","sorting it out"],["got nervous about speaking","second-hand bookshop","spotted a novel","rehearsed the question","nearly walked away","took a breath","turning it over","a little more confident"],["without giving it a second thought","do something about it","belonged to the community","clean it up","showed up","joined in","barely said hello"],["autocorrected","stared at it","meant to say","burst out laughing","offered to make another cake","Don't bother","favorite joke"],["thick fog","rolled in","keep going","stream","wrong path","trail signs","pointing back towards the village","marked path","disappointed"],["power went out","check on him","almost out of battery","till the power's back","hesitated","over a cup of tea","next weekend"],["plugged her laptop into","folder was empty","searched the shared drive","about to panic","sent a copy to Daniel","for feedback","file landed in her inbox","set up automatic backups"],["clear out a cupboard","at the back of a drawer","saved his pocket money","second-hand","several miles","even in the rain","after I had an accident","younger days"],["hurried to the bus stop","two coins too much","won't even notice","turned around","handing over the coins","checked the register","come up short","missed that bus"],["breakfast rush","froze","mixed up two tables","nearly knocked a glass of water over","order slips","repeated it back","finding her rhythm","get it right first","given up"],["purpose of your visit","on vacation","staying for ten days","round-trip ticket","main sights","carrying anything for anyone else","own bags","cover your expenses"],["a table for two under Demir","sit by the window","still water","what would you recommend","doesn't eat meat","grilled vegetables","side salad","without the sauce","to start with","to share"],["double room with breakfast included","housekeeping's still getting it ready","check-in starts at two","hold your bags","head out","on your departure day","key card holder","around the corner","on your left"],["I'd rather walk","go straight","get to the traffic lights","cross at the lights","walk past","can't really miss it","in advance","check the museum's website","that's really helpful"],["day pass","further out","central zones","as many times as I like","on the date you choose","as soon as I buy it","tap it on the yellow reader","when you go in and again when you come out","if it still doesn't work","member of staff"],["has been delayed","due to leave","miss my connecting flight","speak to your airline","sort out another connection","charging points"],["Any chance I could","check out a bit later","isn't until the evening","I'm afraid","that'd be great","a small fee","leave my bags here","keep them in the luggage room","front desk"],["come this way","Would you rather sit inside or outside","at the back","a bit quieter","get you two menus","for now","I'll be right back"],["looking for the nearest subway station","get there","turn right","ticket machines","take contactless cards","easy to spot","on the corner","you can't miss it"],["got on the wrong train","trying to get to","get off at the next station","get a train to Boston","ticket's valid for that route","if you're not sure","track three","follow the signs"],["more into history or art","rather not spend the whole day indoors","explore the old town","take a river cruise","per person","walking tour","book ahead","recommend booking online","have a think"],["return this shirt","next size up","try it on","changing rooms","at the back","next to the mirrors","much better","exchange it","sort that out"],["make it with oat milk","anything to eat","would you like it toasted","a couple of free tables","on the terrace","altogether","bring it over"],["since this morning","other symptoms","any allergies I should know about","a few options","read the label","follow the instructions","before driving","make you drowsy","if it gets worse","across the street"],["has the gate for BA276 changed","boarding starting soon","in about fifteen minutes","go straight ahead","take the escalator","up one floor","have your passport and boarding pass ready","just opposite","have a quick look"],["in that case","made with","nut allergy","I don't want to guess","make sure"],["I'm afraid","No worries","leave my bags here","keep them safe","give me a call","reach you on"],["key card came in","Would you mind writing it down","Not at all","all over the hotel","if you have any trouble","let us know"],["Would you mind taking a photo of us","in the background","a little to the left","just in case","There you go","That'd be lovely"],["booked under","basic cover","extra cover","pay less if","gets damaged","pick the car up"],["one-way fare","tap your card","when you get on","press the stop button","coming up","You can't miss it"],["breakfast included","at weekends","vegetarian options","wholemeal","a bit chilly","I'll sit outside anyway"],["I was hoping for","Would you mind waiting a moment","I don't mind paying","not free until tomorrow","add a note to your booking","move your bags","sorting it out"],["sightseeing bus","one-day or a two-day pass","walking tour","audio guide","the walking tour's separate","hop on and off","go past"],["full insurance cover","basic insurance included","reduces what you'd have to pay","twelve pounds a day","sat nav","bring it back"],["hasn't come out","baggage receipt","file a report","hotel details","as soon as we locate it","reference number","keep you updated"],["comes with","made with","doesn't contain","on the side","That's all"],["room isn't ready yet","make yourself comfortable","keep my bags here","somewhere safe","give me a call"],["won't connect","That's the one","switching your Wi-Fi off and on again","There we go","free for guests"],["around here","across the road","go in through the main entrance","once I'm inside","accessible toilet","clearly marked"],["You're all set","help yourself to the buffet","vegetarian options","cooked vegetables","Just a little","bring it over to your table"],["in the shot","move a little closer together","Got it","just in case","There you go","That'd be great"],["wash and iron","regular service","express option","a little more","pick it up from my room","laundry bag"],["move you to another room","anything quieter","facing away from the road","extra charge","give me a hand with my bags","send someone up"],["put your bag on the belt","take my laptop out","separate tray","take this bottle of water through","I'm afraid not","right line for international flights","wait for my signal","walk through the scanner"],["Not on this bus","get a ticket before you board","takes contactless cards","tap-to-pay cards","let me know when we get to Market Street"],["I'd like to book a walking tour","make sure they wear comfortable shoes","per person","book online","pay here at the desk"],["recommend somewhere good to eat nearby","what kind of food are you after","we'd prefer somewhere quiet","just around the corner","prices are reasonable","gets busy","give it a try tonight"],["a little something for my family","I'll take that one","wrap it for me","gift bag as well","pay cash","here's your change and receipt"],["run boat trips on the river","leaves at half past two","go past the old bridge","get a great view of the castle","open deck upstairs","altogether"],["reservation under Yilmaz","we were expecting you","flight was delayed","I'm afraid it closed at ten","room service is available until midnight","sent up"],["opposite the supermarket","stays open until nine","cross at the traffic lights","five minutes on foot","opening hours are on the door"],["two kilos over the limit","move a few things into your hand luggage","within the limit","after security","flight was on time"],["air conditioning's working","send someone up","filter's blocked","sort it out","cool air started coming through","dealt with it so quickly"],["to share","couldn't finish his pizza","a box for the rest","dessert menu","We're full"],["was just about to leave","realized","already looked everywhere","once more","you're a lifesaver","zipped pocket","headed out"],["on foot","worth seeing","go before lunch","quieter then","followed her directions","better than she'd expected","asked a local"],["a little get-together","Want to come over?","fit in","started talking to","on my own","swapped numbers","looking forward to the next walk"],["departure board","track four","announcement came over the speakers","running five minutes late","shortly after","wait by the entrance","put his bag on the rack","short delay"],["unusually quiet all week","instead of guessing","falling behind","can't handle it","figure it all out","walk you through","parts you're stuck on"],["by the sea","went for a swim","sky turned dark","down the road","had been rescued","swallowing plastic","leave trash on the beach"],["someone else's","You've got to be kidding me","baggage service desk","read out the tag number","reported the same problem","arrange an exchange","swapped cases","relieved"],["haven't seen you in years","catching up","moved back here","should've gotten in touch","grab lunch sometime","swapped numbers","feel familiar again"],["leave it alone for the day","get bored","It's been ages since we played this","nearly as much as she'd expected","turned into a surprisingly peaceful day"],["looking for somewhere","too small for me to read","walk you to the stop","bus pulled in","would've been wandering around for ages","I'm glad I could help"],["a hundred years ago","caught Ben's eye","great-grandfather","checked a few books","showed his parents","just by asking a few questions"],["had no idea where she was","almost dead","tell me how to get to the old bookshop","go past the church","take the next left","five minutes, tops","followed his directions","keep in her bag"],["moved into the apartment upstairs","knocked on their door","let me know if you need anything","moved from another town","about the same age as","swapping tips"],["offered to write a review","make it sound perfect","taken forever to arrive","full picture","being honest","helped them decide","book a table"],["Would you like a hand?","That'd be lovely","around the corner","on the way","following week","you really didn't have to","made my day a lot easier","new connection"],["train north","pass by the window","first time","coastal town","seafood dish","better than I expected","didn't mind","promised herself she'd come back one day"],["had just reached the gate","announcement came over the speakers","because of bad weather","no new time yet","the other end","meal vouchers","there wasn't much she could do","put on her headphones"],["just another Tuesday","an early night","let you spend your birthday quietly","put together a photo album","childhood","catching up with friends","hadn't seen in years","turned out to be"],["signed up for","keep up","hadn't heard before","come too quickly","write it all down","without looking at the notes","goes a long way"],["searched for his booking","confirmation email","confirmation number","different spelling","entered under","these things happen","stayed calm","sorted it out quickly"],["just a few days","heard a song she knew","used to play it all the time","taught it to me","recorded a short video","ended up being her favorite part"],["exhausted and frustrated","wasn't getting anywhere","too much at once","go over old words","at a time","more confident","slow and steady"],["busy month at work","said yes straight away","riverside path","exactly what I needed","anything but work","in a good way","more days like that"],["was offered a job in another city","move away from his family","pros and cons","moving costs","think it over","accepted the offer","long-term plans"],["earlier than expected","weren't expecting you till tomorrow","train got in early","putting you out","quite enough food","caught up over dinner","turned into a lovely reunion"],["start a small business from home","by hand","never crossed her mind","honest feedback","first order took a while to come in","adjusted her prices","given it a try"],["three weeks abroad","on his way home","leave anything behind","looked through the photos","best part","so welcoming","already thinking about where he might go next"],["only one place left","turn into an argument","Is there any chance you could add another place?","I'm afraid not","weekend group next month","Would that work for you?","share what they learned"],["which one she'd choose","spent in a small village","treated me like one of their own","took me on their favorite walks","plenty of famous places","everyday life","hospitality"],["future self","what do you even write","grateful for","what the next few years would bring","stay curious","open to change","look forward to"],["call you back","Nothing urgent","checking if you're coming over","totally forgot","just yourself","plans for the evening"],["line out the door","to go","a couple of minutes","I'm running late","meeting had been moved to ten","for here instead","for once"],["take turns","rolled up his sleeves","started doing the dishes","right next to you","wasn't a big deal","shared the chores"],["We're not going to make it","parking lot around the corner","ticket machine wouldn't work","You've got to be kidding me","Hang on","just as the lights went down","Made it!"],["stopped by her desk","Have you got a minute?","order hasn't arrived","out for delivery","by the end of the day","give them a quick call","sort it out quickly"],["Where did you last have it?","paid for my groceries","wait while she checked behind the counter","handed it in","let out a breath","cancel all his cards"],["Are we still on for Saturday?","take a rain check","coming into town earlier than we thought","Family comes first","Works for me","book a table","Coffee's on me"],["almost midnight","bass kept shaking the walls","early start","Sorry to bother you","Would you mind turning it down a bit?","I didn't realize it was that loud","instead of getting angry"],["delivery is here","Which apartment is it for?","I'm number twenty-one","Sorry about that","sign for it","heavier than I expected","decent coffee"],["are you still coming over tonight?","might be a bit late","What time do you think?","pick up my sister","I'm flexible","on my way","You didn't have to","I wanted to"]];
  for (const [storyIndex, expected] of expectedByStory.entries()) {
    const story = window.A2_STORIES[storyIndex];
    assert.equal(JSON.stringify(story.words.map(item => item[0])), JSON.stringify(expected), "Story " + (storyIndex + 1) + " vocabulary list");
    const storyTokens = story.text.toLocaleLowerCase("en-US").match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
    let previous = -1;
    for (const [index, item] of story.words.entries()) {
      const phraseTokens = item[0].toLocaleLowerCase("en-US").match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
      let position = -1;
      for (let start = 0; start <= storyTokens.length - phraseTokens.length; start++) {
        if (phraseTokens.every((token, offset) => storyTokens[start + offset] === token)) {
          position = start;
          break;
        }
      }
      assert.ok(position >= 0, "Story " + (storyIndex + 1) + " vocabulary item " + (index + 1) + " must appear in the English story: " + item[0]);
      assert.ok(position > previous, "Story " + (storyIndex + 1) + " vocabulary must follow first-appearance order: " + item[0]);
      assert.ok(item[1] && item[1].trim(), "Story " + (storyIndex + 1) + " vocabulary needs a Turkish meaning: " + item[0]);
      previous = position;
    }
    assert.equal(story.questions.length, 10, "Story " + (storyIndex + 1) + " must retain ten questions");
  }
  assert.equal(window.A2_STORIES.length, 110);
  assert.equal(window.A2_STORIES.reduce((total, story) => total + story.words.length, 0), 809);
  assert.ok(window.A2_STORIES.every(story => story.words.length > 0), "every story must retain at least one grounded vocabulary card");
});


test("Service worker cache matches current module assets and all entry points register it", () => {
  const sw = read("sw.js");
  const root = read("index.html");
  const lexis = read("lexis/index.html") + read("lexis/js/app.js");
  const context = read("context/index.html");
  const pathway = read("pathway/index.html");
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.match(sw, /language-data\.js\?v=47/);
  assert.match(sw, /lexis-context-examples\.js\?v=5/);
  assert.ok(sw.includes("./lexis/js/app.js?v=61"));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(sw, /context\/js\/app\.js\?v=27/);
  assert.match(sw, /context\/stories\.js\?v=56/);
  assert.match(sw, /context\/css\/app\.css\?v=\d+/);
  assert.ok(sw.includes("pathway/css/app-current.css?v=42"));
  assert.doesNotMatch(sw, /language-data\.js\?v=27|language-data\.js\?v=27|lexis-context-examples\.js\?v=3|pathway\/js\/app\.js\?v=27|learning-coach/);
  assert.match(root, /serviceWorker\.register\('\.\/sw\.js'\)/);
  assert.match(lexis, /serviceWorker\.register\('\.\.\/sw\.js'\)/);
  assert.match(context, /serviceWorker\.register\('\.\.\/sw\.js'\)/);
  assert.match(pathway, /serviceWorker\.register\('\.\.\/sw\.js'\)/);
  for (const html of [read("lexis/index.html"), context, pathway]) {
    assert.match(html, /language-data\.js\?v=47/);
  }
});


test("Stage 7 shared UI safeguards support narrow phones, readable wrapping, and keyboard focus", () => {
  const theme = read("css/theme.css");
  assert.match(theme, /:where\(a,button,input,select,textarea,\[tabindex\]\):focus-visible/);
  assert.match(theme, /@media\(max-width:370px\)/);
  assert.match(theme, /:focus-visible/);
  assert.match(theme, /\.module-shell \.course-grid\{grid-template-columns:1fr\}/);
  assert.match(theme, /overflow-wrap:anywhere/);
  for (const [html,version] of [[read("index.html"),30],[read("lexis/index.html"),30],[read("context/index.html"),30],[read("pathway/index.html"),30]]) {
    assert.ok(html.includes("theme.css?v=62"));
  }
});


test("Lexis flashcard can be flipped using keyboard without hijacking its audio controls", () => {
  const html = read("lexis/index.html");
  const app = read("lexis/js/app.js");
  assert.match(html, /id="card"[^>]*role="group"[^>]*tabindex="0"/);
  assert.match(html, /Enter veya Boşluk tuşuna bas/);
  assert.match(app, /cardSurface\.addEventListener\('keydown'/);
  assert.match(app, /e\.key==='Enter'\|\|e\.key===' '/);
  assert.match(app, /e\.target\.closest\('button,select,input,a'\)/);
  assert.match(app, /cardSurface\.setAttribute\('aria-label'/);
});


test("Lexis card flip swaps front and back faces on touch and desktop without blocking audio controls", () => {
  const html = read("lexis/index.html");
  const app = read("lexis/js/app.js");
  const css = read("lexis/css/app.css");
  assert.match(html, /css\/app\.css\?v=34/);
  assert.match(html, /js\/app\.js\?v=61/);
  assert.match(app, /cardSurface\.addEventListener\('click'/);
  assert.match(app, /iOS Safari may omit a synthetic click after touchend/);
  assert.match(app, /cardInner\.classList\.toggle\('flip',Boolean\(flipped\)\)/);
  assert.match(app, /cardSurface\.setAttribute\('aria-pressed',String\(Boolean\(flipped\)\)\)/);
  assert.match(app, /e\.target\.closest\('button,select,input,a'\)/);
  assert.match(css, /#inner\{transform:none!important;transform-style:flat!important\}/);
  assert.match(css, /#inner > \.face\.back\{transform:none!important\}/);
});

test("Stage 7 quiz choices and topic controls expose accessible state", () => {
  const pathway = read("pathway/js/app.js");
  const engine = read("pathway/js/lesson-engine.js");
  const context = read("context/js/app.js");
  assert.ok(engine.includes("Number(answers[index]) === optionIndex"));
  assert.ok(engine.includes('aria-pressed="'));
  assert.ok(pathway.includes('setAttribute("aria-pressed",String(active))'));
  assert.match(pathway, /setAttribute\("aria-expanded",String\(!panel.hidden\)\)/);
  assert.match(pathway, /aria-label="İngilizce yazma çalışması"/);
  assert.ok(context.includes("aria-pressed") && context.includes("aria-labelledby"));
  assert.match(context, /aria-pressed/);
  assert.match(context, /aria-labelledby/);
});

test("English and Turkish learning text declares its correct language for assistive technology", () => {
  const lexis = read("lexis/index.html");
  const context = read("context/index.html");
  const pathway = read("pathway/index.html") + read("pathway/js/app.js");
  const sw = read("sw.js");
  assert.match(lexis, /id="front" lang="en-US"/);
  assert.match(lexis, /id="example" lang="en-US"/);
  assert.match(lexis, /id="meaning" lang="tr"/);
  assert.match(context, /id="readText" lang="en-US"/);
  assert.match(context, /id="readTranslation" class="translation" lang="tr"/);
  assert.match(context, /id="storyQuestions" lang="en-US"/);
  for (const selector of ["listening-transcript","skill-transcript","phrase-en","sentence-en"]) {
    assert.ok(pathway.includes('class="'+selector+'" lang="en-US"'), "Missing English language marker: "+selector);
  }
  for (const selector of ["phrase-tr","sentence-tr"]) {
    assert.ok(pathway.includes('class="'+selector+'" lang="tr"'), "Missing Turkish language marker: "+selector);
  }
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
});


test("Stage 7 applies one shared button standard across modules and removes bespoke Context navigation styling", () => {
  const theme = read("css/theme.css");
  const context = read("context/index.html");
  assert.ok(theme.includes("min-height:44px") && theme.includes("border-radius:12px"));
  assert.ok(theme.includes("button.primary{background:#5267b2"));
  assert.ok(theme.includes("button.secondary{background:#25344d"));
  assert.ok(context.includes('id="prevReadTop"') && context.includes('class="secondary context-story-nav"'));
  assert.ok(context.includes('id="nextReadTop"') && context.includes('class="secondary context-story-nav"'));
  assert.ok(!context.includes('id="prevReadTop" aria-label="Önceki hikâye" title="Önceki hikâye" style='));
  assert.ok(!context.includes('id="nextReadTop" aria-label="Sonraki hikâye" title="Sonraki hikâye" style='));
  assert.ok(context.includes('id="prevRead"') && context.includes('class="secondary"'));
  assert.ok(context.includes('id="nextRead"') && context.includes('class="primary"'));
});


test("Stage 7 common action buttons share accessible hit-target geometry", () => {
  const theme = read("css/theme.css");
  for (const selector of [".tabs button",".nav button",".actions button",".filters button",".topic-button",".option",".reading-controls button",".story-navigation button",".skill-controls button",".listening-controls button",".speak-button",".lesson-return",".detail .detail-head button"]) {
    assert.ok(theme.includes(selector), "Missing shared button geometry for "+selector);
  }
  assert.ok(theme.includes("min-height:44px"));
  assert.ok(theme.includes("border-radius:12px"));
});


test("Lexis deck tabs and Context playback/translation controls announce their state", () => {
  const lexisHtml = read("lexis/index.html");
  const lexisApp = read("lexis/js/app.js");
  const contextHtml = read("context/index.html");
  const contextApp = read("context/js/app.js");
  assert.match(lexisHtml, /data-deck="words" aria-pressed="true"/);
  assert.match(lexisApp, /setAttribute\('aria-pressed',String\(active\)\)/);
  assert.match(contextHtml, /id="showTranslation"[^>]*aria-expanded="false"[^>]*aria-controls="readTranslation"/);
  assert.match(contextHtml, /id="listenStory"[^>]*aria-pressed="false"/);
  assert.match(contextApp, /setAttribute\("aria-expanded",String\(show\)\)/);
  assert.match(contextApp, /setAttribute\("aria-pressed","true"\)/);
  assert.match(contextApp, /setAttribute\("aria-pressed","false"\)/);
  assert.match(contextApp, /function stopStoryPlayback\(\)[^\n]*setAttribute\("aria-pressed","false"\)/);
});

test("Context reading actions use concise, equal-width English Listen and Translate labels", () => {
  const html = read("context/index.html");
  const app = read("context/js/app.js");
  const css = read("context/css/app.css");
  assert.match(html, /id="listenStory"[^>]*>Listen<\/button>/);
  assert.match(html, /id="showTranslation"[^>]*>Translate<\/button>/);
  assert.match(app, /button\.textContent="Stop"/);
  assert.match(app, /storySpeechButton\.textContent="Listen"/);
  assert.match(app, /textContent=show\?"Hide":"Translate"/);
  assert.match(css, /\.reading-controls\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.reading-controls button\{[\s\S]*?min-height:64px[\s\S]*?height:100%/);
});


test("Stage 7 Context answer feedback is announced to assistive technology", () => {
  const context = read("context/js/app.js");
  assert.match(context, /feedback\.setAttribute\("role","status"\)/);
  assert.match(context, /feedback\.setAttribute\("aria-live","polite"\)/);
  assert.match(context, /\$\("storyFeedback"\)\.setAttribute\("role","status"\)/);
  assert.match(context, /\$\("storyFeedback"\)\.setAttribute\("aria-live","polite"\)/);
});

test("Pathway lesson content keeps focus management and matching return controls",()=>{const app=read("pathway/js/app.js");assert.match(app,/data-pathway-return/);assert.match(app,/lesson-return bottom lesson-bottom-back/);assert.match(app,/lesson-return-code/);assert.doesNotMatch(app,/lesson-return bottom lesson-bottom-back[\s\S]*?lesson-return-code/);assert.doesNotMatch(app,/bottom-back-label/);assert.match(read("pathway/js/lesson-engine.js"), /id="lessonTitle" tabindex="-1"/);assert.match(app,/\$\("lessonTitle"\)\.focus\(\)/);});


test("Context announces each comprehension answer and identifies correct, wrong, and unanswered results", () => {
  const app = read("context/js/app.js");
  const css = read("context/css/app.css");
  assert.match(app, /feedback\.setAttribute\("role","status"\)/);
  assert.match(app, /feedback\.setAttribute\("aria-live","polite"\)/);
  assert.match(app, /feedback\.setAttribute\("aria-atomic","true"\)/);
  assert.match(app, /feedback\.setAttribute\("aria-label","Soru "\+\(i\+1\)\+" geri bildirimi"\)/);
  assert.match(app, /feedback\.textContent="Doğru\."/);
  assert.match(app, /feedback\.textContent="Yanlış\. Doğru yanıt: "\+q\.a\[q\.c\]/);
  assert.match(app, /feedback\.textContent="Yanıtlanmadı\. Doğru yanıt: "\+q\.a\[q\.c\]/);
  assert.match(css, /#storyQuestions \.feedback\.correct/);
  assert.match(css, /#storyQuestions \.feedback\.wrong/);
  assert.match(css, /#storyQuestions \.feedback\.unanswered/);
});


test("Context questions are story-specific, complete, and balanced", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES;
  assert.equal(stories.length, 110, "Context should contain 110 stories");
  assert.equal(stories.reduce((sum, story) => sum + story.questions.length, 0), 1100, "Context should contain 1,100 questions");
  const stems = new Set();
  const answerCounts = [0, 0, 0];
  for (const [storyIndex, story] of stories.entries()) {
    assert.ok(story.title && story.text && story.tr, "each story needs title, English text, and Turkish translation");
    assert.equal(story.questions.length, 10, story.title + " should have exactly 10 questions");
    for (const question of story.questions) {
      assert.ok(question.q && Array.isArray(question.a) && question.a.length === 3 && question.a.every(Boolean) && question.why);
      assert.ok(Number.isInteger(question.c) && question.c >= 0 && question.c <= 2);
      const stem = question.q.trim().toLowerCase().replace(/\s+/g, " ");
      assert.ok(!stems.has(stem), "duplicate Context question stem: " + question.q);
      stems.add(stem);
      answerCounts[question.c]++;
    }
  }
  assert.deepEqual(answerCounts.slice().sort((a, b) => a - b), [366, 367, 367]);
});

test("The Wrong Suitcase question key matches the story", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const story = window.A2_STORIES.find((item) => item.title === "The Wrong Suitcase");
  const question = story.questions.find((item) => item.q === "Who did he call?");
  assert.equal(question.a[question.c], "The airline's baggage service desk");
});


test("Pathway restores quiz answers and the latest incomplete or completed attempt", () => {
  const app = read("pathway/js/app.js");
  assert.match(app, /quizAnswers:\s*answerSnapshot/);
  assert.match(read("pathway/js/lesson-engine.js"), /Number\(answers\[index\]\) === optionIndex/);
  assert.match(app, /savedAttempt\.blank/);
  assert.match(app, /if\(progress\[l\.id\]\?\.completed\)/);
  assert.match(app, /if\(blank>0\)return;/);
  assert.match(app, /saved\.quizAnswers=answers;delete saved\.lastAttempt;progress\[activeLesson\]=saved;save\(\)/);
});

test("Context restores story answers and saves incomplete attempts without marking them complete", () => {
  const app = read("context/js/app.js");
  assert.match(app, /state\.storyDrafts\?\.\[state\.read\]\?\.\[i\]/);
  assert.match(app, /state\.storyDrafts\[state\.read\]\[i\]=j;.*save\(\)/);
  assert.match(app, /state\.storyAttempts\[state\.read\]=\{correct,answered:answeredCount,blank,total:questions\.length,wrong:wrong\.slice\(\),complete:blank===0/);
  assert.match(app, /const completed=state\.storyResults\?\.\[state\.read\]/);
  assert.match(app, /Kaydedilmiş sonuç:/);
  assert.match(app, /if\(blank>0\)return;/);
});

test("Stage 9 app assets and service worker cache versions are aligned", () => {
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("context/index.html"), /app\.js\?v=27/);
  const sw = read("sw.js");
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.match(sw, /context\/js\/app\.js\?v=27/);
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
});

test("Versioned application assets are served cache-first on repeat visits", () => {
  const sw = read("sw.js");
  const handler = sw.slice(sw.indexOf("if(isAppAsset)"), sw.indexOf("event.respondWith(", sw.indexOf("if(isAppAsset)") + 1));
  assert.match(sw, /if\(isAppAsset\)[\s\S]*?cache\.match\(event\.request\)[\s\S]*?if\(cached\)return cached/);
  assert.doesNotMatch(handler, /fetch\(event\.request\)\.then\(response=>/);
});



test("Lexis contains ain't in the primary word deck and supports apostrophe-free search", () => {
  const data = read("shared/data/language-data.js");
  const app = read("lexis/js/app.js");
  assert.match(data, /"front":"ain't"/);
  assert.match(data, /"ain't","can"/);
  assert.ok(app.includes("replace(/[’']/g,'')"), "search query and card text should ignore apostrophes");
});

test("Lexis displays each repeated word, phrase, and full sentence only once", () => {
  const source = read("lexis/js/app.js");
  const start = source.indexOf("function uniqueFrontRows(rows)");
  const end = source.indexOf("function visibleCards()", start);
  assert.ok(start >= 0 && end > start, "the duplicate-safe card selector should exist");
  const helper = source.slice(start, end);
  const context = { norm: (value) => String(value || "").trim().toLocaleLowerCase("en") };
  vm.runInNewContext(helper + "\nresult = uniqueFrontRows([{c:{front:\"I think so.\"},i:24},{c:{front:\"I THINK SO.\"},i:304},{c:{front:\"I agree.\"},i:305}]);", context);
  assert.deepEqual(Array.from(context.result, row => row.c.front), ["I think so.", "I agree."]);
  assert.match(source, /const uniqueRows=uniqueFrontRows\(matchedRows\)/, "word cards must deduplicate after relevance ranking");
  assert.match(source, /return uniqueFrontRows\(rows\)\.map\(x=>x\.i\)/, "phrase and sentence cards must use duplicate-safe selection");
});


test("all Lexis word cards have SUBTLEX priority, including previously omitted words", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const priority = window.WORD_DISPLAY_PRIORITY.map(word => String(word).toLowerCase());
  const rank = new Map(priority.map((word, index) => [word, index]));
  for (const card of window.DECKS.words) {
    if (Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US") assert.ok(rank.has(String(card.front).toLowerCase()), "Missing SUBTLEX priority: " + card.front);
  }
  const sunday = window.DECKS.words.find(card => card.front === "sunday");
  const parmesan = window.DECKS.words.find(card => card.front === "parmesan");
  assert.equal(sunday.frequencyCount, 2206);
  assert.equal(parmesan.frequencyCount, 57);
  assert.equal(sunday.frequencySource, "SUBTLEX-US");
  assert.equal(parmesan.frequencySource, "SUBTLEX-US");
  assert.ok(rank.get("sunday") < rank.get("parmesan"), "SUBTLEX-US count order must place Sunday before Parmesan");
});

test("Oxford 3000 batch 4 adds 25 verified complete cards in subtitle-frequency order", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const cards = lexicalWindow.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-04");
  assert.equal(cards.length, 25);
  const rank = new Map(lexicalWindow.WORD_DISPLAY_PRIORITY.map((word, index) => [String(word).toLowerCase(), index]));
  for (const card of cards) {
    assert.ok(card.oxford3000);
    assert.equal(card.source, "Oxford 3000 (American English)");
    assert.ok(card.meaning && card.example && card.translation && card.category && card.level && card.id);
    assert.ok(card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US");
    assert.ok(rank.has(String(card.front).toLowerCase()), "Missing frequency rank: " + card.front);
  }
  for (let i = 1; i < cards.length; i++) assert.ok(cards[i - 1].frequencyCount >= cards[i].frequencyCount);
  const normalized = lexicalWindow.WORD_DISPLAY_PRIORITY.map(word => String(word).toLowerCase());
  assert.equal(new Set(normalized).size, normalized.length);
});

test("Lexis frequency priority list contains no duplicate entries", () => {
  const data = read("shared/data/language-data.js");
  const marker = "window.WORD_DISPLAY_PRIORITY = ";
  const start = data.indexOf(marker);
  const end = data.indexOf("];", start) + 1;
  assert.ok(start >= 0 && end > start, "frequency priority list should exist");
  const priority = vm.runInNewContext(data.slice(start + marker.length, end));
  const normalized = priority.map((word) => String(word).trim().toLocaleLowerCase("en"));
  assert.equal(new Set(normalized).size, normalized.length);
});

test("Learning modules no longer render a clickable logo header", () => {
  for (const file of ["lexis/index.html", "context/index.html", "pathway/index.html"]) {
    assert.doesNotMatch(read(file), /lingua-module-header|module-center-home|module-brand-image/);
  }
});
test("Pathway removes per-topic speaking assignments and puts lesson-specific examples in the Reading transcript", () => {
  const app = read("pathway/js/app.js");
  assert.ok(!app.includes("Çevrendeki beş nesnenin tekil ve çoğul biçimini söyle."));
  assert.ok(!app.includes("6. Konuşma pratiği"));
  assert.match(app, /function buildFourSkillPractice\(l\)[\s\S]*?unit\.x/);
  assert.match(app, /candidates\.slice\(0,8\)/);
  assert.match(app, /data-skill-listen/);
  assert.match(app, /coaching\[0\]/);
  assert.match(app, /coaching\[1\]/);
});

 
test("Pathway time questions state the relevant a.m./p.m. context and have one precise answer", () => {
  const app = read("pathway/js/app.js");
  assert.ok(!app.includes("The library is open until six. What time does it close?"));
  assert.ok(app.includes("The library notice says, 'Open 8 a.m. to 6 p.m.' When does it close?"));
  assert.ok(app.includes('opts:["At 6 p.m.","At 8 a.m.","At 8 p.m."],a:0'));
  assert.ok(app.includes("Duyuruda kapanış saati açıkça 6 p.m. olarak verilmiştir."));
});

 
test("All Pathway and Context quiz items have unique options, valid answer keys, and rationales", () => {
  const pathway = read("pathway/js/app.js");
  const storiesSource = read("context/stories.js");
  const pathwayQuestions = [...pathway.matchAll(/\{(?:"q"|q):"([^"]*)",(?:"opts"|opts):\[((?:"[^"]*"(?:,)?)+)\],(?:"a"|a):(\d+),(?:"why"|why):"([^"]*)"\}/g)];
  const contextQuestions = [...storiesSource.matchAll(/"q":"([^"]*)","a":\[((?:"[^"]*"(?:,)?)+)\],"c":(\d+),"why":"([^"]*)"/g)];
  assert.ok(pathwayQuestions.length >= 590, "Pathway quiz and review bank should be fully scanned, including the five-question A2 lessons");
  assert.equal(contextQuestions.length, 1100, "all 1,100 Context questions should be scanned");
  for (const [source, questions] of [["Pathway", pathwayQuestions], ["Context", contextQuestions]]) {
    for (const match of questions) {
      const options = [...match[2].matchAll(/"([^"]*)"/g)].map(item => item[1].trim().toLocaleLowerCase("en"));
      const answerIndex = Number(match[3]);
      assert.equal(new Set(options).size, options.length, source + " has duplicate answer options: " + match[1]);
      assert.ok(answerIndex >= 0 && answerIndex < options.length, source + " has an invalid answer key: " + match[1]);
      assert.ok(match[4].trim(), source + " has no answer rationale: " + match[1]);
    }
  }
});

test("Explicit a.m./p.m. details are preserved in Pathway time-question answers", () => {
  const app = read("pathway/js/app.js");
  assert.ok(app.includes('The library notice says, \'Open 8 a.m. to 6 p.m.\' When does it close?'));
  assert.ok(app.includes('opts:["At 6 p.m.","At 8 a.m.","At 8 p.m."],a:0'));
  assert.ok(app.includes("The store is open until 9 p.m."));
});

test("Every Pathway lesson provides a retake control after passing and resets only quiz progress", () => {
  const source = read("pathway/js/app.js");
  assert.match(read("pathway/js/lesson-engine.js"), /id="checkQuiz">Testi değerlendir/);
  assert.match(read("pathway/js/lesson-engine.js"), /id="resetQuiz" hidden>Yenile/);
  assert.match(source, /if\(progress\[l\.id\]\?\.completed\)[\s\S]*?\$\("resetQuiz"\)\.hidden=false/);
  const resetStart = source.indexOf('$("resetQuiz").onclick=()=>{');
  const resetEnd = source.indexOf('renderCourses();', resetStart);
  assert.ok(resetStart >= 0 && resetEnd > resetStart, "reset handler should clear the completed quiz");
  const reset = source.slice(resetStart, resetEnd);
  for (const field of ["quizAnswers", "lastAttempt", "score", "knowledgeScore", "completed"]) {
    assert.ok(reset.includes('delete saved.' + field), "reset should clear " + field);
  }
  assert.match(reset, /button\.disabled=false/);
  assert.match(reset, /button\.classList\.remove\("selected"\)/);
  assert.match(reset, /\$\("checkQuiz"\)\.textContent="Testi değerlendir"/);
  assert.match(reset, /\$\("resetQuiz"\)\.hidden=true/);
  assert.match(source, /\$\("resetQuiz"\)\.onclick/);
});


test("A1 and A2 explanations use clear, topic-specific teaching sections", () => {
  const source = read("pathway/js/app.js");
  const start = source.indexOf("function buildStandardLessonPanels(");
  const end = source.indexOf("function buildB1B2LessonContent(l){", start);
  assert.ok(start >= 0 && end > start);
  const sandbox = {
    window: {},
    PATHWAY_LESSON_WINDOWS: ["Konu Anlatımı", "Örnekler", "Ders Sonu Testi"],
    topicDetails: {},
    topicCoaching: {},
    a1WelcomeLessonContent: {
      explanation: "<p>İlk kez tanışırken <i>Nice to meet you</i> ve <i>I'm from</i> ifadelerini kullanırsın.</p>",
      examples: [["Nice to meet you.", "Tanıştığıma memnun oldum."]]
    }
  };
  const code = source.slice(start, end) +
    "\nglobalThis.renderA1A2 = buildA1LessonContent;\nglobalThis.renderA1Greeting = buildA1Lesson01Content;";
  vm.runInNewContext(read("pathway/js/lesson-engine.js"), sandbox, { timeout: 3000 });
  vm.runInNewContext(code, sandbox, { timeout: 5000 });
  const a1 = sandbox.renderA1A2({
    id: "a1-fixture", level: "A1", title: "Temel yapılar",
    topics: ["Be fiilinin olumlu biçimleri", "Günlük rutinler"],
    units: [
      { topic: "Be fiilinin olumlu biçimleri", e: "Be fiili kimlik ve durum anlatır. I'm from Ankara kalıbını kullanırsın.", f: "I am / he is / they are", c: "Be fiili ana fiil olarak çalışır.", m: "I from Ankara yanlıştır." },
      { topic: "Günlük rutinler", e: "Present Simple alışkanlıkları anlatır. usually ve often sıklık bildirir.", f: "subject + V1", c: "Rutin ile geçici durumu ayır.", m: "He work yanlıştır." }
    ]
  });
  assert.ok(a1.includes("fiili kimlik ve durum anlatır"));
  assert.ok(a1.includes("alışkanlıkları anlatır"));
  assert.equal((a1.match(/class="lesson-topic-explanation"/g) || []).length, 1);
  assert.doesNotMatch(a1, /<h4>Be fiilinin olumlu biçimleri<\/h4>/);
  assert.doesNotMatch(a1, /<h4>Günlük rutinler<\/h4>/);
  assert.ok(a1.includes('class="formula lesson-formula-line"'));
  assert.ok(a1.includes("<h5>Be fiilinin olumlu biçimleri</h5>"));
  assert.ok(a1.includes('class="lesson-common-error"'));
  assert.ok(a1.includes('class="teaching-term">Be</strong>'));
  assert.ok(a1.includes('class="teaching-term">Present Simple</strong>'));
  assert.ok(a1.includes('class="teaching-term">usually</strong>'));

  const a2 = sandbox.renderA1A2({
    id: "a2-fixture", level: "A2", title: "Present Simple: günlük kullanım",
    topics: ["Present Simple: günlük kullanım ve sıklık"],
    units: [{ e: "Present Simple alışkanlıkları ve genel gerçekleri anlatır. usually ve hardly ever sıklığı açıklar.", f: "subject + V1; do/does + subject + V1?", c: "Present Progressive geçici durumu anlatır.", m: "He don't work yanlıştır.", x: [["I usually take the train.", "Genellikle trene binerim."]] }]
  });
  assert.equal((a2.match(/class="lesson-topic-explanation"/g) || []).length, 1);
  assert.ok(a2.includes("alışkanlıkları ve genel gerçekleri anlatır"));
  assert.doesNotMatch(a2, /<h4>Present Simple: günlük kullanım ve sıklık/);
  assert.ok(a2.includes('class="teaching-term">Present Simple</strong>'));
  assert.ok(a2.includes('class="teaching-term">hardly ever</strong>'));
  assert.ok(a2.includes("I usually take the train."));
  assert.ok(a2.includes("Genellikle trene binerim."));

  const sentence = sandbox.renderA1Greeting({
    id: "a1-01", level: "A1", title: "Cümle Kurma Temelleri",
    topics: ["İngilizcede temel cümle sırası"],
    units: [{ topic: "İngilizcede temel cümle sırası", e: "İngilizcede olumlu cümlede önce özne, sonra fiil, ardından varsa nesne gelir. I drink coffee doğal cümle sırasıdır.", f: "Subject + Verb + Object", c: "Her cümlede nesne bulunması gerekmez.", m: "I coffee drink yanlıştır; I drink coffee denir." }],
    examples: [["I drink coffee.", "Ben kahve içerim."], ["We watch movies.", "Film izleriz."], ["She works here.", "O burada çalışır."], ["They live in London.", "Londra'da yaşarlar."]],
    quiz: []
  });
  assert.ok(sentence.includes("Subject + Verb + Object"));
  assert.ok(sentence.includes("I drink coffee."));
  assert.equal((sentence.match(/lesson-explanation-window/g) || []).length, 1);
  assert.equal((sentence.match(/lesson-examples-window/g) || []).length, 1);
  assert.match(sentence, /sentence-example/);
});


test("A1 lessons retain explanation and bilingual examples without repeated Q&A", () => {
  const source = read("pathway/js/app.js");
  assert.ok(source.includes("function buildA1LessonContent(l){"));
  const naturalHelperStart = source.indexOf("function buildNaturalLessonExplanation(");
  const naturalHelperEnd = source.indexOf("\nfunction buildA1LessonContent(", naturalHelperStart);
  const naturalHelper = source.slice(naturalHelperStart, naturalHelperEnd);
  assert.ok(read("pathway/js/lesson-engine.js").includes("const teaching=String(unit.e||detail[0]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const formula=String(unit.f||detail[1]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const context=String(unit.c||note[0]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const examples=welcomeContent.examples"));
  assert.doesNotMatch(naturalHelper, /lesson-example|<strong>Örnekler<\/strong>/);
  assert.ok(source.includes('lang="en-US"'));
  assert.ok(source.includes('lang="tr"'));
  assert.doesNotMatch(naturalHelper, /Bu yapıda cümle şu sırayla kurulur|Cümle yapısı|Kullanım bağlamı|Sık yapılan hata/);
  assert.doesNotMatch(naturalHelper, /Cümle yapısı:|Bu yapıyı kullanırken şu ayrımı kaçırma/);
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("Ders sonu testi"));
  assert.ok(!source.includes("Soru-cevap çalışması"));
  assert.ok(!source.includes("lesson-qa-practice"));
  assert.ok(!source.includes("buildA1QuestionAnswerPractice"));
  assert.ok(!source.includes("buildA1Lesson01QA"));
  assert.ok(!source.includes("conversationQA"));
  const open = source.slice(source.indexOf("function openLesson(id){"));
  assert.ok(!open.includes("qaPracticeHtml"));
  assert.ok(open.includes("buildA1LessonContent(l)"));
  assert.ok(source.includes('if(Object.keys(a1SystematicCourse).length!==20)'));
  assert.ok(source.includes('if(checks.length<6)'));
});


test("Lesson subgroups render as separate inner windows and dialogue audio omits speaker labels", () => {
  const source = read("pathway/js/app.js");
  const dialogueStart = source.indexOf("const dialogueHtml=dialogues.length");
  const dialogueEnd = source.indexOf("function getPathwayPhraseMeaning", dialogueStart);
  const dialogue = source.slice(dialogueStart, dialogueEnd);
  assert.ok(dialogue.includes("inner-study-window"), "each model dialogue should be an inner window");
  assert.ok(source.includes("const dialogueSpeechText=value=>"), "speaker labels should be stripped from spoken audio");
  assert.ok(dialogue.includes("dialogueSpeechText(t[0])"), "audio button should receive only the cleaned utterance");
  const phraseStart = source.indexOf("const phraseBankHtml=");
  const phraseEnd = source.indexOf("const topicButtons=", phraseStart);
  const phrases = source.slice(phraseStart, phraseEnd);
  assert.ok(phrases.includes('p[2]&&String(p[2]).trim()&&p[2]!=="undefined"'), "missing phrase context must not render as undefined");
  const topicStart = source.indexOf('$("lessonTopicContent").innerHTML=', source.indexOf("function openLesson"));
  const topicEnd = source.indexOf("\n } showTopic(0);", topicStart);
  const topic = source.slice(topicStart, topicEnd);
  for (const required of ["topic-inner-window", "topic-subwindow", "inner-study-window", "KONU ODAĞI", "Cümle yapısı", "Kullanım bağlamı", "Sık yapılan hata"]) {
    assert.ok(topic.includes(required), "topic subgroup should render in a separate inner window: " + required);
  }
});

test("PATHWAY lesson rendering omits the removed extra skill sections", () => {
  const source = read("pathway/js/app.js");
  const open = source.slice(source.indexOf("function openLesson(id){"));
  assert.ok(!open.includes("qaPracticeHtml"), "A1/A2 must not render a Q&A stage");
  assert.ok(!open.includes("phraseBankHtml+dialogueHtml+listeningHtml+fourSkillHtml"), "removed sections must not appear between the four agreed stages");
  assert.ok(!open.includes("listeningHtml+fourSkillHtml"), "no listening or four-skill panel may be rendered");
  assert.ok(source.includes("function buildA1LessonContent(l){"), "A1 explanation and examples remain");
  assert.ok(!source.includes("function buildA1QuestionAnswerPractice(l){"), "A1/A2 Q&A renderer is removed");
  assert.ok(source.includes("function checkQuiz(l){"), "the end-of-lesson test remains functional");
});


test("A1-10 professions are added to the shared Lexis vocabulary", () => {
  const lexical = read("shared/data/language-data.js");
  for (const word of ["nurse", "engineer", "student", "teacher"]) {
    assert.ok(lexical.includes('"front":"' + word + '"'), word + " should be available in the central Lexis word bank");
  }
});


test("A1 and A2 omit the repeated question-and-answer stage", () => {
  const source = read("pathway/js/app.js");
  assert.doesNotMatch(source, /Soru-cevap çalışması|lesson-qa-practice|data-qa-reveal|conversationQA/);
  assert.doesNotMatch(source, /buildA1QuestionAnswerPractice|buildA1Lesson01QA/);
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  assert.match(read("pathway/js/lesson-engine.js"), /Ders sonu testi/);
});


test("A1-1 sentence structure is active with explanation, bilingual examples and final test", () => {
  const app = read("pathway/js/app.js");
  const lessonData = read("pathway/js/lesson-data.js");
  assert.ok(lessonData.includes('const a1TeachingOrder=["a1-01"]'));
  assert.ok(app.includes('const levelOrder=["A1","A2","B1","B2"]'));
  assert.ok(lessonData.includes('"title":"Cümle Kurma Temelleri"'));
  for (const topic of ["İngilizcede temel cümle sırası", "Özneler (Subject)", "Fiiller (Verb) ve nesneler (Object)", "Olumlu, olumsuz ve soru cümleleri", "He / She / It ile fiil uyumu"]) {
    assert.ok(lessonData.includes(topic), "A1-1 is missing " + topic);
  }
  assert.ok(lessonData.includes("I drink coffee.") && lessonData.includes("She works here."));
  assert.ok(lessonData.includes('"quiz":['), "A1-1 formative test must be populated");
});
test("A2 PATHWAY contains exactly 22 A2-only lessons in the agreed three-stage format", () => {
  const source = read("pathway/js/app.js");
  const dataStart = source.indexOf("const a2CoreLessons=") + "const a2CoreLessons=".length;
  const dataEnd = source.indexOf("];", dataStart) + 1;
  assert.ok(dataStart >= "const a2Lessons=".length && dataEnd > dataStart, "the curated A2 lesson data should be present");
  const lessons = JSON.parse(source.slice(dataStart, dataEnd));
  assert.equal(lessons.length, 22, "A2 should contain only the 22 approved A2 topics");
  assert.ok(lessons.every((lesson) => lesson.level === "A2"), "every curated lesson must be A2");
  assert.ok(lessons.every((lesson) => lesson.category === "grammar"), "the curated list must not contain higher-level add-on topics");
  assert.ok(!source.includes("lesson.quiz.push"), "A2 assessments must not append generic cross-topic questions");
  for (const lesson of lessons) {
    const isPastContinuous = lesson.id === "a2-core-05";
    assert.equal(lesson.units.length, isPastContinuous ? 5 : 1, lesson.title + " should have the approved number of topic-specific explanation units");
    assert.ok(lesson.units.every(unit => unit.e && unit.f && unit.c && unit.m));
    assert.ok(lesson.units.every(unit => !("t" in unit)), lesson.title + " must not add a separate Q&A task");
    assert.ok(lesson.units.every(unit => unit.x.length >= (isPastContinuous ? 3 : 4)), lesson.title + " should have bilingual examples in every explanation unit");
    assert.equal(lesson.quiz.length, 5, lesson.title + " should keep five focused core questions");
    assert.equal(lesson.review.length, 10, lesson.title + " must add ten lesson-specific review questions");
    assert.equal(lesson.quiz.length + lesson.review.length, 15, lesson.title + " must provide fifteen questions in the displayed test");
    for (const question of [...lesson.quiz, ...lesson.review]) {
      assert.ok(question.a >= 0 && question.a < question.opts.length);
      assert.equal(new Set(question.opts).size, question.opts.length, "answer choices must be distinct");
      assert.ok(question.why);
    }
  }
  assert.ok(source.includes('const isStandardLevel=isPathwayStandardLevel(l.level);'), "A2 should use the shared A1-B2 lesson window rule");
  assert.ok(!source.includes("buildA1QuestionAnswerPractice"), "A2 should not include a repeated Q&A stage");
  assert.ok(!source.includes("Soru-cevap çalışması"), "A2 should not include a Q&A heading");
  assert.ok(source.includes('if(l.level==="A1"||l.level==="A2")'), "A2 should render the same explanation and example windows");
});


test("A2 explanations, formulas, and bilingual examples cover the structures assessed", () => {
  const source = read("pathway/js/app.js");
  assert.ok(source.includes("Time clause: when/before/after/until/as soon as + Present Simple; main clause: will + V1 or imperative"));
  assert.ok(source.includes("Present Perfect yapısında have/has been able to + V1 kullanılır."));
  assert.ok(source.includes("have/has been able to + V1; will be able to + V1"));
  assert.ok(source.includes("If + Present Simple, will/can/may + V1"));
  assert.ok(source.includes("How many bags are you taking?"));
  assert.ok(source.includes("There is a little milk left in the fridge."));
  assert.ok(source.includes("I need to renew my passport."));
  assert.ok(source.includes("Can I use your phone?"));
});



test("A2 frequency expression hardly ever is available in Lexis daily patterns", () => {
  const data = read("shared/data/language-data.js");
  assert.ok(data.includes('"front":"hardly ever"'));
  assert.ok(data.includes("She hardly ever eats out during the week."));
  assert.ok(data.includes("Neredeyse hiç; çok seyrek."));
});


test("A1 lesson examples avoid unnecessary exact repetition across lessons", () => {
  const source = read("pathway/js/app.js");
  const start = source.indexOf('"a1-16":{');
  const end = source.indexOf('"a1-13":{', start);
  const lesson = source.slice(start, end);
  assert.ok(!lesson.includes('"Where are you from?"'));
  assert.ok(lesson.includes('"Where is the bus stop?"'));
});

test("PATHWAY lesson view omits the short application panel while preserving examples and the end-of-lesson test", () => {
  const source = read("pathway/js/app.js");
  assert.doesNotMatch(source, /function buildLessonPracticeHtml|lesson-practice-block|Kısa uygulama/);
  assert.doesNotMatch(source, /buildLessonPracticeHtml\s*\(/);
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  assert.ok(source.includes('buildStandardLessonPanels') && source.includes('PATHWAY_LESSON_WINDOWS[1]'));
  assert.ok(source.includes('PATHWAY_LESSON_WINDOWS[2]'));
  assert.ok(read("pathway/js/lesson-engine.js").includes('id="quizQuestions"'));
});


test("A1/A2 lessons use the three agreed windows and let learners reveal Turkish translations", () => {
  const source = read("pathway/js/app.js");
  const css = read("pathway/css/app.css");
  assert.ok(source.includes("function buildStandardLessonPanels(") && source.includes("PATHWAY_LESSON_WINDOWS[0]"));
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  assert.ok(source.includes('buildStandardLessonPanels') && source.includes('PATHWAY_LESSON_WINDOWS[1]'));
  const firstPaneRender = source.indexOf("} showTopic(0);");
  const titleFocus = source.indexOf('if($("lessonTitle"))$("lessonTitle").focus();');
  assert.ok(firstPaneRender >= 0 && titleFocus > firstPaneRender, "lesson title focus must happen only after A1/A2 explanation and example panes are inserted");
  assert.ok(source.includes('data-translation-toggle'));
  assert.ok(source.includes('Türkçeyi göster'));
  assert.ok(source.includes('Türkçeyi gizle'));
  assert.ok(source.includes('translation.hidden=!translation.hidden'));
  assert.ok(css.includes('.sentence-translation-row'));
  assert.ok(css.includes('.translation-toggle'));
  assert.ok(source.includes('PATHWAY_LESSON_WINDOWS[2]'));
  assert.ok(read("pathway/js/lesson-engine.js").includes('id="quizQuestions"'));
  assert.ok(read("pathway/js/lesson-engine.js").includes('id="checkQuiz"'));
});


test("A1/A2 lessons show the actual lesson title inside the first independent window and keep exactly three sibling stages", () => {
  const source = read("pathway/js/app.js");
  const css = read("pathway/css/app.css");
  assert.ok(source.includes('function buildStandardLessonPanels') && source.includes('PATHWAY_LESSON_WINDOWS[0]'));
  assert.ok(!source.includes('<b>Bu dersin sonunda:</b>'));
  assert.ok(!source.includes('<h2 id="lessonTitle"'));
  assert.ok(read("pathway/js/lesson-engine.js").includes('<section class="quiz inner-study-window" aria-label="Ders sonu testi"><h3>'));
  assert.ok(css.includes(".lesson-explanation-window,.lesson-examples-window,.quiz{") && css.includes("border:1px solid"));
  assert.doesNotMatch(css, /\.lesson-practice-block/);
});


test("Context vocabulary entries missing from the story fallback now have grounded bilingual examples", () => {
  const dataWindow = {};
  const storyWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: dataWindow }, { timeout: 5000 });
  vm.runInNewContext(read("context/stories.js"), { window: storyWindow }, { timeout: 5000 });
  const expected = {
    subway: "I'm looking for the nearest subway station.",
    yogurt: "We have yogurt, cheese and cooked vegetables.",
    recognize: "An elderly woman opened the door and immediately recognized the coat."
  };
  for (const [front, sentence] of Object.entries(expected)) {
    const card = dataWindow.CONTEXT_VOCABULARY.find(item => item.front === front);
    assert.ok(card, "Missing Context vocabulary card: " + front);
    assert.equal(card.example, sentence, "Context example must match a source story: " + front);
    assert.ok(card.translation, "Missing Turkish translation: " + front);
    assert.ok(storyWindow.A2_STORIES.some(story => story.text.includes(sentence)), "Example must be grounded in a Context story: " + front);
  }
});

test("Lexis part-of-speech hints use American spelling for favorite", () => {
  const source = read("lexis/js/app.js");
  assert.match(source, /US spelling: favorite/);
  assert.doesNotMatch(source, /"favourite"/);
});

test("Lexis Turkish meaning matches outrank incidental example translations", () => {
  const source = read("lexis/js/app.js");
  assert.match(source, /const meaningMatches=rows\\.filter\\(row=>searchTextMatches\\(String\\(row\\.c\\.meaning\\|\\|''\\),q,false\\)\\)/);
  assert.match(source, /if\\(meaningMatches\\.length\\)return meaningMatches/);
  assert.match(source, /return rows\\.filter\\(row=>searchTextMatches\\(\\[row\\.c\\.example,row\\.c\\.translation\\]\\.filter\\(Boolean\\)\\.join\\(' '\\),q,false\\)\\)/);
});

test("Lexis word search preserves automatic SUBTLEX-US frequency order", () => {
  const source = read("lexis/js/app.js");
  assert.match(source, /const rows=base\.map\(\(c,i\)=>\(\{c,i\}\)\)\.filter\(x=>/);
  assert.match(source, /const uniqueRows=uniqueFrontRows\(matchedRows\)/);
  assert.match(source, /uniqueRows\.sort\(\(a,b\)=>/);
  assert.doesNotMatch(source, /wordSortFilter|wordSort\.value|categoryFilter|wordGroupFilter|verbSubgroupFilter/);
});

test("Context paired reading controls have equal responsive hit targets", () => {
  const css = read("context/css/app.css");
  const html = read("context/index.html");
  assert.match(css, /\.reading-controls\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.reading-controls button\{[\s\S]*?align-items:center[\s\S]*?justify-content:center[\s\S]*?min-height:64px[\s\S]*?height:100%/);
  assert.match(css, /@media\(max-width:700px\)[\s\S]*?min-height:38px/);
  assert.match(html, /css\/app\.css\?v=\d+/);
});


test("Pathway course and lesson views render both return controls",()=>{const app=read("pathway/js/app.js");assert.match(app,/function openLesson\(id\)/);assert.match(app,/data-pathway-return/);assert.match(app,/lesson-bottom-back/);});
test("Oxford 3000 expansion adds 225 complete bilingual cards and frequency-ranked priority", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const cards = lexicalWindow.DECKS.words.filter(card => String(card.expansionBatch).startsWith("2026-12-08"));
  assert.equal(cards.length, 250, "the five curated Oxford batches should contain 225 cards");
  assert.equal(cards.filter(card => card.expansionBatch === "2026-12-08-03").length, 50, "the third curated Oxford batch should contain 50 cards");
  assert.equal(cards.filter(card => card.expansionBatch === "2026-12-08-04").length, 25, "the fourth curated Oxford batch should contain 25 cards");
  assert.equal(cards.filter(card => card.expansionBatch === "2026-12-08-05").length, 50, "the fifth curated Oxford batch should contain 50 cards");
  for (const card of cards) {
    assert.ok(card.oxford3000, card.front + " should be marked as Oxford 3000");
    assert.ok(["A1", "A2", "B1", "B2"].includes(card.level), card.front + " should have an Oxford CEFR level");
    assert.ok(card.meaning && card.example && card.translation, card.front + " should have complete bilingual learning content");
    assert.ok(card.category, card.front + " should have a part-of-speech category");
    assert.ok(card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US", card.front + " should have subtitle frequency provenance");
  }
  const priority = lexicalWindow.WORD_DISPLAY_PRIORITY;
  const rank = new Map(priority.map((word, index) => [String(word).toLowerCase(), index]));
  const frequencySorted = [...cards].sort((a, b) => b.frequencyCount - a.frequencyCount);
  for (let i = 1; i < frequencySorted.length; i++) {
    assert.ok(rank.get(frequencySorted[i - 1].front.toLowerCase()) < rank.get(frequencySorted[i].front.toLowerCase()),
      "Oxford cards should retain descending SUBTLEX-US priority");
  }
  const normalizedFronts = lexicalWindow.DECKS.words.map(card => String(card.front).toLowerCase().trim().replace(/\s+/g, " "));
  assert.equal(new Set(normalizedFronts).size, normalizedFronts.length, "the Lexis word deck must not contain duplicate fronts");
  assert.ok(!cards.some(card => ["favourite", "colour", "centre", "neighbour", "programme"].includes(card.front.toLowerCase())),
    "American-English cards must not introduce British-only spellings");
});


test("Context story grammar focus labels match the structures actually used", () => {
  const storyWindow = {};
  vm.runInNewContext(read("context/stories.js"), { window: storyWindow }, { timeout: 10000 });
  const stories = storyWindow.A2_STORIES;
  const expected = {
    76: "Past Continuous and Simple Past · background and main events",
    78: "Past Perfect · earlier experiences before a past meeting",
    82: "Past Simple · asking for and following directions",
    83: "Past Simple · welcoming new neighbors and community",
    84: "Past Simple and Past Perfect · writing a balanced review",
    89: "Past Perfect and Past Simple · long-term goals and progress",
    92: "Past Simple · advice, practice and progress",
    94: "Would for future consequences · weighing a job offer",
    90: "Past Simple and Past Perfect · hotel reservation problem solving",
    98: "Could / might for polite possibility · negotiating options",
    99: "Past Perfect · comparing past experiences and superlatives",
    100: "Past Simple and future-in-the-past · hopes and plans"
  };
  for (const [number, focus] of Object.entries(expected)) {
    assert.equal(stories[Number(number) - 1].focus, focus, "Incorrect grammar focus in Context story " + number);
  }
});

test("Context Turkish translations preserve the intended meaning in reviewed passages", () => {
  const storyWindow = {};
  vm.runInNewContext(read("context/stories.js"), { window: storyWindow }, { timeout: 10000 });
  const stories = storyWindow.A2_STORIES;
  assert.ok(stories[3].tr.includes("yola çıkamayacak kadar kötü hissediyordu"));
  assert.ok(stories[4].tr.includes("Palto üzerine tam oturdu"));
  assert.ok(stories[10].tr.includes("dairenin boş olduğu konusunda hep ısrar etmişti"));
  assert.ok(stories[11].tr.includes("büyükannesinin kendisinin yer aldığı tek fotoğrafı"));
});


test("Oxford 3000 batch 5 adds 50 complete American-English cards in SUBTLEX-US order", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const cards = window.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-05");
  assert.equal(cards.length, 50);
  const expected = ["arm","tree","foot","south","hat","north","awful","sad","roll","beginning","grand","upon","twice","whose","chicken","spot","reading","detective","glass","type","west","wine","rid","arms","arrest","neck","wind","within","impossible","bunch","pants","clock","tea","fellow","lay","hole","guard","bear","wild","beach","leg","worst","shooting","suddenly","writing","river","burn","aunt","queen","innocent"];
  assert.deepEqual(Array.from(cards, card => card.front), expected);
  for (const card of cards) {
    assert.equal(card.source, "Oxford 3000 (American English)");
    assert.equal(card.oxford3000, true);
    assert.ok(card.meaning && card.example && card.translation && card.category && card.level && card.id);
    assert.ok(card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US");
  }
  const rank = new Map(window.WORD_DISPLAY_PRIORITY.map((word, index) => [String(word).toLowerCase(), index]));
  const ordered = [...cards].sort((a,b) => b.frequencyCount-a.frequencyCount || a.front.localeCompare(b.front,"en"));
  for (let i=1;i<ordered.length;i++) assert.ok(rank.get(ordered[i-1].front)<rank.get(ordered[i].front));
  const fronts = window.DECKS.words.map(card => String(card.front).toLowerCase().trim().replace(/\s+/g," "));
  assert.equal(new Set(fronts).size, fronts.length);
  assert.equal(cards.find(card => card.front === "fellow").category, "adjective");
  assert.equal(cards.find(card => card.front === "type").level, "A1");
  assert.equal(cards.find(card => card.front === "upon").level, "B2");
  assert.equal(cards.find(card => card.front === "spot").level, "B1");
  assert.equal(cards.find(card => card.front === "type").level, "A1");
  assert.equal(cards.find(card => card.front === "within").level, "B2");
  assert.equal(cards.find(card => card.front === "whose").category, "other");
  assert.equal(cards.find(card => card.front === "fellow").category, "adjective");
  assert.equal(cards.find(card => card.front === "pants").level, "A1");
  assert.match(cards.find(card => card.front === "bear").example, /bear in the woods/);
  const article = window.DECKS.words.find(card => card.front === "a");
  assert.equal(article.id, "lingua-words-1kp5uex");
  assert.match(article.meaning, /a ve an/);
  assert.match(article.example, /an umbrella/);
});


test("Oxford 3000 batch 6 adds 25 complete American-English cards in SUBTLEX-US order", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const cards = window.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-06");
  const expected = ["dancing","closed","bomb","note","shop","band","magic","copy","warm","pregnant","treat","everywhere","van","cup","taste","hardly","beg","duty","tight","bottle","flying","united","moon","hero","asleep"];
  assert.deepEqual(Array.from(cards, card => card.front), expected);
  assert.equal(cards.length, 25);
  for (const card of cards) {
    assert.equal(card.source, "Oxford 3000 (American English)");
    assert.equal(card.oxford3000, true);
    assert.ok(card.meaning && card.example && card.translation && card.category && card.level && card.id);
    assert.ok(card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US");
  }
  const rank = new Map(window.WORD_DISPLAY_PRIORITY.map((word, index) => [String(word).toLowerCase(), index]));
  const ordered = [...cards].sort((a,b) => b.frequencyCount-a.frequencyCount || a.front.localeCompare(b.front,"en"));
  for (let i=1;i<ordered.length;i++) assert.ok(rank.get(ordered[i-1].front)<rank.get(ordered[i].front));
  const fronts = window.DECKS.words.map(card => String(card.front).toLowerCase().trim().replace(/\s+/g," "));
  assert.equal(new Set(fronts).size, fronts.length);
});


test("Oxford batch 6 CEFR levels and American-English senses are accurate", () => {
  const window = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window }, { timeout: 10000 });
  const cards = new Map(window.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-06").map(card => [card.front, card]));
  assert.equal(cards.get("note").level, "A1");
  assert.equal(cards.get("note").category, "noun");
  assert.equal(cards.get("warm").level, "A1");
  assert.equal(cards.get("warm").category, "adjective");
  assert.equal(cards.get("treat").level, "B2");
  assert.equal(cards.get("treat").category, "verb");
  assert.equal(cards.get("van").level, "B2");
  assert.equal(cards.get("van").category, "noun");
  assert.equal(cards.get("tight").level, "B2");
  assert.equal(cards.get("tight").category, "adjective");
  assert.equal(cards.get("shop").level, "A1");
  assert.equal(cards.get("shop").category, "noun");
  assert.match(cards.get("shop").example, /coffee shop/);
});


test("Module pages do not load the former shared logo header stylesheet", () => {
  for (const file of ["pathway/index.html", "lexis/index.html", "context/index.html"]) {
    assert.doesNotMatch(read(file), /module-header\.css/);
  }
});
test("Lexis shared word data preserves strict integrity and exposes legacy metadata debt", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const words = lexicalWindow.DECKS.words;
  const allowedLevels = new Set(["A1", "A2", "B1", "B2"]);
  const allowedCategories = new Set(["noun", "verb", "adjective", "adverb", "preposition", "other", "phrasal"]);
  const normalized = (value) => String(value || "").trim().toLocaleLowerCase("en").replace(/\s+/g, " ");

  assert.ok(words.length >= 1633, "word additions must never silently shrink the shared Lexis deck");
  assert.equal(new Set(words.map(card => normalized(card.front))).size, words.length,
    "word fronts must remain unique after whitespace/case normalization");
  assert.equal(new Set(words.map(card => card.id)).size, words.length,
    "every word card must have a unique stable ID");

  for (const card of words) {
    assert.ok(card.front && card.meaning && card.example && card.translation,
      "every card needs an English headword, Turkish meaning, natural example and accurate translation: " + card.front);
    if (card.level) assert.ok(allowedLevels.has(card.level), "invalid CEFR label on " + card.front + ": " + card.level);
    if (card.category) assert.ok(allowedCategories.has(card.category), "invalid part-of-speech category on " + card.front + ": " + card.category);
    if (card.frequencyCount != null) {
      assert.ok(Number.isFinite(card.frequencyCount) && card.frequencyCount > 0, "invalid SUBTLEX count on " + card.front);
      assert.equal(card.frequencySource, "SUBTLEX-US", "frequency provenance must be explicit on " + card.front);
    }
    if (card.oxford3000 === true) {
      assert.equal(card.source, "Oxford 3000 (American English)", "Oxford source must be explicit on " + card.front);
      assert.ok(allowedLevels.has(card.level), "Oxford word needs a verified CEFR level: " + card.front);
      assert.ok(allowedCategories.has(card.category), "Oxford word needs a part-of-speech category: " + card.front);
      assert.ok(Number.isFinite(card.frequencyCount) && card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US",
        "Oxford word needs traceable subtitle frequency: " + card.front);
    }
    if (card.expansionBatch) {
      assert.equal(card.oxford3000, true, "Oxford expansion batches may only contain verified Oxford words");
      assert.equal(card.source, "Oxford 3000 (American English)");
      assert.ok(allowedLevels.has(card.level) && allowedCategories.has(card.category));
      assert.ok(Number.isFinite(card.frequencyCount) && card.frequencyCount > 0 && card.frequencySource === "SUBTLEX-US");
    }
  }

  const missingLevel = words.filter(card => !card.level).length;
  const missingCategory = words.filter(card => !card.category).length;
  const missingFrequency = words.filter(card => !Number.isFinite(card.frequencyCount) || card.frequencySource !== "SUBTLEX-US").length;
  const missingSource = words.filter(card => !card.source).length;
  assert.ok(missingLevel <= 1377, "legacy CEFR metadata debt must not grow");
  assert.ok(missingCategory <= 1100, "legacy part-of-speech metadata debt must not grow");
  assert.ok(missingFrequency <= 10, "unverified supplemental vocabulary may remain unranked; frequency metadata debt must not grow beyond the reviewed baseline");
  assert.ok(missingSource <= 1382, "legacy source metadata debt must not grow");
});

test("all new Oxford expansion batches are fully classified, sourced and frequency-ranked", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const words = lexicalWindow.DECKS.words;
  const priority = lexicalWindow.WORD_DISPLAY_PRIORITY.map(word => String(word).trim().toLocaleLowerCase("en"));
  assert.equal(new Set(priority).size, priority.length, "frequency priority entries must be unique");
  const rank = new Map(priority.map((word, index) => [word, index]));
  const batches = new Map();
  for (const card of words.filter(item => item.expansionBatch)) {
    const batch = batches.get(card.expansionBatch) || [];
    batch.push(card);
    batches.set(card.expansionBatch, batch);
    assert.ok(rank.has(String(card.front).toLocaleLowerCase("en")), "new Oxford card missing from display priority: " + card.front);
  }
  assert.ok(batches.size >= 6, "existing Oxford expansion history must be preserved");
  for (const [batchName, cards] of batches) {
    assert.ok(cards.length > 0, "empty Oxford batch: " + batchName);
    for (let i = 1; i < cards.length; i++) {
      assert.ok(cards[i - 1].frequencyCount >= cards[i].frequencyCount,
        "Oxford batch must be ordered by descending SUBTLEX-US count: " + batchName);
    }
  }
});




test("SUBTLEX-US unmatched cards are documented as exact-form limitations, not silently guessed", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const byFront = new Map(lexicalWindow.DECKS.words.map(card => [String(card.front).trim().toLowerCase(), card]));
  const expected = ["maximum", "minimum", "TV program", "decision-making", "feel like", "ZIP code", "contactless", "ain't", "half past"];
  for (const front of expected) {
    const card = byFront.get(front.toLowerCase());
    assert.ok(card, "unmatched card remains present: " + front);
    assert.equal(card.frequencyCount, undefined, "no unverified corpus count may be assigned: " + front);
    assert.equal(card.frequencySource, undefined, "no false SUBTLEX provenance may be assigned: " + front);
  }
  for (const front of ["maximum", "minimum"]) {
    const card = byFront.get(front);
    assert.equal(card.level, "B2", front + " must retain the official Oxford American CEFR level");
    assert.equal(card.category, "adjective", front + " example teaches the adjective sense");
    assert.equal(card.source, "Oxford 3000 (American English)");
  }
  assert.equal(new Set(expected.map(value => value.toLowerCase())).size, expected.length);
});

test("SUBTLEX-US frequency metadata is populated from the published corpus without guessed values", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const words = lexicalWindow.DECKS.words;
  const byFront = new Map(words.map(card => [String(card.front).toLocaleLowerCase("en"), card]));

  assert.equal(words.filter(card => Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US").length, 1624);
  assert.equal(words.filter(card => !Number.isFinite(card.frequencyCount) || card.frequencySource !== "SUBTLEX-US").length, 10);
  assert.equal(byFront.get("you").frequencyCount, 2134713);
  assert.equal(byFront.get("i").frequencyCount, 2038529);
  assert.equal(byFront.get("the").frequencyCount, 1501908);
  assert.equal(byFront.get("accept").frequencyCount, 2692);
  assert.equal(byFront.get("travel").frequencyCount, 1702);
  assert.equal(byFront.get("ain't").frequencyCount, undefined);

  const priority = lexicalWindow.WORD_DISPLAY_PRIORITY.map(word => String(word).toLocaleLowerCase("en"));
  const rank = new Map(priority.map((word, index) => [word, index]));
  const ranked = words.filter(card => Number.isFinite(card.frequencyCount))
    .sort((a, b) => rank.get(String(a.front).toLocaleLowerCase("en")) - rank.get(String(b.front).toLocaleLowerCase("en")));
  assert.ok(ranked.every(card => rank.has(String(card.front).toLocaleLowerCase("en"))),
    "every frequency-enriched word must remain in the shared display-priority list");
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1].frequencyCount >= ranked[i].frequencyCount,
      "frequency-ranked Lexis cards must remain in descending SUBTLEX-US order");
  }
});


test("Lexis metadata audit report stays in sync with the shared database", () => {
  const output = execFileSync(process.execPath, [path.join(ROOT, "scripts/audit-lexis-metadata.js"), "--json"], {
    cwd: ROOT,
    encoding: "utf8"
  });
  const report = JSON.parse(output);
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const words = lexicalWindow.DECKS.words;
  assert.equal(report.totals.words, words.length);
  assert.equal(report.totals.missingLevel, words.filter(card => !card.level).length);
  assert.equal(report.totals.missingCategory, words.filter(card => !card.category).length);
  assert.equal(report.totals.missingSource, words.filter(card => !card.source).length);
  assert.equal(report.totals.missingFrequency,
    words.filter(card => !Number.isFinite(card.frequencyCount) || card.frequencySource !== "SUBTLEX-US").length);
  assert.deepEqual(report.integrity, {
    duplicateHeadwords: [],
    duplicateIds: [],
    invalidLevels: [],
    invalidCategories: [],
    invalidOxfordRecords: []
  });
  assert.equal(report.missing.level.length, report.totals.missingLevel);
  assert.equal(report.missing.category.length, report.totals.missingCategory);
});


test("Oxford 3000 batch 7 uses source-verified CEFR and POS metadata", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  const byFront = new Map(lexicalWindow.DECKS.words.map(card => [String(card.front).toLowerCase(), card]));
  const expected = {
    accept: ["A2", "verb"], arrive: ["A1", "verb"], believe: ["A1", "verb"],
    borrow: ["A2", "verb"], bring: ["A1", "verb"], build: ["A1", "verb"],
    choose: ["A1", "verb"], clean: ["A1", "verb"], decide: ["A1", "verb"],
    explain: ["A1", "verb"], forget: ["A1", "verb"], happen: ["A1", "verb"],
    improve: ["A1", "verb"], invite: ["A2", "verb"], learn: ["A1", "verb"],
    leave: ["A1", "verb"], remember: ["A1", "verb"], spend: ["A1", "verb"],
    travel: ["A1", "verb"], understand: ["A1", "verb"]
  };
  for (const [front, [level, category]] of Object.entries(expected)) {
    const card = byFront.get(front);
    assert.ok(card, "Oxford batch 7 word must remain present: " + front);
    assert.equal(card.level, level, "official Oxford CEFR level for " + front);
    assert.equal(card.category, category, "card's taught sense/POS for " + front);
    assert.equal(card.source, "Oxford 3000 (American English)");
    assert.equal(card.oxford3000, true);
    assert.ok(Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US");
  }
});


test("Lexis removes the complete word-filter panel and keeps frequency-ranked search", () => {
  const html = read("lexis/index.html"), js = read("lexis/js/app.js"), css = read("lexis/css/app.css"), sw = read("sw.js");
  assert.doesNotMatch(html, /wordFilters|categoryFilter|wordGroupFilter|verbSubgroupFilter/);
  assert.match(html, /<section id="wordSearchPanel"[^>]*>[\s\S]*?id="cardSearch"[\s\S]*?<\/section>/);
  assert.match(html, /placeholder="İngilizce veya Türkçe kelime ara\.\.\."/);
  assert.match(js, /frequencyRankByFront/);
  assert.match(js, /frequencySource==='SUBTLEX-US'/);
  assert.doesNotMatch(js, /wordFilters|categoryFilter|wordGroupFilter|verbSubgroupFilter|updateWordSubfilterVisibility/);
  assert.doesNotMatch(css, /\.filter-panel/);
  assert.match(css, /\.word-search-input/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /lingua-platform-v436/);
  assert.match(sw, /\.\/lexis\/css\/app\.css\?v=34/);
  assert.match(sw, /\.\/lexis\/js\/app\.js\?v=61/);
});

test("Lexis taxonomy supplies the four verb groups without exposing a semantic filter", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  vm.runInNewContext(read("shared/data/lexis-filter-taxonomy.js"), { window: lexicalWindow }, { timeout: 10000 });
  const taxonomy = lexicalWindow.LEXIS_FILTER_TAXONOMY;
  assert.deepEqual(Object.keys(taxonomy.verbGroups), ["Physical Actions", "Daily Life", "Mental & Communication", "State & Change"]);
  const html=read("lexis/index.html"), app=read("lexis/js/app.js");
  assert.match(html,/id="cardSearch"/);
  assert.doesNotMatch(html,/semanticFilter|Kelime filtreleri|Alt grupları/);
  assert.match(app,/const semanticWordGroups=\[/);
  assert.match(app,/const semanticRules=\[/);
  assert.match(app,/classifyPOS\(card\)/);
});

test("Lexis daily phrase cards use the approved real-life category hierarchy", () => {
  const app = read("lexis/js/app.js");
  assert.ok(app.includes("let selectedPhraseDomain"));
  assert.ok(app.includes("function phraseDomainFor("));
  assert.ok(app.includes("function phraseSubdomainFor(c,domain)"));
  assert.ok(app.includes("Seyahat, Turizm ve Günlük Hizmetler"));
  for (const subdomain of ["police","tourism","restaurant","hotel","transport","shopping","family"]) {
    assert.ok(app.includes("id:'"+subdomain+"'"), "missing phrase subdomain: "+subdomain);
  }
  assert.ok(app.includes("selectedPhraseDomain"));
  assert.ok(app.includes("selectedPhraseSubdomain"));
  assert.ok(app.includes("uniqueFrontRows(rows).map(x=>x.i)"));
});



test("Lexis POS and verb-group metadata remain internal without manual filters", () => {
  const html = read("lexis/index.html"), app = read("lexis/js/app.js");
  assert.doesNotMatch(html, /categoryFilter|wordGroupFilter|verbSubgroupFilter|wordFilters/);
  assert.match(app, /const explicitWordCategories=new Map\(\)/);
  assert.match(app, /card\.category=metadata\.category/);
  assert.match(app, /card\.verbGroup=metadata\.verbGroup/);
});

test("Lexis reviewed metadata classifies legacy words and supplies CEFR and SUBTLEX filters", () => {
  const lexicalWindow = {};
  vm.runInNewContext(read("shared/data/language-data.js"), { window: lexicalWindow }, { timeout: 10000 });
  vm.runInNewContext(read("shared/data/lexis-filter-metadata.js"), { window: lexicalWindow }, { timeout: 10000 });
  const metadata = lexicalWindow.LEXIS_FILTER_METADATA;
  const normalize = (value) => String(value || "").trim().toLowerCase().replace(/[.!?…]+$/, "");
  const fronts = new Set([
    ...lexicalWindow.DECKS.words,
    ...lexicalWindow.DECKS.verbs,
    ...(lexicalWindow.SPOKEN_SUPPLEMENT || []),
    ...(lexicalWindow.CONTEXT_VOCABULARY || []).filter((card) => !String(card.front || "").includes(" "))
  ].map((card) => normalize(card.front)));
  const matched = [...fronts].filter((front) => metadata[front] && metadata[front].category);
  assert.ok(matched.length >= 1600, "reviewed POS metadata should classify most legacy single-word cards");
  const frequencyMatched = [...fronts].filter((front) => metadata[front] && Number.isFinite(metadata[front].frequencyCount));
  const levelMatched = [...fronts].filter((front) => metadata[front] && ["A1", "A2", "B1", "B2"].includes(metadata[front].level));
  assert.ok(frequencyMatched.length >= 1600, "SUBTLEX metadata should cover the majority of legacy single-word cards");
  assert.ok(levelMatched.length >= 1500, "verified CEFR metadata should cover the majority of legacy single-word cards");
  for (const [front, item] of Object.entries(metadata)) {
    if (item.category) assert.ok(["noun", "verb", "adjective", "adverb", "preposition", "phrasal", "other"].includes(item.category), front + " category");
    if (item.level) assert.ok(["A1", "A2", "B1", "B2"].includes(item.level), front + " CEFR level");
    if (item.frequencyCount !== undefined) {
      assert.ok(Number.isFinite(item.frequencyCount) && item.frequencyCount >= 0, front + " SUBTLEX count");
      assert.equal(item.frequencySource, "SUBTLEX-US");
    }
  }
  const html = read("lexis/index.html");
  const app = read("lexis/js/app.js");
  const sw = read("sw.js");
  assert.ok(html.includes("lexis-filter-metadata.js?v=4"));
  assert.ok(app.includes("reviewedFilterMetadata[normalize(card.front)]"));
  assert.ok(app.includes("card.frequencyCount=metadata.frequencyCount"));
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.ok(sw.includes("lexis-filter-metadata.js?v=4"));
  assert.ok(sw.includes("./lexis/js/app.js?v=61"));
});

test("Lexis default word order uses descending SUBTLEX-US frequency ranks", () => {
  const app = read("lexis/js/app.js");
  const rankDeclaration = app.indexOf("const frequencyRankByFront=new Map");
  const sortDeclaration = app.indexOf("uniqueRows.sort", rankDeclaration);
  assert.ok(rankDeclaration >= 0, "SUBTLEX rank map must be computed");
  assert.ok(sortDeclaration > rankDeclaration, "default sorting must use the computed SUBTLEX rank map");
  assert.match(app.slice(sortDeclaration, sortDeclaration + 650), /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
  assert.match(app.slice(sortDeclaration, sortDeclaration + 650), /frequencyRankByFront\.get\(norm\(b\.c\.front\)\)/);
});

test("Lexis no longer renders a word-filter panel", () => {
  assert.doesNotMatch(read("lexis/index.html"), /id="wordFilters"/);
});

test("Lexis search is independent and the word-filter panel is absent", () => {
  const html = read("lexis/index.html"), css = read("lexis/css/app.css"), app = read("lexis/js/app.js");
  assert.match(html, /<section id="wordSearchPanel"[^>]*>[\s\S]*?id="cardSearch"[\s\S]*?<\/section>/);
  assert.doesNotMatch(html, /wordFilters|categoryFilter|wordGroupFilter|verbSubgroupFilter/);
  assert.match(css, /\.word-search-panel/);
  assert.match(css, /\.word-search-input/);
  assert.match(app, /wordSearchPanel\.style\.display=deck==='words'\?'block':'none'/);
  assert.match(app, /\$\('cardSearch'\)\.addEventListener\('input'/);
});

test("Lexis HTML loads the cache-busted stylesheet used by the service worker", () => {
  const html = read("lexis/index.html");
  const sw = read("sw.js");
  assert.ok(html.includes("./css/app.css?v=34"));
  assert.ok(sw.includes("./lexis/css/app.css?v=34"));
});


test("Lexis compact search remains active with automatic SUBTLEX-US ordering and no word filters",()=>{
 const html=read("lexis/index.html"),js=read("lexis/js/app.js"),css=read("lexis/css/app.css"),sw=read("sw.js");
 for(const id of ["wordFilters","categoryFilter","wordGroupFilter","verbSubgroupFilter"]) assert.doesNotMatch(html,new RegExp('id="'+id+'"'));
 assert.ok(html.includes('id="cardSearch"'));
 assert.ok(html.includes('placeholder="İngilizce veya Türkçe kelime ara..."'));
 assert.ok(js.includes("cardSearch")&&js.includes("addEventListener('input'"));
 assert.ok(js.includes("frequencyRankByFront")&&js.includes("frequencySource==='SUBTLEX-US'"));
 assert.doesNotMatch(js,/categoryFilter|wordGroupFilter|verbSubgroupFilter|updateWordSubfilterVisibility/);
 assert.ok(css.includes(".word-search-input")&&css.includes("min-height:44px"));
 assert.ok((/lingua-platform-v\d+/).test(sw)&&sw.includes("./lexis/css/app.css?v=34"));
});



test("Lexis words page keeps a single search field and frequency ordering without filters", () => {
  const html=read("lexis/index.html"), app=read("lexis/js/app.js"), css=read("lexis/css/app.css"), sw=read("sw.js");
  assert.match(html,/<section id="wordSearchPanel"[^>]*>[\s\S]*?id="cardSearch"[\s\S]*?<\/section>/);
  assert.doesNotMatch(html,/semanticFilter|Kelime filtreleri|Alt grupları/);
  assert.doesNotMatch(app,/semanticFilter(Type|Groups|Clear|Toggle|Panel)/);
  assert.match(app,/frequencyRankByFront/);
  assert.match(app,/frequencySource==='SUBTLEX-US'/);
  assert.match(app,/const rows=base\.map\(\(c,i\)=>\(\{c,i\}\)\);/);
  assert.match(css,/\.word-search-input/);
  assert.match(sw,/lingua-platform-v436/);
  assert.match(sw,/\.\/lexis\/css\/app\.css\?v=34/);
  assert.match(sw,/\.\/lexis\/js\/app\.js\?v=61/);
});


test("Lexis separates verified parts of speech from unresolved and function words", () => {
 const app=read("lexis/js/app.js");
 assert.match(app,/function classifyPOS\(card\)/);
 assert.match(app,/if\(semanticVerbIndex\.has\(key\)\)return 'verb'/);
 assert.match(app,/nonTargetFunctionWords/);
 assert.match(app,/return 'unclassified'/);
 assert.match(app,/card\.semanticGroup=null/);
 assert.match(app,/return source==='verbs'\?'verb':'unclassified'/);
});


test("Lexis never guesses a POS for unverified vocabulary",()=>{
 const app=read("lexis/js/app.js"),html=read("lexis/index.html"),css=read("lexis/css/app.css"),sw=read("sw.js");
 assert.match(app,/return source==='verbs'\?'verb':'unclassified'/);
 assert.match(app,/return 'unclassified'/);
 assert.doesNotMatch(app,/if\(\/(ly\|ward\|wise)\$\//);
 assert.match(app,/card\.category=classifyPOS\(card\)/);
 assert.match(sw,/lingua-platform-v\d+/);
 assert.match(sw,/app\.css\?v=34/);
 assert.match(sw,/app\.js\?v=61/);
});


test("Lexis POS audit classifies all reviewed entries and applies their subgroups",()=>{
 const html=read("lexis/index.html"),sw=read("sw.js"),audit=read("shared/data/lexis-pos-audit.js"),metadata=read("shared/data/lexis-filter-metadata.js"),app=read("lexis/js/app.js");
 const entries=JSON.parse(audit.match(/entries:(\[[\s\S]*\])\};/)[1]);
 const reviewed=JSON.parse(metadata.match(/window\.LEXIS_FILTER_METADATA=(\{[\s\S]*\});/)[1]);
 assert.ok(html.includes("lexis-pos-audit.js?v=3"));
 assert.ok(sw.includes("lexis-pos-audit.js?v=3"));
 assert.ok(html.includes("lexis-filter-metadata.js?v=4"));
 assert.ok(sw.includes("lexis-filter-metadata.js?v=4"));
 assert.match(audit,/uniqueUnclassifiedCount:0/);
 assert.equal(entries.length,161);
 assert.ok(entries.every(entry=>entry.status==="reviewed"&&["noun","verb","adjective","adverb","preposition","other"].includes(entry.category)));
 assert.ok(entries.every(entry=>reviewed[entry.front.toLowerCase()]?.category===entry.category));
 assert.ok(entries.filter(entry=>entry.category==="noun").every(entry=>Boolean(entry.group)));
 assert.ok(entries.filter(entry=>entry.category==="verb").every(entry=>Boolean(entry.group)));
 assert.ok(app.includes("metadata.semanticGroup"));
 assert.ok(app.includes("metadata.verbGroup"));
 assert.ok(html.includes("app.js?v=61"));
 assert.match(sw,/lingua-platform-v\d+/);
 assert.ok(Object.values(reviewed).every(entry=>typeof entry.category==="string"&&entry.category.length>0));
 const allowedVerbGroups=["Physical Actions","Daily Life","Mental & Communication","State & Change"];
 const allowedNounGroups=["Family & Relationships","Home & Daily Routines","Food & Drink","Clothes & Appearance","Time, Numbers & Measurements","Weather & Seasons","Town, Places & Directions","Body & Health","Travel & Transport","Shopping & Money","Education","Work & Career","Hobbies, Sports & Arts","Feelings & Personality","Nature & Environment","Science, Tech & Media","Society, Law & Politics","Abstract Concepts & Linking Words"];
 assert.ok(entries.filter(entry=>entry.category==="verb").every(entry=>allowedVerbGroups.includes(entry.group)));
 assert.ok(entries.filter(entry=>entry.category==="noun").every(entry=>allowedNounGroups.includes(entry.group)));
 assert.ok(entries.filter(entry=>entry.category==="verb").every(entry=>allowedVerbGroups.includes(reviewed[entry.front.toLowerCase()]?.verbGroup)));
 assert.equal(reviewed["beside"].category,"preposition");
 assert.equal(reviewed["cathedral"].category,"noun");
 assert.equal(reviewed["chose"].category,"verb");
 assert.equal(reviewed["accountant"].level,"B2");
 assert.equal(reviewed["accountant"].levelSource,"Oxford 5000 (American English)");
 for(const word of ["certainty","panic","reckon","relieved"]){assert.equal(reviewed[word].level,"B2");assert.equal(reviewed[word].levelSource,"Oxford 5000 (American English)");}
 assert.equal(reviewed["all right"].level,"A2");
 assert.equal(reviewed["all right"].levelSource,"Oxford 3000 (American English)");
 assert.ok(Object.values(reviewed).filter(entry=>entry.levelSource).every(entry=>["Oxford 3000 (American English)","Oxford 5000 (American English)"].includes(entry.levelSource)));
 assert.ok(Object.values(reviewed).filter(entry=>entry.level).every(entry=>["A1","A2","B1","B2"].includes(entry.level)));
 assert.match(audit,/correctionCount:3/);
});


test("A1/A2 topic explanations render as separate teacher-style paragraphs with highlighted English terms", () => {
  const source = read("pathway/js/app.js");
  const start = source.indexOf("function buildA1LessonContent(l){");
  const end = source.indexOf("\nfunction buildB1B2LessonContent(l){", start);
  assert.ok(start >= 0 && end > start);
  const renderer = source.slice(start, end);
  assert.ok(read("pathway/js/lesson-engine.js").includes("buildNaturalLessonExplanation"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderA1Lesson("));
  assert.ok(renderer.includes("renderA1Lesson"));
  const helperStart = source.indexOf("function buildNaturalLessonExplanation(");
  const helperEnd = source.indexOf("\nfunction buildA1LessonContent(", helperStart);
  const helper = source.slice(helperStart, helperEnd);
  assert.ok(read("pathway/js/lesson-engine.js").includes("const teaching=String(unit.e||detail[0]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const formula=String(unit.f||detail[1]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const mistake=String(unit.m||note[1]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("renderLessonWindows"));
  assert.doesNotMatch(renderer, /<h4>.*topic|teaching-stage-list|Cümle kalıbı|Önce durum|Karıştırma/);
});

test("All 20 A1 lessons explain meaning, speaker choice, common errors and independent use", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_SYSTEMATIC__ = a1SystematicCourse;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const lessons = window.__A1_SYSTEMATIC__;
  assert.equal(Object.keys(lessons).length, 20, "the A1 curriculum must contain all 20 authored lessons");
  const failures = [];
  for (const [id, lesson] of Object.entries(lessons)) {
    if (lesson.units.length < 3) failures.push(id + ": needs at least three teaching topics");
    for (const [index, unit] of lesson.units.entries()) {
      if (unit[1].length < 100) failures.push(id + " topic " + (index + 1) + ": explanation too compressed (" + unit[1].length + " chars)");
      if (!unit[4].trim() || !unit[5].trim() || !unit[6].trim()) failures.push(id + " topic " + (index + 1) + ": missing distinction, common error or transfer task");
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});


test("A1 article and travel quizzes provide unambiguous natural-language contexts", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const articleQuiz = window.__A1_QUIZ_CHECKS__["a1-11"];
  const indefiniteApple = articleQuiz.find(item => item[0].startsWith("I need"));
  assert.match(indefiniteApple[0], /any apple is fine/);
  assert.deepEqual(new Set(Array.from(indefiniteApple[1])), new Set(["a", "an", "the"]));
  assert.equal(indefiniteApple[1][indefiniteApple[2]], "an");
  const university = articleQuiz.find(item => item[0].includes("university"));
  assert.match(university[0], /hasn't chosen one yet/);
  assert.deepEqual(Array.from(university[1]).sort(), ["a", "an", "the"]);
  assert.equal(university[1][university[2]], "a");
  const travelQuiz = window.__A1_QUIZ_CHECKS__["a1-18"];
  assert.ok(travelQuiz.some(item => item[0] === "What does 'get off' mean in 'get off the bus'?"));
});


test("A1 possession lesson includes common American have questions alongside have got", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_SYSTEMATIC__ = a1SystematicCourse; window.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const possession = window.__A1_SYSTEMATIC__["a1-07"];
  assert.match(possession.units[0][1], /I have a car/);
  assert.match(possession.units[1][1], /Do you have/);
  assert.match(possession.units[1][1], /don't have/);
  const usQuestion = window.__A1_QUIZ_CHECKS__["a1-07"].find(item => item[0] === "___ you have a passport?");
  assert.ok(usQuestion);
  assert.equal(usQuestion[1][usQuestion[2]], "Do");
  assert.deepEqual(Array.from(usQuestion[1]).sort(), ["Are", "Do", "Have"]);
  assert.match(source, /At sea level, water boils at 100°C/);
  const scienceQuestion = window.__A1_QUIZ_CHECKS__["a1-01"].find(item => item[0].includes("water"));
  assert.match(scienceQuestion[0], /At sea level/);
});


test("Every A1 lesson has at least six complete, unambiguous authored quiz questions", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const quizzes = window.__A1_QUIZ_CHECKS__;
  const expectedIds = [
    "a1-09","a1-06","a1-11","a1-05","a1-07","a1-10","a1-01","a1-08","a1-15","a1-02",
    "a1-int-02","a1-16","a1-13","a1-12","a1-14","a1-int-01","a1-17","a1-18","a1-04","a1-03"
  ];
  assert.deepEqual(Object.keys(quizzes).sort(), expectedIds.slice().sort());
  for (const id of expectedIds) {
    assert.ok(quizzes[id].length >= 6, id + " must contain at least six authored questions");
    for (const [index, question] of quizzes[id].entries()) {
      assert.ok(question[0].trim(), id + " question " + (index + 1) + " needs a prompt");
      assert.ok(Array.isArray(question[1]) && question[1].length >= 3, id + " question " + (index + 1) + " needs at least three options");
      assert.equal(new Set(question[1].map(option => option.trim().toLowerCase())).size, question[1].length, id + " question " + (index + 1) + " options must be unique");
      assert.ok(Number.isInteger(question[2]) && question[2] >= 0 && question[2] < question[1].length, id + " question " + (index + 1) + " answer key must be valid");
      assert.ok(question[3].trim(), id + " question " + (index + 1) + " needs an explanation");
    }
  }
});


test("Every A1 lesson has at least six valid, contextual formative questions", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('const $=id=>document.getElementById(id);');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_COURSE__ = a1SystematicCourse; window.__A1_QUIZZES__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const lessons = window.__A1_COURSE__;
  const quizzes = window.__A1_QUIZZES__;
  assert.equal(Object.keys(lessons).length, 20);
  for (const id of Object.keys(lessons)) {
    const questions = quizzes[id];
    assert.ok(Array.isArray(questions), id + " must have an authored quiz");
    assert.ok(questions.length >= 6, id + " must have at least six formative questions");
    for (const [index, question] of questions.entries()) {
      assert.ok(question[0].trim(), id + " question " + (index + 1) + " needs a prompt");
      assert.ok(question[1].length >= 3, id + " question " + (index + 1) + " needs plausible options");
      assert.equal(new Set(question[1]).size, question[1].length, id + " question " + (index + 1) + " options must be unique");
      assert.ok(Number.isInteger(question[2]) && question[2] >= 0 && question[2] < question[1].length, id + " question " + (index + 1) + " answer key is invalid");
      assert.ok(question[3].trim(), id + " question " + (index + 1) + " needs an explanation");
    }
  }
});


test("Every A1 lesson has four distinct, lesson-specific skills and two tasks per receptive skill", () => {
  const source = read("pathway/js/app.js");
  const dataStart = source.indexOf("let modelDialogues = {}, listeningPractice = {}, fourSkillData = {};");
  const rendererStart = source.indexOf("function buildFourSkillPractice(l){", dataStart);
  assert.ok(dataStart >= 0 && rendererStart > dataStart, "the four-skill data region must be identifiable");
  const extractObject = (text, start) => {
    const open = text.indexOf("{", start);
    assert.ok(open >= 0, "lesson object must open");
    let depth = 0, quote = null, escaped = false;
    for (let index = open; index < text.length; index++) {
      const char = text[index];
      if (quote) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === quote) quote = null;
      } else if (char === "\"" || char === "'" || char === "\`") quote = char;
      else if (char === "{") depth++;
      else if (char === "}" && --depth === 0) return text.slice(open, index + 1);
    }
    throw new Error("lesson object must close");
  };
  const a10Start = source.indexOf('fourSkillData["a1-10"]={', dataStart);
  assert.ok(a10Start >= dataStart && a10Start < rendererStart);
  const a10 = extractObject(source, a10Start);
  assert.match(a10, /My apartment is small/);
  assert.match(a10, /There are two chairs/);
  assert.doesNotMatch(a10, /Hi, I'm Jordan/);
  const a16Start = source.indexOf('"a1-16":{', dataStart);
  assert.ok(a16Start >= dataStart && a16Start < rendererStart);
  const a16 = extractObject(source, a16Start);
  assert.match(a16, /Ms\. Lee, is leading it/);
  assert.match(a16, /Who is leading the meeting/);
  const ids = [
    "a1-09","a1-06","a1-11","a1-05","a1-07","a1-10","a1-01","a1-08","a1-15","a1-02",
    "a1-int-02","a1-16","a1-13","a1-12","a1-14","a1-int-01","a1-17","a1-18","a1-04","a1-03"
  ];
  for (const id of ids) {
    let start = source.indexOf('fourSkillData["' + id + '"]={', dataStart);
    if (start < 0) start = source.indexOf('"' + id + '":{', dataStart);
    assert.ok(start >= dataStart && start < rendererStart, id + " needs its own four-skill content");
    const lesson = extractObject(source, start);
    const sections = {};
    for (const skill of ["reading","listening","speaking","writing"]) {
      const sectionStart = lesson.indexOf(skill + ":{");
      assert.ok(sectionStart >= 0, id + " needs " + skill);
      sections[skill] = extractObject(lesson, sectionStart);
    }
    for (const [name, section] of [["Reading",sections.reading],["Listening",sections.listening]]) {
      assert.match(section, /text\s*:\s*"/, id + " needs a " + name + " text");
      assert.ok((section.match(/\{q:/g) || []).length >= 2, id + " needs two " + name + " tasks");
    }
    assert.match(sections.speaking, /prompt\s*:\s*"/);
    assert.match(sections.speaking, /starter\s*:\s*"/);
    assert.match(sections.speaking, /targets\s*:\s*\[/);
    assert.match(sections.writing, /prompt\s*:\s*"/);
    assert.match(sections.writing, /starter\s*:\s*"/);
    assert.match(sections.writing, /checklist\s*:\s*\[/);
  }
});
test("A1 four-skill renderer keeps Reading and Listening separate and hides Listening transcript initially", () => {
  const source = read("pathway/js/app.js");
  const rendererStart = source.indexOf("function buildFourSkillPractice(l){");
  const rendererEnd = source.indexOf("\nfunction buildA1Lesson01Content", rendererStart);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = source.slice(rendererStart, rendererEnd);
  assert.match(renderer, /<h4>1\. Reading<\/h4>/);
  assert.match(renderer, /<h4>2\. Listening<\/h4>/);
  assert.match(renderer, /<h4>3\. Speaking<\/h4>/);
  assert.match(renderer, /<h4>4\. Writing<\/h4>/);
  assert.match(renderer, /data-reading-listening-text hidden/);
  assert.match(renderer, /data-skill-answer/);
  assert.match(source, /const fourSkillHtml=buildFourSkillPractice\(l\);/);
  assert.ok(!source.includes('const lessonContent = l.id === "a1-09" ? buildA1Lesson01Content(l) : buildA1LessonContent(l);'), "retired A1 special route must not be used by the active lesson renderer");
  assert.ok(source.includes('$("lessonTopicContent").innerHTML = lessonContent;'), "A1/A2 lesson content must not append extra skill-practice windows");
  assert.ok(!source.includes('$("lessonTopicContent").innerHTML = lessonContent + (l.level === "A1" ? fourSkillHtml : "");'));
});


test("Every A1 lesson has at least six authored, valid and distinct assessment questions", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const quizzes = window.__A1_QUIZ_CHECKS__;
  assert.equal(Object.keys(quizzes).length, 20, "all 20 A1 lessons must have an assessment bank");
  for (const [id, questions] of Object.entries(quizzes)) {
    assert.ok(questions.length >= 6, id + " must contain at least six authored questions");
    for (const [index, question] of questions.entries()) {
      assert.ok(question[0].trim(), id + " question " + (index + 1) + " needs a prompt");
      assert.ok(Array.isArray(question[1]) && question[1].length >= 3, id + " question " + (index + 1) + " needs answer choices");
      assert.equal(new Set(question[1].map(option => option.trim().toLowerCase())).size, question[1].length, id + " question " + (index + 1) + " has duplicate choices");
      assert.ok(Number.isInteger(question[2]) && question[2] >= 0 && question[2] < question[1].length, id + " question " + (index + 1) + " has an invalid answer key");
      assert.ok(question[3].trim(), id + " question " + (index + 1) + " needs an explanation");
    }
  }
});


test("A1 preference and Wh-question assessments stay within taught grammar and sequence", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks; window.__A1_SYSTEMATIC__ = a1SystematicCourse;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const preference = window.__A1_QUIZ_CHECKS__["a1-15"].at(-1);
  assert.equal(preference[0], "I love ___ to music on my way to work.");
  assert.equal(preference[1][preference[2]], "listening");
  assert.match(window.__A1_SYSTEMATIC__["a1-15"].units[1][1], /enjoy.*-ing/i);
  assert.match(window.__A1_SYSTEMATIC__["a1-15"].units[1][2], /enjoy \+ verb-ing/);
  const whQuestion = window.__A1_QUIZ_CHECKS__["a1-16"].at(-1);
  assert.equal(whQuestion[0], "___ does the movie start?");
  assert.equal(whQuestion[1][whQuestion[2]], "What time");
  assert.doesNotMatch(whQuestion[0], /did|last night/i);
});


test("A1 past and aspect questions include enough context to select one tense", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const past = window.__A1_QUIZ_CHECKS__["a1-04"];
  assert.ok(past.some(item => item[0] === "We ___ the museum on Saturday."));
  assert.ok(past.some(item => item[0] === "___ you enjoy the trip last weekend?"));
  const contrast = window.__A1_QUIZ_CHECKS__["a1-int-02"];
  const routine = contrast.find(item => item[0].includes("staying in Denver"));
  assert.match(routine[0], /usually/);
  assert.equal(routine[1][routine[2]], "lives");
});


test("A1 demonstrative and preposition questions state the spatial context", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  assert.ok(window.__A1_QUIZ_CHECKS__["a1-05"].some(item => item[0] === "___ are my keys here."));
  assert.ok(window.__A1_QUIZ_CHECKS__["a1-10"].some(item => item[0].includes("on its top surface")));
});


test("A1 any-question context makes the intended neutral quantity choice clear", () => {
  const source = read("pathway/js/app.js");
  const boundary = source.indexOf('let topicFilter="all",activeLesson=null;');
  assert.ok(boundary > 0);
  const window = {};
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const harness = source.slice(0, boundary) + "\nwindow.__A1_QUIZ_CHECKS__ = a1QuizChecks;";
  vm.runInNewContext(harness, { window, localStorage, Date }, { timeout: 10000 });
  const question = window.__A1_QUIZ_CHECKS__["a1-14"].find(item => item[0].includes("milk"));
  assert.equal(question[0], "Do you have ___ milk at all?");
  assert.equal(question[1][question[2]], "any");
});


test("Lexis category tiles use compact height without clipping multi-line labels", () => {
  const css = read("lexis/css/app.css");
  const html = read("lexis/index.html");
  const sw = read("sw.js");
  assert.match(css, /\.tabs button\{min-height:0!important;height:auto!important;padding:8px 8px!important;line-height:1\.15!important;white-space:normal!important/);
  assert.match(css, /@media\(max-width:700px\)\{\.tabs button\{min-height:0!important;padding:7px 8px!important;line-height:1\.15!important\}\}/);
  assert.match(html, /app\.css\?v=34/);
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /\.\/lexis\/css\/app\.css\?v=34/);
});


test("Pathway end-of-lesson quizzes omit the redundant scoring instruction", () => {
  const app = read("pathway/js/app.js");
  assert.ok(app.includes("PATHWAY_LESSON_WINDOWS[2]"));
  assert.ok(read("pathway/js/lesson-engine.js").includes('id="quizQuestions"'));
  assert.ok(read("pathway/js/lesson-engine.js").includes('id="checkQuiz"'));
  assert.ok(!app.includes("Her soru eşit puan değerindedir"));
  assert.ok(!app.includes("70/100 başarı puanına ulaştığında ders tamamlanır"));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
});


test("Pathway examples omit introductory guidance while retaining example controls", () => {
  const app = read("pathway/js/app.js");
  assert.ok(app.includes("buildStandardLessonPanels") && app.includes("PATHWAY_LESSON_WINDOWS[1]"));
  assert.ok(app.includes("buildStandardLessonPanels") && app.includes("PATHWAY_LESSON_WINDOWS[1]"));
  const engine = read("pathway/js/lesson-engine.js");
  assert.ok(engine.includes('class="speak-button" data-speak='));
  assert.ok(engine.includes('class="translation-toggle" data-translation-toggle'));
  assert.ok(!app.includes("Örnekler, konu anlatımındaki sırayı izler"));
  assert.ok(!app.includes("Örnekler konu anlatımındaki sırayı izler"));
  assert.ok(!app.includes("Dinle düğmesiyle yalnızca İngilizce cümleyi dinle"));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
});


test("A1/A2 lesson detail uses the shared three approved learning windows", () => {
  const source = read("pathway/js/app.js");
  const explanationBuilder = source.slice(source.indexOf("function buildA1Lesson01Content"), source.indexOf("function buildA1LessonContent"));
  const generalBuilder = source.slice(source.indexOf("function buildA1LessonContent"), source.indexOf("function buildB1B2LessonContent"));
  assert.match(source, /const PATHWAY_STANDARD_LEVELS=window\.PATHWAY_LESSON_ENGINE\.standardLevels/);
  assert.match(source, /const PATHWAY_LESSON_WINDOWS=window\.PATHWAY_LESSON_ENGINE\.windowTitles/);
  assert.match(source, /function buildStandardLessonPanels\(explanationContent,examplesContent\)/);
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderA1WelcomeLesson"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderA1Lesson"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("renderLessonWindows"));
  assert.match(source, /buildAssessmentWindow\(lessonQuiz/);
  assert.match(source, /\$\("lessonTopicContent"\)\.innerHTML = lessonContent;/);
  assert.match(source, /const isStandardLevel=isPathwayStandardLevel\(l\.level\)/);
});


test("B1 lessons use the same three-window structure as A1/A2 without a summary window", () => {
  const source = read("pathway/js/app.js");
  const rendererStart = source.indexOf("function buildB1B2LessonContent(l){");
  const rendererEnd = source.indexOf("function openLesson(id){", rendererStart);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = source.slice(rendererStart, rendererEnd);
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderB1B2Lesson"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("renderLessonWindows"));
  assert.doesNotMatch(renderer, /summaryHtml|lesson-summary-window/);
  assert.ok(read("pathway/js/lesson-engine.js").includes("buildNaturalLessonExplanation"));
  assert.doesNotMatch(renderer, /teaching-stage-list|Önce anlam ve iletişim amacı|Cümle kalıbı|Önce durum|Karıştırma/);
  assert.ok(source.includes('if(l.level==="B1"||l.level==="B2"){ '.trim()));
  assert.ok(source.includes("PATHWAY_LESSON_WINDOWS[2]"));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
});

test("B1/B2 renderer presents separate teaching paragraphs and emphasized target terms without a summary panel", () => {
  const source = read("pathway/js/app.js");
  const start = source.indexOf("function buildB1B2LessonContent(l){");
  const end = source.indexOf("function openLesson(id){", start);
  assert.ok(start >= 0 && end > start, "B1/B2 renderer must exist");
  const renderer = source.slice(start, end);
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderB1B2Lesson"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("renderLessonWindows"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("buildNaturalLessonExplanation"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("Array.isArray(unit?.x)"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("Türkçeyi göster"));
  assert.ok(read("pathway/js/lesson-engine.js").includes('class="teaching-term"'));
  assert.doesNotMatch(renderer, /<h4>.*topic|teaching-stage-list|Cümle kalıbı|Önce durum|Karıştırma/);
  assert.doesNotMatch(renderer, /summaryHtml|lesson-summary-window/);
  assert.ok(source.includes('if(l.level==="B1"||l.level==="B2"){'));
  assert.ok(source.includes("buildB1B2LessonContent(l)"));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
});


test("B1 reference headings are separate lessons directly under the B1 level card", () => {
  const curriculum = read("pathway/B1_CURRICULUM.md");
  const app = read("pathway/js/app.js");
  const html = read("pathway/index.html");
  const sw = read("sw.js");
  const headings = ["Present, Past ve Present Perfect", "Past Perfect Simple", "Present Perfect Progressive", "Relative Clauses", "Gerund ve Infinitive", "Passive Voice", "Reported Speech", "Zero, First, Second Conditional", "Future Progressive", "Had Better / Would Rather", "Perfect Infinitive", "Participle Clauses", "Causative", "Future Perfect", "Past Perfect Progressive", "Third Conditional", "Wishes in the Past"];
  for (const heading of headings) {
    assert.ok(curriculum.includes(heading), "B1 reference curriculum must include " + heading);
    assert.ok(app.includes(heading), "B1 runtime lesson must include " + heading);
  }
  assert.match(app, /const b1TopicLessons=/);
  assert.match(app, /lessons\.splice\(0,lessons\.length/);
  const lessonBlock = app.match(/const b1TopicLessons=(\[[\s\S]*?\]);\nlessons\.splice/);
  assert.ok(lessonBlock, "B1 lesson records must be a literal, reviewable list");
  const b1Lessons = JSON.parse(lessonBlock[1]);
  assert.equal(b1Lessons.length, 17, "B1 must contain exactly the 17 approved lesson headings");
  assert.equal(new Set(b1Lessons.map(lesson => lesson.id)).size, 17, "B1 lesson IDs must be unique");
  assert.ok(b1Lessons.every(lesson => lesson.level === "B1" && lesson.units.length >= 1 && lesson.topics.length === 1 && lesson.topics[0] === lesson.title));
  assert.ok(b1Lessons.every(lesson => lesson.quiz.length >= 2 && lesson.examples.length >= 3));
  assert.ok(b1Lessons.every(lesson => ["B1 temel","B1 temel / genişletme","B1+","B1+ / B2 geçişi"].includes(lesson.courseBand)));
  assert.match(app, /const levelOrder=\["A1","A2","B1","B2"\]/);
  assert.match(app, /const b1TeachingOrder=/);
  assert.match(app, /lesson\.topics=\[lesson\.title\]/);
  assert.ok(/\.\/js\/app\.js\?v=\d+/.test(html));
  assert.ok((/lingua-platform-v\d+/).test(sw));
  assert.ok(/\.\/pathway\/js\/app\.js\?v=\d+/.test(sw));
});


test("B1 Past Perfect Simple lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-11");
  assert.ok(lesson, "Past Perfect Simple must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 integrated tense and usage lesson meets the practice standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-01");
  assert.ok(lesson, "the integrated B1 lesson must remain a single lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.ok(examples.length >= 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Future Progressive lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-12");
  assert.ok(lesson, "Future Progressive must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("All 20 active A1 lessons meet the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  function readCourseObject(name) {
    const marker = "const " + name + "=";
    const assignment = app.indexOf(marker);
    assert.ok(assignment >= 0, name + " must exist");
    const start = app.indexOf("{", assignment);
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < app.length; i++) {
      const ch = app[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === "\\\\") escaped = true;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) { end = i; break; }
    }
    assert.ok(end > start, name + " must be a valid object");
    return vm.runInNewContext("(" + app.slice(start, end + 1) + ")");
  }
  const course = readCourseObject("a1SystematicCourse");
  const checks = readCourseObject("a1QuizChecks");
  const ids = Object.keys(course);
  assert.equal(ids.length, 20, "A1 must retain all 20 active lesson records");
  assert.equal(new Set(ids).size, 20, "A1 lesson IDs must be unique");
  for (const id of ids) {
    const lesson = course[id];
    const examples = (lesson.units || []).flatMap(unit => unit[3] || []);
    const questions = checks[id] || [];
    assert.ok(examples.length >= 15, id + " needs at least 15 bilingual examples");
    assert.equal(new Set(examples.map(pair => pair[0])).size, examples.length, id + " examples must be distinct");
    assert.ok(examples.every(pair => pair.length === 2 && pair.every(value => typeof value === "string" && value.trim())), id + " examples must be bilingual");
    assert.ok(questions.length >= 15, id + " needs at least 15 assessment questions");
    assert.ok(questions.every(question => question[0] && question[1]?.length === 3 &&
      Number.isInteger(question[2]) && question[2] >= 0 && question[2] < 3 && question[3]?.trim()), id + " questions need three options, one valid key and feedback");
    const answerPositions = [0, 1, 2].map(position => questions.filter(question => question[2] === position).length);
    assert.deepEqual(answerPositions, questions.length === 16 ? [6, 5, 5] : [5, 5, 5],
      id + " must distribute correct answers evenly across A, B and C");
  }
});

test("All 18 active B2 lessons meet the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  function readLiteral(name, open) {
    const assignment = app.indexOf("const " + name);
    assert.ok(assignment >= 0, name + " must exist");
    const start = app.indexOf(open, assignment);
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < app.length; i++) {
      const ch = app[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === "\\\\") escaped = true;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === open) depth++;
      else if (ch === (open === "[" ? "]" : "}") && --depth === 0) { end = i; break; }
    }
    assert.ok(end > start, name + " must be a valid literal");
    return vm.runInNewContext("(" + app.slice(start, end + 1) + ")");
  }
  const foundation = readLiteral("b2Foundation", "{");
  const expanded = readLiteral("expandedCourse", "[");
  const communication = readLiteral("communicationCourse", "[");
  const extension = readLiteral("b2ExtensionCourse", "[");
  const lessons = [
    foundation,
    ...expanded.filter(item => item.level === "B2"),
    ...communication.filter(item => item.level === "B2"),
    ...extension
  ];
  assert.equal(lessons.length, 18, "B2 must retain all 18 approved lessons");
  assert.equal(new Set(lessons.map(item => item.id)).size, 18, "B2 lesson IDs must be unique");
  for (const lesson of lessons) {
    const entries = (lesson.units || []).flatMap(unit => unit.x || []);
    const examples = entries.map(entry => typeof entry === "string" ? entry.split(" — ")[0] : entry[0]);
    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(examples.length >= 15, lesson.id + " needs at least 15 bilingual examples");
    assert.equal(new Set(examples).size, examples.length, lesson.id + " examples must be distinct");
    assert.equal(questions.length, 15, lesson.id + " must contain exactly 15 assessment questions");
    assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
      Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()), lesson.id + " questions need one valid answer and feedback");
    assert.deepEqual([0, 1, 2].map(position => questions.filter(q => q.a === position).length), [5, 5, 5],
      lesson.id + " must distribute correct answers evenly across A, B and C");
  }
});

test("All 22 A2 core lessons meet the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const a2CoreLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  for (const id of ["a2-core-01", "a2-core-02", "a2-core-03", "a2-core-04", "a2-core-05", "a2-core-06", "a2-core-07", "a2-core-08", "a2-core-09", "a2-core-10", "a2-core-11", "a2-core-12", "a2-core-13", "a2-core-14", "a2-core-15", "a2-core-16", "a2-core-17", "a2-core-18", "a2-core-19", "a2-core-20", "a2-core-21", "a2-core-22"]) {
    const lesson = lessons.find(item => item.id === id);
    assert.ok(lesson, id + " must remain an A2 lesson");
    const examples = (lesson.units || []).flatMap(unit => unit.x || []);
    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(examples.length >= 15, id + " needs at least 15 examples");
    assert.equal(new Set(examples.map(pair => pair[0])).size, examples.length, id + " unique examples");
    assert.equal(questions.length, 15, id + " question count");
    assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
      Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()), id + " valid questions");
    assert.deepEqual([0, 1, 2].map(position => questions.filter(q => q.a === position).length), [5, 5, 5],
      id + " must distribute correct answers evenly across A, B and C");
  }
});

test("All 17 active B1 lessons meet the minimum practice-content standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start, "active B1 lesson data must be a valid JSON array");
  const lessons = JSON.parse(app.slice(start, end + 1));
  assert.equal(lessons.length, 17, "B1 must retain exactly 17 approved lesson headings");
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, 17, "B1 lesson IDs must remain unique");
  for (const lesson of lessons) {
    const examples = (lesson.units || []).flatMap(unit => unit.x || []);
    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(examples.length >= 15, lesson.id + " needs at least 15 bilingual examples");
    assert.equal(new Set(examples.map(pair => pair[0])).size, examples.length, lesson.id + " examples must be distinct");
    assert.ok(examples.every(pair => pair.length === 2 && pair.every(value => typeof value === "string" && value.trim())), lesson.id + " examples must be bilingual");
    assert.equal(questions.length, 15, lesson.id + " must contain exactly 15 assessment questions");
    assert.ok(questions.every(question => question.q && question.opts?.length === 3 &&
      Number.isInteger(question.a) && question.a >= 0 && question.a < 3 &&
      question.why && question.why.trim()), lesson.id + " questions need three options, one valid key and feedback");
    assert.deepEqual([0, 1, 2].map(position => questions.filter(question => question.a === position).length), [5, 5, 5],
      lesson.id + " must distribute correct answers evenly across A, B and C");
  }
});

test("B1 conditionals lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-new-zero-conditional");
  assert.ok(lesson, "Zero, First and Second Conditional must remain one B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Reported Speech lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-04-reporting");
  assert.ok(lesson, "Reported Speech must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.ok(examples.length >= 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, examples.length);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Had Better and Would Rather lesson meets the 15/15 standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-05");
  assert.ok(lesson);
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Passive Voice lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-03");
  assert.ok(lesson, "Passive Voice must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Gerund and Infinitive lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start);
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-07");
  assert.ok(lesson, "Gerund and Infinitive must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("B1 Relative Clauses lesson meets the 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start, "active B1 lesson array must be valid");
  const lessons = JSON.parse(app.slice(start, end + 1));
  const lesson = lessons.find(item => item.id === "b1-02");
  assert.ok(lesson, "Relative Clauses must remain a distinct B1 lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15);
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15);
  assert.equal(questions.length, 15);
  assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
    Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
});

test("Pathway lesson practice standard is met by the active third B1 lesson", () => {
  const app = read("pathway/js/app.js");
  const standard = read("pathway/PRACTICE_CONTENT_STANDARD.md");
  const curriculum = read("pathway/B1_CURRICULUM.md");
  const order = app.match(/const b1TeachingOrder=\[([^\]]+)\]/);
  assert.ok(order, "B1 teaching order must be explicit");
  const ids = [...order[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids[2], "b1-06", "the third B1 lesson must remain Present Perfect Progressive");

  function readAssignedJsonArray(source, name) {
    const marker = "const " + name + "=";
    const assignment = source.indexOf(marker);
    assert.ok(assignment >= 0, name + " must exist");
    const start = source.indexOf("[", assignment);
    let depth = 0, quote = null, escaped = false;
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "[") depth++;
      else if (ch === "]" && --depth === 0) return JSON.parse(source.slice(start, i + 1));
    }
    throw new Error("Unclosed JSON array: " + name);
  }

  const activeLessons = readAssignedJsonArray(app, "b1TopicLessons");
  const lesson = activeLessons.find(item => item.id === "b1-06");
  assert.ok(lesson, "active B1 topic data must contain the third lesson");
  const examples = (lesson.units || []).flatMap(unit => unit.x || []);
  const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
  assert.equal(examples.length, 15, "active third B1 lesson must contain 15 bilingual examples");
  assert.equal(questions.length, 15, "active third B1 lesson must contain 15 assessment questions");
  assert.equal(new Set(examples.map(pair => pair[0])).size, 15, "examples must be distinct");
  assert.ok(examples.every(pair => pair.length === 2 && pair.every(value => typeof value === "string" && value.trim())));
  assert.ok(questions.every(question =>
    question.q && Array.isArray(question.opts) && question.opts.length === 3 &&
    Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length &&
    question.why && question.why.trim()
  ), "every question must have three options, one valid answer key and explanatory feedback");

  const questionTypeCounts = [
    ["Yapıyı tanı", 1], ["Soru yapısı", 1], ["Durum fiili", 1],
    ["Anlamı seç", 1], ["Anlam farkı", 1], ["Bağlamı yorumla", 1],
    ["Boşluğu tamamla", 2], ["Süreyi seç", 1],
    ["Hata düzelt", 2], ["Bağlama göre seç", 1], ["Günlük kullanım", 1],
    ["Çeviri", 1], ["Doğal tepki", 1]
  ];
  for (const [label, expected] of questionTypeCounts) {
    const actual = questions.filter(question => question.q.startsWith("(" + label + ")")).length;
    assert.equal(actual, expected, "unexpected question count for type: " + label);
  }
  for (const requirement of ["15 doğal İngilizce örnek", "15 çoktan seçmeli soru", "Hatalı cümleyi bulma", "Gerçekçi durumda doğru kullanımı seçme"]) {
    assert.ok(standard.toLowerCase().includes(requirement.toLowerCase()), "practice standard is missing: " + requirement);
  }
  assert.match(curriculum, /en az 15 doğal İngilizce örnek/);
  assert.match(curriculum, /en az 15 soru/);
});;

test("All 17 active B1 lessons meet the minimum 15-example and 15-question standard", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0, "active B1 lesson data must exist");
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start, "active B1 lesson array must be valid JSON");
  const lessons = JSON.parse(app.slice(start, end + 1));
  assert.equal(lessons.length, 17, "the approved 17 B1 headings must remain separate lessons");
  for (const lesson of lessons) {
    const examples = (lesson.units || []).flatMap(unit => unit.x || []);
    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(examples.length >= 15, lesson.id + " must contain at least 15 bilingual examples");
    assert.ok(examples.every(pair => Array.isArray(pair) && pair.length === 2 &&
      pair.every(value => typeof value === "string" && value.trim())),
      lesson.id + " must have complete bilingual examples");
    assert.ok(new Set(examples.map(pair => pair[0])).size >= 15,
      lesson.id + " must contain at least 15 distinct English examples");
    assert.ok(questions.length >= 15, lesson.id + " must contain at least 15 assessment questions");
    assert.ok(questions.every(question => question.q &&
      Array.isArray(question.opts) && question.opts.length === 3 &&
      Number.isInteger(question.a) && question.a >= 0 && question.a < 3 &&
      typeof question.why === "string" && question.why.trim()),
      lesson.id + " must have valid three-option questions, answer keys and explanations");
    const answerPositions = [0, 1, 2].map(position =>
      questions.filter(question => question.a === position).length);
    assert.deepEqual(answerPositions, [5, 5, 5],
      lesson.id + " must distribute correct answers evenly across A, B and C");

  }
});



test("All B1 lessons render each subtopic, separate teaching paragraphs, examples and a balanced final test", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  assert.ok(assignment >= 0);
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch.charCodeAt(0) === 92) escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === String.fromCharCode(96)) quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  assert.ok(end > start, "B1 lesson data must be valid JSON");
  const lessons = JSON.parse(app.slice(start, end + 1));
  assert.equal(lessons.length, 17);
  for (const lesson of lessons) {
    assert.ok(!("summary" in lesson), lesson.id + " must not retain unused summary data");
    assert.ok(lesson.units.length > 0);
    for (const unit of lesson.units) {
      for (const field of ["topic", "e", "f", "c", "m", "t"]) {
        assert.ok(typeof unit[field] === "string" && unit[field].trim(),
          lesson.id + " / " + unit.topic + " missing " + field);
      }
    }
    const examples = lesson.units.flatMap(unit => unit.x || []);
    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(examples.length >= 15);
    assert.equal(new Set(examples.map(pair => pair[0].trim().toLowerCase())).size, examples.length,
      lesson.id + " must have distinct English examples");
    assert.equal(questions.length, 15);
    assert.ok(questions.every(q => q.q && q.opts?.length === 3 &&
      new Set(q.opts.map(option => option.trim().toLowerCase())).size === 3 &&
      Number.isInteger(q.a) && q.a >= 0 && q.a < 3 && q.why?.trim()));
    assert.deepEqual([0, 1, 2].map(position => questions.filter(q => q.a === position).length), [5, 5, 5]);
    assert.equal(new Set(questions.map(q => q.q.trim().toLowerCase())).size, 15,
      lesson.id + " must not repeat question stems");
  }

  const panelStart = app.indexOf("function buildStandardLessonPanels(");
  const panelEnd = app.indexOf("function buildA1Lesson01Content(", panelStart);
  const rendererStart = app.indexOf("function buildB1B2LessonContent(");
  const rendererEnd = app.indexOf("function openLesson(", rendererStart);
  assert.ok(panelStart >= 0 && panelEnd > panelStart && rendererStart >= 0 && rendererEnd > rendererStart);
  const naturalHelperStart = app.indexOf("function buildNaturalLessonExplanation(");
  const naturalHelperEnd = app.indexOf("\nfunction buildA1LessonContent(", naturalHelperStart);
  assert.ok(naturalHelperStart >= 0 && naturalHelperEnd > naturalHelperStart);
  const isolated = app.slice(panelStart, panelEnd) + "\n" +
    app.slice(naturalHelperStart, naturalHelperEnd) + "\n" +
    app.slice(rendererStart, rendererEnd) +
    "\nglobalThis.renderB1Lesson = buildB1B2LessonContent;";
  const sandbox = { window: {}, topicDetails: { "b1-01": [["legacy explanation", "legacy formula", []]] }, topicCoaching: { "b1-01": [["legacy coaching", "legacy mistake"]] } };
  vm.runInNewContext(read("pathway/js/lesson-engine.js"), sandbox, { timeout: 3000 });
  vm.runInNewContext("const PATHWAY_LESSON_WINDOWS=['Konu Anlatımı','Örnekler','Ders Sonu Testi'];\n" + isolated, sandbox, { timeout: 5000 });
  for (const lesson of lessons) {
    const html = sandbox.renderB1Lesson(lesson);
    assert.ok(!html.includes("lesson-summary-window"), lesson.id + " must not render a summary window");
    assert.ok(!html.includes('<h3 id="lessonSummaryTitle">Özet</h3>'));
    if (lesson.id === "b1-01") {
      assert.ok(html.includes(lesson.units[0].e.split(".")[0].trim()), "B1 must render its approved unit content rather than stale topicDetails");
      assert.ok(!html.includes("legacy explanation"));
    }
    assert.equal((html.match(/class="lesson-topic-explanation"/g) || []).length, 1,
      lesson.id + " must render one continuous natural explanation");
    assert.doesNotMatch(html, /<h4>[^<]*(?:topic|alt konu)|Cümle kalıbı|Önce durum|Karıştırma|teaching-stage-list/);
    assert.ok(html.includes('class="teaching-term"'), lesson.id + " must emphasize target teaching terms");
    assert.equal((html.match(/class="example sentence-example"/g) || []).length,
      lesson.units.flatMap(unit => unit.x || []).length,
      lesson.id + " must render every bilingual example");
  }

  const quizStart = app.indexOf("function getLessonQuiz(");
  const quizEnd = app.indexOf("function isValidAssessmentQuestion(", quizStart);
  const quizSandbox = { quizExtension: { "b1-01": [{ q: "Legacy question", opts: ["A", "B", "C"], a: 0, why: "Legacy" }] } };
  vm.runInNewContext(app.slice(quizStart, quizEnd) + "\nglobalThis.getLessonQuiz = getLessonQuiz;", quizSandbox);
  for (const lesson of lessons) {
    const runtimeQuestions = quizSandbox.getLessonQuiz(lesson);
    assert.equal(runtimeQuestions.length, 15, lesson.id + " must display all 15 authored questions");
    assert.deepEqual([0, 1, 2].map(position => runtimeQuestions.filter(q => q.a === position).length), [5, 5, 5]);
  }
});

test("B1 content gaps identified in the audit are closed without changing B2 curriculum", () => {
  const app = read("pathway/js/app.js");
  const assignment = app.indexOf("const b1TopicLessons=");
  const start = app.indexOf("[", assignment);
  let depth = 0, quote = null, escaped = false, end = -1;
  for (let i = start; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch.charCodeAt(0) === 92) escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === String.fromCharCode(96)) quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) { end = i; break; }
  }
  const lessons = JSON.parse(app.slice(start, end + 1));
  const reported = lessons.find(lesson => lesson.id === "b1-04-reporting");
  assert.ok(reported.units[1].c && reported.units[1].m && reported.units[1].t);
  const perfect = lessons.find(lesson => lesson.id === "b1-new-perfect-infinitive");
  assert.ok([...perfect.quiz, ...perfect.review].every(q => q.q.startsWith("(") && q.q.indexOf(")") > 0),
    "Perfect Infinitive questions must have explicit skill labels");
  assert.ok(perfect.units[1].f.includes("can't + have + V3"));
  const first = lessons.find(lesson => lesson.id === "b1-01");
  assert.ok(!first.units.some(unit => ["Future: Will ve Be Going To","Must, Have To ve Need To","Articles: A, An, The ve Zero Article"].includes(unit.topic)),
    "B1 lesson 1 must stay aligned with its approved tense-focused curriculum");
  assert.ok(app.includes('feedback.textContent=(ok?"Doğru. "'));
  assert.ok(read("pathway/index.html").match(/app\.js\?v=\d+/));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
});


test("B1 lesson data teaches every subtopic separately with explanation, structure, context and error guidance", () => {
  const app = read("pathway/js/app.js");
  for (const lesson of readAssignedArrayForB1(app)) {
    for (const unit of lesson.units) {
      assert.ok(unit.topic && unit.e && unit.f && unit.c && unit.m,
        lesson.id + " / " + unit.topic + " must contain a complete teaching record");
    }
  }
  const start = app.indexOf("function buildB1B2LessonContent(l){");
  const end = app.indexOf("function openLesson(id){", start);
  const renderer = app.slice(start, end);
  assert.ok(read("pathway/js/lesson-engine.js").includes("function renderB1B2Lesson"));
  assert.ok(read("pathway/js/lesson-engine.js").includes("const emphasize="));
  assert.doesNotMatch(renderer, /summaryHtml|lesson-summary-window|teaching-stage-list|Cümle kalıbı|Önce durum|Karıştırma/);
});


test("B1 runtime preserves and renders all 15 authored assessment questions", () => {
  const app = read("pathway/js/app.js");
  const metadataStart = app.indexOf("/* Apply shared lesson metadata without replacing the authored B1 assessment bank. */");
  const metadataEnd = app.indexOf("const $=id=>document.getElementById(id);", metadataStart);
  assert.ok(metadataStart >= 0 && metadataEnd > metadataStart);
  assert.equal(app.slice(metadataStart, metadataEnd).includes("lesson.quiz="), false,
    "B1 metadata setup must not overwrite authored lesson questions");
  const getterStart = app.indexOf("function getLessonQuiz(lesson)");
  const getterEnd = app.indexOf("function isValidAssessmentQuestion", getterStart);
  assert.ok(getterStart >= 0 && getterEnd > getterStart);
  const getter = app.slice(getterStart, getterEnd);
  assert.ok(getter.includes('["A2","B1"].includes(lesson?.level)'));
  assert.ok(getter.includes("lesson.review"));
  for (const lesson of readAssignedArrayForB1(app)) {
    const runtimeQuestions = [...lesson.quiz, ...lesson.review];
    assert.equal(runtimeQuestions.length, 15, lesson.id + " must render 15 authored questions");
    assert.deepEqual([0, 1, 2].map(position => runtimeQuestions.filter(q => q.a === position).length), [5, 5, 5],
      lesson.id + " rendered assessment must retain balanced answer positions");
  }
});

test("Every B1 subtopic has a complete teaching and guided-practice record", () => {
  const app = read("pathway/js/app.js");
  for (const lesson of readAssignedArrayForB1(app)) {
    assert.ok(lesson.units.length > 0, lesson.id + " needs subtopics");
    for (const [index, unit] of lesson.units.entries()) {
      assert.ok(unit.topic?.trim(), lesson.id + " subtopic " + index + " needs a title");
      assert.ok(unit.e?.trim(), lesson.id + " subtopic " + index + " needs an explanation");
      assert.ok(unit.f?.trim(), lesson.id + " subtopic " + index + " needs a form/usage pattern");
      assert.ok(unit.c?.trim(), lesson.id + " subtopic " + index + " needs usage guidance");
      assert.ok(unit.m?.trim(), lesson.id + " subtopic " + index + " needs a common-error note");
      assert.ok(unit.t?.trim(), lesson.id + " subtopic " + index + " needs a guided task");
    }
  }
});



test("A1 and A2 use teacher-style topic paragraphs and emphasize English target terms", () => {
  const source = read("pathway/js/app.js");
  assert.ok(source.includes("function highlightTeachingTerms("));
  const rendererStart = source.indexOf("function buildA1LessonContent(l){");
  const rendererEnd = source.indexOf("\nfunction buildB1B2LessonContent(l){", rendererStart);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = source.slice(rendererStart, rendererEnd);
  const engine = read("pathway/js/lesson-engine.js");
  for (const phrase of ["function renderA1Lesson(", "buildNaturalLessonExplanation", "renderLessonWindows"]) {
    assert.ok(engine.includes(phrase), "shared A1/A2 renderer should include " + phrase);
  }
  assert.ok(renderer.includes("PATHWAY_LESSON_ENGINE.renderA1Lesson"));
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  const boundary = source.indexOf("function buildA1Lesson01Content(l){");
  const helper = source.slice(source.indexOf("function highlightTeachingTerms("), boundary);
  const sandbox = {};
  vm.runInNewContext(helper + "\nsandbox.result = highlightTeachingTerms('<p>Present Simple: I usually work from home.</p>', {topic:'Present Simple',e:'I usually work.',f:'subject + V1'}, {});", {sandbox});
  assert.ok(sandbox.result.includes('class="teaching-term">usually</strong>'));
  assert.ok(sandbox.result.includes('class="teaching-term">Present Simple</strong>'));
});

test("A1, A2, B1 and B2 preserve the exact three-window lesson architecture", () => {
  const source = read("pathway/js/app.js");
  assert.ok(source.includes("const PATHWAY_STANDARD_LEVELS=window.PATHWAY_LESSON_ENGINE.standardLevels"));
  assert.ok(source.includes("const PATHWAY_LESSON_WINDOWS=window.PATHWAY_LESSON_ENGINE.windowTitles"));
  assert.ok(source.includes('PATHWAY_LESSON_WINDOWS[0]') && source.includes('PATHWAY_LESSON_WINDOWS[1]') && source.includes('PATHWAY_LESSON_WINDOWS[2]'));
  assert.doesNotMatch(source, /lesson-summary-window|summaryHtml/);
  const b1b2Start = source.indexOf("function buildB1B2LessonContent");
  const b1b2End = source.indexOf("\nfunction openLesson", b1b2Start);
  assert.ok(b1b2Start >= 0 && b1b2End > b1b2Start, "B1/B2 shared renderer must remain present");
  assert.match(read("pathway/js/lesson-engine.js"), /return renderLessonWindows/);
  const standard = read("pathway/PRACTICE_CONTENT_STANDARD.md");
  assert.match(standard, /A1, A2 ve B1 seviyelerinde tam olarak üç ana pencere/);
  assert.match(standard, /Ayrı bir özet penceresi veya kullanıcı istemedikçe ayrıca özet metni oluşturulmaz/);
  assert.doesNotMatch(source, /lesson-summary-window|summaryHtml/);
});


test("B1 lesson content uses neutral American English rather than British-specific everyday wording", () => {
  const lessons = readAssignedArrayForB1(read("pathway/js/app.js"));
  const allText = [];
  const visit = value => {
    if (typeof value === "string") allText.push(value);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  lessons.forEach(visit);
  const englishContent = allText.join("\n");
  assert.doesNotMatch(englishContent, /\b(on holiday|flat|whilst|rubbish|petrol|car park)\b/i);
  assert.doesNotMatch(englishContent, /\b(travelling|cancelled|colour|centre|organis(?:e|ed|ing|ation)|realis(?:e|ed|ing)|favourite|programme)\b/i);
});


test("B1 curriculum retains 17 complete lessons with audited examples and balanced end tests", () => {
  const lessons = readAssignedArrayForB1(read("pathway/js/app.js"));
  assert.equal(lessons.length, 17, "B1 must retain the 17 approved lesson records");
  const ids = lessons.map(lesson => lesson.id);
  assert.equal(new Set(ids).size, 17, "B1 lesson IDs must remain unique");

  const allExamples = [];
  for (const lesson of lessons) {
    assert.ok(Array.isArray(lesson.units) && lesson.units.length > 0, lesson.id + " must retain separate topic explanations");
    const topics = lesson.units.map(unit => unit.topic);
    assert.equal(new Set(topics).size, topics.length, lesson.id + " topic headings must be unique");

    const lessonExamples = lesson.units.flatMap(unit => {
      assert.ok(unit.topic && unit.e && unit.c && unit.m && unit.t, lesson.id + " has an incomplete teaching unit");
      assert.ok(Array.isArray(unit.x) && unit.x.length >= 2, lesson.id + " / " + unit.topic + " needs at least two examples");
      for (const example of unit.x) {
        assert.ok(Array.isArray(example) && example.length === 2, lesson.id + " / " + unit.topic + " has a malformed example");
        assert.ok(example[0].trim() && example[1].trim(), lesson.id + " / " + unit.topic + " has an empty English or Turkish example");
        allExamples.push(example[0].trim().toLocaleLowerCase("en"));
      }
      return unit.x;
    });
    assert.ok(lessonExamples.length >= 15, lesson.id + " must contain at least 15 examples across its separate topics");

    const questions = [...(lesson.quiz || []), ...(lesson.review || [])];
    assert.ok(questions.length >= 15, lesson.id + " must contain at least 15 end-test questions");
    const stems = questions.map(question => String(question.q || "").trim().toLocaleLowerCase("en"));
    assert.equal(new Set(stems).size, stems.length, lesson.id + " contains repeated question stems");
    const answerCounts = [0, 0, 0];
    for (const [index, question] of questions.entries()) {
      assert.ok(question.q && Array.isArray(question.opts) && question.opts.length === 3, lesson.id + " question " + (index + 1) + " must have a stem and three options");
      assert.equal(new Set(question.opts).size, 3, lesson.id + " question " + (index + 1) + " must have three distinct options");
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < 3, lesson.id + " question " + (index + 1) + " has an invalid answer index");
      assert.ok(typeof question.why === "string" && question.why.trim().length >= 20, lesson.id + " question " + (index + 1) + " needs explanatory Turkish feedback");
      answerCounts[question.a]++;
    }
    const highest = Math.max(...answerCounts), lowest = Math.min(...answerCounts);
    assert.ok(highest - lowest <= 1, lesson.id + " answer keys must be evenly distributed across A/B/C");
  }
  assert.equal(new Set(allExamples).size, allExamples.length, "B1 examples must not be duplicated across lessons");
});

test("B1 date and time-linker examples preserve American usage and avoid unintroduced Past Perfect", () => {
  const lessons = readAssignedArrayForB1(read("pathway/js/app.js"));
  const content = JSON.stringify(lessons);
  assert.match(content, /My birthday is on June 14\./);
  assert.doesNotMatch(content, /My birthday is on 14 June\./);
  assert.match(content, /By the time we got there, the store was already closed\./);
  assert.doesNotMatch(content, /By the time we got there, the shop had closed\./);
});


test("B1 assessment items avoid ambiguous grammar readings and retain American forms", () => {
  const lessons = readAssignedArrayForB1(read("pathway/js/app.js"));
  const passive = lessons.find(lesson => lesson.id === "b1-03");
  const passiveQuestion = [...passive.quiz, ...passive.review].find(question => question.q.includes("You expected the documents"));
  assert.ok(passiveQuestion, "passive should-have question must state that the expected action did not happen");
  assert.match(passiveQuestion.why, /gerçekleşmeyen edilgen eylem/);

  const conditionals = lessons.find(lesson => lesson.id === "b1-new-zero-conditional");
  const concessionQuestion = [...conditionals.quiz, ...conditionals.review].find(question => question.q.includes("(Hata düzelt) Which sentence is correct?"));
  assert.ok(concessionQuestion);
  assert.ok(concessionQuestion.opts.includes("Despite of being tired, she kept working."));
  assert.ok(!concessionQuestion.opts.includes("Although being tired, she kept working."));

  const pastPerfect = lessons.find(lesson => lesson.id === "b1-11");
  const sequenceQuestion = [...pastPerfect.quiz, ...pastPerfect.review].find(question => question.q.includes("does NOT normally need Past Perfect"));
  assert.ok(sequenceQuestion.opts.includes("I woke up, got dressed, and left for work."));

  const thirdConditional = lessons.find(lesson => lesson.id === "b1-new-third-conditional");
  assert.ok(JSON.stringify(thirdConditional).includes("would have gotten"));
  const wishes = lessons.find(lesson => lesson.id === "b1-new-wishes-unreal");
  assert.ok(JSON.stringify(wishes).includes("present state using wish + Past Simple"));
});


test("B1 everyday places and vacation examples use consistent American English", () => {
  const lessons = readAssignedArrayForB1(read("pathway/js/app.js"));
  const content = JSON.stringify(lessons);
  assert.doesNotMatch(content, /shop/i);
  assert.doesNotMatch(content, /upcoming holiday/i);
  assert.match(content, /upcoming vacation/i);
  assert.match(content, /the store/i);
});



test("A1 past be questions distinguish location from past actions", () => {
  const app = read("pathway/js/app.js");
  assert.ok(app.includes("Did you were...? ve Did you tired...? yanlıştır."));
  assert.ok(app.includes("Were you at the hotel? (Otelde miydin?)"));
  assert.ok(app.includes("Did you stay at the hotel? (Otelde kaldın mı?)"));
  assert.ok(app.includes("İlk soru konumu, ikincisi eylemi sorar."));
});

test("A2 temporary-stay assessment preserves the authored answer through rendering and feedback", () => {
  const app = read("pathway/js/app.js");
  const marker = '"q":"I\'m only visiting for a few days, so I ___ at my sister\'s this week."';
  const markerIndex = app.indexOf(marker);
  assert.ok(markerIndex >= 0, "A2 temporary-stay question must retain its reviewed wording");
  const objectStart = app.lastIndexOf("{", markerIndex);
  const objectEnd = app.indexOf("}", markerIndex) + 1;
  const question = JSON.parse(app.slice(objectStart, objectEnd));
  assert.deepEqual(question.opts, ["stay", "am staying", "stays"]);
  assert.equal(question.opts[question.a], "am staying");
  assert.match(question.why, /geçici düzenleme Present Progressive/);
  assert.match(read("pathway/js/lesson-engine.js"), /question\.opts\.map\(\(option, optionIndex\) =>/);
  assert.match(app, /q\.opts\[q\.a\]/);
});


test("A2 contrasts similar tense, habit, modal and future forms without absolute rules", () => {
  const source = read("pathway/js/app.js");
  for (const phrase of [
    "this week, this year gibi",
    "I saw him yesterday",
    "I'm getting used to the new schedule",
    "Be/get used to içindeki to edattır",
    "Mustn't bir yasak koyar; don't have to zorunluluğu kaldırır",
    "I'm meeting Alex at six",
    "Bu ayrım mutlak değildir"
  ]) assert.ok(source.includes(phrase), "Missing A2 contrast: " + phrase);
});

test("B1 explains Past Perfect reference points and distinct passive layers", () => {
  const source = read("pathway/js/app.js");
  for (const phrase of [
    "Tek başına yesterday gibi bitmiş bir zaman ifadesi Past Perfect gerektirmez",
    "By the time you called, I had gone home",
    "Present Perfect passive, have/has been + V3",
    "Modal Perfect passive, modal + have been + V3",
    "The form should have been signed"
  ]) assert.ok(source.includes(phrase), "Missing B1 distinction: " + phrase);
  assert.ok(source.includes("Mağazanın hâlâ açık olup olmadığını sordum."));
});


test("A1-A2-B1 topic coverage explicitly teaches listed words, forms and examples", () => {
  const app = read("pathway/js/app.js");
  const required = [
    "hate ise 'nefret etmek' anlamındadır",
    "I hate cold coffee.",
    "Nice to meet you.",
    "Şirket adını değiştirdi.",
    "There's a bench in front of the hotel.",
    "The movie starts at 7:30 p.m.",
    "Which seçenekler arasından hangisini, whose ise kimin",
    "Can I try it on?",
    "Get on the bus at Main Street.",
    "Few ve little tek başına",
    "I've lived here since 2021.",
    "I'm used to driving on the left.",
    "I'm meeting Alex at six tomorrow.",
    "He stopped smoking last year.",
    "He stopped to answer a phone call.",
    "myself, yourself, himself, herself, itself, ourselves, yourselves, themselves",
    "I'm feeling the fabric to check its quality.",
    "This seat belongs to my sister.",
    "I sometimes work from a café.",
    "We have lived here since 2020.",
    "This route is less crowded than the highway.",
    "Wait here until I come back.",
    "Where bir yerle, when ise bir zamanla",
    "They suggested that we take a taxi.",
    "Present Progressive passive, am/is/are being + V3"
  ];
  for (const phrase of required) {
    assert.ok(app.includes(phrase), "Missing explicit teaching coverage: " + phrase);
  }
});


test("All 22 A2 lessons render all 15 authored questions in the actual lesson-test getter", () => {
  const app = read("pathway/js/app.js");
  const marker = "const a2CoreLessons=";
  const assignment = app.indexOf(marker);
  assert.ok(assignment >= 0);
  const dataStart = assignment + marker.length;
  const dataEnd = app.indexOf("];", dataStart) + 1;
  assert.ok(dataEnd > dataStart);
  const lessons = JSON.parse(app.slice(dataStart, dataEnd));
  const getterStart = app.indexOf("function getLessonQuiz(lesson){");
  const getterEnd = app.indexOf("function isValidAssessmentQuestion", getterStart);
  assert.ok(getterStart >= 0 && getterEnd > getterStart);
  const sandbox = { quizExtension: {} };
  vm.runInNewContext(app.slice(getterStart, getterEnd) + ";globalThis.getLessonQuiz = getLessonQuiz;", sandbox);
  assert.equal(lessons.length, 22);
  for (const lesson of lessons) {
    const rendered = sandbox.getLessonQuiz(lesson);
    assert.equal(rendered.length, 15, lesson.id + " must display five core + ten review questions");
    assert.deepEqual([0, 1, 2].map(position => rendered.filter(question => question.a === position).length), [5, 5, 5],
      lesson.id + " must balance correct answers across A, B and C");
  }
});


test("All four LINGUA pages show a clickable logo that returns to the home page",()=>{
 const pages=[["index.html","./"],["pathway/index.html","../"],["lexis/index.html","../"],["context/index.html","../"]];
 for(const [file,home] of pages){
  const html=read(file);
  assert.match(html,/<a class="lingua-site-logo" href="[^"]+"/,file+" must show a linked logo");
  assert.ok(html.includes('href="'+home+'"'),file+" must link to home");
  assert.ok(html.includes('src="'+(file==="index.html"?"./":"../")+'assets/lingua-logo.svg"'),file+" must load the shared logo");
  assert.ok(html.includes("theme.css?v=62"),file);
 }
 const theme=read("css/theme.css"),sw=read("sw.js");
 assert.ok(theme.includes(".lingua-site-logo img"));
 assert.ok((/lingua-platform-v\d+/).test(sw));
 assert.ok(sw.includes("./assets/lingua-logo.svg"));
});

test("Home module cards keep their destinations with the clickable logo",()=>{
 const html=read("index.html"),css=read("css/platform.css");
 const cards=[
  {name:"PATHWAY",className:"pathway-card",href:"./pathway/index.html",color:"#168dff"},
  {name:"LEXIS",className:"lexis-card",href:"./lexis/index.html",color:"#a35bff"},
  {name:"CONTEXT",className:"context-card",href:"./context/",color:"#00d5d9"}
 ];
 assert.ok(html.includes('<body class="home-page">'));
 for(const card of cards){
  assert.ok(html.includes('class="home-app '+card.className+'"'),card.name);
  assert.ok(html.includes('href="'+card.href+'"'),card.name);
  assert.ok(html.includes("<strong>"+card.name+"</strong>"),card.name);
  assert.ok(css.includes("."+card.className+"{border-color:"+card.color),card.name);
 }
 assert.ok(css.includes("html:has(body.home-page) body.home-page>.home-shell"));
 assert.ok(css.includes("grid-auto-rows:171px!important"));
});

test("Home-only layout does not leak into other modules",()=>{
 const css=read("css/platform.css");
 const homeRules=css.slice(css.lastIndexOf("/* HOME ONLY: lock the page itself"));
 assert.ok(homeRules.includes("html:has(body.home-page)"));
 assert.doesNotMatch(homeRules,/body\.(?:module-page|lexis-page|context-page|pathway-page)/);
 for(const file of ["pathway/index.html","lexis/index.html","context/index.html"]){
  assert.ok(!read(file).includes('class="home-page"'),file);
 }
});


test("Context story title is compact on mobile and bottom navigation matches the top standard",()=>{
 const html=read("context/index.html");
 const css=read("context/css/app.css");
 assert.ok(html.includes('id="prevReadTop"')&&html.includes('id="nextReadTop"'));
 assert.ok(html.includes('id="prevRead">Previous Story</button>'));
 assert.ok(html.includes('id="nextRead">Next Story</button>'));
 assert.ok(css.includes("#readTitle{font-size:22px!important;line-height:1.3}"));
 assert.ok(css.includes("#prevRead,#nextRead{"));
 assert.ok(css.includes("background:#25344d!important"));
 assert.ok(css.includes("min-height:38px"));
});


test("Context story navigation labels are consistent and return to the story start",()=>{
 const html=read("context/index.html");
 const app=read("context/js/app.js");
 assert.ok(html.includes('id="prevReadTop"') && html.includes(">Previous Story</button>"));
 assert.ok(html.includes('id="nextReadTop"') && html.includes(">Next Story</button>"));
 assert.ok(html.includes('id="prevRead">Previous Story</button>'));
 assert.ok(html.includes('id="nextRead">Next Story</button>'));
 assert.doesNotMatch(html,/id="(?:prevReadTop|nextReadTop|prevRead|nextRead)"[^>]*>[^<]*[→←]/);
 assert.ok(app.includes("function scrollContextPageToStart()"));
 assert.ok(app.includes('document.querySelector("body.context-page > .module-shell")'));
 assert.ok(app.includes('document.querySelectorAll("body.context-page *")'));
 assert.ok(!app.includes("storyPicker"));
 assert.ok(app.includes("target.scrollTop=0"));
 assert.ok(app.includes("window.setTimeout(reset,100)"));
 assert.ok(app.includes('$("nextRead").textContent="Next Story";'));
});



test("Context story body matches story picker size without bold weight",()=>{
 const html=read("context/index.html");
 const css=read("context/css/app.css");
 assert.match(html, /css\/app\.css\?v=\d+/);
 assert.ok(css.includes("#readText.reading{"));
 assert.ok(css.includes("font-size:17px!important;"));
 assert.ok(css.includes("font-weight:400!important;"));
});





test("Desktop home module cards do not shift toward the logo on pointer hover", () => {
  const css = read("css/platform.css");
  assert.match(css, /@media\s*\(min-width:\s*681px\)\s*and\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)[\s\S]*?body\.home-page a\.home-app:hover,[\s\S]*?transform:none!important/);
  assert.match(css, /a\.home-app:hover\{transform:translateY\(-5px\);filter:brightness\(1\.12\)\}/);
});

test("Context story position is the first row, navigation is second, and heading is simplified",()=>{
 const html=read("context/index.html");
 const panel=html.slice(html.indexOf('<section id="reading"'),html.indexOf("</section>",html.indexOf('<section id="reading"')));
 const position=panel.indexOf('id="storyPosition"');
 const previous=panel.indexOf('id="prevReadTop"');
 const next=panel.indexOf('id="nextReadTop"');
 const title=panel.indexOf('id="readTitle"');
 assert.ok(position>=0&&previous>position&&next>previous&&title>next,"story position, navigation, and story title must appear in that order");
 assert.ok(html.includes('class="story-section-label">STORIES</div>'));
 assert.doesNotMatch(html,/100 ÖYKÜ · OKUMA VE ANLAMA TESTLERİ/);
 const css=read("context/css/app.css");
 assert.ok(css.includes(".story-picker{"));
 assert.ok(css.includes(".story-top-navigation{"));
});


test("Context vocabulary helper copy is removed and word cards sit close to playback controls",()=>{
 const html=read("context/index.html");
 assert.ok(!html.includes("İngilizce kelimeye dokunarak telaffuzunu dinleyebilirsin."));
 assert.ok(!html.includes('Metindeki önemli kelimeler'));
 const css=read("context/css/app.css");
 assert.ok(css.includes(".vocab-section{margin-top:12px}"));
 assert.ok(css.includes(".vocab-section h3{margin:0 0 8px;line-height:1.3}"));
 assert.ok(css.includes(".vocab-section .vocab{margin-top:0}"));
 assert.match(html, /css\/app\.css\?v=\d+/);
});

test("desktop visual adaptation is isolated from mobile and loaded consistently", () => {
  const pages = ["index.html", "pathway/index.html", "lexis/index.html", "context/index.html"];
  for (const file of pages) {
    const html = read(file);
    const themeIndex = html.indexOf("../css/theme.css");
    const desktopIndex = html.indexOf("desktop-adaptation.css");
    assert.ok(desktopIndex >= 0, file + " must load the shared desktop adaptation stylesheet");
    if (file === "index.html") {
      assert.ok(html.indexOf("./css/theme.css") >= 0);
      assert.ok(html.indexOf("desktop-adaptation.css") > html.indexOf("./css/theme.css"),
        "home desktop overrides must load after the shared theme");
    } else {
      assert.ok(themeIndex >= 0 && desktopIndex > themeIndex,
        file + " desktop overrides must load after the shared theme");
    }
  }

  const desktopCss = read("css/desktop-adaptation.css");
  const mediaQueries = [...desktopCss.matchAll(/@media\s*\(([^)]*)\)([^{]*)\{/g)];
  assert.ok(mediaQueries.length >= 17, "desktop adaptation blocks must remain explicitly bounded");
  assert.equal(mediaQueries.filter(item => /max-width\s*:/.test(item[1] + item[2])).length, 3, "two bounded desktop-width ranges and one mobile compatibility override are expected");
  for (const match of mediaQueries.filter(item => !/max-width\s*:/.test(item[1] + item[2]))) {
    const condition = match[1] + match[2];
    assert.match(condition, /min-width:\s*1024px/);
    assert.match(condition, /hover:\s*hover/);
    assert.match(condition, /pointer:\s*fine/);
  }
  assert.match(desktopCss, /body\.lexis-page \.tabs \{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) !important/);
  assert.match(desktopCss, /body\.lexis-page \.tabs button \{[\s\S]*?font-size: 15px !important/);
  assert.match(desktopCss, /body\.lexis-page > \.module-shell \{[\s\S]*?max-width: 620px !important/);
  assert.match(desktopCss, /body\.lexis-page \.inner \{ height: 310px !important; \}/);
  assert.match(desktopCss, /body\.lexis-page \.word \{ font-size: 32px !important/);
  assert.match(desktopCss, /body\.home-page a\.home-app:last-child \{[\s\S]*?justify-self: center/);
  assert.match(desktopCss, /body\.pathway-page #lessonTopicContent \{[\s\S]*?width: min\(100%, 1040px\)/);
  assert.match(desktopCss, /body\.pathway-page #quizQuestions \{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(desktopCss, /body\.context-page \.vocab \{[\s\S]*?grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important/);
  assert.match(desktopCss, /body\.context-page \.vocab-word \{[\s\S]*?min-height: 92px/);
  for (const file of pages) {
    assert.match(read(file), new RegExp("desktop-adaptation\\.css\\?v=47"), file + " must request its current desktop stylesheet version");
  }
  assert.match(desktopCss, /@media\s*\(max-width:\s*1023px\)/,
    "the single mobile compatibility override must remain explicitly bounded");
});


test("Pathway and Context desktop reading measures improve legibility without changing mobile", () => {
  const desktopCss = read("css/desktop-adaptation.css");
  assert.match(desktopCss, /body\.context-page \.reading,[\s\S]*?max-width: 820px !important/);
  assert.match(desktopCss, /body\.context-page \.reading,[\s\S]*?font-size: 18px !important/);
  assert.match(desktopCss, /body\.pathway-page \.lesson-explanation-window p \{[\s\S]*?font-size: 16px !important/);
  assert.match(desktopCss, /body\.pathway-page \.lesson-examples-window \.sentence-example \.sentence-en \{[\s\S]*?font-size: 17px !important/);
  assert.match(desktopCss, /body\.pathway-page \.lesson-examples-window \.sentence-example \.sentence-tr \{[\s\S]*?font-size: 15px !important/);
  assert.ok([...desktopCss.matchAll(/@media\s*\(([^)]*)\)([^{}]*)\{/g)].length >= 17);
  assert.match(desktopCss, /@media \(max-width:1023px\)/);
  for (const file of ["index.html", "pathway/index.html", "lexis/index.html", "context/index.html"]) {
    assert.match(read(file), new RegExp("desktop-adaptation\\.css\\?v=47"));
  }
});


test("Context vocabulary cards follow each story's first-appearance order", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const stories = window.A2_STORIES;
  const app = read("context/js/app.js");
  assert.match(app, /const orderedWords=words\.map\(\(w,i\)=>\{const term=window\.getSharedStoryTerm\(w\);return \{w,term,i,pos:storyText\.indexOf\(String\(term\)\.toLocaleLowerCase\("en"\)\)\}\}\)\.sort\(\(a,b\)=>\{const ap=a\.pos<0\?Number\.MAX_SAFE_INTEGER:a\.pos;const bp=b\.pos<0\?Number\.MAX_SAFE_INTEGER:b\.pos;return ap-bp\|\|a\.i-b\.i;\}\);/,
    "Context must sort vocabulary cards by the first occurrence of the displayed term, preserving source order for ties");

  let sourceListsNeedingSort = 0;
  let checkedCards = 0;
  for (const story of stories) {
    const text = String(story.text || "").toLocaleLowerCase("en");
    const positions = story.words.map(([term]) => text.indexOf(String(term).toLocaleLowerCase("en")));
    assert.ok(positions.every(position => position >= 0), story.title + " contains a vocabulary card not found in its story text");
    const sorted = [...positions].sort((a, b) => a - b);
    if (positions.some((position, index) => index > 0 && position < positions[index - 1])) sourceListsNeedingSort++;
    checkedCards += positions.length;
  }
  assert.equal(stories.length, 110);
  assert.equal(checkedCards, 809);
  assert.ok(stories.every(story => story.words.length > 0), "every story must retain grounded vocabulary cards");
  assert.equal(sourceListsNeedingSort, 0, "all authored story lists must already be in first-appearance order");
});


test("Context important vocabulary prioritizes useful less-familiar language over obvious setting nouns", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 10000 });
  const story = window.A2_STORIES[0];
  const terms = story.words.map(([term]) => term.toLocaleLowerCase("en"));
  assert.ok(terms.includes("realized"), "The first story must teach the less-familiar, useful verb realized");
  assert.ok(!terms.includes("museum"), "Do not spend an important-vocabulary card on the obvious setting noun museum");
  assert.ok(!terms.includes("map"), "Do not spend an important-vocabulary card on the obvious setting noun map");
  assert.ok(!terms.includes("station"), "Do not spend an important-vocabulary card on the basic setting noun station");
  assert.ok(terms.includes("got on") && terms.includes("get off"), "Useful transport phrasal verbs should remain teachable");
  assert.equal(new Set(terms).size, terms.length, "A story must not repeat an important-vocabulary card");
  const text = story.text.toLocaleLowerCase("en");
  const positions = story.words.map(([term]) => text.indexOf(term.toLocaleLowerCase("en")));
  assert.ok(positions.every(position => position >= 0), "Every selected item must appear in the story");
  assert.ok(positions.every((position, index) => index === 0 || position > positions[index - 1]), "Cards must follow first appearance");
});

test("Context story QA fixes keep comprehension questions grounded in each story", () => {
  const source = read("context/stories.js");
  const match = source.match(/window\.A2_STORIES\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Context story data must remain parseable");
  const stories = JSON.parse(match[1]);
  const byTitle = title => stories.find(story => story.title === title);
  assert.equal(byTitle("The Sunday Promise").questions[9].q, "How did Alex seem by the time he left?");
  assert.equal(byTitle("The Umbrella on the Train").questions[5].a[1], "The receptionist at the school.");
  assert.match(byTitle("The Umbrella on the Train").questions[6].q, /What did the receptionist say/);
  assert.equal(byTitle("Taking a Group Photo at a Landmark").questions[9].a[2], "That'd be great, thanks.");
  assert.equal(byTitle("The Missing Passport").questions[3].a[1], "Oh, you're a lifesaver!");
  assert.equal(byTitle("An Unexpected Invitation").questions[6].a[0], "Go to the garden party.");
  assert.equal(byTitle("A Weekend by the Sea").questions[9].a[0], "A lot to talk about.");
  for (const story of stories) {
    assert.equal(story.questions.length, 10, story.title + " must retain exactly 10 questions");
  }
  assert.match(read("context/index.html"), /stories\.js\?v=56/);
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
  assert.match(read("sw.js"), /context\/stories\.js\?v=56/);
});


test("Context follow-up story audit removes unsupported details and mismatched questions", () => {
  const source = read("context/stories.js");
  const match = source.match(/window\.A2_STORIES\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match);
  const stories = JSON.parse(match[1]);
  const byTitle = title => stories.find(story => story.title === title);
  assert.equal(byTitle("A Room with a View").questions[6].a[0], "Swap rooms with Maya.");
  assert.equal(byTitle("The First Question").questions[5].a[0], "Turned the book over to check it.");
  assert.equal(byTitle("The Garden Behind the Wall").questions[2].a[1], "The land belonged to the community.");
  assert.equal(byTitle("A Cup of Tea for Mr. Harris").questions[7].q, "What did Mr. Harris say about the river path?");
  assert.equal(byTitle("The Extra Change").questions[8].q, "What did the shopkeeper say would have happened without the extra coins?");
  assert.equal(byTitle("The First Day at the Café").questions[1].a[1], "Isabel nearly spilled a glass of water on it.");
  assert.equal(byTitle("The Photograph in the Drawer").questions[1].a[2], "At the back of a drawer.");
  assert.equal(byTitle("The Missing Presentation").questions[5].a[2], "In Priya's inbox.");
  assert.equal(byTitle("The Wrong Suitcase").questions[8].a[0], "Their luggage tags.");
  assert.match(read("context/index.html"), /stories\.js\?v=56/);
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
  assert.match(read("sw.js"), /context\/stories\.js\?v=56/);
});


test("desktop reading and lesson refinements remain isolated from mobile", () => {
  const desktop = read("css/desktop-adaptation.css");
  const pages = ["index.html", "lexis/index.html", "context/index.html", "pathway/index.html"];
  for (const file of pages) {
    assert.ok(read(file).includes("desktop-adaptation.css?v=47"), file + " must load its current desktop stylesheet");
  }
  assert.ok(desktop.includes("@media (min-width: 1024px) and (hover: hover) and (pointer: fine)"));
  assert.ok(desktop.includes("body.context-page .story-top-navigation"));
  assert.ok(desktop.includes("body.context-page #storyQuiz"));
  assert.ok(desktop.includes("body.pathway-page #lessonDetail"));
  assert.ok(desktop.includes("body.pathway-page #quizQuestions"));
  assert.ok(desktop.includes("@media (min-width: 1024px) and (max-width: 1199px) and (hover: hover) and (pointer: fine)"));
  const compactDesktop = desktop.replace(/\s+/g, " ");
  assert.ok(compactDesktop.includes("body.context-page #storyQuestions { grid-template-columns: 1fr;"));
  assert.match(read("sw.js"), /lingua-platform-v\d+/);
  assert.ok(read("sw.js").includes("./css/desktop-adaptation.css?v=9"));
});


test("Context stories 11–20 prioritize reusable learner-value vocabulary", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(10, 20);
  const expected = [
    ["worn her out", "leave them behind"],
    ["worried sick", "sigh of relief", "shook her head"],
    ["hadn't spoken in almost three years", "pressed the button", "his face lit up", "reconnect"],
    ["bland", "talk me through", "hang on", "let it simmer"],
    ["left it behind", "grabbed it", "recognized it straight away"],
    ["put that request in", "confirmation email", "wasn't updated properly", "swap rooms"],
    ["got nervous about speaking", "second-hand bookshop", "rehearsed the question", "nearly walked away"],
    ["without giving it a second thought", "do something about it", "showed up", "joined in"],
    ["autocorrected", "meant to say", "burst out laughing", "Don't bother"],
    ["thick fog", "rolled in", "keep going", "trail signs", "marked path"]
  ];
  const excluded = [
    ["building manager"],
    ["wallet", "bench", "school card"],
    ["by the window", "button"],
    ["garlic", "vegetable soup"],
    ["next stop", "owner"],
    ["system", "top floor"],
    ["assistant", "conversation"],
    ["seeds", "neighbors"],
    ["bakery", "assistant"],
    ["breakfast", "paper map"]
  ];
  stories.forEach((story, index) => {
    const terms = story.words.map(item => item[0]);
    for (const term of expected[index]) assert.ok(terms.includes(term), "Story " + (index + 11) + " should retain salient vocabulary: " + term);
    for (const term of excluded[index]) assert.ok(!terms.includes(term), "Story " + (index + 11) + " should not spend a card on obvious setting vocabulary: " + term);
    assert.equal(story.questions.length, 10, "Story " + (index + 11) + " must retain exactly ten questions");
  });
});


test("Context stories 21–30 prioritize reusable learner-value vocabulary", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(20, 30);
  const expected = [
    ["power went out", "check on him", "almost out of battery"],
    ["plugged her laptop into", "searched the shared drive", "file landed in her inbox", "set up automatic backups"],
    ["clear out a cupboard", "saved his pocket money", "several miles", "younger days"],
    ["two coins too much", "won't even notice", "turned around", "come up short"],
    ["breakfast rush", "froze", "mixed up two tables", "repeated it back", "finding her rhythm"],
    ["purpose of your visit", "round-trip ticket", "carrying anything for anyone else", "cover your expenses"],
    ["a table for two under Demir", "what would you recommend", "doesn't eat meat", "without the sauce", "to share"],
    ["double room with breakfast included", "housekeeping's still getting it ready", "hold your bags", "on your departure day"],
    ["I'd rather walk", "cross at the lights", "walk past", "can't really miss it", "in advance"],
    ["day pass", "central zones", "as many times as I like", "tap it on the yellow reader", "member of staff"]
  ];
  const excluded = [
    ["quiet", "old town", "path"],
    ["laptop", "figures", "automatic"],
    ["cupboard", "drawer", "teenager"],
    ["coins", "customer", "notice"],
    ["tray", "customer", "pleased"],
    ["ticket", "Sunday", "cash"],
    ["waiter", "fish", "soup"],
    ["receptionist", "reservation", "first floor"],
    ["British Museum", "ticket", "library"],
    ["passenger", "station", "gate", "subway"]
  ];
  stories.forEach((story, index) => {
    const terms = story.words.map(item => item[0]);
    for (const term of expected[index]) assert.ok(terms.includes(term), "Story " + (index + 21) + " should retain salient vocabulary: " + term);
    for (const term of excluded[index]) assert.ok(!terms.includes(term), "Story " + (index + 21) + " should not spend a card on obvious setting vocabulary: " + term);
    assert.equal(story.questions.length, 10, "Story " + (index + 21) + " must retain exactly ten questions");
  });
});


test("Context stories 31–40 prioritize useful spoken and situational language", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(30, 40);
  const expected = [
    ["miss my connecting flight", "speak to your airline", "sort out another connection", "charging points"],
    ["Any chance I could", "check out a bit later", "leave my bags here", "keep them in the luggage room"],
    ["Would you rather sit inside or outside", "a bit quieter", "I'll be right back"],
    ["looking for the nearest subway station", "take contactless cards", "easy to spot", "you can't miss it"],
    ["got on the wrong train", "ticket's valid for that route", "if you're not sure", "follow the signs"],
    ["more into history or art", "rather not spend the whole day indoors", "take a river cruise", "book ahead", "have a think"],
    ["return this shirt", "next size up", "try it on", "exchange it", "sort that out"],
    ["make it with oat milk", "would you like it toasted", "a couple of free tables", "bring it over"],
    ["since this morning", "any allergies I should know about", "follow the instructions", "make you drowsy", "if it gets worse"],
    ["has the gate for BA276 changed", "boarding starting soon", "have your passport and boarding pass ready", "have a quick look"]
  ];
  stories.forEach((story, index) => {
    const terms = story.words.map(item => item[0]);
    for (const term of expected[index]) assert.ok(terms.includes(term), "Story " + (index + 31) + " should retain useful language: " + term);
    assert.equal(story.questions.length, 10, "Story " + (index + 31) + " must retain exactly ten questions");
  });
});


test("Context stories 41–50 prioritize reusable spoken language and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(40, 50);
  const expected = {"41":["in that case","made with","nut allergy","I don't want to guess","make sure"],"42":["I'm afraid","No worries","leave my bags here","keep them safe","give me a call","reach you on"],"43":["key card came in","Would you mind writing it down","Not at all","all over the hotel","if you have any trouble","let us know"],"44":["Would you mind taking a photo of us","in the background","a little to the left","just in case","There you go","That'd be lovely"],"45":["booked under","basic cover","extra cover","pay less if","gets damaged","pick the car up"],"46":["one-way fare","tap your card","when you get on","press the stop button","coming up","You can't miss it"],"47":["breakfast included","at weekends","vegetarian options","wholemeal","a bit chilly","I'll sit outside anyway"],"48":["I was hoping for","Would you mind waiting a moment","I don't mind paying","not free until tomorrow","add a note to your booking","move your bags","sorting it out"],"49":["sightseeing bus","one-day or a two-day pass","walking tour","audio guide","the walking tour's separate","hop on and off","go past"],"50":["full insurance cover","basic insurance included","reduces what you'd have to pay","twelve pounds a day","sat nav","bring it back"]}
  const excluded = [
    ["waiter", "cheese", "meat", "fish", "kitchen"],
    ["receptionist", "thirty minutes", "desk", "lounge", "coffee"],
    ["password", "receptionist", "printer", "first floor"],
    ["clock tower", "angle", "tourist"],
    ["customer", "driver's license", "passport", "parking lot"],
    ["passenger", "number 24", "central market", "six stops"],
    ["fruit", "white", "table", "first floor"],
    ["receptionist", "fifth floor", "extra"],
    ["ticket", "Times Square"],
    ["customer", "driver's license", "passport", "space 24"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 41]), "Story " + (i + 41) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 41) + " must retain ten questions");
  });
});


test("Context stories 51–60 prioritize practical expressions and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(50, 60);
  const expected = {"51":["hasn't come out","baggage receipt","file a report","hotel details","as soon as we locate it","reference number","keep you updated"],"52":["comes with","made with","doesn't contain","on the side","That's all"],"53":["room isn't ready yet","make yourself comfortable","keep my bags here","somewhere safe","give me a call"],"54":["won't connect","That's the one","switching your Wi-Fi off and on again","There we go","free for guests"],"55":["around here","across the road","go in through the main entrance","once I'm inside","accessible toilet","clearly marked"],"56":["You're all set","help yourself to the buffet","vegetarian options","cooked vegetables","Just a little","bring it over to your table"],"57":["in the shot","move a little closer together","Got it","just in case","There you go","That'd be great"],"58":["wash and iron","regular service","express option","a little more","pick it up from my room","laundry bag"],"59":["move you to another room","anything quieter","facing away from the road","extra charge","give me a hand with my bags","send someone up"],"60":["put your bag on the belt","take my laptop out","separate tray","take this bottle of water through","I'm afraid not","right line for international flights","wait for my signal","walk through the scanner"]};
  const excluded = [
    ["suitcase", "medium-sized", "deliver"],
    ["waiter", "cheese", "Parmesan", "mushroom risotto"],
    ["receptionist", "twenty more minutes", "lounge"],
    ["receptionist", "network", "gym"],
    ["shopping center", "free", "main entrance", "information desk"],
    ["waiter", "yogurt", "cheese", "table"],
    ["whole building", "fountain", "visitor"],
    ["receptionist", "shirt", "eight dollars"],
    ["receptionist", "sixth floor", "room type"],
    ["laptop", "phone", "keys", "jacket"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 51]), "Story " + (i + 51) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 51) + " must retain ten questions");
  });
});


test("Context stories 61–70 prioritize natural practical language and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(60, 70);
  const expected = {"61":["Not on this bus","get a ticket before you board","takes contactless cards","tap-to-pay cards","let me know when we get to Market Street"],"62":["I'd like to book a walking tour","make sure they wear comfortable shoes","per person","book online","pay here at the desk"],"63":["recommend somewhere good to eat nearby","what kind of food are you after","we'd prefer somewhere quiet","just around the corner","prices are reasonable","gets busy","give it a try tonight"],"64":["a little something for my family","I'll take that one","wrap it for me","gift bag as well","pay cash","here's your change and receipt"],"65":["run boat trips on the river","leaves at half past two","go past the old bridge","get a great view of the castle","open deck upstairs","altogether"],"66":["reservation under Yilmaz","we were expecting you","flight was delayed","I'm afraid it closed at ten","room service is available until midnight","sent up"],"67":["opposite the supermarket","stays open until nine","cross at the traffic lights","five minutes on foot","opening hours are on the door"],"68":["two kilos over the limit","move a few things into your hand luggage","within the limit","after security","flight was on time"],"69":["air conditioning's working","send someone up","filter's blocked","sort it out","cool air started coming through","dealt with it so quickly"],"70":["to share","couldn't finish his pizza","a box for the rest","dessert menu","We're full"]};
  const excluded = [
    ["passenger", "get off", "get a ticket", "board"],
    ["guide", "two and a half hours", "main entrance", "desk"],
    ["recommend", "somewhere", "quiet", "map"],
    ["customer", "assistant", "mug", "postcards"],
    ["tourist", "old bridge", "castle", "water"],
    ["receptionist", "flight", "journey", "menu"],
    ["nearby", "until", "get there", "straight ahead"],
    ["flight", "check-in desk", "staff member", "ticket", "suitcase", "scale"],
    ["checked into", "station", "reception", "technician"],
    ["ordered", "soup", "grilled fish", "mushroom pizza", "waiter", "fresh bread"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 61]), "Story " + (i + 61) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 61) + " must retain ten questions");
  });
});


test("Context stories 71–80 prioritize useful narrative expressions and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(70, 80);
  const expected = {"71":["was just about to leave","realized","already looked everywhere","once more","you're a lifesaver","zipped pocket","headed out"],"72":["on foot","worth seeing","go before lunch","quieter then","followed her directions","better than she'd expected","asked a local"],"73":["a little get-together","Want to come over?","fit in","started talking to","on my own","swapped numbers","looking forward to the next walk"],"74":["departure board","track four","announcement came over the speakers","running five minutes late","shortly after","wait by the entrance","put his bag on the rack","short delay"],"75":["unusually quiet all week","instead of guessing","falling behind","can't handle it","figure it all out","walk you through","parts you're stuck on"],"76":["by the sea","went for a swim","sky turned dark","down the road","had been rescued","swallowing plastic","leave trash on the beach"],"77":["someone else's","You've got to be kidding me","baggage service desk","read out the tag number","reported the same problem","arrange an exchange","swapped cases","relieved"],"78":["haven't seen you in years","catching up","moved back here","should've gotten in touch","grab lunch sometime","swapped numbers","feel familiar again"],"79":["leave it alone for the day","get bored","It's been ages since we played this","nearly as much as she'd expected","turned into a surprisingly peaceful day"],"80":["looking for somewhere","too small for me to read","walk you to the stop","bus pulled in","would've been wandering around for ages","I'm glad I could help"]}
  const excluded = [
    ["kitchen", "table", "front door", "travel bag"],
    ["market", "museum", "bridge", "subway"],
    ["neighbor", "cake", "garden", "hikers"],
    ["ticket", "station", "sandwich", "seat"],
    ["coffee", "manager", "job", "friend"],
    ["apartment", "umbrella", "aquarium", "guide"],
    ["suitcase", "hotel", "airline", "lobby"],
    ["bus", "name", "university days"],
    ["phone", "Sunday", "vegetables", "board game"],
    ["map", "signs", "hospital", "forecourt"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 71]), "Story " + (i + 71) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 71) + " must retain ten questions");
  });
});


test("Context stories 81–90 prioritize useful expressions and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(80, 90);
  const expected = {"81":["a hundred years ago","caught Ben's eye","great-grandfather","checked a few books","showed his parents","just by asking a few questions"],"82":["had no idea where she was","almost dead","tell me how to get to the old bookshop","go past the church","take the next left","five minutes, tops","followed his directions","keep in her bag"],"83":["moved into the apartment upstairs","knocked on their door","let me know if you need anything","moved from another town","about the same age as","swapping tips"],"84":["offered to write a review","make it sound perfect","taken forever to arrive","full picture","being honest","helped them decide","book a table"],"85":["Would you like a hand?","That'd be lovely","around the corner","on the way","following week","you really didn't have to","made my day a lot easier","new connection"],"86":["train north","pass by the window","first time","coastal town","seafood dish","better than I expected","didn't mind","promised herself she'd come back one day"],"87":["had just reached the gate","announcement came over the speakers","because of bad weather","no new time yet","the other end","meal vouchers","there wasn't much she could do","put on her headphones"],"88":["just another Tuesday","an early night","let you spend your birthday quietly","put together a photo album","childhood","catching up with friends","hadn't seen in years","turned out to be"],"89":["signed up for","keep up","hadn't heard before","come too quickly","write it all down","without looking at the notes","goes a long way"],"90":["searched for his booking","confirmation email","confirmation number","different spelling","entered under","these things happen","stayed calm","sorted it out quickly"]};
  const excluded = [
    ["school trip", "museum", "guide", "maps", "library"],
    ["main square", "narrow street", "phone", "owner", "paper map"],
    ["Peter", "box of cookies", "daughter", "best shops"],
    ["restaurant", "staff", "ingredients", "prices", "main course"],
    ["teenager", "bus stop", "shopping bag", "card"],
    ["vacation", "green hills", "villages", "waiter", "photos"],
    ["passengers", "gate", "flight", "airline", "sandwich"],
    ["sister", "old friends", "front door", "dinner"],
    ["teacher", "weekend class", "notebook", "recipe"],
    ["traveler", "hotel", "reception", "surname", "elevator"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 81]), "Story " + (i + 81) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 81) + " must retain ten questions");
  });
});


test("Context stories 91–100 prioritize useful expressions and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(90, 100);
  const expected = {"91":["just a few days","heard a song she knew","used to play it all the time","taught it to me","recorded a short video","ended up being her favorite part"],"92":["exhausted and frustrated","wasn't getting anywhere","too much at once","go over old words","at a time","more confident","slow and steady"],"93":["busy month at work","said yes straight away","riverside path","exactly what I needed","anything but work","in a good way","more days like that"],"94":["was offered a job in another city","move away from his family","pros and cons","moving costs","think it over","accepted the offer","long-term plans"],"95":["earlier than expected","weren't expecting you till tomorrow","train got in early","putting you out","quite enough food","caught up over dinner","turned into a lovely reunion"],"96":["start a small business from home","by hand","never crossed her mind","honest feedback","first order took a while to come in","adjusted her prices","given it a try"],"97":["three weeks abroad","on his way home","leave anything behind","looked through the photos","best part","so welcoming","already thinking about where he might go next"],"98":["only one place left","turn into an argument","Is there any chance you could add another place?","I'm afraid not","weekend group next month","Would that work for you?","share what they learned"],"99":["which one she'd choose","spent in a small village","treated me like one of their own","took me on their favorite walks","plenty of famous places","everyday life","hospitality"],"100":["future self","what do you even write","grateful for","what the next few years would bring","stay curious","open to change","look forward to"]}
  const excluded = [
    ["Paris", "art gallery", "bridge", "street musician", "family"],
    ["English", "teacher", "visitors", "words", "twenty minutes"],
    ["cousin", "villages", "lunch", "birds", "old stone bridge"],
    ["pay", "role", "family", "rent", "responsibilities"],
    ["dinner", "doorbell", "kids", "salad", "pasta"],
    ["office", "decorations", "website", "photos", "items"],
    ["airport", "passport", "wallet", "boarding pass", "cities"],
    ["photography course", "evening group", "organizer", "course"],
    ["magazine", "expensive", "hotel", "pool", "guidebook"],
    ["birthday", "daughter", "language", "friends", "letter"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 91]), "Story " + (i + 91) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 91) + " must retain ten questions");
  });
});


test("Context stories 101–110 prioritize everyday expressions and preserve ten grounded questions", () => {
  const window = {};
  vm.runInNewContext(read("context/stories.js"), { window }, { timeout: 5000 });
  const stories = window.A2_STORIES.slice(100, 110);
  const expected = {"101":["call you back","Nothing urgent","checking if you're coming over","totally forgot","just yourself","plans for the evening"],"102":["line out the door","to go","a couple of minutes","I'm running late","meeting had been moved to ten","for here instead","for once"],"103":["take turns","rolled up his sleeves","started doing the dishes","right next to you","wasn't a big deal","shared the chores"],"104":["We're not going to make it","parking lot around the corner","ticket machine wouldn't work","You've got to be kidding me","Hang on","just as the lights went down","Made it!"],"105":["stopped by her desk","Have you got a minute?","order hasn't arrived","out for delivery","by the end of the day","give them a quick call","sort it out quickly"],"106":["Where did you last have it?","paid for my groceries","wait while she checked behind the counter","handed it in","let out a breath","cancel all his cards"],"107":["Are we still on for Saturday?","take a rain check","coming into town earlier than we thought","Family comes first","Works for me","book a table","Coffee's on me"],"108":["almost midnight","bass kept shaking the walls","early start","Sorry to bother you","Would you mind turning it down a bit?","I didn't realize it was that loud","instead of getting angry"],"109":["delivery is here","Which apartment is it for?","I'm number twenty-one","Sorry about that","sign for it","heavier than I expected","decent coffee"],"110":["are you still coming over tonight?","might be a bit late","What time do you think?","pick up my sister","I'm flexible","on my way","You didn't have to","I wanted to"]};
  const excluded = [
    ["bus", "brother", "name", "time", "dinner"],
    ["coffee shop", "barista", "phone", "seat", "window"],
    ["kitchen", "fridge", "pasta", "sauce", "cupboard"],
    ["traffic", "film", "map", "car", "cinema"],
    ["manager", "customer", "tracking page", "call", "update"],
    ["wallet", "shop", "counter", "cards", "coffee"],
    ["Saturday", "parents", "phone", "day", "table"],
    ["music", "apartment", "man", "night", "sleep"],
    ["driver", "van", "box", "coffee machine", "roommate"],
    ["plates", "table", "cake", "sister", "pizza"]
  ];
  const source = read("shared/data/language-data.js");
  const match = source.match(/window\.CONTEXT_VOCABULARY\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, "Shared Context vocabulary must remain parseable");
  const shared = JSON.parse(match[1]);
  const index = new Map(shared.map(item => [String(item.front).toLowerCase(), item]));
  stories.forEach((story, i) => {
    const terms = story.words.map(([term]) => term);
    assert.equal(JSON.stringify(terms), JSON.stringify(expected[i + 101]), "Story " + (i + 101) + " must use reviewed learner-value cards");
    for (const term of terms) {
      assert.ok(story.text.toLowerCase().includes(term.toLowerCase()), "Card is not grounded: " + term);
      const card = index.get(term.toLowerCase());
      assert.ok(card && card.meaning && card.meaning.trim(), "Missing shared Turkish meaning: " + term);
    }
    for (const term of excluded[i]) assert.ok(!terms.some(item => item.toLowerCase() === term.toLowerCase()), "Over-basic card retained: " + term);
    assert.equal(story.questions.length, 10, "Story " + (i + 101) + " must retain ten questions");
  });
});


test("Every LINGUA page uses a 1px logo-to-content gap without intermediate header rows", () => {
  const theme = read("css/theme.css");
  assert.match(theme, /body\.home-page\s*>\s*\.lingua-site-logo,[\s\S]*?body\.module-page\s*>\s*\.lingua-site-logo\s*\{\s*margin-bottom:1px!important/);
  assert.match(theme, /body\.pathway-page\s*>\s*\.pathway-back-rail,[\s\S]*?body\.context-page\s+\.module-shell\s*>\s*\.story-section-label\s*\{\s*display:none!important/);
  for (const file of ["index.html", "pathway/index.html", "lexis/index.html", "context/index.html"]) {
    const html = read(file);
    assert.ok(html.includes('class="lingua-site-logo"'), file + " must retain the LINGUA logo row");
  }
});


test("Pathway level and lesson labels are plain text without badge frames",()=>{
 const css=read("pathway/css/app-current.css");
 assert.match(css,/PATHWAY labels: plain text on the standard card surface/);
 assert.match(css,/border:0!important;border-radius:0!important;background:transparent!important/);
 assert.doesNotMatch(css,/PATHWAY card colour standard:[\s\S]*?background:#293c58!important/);
});

test("Pathway lesson cards retain level and lesson number but omit progress UI",()=>{
 const source=read("pathway/js/app.js");
 const start=source.indexOf('const group=lessons.map((l,i)');
 const end=source.indexOf('function closeLesson',start);
 const lessonList=source.slice(start,end);
 assert.match(lessonList,/class="pill"/);
 assert.match(lessonList,/l\.level/);
 assert.match(lessonList,/class="lesson-number"/);
 assert.match(lessonList,/String\(i\+1\)/);
 assert.doesNotMatch(lessonList,/lesson-progress|class="status"|SIRADAKİ DERS|Tamamlandı|Devam ediyor/);
 assert.doesNotMatch(lessonList,/"completed"|"current"/);
});

test("Pathway level landing cards match the supplied three-column reference design",()=>{
 const source=read("pathway/js/app.js"),css=read("pathway/css/app-current.css");
 const levelHome=source;
 for(const title of ["Başlangıç (Elementary)","Temel (Pre-Intermediate)","Orta (Intermediate)","Orta Üstü (Upper-Intermediate)"]) assert.ok(levelHome.includes(title));
 assert.match(levelHome,/class="level-card-code"/);
 assert.match(levelHome,/class="level-card-content"/);
 assert.match(levelHome,/class="level-card-title"/);
 assert.match(levelHome,/class="level-description"/);
 assert.match(levelHome,/class="level-count"/);
 assert.match(css,/grid-template-columns:17% minmax\(0,1fr\) 22%/);
 assert.match(css,/grid-auto-rows:184px!important/);
 assert.match(css,/grid-auto-rows:92px!important/);
 assert.match(css,/height:92px!important;min-height:92px!important;max-height:92px!important/);
 assert.match(css,/grid-auto-rows:78px!important/);
 assert.match(css,/height:78px!important;min-height:78px!important;max-height:78px!important/);
 assert.match(css,/grid-template-columns:72px minmax\(0,1fr\) 94px!important/);
 assert.match(css,/border-right:1px solid rgba\(210,226,255/);
 assert.match(css,/border-left:1px solid rgba\(210,226,255/);
});
 


test("Pathway lesson cards remove top inset, reduce height by 20%, and span logo content width",()=>{
 const css=read("pathway/css/app-current.css");
 assert.match(css,/PATHWAY lesson list: align grid to the logo width, remove top inset, and reduce cards by 20%/);
 assert.match(css,/#courseGrid\.level-view\{[\s\S]*?margin:0!important;padding:0!important/);
 assert.match(css,/height:115px!important;min-height:115px!important;max-height:115px!important/);
 assert.match(css,/\.lesson-top:first-child\{[\s\S]*?margin:0!important;padding:0!important/);
});


test("Pathway lesson list aligns card grid to the full logo width and preserves homepage logo gap",()=>{
 const css=read("pathway/css/app-current.css");
 const desktop=read("css/desktop-adaptation.css");
 assert.match(css,/PATHWAY lesson-list alignment: match the logo width and homepage's 1px logo gap/);
 assert.match(css,/is-level-list-view \.module-shell > #courseGrid\.level-view,[\s\S]*?width:100%!important;min-width:0!important;max-width:100%!important/);
 assert.match(css,/margin:0!important;padding:0 0 20px!important/);
 assert.match(desktop,/margin-bottom:\s*14px\s*!important/);
});


test("Pathway lesson header places lesson code in right side of return bar and uses homepage spacing",()=>{
 const js=read("pathway/js/app.js");
 const css=read("pathway/css/app-current.css");
 assert.match(js,/lesson-return top[\s\S]*?lesson-return-code[\s\S]*?\+lessonIntro/);
 assert.doesNotMatch(js,/const lessonIntro='<div class="detail-head"><span class="pill">/);
 assert.match(css,/is-lesson-view > \.lingua-site-logo\{\s*margin-bottom:1px!important/);
 assert.match(css,/lesson-return\.top\{[\s\S]*?margin:0 0 3px!important/);
 assert.match(css,/lesson-return-code\{/);
});


test("Pathway desktop level list uses lesson-page top spacing and 2px card gaps",()=>{
 const css=read("css/desktop-adaptation.css");
 const html=read("pathway/index.html");
 const sw=read("sw.js");
 assert.match(css,/grid-template-columns:\s*repeat\(6,minmax\(0,1fr\)\)\s*!important[\s\S]*?column-gap:\s*4px\s*!important[\s\S]*?row-gap:\s*4px\s*!important[\s\S]*?margin:\s*0 0 14px\s*!important/);
 assert.ok(html.includes("desktop-adaptation.css?v=47"));
 assert.ok((/lingua-platform-v\d+/).test(sw));
 assert.ok(sw.includes("./css/desktop-adaptation.css?v=47"));
});


test("Desktop-wide logo and spacing standard is applied on every page without mobile overrides",()=>{
 const css=read("css/desktop-adaptation.css");
 const sw=read("sw.js");
 assert.ok(css.includes("FINAL DESKTOP SPEC — proportional half-height logo row + six lesson columns."));
 assert.ok(css.includes("width:50% !important;"));
 assert.ok(css.includes("height:auto !important;"));
 assert.ok(css.includes("margin:0 auto 1px !important;"));
 for(const file of ["index.html","pathway/index.html","lexis/index.html","context/index.html"]){
  assert.ok(read(file).includes("desktop-adaptation.css?v=47"),file+" must use the unified desktop stylesheet");
 }
 assert.ok((/lingua-platform-v\d+/).test(sw));
 assert.ok(sw.includes("./css/desktop-adaptation.css?v=47"));
});











test("Pathway opens the Lexis-style independent 630-card tense study screen",()=>{
 const app=read("pathway/js/app.js");
 const html=read("pathway/index.html");
 const css=read("pathway/css/app-current.css");
 const shared=read("shared/data/language-data.js");
 assert.match(app,/function pathwayTenseSourceCards\(\)/);
 assert.match(app,/decks\?\.sentences/);
 assert.match(app,/PATHWAY_TENSE_NAMES\.includes\(String\(card\.meaning\|\|""\)\.split\(" — "\)\[0\]\)/);
 assert.match(app,/Array\.isArray\(window\.TENSE_LESSONS\)\?window\.TENSE_LESSONS:\[\]/);
 assert.doesNotMatch(app,/PATHWAY_TENSE_LESSONS|openTenseLesson|tenseLessonTargets/);
 assert.match(app,/function pathwayTenseExplanationHtml/);
 assert.match(app,/function pathwayTenseRender/);
 assert.match(app,/let pathwayTenseName=null/);
 assert.ok(app.includes("Tüm zamanlar</option>"));
 assert.ok(app.includes("const content=selected?stats+explanation+cardHtml:introduction;"));
 assert.ok(app.includes("13 Zaman ve Gelecek Yapıları"));
 assert.ok(app.includes("Önce yukarıdaki listeden bir zaman seç"));
 assert.ok(app.includes("renderTenseStudyView();"));
 assert.ok(app.includes('level-card-title\">Zamanlar</strong>'));
 assert.match(app,/data-tense-flip/);
 assert.doesNotMatch(app,/data-tense-known/);
 assert.doesNotMatch(app,/data-tense-unknown/);
 assert.match(app,/pathway-tense-study-progress-v1/);
 assert.match(app,/pathwayTenseRender\(\);/);
 assert.ok(css.includes(".tense-study-explanation"));
 assert.ok(!css.includes(".tense-lesson-window"));
 assert.ok(css.includes(".tense-study-flashcard"));
 assert.ok(css.includes("#courseGrid.level-view > .tense-study-shell"));
 assert.ok(css.includes("overflow-wrap:anywhere"));
 assert.ok(html.includes("app-current.css?v=42"));
 assert.ok(html.match(/app\.js\?v=\d+/));
 assert.ok(read("sw.js").match(/lingua-platform-v\d+/));
 assert.ok(/pathway\/js\/app\.js\?v=\d+/.test(read("sw.js")));
 assert.ok(!html.includes("tense-lessons.js"));
 assert.ok(!read("sw.js").includes("tense-lessons.js"));
 assert.ok(shared.includes("window.DECKS={"));
 const tenseCardCount=(shared.match(/"meaning":"(?:Simple Present|Present Continuous|Simple Past|Past Continuous|Present Perfect|Present Perfect Continuous|Past Perfect|Past Perfect Continuous|Future Simple.{0,8}|Be going to|Future Continuous|Future Perfect|Future Perfect Continuous) —/g)||[]).length;
 assert.equal(tenseCardCount,630);
});


test("A2 Past Continuous follows the learner-approved comprehensive explanation format",()=>{
 const source=read("pathway/js/lesson-data.js");
 const start=source.indexOf('"id":"a2-core-05"');
 const end=source.indexOf('"id":"a2-core-06"',start);
 assert.ok(start>=0 && end>start,"Active A2 Past Continuous lesson must exist in the single lesson-data source");
 const lesson=source.slice(start,end);
 for(const phrase of ["Was / Were + V-ing (Past Continuous Tense): Geçmişte Devam Eden Zaman","Past Continuous ne anlatır?","Olumlu cümle: was / were + V-ing","Olumsuz cümle, soru ve kısa cevaplar","When ve while","Past Simple farkı","was / were + V-ing","Yes, I was. / No, I wasn't.","I was driving when it started to snow.","Kar yağmaya başladığında araba kullanıyordum.","Dün saat 20.00"]) assert.ok(lesson.includes(phrase),"Missing approved teaching detail: "+phrase);
 const units=lesson.slice(lesson.indexOf('"units":['),lesson.indexOf('],"quiz"',lesson.indexOf('"units":[')));
 assert.equal((units.match(/"topic":/g)||[]).length,5,"Past Continuous must have five distinct teaching sections");
});
test("Pathway tense study uses Lexis source data only, without generated lesson or quiz fallbacks",()=>{
 const app=read("pathway/js/app.js");
 const html=read("pathway/index.html");
 const sw=read("sw.js");
 assert.match(app,/window\.TENSE_LESSONS/);
 assert.match(app,/window\.LINGUA_DATA\?\.getDecks\?\.\(\)\s*\|\|\s*window\.DECKS/);
 assert.doesNotMatch(app,/window\.PATHWAY_TENSE_LESSONS|openTenseLesson|tenseLessonTargets|data-tense-lesson/);
 assert.doesNotMatch(html,/tense-lessons\.js/);
 assert.doesNotMatch(sw,/tense-lessons\.js/);
 assert.match(app,/const PATHWAY_TENSE_NAMES=\(Array\.isArray\(window\.TENSE_LESSONS\)\?window\.TENSE_LESSONS:\[\]\)\.map/);
});


test("Pathway tense cards omit known/unknown controls and keep navigation",()=>{
 const app=read("pathway/js/app.js");
 assert.doesNotMatch(app,/data-tense-known|data-tense-unknown|pathwayTenseMark|tense-study-card-actions|Öğrenilen:/);
 assert.match(app,/data-tense-prev/);
 assert.match(app,/data-tense-next/);
 assert.match(app,/data-tense-flip/);
});


test("Pathway tense study hides the card position and learned progress row",()=>{
 const app=read("pathway/js/app.js");
 assert.doesNotMatch(app,/tense-study-stats|Öğrenilen:/);
 assert.match(app,/const stats="";/);
});


test("desktop logo row is half-height without SVG distortion and Pathway level list uses six columns",()=>{
 const css=read("css/desktop-adaptation.css");
 assert.ok(css.includes("FINAL DESKTOP SPEC — proportional half-height logo row + six lesson columns."));
 assert.ok(css.includes("width:50% !important;"));
 assert.ok(css.includes("height:auto !important;"));
 assert.ok(css.includes("margin:0 auto 1px !important;"));
 assert.ok(css.includes("background:#060b45 !important;"));
 assert.ok(css.includes("grid-template-columns:repeat(6,minmax(0,1fr)) !important;"));
 assert.ok(css.includes("margin:0 0 14px !important;"));
 const pathway=read("pathway/index.html");
 assert.ok(pathway.includes("grid-template-columns:repeat(6,minmax(0,1fr))!important;"));
 assert.match(css,/margin:\s*0 0 14px\s*!important/);
 for(const file of ["index.html","pathway/index.html","lexis/index.html","context/index.html"]){
  assert.ok(read(file).includes("desktop-adaptation.css?v=47"),file+" must load the corrected desktop stylesheet");
 }
});


test("Pathway desktop level list uses six cards per row, 2px equal gaps, a 14px return gap, and lower-right logo label",()=>{
 const css=read("css/desktop-adaptation.css");
 const html=read("pathway/index.html");
 assert.match(css,/grid-template-columns:\s*repeat\(6,minmax\(0,1fr\)\)\s*!important/);
 assert.match(css,/column-gap:\s*4px\s*!important/);
 assert.match(css,/row-gap:\s*4px\s*!important/);
 assert.match(css,/margin:\s*0 0 14px\s*!important/);
 assert.match(css,/right:\s*50%\s*!important/);
 assert.match(css,/bottom:\s*30\.8%\s*!important/);
 assert.match(css,/font-size:\s*6\.5px\s*!important/);
 assert.match(html,/grid-template-columns:\s*repeat\(6,minmax\(0,1fr\)\)\s*!important/);
 assert.ok(html.includes("desktop-adaptation.css?v=47"));
 assert.ok(read("sw.js").includes("./css/desktop-adaptation.css?v=47"));
});


test("PATHWAY centralized lesson registry validates authored content and overlays by stable ID", () => {
  const window = {};
  vm.runInNewContext(read("pathway/js/lesson-content.js"), { window }, { timeout: 5000 });
  const api = window.PATHWAY_LESSON_CONTENT_API;
  assert.ok(api, "central lesson-content API must be available");
  assert.equal(api.schemaVersion, 2);
  const incomplete = {
    id: "a1-test", title: "Test", goal: "A goal",
    explanation: "Too short",
    examples: [],
    quiz: []
  };
  assert.ok(api.validateLesson(incomplete).length >= 3, "incomplete lessons must fail validation");
  const lesson = {
    id: "a1-test",
    title: "Present Simple in daily life",
    goal: "Talk about routines and repeated actions.",
    explanation: "Present Simple is used for habits, routines and facts. The subject determines whether the verb takes -s or -es. Questions and negatives use do or does, and the main verb stays in its base form after these auxiliaries.",
    examples: [
      ["I walk to work every day.", "Her gün işe yürüyerek giderim."],
      ["She works near the station.", "İstasyonun yakınında çalışır."],
      ["We don't eat late.", "Geç saatte yemek yemeyiz."],
      ["Does he drive to work?", "İşe arabayla mı gider?"]
    ],
    quiz: [{
      question: "She ___ near here.",
      options: ["live", "lives", "living"],
      answer: 1,
      explanation: "She üçüncü tekil şahıstır; olumlu cümlede fiile -s gelir."
    }, {
      question: "They ___ coffee.",
      options: ["doesn't drink", "don't drink", "not drink"],
      answer: 1,
      explanation: "They ile olumsuz yardımcı fiil don't kullanılır."
    }, {
      question: "___ your brother work here?",
      options: ["Do", "Does", "Is"],
      answer: 1,
      explanation: "Your brother tekil üçüncü şahıstır; does kullanılır."
    }, {
      question: "I ___ get up early on Sundays.",
      options: ["doesn't", "am not", "don't"],
      answer: 2,
      explanation: "I ile Present Simple olumsuzunda don't kullanılır."
    }, {
      question: "Water ___ at 100°C.",
      options: ["boil", "boils", "is boiling"],
      answer: 1,
      explanation: "Genel bilimsel gerçek Present Simple ile anlatılır."
    }]
  };
  assert.deepEqual(Array.from(api.validateLesson(lesson)), []);
  api.registerLesson(lesson);
  const target = { id: "a1-test", title: "Legacy title", goal: "Legacy goal", examples: [], quiz: [] };
  api.applyToLegacyLessons([target]);
  assert.equal(target.title, lesson.title);
  assert.equal(target.explain, lesson.explanation);
  assert.equal(target.examples.length, 4);
  assert.equal(target.quiz.length, 5);
  assert.equal(target.pathwayAuthored, true);
  assert.equal(api.getLesson("a1-test").id, "a1-test");
});

test("PATHWAY lesson registry loads before the app runtime", () => {
  const html = read("pathway/index.html");
  const registry = html.indexOf("./js/lesson-content.js");
  const data = html.indexOf("./js/lesson-data.js");
  const engine = html.indexOf("./js/lesson-engine.js");
  const app = html.indexOf("./js/app.js");
  assert.ok(registry >= 0 && data > registry && engine > data && app > engine,
    "content registry, single lesson data source, and app runtime must load in order");
  assert.match(html, /lesson-data\.js\?v=11/);
  assert.match(html, /lesson-engine\.js\?v=6/);
  assert.match(html, /app\.js\?v=151/);
});


test("Lexis word deck renders without a removed pronoun filter and hides the empty picker", () => {
 const app=read("lexis/js/app.js");
 const html=read("lexis/index.html");
 assert.doesNotMatch(app, /\$\('pronounTypeFilter'\)\.addEventListener/);
 assert.match(app, /picker\.style\.display=deck==='words'\?'none':'block'/);
 assert.match(html, /app\.js\?v=61/);
 assert.match(read("sw.js"), /lingua-platform-v436/);
});
