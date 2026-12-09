# PATHWAY — Curriculum Blueprint

## Starting profile
The initial learner profile is **A1 completion / A2 entry**. The first diagnostic task must confirm this profile rather than assume that every A1 outcome is secure.

## Programme outcomes
By the end of A2, the learner should be able to:
- understand frequently used expressions about personal and everyday topics;
- communicate in simple, routine exchanges;
- describe their background, immediate environment and immediate needs;
- understand short, simple texts and produce short, simple messages;
- understand clear, slow speech on familiar matters and participate in basic conversations.

These outcomes are aligned to the Council of Europe's CEFR descriptors. The A2 Key assessment model is used as a reference for balanced assessment of reading, writing, listening and speaking; PATHWAY content and tasks are original and are not copied from Cambridge materials.

## Course sequence

### A1+ — Consolidation
1. Present Simple: routines and facts
2. Present Continuous: actions now and temporary situations
3. Past Simple: was / were
4. Past Simple: regular and irregular verbs
5. Core question forms and short answers
6. Everyday vocabulary: time, routines, places and services
7. Functional English: introductions, requests and clarification

### A2 — Independent basic communication
The active PATHWAY A2 grammar sequence contains only the following 22 A2-scope topics, in this order:

1. Present Simple: extended everyday use and frequency
2. Present Progressive: temporary situations and changes
3. Stative verbs: basic state/action distinctions
4. Past Simple: completed past events
5. Past Progressive: actions in progress in the past
6. Time clauses: when, before, after, until and as soon as
7. Quantifiers, too and enough
8. Present Perfect Simple: experiences and current results
9. Used to: past habits and former states
10. Comparatives
11. Superlatives
12. Modals: must, have to, need to, should and can
13. Future will: predictions, instant decisions and offers
14. Be able to: ability across basic time references
15. Infinitives: common to-infinitive patterns
16. -ing forms: common gerund patterns
17. First Conditional: realistic future conditions
18. If vs when
19. May, might and could: possibility
20. So, neither, too and either
21. Reflexive pronouns
22. Exclamatory sentences: basic what/how patterns

The A2 lesson format is fixed at four stages: systematic topic explanation; bilingual examples; guided question-and-answer practice; and an end-of-lesson test. Reading–Listening, Speaking and Writing panels are not part of these lessons.

### Higher-level topics excluded from A2
Present Perfect Progressive, indirect questions, defining relative clauses, relative pronouns as a dedicated grammar unit, question tags, passive voice, reported speech, Past Perfect, second conditional, wishes/unreal past and advanced result clauses are not in the A2 sequence. They are reserved for later-level curriculum review.

### B1 — First progression stage
1. First Conditional
2. Relative clauses
3. Gerunds and infinitives
4. Narrative tenses in context
5. Expressing opinions and supporting them
6. Reading and listening for main ideas and detail
7. Structured speaking and paragraph writing

## Lesson design standard
Every complete lesson should contain:
1. measurable learning outcomes ("Can do" statements);
2. a short lead-in / retrieval task;
3. clear form, meaning and use explanations;
4. model examples with natural Turkish equivalents;
5. pronunciation or listening focus where relevant;
6. common errors for Turkish-speaking learners;
7. controlled practice with feedback;
8. a freer communicative task;
9. a short assessment;
10. spaced review links to earlier lessons.

## Assessment and progression
- A lesson quiz is formative evidence, not proof of full CEFR level.
- A lesson is provisionally marked complete at 70% or above; a later review task should confirm retention.
- Level completion requires a mixed-skills checkpoint, not grammar scores alone.
- Reading, listening, speaking and writing must be assessed separately and reflected in the learner dashboard.
- The dashboard must distinguish measured results from skills that have not yet been assessed.

## Verified implementation status

The runtime course is assembled from the core `lessons` array and all registered expansion modules in `expandedCourse`: **102 active lesson records** — **20 A1, 22 A2, 42 B1 and 18 B2**. Counts were rechecked against unique lesson IDs in the current source after the Stage 2 curriculum update.

