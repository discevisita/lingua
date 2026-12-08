# Oxford 3000 expansion audit — 8 December 2026

## Source and method

- Primary standard: [Oxford 3000 by CEFR level — American English](https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/American_Oxford_3000_by_CEFR_level.pdf). Oxford describes the list as its core A1–B2 vocabulary, selected using corpus frequency and learner usefulness.
- Candidate coverage cross-check: a structured third-party transcription of the Oxford 3000 grouped by CEFR level. It is used for gap discovery, not as the authority for American spelling.
- Frequency order: SUBTLEX-US subtitle corpus word counts. Single-word priority is ordered by descending raw count; entries absent from SUBTLEX-US retain their reviewed positions in the sequence while corpus-ranked words are sorted by count. Multiword expressions retain their separate existing order.
- Oxford headword, CEFR level, and part of speech/sense are distinct fields. A word already present as a phrase or in a separate verb/Context collection is not automatically duplicated as a new card.

## First curated batch

Added 100 missing Oxford headwords to the Lexis word deck in two curated batches of 50. Each record includes:
- American-English headword and Oxford CEFR level
- reviewed Turkish meaning
- natural American-English example sentence and accurate Turkish translation
- part-of-speech category
- source marker and SUBTLEX-US frequency count

The first batch is selected from the highest-frequency missing candidates in SUBTLEX-US, not alphabetically. The first 50 cards are tagged `expansionBatch: "2026-12-08"`; the next 50 use `expansionBatch: "2026-12-08-02"`.

## Coverage baseline

The first automated comparison against the structured Oxford 3000 transcription found 1,469 missing candidate headwords across the existing single-word collections before this batch. After the first 100 curated additions, 1,369 candidate headwords remain for review and completion.

This is a provisional gap count: the final pass must reconcile American/British spelling variants and Oxford's sense/part-of-speech distinctions against the official American-English PDF before declaring full coverage. British-only spellings must not be introduced into this American-English course.

## Quality gates for each next batch

1. Confirm the headword and CEFR level against the official American-English Oxford list.
2. Check whether the item already exists under another spelling, part of speech, sense, or collection.
3. Add a concise, context-appropriate Turkish meaning.
4. Write a natural American-English example and an accurate Turkish translation.
5. Add the correct Lexis category and SUBTLEX-US frequency count where available.
6. Rebuild and test the frequency priority, uniqueness, data references, and asset cache versions.
