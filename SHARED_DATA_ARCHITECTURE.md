# LINGUA Shared Content Architecture

**Status:** Stage 1 implementation in progress  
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

## Next steps

- Stage 1: complete canonical IDs/schema validation, duplicate/sense reconciliation rules, and module-by-module migration tests.
- Stage 2: audit Lexis cards for naturalness, frequency evidence, sense accuracy, Turkish meaning and CEFR level.
- Stage 3: audit all 100 Context stories, translations, story vocabulary and the question bank (targeting 1,000 questions), checking answer uniqueness and level alignment.

A shared facade is now implemented, but the content has not yet been fully normalized into one record format. No claim of complete deduplication or full editorial certification is made.