Every active lesson has a communicative goal, learning content and a formative assessment source (lesson quiz, review questions or unit-level questions). A1 now includes dedicated reading/listening and writing/speaking modules. A2, B1 and B2 also include integrated skill modules. These are practice opportunities, not proof that all four skills are separately and reliably assessed. Lesson completion quizzes remain formative and do not certify CEFR proficiency.


## A1 quality gate — normative standard

The acceptance criteria for every active A1 lesson are defined in [A1_QUALITY_STANDARD.md](./A1_QUALITY_STANDARD.md). This standard is the baseline for all later levels. A2 work is blocked until every active A1 lesson has passed the content, four-skill, assessment, American-English, Lexis, pronunciation, and data-integrity checks.

The standard is a target and sign-off gate, not a claim that all current A1 lessons already comply. The current implementation has lesson-specific four-skill data for only a limited sample; other lessons still fall back to generic sentence-based practice. That gap must be closed lesson by lesson. The audit must also reconcile the active A1 teaching-order list with the curriculum's historical lesson-count notes before publishing a final A1 completion statement.

## Reference framework
- Council of Europe, CEFR Companion Volume (2020): https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions
- Council of Europe, CEFR descriptor search: https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search
- Cambridge English, A2 Key format: https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/format/
- Cambridge English, A2 Key preparation resources: https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/


## Follow-up CEFR content audit — 6 December 2026

### Scope verified in source
The 6 December 2026 audit recorded 99 lessons (20 A1, 39 A2, 22 B1, 18 B2) at that point in the project. That historical count is superseded by the 9 December B1 rebuild recorded below.

### Earlier editorial findings — current code rechecked
The following issues raised in the first pass are now corrected in the current source:

1. **A2 modal verbs (`a2-04`): resolved.** The lesson now includes `have to / don't have to`, and explicitly contrasts `mustn't` (prohibition) with `don't have to` (no obligation). Examples and quiz items test the distinction.
2. **A1 regular -ed pronunciation (`a1-04`): resolved in lesson scope.** The lesson names and explains /t/, /d/ and /ɪd/, and includes a recognition question contrasting watched, played and visited. A dedicated audio/listening drill would still strengthen productive pronunciation.
3. **A2 quantifiers (`a2-03`): resolved.** The explanation includes `some` in offers/requests and avoids treating the some/any distribution as an absolute rule; “Would you like some tea?” is included.
4. **A2 future forms (`a2-01`): resolved.** The explanation presents `will` and `be going to` as context-sensitive tendencies, not a rigid rule.

These corrections are verified in the current source code; the original first-pass notes should not be read as outstanding defects.

### Placement screening — implementation status

The PATHWAY overview now renders a 24-question written screening test across A1–B2 (A1: 7, A2: 8, B1: 4, B2: 5). It reports a suggested starting level using a sequential 70% threshold for each preceding band. It samples grammar, vocabulary and reading only; it does not score spoken production, authentic listening comprehension or writing. The result is explicitly described in the interface as a preliminary written recommendation, not a CEFR certificate or definitive placement decision.

### Remaining priorities
1. **P1 — four-skill assessment:** The course still needs a systematic, level-appropriate sequence of reading, listening, speaking and writing tasks. Record each skill separately and distinguish assessed results from unassessed skills.
2. **P1 — pronunciation and listening evidence:** Add actual audio or repeatable listening tasks where pronunciation/listening outcomes are claimed. Text-only recognition questions are not a substitute for listening or spoken production.
3. **P1 — assessment validity:** Lesson multiple-choice quizzes are formative checks. Build cumulative, mixed-skill checkpoints before making level-completion claims.
4. **P2 — B1/B2 progression review:** The active list contains B1 and B2 lesson records, but counts alone do not prove CEFR coverage. Review each lesson's communicative task, text complexity, vocabulary range, interaction demand and prerequisite sequence against CEFR can-do descriptors.
5. **P2 — full content QA:** Run a lesson-by-lesson review of every example, Turkish equivalent, quiz distractor, answer key and feedback explanation. This follow-up check is targeted; it is not a complete independent review of all 36 lessons.

