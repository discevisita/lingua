const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
function load(file, window = {}) {
  vm.runInNewContext(read(file), { window }, { timeout: 15000 });
  return window;
}
test("Stage 2 restores all 25 reviewed Oxford 3000 batch-7 cards and frequency order", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  const cards = window.DECKS.words.filter(card => card.expansionBatch === "2026-12-08-07");
  assert.equal(cards.length, 25);
  assert.equal(window.DECKS.words.length, 1658);
  const examples=window.DECKS.words.map(card=>String(card.example||"").trim().toLowerCase().replace(/\\s+/g," ").replace(/[.!?…]+$/,"")).filter(Boolean);
  assert.equal(new Set(examples).size,examples.length,"Word cards must not reuse the same example sentence");
  for (const deck of ["verbs","sentences"]) {
    const normalized=window.DECKS[deck].map(card=>String(card.example||"").trim().toLowerCase().replace(/\\s+/g," ").replace(/[.!?…]+$/,"")).filter(Boolean);
    assert.equal(new Set(normalized).size,normalized.length,deck+" cards must not reuse example sentences");
  }

  const exampleByFront=new Map(window.DECKS.words.map(card=>[String(card.front).trim().toLowerCase(),card.example]));
  assert.ok(exampleByFront.get("apartment")?.includes("apartment"));
  assert.ok(exampleByFront.get("mist")?.includes("mist"));
  assert.ok(exampleByFront.get("pronunciation")?.includes("pronunciation"));

  const fronts = window.DECKS.words.map(card => String(card.front).trim().toLowerCase());
  assert.equal(new Set(fronts).size, fronts.length);
  const ids = window.DECKS.words.map(card => card.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(cards.every(card => card.source === "Oxford 3000 (American English)" && card.frequencySource === "SUBTLEX-US" && card.id));
  const priority = window.WORD_DISPLAY_PRIORITY.map(value => String(value).trim().toLowerCase());
  const prioritySet = new Set(priority);
  const singleWordFronts = window.DECKS.words.filter(card => !/\s/.test(card.front)).map(card => card.front.toLowerCase());
  assert.ok(singleWordFronts.every(front => prioritySet.has(front)), "Every single-word card must have a priority entry");
  assert.equal(new Set(priority).size, priority.length);
  const counts = new Map(window.DECKS.words.filter(card => Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US").map(card => [String(card.front).trim().toLowerCase(), card.frequencyCount]));
  const ranked = priority.filter(front => counts.has(front));
  for (let i = 1; i < ranked.length; i++) assert.ok(counts.get(ranked[i - 1]) >= counts.get(ranked[i]), "SUBTLEX-US order must be descending");
});
test("Stage 2 corrects twelve legacy card POS labels and all batch-7 taught senses", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-stage2-content.js", window);
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  const expected = { hidden: "adjective", beside: "preposition", toasted: "adjective", dressing: "noun", housekeeping: "noun", cathedral: "noun", chose: "verb", hiking: "noun", frustrated: "adjective", refreshed: "adjective", grilled: "adjective", icing: "noun" };
  for (const [front, category] of Object.entries(expected)) {
    const card = window.DECKS.words.find(item => item.front.toLowerCase() === front);
    assert.equal(card?.category, category, front + " card POS");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.category, category, front + " metadata POS");
  }
  const exampleChecks = {
    year: ["I was born in the year 1990.", "1990 yılında doğdum."],
    rack: ["Put your suitcase on the rack above your seat.", "Bavulunu koltuğunun üzerindeki rafa koy."],
    roundabout: ["There’s a new roundabout at the entrance to the neighborhood.", "Mahallenin girişinde yeni bir döner kavşak var."],
    surprise: ["The news surprised everyone.", "Haber herkesi şaşırttı."],
    confirm: ["Please confirm your reservation by email.", "Lütfen rezervasyonunuzu e-postayla teyit edin."],
    up: ["Please stand up when your name is called.", "Adın söylendiğinde lütfen ayağa kalk."],
    allergic: ["I’m allergic to peanuts.", "Yer fıstığına alerjim var."],
    nut: ["She added chopped nuts to the salad.", "Salataya doğranmış kuruyemiş ekledi."],
    mist: ["A thin mist covered the hills this morning.", "Bu sabah tepeleri ince bir sis kapladı."],
    cross: ["Look both ways before you cross the street.", "Karşıya geçmeden önce iki yöne de bak."],
    hidden: ["The hidden note was under the book.", "Gizli not kitabın altındaydı."],
    beside: ["I left my keys beside the door.", "Anahtarlarımı kapının yanına bıraktım."],
    toasted: ["I like toasted bread with butter.", "Tereyağlı kızarmış ekmeği severim."],
    dressing: ["Would you like dressing on your salad?", "Salatanızın üzerine sos ister misiniz?"],
    housekeeping: ["Housekeeping is still cleaning your room.", "Kat hizmetleri odanızı hâlâ temizliyor."],
    cathedral: ["The tour starts outside the main entrance of the cathedral.", "Tur, katedralin ana girişinin dışında başlıyor."],
    chose: ["She chose the vegetable soup instead of the chicken sandwich.", "Tavuklu sandviç yerine sebze çorbasını seçti."],
    hiking: ["Hiking is a fun way to explore the area.", "Doğa yürüyüşü bölgeyi keşfetmenin eğlenceli bir yoludur."],
    frustrated: ["After two weeks, he felt tired and frustrated because he could not remember every new word.", "İki hafta sonra her yeni kelimeyi hatırlayamadığı için kendini yorgun ve bunalmış hissediyordu."],
    refreshed: ["After a good night’s sleep, I felt refreshed.", "İyi bir gece uykusundan sonra kendimi yenilenmiş hissettim."],
    grilled: ["We ordered grilled chicken and a side salad.", "Izgara tavuk ve yanında salata söyledik."],
    icing: ["At home, Sophie lifted the lid and stared at the words on the icing.", "Evde Sophie kapağı kaldırıp kremanın üzerindeki yazıya baktı."]
  };
  for (const [front, [example, translation]] of Object.entries(exampleChecks)) {
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.example, example, front + " example");
    assert.equal(card?.translation, translation, front + " Turkish translation");
  }
  const officialLevels = { engineer:"A2", bar:"A1", truck:"A1", upon:"B1", within:"B1", pants:"A1", treat:"B1", van:"B2", tight:"B1" };
  for (const [front, level] of Object.entries(officialLevels)) {
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.level, level, front + " Oxford CEFR");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level, level, front + " filter CEFR");
  }
  const batch7 = { east:"noun", trial:"noun", spirit:"noun", willing:"adjective", risk:"noun", possibly:"adverb", rain:"noun", cousin:"noun", cream:"noun", excited:"adjective", breathe:"verb", enemy:"noun", beauty:"noun", rule:"noun", victim:"noun", friday:"noun", driver:"noun", trick:"noun", destroy:"verb", apart:"adverb", pool:"noun", dressed:"adjective", knife:"noun", weapon:"noun", restaurant:"noun" };
  for (const [front, category] of Object.entries(batch7)) {
    const card = window.DECKS.words.find(item => item.front.toLowerCase() === front);
    assert.equal(card?.category, category, front + " batch-7 card POS");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.category, category, front + " batch-7 metadata POS");
  }
  const batch7Levels = { east:"A1", trial:"B2", spirit:"B1", willing:"B2", risk:"B1", possibly:"B1", rain:"A1", cousin:"A1", cream:"A1", excited:"A1", breathe:"B1", enemy:"B1", beauty:"B1", rule:"A1", victim:"B1", friday:"A1", driver:"A1", trick:"B1", destroy:"A2", apart:"B1", pool:"A1", dressed:"B1", knife:"A2", weapon:"B1", restaurant:"A1" };
  for (const [front, level] of Object.entries(batch7Levels)) {
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.level,level,front+" Oxford CEFR level");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level,level,front+" Oxford CEFR metadata");
  }
  const posMismatches=window.DECKS.words.filter(card=>{const meta=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()];return meta?.category&&card.category&&meta.category!==card.category;});
  const cefrMismatches=window.DECKS.words.filter(card=>{const meta=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()];return meta?.level&&card.level&&meta.level!==card.level;});
  assert.equal(posMismatches.length,0,posMismatches.map(card=>card.front).join(", "));
  assert.equal(cefrMismatches.length,0,cefrMismatches.map(card=>card.front).join(", "));
});
test("Stage 2 classifies all 569 verb and pattern records with reviewed POS and matching filter metadata", () => {
  const window=load("shared/data/language-data.js");
  load("shared/data/lexis-filter-metadata.js",window);
  load("shared/data/lexis-stage2-metadata.js",window);
  const verbs=window.DECKS.verbs;
  assert.equal(verbs.length,569);
  const actual={};
  for(const card of verbs){
    const key=String(card.front).trim().toLowerCase();
    const category=window.LEXIS_FILTER_METADATA[key]?.category;
    assert.ok(category,"Missing reviewed POS metadata: "+card.front);
    actual[category]=(actual[category]||0)+1;
    if(card.category)assert.equal(card.category,category,"Inline/filter POS mismatch: "+card.front);
  }
  const allowed=new Set(["verb","phrasal","grammar","other","noun"]);
  assert.ok(Object.keys(actual).every(category=>allowed.has(category)),"Unexpected POS category: "+Object.keys(actual).join(", "));
  assert.equal(Object.values(actual).reduce((sum,count)=>sum+count,0),569);
  assert.equal(actual.verb,342);
  assert.equal(actual.phrasal,168);
  assert.equal(actual.grammar,46);
  assert.equal(actual.other,7);
  assert.equal(actual.noun,6);
});
test("Stage 2 preserves noun and verb senses for shared headwords in both filters", () => {
  const window=load("shared/data/language-data.js");
  load("shared/data/lexis-filter-metadata.js",window);
  load("shared/data/lexis-stage2-metadata.js",window);
  const dual=["answer","break","change","form","offer","order","place","point","train","watch","cover","fall","work","love","support","report","plan","return","turn","move","help","wish","show","call","act","dream","record"];
  for(const front of dual){
    const categories=window.LEXIS_FILTER_METADATA[front]?.categories;
    assert.ok(Array.isArray(categories),front+" must preserve its reviewed multiple POS memberships");
    assert.ok(categories.includes("noun")&&categories.includes("verb"),front+" must be searchable as noun and verb");
  }
  assert.equal(window.LEXIS_FILTER_METADATA.place.category,"noun");
  assert.equal(window.LEXIS_FILTER_METADATA.train.category,"noun");
});
test("Stage 2 fills only Oxford-verified CEFR levels for inflected word-card forms", () => {
  const window=load("shared/data/lexis-filter-metadata.js");
  load("shared/data/lexis-stage2-metadata.js",window);
  const expected={
    these:"A1",coins:"A2",curtains:"B1",seeds:"B1",strangers:"B1",vegetables:"A1",
    nuts:"A2",ingredients:"B1",forgotten:"A1",downloaded:"A2",disagreed:"A2",
    fitted:"A2",folded:"B1",marked:"A2",chose:"A1",removed:"B1",shining:"B1",
    delayed:"B2",nearest:"A1",disliked:"B1",quieter:"A1"
  };
  for(const [front,level] of Object.entries(expected)){
    const metadata=window.LEXIS_FILTER_METADATA[front];
    assert.equal(metadata?.level,level,front+" Oxford CEFR");
    assert.match(metadata?.levelSource||"",/Oxford 3000 American English/);
  }
});
test("Stage 2 POS audit includes all 162 reviewed entries including the demonstrative these", () => {
  const window = load("shared/data/lexis-filter-metadata.js");
  load("shared/data/lexis-stage2-metadata.js", window);
  load("shared/data/lexis-pos-audit.js", window);
  const audit = window.LEXIS_POS_AUDIT;
  assert.equal(audit.uniqueUnclassifiedCount, 0);
  assert.equal(audit.reviewedCount, 162);
  assert.equal(audit.entries.length, 162);
  assert.equal(new Set(audit.entries.map(item => item.front.toLowerCase())).size, 162);
  const these = audit.entries.find(item => item.front.toLowerCase() === "these");
  assert.equal(these?.category, "other");
  assert.equal(window.LEXIS_FILTER_METADATA.these.category, "other");
  assert.ok(audit.entries.every(item => item.status === "reviewed"));
});
test("All 569 verb and pattern records have reviewed POS metadata without guessed CEFR", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  const verbs = window.DECKS.verbs;
  assert.equal(verbs.length, 569);
  const missing = verbs.filter(card => !window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()]?.verbCategory);
  assert.equal(missing.length, 0, missing.map(card=>card.front).join(", "));
  const counts = verbs.reduce((out, card) => {
    const category=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()].verbCategory;
    out[category]=(out[category]||0)+1;
    return out;
  }, {});
  const allowedCategories=new Set(["verb","phrasal","grammar","other","noun"]);
  assert.ok(Object.keys(counts).every(category=>allowedCategories.has(category)),"Unexpected POS category: "+Object.keys(counts).join(", "));
  assert.equal(Object.values(counts).reduce((sum,count)=>sum+count,0),569);
  const verbSenseCounts=verbs.reduce((out,card)=>{
    const category=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()]?.verbCategory;
    assert.ok(category,"Missing verb-dataset POS: "+card.front);
    out[category]=(out[category]||0)+1;
    return out;
  },{});
  assert.deepEqual(verbSenseCounts,{verb:348,phrasal:168,grammar:46,other:7});
  const nounHeadwordVerbSense=verbs.filter(card=>{
    const meta=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()];
    return meta.category==="noun"&&meta.verbCategory==="verb";
  });
  assert.equal(nounHeadwordVerbSense.length,6);
  const taxonomyWindow=load("shared/data/lexis-filter-taxonomy.js",window);
  const groups=taxonomyWindow.LEXIS_FILTER_TAXONOMY.verbGroups;
  const groupCounts=Object.fromEntries(Object.entries(groups).map(([name,fronts])=>[name,fronts.length]));
  assert.equal(groupCounts["Physical Actions"],83);
  assert.equal(groupCounts["Daily Life"],97);
  assert.equal(groupCounts["Mental & Communication"],81);
  assert.equal(groupCounts["State & Change"],104);
  const groupedFronts=Object.values(groups).flat().map(front=>front.toLowerCase());
  assert.equal(groupedFronts.length,365);
  assert.equal(new Set(groupedFronts).size,365);
  assert.ok(groupedFronts.every(front=>verbs.some(card=>card.front.toLowerCase()===front)));
  assert.equal(verbs.filter(card=>!groupedFronts.includes(card.front.toLowerCase())).length,204);
  for (const front of ["offer","cover","point","place","form","train"]) {
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.verbCategory, "verb", front + " verb sense");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.category, "noun", front + " noun sense retained");
  }
  const missingLevel = verbs.filter(card => !card.level && !window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()]?.level);
  assert.equal(missingLevel.length, 316);
});
test("Stage 2 keeps POS and Oxford CEFR aligned across words, verbs, sentences and spoken cards", () => {
  const window = load("shared/data/language-data.js");
  load("shared/data/lexis-filter-metadata.js", window);
  load("shared/data/lexis-stage2-content.js", window);
  load("shared/data/lexis-stage2-metadata.js", window);
  const collections = [...window.DECKS.words, ...window.DECKS.verbs, ...window.DECKS.sentences, ...window.SPOKEN_SUPPLEMENT];
  const mismatches = collections.flatMap(card => {
    const metadata=window.LEXIS_FILTER_METADATA[String(card.front).trim().toLowerCase()]||{};
    const issues=[];
    if(metadata.category&&card.category&&metadata.category!==card.category)issues.push(card.front+" POS");
    if(metadata.level&&card.level&&metadata.level!==card.level)issues.push(card.front+" CEFR");
    return issues;
  });
  assert.deepEqual(mismatches, []);
  const levels = { towel:"A2", unlikely:"B2", concern:"B2", respond:"A2", persuade:"B1", indicate:"B1", hesitate:"B2", interrupt:"B2" };
  for(const [front,level] of Object.entries(levels)){
    const card=collections.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.level,level,front+" official Oxford CEFR");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level,level,front+" filter CEFR");
  }
  assert.equal(window.LEXIS_FILTER_METADATA.whenever.level,"B2");
  assert.equal(window.LEXIS_FILTER_METADATA.though.level,"B2");
  for(const [front,category] of Object.entries({center:"noun",damn:"interjection",whenever:"conjunction",though:"conjunction"})){
    const card=collections.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.category,category,front+" taught-sense POS");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.category,category,front+" filter POS");
  }
  assert.equal(window.LEXIS_FILTER_METADATA.center.verbGroup,null);
  const verifiedC1=["absence","acceptance","adaptation","admission","appreciation","beneath","citizenship","establishment","glance","handful","logic","machinery","maintenance","marketplace","persistent","reflection","reform","decision-making","buddy","melody","reminder","meaningful","coastal","bench","lobby","overlooking"];
  for(const front of verifiedC1){
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.officialCefr,"C1",front+" official Oxford 5000 CEFR");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.officialCefrSource,"Oxford 5000 (American English)",front+" C1 source provenance");
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.ok(!["A1","A2","B1","B2"].includes(card?.level),front+" must not be forced into A1-B2");
  }
  for(const [front,headword,source] of [["discounted","discount",'Oxford 3000 American English; inflected form mapped to headword "discount"'],["unfolded","unfold",'Oxford 5000 American English; inflected form mapped to headword "unfold"']]){
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.level,"B2",front+" CEFR from "+headword);
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level,"B2",front+" metadata level");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.levelSource,source,front+" headword mapping provenance");
  }
  for(const front of ["mechanism","membership"]){
    const card=window.DECKS.words.find(item=>item.front.toLowerCase()===front);
    assert.equal(card?.level,"B2",front+" Oxford 5000 level");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.level,"B2",front+" metadata level");
    assert.equal(window.LEXIS_FILTER_METADATA[front]?.levelSource,"Oxford 5000 (American English)",front+" source provenance");
  }
});
test("Stage 2 app preserves distinct homograph meanings and multiple POS memberships", () => {
  const app = read("lexis/js/app.js");
  assert.match(app, /explicitWordCategoriesByFront/);
  assert.match(app, /verbCategory=window\.LEXIS_FILTER_METADATA/);
  assert.match(app, /card\.categories=/);
  assert.match(app, /categories\.includes\(type\)/);
  assert.match(app, /Ayrıca fiil kullanımında:/);
});
test("Stage 2 scripts load in all modules and are included in the service-worker cache", () => {
  assert.match(read("lexis/index.html"), /lexis-stage2-content\.js\?v=2/);
  assert.match(read("context/index.html"), /lexis-stage2-content\.js\?v=2/);
  assert.match(read("pathway/index.html"), /lexis-stage2-content\.js\?v=2/);
  const html = read("lexis/index.html"), sw = read("sw.js");
  assert.match(html, /lexis-stage2-metadata\.js\?v=2/);
  assert.match(html, /app\.js\?v=40/);
  assert.match(sw, /lingua-platform-v190/);
  assert.match(sw, /lexis-stage2-content\.js\?v=2/);
  assert.match(sw, /lexis-stage2-content\.js\?v=2/);
  assert.match(sw, /lexis-stage2-metadata\.js\?v=2/);
});
