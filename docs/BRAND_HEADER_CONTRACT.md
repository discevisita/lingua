# LINGUA — canonical iPhone baseline and desktop adaptation

## Canonical source

The currently published iPhone experience is the single source of truth for LINGUA. Its appearance, layout, content, navigation, interactions, and behavior must remain unchanged unless the user explicitly authorizes an iPhone change.

Desktop is a separate responsive adaptation of that live iPhone experience. Do not revive or reuse previous desktop-only design decisions, dimensions, alignments, decorations, or experiments as requirements.

## Published home visual contract

Yayındaki ana sayfa görsel düzeni, yalnızca `body.home-page` kapsamındadır. Ana sayfa yerleşim kuralları Pathway, Lexis ve Context modüllerine taşınamaz.

The home page's existing structure and navigation destinations are part of the canonical experience. Any desktop adaptation must preserve their content and destinations while allowing a desktop-specific presentation outside the iPhone breakpoint.

## iPhone protection

- Use the approved LINGUA logo artwork at `assets/lingua-logo.webp` on Home, Pathway, Lexis, and Context. All four pages must reference this exact same image asset.
- On iPhone, reserve 2 of 12 vertical layout units (one-sixth of the usable viewport height) for a full-width horizontal logo row; the remaining 10 units belong to the content below.
- Align the logo row's left and right edges with the content area. Keep the wordmark left-aligned, uncropped, and proportional with `object-fit:contain` and `object-position:left center`.
- Keep the image's own navy field visually seamless with the logo row; do not add borders, frames, or shadows.
- Do not change desktop layout until the user has reviewed and approved the iPhone result.
- Do not modify shared application logic, lesson content, study data, or navigation merely to achieve desktop layout.
- Before release, compare the desktop adaptation against the live iPhone baseline for feature and content parity.

## Desktop reset

The wordmark replacement is a shared brand update, not a navigation or lesson redesign. Preserve all existing page destinations, module behavior, lesson content, and app logic. Desktop-specific dimensions must remain isolated from the iPhone breakpoint.
