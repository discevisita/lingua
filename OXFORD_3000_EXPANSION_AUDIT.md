# Oxford 3000 expansion audit — 8 December 2026

## Source and method

- Primary standard: [Oxford 3000 by CEFR level — American English](https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/American_Oxford_3000_by_CEFR_level.pdf). Oxford describes this as core A1–B2 vocabulary selected using corpus frequency and learner usefulness.
- Candidate coverage cross-check: a structured third-party transcription of the Oxford 3000 grouped by CEFR level. It is used for gap discovery, not as the authority for American spelling.
- Frequency order: SUBTLEX-US subtitle corpus word counts. Single-word priority is ordered by descending raw count; entries absent from SUBTLEX-US retain their reviewed positions, and multiword expressions retain their separate existing order.
- Oxford headword, CEFR level, and part of speech/sense are distinct fields. A word already present as a phrase or in a separate verb/Context collection is not automatically duplicated as a new card.

## Curated batches

Added 225 candidate headwords in five curated batches (50, 50, 50, 25 and 50). Each card includes:
- American-English headword and Oxford CEFR level
- reviewed Turkish meaning
- natural American-English example sentence and accurate Turkish translation
- part-of-speech category
- source marker and SUBTLEX-US raw frequency count

Batch tags:
- `2026-12-08`: first 50
- `2026-12-08-02`: second 50
- `2026-12-08-03`: third 50
- `2026-12-08-04`: fourth 25
- `2026-12-08-05`: fifth 50

The third batch adds high-frequency remaining candidates including `honor`, `anywhere`, `swear`, `dress`, `window`, `totally`, `trip`, `radio`, `hungry`, `bus`, and `truck`. The full 225-card set is ordered by SUBTLEX-US raw count in the priority list, not alphabetically.

## Coverage baseline

The current structured transcription contains 3,049 Oxford3000 keys, of which 2,979 are common-to-both-editions or US-specific after excluding UK-only records. A vocabulary-only comparison across Lexis words, verbs, spoken supplement, daily patterns, basic structures, pronoun cards and Context vocabulary found 1,370 missing candidates before batch 3. After adding the fifth batch, 1,240 candidates remain in the current independent American-English transcription comparison (1,731 covered of 2,971 learning entries).

This is a provisional candidate-work count, not a certification of full Oxford coverage. The official American-English PDF is the authority. The 21-headword discrepancy between the transcription's US-eligible set and the official 3,000-word standard, as well as headword/sense, part-of-speech and spelling variants, remains open for final reconciliation. The earlier provisional 1,369 count is superseded by this reproducible 1,370 pre-batch figure.

## Quality gates for each next batch

1. Confirm the headword and CEFR level against the official American-English Oxford list.
2. Check whether the item already exists under another spelling, part of speech, sense, or collection.
3. Add a concise, context-appropriate Turkish meaning.
4. Write a natural American-English example and an accurate Turkish translation.
5. Add the correct Lexis category and SUBTLEX-US frequency count where available.
6. Rebuild and test the frequency priority, uniqueness, data references, and asset cache versions.


The fourth batch adds 25 additional missing high-frequency headwords. The official Oxford American-English PDF remains the final authority; the structured transcription's 21-headword discrepancy and sense/spelling reconciliation are still open, so coverage remains provisional.


## Oxford 3000 batch 5 — 8 December 2026

- Added 25 further American-English Oxford headwords selected by descending SUBTLEX-US count: `arm`, `tree`, `foot`, `south`, `hat`, `north`, `awful`, `sad`, `roll`, `beginning`, `grand`, `upon`, `twice`, `whose`, `chicken`, `spot`, `reading`, `detective`, `glass`, `type`, `west`, `wine`, `rid`, `arms`, and `arrest`.
- Headword, Oxford level and part of speech were checked against the American-English Oxford transcription; frequency values were checked against SUBTLEX-US.
- Every card includes a Turkish meaning, natural example, faithful Turkish translation, CEFR level, category, stable ID and frequency provenance.
- Provisional candidate coverage increases from 1,686 to 1,711 of 2,979; 1,268 candidate headwords remain. This remains a provisional transcription-based measure, not official-list certification.


## Oxford 3000 batch 5 — 8 December 2026

