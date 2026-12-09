# LEXIS Content Audit — 8 December 2026

## Current source inventory

Counts are from the current `main` shared data source, not the earlier 6 December baseline.

| Collection | Records | Missing CEFR level | Missing category |
|---|---:|---:|---:|
| Words | 1,608 | 1,328 | 1,051 |
| Verbs / verb patterns | 569 | 569 | 545 |
| Full sentences | 1,788 | 1,783 | 1,788 |
| Spoken supplement | 262 | 227 | 0 |
| Daily patterns | 521 | 0 | 0 |
| Context vocabulary | 1,280 | 1,017 | 1,276 |

Context vocabulary has 480 records without an inline example and 479 without an inline Turkish translation. All missing inline fields are covered by the reviewed `LEXIS_CONTEXT_EXAMPLES` fallback at runtime; no current Context vocabulary record with a missing inline example or translation is left without a fallback.

## Frequency ordering

- `WORD_DISPLAY_PRIORITY` contains 2,395 unique entries after five Oxford batches.
- Every single-word record in the Lexis word/verb/spoken/Context vocabulary sources has a priority entry.
- The 22 unranked entries are multi-word expressions, which are displayed in the separate phrase deck and ordered by CEFR level and reviewed source order rather than being assigned unsupported single-word ranks.
- The word deck applies search, initial-letter and part-of-speech filters before sorting the remaining cards by `WORD_DISPLAY_PRIORITY`. Alphabetical order is an explicit optional display mode; the default is frequency priority.
- The 2,057 single-word entries found in SUBTLEX-US are now ordered by descending SUBTLEX-US raw count; 17 single-word entries absent from that corpus retain their reviewed positions in the sequence while corpus-ranked entries are sorted by descending count. The 321 multiword priority entries retain their separate order.

## Duplicate and identity checks

- No duplicate normalized fronts were found within the words, verbs, sentences, spoken supplement, daily patterns or Context vocabulary collections in this audit.
- The 1,781 vocabulary items attached to the 100 Context stories all resolve to the shared language database.
- Multiple records across different collections can represent distinct senses or grammatical functions; they must not be merged solely because the English headword matches.

## Corrections made in the 8 December follow-up

1. Added story-grounded bilingual examples and explicit parts of speech for Context vocabulary records `subway`, `yogurt`, and `recognize`.
2. Corrected the Lexis adjective classifier from the British spelling `favourite` to American `favorite`.
3. Added regression tests for the three story-grounded examples, American spelling in the classifier, and frequency-priority sorting after filters.
4. Aligned Lexis, Context, Pathway and service-worker asset versions.
5. Added 175 curated Oxford 3000 American-English candidate headwords in four batches, with CEFR levels, bilingual meanings/examples, POS categories, and SUBTLEX-US counts. Rebuilt the single-word priority order by SUBTLEX-US frequency. See `OXFORD_3000_EXPANSION_AUDIT.md` for the coverage method and remaining candidate work.

## Remaining editorial release gates — not safe to auto-fill

The source still lacks CEFR metadata for 1,378 word cards, 569 verb/pattern cards, 1,783 sentence cards, 227 spoken-supplement cards and 1,017 Context vocabulary records. These need sense/example-level editorial assignment against a documented CEFR vocabulary reference; frequency alone is not a CEFR level. The missing source category fields also remain extensive, although the Lexis runtime currently classifies cards for its filters.

A complete bilingual native-speaker proofread of every card and every story is not certified by structural tests. Exact SUBTLEX-US numeric frequencies are also not stored in the priority array. These are editorial/data-provenance tasks and remain open until supported by traceable source evidence and review.

## Verification boundary

Automated repository tests validate structure, data links, regressions and code behavior. They do not prove that audio is audible on a user's device, that microphone permissions work on iPhone, or that every responsive layout is visually correct on physical devices. Those final checks require browser/device testing.


## 8 December frequency metadata correction

