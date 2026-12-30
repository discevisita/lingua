"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("desktop workspaces expand their previous maximum widths by 25 percent", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /--lingua-desktop-home-width:\s*1475px/); // 1180 × 1.25
  assert.match(css, /--lingua-desktop-pathway-width:\s*1475px/); // 1180 × 1.25
  assert.match(css, /--lingua-desktop-context-width:\s*1400px/); // 1120 × 1.25
  assert.match(css, /--lingua-desktop-lexis-width:\s*1475px/); // same 1475px outer width as the homepage
});

test("desktop module logos and primary workspaces share the same width token", () => {
  const css = read("css/desktop-adaptation.css");
  for (const module of ["pathway", "context", "lexis"]) {
    assert.match(css, new RegExp("body\\." + module + "-page > \\.lingua-site-logo"));
    assert.match(css, new RegExp("body\\." + module + "-page > \\.module-shell"));
  }
  assert.match(css, /body\.pathway-page #lessonDetail[\s\S]*?width:100%!important/);
  assert.match(css, /body\.pathway-page #lessonTopicContent[\s\S]*?max-width:100%!important/);
  assert.match(css, /body\.context-page #reading > \.panel[\s\S]*?width:100%!important/);
  assert.match(css, /body\.lexis-page \.semantic-filter-panel[\s\S]*?max-width:100%!important/);
  assert.match(read("context/css/stories-desktop.css"), /max-width:\s*1400px/);
});

test("expanded layout overrides are desktop-only and do not change mobile sizing", () => {
  const css = read("css/desktop-adaptation.css");
  const marker = "/* DESKTOP WIDTH STANDARD v12";
  const start = css.indexOf(marker);
  assert.ok(start >= 0, "desktop width standard must be present");
  const rules = css.slice(start);
  assert.match(rules, /@media\s*\(min-width:1024px\)\s*and\s*\(hover:hover\)\s*and\s*\(pointer:fine\)/);
  assert.match(rules, /@media \(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)/ );
  assert.match(rules, /@media \(max-width:1023px\)/, "the isolated mobile compatibility rule remains explicit");
});

test("all entry points load the refreshed desktop stylesheet and service worker caches it", () => {
  for (const file of ["index.html", "pathway/index.html", "lexis/index.html", "context/index.html"]) {
    assert.match(read(file), /desktop-adaptation\.css\?v=47/, file);
  }
  const sw = read("sw.js");
  assert.match(sw, /lingua-platform-v\d+/);
  assert.match(sw, /desktop-adaptation\.css\?v=47/);
  assert.match(sw, /const SHELL=\[[\s\S]*?desktop-adaptation\.css\?v=47/);
});

test("Pathway desktop logo and level cards share one centered outer width", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /PATHWAY desktop correction/);
  assert.match(css, /body\.pathway-page > a\.lingua-site-logo,[\s\S]*?body\.pathway-page > main\.module-shell/);
  assert.match(css, /width:min\(calc\(100vw - 32px\),1475px\)!important/);
  assert.match(css, /main\.module-shell > #courseGrid\.level-view[\s\S]*?padding-left:0!important/);
  assert.match(css, /#courseGrid\.level-view > \.pathway-level-return[\s\S]*?width:100%!important/);
});


test("all desktop pages remove the top inset above the logo without changing mobile", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /DESKTOP HEADER TOP ALIGNMENT[\s\S]*?@media \(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)[\s\S]*?body\.home-page,[\s\S]*?body\.module-page,[\s\S]*?body\.pathway-page,[\s\S]*?body\.context-page,[\s\S]*?body\.lexis-page[\s\S]*?padding-top:0!important/);
  assert.match(css, /@media \(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)/);
});


test("Lexis desktop uses the homepage width and a left-controls/right-card workspace", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /--lingua-desktop-lexis-width:1475px/);
  assert.match(css, /LEXIS DESKTOP WORKSPACE[\s\S]*?grid-template-columns:minmax\(340px, \.40fr\) minmax\(0, 1fr\)/);
  assert.match(css, /grid-template-areas:[\s\S]*?"tabs card"[\s\S]*?"stats card"[\s\S]*?"search card"/);
  assert.match(css, /\.module-shell > \.card[\s\S]*?grid-area:card!important/);
  assert.match(css, /\.module-shell > \.tabs[\s\S]*?grid-area:tabs!important/);
});


