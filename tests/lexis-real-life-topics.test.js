"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");

test("Lexis phrase workspace groups real-life travel and service topics",()=>{
 const html=read("lexis/index.html");
 const app=read("lexis/js/app.js");
 const css=read("lexis/css/app.css");
 for(const label of ["Seyahat, Turizm ve Günlük Hizmetler","Polis ve güvenlik / acil durumlar","Turizm, gezi ve müzeler","Restoran, kafe ve yemek","Otel ve konaklama","Havaalanı ve ulaşım","Alışveriş ve ödeme"]) {
  assert.ok(html.includes(label)||app.includes(label), "missing category: "+label);
 }
 assert.match(app,/function phraseDomainFor\(c\)/);
 assert.match(app,/function phraseSubdomainFor\(c,domain\)/);
 assert.match(app,/function renderPhraseWorkspace\(\)/);
 assert.match(app,/selectedPhraseDomain/);
 assert.match(css,/\.phrase-purpose-grid/);
 assert.match(css,/\.phrase-subdomain/);
});

test("daily phrase source contains police, tourism and restaurant topics",()=>{
 const window={};
 vm.runInNewContext(read("shared/data/language-data.js"),{window},{timeout:5000});
 const cards=window.DAILY_PATTERNS;
 assert.ok(Array.isArray(cards));
 const has=(front,topic)=>cards.some(c=>c.front===front&&c.topic===topic);
 assert.ok(has("Where is the nearest police station?","Sorunlar ve acil durumlar"));
 assert.ok(has("Where does the tour start?","Ulaşım ve şehir gezisi"));
 assert.ok(has("A table for two, please.","Restoran ve kafe"));
});