A case-sensitive cross-check initially flagged `sunday` and `parmesan` as missing from the priority list. Both were already present under their display capitalization (`Sunday` and `Parmesan`); the Lexis runtime normalizes priority keys to lowercase. No priority entries were needed. The two word cards now carry explicit SUBTLEX-US raw counts (2,206 and 57) and source provenance. Regression coverage verifies that every word card resolves through the normalized rank map, that the priority list has no case-insensitive duplicates, and that Sunday precedes Parmesan by corpus frequency.


## 8 December Oxford batch 3

Added 50 further American-English Oxford 3000 candidate cards to Lexis, bringing the curated expansion total to 150 and the word deck to 1,533 records. Each new card has a reviewed Turkish meaning, a natural American-English example and translation, CEFR and part-of-speech metadata, plus a raw SUBTLEX-US count. The 50 terms were selected from the remaining US-eligible candidate transcription by descending SUBTLEX-US raw count. The 2,032 corpus-ranked single-word entries remained in descending raw-count order; the priority array contained 2,320 unique entries at the end of batch 3.

Coverage reconciliation is still provisional. The structured transcription currently exposes 2,979 entries marked common-to-both-editions or US-specific, while the official Oxford American-English PDF is described as the Oxford 3000. The vocabulary-only cross-check (word, verb, spoken, daily-pattern, structure, pronoun and Context vocabulary collections; excluding full-sentence fronts as evidence of standalone vocabulary coverage) found 1,370 missing candidates before batch 3 and 1,320 after it. This supersedes the earlier provisional 1,369 estimate by one candidate. The remaining difference between the transcription and the official 3,000-word standard, including headword/sense and spelling reconciliation, must be resolved before claiming complete Oxford coverage.


## Oxford 3000 batch 4 — 8 December 2026

- Added 25 further missing American-English Oxford headwords: `grab`, `art`, `fighting`, `favor`, `wall`, `force`, `normal`, `jump`, `nose`, `sun`, `professor`, `thousand`, `fear`, `tape`, `suit`, `holy`, `involved`, `nine`, `pop`, `whether`, `dirty`, `cat`, `prison`, `cry`, and `smoke`.
- Each entry was checked against the Oxford headword/level/POS transcription and the SUBTLEX-US raw count, then given a reviewed Turkish meaning and example.
- The shared-database coverage comparison rises from 1,661 to 1,686 of 2,979 US-eligible transcription headwords; 1,293 remain for review. This is a candidate coverage measure, not a claim of official-list completion.
- The current Lexis word deck contains 1,558 records, including 175 Oxford-tagged cards. `WORD_DISPLAY_PRIORITY` contains 2,345 unique entries: 2,032 SUBTLEX-US-ranked single words, 17 single words absent from that corpus, and 321 multiword entries.

### Official Oxford source check for batch 4

All 25 batch-4 headwords were located in Oxford's official [American English Oxford 3000 by CEFR level PDF](https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/American_Oxford_3000_by_CEFR_level.pdf). The CEFR level and selected part of speech on each card match the official entry: `grab` B2 verb; `art` A1 noun; `fighting` B1 noun; `favor` B1 noun; `wall` A1 noun; `force` B1 noun; `normal` A2 adjective; `jump` A2 verb; `nose` A1 noun; `sun` A1 noun; `professor` A2 noun; `thousand` A1 number; `fear` A2 noun; `tape` B1 noun; `suit` A2 noun; `holy` B2 adjective; `involved` B1 adjective; `nine` A1 number; `pop` A2 noun; `whether` B1 conjunction; `dirty` A1 adjective; `cat` A1 noun; `prison` A2 noun; `cry` A2 verb; and `smoke` A2 noun.

The official PDF also lists alternate parts of speech for nine of these headwords: `favor` (B2 verb), `force` (B1 verb), `normal` (B1 noun), `jump` (A2 noun), `fear` (B1 verb), `suit` (B1 verb), `pop` (A2 adjective), `cry` (B2 noun), and `smoke` (A2 verb). The current single-card representation records the selected sense only. Full multi-sense / multi-POS coverage remains an open Stage 2 editorial and data-model task; these alternate senses must not be silently treated as already covered.


## Oxford 3000 batch 5 — 8 December 2026