Grammar topics alone do not determine CEFR level. Level decisions must be justified by the communicative task and overall language demand.


## A1 completion expansion — 6 December 2026

The active A1 sequence now contains **20 lessons**: the 9 original core lessons, 7 foundational expansion lessons, 2 dedicated skill modules and 2 applied communication lessons (shopping and travel). Existing lesson IDs are retained; the two new skill modules use new IDs.

### Active A1 teaching sequence
1. Verb to be: identity, nationality, jobs, states, negatives and questions
2. Pronouns & possessives: subject/object forms and ownership
3. Articles & demonstratives: a/an/the, this/that/these/those
4. Nouns: singular/plural forms and agreement
5. There is/are, have got and place prepositions
6. Time, dates and prepositions: in/on/at
7. Questions, frequency and everyday instructions
8. Present Simple: routines and facts
9. Speaking foundations: introductions, personal information, numbers and time
10. Can/can't and polite requests
11. Food and quantities: countable/uncountable, some/any, how much/how many
12. Likes, dislikes and basic adjectives
13. Everyday communication: clarification, directions and services
14. Present Continuous: actions now and temporary situations
15. Past Simple: was/were (A1 consolidation/bridge)
16. Past Simple: regular/irregular verbs and -ed pronunciation (A1 consolidation/bridge)
17. Reading and listening: short notices, personal messages and clear everyday conversations
18. Writing and speaking: simple forms, short messages/postcards and personal descriptions

The two integrated skill modules include three teachable units, model examples with Turkish support, production tasks and formative/review questions. The listening module also has short US-English text-to-speech practice; this is synthetic speech, not an authentic recorded-speaker corpus. The A1 lesson order is explicit and independent of record insertion order. Lesson quizzes remain formative and do not certify A1 proficiency.

A1 now has explicit practice across all four skill areas, but the platform still needs separately scored, rubric-based reading, listening, speaking and writing checkpoints before claiming complete four-skill assessment.


## Stage 2 curriculum audit — 6 December 2026

- Recounted all active lesson records by unique ID: A1 20, A2 39, B1 22, B2 18 (99 total).
- Verified every lesson has a communicative goal, learning content and at least one formative assessment source.
- Verified every active lesson ID appears exactly once in its level's explicit teaching-order array. A1, A2, B1 and B2 sequence arrays now cover all 20/39/22/18 records respectively.
- Added A1 reading/listening and writing/speaking modules to close the explicit skill-practice gap in the previous A1 course.
- Added the four B1 focus/integrated modules to the B1 teaching-order array; previously they were left to the fallback rank and did not have a deliberate pedagogical position.
- Confirmed B1 and B2 sort comparators already apply their declared arrays in ascending rank order; no comparator change was required.
- A2 includes deliberate spiral review (for example, quantifiers, modals, future forms and Present Perfect return in later applied lessons). These revisits should deepen use rather than repeat the same explanation; lesson-level overlap still needs editorial review.
- A2 lessons introducing relative clauses, reported statements and passive voice should remain task-limited at this stage and be revisited with greater complexity in B1. CEFR level is determined by the communicative demand, not by the grammar label alone.
- Remaining limitation: practice modules and browser text-to-speech/recording controls do not provide validated independent skill scores. Four-skill assessment design remains a later programme stage.


## Stage 4 — Pathway curriculum completion and skill-practice audit (6 December 2026)

### Curriculum structure verified
- The active teaching-order arrays contain 99 lesson slots: A1 20, A2 39, B1 22 and B2 18.
- Each level's teaching-order array contains unique lesson IDs; no repeated IDs were found within the four arrays.
- The teaching sequence covers all four levels and deliberately places integrated skill modules within the progression.
- Existing lesson-level outcomes, topic explanations, natural example sentences, Turkish support, common-error guidance and formative questions remain in place.

