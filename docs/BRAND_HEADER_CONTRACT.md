# LINGUA — canonical iPhone baseline and desktop adaptation

## Canonical source

The currently published iPhone experience is the single source of truth for LINGUA. Its appearance, layout, content, navigation, interactions, and behavior must remain unchanged unless the user explicitly authorizes an iPhone change.

Desktop is a separate responsive adaptation of that live iPhone experience. Do not revive or reuse previous desktop-only design decisions, dimensions, alignments, decorations, or experiments as requirements.

## Published home visual contract

Yayındaki ana sayfa görsel düzeni, yalnızca `body.home-page` kapsamındadır. Ana sayfa yerleşim kuralları Pathway, Lexis ve Context modüllerine taşınamaz.

The home page's existing structure and navigation destinations are part of the canonical experience. Any desktop adaptation must preserve their content and destinations while allowing a desktop-specific presentation outside the iPhone breakpoint.

## iPhone protection

- Use the new LINGUA wordmark asset `lingua-logo.png` on Home, Pathway, Lexis, and Context.
- Display the wordmark uncropped with `object-fit:contain`, centered in its header slot.
- Keep the approved compact heights: 64px on desktop and 56px on iPhone.
- Desktop-only rules must be isolated behind desktop media queries and must not override mobile declarations.
- Do not modify shared application logic, lesson content, study data, or navigation merely to achieve desktop layout.
- Before release, compare the desktop adaptation against the live iPhone baseline for feature and content parity.

## Desktop reset

The wordmark replacement is a shared brand update, not a navigation or lesson redesign. Preserve all existing page destinations, module behavior, lesson content, and app logic. Desktop-specific dimensions must remain isolated from the iPhone breakpoint.
