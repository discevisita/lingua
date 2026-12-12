# CEFR Alignment & Quality Audit

**Scope:** Lingua platform — Pathway, Lexis, Context and shared language data  
**Audit type:** repository-level structural and editorial review  
**Status:** baseline review completed; full human linguistic certification not claimed

## Shared CEFR policy

Use the Council of Europe CEFR Companion Volume (2020) as the common reference. Assign levels by what a learner can actually understand or do in context, not by a grammar label alone.

Every level-tagged item should have:
- a defensible A1, A2, B1 or B2 level and a short rationale in editorial metadata where practical;
- language complexity, vocabulary load, sentence length and assumed prior knowledge appropriate to that level;
- a natural communicative purpose and a realistic context;
- accurate English, faithful and natural Turkish support;
- consistent progression and no unexplained jumps in prerequisite knowledge.

Do not infer a learner's overall CEFR level from a single grammar quiz or vocabulary count. Report the four skills separately: reception (reading/listening) and production/interaction (speaking/writing). Use can-do outcomes and performance evidence.

## Module-specific requirements

### PATHWAY
- Map each lesson to CEFR can-do outcomes, not only grammar topics.
- Each lesson must include an observable communicative task and formative assessment.
- A level checkpoint must sample reading, listening, spoken interaction/production and writing; grammar is supporting evidence, not the sole measure.
- Progression requires evidence across skills and delayed review, not only a one-time score.
- Keep A1/A2 foundations explicit before B1/B2 tasks; distinguish consolidation (A1+) from formal A2 outcomes.

### LEXIS
- Every card's CEFR label must reflect the meaning and example shown; polysemous words may need separate sense-level labels.
- Keep single words, fixed expressions, verb patterns and sentence-building frames correctly classified.
- Examples must demonstrate the target sense and a realistic communicative use at the stated level.
- Prioritise high-frequency, widely dispersed everyday language; mark specialist, regional, formal and idiomatic items where useful.
- A frequency claim requires a traceable corpus/list and method; do not present curated order as exact corpus ranking without evidence.

### CONTEXT
- Tag each reading by the overall reading demand, not the most advanced word in it.
- Keep text length, syntax, cohesion, inference load and vocabulary density appropriate to its level.
- Questions must test the stated reading objective (gist, detail, inference, reference, attitude) and have one defensible answer.
- Include a short level-appropriate output task (spoken or written) so reading is connected to active use.
- Turkish translation must preserve meaning, tense, reference and tone without giving away quiz answers.

### SHARED DATA
- Use one canonical CEFR label vocabulary: A1, A2, B1, B2. Use A1+ / A2+ only as clearly marked bridge/consolidation bands, never as substitutes for official CEFR levels.
- Preserve stable IDs and learner progress when correcting or splitting cards.
- Keep level metadata and filters consistent across all modules.

## Verified baseline findings — 6 December 2026

- PATHWAY currently contains **82 active lesson records**: 20 A1, 22 A2, 23 B1 and 18 B2. This count is based on unique source lesson IDs after the Stage 2 update; earlier 11-, 36- and 62-record snapshots are historical and superseded.
- Every active lesson has an observable communicative goal. These are editorial can-do summaries, not official Council of Europe descriptor quotations or independent certification.
- A1 has dedicated reading/listening and writing/speaking practice modules; A2, B1 and B2 also include integrated skill practice. The four-skill assessment remains incomplete because tasks are not yet separately scored against validated performance rubrics. Browser text-to-speech is synthetic speech, not authentic recorded audio.
- CONTEXT currently has 100 level-tagged story records in the A2/B1 bands: 74 A2 and 26 B1. A1 and B2 coverage remains a gap for full-pathway alignment.
- Shared language data contains 767 explicit A1–B2 level tags: 20 A1, 505 A2, 214 B1 and 28 B2. This distribution is strongly concentrated in A2; it should not be interpreted as a balanced level distribution or as corpus frequency.
- Lexis includes multiple card families (words, verbs/patterns, expressions, structures, pronouns, tenses and sentences). Polysemous headwords may need sense-level labels.
- A model-assisted review is not a full human bilingual/native-speaker proofread; exact corpus ranking has not been established.

## Priority improvement plan

1. **P0 — Level integrity:** audit every level tag against the specific sense, example, reading text and task; flag ambiguous or missing tags.
2. **P0 — Pathway outcomes:** expand the blueprint through B2 and map every lesson to measurable CEFR can-do descriptors across skills.
3. **P1 — Context balance:** identify A1 and B2 gaps, then create or adapt readings only where they fit genuine CEFR descriptors; do not pad counts.
4. **P1 — Lexis precision:** split sense-level labels where needed; audit expressions and verb patterns separately from single-word headwords.
5. **P1 — Assessment validity:** add skill-balanced checkpoints and productive tasks; retain grammar/vocabulary quizzes as formative practice.
6. **P2 — Editorial review:** native-speaker/editor review in batches, followed by automated regression checks for duplicates, missing fields, translations and filters.

