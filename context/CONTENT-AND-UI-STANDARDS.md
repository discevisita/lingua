# Context Module — Permanent Content and UI Standards

These standards apply to the Context module only. They do not apply to Lexis.

## 1. Logo and visual identity
- Preserve the existing approved Context logo, its current placement, proportions, and visual treatment.
- Keep the established navy background treatment consistent with the logo.
- Do not introduce a replacement logo, alternate branding, or an independently styled header without explicit approval.
- When changing a layout, preserve the existing logo-to-content hierarchy and spacing unless the user explicitly requests a redesign.

## 2. Interface language and canonical labels
The Context interface uses English labels. Keep these exact canonical strings:
- Section heading: `STORIES`
- Story navigation: `Previous Story`, `Next Story`
- Audio control: `Listen`
- Translation toggle: `Translate` when hidden and `Hide` when visible
- Question section heading: `Questions`
- Quiz action: `Check Answers`
- Completion state: `Test Completed`

Do not reintroduce Turkish labels or create competing synonyms for these controls. Keep labels consistent across screens and tests.

## 3. Comprehension question count and behavior
- Every story must have exactly 10 English comprehension questions.
- Each question must have a valid answer key and be clearly answerable from its story.
- Questions should cover the story's key events, details, intentions, and meaning without asking the same thing repeatedly.
- Question numbering, answer choices, scoring, and completion behavior must remain internally consistent.
- Do not add or remove questions for an individual story without an explicit change to this standard.

## 4. Story quality
- Write natural, contemporary, everyday English that sounds like real spoken conversation.
- Prioritize subtitle-like rhythm, common expressions, short reactions, realistic question-and-answer exchanges, and clear communicative purpose.
- Avoid literary prose, unnatural textbook dialogue, filler, and sentences that exist only to teach a target word.
- Keep story language appropriate to its assigned CEFR level while retaining natural phrasing.
- Turkish translations must preserve the intended meaning, tone, and conversational function of the English.
- Subtitle sources may inform research into real usage and style, but source passages must not be copied verbatim. Story texts must be original.
- Each story's vocabulary and comprehension questions must genuinely relate to that story.

## 5. Vocabulary-card selection and ordering
- Vocabulary cards are a selective learning aid, not a list of every concrete noun in the story.
- Prioritize words and expressions that an A2/B1 learner is less likely to know and that provide meaningful learning value in everyday spoken English.
- Prefer useful verbs, phrasal verbs, discourse markers, idiomatic expressions, and context-critical vocabulary over obvious setting nouns.
- Do not include high-familiarity/basic words such as *museum*, *map*, or *bus* merely because they appear in a story. Include a basic-looking word only when the story teaches a non-obvious meaning, a meaningful contrast, or a genuinely useful expression.
- Use CEFR level and frequency metadata as evidence, not as the sole selection rule. A1 labels do not automatically make every item familiar; multiword expressions such as *get on*, *get off*, and *by mistake* may still be valuable.
- Include salient, less-familiar words that are necessary to understand the story or that learners can reuse, even when the current list already contains enough cards. For example, *realized* in story 1 is more valuable than *museum* or *map*.
- Prefer the exact useful word or expression as it appears in the story and give a concise, context-accurate Turkish meaning. Do not use sentence fragments such as “asked the driver” unless the complete expression itself is being taught.
- Do not impose a card quota. Quality and learner value take priority over count.
- Show selected cards in the order the corresponding words or expressions first appear in the English story.
- Avoid duplicate cards for the same vocabulary item within a story. If an item recurs, retain its first-occurrence position.
- Show vocabulary cards in the order the corresponding words or expressions first appear in the English story.
- Do not alphabetize cards or independently sort them by frequency.
- Preserve the story's first-occurrence order when editing, importing, or regenerating vocabulary.
- Avoid duplicate cards for the same vocabulary item within a story. If an item recurs, retain its first-occurrence position.

## 6. Data integrity and ambiguity prevention
- Keep each story, Turkish translation, vocabulary list, and question set linked to the correct story.
- Remove exact duplicate records.
- Resolve conflicting versions by retaining the verified current version; do not silently choose when the correct version cannot be established.
- Correct incomplete, malformed, mistranslated, or misclassified records when the intended value is clear. Delete a record only when it cannot be reliably corrected.
- Do not delete valid content merely because it uses a different natural wording.
- Preserve stable story identifiers and relationships when updating content.

## 7. Required checks after every Context data or UI update
- Verify story counts and unique story identifiers.
- Verify that every story has its English text, Turkish translation, vocabulary cards, and exactly 10 comprehension questions.
- Verify every question's answer key and story relevance.
- Verify vocabulary-card order against first appearance in the English story and check for duplicates.
- Verify canonical UI labels and logo/visual consistency.
- Run the relevant data-integrity, rendering, and interaction tests.
- Report test failures accurately; do not describe a change as fully validated unless the relevant checks pass.

## 8. Desktop adaptation and visual parity
- Treat the approved mobile experience as the visual reference for the desktop experience.
- Preserve the same brand identity, logo artwork, navy background, color palette, typography hierarchy, component shapes, button treatments, labels, and content order.
- Adapt only the desktop presentation to desktop criteria: use the available width intentionally, maintain readable line lengths, align content consistently, and use balanced spacing and grids where they improve desktop usability.
- Desktop adaptations must not introduce a competing visual identity or redesign the mobile reference.
- Keep desktop-only rules isolated behind desktop media queries and appropriate fine-pointer/hover conditions.
- Do not modify mobile styles, responsive rules, markup behavior, or logo treatment while implementing desktop adaptations.
- Verify that the desktop stylesheet is loaded by the relevant pages and that its desktop rules do not match mobile viewport conditions.