- Added 25 headwords: `arm`, `tree`, `foot`, `south`, `hat`, `north`, `awful`, `sad`, `roll`, `beginning`, `grand`, `upon`, `twice`, `whose`, `chicken`, `spot`, `reading`, `detective`, `glass`, `type`, `west`, `wine`, `rid`, `arms`, and `arrest`.
- The first 25 records in the fifth batch brought the word deck to 1,583 cards and the Oxford-tagged total to 200; the complete fifth batch now contains 50 records.
- The current provisional comparison rises to 1,711 of 2,979 US-eligible candidate headwords, leaving 1,268 for editorial review and reconciliation.


## 8 December Oxford batch 5 and coverage reconciliation

- Added 50 complete Oxford American-English candidate cards to the shared Lexis word deck. The deck now contains 1,608 word cards; the priority array contains 2,395 unique entries.
- The new batch has CEFR/POS metadata, Turkish meanings, natural American-English examples and translations, stable IDs, and SUBTLEX-US raw counts. Its cards are ordered by descending subtitle frequency.
- Updated the existing `a` card to teach both `a` and `an` in one article entry. Its existing ID `lingua-words-1kp5uex` is unchanged, preserving progress.
- The independent American-English headword transcription contains 2,972 lines. Treating `a/an` as one learning entry gives a provisional 2,971-entry comparison set; 1,731 entries are now covered and 1,240 remain. This comparison is provisional because it differs from the earlier structured 2,979-candidate set and the official PDF contains 3,000 word/sense records.
- Frequency priority now comprises 2,082 SUBTLEX-ranked single words, 17 single words without a SUBTLEX-US match, and 321 multiword entries. Existing multiword/unranked relative order is preserved.


### Batch-5 metadata reconciliation

- Corrected Oxford American-English levels/POS for `upon`, `spot`, `type`, `within`, `whose`, `fellow`, and `pants`.
- The `bear` entry now consistently teaches the A2 animal noun in its example and keeps the B2 verb sense as a secondary note.
- Existing IDs and frequency priority were preserved; regression tests now pin these metadata decisions.


## Oxford 3000 batch 6 — 8 December 2026

- Added 25 further reviewed American-English headwords: dancing, closed, bomb, note, shop, band, magic, copy, warm, pregnant, treat, everywhere, van, cup, taste, hardly, beg, duty, tight, bottle, flying, united, moon, hero, asleep.
- Current word deck: 1633 records, including 251 Oxford-tagged cards. Frequency priority: 2420 unique entries, comprising 2082 SUBTLEX-US-ranked single words, 17 single words without a corpus match, and 321 multiword expressions.
- All new cards have CEFR/POS metadata, Turkish meaning, natural American-English example, Turkish example translation, stable ID, and SUBTLEX-US frequency count.
- Corpus-ranked single words are in descending raw-count order. The 17 unranked single words retain their reviewed slots, and the 321 multiword expressions retain their separate reviewed order.
- Provisional independent-TXT coverage is 1,756 of 2,971 learning entries (treating `a/an` as one article item), with 1,215 candidates still requiring review. The official Oxford PDF and multi-sense/POS reconciliation remain open.


## Batch 6 final CEFR/POS and American usage pass

- Corrected Oxford levels for the selected senses: `note` A1 noun, `warm` A1 adjective, `treat` B2 verb, `van` B2 noun, and `tight` B2 adjective.
- Reworked `shop` as the A1 noun in the natural US expression `coffee shop`; the example and Turkish translation now match that use.
- Added regression tests for these five CEFR corrections and the American-English example.


## PR #296 post-merge reconciliation — 8 December 2026

The post-merge canonical-source check confirms 1,633 word cards, 1,624 exact-form SUBTLEX-US matches and nine intentionally unscored forms. The nine unmatched forms are:

