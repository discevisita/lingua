# Stage 6 — Assessment & Evaluation Audit

## Scope reviewed
- Pathway lesson quizzes, skill-based tasks, and main-screen progress evaluation
- Context story-comprehension results and reading progress
- Lexis card-level known/unknown progress and active recall
- Shared browser-local learning store

## Decisions and changes
- The placement test has been removed from Pathway completely, in line with the product requirement that no placement-test entry point appear anywhere in LINGUA.
- The Pathway home screen retains A1–B2 lesson-level progress and now shows a program evaluation summary: completed lessons, average score on completed lesson tests, and progress across the skills represented in the course. It is a progress report, not a placement test; no placement test gates access to lessons.
- Pathway speech settings were removed from the module home screen. American English voice support remains available to lesson playback through the shared speech helper; it does not expose a settings panel.
- Lexis now offers active recall: the learner writes the English answer from a Turkish cue. Correct responses are scheduled after 1, 3, 7, 14, and 30 days; incorrect responses are scheduled again after 10 minutes. Recall records are stored separately under the Lexis module in the shared store and do not overwrite existing known/unknown card arrays.
- Context now displays reading assessment totals separately from story exposure: completed quizzes, completed reading texts, aggregate accuracy across completed quiz questions, average completed-quiz score, and the existing reading progress label. The panel explicitly says that it measures reading only.
- Shared store remains browser/device-local and module namespaced; it is not cloud/account synchronization.

## Assessment interpretation
- Pathway lesson quizzes measure knowledge of the lesson content. The home-screen program evaluation summarizes completed lesson scores and skill-tagged lesson progress; it is not a standalone CEFR test. The course program includes reading, listening, speaking, and writing practice tasks.
- Context reading comprehension is reported independently from other skills.
- Lexis card recognition and active recall are reported as different learning activities. A correct typed answer is a recall check, not a validated long-term retention measure.

## Quality checks performed
- Existing Lexis progress keys and arrays are retained; recall uses its own recall.items object.
- Context result data is derived from completed story quizzes and does not count incomplete quizzes as completed.
- Pathway no longer contains placement question data, placement rendering, or placement event handlers.
- Pathway program evaluation updates after lesson results and preserves the learner's existing progress data.
- Pathway home no longer mounts the speech settings UI.
- Cache-buster and service-worker cache version were incremented for the updated module assets.

## Remaining technical limitations
- Speech playback depends on voices installed by the user's browser/operating system. No professional recorded audio library is bundled.
- Browser speech recognition is not a validated pronunciation assessment and must not be represented as one.
- The shared progress store does not sync across devices or accounts.
- Full cross-browser/device end-to-end verification requires opening the deployed site on the target device; repository-level checks cannot prove the user's browser state.

## Product scope update (2026-12-06)
The standalone Pathway program-evaluation panel is no longer part of the learner interface or active product scope. Lesson quizzes and per-lesson completion feedback remain. This audit records the earlier implementation historically; it is not a requirement to retain the panel.
