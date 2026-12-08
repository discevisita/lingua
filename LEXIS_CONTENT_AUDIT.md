# LEXIS Content Audit — 8 December 2026

## Current source inventory

Counts are from the current `main` shared data source, not the earlier 6 December baseline.

| Collection | Records | Missing CEFR level | Missing category |
|---|---:|---:|---:|
| Words | 1,533 | 1,328 | 1,051 |
| Verbs / verb patterns | 569 | 569 | 545 |
| Full sentences | 1,788 | 1,783 | 1,788 |
| Spoken supplement | 262 | 227 | 0 |
| Daily patterns | 521 | 0 | 0 |
| Context vocabulary | 1,280 | 1,017 | 1,279 |

Context vocabulary has 483 records without an inline example and 482 without an inline Turkish translation. Most are supplied by the reviewed `LEXIS_CONTEXT_EXAMPLES` fallback at runtime. The three records without a fallback were identified and corrected in the 8 December follow-up: `subway`, `yogurt`, and `recognize`. Their examples now match exact sentences in the Context stories.

## Frequency ordering

- `WORD_DISPLAY_PRIORITY` contains 2,320 unique entries after the first two Oxford batches.
- Every single-word record in the Lexis word/verb/spoken/Context vocabulary sources has a priority entry.
- The 22 unranked entries are multi-word expressions, which are displayed in the separate phrase deck and ordered by CEFR level and reviewed source order rather than being assigned unsupported single-word ranks.
- The word deck applies search, initial-letter and part-of-speech filters before sorting the remaining cards by `WORD_DISPLAY_PRIORITY`. Alphabetical order is an explicit optional display mode; the default is frequency priority.
- The 1,982 single-word entries found in SUBTLEX-US are now ordered by descending SUBTLEX-US raw count; 17 single-word entries absent from that corpus retain their reviewed positions in the sequence while corpus-ranked entries are sorted by descending count. The 321 multiword priority entries retain their separate order.

## Duplicate and identity checks

- No duplicate normalized fronts were found within the words, verbs, sentences, spoken supplement, daily patterns or Context vocabulary collections in this audit.
- The 1,781 vocabulary items attached to the 100 Context stories all resolve to the shared language database.
- Multiple records across different collections can represent distinct senses or grammatical functions; they must not be merged solely because the English headword matches.

## Corrections made in the 8 December follow-up

1. Added story-grounded bilingual examples and explicit parts of speech for Context vocabulary records `subway`, `yogurt`, and `recognize`.
2. Corrected the Lexis adjective classifier from the British spelling `favourite` to American `favorite`.
3. Added regression tests for the three story-grounded examples, American spelling in the classifier, and frequency-priority sorting after filters.
4. Aligned Lexis, Context, Pathway and service-worker asset versions.
5. Added 150 curated Oxford 3000 American-English candidate headwords in three batches, with CEFR levels, bilingual meanings/examples, POS categories, and SUBTLEX-US counts. Rebuilt the single-word priority order by SUBTLEX-US frequency. See `OXFORD_3000_EXPANSION_AUDIT.md` for the coverage method and remaining candidate work.

## Remaining editorial release gates — not safe to auto-fill

The source still lacks CEFR metadata for 1,378 word cards, 569 verb/pattern cards, 1,783 sentence cards, 227 spoken-supplement cards and 1,017 Context vocabulary records. These need sense/example-level editorial assignment against a documented CEFR vocabulary reference; frequency alone is not a CEFR level. The missing source category fields also remain extensive, although the Lexis runtime currently classifies cards for its filters.

A complete bilingual native-speaker proofread of every card and every story is not certified by structural tests. Exact SUBTLEX-US numeric frequencies are also not stored in the priority array. These are editorial/data-provenance tasks and remain open until supported by traceable source evidence and review.

## Verification boundary

Automated repository tests validate structure, data links, regressions and code behavior. They do not prove that audio is audible on a user's device, that microphone permissions work on iPhone, or that every responsive layout is visually correct on physical devices. Those final checks require browser/device testing.


## 8 December frequency metadata correction

A case-sensitive cross-check initially flagged `sunday` and `parmesan` as missing from the priority list. Both were already present under their display capitalization (`Sunday` and `Parmesan`); the Lexis runtime normalizes priority keys to lowercase. No priority entries were needed. The two word cards now carry explicit SUBTLEX-US raw counts (2,206 and 57) and source provenance. Regression coverage verifies that every word card resolves through the normalized rank map, that the priority list has no case-insensitive duplicates, and that Sunday precedes Parmesan by corpus frequency.


## 8 December Oxford batch 3

Added 50 further American-English Oxford 3000 candidate cards to Lexis, bringing the curated expansion total to 150 and the word deck to 1,533 records. Each new card has a reviewed Turkish meaning, a natural American-English example and translation, CEFR and part-of-speech metadata, plus a raw SUBTLEX-US count. The 50 terms were selected from the remaining US-eligible candidate transcription by descending SUBTLEX-US raw count. The 1,982 corpus-ranked single-word entries remain in descending raw-count order; the priority array now contains 2,320 unique entries.

Coverage reconciliation is still provisional. The structured transcription currently exposes 2,979 entries marked common-to-both-editions or US-specific, while the official Oxford American-English PDF is described as the Oxford 3000. The vocabulary-only cross-check (word, verb, spoken, daily-pattern, structure, pronoun and Context vocabulary collections; excluding full-sentence fronts as evidence of standalone vocabulary coverage) found 1,370 missing candidates before batch 3 and 1,320 after it. This supersedes the earlier provisional 1,369 estimate by one candidate. The remaining difference between the transcription and the official 3,000-word standard, including headword/sense and spelling reconciliation, must be resolved before claiming complete Oxford coverage.


## Oxford 3000 batch 4 — 8 December 2026

- Added 25 further missing American-English Oxford headwords: `grab`, `art`, `fighting`, `favor`, `wall`, `force`, `normal`, `jump`, `nose`, `sun`, `professor`, `thousand`, `fear`, `tape`, `suit`, `holy`, `involved`, `nine`, `pop`, `whether`, `dirty`, `cat`, `prison`, `cry`, and `smoke`.
- Each entry was checked against the Oxford headword/level/POS transcription and the SUBTLEX-US raw count, then given a reviewed Turkish meaning and example.
- The shared-database coverage comparison rises from 1,661 to 1,686 of 2,979 US-eligible transcription headwords; 1,293 remain for review. This is a candidate coverage measure, not a claim of official-list completion.


## 8 December Oxford batch 5 and coverage reconciliation

- Added 50 complete Oxford American-English candidate cards to the shared Lexis word deck. The deck now contains 1,608 word cards; the priority array contains 2,395 unique entries.
- The new batch has CEFR/POS metadata, Turkish meanings, natural American-English examples and translations, stable IDs, and SUBTLEX-US raw counts. Its cards are ordered by descending subtitle frequency.
- Updated the existing `a` card to teach both `a` and `an` in one article entry. Its existing ID `lingua-words-1kp5uex` is unchanged, preserving progress.
- The independent American-English headword transcription contains 2,972 lines. Treating `a/an` as one learning entry gives a provisional 2,971-entry comparison set; 1,731 entries are now covered and 1,240 remain. This comparison is provisional because it differs from the earlier structured 2,979-candidate set and the official PDF contains 3,000 word/sense records.
- Frequency priority now comprises 2,057 SUBTLEX-ranked single words, 17 single words without a SUBTLEX-US match, and 321 multiword entries. Existing multiword/unranked relative order is preserved.
