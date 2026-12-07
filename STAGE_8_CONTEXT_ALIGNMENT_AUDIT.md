# Stage 8 — Context Story and Question Alignment

## Scope
- 100 Context stories and 1,000 comprehension questions.
- Story-specific question wording, answer-key correctness, duplicate detection, and balanced correct-answer positions.

## Audit findings and fixes
- Found 13 repeated question stems across different stories; rewrote them to refer to the relevant story detail while preserving the intended answer.
- Found one duplicated comprehension item within **The Wrong Suitcase**; replaced it with a question about checking the suitcase label.
- Corrected **The Wrong Suitcase** answer key: “Who did he call?” now keys to “The airline's baggage service desk” (option B), consistent with the story.
- Kept the collection at 100 stories and 1,000 questions.
- Balanced correct-answer positions to A=333, B=333, C=334.

## Automated acceptance checks
- Every story has title, English text, Turkish translation, and exactly 10 questions.
- Every question has three non-empty choices, a valid answer index, and an explanation.
- No exact duplicate question stems remain across the 1,000-question collection.
- Correct-answer distribution is 333 / 333 / 334.
- The corrected airline baggage answer key is explicitly regression-tested.

## Limitation
Automated checks validate structure, duplicate stems, answer-key regression cases, and distribution. They do not independently certify every natural-language inference; final semantic review remains a human editorial task.