- Added 50 further missing American-English headwords in descending SUBTLEX-US raw frequency: `arm`, `tree`, `foot`, `south`, `hat`, `north`, `awful`, `sad`, `roll`, `beginning`, `grand`, `upon`, `twice`, `whose`, `chicken`, `spot`, `reading`, `detective`, `glass`, `type`, `west`, `wine`, `rid`, `arms`, `arrest`, `neck`, `wind`, `within`, `impossible`, `bunch`, `pants`, `clock`, `tea`, `fellow`, `lay`, `hole`, `guard`, `bear`, `wild`, `beach`, `leg`, `worst`, `shooting`, `suddenly`, `writing`, `river`, `burn`, `aunt`, `queen`, and `innocent`.
- Each new card has a reviewed Turkish meaning, a natural American-English example and translation, a CEFR level and part-of-speech category, a stable ID, and its SUBTLEX-US raw count/provenance.
- The existing `a` card now explicitly teaches both forms `a/an` and preserves its existing learner-progress ID; the article pair is treated as one Oxford learning entry rather than two separate cards.
- The single-word priority list now contains 2,395 unique entries: 2,057 corpus-ranked single-word entries, 17 single-word entries without a SUBTLEX-US match, and 321 multiword entries retained in their reviewed order. The 2,057 corpus-ranked single words are ordered by descending SUBTLEX-US raw count; the multiword and unranked entries retain their relative order.
- Current comparison against the independent American-English TXT transcription: 2,972 lines, or 2,971 learning entries after treating `a/an` as one article item. The shared vocabulary collections cover 1,731 of these entries; 1,240 candidates remain. This is a provisional comparison, not a claim that the official Oxford PDF has been fully reconciled.
- An independent structured transcription of the American list differs from the earlier 2,979-candidate transcription by seven entries. The official Oxford American-English PDF remains the final authority; its 3,000 word/sense records, including repeated headwords with different parts of speech or senses, still need exact reconciliation before full coverage can be certified.
- Next frequency-ranked candidates begin with `dancing`, `closed`, `bomb`, `note`, `shop`, `band`, `magic`, `copy`, `warm`, and `pregnant`.


## Official American-English metadata reconciliation — batch 5

