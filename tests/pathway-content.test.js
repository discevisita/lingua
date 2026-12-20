"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadApi() {
  const window = {};
  const source = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-content.js"), "utf8");
  vm.runInNewContext(source, { window, Object, Array, Set, String, Number, TypeError, Error, JSON });
  return window.PATHWAY_LESSON_CONTENT_API;
}

test("composes every active level into one stable-ID catalogue", () => {
  const api = loadApi();
  const lessons = [
    { id:"a1-01", level:"A1", title:"Present Simple", goal:"Explain routines clearly.", explain:"A sufficiently detailed explanation of the present simple for everyday routines and facts.", examples:[["I work.","Çalışırım."]], quiz:[{q:"Choose",opts:["work","works"],a:0,why:"I takes the base form."}], units:[{e:"Use it for habits.",x:[["She works.","O çalışır."]]}] },
    { id:"b2-01", level:"B2", title:"Reported speech", goal:"Report what people said.", explain:"Reported speech moves a speaker's words into a new reporting context.", examples:[["He said he was tired.","Yorgun olduğunu söyledi."]], quiz:[] }
  ];
  const topicDetails = { "a1-01":[["Natural use","V1 / V-s",[["Do you work?","Çalışıyor musun?"]]]] };
  const topicCoaching = { "a1-01":[["Use do/does in questions."]] };
  const topicClarity = {};
  const quizExtension = { "a1-01":[{q:"Does she work?",opts:["Yes, she does.","Yes, she do."],a:0,why:"Does pairs with does."}] };
  const catalog = api.composeCatalog(lessons,{topicDetails,topicCoaching,topicClarity,quizExtension});
  assert.equal(catalog.total,2);
  assert.deepEqual(Object.keys(catalog.levels).sort(),["A1","B2"]);
  assert.equal(api.getLesson("a1-01").examples.length,3);
  assert.equal(api.getLesson("a1-01").quiz.length,2);
  assert.equal(lessons[0].content.id,"a1-01");
  assert.equal(topicDetails["a1-01"][0][0],"Natural use");
  assert.equal(api.getCoverage().total,2);
});

test("rejects incomplete authored lessons and invalid quiz answer indexes", () => {
  const api = loadApi();
  assert.throws(() => api.registerLesson({id:"a1-bad",title:"Bad",goal:"Goal",explanation:"Too short"}), /Invalid PATHWAY lesson/);
  const base = {
    id:"a1-good",title:"A complete lesson",goal:"Use the target naturally.",
    explanation:"This is a detailed explanation with enough words to describe when and how the structure is used in everyday English.",
    examples:[["I work.","Çalışırım."],["She works.","O çalışır."],["We work.","Çalışırız."],["They work.","Çalışırlar."]],
    quiz:Array.from({length:5},(_,i)=>({question:"Question "+i,options:["A","B"],answer:0,explanation:"Because A is correct."}))
  };
  base.quiz[0].answer=4;
  assert.throws(() => api.registerLesson(base), /invalid answer/);
});

test("rejects duplicate or missing stable lesson IDs", () => {
  const api = loadApi();
  assert.throws(() => api.composeCatalog([{id:"same",level:"A1"},{id:"same",level:"A2"}]), /duplicate PATHWAY lesson ID/);
});


test("PATHWAY explanation renderer keeps natural topic flow without numbered generic stages", () => {
  const window = {};
  const engineSource = fs.readFileSync(path.join(__dirname, "../pathway/js/lesson-engine.js"), "utf8");
  vm.runInNewContext(engineSource, { window, Object, Array, Set, String, Number, TypeError, Error, JSON });
  const engine = window.PATHWAY_LESSON_ENGINE;
  const lesson = {
    id: "b1-render-test",
    title: "Past Continuous in a real situation",
    topics: ["An action in progress in the past"],
    units: [{
      topic: "An action in progress in the past",
      e: "When you describe what was happening at a particular moment in the past, you use this form. The action was already in progress at that point.",
      f: "Subject + was / were + verb-ing",
      c: "Compare the background action with the shorter event that happened during it.",
      m: "Do not use did before the -ing form; the past form of be carries the tense.",
      t: "Describe what you were doing when someone called you."
    }]
  };
  const html = engine.renderB1B2Lesson(lesson, {}, {}, engine.windowTitles);
  assert.match(html, /<h5>An action in progress in the past<\/h5>/);
  assert.match(html, /Subject \+ was \/ were \+ verb-ing/);
  assert.match(html, /Compare the background action/);
  assert.match(html, /Do not use did/);
  assert.match(html, /Describe what you were doing/);
  assert.doesNotMatch(html, /<h6>|<h5>1\./);
  assert.doesNotMatch(html, /Cümle nasıl kurulur\?|Kullanım ve anlam|Dikkat edilmesi gereken nokta|Kendin dene/);
  assert.match(html, /Konu Anlatımı/);
  assert.match(html, /Örnekler/);
});
