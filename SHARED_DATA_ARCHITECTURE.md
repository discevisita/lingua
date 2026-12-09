> **Güncel durum notu (9 Aralık 2026):** Bu belge, 6 Aralık tarihli mimari denetimin tarihsel kaydını korur. Geçerli dokuz aşamalı plan ve aşama durumları `LINGUA_QUALITY_GATES.md` içinde; Stage 1'in güncel doğrulama sonuçları `STAGE_1_DATA_INTEGRITY_AUDIT.md` içindedir. Eski sayısal envanterler güncel sayım yerine kullanılmamalıdır.

# LINGUA Shared Content Architecture

**Status:** Stage 1 architecture and structural validation complete; editorial metadata gaps carried into later stages  
**Date:** 6 December 2026

## Goals

Lexis and Context must consume the same canonical language-content source. A word, phrase or sentence should have one authoritative record where practical, and a Context story must be able to reuse the same vocabulary record without silently losing its meaning or example. Existing user progress and working screens must remain intact during migration.

## Current architecture

### Content data

`shared/data/language-data.js` is the canonical shared content payload. It currently provides these collections:

| Collection | Records |
|---|---:|
| Lexis words | 1,141 |
| Verb cards | 570 |
| Spoken supplement | 234 |
| Daily patterns | 480 |
| Basic structures | 52 |
| Pronoun cards | 35 |
| Context vocabulary | 1,260 |

The current term index spans 3,772 records and 3,420 normalized headword keys. There are 323 keys with more than one record across collections. These repetitions are not automatically errors: a headword can have different grammatical roles, examples, senses or learning contexts. The API therefore retains the legacy first-match lookup and adds `getVocabularyAll(term)` so editors and modules can inspect every matching record.

`WORD_DISPLAY_PRIORITY` contains 2,123 unique entries ordered against SUBTLEX-US American film/TV subtitle frequency. The 30 new B1–B2 single-word cards are covered; five older word cards still need priority entries. Multi-word collocations are kept in `DAILY_PATTERNS` and use the Lexis phrase deck's CEFR ordering rather than being mixed into the single-word frequency list.

### Context stories

`context/stories.js` contains 100 A2 story records. It registers that array with the shared content API as the `stories` collection. The existing `window.A2_STORIES` global remains available for backward compatibility.

### Learner progress

`shared/core/learning-store.js` is deliberately separate from content. It stores per-module learner progress (Lexis, Context and Pathway) in one browser/device database and migrates existing module-specific localStorage keys without deleting the old keys. It is not a server-side account database and does not synchronize across devices.

## Canonical API

`window.LINGUA_DATA` is the canonical facade. `window.LEXIS_SHARED_DB` remains an alias for backward compatibility.

- `getDecks()` — Lexis deck object
- `getCollection(name)` — shared named collection
- `registerCollection(name, items)` — register a content collection
- `getVocabulary(term)` — backward-compatible first match
- `getVocabularyAll(term)` — all matching records across collections
- `normalizeTerm(term)` — consistent normalized lookup key
- `sortByLevel(items)` / `levelRank(level)` — shared CEFR ordering

Lexis now obtains its decks through the facade. Context obtains its stories through the registered `stories` collection and resolves story vocabulary through the same shared vocabulary index. Pathway uses the same lookup facade for shared phrase meanings.

## Data integrity rules

1. Do not delete or merge records solely because their headwords match.
2. Before consolidating a duplicate, compare sense, part of speech, collocation, example, translation, CEFR level and source.
3. Keep stable IDs when adding them to legacy records; do not derive identity from array position.
4. Store English text and Turkish support together with a clear sense/context.
5. Treat CEFR level as a property of the specific sense/task, not only the headword.
6. Keep learner progress separate from editorial content.
7. Preserve the legacy globals until all modules have been migrated and regression-tested.
8. **Mandatory Lexis synchronization:** whenever Pathway, Context, Coach, stories, lessons, assessments or any other module adds or changes a teachable word, phrase, collocation or sentence, reconcile it against the canonical Lexis collections in the same change. Reuse existing records where appropriate; add only genuinely new, quality-checked items; update the relevant usage ordering; and validate Lexis and Context against the shared source. Do not leave lesson vocabulary isolated in a module.