| Form | Why it remains unscored |
|---|---|
| `maximom`, `minimom` | Existing card spellings are not valid standard headwords; preserve their IDs while correcting these editorial typos in a separate reviewed content change |
| `TV program` | Multi-word expression; SUBTLEX word-form matching does not guarantee an exact phrase count |
| `decision-making` | Hyphenated compound; no exact token-level corpus match was accepted |
| `feel like` | Multi-word verb pattern; phrase frequency cannot be inferred from component words |
| `ZIP code` | Multi-word expression; do not substitute counts for ZIP or code |
| `contactless` | No exact entry accepted in the imported SUBTLEX distribution |
| `ain't` | Apostrophe/contraction form not available as an accepted exact match in the distribution |
| `half past` | Multi-word time expression; do not infer phrase frequency from individual tokens |

No values have been fabricated. The nine cards remain represented in the existing display-priority array and keep their stable IDs.

The source-level verification also confirms that all 1,633 cards appear in the priority array (2,420 unique entries overall). The exact-count subset remains descending by raw SUBTLEX-US count; the 17 unscored single-word forms and 321 multiword entries retain their independently reviewed positions.

The earlier inventory table in this audit was captured before the final Oxford batch and is historical, not a current snapshot. For current totals, use the batch-6/PR #296 reconciliation above and the live shared data source.

This follow-up adds an explicit regression test to prevent future edits from assigning guessed frequency values or false corpus provenance to the nine unmatched forms.


## Headword spelling correction — 8 December 2026

- Corrected the invalid headwords `maximom` and `minimom` to `maximum` and `minimum`.
- Corrected their English examples and Turkish meanings/translations.
- Preserved both existing stable card IDs and their positions in the shared display-priority array.
- No SUBTLEX-US frequency count or CEFR/POS label was invented. These two corrected forms remain in the unscored review set until an exact corpus match and sense-level metadata can be verified from source data.
- The nine unscored records therefore remain nine; the two spelling errors have been fixed, not falsely presented as frequency-resolved.


### Official Oxford CEFR verification for corrected headwords

The official American-English Oxford 3000 PDF lists both `maximum` and `minimum` with adjective and noun senses at B2. Their Lexis cards now carry B2 and the adjective category because the authored examples (`maximum capacity`, `minimum age`) teach the adjective use. The noun senses remain noted for clarity. This is a verified CEFR/POS correction; it does not assign an unverified SUBTLEX-US count.


## Reproducible metadata debt report

Run `node scripts/audit-lexis-metadata.js` from the repository root for a read-only summary, or add `--json` to emit the complete machine-readable inventory. The report reads the live shared Lexis deck and lists every word missing CEFR, part of speech, or source metadata; it also checks duplicate normalized headwords/IDs, invalid labels, and Oxford-flagged records that lack the required source, CEFR, POS, or exact SUBTLEX-US provenance.

Missing legacy metadata is reported rather than silently filled. The audit exits non-zero only for structural integrity violations, so the outstanding metadata backlog can be worked through in source-verified batches without blocking unrelated quality checks. Its counts are calculated from the current shared database and must not be copied into this document as permanent totals.


## Oxford 3000 metadata reconciliation — verified batch 7

Twenty existing high-utility verb cards now have their official American-English Oxford 3000 CEFR level, taught-sense part of speech, and source provenance recorded: accept, arrive, believe, borrow, bring, build, choose, clean, decide, explain, forget, happen, improve, invite, learn, leave, remember, spend, travel, and understand. Each card already had an exact SUBTLEX-US count; those counts and all stable card IDs were preserved. No display-priority positions were changed.

CEFR/POS checks were matched against the official [American Oxford 3000 PDF](https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/American_Oxford_3000.pdf), including entries such as accept (A2 verb), arrive/believe/borrow/bring/build/choose/clean/decide/explain/forget/happen/improve/learn/leave/remember/spend/travel/understand (A1 verbs), and invite (A2 verb). The cards for clean and travel are tagged by the verb sense used in their existing examples. Regression tests pin all 20 records to these source values.


## Lexis filter visibility and frequency filtering

