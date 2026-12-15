# LINGUA quality gates

These rules govern vocabulary data, search behavior, asset versioning, and regression tests.

## 1. Tests must validate behavior, not freeze implementation details
- Do not hard-code old cache or asset versions in unrelated feature tests.
- For asset freshness, compare the version loaded by each HTML entry point with the exact asset version precached by the service worker.
- A version bump is valid only when the corresponding file changed and all references are synchronized.
- Keep exact version assertions only in a dedicated asset-manifest consistency test.

## 2. Lexical integrity is not negotiable
- Every word card must have a unique stable ID and headword, Turkish meaning, natural English example, and accurate Turkish translation.
- Part of speech and CEFR levels must be supported by reviewed source data. Never infer missing labels merely to satisfy a test.
- If a card teaches a specific sense, its POS must describe that sense consistently across the card, reviewed metadata, and audit files.
- New cards must not silently invalidate batch counts, duplicate checks, example uniqueness, or provenance checks.

## 3. Frequency data must be evidence-based
- A SUBTLEX-US count may be assigned only when traceable to the published corpus/source file.
- Never invent or estimate a frequency count for a new synonym or supplemental card.
- Cards with verified SUBTLEX-US counts must appear in the frequency-priority index and be ordered by descending corpus count.
- Cards without verified counts remain explicitly unranked; do not pretend editorial order is measured subtitle frequency.
- Tests must distinguish verified frequency coverage from the documented unverified legacy/supplemental remainder. Any change to that remainder requires an explicit reviewed-data explanation.

## 4. Search must be precise and useful
- Match complete tokens; do not match arbitrary substrings inside unrelated words.
- Preserve Turkish letter distinctions, especially ı/i and c/ç, so acı and açı are not conflated.
- English headword exact matches rank before English prefixes; Turkish meanings, translations, and examples are fallback matches.
- A Turkish query with multiple meanings should return all reviewed senses, each with a clear example and translation.
- Add regression cases for false positives, diacritics, multiword queries, and actual shared-dataset results.

## 5. Service-worker deployment consistency
- Increment the cache key when deployed assets change.
- Update the precache/on-demand asset manifest and HTML query versions together.
- Automated tests should derive expected versions from the current manifest or assert cross-file consistency, not require a historical version string.

## 6. Change-control and release gate
- Run the full automated suite after each data or search change.
- Investigate every failing test. Fix product/data defects; update obsolete assertions only when the intended behavior or reviewed dataset has legitimately changed.
- Do not delete tests, broadly loosen thresholds, or merge with unexplained failures.
- A release is ready only when the full suite passes and the PR diff contains no unreviewed vocabulary metadata or fabricated corpus values.
