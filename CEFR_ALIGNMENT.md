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

- PATHWAY contains **62 active lesson records** when the core `lessons` array and `expandedCourse` records are combined: 16 A1, 26 A2, 13 B1 and 7 B2. The earlier 11-lesson baseline counted only the core array and omitted 25 expanded records that are inserted into the active course at runtime. This earlier statement was incomplete and is corrected here.
- The course now supplies a CEFR communicative outcome for each implemented lesson ID. These are editorial can-do summaries, not official Council of Europe descriptor quotations or independent certification.
- PATHWAY's four-skill assessment remains incomplete. Listening practice is present for selected lessons only; speaking/writing production and receptive skills are not yet measured systematically for every level.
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

A direct inspection of the live lesson array in `pathway/js/app.js` confirms **11 implemented lessons**, not 36: 4 A1, 6 A2 and 1 B1; B2 has no implemented lesson record. The wider curriculum blueprint is a roadmap only.

Specific editorial findings:
- `a2-04` names `have to` in its intended scope but does not adequately teach it in the lesson topics/examples. Add it and contrast `mustn't` (prohibition) with `don't have to` (absence of obligation), or narrow the title.
- `a1-04` teaches regular `-ed` spelling but needs a listening/pronunciation objective for /t/, /d/ and /ɪd/.
- `a2-03` should include `some` in common offer/request questions, not imply an absolute affirmative-versus-question rule.
- `a2-01` should frame `will` and `be going to` as context-sensitive tendencies, not a rigid rule.
- Current lesson records are grammar-led and use multiple-choice quizzes; they do not yet evidence balanced reading, listening, speaking and writing assessment.

These findings are first-pass editorial checks, not professional certification or a complete human review of every lesson item. See the PATHWAY curriculum blueprint for priorities.


## PATHWAY follow-up — complete CEFR outcome coverage

The 36 implemented lesson IDs now each have a level-specific communicative outcome in the lesson view. This improves transparency about what learners should be able to do after a lesson. The outcomes are editorial summaries informed by CEFR principles, not official descriptor quotations.

Remaining work: add systematic skill-specific tasks and evidence for reading, listening, spoken interaction/production and writing at each level; validate every item and distractor; and test filters, progression and saved progress in a real browser.


## A1 curriculum expansion — 6 December 2026

PATHWAY A1 now contains 16 active lessons (up from 9). Seven lessons were added for essential A1 foundations and functional communication: verb to be; singular/plural nouns; time, dates and in/on/at; can/can't and polite requests; food quantities with countable/uncountable nouns and some/any; likes/dislikes and basic adjectives; clarification, directions and everyday services. The active A1 list is explicitly sorted by a scaffolded teaching sequence while preserving all existing lesson IDs.

Each new unit uses the existing structured lesson format and includes a communicative goal, explanation, form, natural English examples with Turkish equivalents, a learner-error warning, a production task and formative quiz questions. This is a curriculum coverage improvement, not a claim of independent CEFR certification. The existing lesson-level four-skill practice component is still not a systematic skill-specific assessment: reading, listening, speaking and writing outcomes must be measured separately at level checkpoints.
