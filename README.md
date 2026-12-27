# szmelc-inc.github.io

Single-viewport landing page of **Szmelc.INC** — independent, open-source, no-bloat technology.

Seven sections, one screen: **Szmelc · Sernik · Projects · Systems · Discord · About · Support**. Live GitHub numbers sit in a strip at the bottom of Projects.
Each tab has its own layout; a square ink block glides under the selected tab and panels enter with a
direction-aware, staggered reveal. Terminal / CONVENTIONS.md look: monospace only, hard edges, hairlines,
no rounded corners, no blur, no gradients.

## Locales

| Path     | Language | `lang`  | Canonical                          |
| -------- | -------- | ------- | ---------------------------------- |
| `/`      | English  | `en`    | `https://szmelc-inc.github.io/`    |
| `/pl/`   | Polish   | `pl`    | `https://szmelc-inc.github.io/pl/` |

Both pages declare `hreflang` alternates, matching `og:locale` and a correct `og:url`/canonical.
Translations live in `locales/en.json` and `locales/pl.json` as flat key → string maps.

## Build

```sh
python3 tools/build.py
```

`tools/build.py` reads `src/index.template.html`, resolves `{{key}}` tokens from each locale file,
fails on any missing key, and writes `index.html` and `pl/index.html`.
There is no runtime dependency, no framework and no external font or stylesheet.

## Structure

```
src/index.template.html   template with {{i18n}} tokens and {{LANG_DIR}} asset prefix
locales/en.json           English (default locale)
locales/pl.json           Polish
tools/build.py            static generator (also checks that every locale has exactly the keys of en.json)
tools/repo_rec.py         records a terminal session of a repo for the Projects carousel
tools/og-image.svg        source of og-image.png (rsvg-convert -w 1200 -h 630)
src/projects.json         Projects tab: index + carousel data (EN/PL text, tags, links, media frames)
src/symbols.json          math seals orbiting the eye (symbol, name, meaning, uses; EN/PL)
assets/                   self-hosted images (avatars, Discord art, project screenshots)
src/discord-qr.svg        Discord invite QR, inlined at build time ({{DISCORD_QR}})
styles.css                design tokens, layouts, motion
app.js                    tabs, indicator, filters, copy, theme, GitHub stats
favicon.svg               brand mark (favicon-32.png, apple-touch-icon.png rendered from it)
og-image.png              1200×630 social card
```

## Projects carousel

`src/projects.json` drives both the index (pages of 24) and the carousel. Every project opens the same way: its first
recording starts at once under a title card, after 3 s the card fades out and the gallery fades in, 3 s per image, then a
swipe to the next one. Recordings are replayed in full after the gallery. `media` frames:

- `{"img": "assets/projects/x.webp", "alt": "…"}`: a screenshot (up to 1200 px webp, lazy-loaded), filling the width; tall ones pan.
  Add `"fit": true` for logos and portrait shots that should be shown whole.
- `{"term": "command", "out": "output lines"}`: typed out like an asciinema recording; `$ ` lines are prompts.
  Record a real one with `python3 tools/repo_rec.py OWNER/REPO` or `--cmd "tool --help"`.
- `{"ascii": "…"}`: ASCII art; `{"dvd": true}`: the bouncing DVD box.

Buttons: previous, random, next, play/pause, GitHub, website. Arrow keys and swipe work; keyboard focus inside pauses.

## Data files

- `src/ghstats.json`: Sernik's public GitHub stats for the Sernik → Stats view. Refresh with
  `python3 tools/gh_stats.py` (needs `gh` auth; aggregates only, public repos only), then build.
- `src/donate.json`: the Support tab. `raised`, `updated`, `links.patronite` / `links.kofi` (https URLs),
  `bank` (holder, IBAN, SWIFT, transfer title) and `goals` (target, raised, monthly). Empty links or an empty IBAN
  show as "soon". Fill these in yourself; the page only renders what is there.

## The eye's secret

Clicking the orbiting symbols lights them in their own colour and plays their own note (A minor pentatonic).
Some sequences cast a spell and open one of Sernik's AlgoRytmy tracks; the rest is left for visitors to find.
A low drone grows when the pointer stays close to the eye (sound must be on, after the first click).

## Themes

Six palettes mirror szmelc-core's TUI themes (`internal/ui/themes.go`): `szmelc` (default), `mono`, `blood`,
`amber`, `matrix`, `ice`, each in `dark` (default) or `light` mode. Pick them in the Theme popover, or link
directly with `?palette=amber&theme=light`. `?motion=off` disables animation (also a toggle in the popover).
Choices persist in `localStorage`.

## Interaction

- Tabs follow the WAI-ARIA tabs pattern: roving `tabindex`, Arrow/Home/End navigation, `aria-selected`, hash
  links (`#panel-programs`); the language switch keeps the current section.
- Keys `1`–`7` jump to a tab, `t` toggles dark/light. Both can be switched off in the Theme popover (WCAG 2.1.4).
- The ink block and the hover hairline are positioned from `offsetLeft`/`offsetWidth`.
- Program filters (`All / CLI / AI / Security / Web / Fun`) show live counts, hide non-matching rows and announce the result.
- Systems has a tabbed terminal (`try / install / arch / windows`); Copy copies only the commands.
- GitHub numbers, most starred, languages and recently pushed refresh from the public API; built-in values stay when it is rate-limited.
- Sound: tiny cues synthesized with Web Audio (no files): a tick per tab, a chime on the eye's seals, a whoosh in the carousel, a two-tone on copy. Toggle in the Theme popover or press `m`.
- Ambient effects: a soft light and a lit grid follow the pointer, one scan line sweeps the stage on tab change, presses leave a square ripple, the carousel tilts slightly under the pointer, faint CRT scanlines.
- Touch devices get an 8 ms vibration on tab and filter changes (only with motion on).
- Reduced motion (OS or toggle) removes the reveals, scramble, cursor blink and scan line.
- Forced colors keeps borders, the selected tab and the cursor visible.

Live: <https://szmelc-inc.github.io/>
