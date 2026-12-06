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
1. Be going to: plans and evidence-based predictions
2. Comparatives and superlatives
3. Countable / uncountable nouns and quantifiers
4. Modal verbs: can, could, should, must, have to
5. Prepositions of place, time and movement
6. Present Perfect: experiences and present results
7. Everyday transactions: travel, accommodation, shopping and appointments
8. Reading for gist and specific information
9. Short messages and emails
10. Listening for key information
11. Speaking: asking follow-up questions and describing experiences

### A2+ — Transition
1. Present Perfect vs Past Simple
2. Future forms in context
3. Longer connected sentences and common linking words
4. Giving reasons, preferences and simple opinions
5. Short narrative and email writing
6. Listening to connected speech on familiar topics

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

The runtime course is assembled from 11 core lesson records and 25 records in `expandedCourse`. The application inserts those expansion records into the active lesson list before rendering: **62 active lessons** in total — **16 A1, 26 A2, 13 B1 and 7 B2**. These are implemented lesson records, not proof that each CEFR level has been fully mastered or independently validated.

The current lesson bank includes topic explanations, examples and formative quizzes. It also contains selected listening and speaking supports. It is not yet a balanced four-skill course or a validated CEFR placement/certification instrument. Do not imply that reading, listening, speaking and writing have all been assessed when they have not.

## Reference framework
- Council of Europe, CEFR Companion Volume (2020): https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions
- Council of Europe, CEFR descriptor search: https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search
- Cambridge English, A2 Key format: https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/format/
- Cambridge English, A2 Key preparation resources: https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/


## Follow-up CEFR content audit — 6 December 2026

### Scope verified in source
The audit checked both the core `lessons` array and the later `expandedCourse` records that are inserted into the runtime lesson list. Counting only the initial array understates the actual course: the runtime list contains 36 lessons (9 A1, 11 A2, 9 B1, 7 B2).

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

The active A1 sequence has been expanded from 9 to **16 lessons**. Seven new lessons fill foundational gaps and are placed in a scaffolded teaching order. Existing lesson IDs are retained so saved progress remains associated with the same lessons.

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

The new lessons use the existing lesson renderer and unit schema: topic explanations, form, natural examples with Turkish support, teaching notes, common-error warnings, communicative production tasks and formative quizzes. The A1 lesson order is explicit and independent of record insertion order. The 70% lesson quiz remains formative; it does not certify A1 proficiency.

The expansion improves grammar and functional-language coverage, but the platform still needs systematic and separately scored reading, listening, speaking and writing checkpoints before claiming complete four-skill assessment.