test("Lexis desktop uses three columns for navigation, active deck content and card", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /LEXIS DESKTOP WORKSPACE v2[\s\S]*?grid-template-columns:minmax\(255px,\.78fr\) minmax\(0,1\.55fr\) minmax\(350px,1\.08fr\)/);
  assert.match(css, /"tabs filters card"[\s\S]*?"stats lesson card"[\s\S]*?"search sentenceSearch card"[\s\S]*?"search reference card"/);
  assert.match(css, /\.module-shell > \.word-search-panel[\s\S]*?grid-area:search!important/);
  assert.match(css, /#pronounReference\s*\{\s*grid-area:reference!important/);
  assert.match(css, /#sentenceSearch\s*\{\s*grid-area:sentenceSearch!important/);
  assert.match(css, /\.module-shell > \.card[\s\S]*?grid-area:card!important/);
});


test("Lexis desktop fits the compact card and overlays navigation controls", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /LEXIS DESKTOP v3[\s\S]*?height:clamp\(250px,35vh,350px\)!important/);
  assert.match(css, /\.module-shell > \.nav[\s\S]*?grid-area:card!important/);
  assert.match(css, /\.module-shell > \.actions[\s\S]*?grid-area:card!important/);
  assert.match(css, /\.module-shell > \.word-search-panel[\s\S]*?grid-column:2!important/);
  assert.match(css, /#pronounTypeFilter[\s\S]*?grid-column:2!important/);
  assert.match(css, /overflow:hidden!important/);
});


test("all six Lexis desktop decks preserve the same card and control positions", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /LEXIS DESKTOP DECK-INDEPENDENT LAYOUT STANDARD/);
  assert.match(css, /grid-template-columns:minmax\(235px,\.78fr\) minmax\(0,1\.72fr\) minmax\(300px,1fr\)/);
  assert.match(css, /\.module-shell > \.card[\s\S]*?grid-column:3!important[\s\S]*?height:clamp\(250px,35vh,350px\)!important/);
  assert.match(css, /\.module-shell > \.nav,[\s\S]*?\.module-shell > \.actions[\s\S]*?grid-column:3!important[\s\S]*?grid-row:1!important/);
  assert.match(css, /\.word-search-panel[\s\S]*?grid-column:2!important/);
  for (const id of ["structureCategoryFilter","pronounTypeFilter","pronounLesson","pronounReference","dailyLevelFilter","phraseCategoryFilter","phraseVerbSubgroupFilter","tenseFilter","tenseLesson","sentenceTopicFilter","sentenceSearch"]) {
    assert.match(css, new RegExp("#" + id + "[\\s\\S]*?grid-column:2!important"));
  }
});


test("all desktop pages use the compact desktop logo-to-content gap", () => {
  const css = read("css/desktop-adaptation.css");
  assert.match(css, /FINAL DESKTOP SPEC — proportional half-height logo row \+ six lesson columns/);
  assert.match(css, /margin:0 auto 1px !important/);
  for (const page of ["index.html","pathway/index.html","context/index.html","lexis/index.html"]) {
    const html = read(page);
    assert.match(html, /desktop-adaptation\.css\?v=47/, page + " must load the shared desktop spacing rule");
    assert.match(html, /lingua-site-logo/, page + " must retain the shared logo");
  }
});


test("desktop logo is proportionally reduced and shared spacing is compact", () => {
  const css = read("css/desktop-adaptation.css");
  assert.ok(css.includes("FINAL DESKTOP SPEC — proportional half-height logo row + six lesson columns."));
  assert.match(css, /width:50% !important/);
  assert.match(css, /height:auto !important/);
  assert.ok(css.includes("margin:0 auto 1px !important;"));
  assert.ok(css.includes("grid-template-columns:repeat(6,minmax(0,1fr)) !important;"));
  assert.match(css, /grid-template-columns:\s*repeat\(6,minmax\(0,1fr\)\)\s*!important/);
  assert.match(css, /column-gap:\s*4px\s*!important/);
  assert.match(css, /row-gap:\s*4px\s*!important/);
  assert.ok(css.includes("margin:0 0 14px !important;"));
  assert.match(css, /\.pathway-back-rail\s*\{[\s\S]*?margin-bottom:14px !important/);
  const pathway = read("pathway/index.html");
  assert.match(pathway, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
});