A second pass against the official American-English Oxford PDF corrected the following batch-5 records: `upon` B2 preposition, `spot` B1 noun, `type` A1 noun, `within` B2 preposition, `whose` A2 (stored in the app's `other` category), `fellow` B2 adjective, and `pants` A1 noun. The `bear` card now uses the A2 animal noun as its primary entry and example; the B2 verb sense “dayanmak/katlanmak” is explicitly noted rather than mixing a verb example into a noun card. These changes improve CEFR/POS fidelity without adding duplicate headwords or changing card IDs.


## Canonical inventory and filter rebuild — 8 December 2026

- Added a single shared vocabulary file: `shared/data/lexis-vocabulary.js`. It consolidates the existing Lexis word and verb cards, spoken supplement, single-word Context vocabulary, and the American Oxford 3000 CEFR inventory. Context loads the same canonical file; legacy source arrays remain intact for compatibility and progress migration.
- The CEFR candidate source is a structured transcription of the Oxford American-English list, cross-checked against Oxford's official American-English PDF. It yields 3,288 level assignments across A1/A2/B1/B2 and 2,967 distinct normalized headwords because some headwords recur at more than one level/sense. This is a candidate inventory, not a final certification of all Oxford sense/POS entries.
- Current canonical file: 3,677 unique normalized single-word headwords, including 2,967 Oxford candidate headwords and 710 additional non-Oxford/context words.
- CEFR assignment coverage: Oxford level memberships retained per headword in `oxfordLevels`; the UI filters A1–A2 and B1–B2 using those memberships rather than flattening multi-level headwords into one incorrect level.
- SUBTLEX-US subtitle frequency counts are attached to 2,965 of the 2,967 Oxford candidate headwords. Counts are from the 51-million-token American film/TV subtitle corpus; per-million values are stored as count / 51. The default word sort now uses descending SUBTLEX-US count, with the previous priority list as a fallback for unranked items. SUBTLEX-US is therefore the film/TV frequency basis, not a generic web-frequency proxy.
- The new filter controls are: CEFR group (A1–A2 / B1–B2), the user's topic taxonomy (Groups A, B and C), part of speech, and the four verb subgroups (physical actions; daily-life routines; mental/communication; state/change).
- Translation quality gate: 1,331 canonical entries are currently marked `translationStatus: "pending"` because a complete Turkish meaning and/or a reviewed example translation is not present. These entries remain in the shared master inventory but are withheld from the active study deck; existing reviewed cards remain available. This is deliberate: no invented Turkish translations or unnatural example sentences are being published as finished cards.
- Consequently, the master inventory is substantially expanded, but Oxford coverage and translation QA are **not yet complete**. The remaining 1,331 pending entries must receive reviewed meanings, natural American-English examples, and faithful Turkish translations before being activated. Topic assignments marked `Diğer / Konu denetimi` also require semantic review; they are not treated as verified topic labels.

## Verification performed

- Canonical headword normalization is unique; no duplicate normalized headword records are emitted.
- Oxford candidate level membership is retained for every imported candidate.
- SUBTLEX-US count matching was checked for the full Oxford candidate set.
- Legacy source collections and IDs are retained; progress migration maps old word and verb indices into the canonical list.
- Lexis and Context both load the canonical file; Context's shared vocabulary lookup is enriched from it.
- UI controls and event handlers are present for CEFR, topic, and verb subgroup filters.
- Full browser/device interaction tests and the final official-PDF sense/POS reconciliation remain outstanding; this branch is not being represented as a completed production release.


### Follow-up integrity correction — pronouns and translation gate

The first canonical QA pass found 81 previously active records without both a Turkish meaning and example translation. These have now been moved to the pending review state rather than left visible as incomplete cards. The 30 distinct headwords represented by the dedicated 35-card pronoun collection have also been merged into the canonical master as `pronounEntries`, while remaining excluded from the general word-card deck to preserve the separate pronoun-learning section.

After this correction:
- Canonical master remains 3,677 unique headwords.
- 2,970 records are tagged as Oxford 3000 candidates; 3,291 CEFR memberships are retained.
- 2,965 Oxford candidate headwords have SUBTLEX-US counts.
- 1,331 records remain pending translation/example review.
- 2,316 fully translated, non-pronoun headwords are eligible for the general word-card deck; pronouns remain in their dedicated deck.
- All 81 incomplete legacy records are now withheld, not silently displayed as complete.

This remains a draft implementation. The remaining translation/example review, the 5 unmatched Oxford/SUBTLEX forms, the 1,819 broad topic fallback assignments, and final official-PDF sense/POS reconciliation must be completed before release.


### Final draft status after filter grouping

- The topic selector now displays the exact Group A, Group B and Group C hierarchy from the user's taxonomy using grouped options; the CEFR group selector and four verb subgroup selector remain separate controls.
- Five Oxford candidate forms remain unmatched in the SUBTLEX-US count table: `dvd`, `long-term`, `old-fashioned`, `smartphone`, and `t-shirt`. They remain unranked by SUBTLEX rather than receiving invented counts.
- The 1,819 records labelled `Diğer / Konu denetimi` are explicitly not considered semantically verified topic assignments. This backlog is still open.


### Current canonical data verification — 8 December 2026 (latest branch check)

- Canonical file currently contains **3,729 unique headword records**, including **2,971 Oxford 3000 headwords**. The official Oxford inventory has 3,000 word/sense entries; repeated headwords and POS/sense distinctions explain why the unique headword total is lower.
- **3,366** canonical records have a matched SUBTLEX-US frequency count. Unmatched items remain unranked rather than receiving fabricated frequency values.
- **2,398** records are currently marked ready for study; **1,331** remain pending reviewed Turkish meaning/example translation and are excluded from active Lexis cards.
- The topic taxonomy exposes all 18 user-requested topics in Group A/B/C and all four verb subgroups. Topic assignments still labelled 'Diğer / Konu denetimi' remain an editorial backlog, not verified semantic classifications.
- Added a regression test for canonical uniqueness, Oxford CEFR/POS metadata, SUBTLEX-US matching, pending-card exclusion, Lexis/Context shared-file loading, and all requested topic/verb filter labels.
- The pull request remains a draft. No production deployment or full-browser verification is claimed until the pending content review and remaining topic/sense reconciliation are complete.


CI trigger check: run the full repository quality workflow on this pull-request revision before merge.
