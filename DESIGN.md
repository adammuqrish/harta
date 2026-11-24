# Harta — Design Direction

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity

"tempat saya rekod pelaburan, perbelanjaan saya dan juga ada feature-feature lain"

A private, single-person record keeper. It holds the monthly investment balances, the spending record, and the small tools around them. It is not an advice product and not a dashboard for anyone else.

## Personality

Calm and practical, with a familiar Windows 7 feel. The look should remind the owner of a computer they already know, without pretending to be a full desktop. One clear action per screen.

## Palette

Windows 7 Aero: sky blue `#3C7FB1`, light blue `#A9D8F7`, silver `#F2F2F2` to `#CFCFCF`, crisp `#707070` borders, and white highlights. Light surfaces stay light. Blue is the single accent, used at key moments only. No purple, no neon, no dark default.

Reason for gradients and glass: they are the owner's requested Windows 7 identity, not a default AI treatment. Use a soft blue gradient on the page background and gloss on buttons. Keep glass to at most two surfaces if used.

## Typography

`Segoe UI`, Tahoma, Geneva, Verdana, sans-serif. Keep the generous type scale and tabular figures for money. Never shrink text to fit more onto a screen. Touch targets stay at least 44px tall.

## Mood

Slightly cheerful and nostalgic. Quiet, but not cold. Smooth 140ms hover transitions into a light blue glow.

## Icons

Skeuomorphic, glossy icons inspired by Windows 7, drawn as inline SVG or CSS in this project. Do not download an icon pack. Every icon must match the thing it represents.

## Implementation decisions

- Delete the throwaway `/win7` spike (`Win7Spike.tsx` and `styles-win7.css`) and its route. Reuse only its colours and gloss as a visual reference.
- Icons go on the four bottom tabs and the single main action button of each page. Do not put an icon on every account row. Draw them as inline SVG or CSS in this project. Do not download an icon pack.
- Keep the existing status colours for meaning: green for up, red for loss/error, amber for warning. Blue stays the primary accent for navigation and main actions.
- Keep Radix Theme. Override its CSS custom properties in `styles.css` to get close to Aero. Exact hex matching is not required; the Aero feel matters more.
- Green/red/amber status text must still carry a word, not only colour, so the meaning survives when colours change.

## Boundaries

- This is a skin only. Keep the existing four-tab navigation, pages, routes, data and calculations.
- Do not add a Start Menu, taskbar, desktop wallpaper, draggable windows, resize handles, or window control buttons.
- Do not change net worth, spending, zakat, buckets, pots or performance logic.
- Keep the app usable on a phone. Preserve the responsive layout.

## Avoid

Anything unfriendly or impractical. Dense screens, jargon, decoration that gets in the way of reading a number, generic flat icons, and fake Windows branding or logos.