## Next steps — agreed nine-stage quality programme

1. **Completed:** shared data architecture, deterministic runtime record IDs, collection registration, duplicate/sense safeguards and shared-store migration checks.
2. **Completed:** A1–B2 lesson inventory, explicit teaching-order coverage, A1 integrated skill-practice gap and B1 sequence coverage; full four-skill scoring remains in Stage 6.
3. Lexis learning-system improvements and deeper card-level quality work, including the outstanding CEFR, category and frequency metadata gaps.
4. Context real-life scenario and story-quality expansion, including reconciliation of the 485 vocabulary records without their own example/translation.
5. Listening and speaking practice.
6. Skill-balanced assessment and evaluation.
7. Learning-coach improvements using the shared vocabulary source.
8. Automated application and regression tests.
9. Learner progress analytics.

The shared facade is implemented, but the source collections still retain their legacy record shapes rather than one fully normalized schema. No claim of complete linguistic proofread, automatic semantic deduplication or independent CEFR certification is made.


## Stage 1 verification — 6 December 2026

### Changes completed
- Added deterministic runtime IDs in `registerCollection()` for records that do not yet have an explicit ID. IDs are namespaced by collection and derived from normalized record identity (front/title/name, role metadata and level); existing explicit IDs are preserved. Collision handling uses record detail fields and only falls back to a collection position for otherwise identical records.
- Confirmed that `context/stories.js` registers all Context stories in the shared content API before `context/js/app.js` initializes. The stories remain a separate content collection, while their vocabulary resolves through the shared vocabulary index.
- Confirmed Lexis, Context and Pathway load the shared content source and the shared learner-progress store.
- Bumped the shared data script references in all three module entry pages and refreshed the service-worker cache version to avoid retaining the prior shared-data payload.

### Structural verification
- Parsed the current source payloads as JSON-compatible JavaScript data and checked required structural fields.
- Primary teaching collections contain 5,228 records: 1,141 words, 570 verbs/patterns, 1,356 sentences, 234 spoken-supplement records, 480 daily patterns, 52 basic structures, 35 pronoun cards, 1,260 Context vocabulary records and 100 Context stories.
- Deterministic ID generation produces unique IDs within each registered collection in the current dataset. Existing records had no explicit IDs before this change; IDs are added when each collection is registered.
- Context contains 100 stories with unique titles, non-empty English and Turkish texts, and 1,000 questions. All questions have at least two answer options and a valid correct-answer index.
- No normalized duplicate fronts were found in the word, verb, sentence, spoken-supplement, daily-pattern or basic-structure collections. Four repeated pronoun fronts represent different grammatical functions; one repeated Context vocabulary front remains for sense-level editorial review and was not automatically merged.
- The shared learner-progress store remains separate from editorial content and preserves legacy keys during migration. It is browser/device-local storage, not cloud account synchronization.

### Known limitations carried forward
- Word, verb and sentence source records still lack explicit CEFR tags (1,141, 570 and 1,356 records respectively). Sense-level CEFR assignment belongs to the Lexis content audit and must not be guessed from frequency.
- Context vocabulary still has 485 records without their own example/translation and 1,019 without a level tag. Some may be supported by story context; each needs story-level reconciliation before being classified as incomplete.
- Structural validation does not prove semantic accuracy or naturalness. Bilingual editorial review remains a later-stage task.
- IDs are deterministic runtime IDs rather than IDs written into every source object. If a record's identity fields (such as its headword or grammatical role) change, its generated ID can change; explicit IDs should be retained for records whose identity must survive editorial renaming.

**Stage 1 result:** shared collection registration, deterministic record identity, script loading, progress-store separation and structural checks are in place. Editorial completeness and language-quality issues remain explicitly assigned to the relevant later stages.
