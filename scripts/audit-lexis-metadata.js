#!/usr/bin/env node
"use strict";

// Read-only inventory for the shared Lexis word deck. Missing legacy metadata is
// reported, not treated as an error; structural corruption is a hard failure.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "shared/data/language-data.js"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { timeout: 15000 });
const words = sandbox.window.DECKS && sandbox.window.DECKS.words;
if (!Array.isArray(words)) throw new Error("Shared Lexis word deck was not initialized");

const normalize = value => String(value || "").trim().toLocaleLowerCase("en").replace(/\\s+/g, " ");
const countMissing = key => words.filter(card => card[key] == null || card[key] === "").length;
const histogram = key => words.reduce((out, card) => {
  const value = card[key] == null || card[key] === "" ? "(missing)" : String(card[key]);
  out[value] = (out[value] || 0) + 1;
  return out;
}, {});
const duplicates = keyFn => {
  const grouped = new Map();
  for (const card of words) {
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

const report = {
  source: "shared/data/language-data.js",
  generatedAt: new Date().toISOString(),
  totals: {
    words: words.length,
    missingLevel: countMissing("level"),
    missingCategory: countMissing("category"),
    missingSource: countMissing("source"),
    missingFrequency: missingFrequency.length,
    oxford3000Flagged: words.filter(card => card.oxford3000 === true).length
  },
  distributions: {
    level: histogram("level"),
    category: histogram("category")
  },
  missing: {
    level: words.filter(card => !card.level).map(card => card.front),
    category: words.filter(card => !card.category).map(card => card.front),
    source: words.filter(card => !card.source).map(card => card.front),
    frequency: missingFrequency.map(card => card.front)
  },
  integrity: {
    duplicateHeadwords: duplicates(card => normalize(card.front)),
    duplicateIds: duplicates(card => card.id),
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
    "Missing CEFR: " + report.totals.missingLevel,
    "Missing part of speech: " + report.totals.missingCategory,
    "Missing source: " + report.totals.missingSource,
    "Missing exact SUBTLEX-US count: " + report.totals.missingFrequency,
    "Oxford 3000 flagged: " + report.totals.oxford3000Flagged,
    "Structural issues: " + Object.values(report.integrity).reduce((sum, items) => sum + items.length, 0)
  ].join("\n") + "\n");
}

const structuralIssues = Object.values(report.integrity).reduce((sum, items) => sum + items.length, 0);
if (structuralIssues) process.exitCode = 1;