The word deck now presents its filters in a visible, labelled, responsive panel instead of relying on initially hidden standalone controls. Search, part of speech, initial letter, exact SUBTLEX-US frequency cohort, and display order can be combined. Frequency cohorts use ranks calculated only from records with a numeric `frequencyCount` and `frequencySource: "SUBTLEX-US"`; unmatched forms have a separate filter and are never assigned estimated ranks. The default remains the shared SUBTLEX display priority, with alphabetical order as an explicit alternative. No CEFR level filter is exposed, in keeping with the approved Lexis interface.


## Lexis semantic filter taxonomy

The word filter panel now supports the approved three-part semantic grouping for nouns, adjectives and adverbs: Group A (basic/concrete), Group B (everyday/general-use) and Group C (abstract/intermediate). These categories are curated headword memberships, not inferred from frequency or guessed from CEFR. Category-specific level-band filtering is available for A1–A2 and B1–B2, with unverified-level records separately selectable.

Verbs use the four agreed subgroups: Physical Actions, Daily Life, Mental & Communication, and State & Change. A separate ungrouped option keeps unreviewed words accessible. The taxonomy is loaded from `shared/data/lexis-filter-taxonomy.js`; regression tests require each listed headword to exist in the appropriate source collection and prohibit membership in more than one group. Existing card IDs, progress and SUBTLEX ordering remain unchanged.


## Verb subgroup coverage across Lexis decks

The four agreed verb subgroups now apply in both places where verb learning content appears: single-word verb cards in the main word deck and multiword verb patterns in the Expressions & Patterns deck. This prevents phrasal verbs and common verb patterns from being invisible to the subgroup filters merely because they are stored as phrase cards. The phrase deck retains its separate communicative-category filter, and ungrouped records remain selectable.


## Lexis main category hierarchy

The word-type filter is organized around two main study areas: (1) nouns, adjectives and adverbs together, with the document's Group A/B/C and A1–A2/B1–B2 filters; and (2) verbs as a separate main category, with exactly four use-based subgroups: Physical Actions, Daily Life Verbs, Mental & Communication Verbs, and State & Change Verbs. A separate catch-all preserves access to other or not-yet-classified records. Selecting one main category hides the unrelated subgroup controls and resets their stale selection, preventing cross-category filters from accidentally excluding cards.


## 9 December 2026 — reconciled Stage 2 snapshot

The following counts were recalculated from the current shared data and reviewed filter metadata on the reconciliation branch. They supersede the earlier inventory table above where counts differ.

| Collection | Records | Missing source-verified CEFR | Missing category metadata |
|---|---:|---:|---:|
| Lexis words | 1,658 | 83 | 0 |
| Verbs / verb patterns | 569 | 316 | 0 |
| Full sentences | 1,788 | 1,783 | Not treated as lexical POS |
| Spoken supplement | 262 | 55 | 0 |
| Daily patterns | 521 | 0 | 0 |

- All 569 verb/pattern records now have a reviewed category in shared metadata, including verb, phrasal, grammar, other and noun-sense records. No CEFR level was inferred from frequency.
- The 162-entry POS audit register is fully reviewed: 88 nouns, 42 verbs, 21 adjectives, 7 adverbs, 2 prepositions and 2 function/other entries. No entry remains unclassified in that register.
- A complete comparison of the 1,658 word cards against shared filter metadata now has **0 POS disagreements and 0 CEFR disagreements** wherever both sources provide a value.
- Nine legacy POS labels were aligned with their taught examples: `hidden`, `toasted`, `dressing`, `housekeeping`, `hiking`, `frustrated`, `refreshed`, `grilled` and `icing`.
- The 25 Oxford batch-7 cards are restored to the current shared deck; the seven curated Oxford batches now contain 275 cards. The display-priority array contains 2,445 unique entries, with the new batch inserted by descending SUBTLEX-US raw count.
- The official Oxford American-English PDF remains authoritative. The independent candidate comparison is provisional at 1,781 of 2,971 learning entries; 1,190 candidate headwords remain for sense/spelling reconciliation. This does not certify complete official Oxford 3000 coverage.

The remaining CEFR gaps require a source-backed, sense/example-level review against the official Oxford American-English reference or another explicitly documented CEFR source. Frequency is not a CEFR assignment method. Full bilingual native-speaker proofreading and physical-device verification remain separate release gates.


