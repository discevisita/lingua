# LEXIS Content Audit — Baseline Findings

**Date:** 6 December 2026  
**Stage:** 2 of the LINGUA three-stage quality programme  
**Status:** baseline automated audit and first American-English cleanup completed; sense-level CEFR audit remains open

## Scope

Reviewed the shared content payload used by Lexis and Context, including words, verbs, full sentences, spoken supplement, daily patterns, basic structures, pronoun cards and Context vocabulary.

## Baseline data-quality results

| Collection | Records | Missing CEFR level | Missing example | Missing Turkish translation |
|---|---:|---:|---:|---:|
| Words | 1,141 | 1,141 | 0 | 0 |
| Verbs / verb patterns | 570 | 570 | 0 | 0 |
| Full sentences | 1,356 | 1,356 | 0 | 0 |
| Spoken supplement | 234 | 204 | 0 | 0 |
| Daily patterns | 480 | 0 | 0 | 0 |
| Basic structures | 52 | 0 | 0 | 0 |
| Pronoun cards | 35 | 0 | 0 | 0 |
| Context vocabulary | 1,260 | 1,019 | 485 | 485 |

A missing field means the field is absent from that shared record; for Context vocabulary, the expression may still occur in a story. The story-to-vocabulary relationship needs a separate check before classifying each missing example as an editorial defect.

## Frequency ordering

The word deck now uses a 2,123-entry, unique `WORD_DISPLAY_PRIORITY` order derived from SUBTLEX-US American film/TV subtitle frequency. Of the 1,141 original `DECKS.words` records, 1,136 have an entry; five remain unranked: `after`, `because`, `once`, `since` and `unless`. All 30 newly added B1–B2 single-word records are included in the subtitle-frequency order. The priority array stores ordering, not the underlying numeric frequency values.

`WORD_DISPLAY_PRIORITY` is a single-word frequency order. The six new B1–B2 multi-word collocations are not included in that single-word list; they remain in `DAILY_PATTERNS`, where Lexis orders phrase cards by CEFR level and preserves their existing array order within a level. Multi-word expressions need a separate phrase-frequency reference before they can be assigned evidence-based relative ranks.

## B1–B2 vocabulary synchronization — 6 December 2026

- Added 30 previously missing single-word records drawn from B1–B2 course content to `SPOKEN_SUPPLEMENT`. Each record includes a concise Turkish meaning, a natural American-English example, its Turkish translation, a part-of-speech category and a CEFR level.
- Added 6 genuinely new multi-word records to `DAILY_PATTERNS`, covering useful collocations from the B1–B2 course content. Twelve additional course expressions were already present in the existing verb-pattern collection, so those records were reused instead of creating duplicates.
- Added 36 entries to `WORD_DISPLAY_PRIORITY`; all 36 newly added records are covered. Lexis applies this list while retaining the underlying card indices, so existing progress indices are not reordered.
- Post-edit counts: 234 spoken-supplement records, 480 daily-pattern records and 1,804 priority entries. No duplicate fronts were found for the 36 new records across the indexed content collections; all have the required meaning/example/translation fields.
- **Frequency limitation:** the original 1,768-entry priority list did not document its source corpus or ranking method. The 36 additions are an editorially ordered extension, not exact numeric SUBTLEX-US ranks. The appropriate American-English subtitle reference is [SUBTLEX-US](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexus), based on 51 million words of American film/TV subtitles and providing word-frequency and contextual-diversity measures. A complete, numeric re-ranking of the full deck still requires importing and matching that source list; this update does not claim that this final corpus-ranking step is complete.

## Duplicate and sense handling

The shared index contains multiple records for 321 normalized headword keys across collections. These are not automatically duplicate errors. For example, `you`, `it`, `her` and `his` occur with distinct subject, object and possessive functions. The new `getVocabularyAll(term)` API preserves all matching records; the legacy `getVocabulary(term)` continues to return the first match for compatibility.

## American-English consistency

A targeted automated sweep found UK spellings in shared card examples, headwords and Context stories (including forms such as favourite, colour, centre, neighbour, licence, programme, organised, travelling, cancelled and practise). These were normalized to American English spellings/usages, including `favorite`, `color`, `center`, `neighbor`, `license`, `program`, `organized`, `traveling`, `canceled` and `practice`. Transit references were changed to `subway` / `subway station` where the intended meaning was U.S. public transit.

The spelling regression scan now returns zero matches for the audited UK spelling patterns across the shared content payload and Context stories. This is a targeted spelling check, not a complete native-speaker review of every sentence.

## Priorities for the remaining Lexis audit

1. **P0 — CEFR metadata:** assign levels at the sense/example level using a documented reference and editorial review. Do not assign levels mechanically from frequency rank.
2. **P0 — Frequency provenance:** record the corpus/list, date, normalization and ranking method behind the priority order; fill the nine missing priority entries after editorial review.
3. **P1 — Context and sense integrity:** review same-headword records across word, verb, phrase and Context collections; preserve distinct senses and grammatical functions.
4. **P1 — Category metadata:** 1,097 word cards and 545 verb cards have no category value. Add consistent parts-of-speech labels where they materially improve filtering.
5. **P1 — Context vocabulary completeness:** verify each of the 485 Context vocabulary records without an example/translation against the 100 source stories; add a faithful contextual example and Turkish equivalent where absent.
6. **P2 — Bilingual editorial proofread:** check natural American English, collocations, sense precision, Turkish equivalence, register and spoken frequency.

## Quality gate

No automated level tagging will be treated as CEFR certification. A card is ready only when its specific meaning, English example, Turkish support, grammatical role and level agree. Exact corpus frequency claims require traceable evidence.
