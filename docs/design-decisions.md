# Design decisions

Decisions from prototype rounds, with the options that lost. Record why before changing these.

## Address card — the "Menu" layout

- Two primary actions only: tap the words to copy them, or **Copy link**. Everything else sits behind
  the caret beside Copy link: copy four words, coordinates, Plus Code, Directions, QR code,
  Create a card, Embed.
- The caret points where the menu opens: right on desktop (menu flies out beside the card), up on
  phones (menu opens above the button). Open, it turns to point back.
- The words box has a fixed height. Long addresses shrink their type; the card never changes size
  or moves while you click around.
- Desktop: 360 px wide, 36 px words. Phones: words `clamp(30px, 9vw, 36px)`.
- Rejected:
  - Current (Copy link · Directions · QR tile, coordinates row): QR taller than the buttons,
    nice-to-haves always visible.
  - Drawer (two copy buttons, list folds out in the card): clear but taller at rest.
  - Sheet (bottom-edge sheet with detents): smallest at rest, but dragging is undiscoverable on desktop.
  - Dock (horizontal toolbar, one-line words): long addresses shrink too far.
  - Formats (tabs for words/link/GPS/Plus Code/QR): copying the link takes two taps.
  - Flip (QR and codes on the back of the card): novelty over speed.

## Feedback

- Copies confirm with a small dark bubble beside the control used (on phones, just above the card,
  pointing at the control). One at a time, 1.8 s.
- Notices and errors are white cards: bottom centre on desktop, under the header on phones. They
  stack, fan out on hover, carry at most one action (e.g. Try again) and swipe away. Errors stay 7 s.
- "Finding you…" shows beside Find me and hands over to an error card if it fails.
- Tooltips share the bubble's look, show the shortcut key, wait 450 ms for the first and open
  instantly for the next. Never on touch. Keyboard focus opens them immediately.
- Rejected: flat dark toast (current), a morphing top "island" pill, all-cards (Stack only),
  and in-place only (Quiet).

## Keyboard

- Shortcuts: `/` search · `C` copy words · `L` copy link · `S` shuffle · `F` find me ·
  `D` directions · `Q` QR code · `+`/`−` zoom. Ignored while typing, with a modifier, or with a
  dialog open.
- No focus rings anywhere. Focused controls take their hover tint and show their tooltip instead.
  Text fields keep their hairline edge.

## Map chrome

- No white fade at the top. The logo sits on the map with a label-style halo; white over satellite.
- Shuffle sits left of search on desktop (same 46 px size as search and menu); in the tool rail on phones.
- Places (points of interest) are always shown. No toggle.
- Tool groups inset their buttons by 3 px so a pressed fill (satellite) follows the group's corners.