## 9 December — source-backed CEFR gap review

- Assigned CEFR levels to 20 additional word cards only where the taught headword or its transparent inflection matched an official Oxford American-English entry.
- The 17 Oxford 3000 mappings are: `these` ← `this` (A1), `unfolded` ← `unfold` (B2), `disagreed` ← `disagree` (A2), `removed` ← `remove` (A2), `forgotten` ← `forget` (A1), `downloaded` ← `download` (A2), `delayed` ← `delay` (B2), `nearest` ← `near` (A1), `vegetables` ← `vegetable` (A1), `strangers` ← `stranger` (B1), `curtains` ← `curtain` (B1), `seeds` ← `seed` (B1), `chose` ← `choose` (A1), `fitted` ← `fit` (A2), `shining` ← `shine` (B1), `marked` ← `mark` (A2), and `quieter` ← `quiet` (A1).
- Three direct Oxford 5000 American-English B2 entries were verified: `mechanism`, `membership`, and adjective `hidden`.
- Card and filter metadata both retain `levelSource` provenance for each assignment. No level was assigned to a word merely because it seemed similar to another word.
- Corrected three taught-sense POS errors discovered during this review: `nearest` adjective, `closer` adverb and `quieter` adjective.
- The word-deck CEFR gap is now **83**, down from 155. Remaining forms absent from the official Oxford lists, C1-only entries, and derivational forms without a verified matching headword remain unassigned pending a separate documented source.

- Three further official Oxford 3000 mappings were verified: `closer` ← adverb `close` (B1), `coins` ← `coin` (B1), and `nuts` ← `nut` (A2). The lemma and source are stored separately from the normalized `levelSource` label.

- A further taught-example POS pass corrected nine remaining word-card labels: `vegetarian`, `inconvenient`, `unfamiliar`, `sewn`, `folded`, `garlic`, `unsure`, `unwell` and `handmade`. Both card and filter metadata now reflect the actual part of speech used in each example.

- A further 26 CEFR levels were verified against Cambridge Dictionary entries with matching taught senses: `tray` B2, `cough` B1, `pharmacist` B2, `luggage` A2, `yogurt` A2, `bakery` B2, `mug` A2, `foggy` A2, `garlic` A2, `suitcase` A2, `mushroom` A2, `lobby` B2, `sunset` B1, `drawer` A2, `postcard` A2, `wallet` A2, `unsure` B2, `inconvenient` B2, `unfamiliar` B2, `unwell` B1, `ingredients` B1 (lemma `ingredient`), `fountain` B1, `guidebook` A2, `surname` A2, `escalator` B2 and `cathedral` A2. The source label and lemma are stored separately in metadata.

- Five further Cambridge Dictionary sense-level mappings were verified (four closed additional gaps; one normalized existing metadata): `safe` A1, `inexpensive` B1, `jealous` B2 (the example now explicitly teaches envy of another person's success), `messy` B1 and `priceless` B2.
- Corrected a mismatched Turkish translation on `brightened`: the translation now matches the sentence about the speaker's face brightening when his daughter answers. The `roundabout` note now records the common US synonym `traffic circle`.

- Ten further direct Cambridge Dictionary headword levels were verified and added: `roundabout` A2 (with the US synonym `traffic circle` noted), `dangerously` B1, `carelessly` B2, `safely` B1, `cheerfully` B2, `confidently` B2, `smoothly` B2, `politely` B1, `warmly` B2 and `gently` B2.

- Structural completeness was rechecked across all current core collections: 1,658 word cards, 569 verb/pattern cards and 1,788 full-sentence cards have non-empty meaning, English example and Turkish translation fields; every card has a unique stable ID and each collection has unique normalized fronts.

- Nine further Cambridge Dictionary noun mappings were verified: `maintenance` B2, `manufacturer` B2, `admiration` B2, `reflection` B2 (mirror-image sense), `baggage` B1, `baker` B1, `bravery` B2, `kindness` B2 and `takeout` B1.
