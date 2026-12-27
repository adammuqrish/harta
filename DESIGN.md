# Harta — Design Direction

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity

"tempat saya rekod pelaburan, perbelanjaan saya dan juga ada feature-feature lain"

A private, single-person record keeper. It holds the monthly investment balances, the spending record, and the small tools around them. It is not an advice product and not a dashboard for anyone else.

## Personality

Calm and practical. The screen is a quiet place to enter numbers and see where they stand. One clear action per screen, with no decoration competing with a figure.

## Background and palette

One fixed dark theme. The tokens live in `src/index.css`: page `#0B1220`, panel `#111C2E`, raised panel `#17243A`, text `#E6EDF7`, muted text `#93A4BC`, line `#233450`, accent `#34D399`.

Reason: the owner wants a low-glare place to read money figures at night. The accent marks the primary action and the current navigation item, not every element on the page. Keep status green, red and amber for meaning, always with a word as well as colour.

## Typography

`Segoe UI`, Tahoma, Geneva, Verdana, sans-serif. Keep the generous type scale and tabular figures for money. Never shrink text to fit more onto a screen. Main touch targets stay at least 44px tall. Small secondary buttons may be 36px.

## Mood

Quiet and steady. Hover and focus changes are short, and non-essential motion stops under `prefers-reduced-motion`.

## Icons

Icons come from `lucide-react`. Reason: each glyph matches the action it sits on, and one thin-stroke weight keeps a data-heavy screen readable. An icon never replaces a visible label on a primary action.

## Sidebar

Navigation is a left sidebar holding the four page destinations and their sub links. It collapses to icons on desktop through a real toggle, and opens as a drawer from the header button on mobile. The active item carries the accent colour and a background tint so it stays clear when labels are hidden. On a phone the drawer closes on navigation and with Escape, and the primary controls stay at least 44px wide.

## Small controls

Delete and reorder controls are small secondary buttons about 36px with a muted border. Group reorder buttons with even spacing so they do not touch the card edge. These are secondary actions, so 36px is acceptable. Form fields share one row when there is room and stack on a phone.

## Callouts

Callouts use the panel surface with a border in the matching status colour and a text label. They say what happened and what to do next. No flat yellow banner.

## Boundaries

- This is a skin only. Keep the existing four-tab navigation, pages, routes, data and calculations.
- Do not add a Start Menu, full taskbar, Windows orb, draggable windows, resize handles, or window control buttons.
- Do not change net worth, spending, zakat, buckets, pots or performance logic.
- Keep the app usable on a phone. Preserve the responsive layout.

## Avoid

Anything unfriendly or impractical. Dense screens, jargon, fake Windows branding or logos, and decoration that gets in the way of reading a number.
