# Harta — Design Direction

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity

"tempat saya rekod pelaburan, perbelanjaan saya dan juga ada feature-feature lain"

A private, single-person record keeper. It holds the monthly investment balances, the spending record, and the small tools around them. It is not an advice product and not a dashboard for anyone else.

## Personality

Calm and practical, with a familiar old-Windows feel. The look should remind the owner of a computer they already know, without pretending to be a full desktop. One clear action per screen.

## Background and palette

The owner wants the classic Windows XP hill wallpaper as the page background. The image is supplied by the owner in `src/assets/wallpaper.*`. Do not download a copyrighted image. Until that file exists, use a blue gradient as the temporary background and say so in the report.

Aero sky blue `#3C7FB1`, light blue `#A9D8F7`, silver `#F2F2F2` to `#CFCFCF`, crisp `#707070` borders, and white highlights. Blue is the accent for navigation and main actions. Keep status green, red and amber for meaning, always with a word as well as colour.

Reason for gradients and gloss: they are the owner's requested old-Windows identity, not a default AI treatment. Use gloss on buttons, icons and the bottom bar. Keep glass to at most two surfaces.

## Typography

`Segoe UI`, Tahoma, Geneva, Verdana, sans-serif. Keep the generous type scale and tabular figures for money. Never shrink text to fit more onto a screen. Main touch targets stay at least 44px tall. Small secondary buttons may be 32px.

## Mood

Slightly cheerful and nostalgic. Quiet, but not cold. Smooth 140ms hover transitions into a light blue glow.

## Icons

Glossy, skeuomorphic icons drawn as inline SVG in this project. Each has a light-to-dark gradient and a bright top edge so it reads as glass. Do not download an icon pack. Every icon must match the thing it represents.

## Bottom bar

A glossy blue Aero strip at the bottom with the same four tabs and routes as now. It must not become a Start Menu, a taskbar with a Windows orb, or a set of draggable windows. The active tab is clearly highlighted. On a phone the bar stays readable and does not overflow.

## Small controls

Delete and reorder controls are small glossy square buttons about 32px with a `#707070` border, a silver gradient and a white inset highlight. The delete button has a soft red tint. Group reorder buttons with even spacing so they do not touch the card edge. These are secondary actions, so 32px is acceptable.

## Callouts

Callouts use a light Aero blue with a blue border and a soft shadow. No flat yellow banner.

## Boundaries

- This is a skin only. Keep the existing four-tab navigation, pages, routes, data and calculations.
- Do not add a Start Menu, full taskbar, Windows orb, draggable windows, resize handles, or window control buttons.
- Do not change net worth, spending, zakat, buckets, pots or performance logic.
- Keep the app usable on a phone. Preserve the responsive layout.

## Avoid

Anything unfriendly or impractical. Dense screens, jargon, flat icons, fake Windows branding or logos, and decoration that gets in the way of reading a number.