## Release gate

A release may be described as **CEFR-aligned** only when:
- level tags and learning outcomes have been reviewed;
- all module filters and progress mappings still work;
- representative tasks at every claimed level have been checked;
- automated structural and JavaScript checks pass;
- unresolved editorial limitations are disclosed.

A release must not be described as CEFR-certified or professionally certified without independent expert assessment.


## PATHWAY first-pass findings — 6 December 2026

Historical first-pass snapshot: the initial core `lessons` array contained 11 records (4 A1, 6 A2 and 1 B1). This was not the full runtime course because expanded records are inserted later. The current active course contains 82 records; see the Stage 2 audit below.

Specific editorial findings:
- `a2-04` names `have to` in its intended scope but does not adequately teach it in the lesson topics/examples. Add it and contrast `mustn't` (prohibition) with `don't have to` (absence of obligation), or narrow the title.
- `a1-04` teaches regular `-ed` spelling but needs a listening/pronunciation objective for /t/, /d/ and /ɪd/.
- `a2-03` should include `some` in common offer/request questions, not imply an absolute affirmative-versus-question rule.
- `a2-01` should frame `will` and `be going to` as context-sensitive tendencies, not a rigid rule.
- Current lesson records are grammar-led and use multiple-choice quizzes; they do not yet evidence balanced reading, listening, speaking and writing assessment.

These findings are first-pass editorial checks, not professional certification or a complete human review of every lesson item. See the PATHWAY curriculum blueprint for priorities.


## PATHWAY follow-up — complete CEFR outcome coverage

All 82 active lesson IDs now each have a level-specific communicative outcome in the lesson view. This improves transparency about what learners should be able to do after a lesson. The outcomes are editorial summaries informed by CEFR principles, not official descriptor quotations.

Remaining work: add systematic skill-specific tasks and evidence for reading, listening, spoken interaction/production and writing at each level; validate every item and distractor; and test filters, progression and saved progress in a real browser.


## A1 curriculum expansion — 6 December 2026

PATHWAY A1 now contains 18 active lessons: 9 original core lessons, 7 foundational additions and 2 integrated skill modules for reading/listening and writing/speaking. The active A1 list is explicitly sorted by a scaffolded teaching sequence; existing lesson IDs remain unchanged.

Each new unit uses the existing structured lesson format and includes a communicative goal, explanation, form, natural English examples with Turkish equivalents, a learner-error warning, a production task and formative quiz questions. This is a curriculum coverage improvement, not a claim of independent CEFR certification. The existing lesson-level four-skill practice component is still not a systematic skill-specific assessment: reading, listening, speaking and writing outcomes must be measured separately at level checkpoints.


## Stage 2 curriculum verification — 6 December 2026

- Active PATHWAY records: 83 total (A1 20, A2 22, B1 23, B2 18); no duplicate lesson IDs found.
- Every active record has a communicative goal, teaching content and a formative assessment source.
- All 20 A1, 22 A2, 22 B1 and 18 B2 lesson IDs are covered exactly once by their corresponding teaching-order array.
- A1 now has explicit reading/listening and writing/speaking modules. The listening practice uses US-English text-to-speech for short dialogues; it is not a substitute for authentic recordings or validated listening assessment.
- Four B1 modules (grammar focus, vocabulary focus, integrated listening/reading, integrated speaking/writing) were missing from the explicit B1 sequence. They are now deliberately placed within the B1 progression.
- The B1 and B2 comparators were inspected and already sort in ascending rank order. No unnecessary sort-code change was made.
- A2 has planned spiral revisits of modals, quantifiers, future forms and Present Perfect. Some structures (basic relative clauses, reported statements and passive voice) are introductory A2 exposure and must remain bounded by simple tasks; more complex control is developed at B1.
- CEFR level alignment is based on communicative task demand and can-do performance, not grammar labels alone. This is a repository-level curriculum audit, not independent CEFR certification or a complete human/native-speaker proofread.
- Four-skill assessment with separate rubrics, authentic listening evidence, and in-browser regression testing remain outstanding.


### 12 December 2026 — B1 usage contrasts
- Added “Günlük İngilizcede Karıştırılan Kullanımlar” with twelve requested everyday contrasts and a 15-item formative quiz/review.
- B1 teaching order now includes the new lesson at its end; existing IDs and learner progress identifiers are preserved.
