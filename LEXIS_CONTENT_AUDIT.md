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
| Spoken supplement | 204 | 204 | 0 | 0 |
| Daily patterns | 474 | 0 | 0 | 0 |
| Basic structures | 52 | 0 | 0 | 0 |
| Pronoun cards | 35 | 0 | 0 | 0 |
| Context vocabulary | 1,260 | 1,019 | 485 | 485 |

A missing field means the field is absent from that shared record; for Context vocabulary, the expression may still occur in a story. The story-to-vocabulary relationship needs a separate check before classifying each missing example as an editorial defect.

## Frequency ordering

The shared data contains a `WORD_DISPLAY_PRIORITY` list with 1,768 entries. It currently matches 1,132 of the 1,141 word cards. Nine cards do not have a priority entry: `after`, `because`, `before`, `once`, `since`, `until`, `while`, `TV program` and `unless`.

The priority list is an existing curated display order. Its source corpus, date, tokenization and ranking method are not documented. Therefore it must not be described as a verified corpus-frequency ranking until provenance is recorded.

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
