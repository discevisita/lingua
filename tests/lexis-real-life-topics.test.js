"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");

test("Lexis phrase deck exposes the approved real-life hierarchy without moving source cards",()=>{
 const html=read("lexis/index.html"),app=read("lexis/js/app.js"),css=read("lexis/css/app.css");
 for(const label of ["Seyahat, Turizm ve Günlük Hizmetler","Polis, turizm, restoran","Günlük Sosyal İletişim","Rica, Nezaket ve Yardım","Fikirler ve Görüşler","Planlama ve Zaman","Soru Sorma ve Anlama","Telefon ve İletişim","Bağlaçlar ve İfade Yapıları"]) assert.ok(html.includes(label), "missing UI label: "+label);
 for(const fn of ["phraseDomainFor","phraseSubdomainFor","renderPhraseWorkspace"]) assert.match(app,new RegExp("function "+fn+"\\("));
 assert.match(app,/selectedPhraseDomain/);
 assert.match(app,/phraseSearch/);
 assert.match(app,/data-subdomain/);
 assert.ok(css.includes(".phrase-purpose-grid"));
 assert.ok(css.includes(".phrase-pattern-card"));
 assert.doesNotMatch(html,/\\\\n<select id="dailyLevelFilter"/);
});

test("daily phrase source retains representative police, tourism and restaurant cards",()=>{
 const window={};
 vm.runInNewContext(read("shared/data/language-data.js"),{window},{timeout:5000});
 const cards=window.DAILY_PATTERNS;
 assert.ok(Array.isArray(cards));
 const has=front=>cards.some(c=>c.front===front);
 assert.ok(has("Where is the nearest police station?"));
 assert.ok(has("Where does the tour start?"));
 assert.ok(has("A table for two, please."));
});