### Four-skill practice improvement
- Every lesson's four-skill practice panel now separates Reading, Listening, Speaking and Writing instead of grouping Reading and Listening into one generic activity.
- Reading practice asks learners to identify the target language and explain the communicative purpose of example sentences.
- Listening practice instructs learners to hide the transcript, listen for key information and state the gist.
- The interface now explicitly identifies browser text-to-speech as synthetic speech, not authentic speaker audio or a validated listening test.
- Speaking practice includes a level-labelled, lesson-goal-based 30–60 second production task, with local recording and playback for learner self-review.
- Writing practice includes a goal-based 4–6 sentence task, a four-point self-check and draft persistence through the existing progress store.
- The interface clearly states that recordings and writing drafts are not automatically scored and that no teacher assessment or pronunciation score is supplied.

### Quality and scope limits
- Lesson quizzes remain formative knowledge checks; they do not independently establish CEFR proficiency.
- Speaking recordings support replay and self-review only; they are not automatically transcribed, scored or assessed for pronunciation.
- Writing drafts are saved but are not automatically corrected or assigned a proficiency score.
- Browser text-to-speech is useful for controlled practice but does not replace authentic US-English recordings with varied natural speakers.
- A full four-skill level checkpoint with separately scored, validated rubrics remains a distinct assessment-development task; the platform must not claim a certified or independently validated CEFR result.

### Stage 4 outcome
The Pathway curriculum sequence and lesson-level four-skill practice have been strengthened and documented. The remaining assessment-validity limits are explicit in the learner experience and must be retained in future releases.


## B1 one-topic-per-lesson correction — 9 December 2026

The learner's B1 reference screenshot is now the authoritative B1 lesson map. The earlier grouped B1 workshop and 22-lesson arrangement are superseded for the active runtime. The B1 level card now leads directly to **17 separate topic lessons**, in the exact order documented in [B1_CURRICULUM.md](./B1_CURRICULUM.md). No topic headings are merged into a multi-topic lesson.

The current active runtime count is **77 active lesson records**: **20 A1, 22 A2, 17 B1 and 18 B2**. Historical audit counts above describe earlier revisions and are not the current runtime count.

Each B1 topic lesson has its own explanation, formula, bilingual examples, contextual guidance, common-error note, guided production task and six formative questions. The three standard Pathway windows remain unchanged: **Konu Anlatımı → Örnekler → Ders Sonu Testi**. The level overview and all non-B1 level content remain unchanged.


## B1 one-topic-per-lesson architecture — 9 December 2026

The B1 overview remains one of the four existing level cards. Every heading in the learner's B1 reference list is implemented as an independent lesson beneath that single B1 card. The active course now contains **102 lessons: 20 A1, 22 A2, 42 B1 and 18 B2**. The 42 B1 lessons are ordered by learning prerequisites and retain separate B1/B1+/transition metadata. See [B1_CURRICULUM.md](./B1_CURRICULUM.md) for the exact lesson list and bands.

No B1+ or B2-transition topic creates an additional dashboard card. The approved lesson windows remain **Konu Anlatımı → Örnekler → Ders Sonu Testi**.


## Current B1 lesson architecture — 9 December 2026

B1 now follows the one-topic-per-lesson rule: **42 separate B1 lessons** are listed directly under the B1 level card. Each lesson has its own explanation, formula, examples with Turkish equivalents, common-error guidance, guided production and six formative questions. The learner-facing lesson sequence uses exactly three windows: **Konu Anlatımı → Örnekler → Ders Sonu Testi**. See [B1_CURRICULUM.md](./B1_CURRICULUM.md) for the full ordered list and topic bands.

Current active runtime count: **102 lesson records — 20 A1, 22 A2, 42 B1 and 18 B2**. Older stage notes above describe historical versions and are not the current counts.
