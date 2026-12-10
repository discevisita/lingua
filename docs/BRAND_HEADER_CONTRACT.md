# LINGUA — canonical iPhone baseline and desktop adaptation

## Canonical source

The currently published iPhone experience is the single source of truth for LINGUA. Its appearance, layout, content, navigation, interactions, and behavior must remain unchanged unless the user explicitly authorizes an iPhone change.

Desktop is a separate responsive adaptation of that live iPhone experience. Do not revive or reuse previous desktop-only design decisions, dimensions, alignments, decorations, or experiments as requirements.

## Published home visual contract

Yayındaki ana sayfa görsel düzeni, yalnızca `body.home-page` kapsamındadır. Ana sayfa yerleşim kuralları Pathway, Lexis ve Context modüllerine taşınamaz.

The home page's existing structure and navigation destinations are part of the canonical experience. Any desktop adaptation must preserve their content and destinations while allowing a desktop-specific presentation outside the iPhone breakpoint.

## iPhone protection

- Preserve the mobile logo media query `@media(max-width:680px)` byte-for-byte.
- Preserve the current iPhone logo dimensions and crop: `height:clamp(74.88px,20.88vw,102.24px)`, `object-fit:cover`, and `object-position:center 45%`.
- Desktop-only rules must be isolated behind desktop media queries and must not override mobile declarations.
- Do not modify shared application logic, lesson content, study data, or navigation merely to achieve desktop layout.
- Before release, compare the desktop adaptation against the live iPhone baseline for feature and content parity.

## Desktop reset

All prior desktop design experiments are non-authoritative and must be disregarded. Build the desktop presentation afresh from the canonical iPhone experience. Do not delete shared or mobile-critical rules simply because they also affect desktop; isolate the new desktop layer instead.
