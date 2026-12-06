# Stage 3 — Lexis Learning System and Content Audit

**Date:** 6 December 2026  
**Branch:** `stage-3-lexis-quality-audit`  
**Status:** Structural audit and targeted corrections completed; Stage 3 release gate remains open.

## Scope checked

The audit inspected the shared Lexis source collections used by Lexis and Context, the word-frequency ordering, the runtime category classifier, and the shared lookup architecture. Existing records were audited before any new vocabulary was proposed. No new headwords were added in this pass.

## Verified collection inventory

| Collection | Records | Missing CEFR level | Missing example | Missing Turkish translation | Missing source category |
|---|---:|---:|---:|---:|---:|
| Words | 1,141 | 1,141 | 0 | 0 | 1,097 |
| Verbs / verb patterns | 570 | 570 | 0 | 0 | 545 |
| Sentences | 1,356 | 1,356 | 0 | 0 | 1,356 |
| Spoken supplement | 234 | 204 | 0 | 0 | 0 |
| Daily patterns | 480 | 0 | 0 | 0 | 0 |
| Basic structures | 52 | 0 | 0 | 0 | 0 |
| Pronouns | 35 | 0 | 0 | 0 | 35 |
| Context vocabulary | 1,260 | 1,019 | 485 | 485 | 1,260 |

Missing source category is not the same as a missing runtime filter category: Lexis currently infers categories for many word and verb cards in its application code. The raw source metadata remains incomplete and should be normalized in a controlled editorial pass.

## Duplicate and identity checks

- No duplicate normalized fronts were found in the core word, verb, sentence, spoken-supplement, daily-pattern or basic-structure collections.
- Four repeated pronoun fronts (`you`, `it`, `her`, `his`) represent distinct grammatical functions and must remain separate.
- Context vocabulary contains two `neighbor` records; they require sense/source comparison before any consolidation.
- Existing shared lookup APIs retain all matching records through `getVocabularyAll(term)`; the backward-compatible first-match lookup remains unchanged.
- No records were added, removed or merged in this pass, so existing progress identity and Context links were not intentionally changed.

## Frequency-order audit

- `WORD_DISPLAY_PRIORITY` contains 2,123 unique entries and no duplicate ranking keys.
- Five word-deck fronts are not covered: `after`, `because`, `once`, `since`, and `unless`. The Lexis sorter currently places unranked cards after ranked cards while preserving their source order.
- The priority array stores order only, not numeric frequency values. It also contains entries used by collections beyond the base word deck; therefore its 2,123 entries should not be described as 2,123 word-deck cards.
- The five missing words must be matched to the underlying SUBTLEX-US source before assigning exact positions. They were not assigned guessed ranks.

## Corrections made in this pass

1. Corrected two erroneous `center` definitions that called the American spelling British.
2. Corrected three regional spelling notes from `city center (UK) / city center (US)` to `city centre (UK) / city center (US)`.
3. Changed the two pronunciation prompts from British English to American English and corrected the Turkish translation.
4. Updated the Lexis category classifier's regional spelling token from `favourite` to `favorite`.
5. Updated the sentence-topic classifier to use the American form `city center`.

## Release blockers — do not guess

The following work is still required before Stage 3 can be marked complete:

1. Assign CEFR levels at the sense/example level for the 1,141 word cards, 570 verb/pattern cards and 1,356 sentence cards; do not infer levels from frequency alone.
2. Review the 204 spoken-supplement records without levels.
3. Complete category metadata for the source records and verify that the visible filters classify each card correctly.
4. Reconcile the five unranked word fronts against the SUBTLEX-US source and store traceable ranking provenance.
5. Complete a bilingual editorial pass for natural American English, collocations, meaning precision and Turkish equivalence.
6. Run browser-level regression tests for card navigation, category filters, frequency ordering, audio and progress persistence.

## QA boundary

This pass verifies source structure, duplicate-front checks, frequency-order coverage and the specific corrections listed above. It does not claim a complete human/native-speaker proofread, independent CEFR certification, or successful device-level browser testing. Stage 3 remains open until the release blockers are resolved and regression tests pass.
