#!/usr/bin/env node
(function(){
"use strict";

// Read-only audit of the runtime Lexis data, including reviewed shared metadata.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({ window: {} });
for (const file of [
  "shared/data/language-data.js",
  "shared/data/lexis-stage2-content.js",
  "shared/data/lexis-filter-metadata.js",
  "shared/data/lexis-stage2-metadata.js",
  "shared/data/lexis-filter-taxonomy.js"
]) vm.runInContext(read(file), context, { timeout: 20000 });

const window = context.window;
const words = window.DECKS && window.DECKS.words;
const verbs = window.DECKS && window.DECKS.verbs;
const metadata = window.LEXIS_FILTER_METADATA || {};
const normalizeLexisAuditValue = value => String(value || "").trim().toLocaleLowerCase("en").replace(/\s+/g, " ");
const taxonomy = window.LEXIS_FILTER_TAXONOMY || {};
const verbGroupByFront = new Map();
for (const [group, fronts] of Object.entries(taxonomy.verbGroups || {})) {
  for (const front of fronts) verbGroupByFront.set(normalizeLexisAuditValue(front), group);
}
if (!Array.isArray(words) || !Array.isArray(verbs)) throw new Error("Shared Lexis collections were not initialized");


const metadataFor = card => metadata[normalizeLexisAuditValue(card.front)] || {};
const effective = card => {
  const meta = metadataFor(card);
  return {
    ...card,
    effectiveCategory: card.category || meta.category || "",
    effectiveLevel: card.level || meta.level || "",
    effectiveVerbGroup: verbGroupByFront.get(normalizeLexisAuditValue(card.front)) || card.verbGroup || meta.verbGroup || ""
  };
};
const effectiveWords = words.map(effective);
const effectiveVerbs = verbs.map(card => { const meta=metadataFor(card); return { ...card, effectiveCategory: card.category || meta.verbCategory || meta.category || "", effectiveLevel: card.level || meta.level || "", effectiveVerbGroup: card.verbGroup || meta.verbGroup || verbGroupByFront.get(normalizeLexisAuditValue(card.front)) || "" }; });
const countMissing = (items, key) => items.filter(card => card[key] == null || card[key] === "").length;
const histogram = (items, key) => items.reduce((out, card) => {
  const value = card[key] == null || card[key] === "" ? "(missing)" : String(card[key]);
  out[value] = (out[value] || 0) + 1;
  return out;
}, {});
const duplicates = (items, keyFn) => {
  const grouped = new Map();
  for (const card of items) {
    const key = keyFn(card);
    if (!key) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(card.front);
  }
  return [...grouped.entries()].filter(([, values]) => values.length > 1)
    .map(([key, values]) => ({ key, fronts: values }));
};

const allowedLevels = new Set(["A1", "A2", "B1", "B2"]);
const allowedCategories = new Set(["noun", "verb", "adjective", "adverb", "preposition", "other", "phrasal", "grammar"]);
const invalidLevels = words.filter(card => card.level && !allowedLevels.has(card.level))
  .map(card => ({ front: card.front, value: card.level }));
const invalidCategories = words.filter(card => card.category && !allowedCategories.has(card.category))
  .map(card => ({ front: card.front, value: card.category }));
const missingFrequency = words.filter(card => !Number.isFinite(card.frequencyCount) || card.frequencySource !== "SUBTLEX-US");
const oxfordInvalid = words.filter(card => card.oxford3000 === true && (
  card.source !== "Oxford 3000 (American English)" ||
  !allowedLevels.has(card.level) ||
  !allowedCategories.has(card.category) ||
  !Number.isFinite(card.frequencyCount) ||
  card.frequencySource !== "SUBTLEX-US"
)).map(card => card.front);

const priority = Array.isArray(window.WORD_DISPLAY_PRIORITY) ? window.WORD_DISPLAY_PRIORITY : [];
const priorityRank = new Map(priority.map((front, index) => [normalizeLexisAuditValue(front), index]));
const missingPriority = words.filter(card => !/\s/.test(String(card.front || "")) && !priorityRank.has(normalizeLexisAuditValue(card.front)))
  .map(card => card.front);
const frequencyCards = words.filter(card => Number.isFinite(card.frequencyCount) && card.frequencySource === "SUBTLEX-US");
const rankedFrequencyCards = [...frequencyCards].sort((a, b) =>
  (priorityRank.get(normalizeLexisAuditValue(a.front)) ?? Number.MAX_SAFE_INTEGER) -
  (priorityRank.get(normalizeLexisAuditValue(b.front)) ?? Number.MAX_SAFE_INTEGER));
const frequencyOrderViolations = [];
for (let i = 1; i < rankedFrequencyCards.length; i++) {
  if (rankedFrequencyCards[i - 1].frequencyCount < rankedFrequencyCards[i].frequencyCount) {
    frequencyOrderViolations.push({
      previous: rankedFrequencyCards[i - 1].front,
      previousCount: rankedFrequencyCards[i - 1].frequencyCount,
      next: rankedFrequencyCards[i].front,
      nextCount: rankedFrequencyCards[i].frequencyCount
    });
  }
}

const report = {
  source: "runtime shared Lexis data + reviewed metadata",
  generatedAt: new Date().toISOString(),
  totals: {
    words: words.length,
    missingLevel: countMissing(words, "level"),
    missingCategory: countMissing(words, "category"),
    missingSource: countMissing(words, "source"),
    missingFrequency: missingFrequency.length,
    effectiveMissingLevel: countMissing(effectiveWords, "effectiveLevel"),
    effectiveMissingCategory: countMissing(effectiveWords, "effectiveCategory"),
    oxford3000Flagged: words.filter(card => card.oxford3000 === true).length,
    outOfScopeC1: Object.values(metadata).filter(item => item.officialCefr === "C1").length
  },
  verbs: {
    total: verbs.length,
    effectiveMissingCategory: countMissing(effectiveVerbs, "effectiveCategory"),
    effectiveMissingLevel: countMissing(effectiveVerbs, "effectiveLevel"),
    categoryDistribution: histogram(effectiveVerbs, "effectiveCategory"),
    taxonomyGroupDistribution: histogram(effectiveVerbs.filter(card => card.effectiveVerbGroup), "effectiveVerbGroup"),
    taxonomyGrouped: effectiveVerbs.filter(card => card.effectiveVerbGroup).length,
    ungrouped: effectiveVerbs.filter(card => !card.effectiveVerbGroup).length,
    ungroupedByCategory: histogram(effectiveVerbs.filter(card => !card.effectiveVerbGroup), "effectiveCategory")
  },
  metadata: {
    keys: Object.keys(metadata).length,
    categories: Object.values(metadata).filter(item => item.category).length,
    levels: Object.values(metadata).filter(item => item.level).length
  },
  priority: {
    entries: priority.length,
    missingSingleWordCards: missingPriority,
    frequencyOrderViolations
  },
  distributions: {
    level: histogram(words, "level"),
    category: histogram(words, "category"),
    effectiveCategory: histogram(effectiveWords, "effectiveCategory")
  },
  missing: {
    level: words.filter(card => !card.level).map(card => card.front),
    category: words.filter(card => !card.category).map(card => card.front),
    source: words.filter(card => !card.source).map(card => card.front),
    frequency: missingFrequency.map(card => card.front),
    effectiveLevel: effectiveWords.filter(card => !card.effectiveLevel).map(card => card.front),
    effectiveCategory: effectiveWords.filter(card => !card.effectiveCategory).map(card => card.front)
  },
  integrity: {
    duplicateHeadwords: duplicates(words, card => normalizeLexisAuditValue(card.front)),
    duplicateIds: duplicates(words, card => card.id),
    invalidLevels,
    invalidCategories,
    invalidOxfordRecords: oxfordInvalid
  }
};

const json = process.argv.includes("--json");
if (json) {
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
} else {
  process.stdout.write([
    "Lexis metadata audit",
    "Words: " + report.totals.words,
    "Missing inline CEFR: " + report.totals.missingLevel,
    "Missing effective CEFR after metadata fallback: " + report.totals.effectiveMissingLevel,
    "Missing inline part of speech: " + report.totals.missingCategory,
    "Missing effective part of speech after metadata fallback: " + report.totals.effectiveMissingCategory,
    "Verb/pattern records: " + report.verbs.total,
    "Verb/pattern records missing effective POS: " + report.verbs.effectiveMissingCategory,
    "Verb/pattern records missing source-verified CEFR: " + report.verbs.effectiveMissingLevel,
    "Missing exact SUBTLEX-US count: " + report.totals.missingFrequency,
    "Structural issues: " + Object.values(report.integrity).reduce((sum, items) => sum + items.length, 0)
  ].join("\n") + "\n");
}

const structuralIssues = Object.values(report.integrity).reduce((sum, items) => sum + items.length, 0);
if (structuralIssues) process.exitCode = 1;
})();
