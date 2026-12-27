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
tools/recorder/           records CLI/TUI sessions for the Projects carousel (sandboxed, original colours)
tools/icons.py            project icons (SVG sprite)
tools/og-image.svg        source of og-image.png (rsvg-convert -w 1200 -h 630)
src/projects.json         Projects tab: index + carousel data (EN/PL text, tags, links, media frames)
src/symbols.json          math seals orbiting the eye (symbol, name, meaning, uses; EN/PL)
assets/                   self-hosted images (avatars, Discord art, project screenshots)
src/discord-qr.svg        Discord invite QR, inlined at build time ({{DISCORD_QR}})
styles.css                design tokens, layouts, motion
souls.js                  what makes each Oracle symbol itself: pitch, colour, time to resonance, tiling, corridors, curves, solids
oracle.js                 the Oracle tab: symbol physics, hum (Web Audio), figures, hyperbolic shader (WebGL2), blending of souls
tools/pages.py            static HTML of Sernik's sub-tabs from src/cv.json, src/mind.json, src/papers.json
app.js                    tabs, indicator, filters, copy, theme, GitHub stats
favicon.svg               brand mark (favicon-32.png, apple-touch-icon.png rendered from it)
og-image.png              1200×630 social card
```

## Oracle

Every symbol in `src/symbols.json` needs a soul of the same character in `souls.js` (the header there explains each field); no two
may share a value. Hovering a symbol takes it to full resonance in its own time (15 s to 3 min): the rings and the triangle morph
into its flat figure, then into solids of 3, 4, 5… dimensions, until space opens as its own `{p,q}` tiling in shades of its colour.
Every figure is one thread of 720 strokes in 8 dimensions, so any figure can turn into any other. A click picks a symbol (up to five) or lets
it go; with several picked, all parameters become a drifting blend. The last clicks also count as a dialled number (`COMBOS`).

The title and side boxes (`data-or-bit`) stay hidden; each answered number brings back one of them at random (kept in `localStorage`).
`?trip=80#oracle` starts at 80% of the way, for testing.

## Projects carousel

`src/projects.json` drives both the index (pages of 24) and the carousel. Every project opens the same way: its CLI
recording starts at once under the big title and the project icon, the title starts to fade at 1.75 s and is gone at
3.5 s, then the TUI recording plays in full, then the gallery (3 s per image, swipe). `media` frames:

- `{"cast": "<slug>-cli"}`, `{"cast": "<slug>-tui"}`: recordings in `assets/casts/`, loaded when needed.
- `{"img": "assets/projects/x.webp", "alt": "…"}`: a screenshot (up to 1200 px webp, lazy-loaded), filling the width; tall ones pan.
  Add `"fit": true` for logos and portrait shots that should be shown whole.

Buttons: previous, random, next, play/pause, GitHub, website. Arrow keys and swipe work; keyboard focus inside pauses.

### Recordings

`tools/recorder/` runs the real programs in a bubblewrap sandbox (no network, empty `$HOME`, user `szmelc`) with tmux as
the terminal, and stores 104x28 line deltas with the original colours (ANSI, 256 and truecolor). `record.py` lists the
commands and key presses per project; projects without a TUI of their own are shown in lazygit or nvim. `app.js` has the player.

### Icons

`tools/icons.py` draws one icon per project (hard-edged, tile in the palette's accent) into `assets/icons/`; `build.py`
inlines them as a sprite. Projects with their own logo use it (`IMAGES`). A project without an icon fails the build.

## Oracle

Symbols are bodies on springs, on two rings that turn in opposite directions; they fly in from outside the view. Hovering
(or holding, or focusing) one builds its own drone for 60 s. Depth disturbs the orbits, then opens a WebGL2 view: a {p,q}
tiling of the Poincaré disk whose tiles are windows into a raymarched pseudo-Kleinian crystal. `?trip=55` starts 55 s in.
Right numbers (`COMBOS`) open a track and leave a relic on the set, kept in `localStorage`. With reduced motion there is
sound but no flight and no shader; the shader lowers its own resolution on slow GPUs.

## Sernik: CV, atlas, research

`src/cv.json`, `src/mind.json` and `src/papers.json` hold both languages. Entries link to each other as `kind:id`
(`project:cdvd`, `paper:final`, `mind:math`, `tab:oracle`); the build fails on an unknown name. Deep links: `#cv`, `#mind`,
`#papers`, `#mind-<id>`, `#paper-<id>`.

## Language and theme

First visit: Polish if the time zone is Poland or any browser language is Polish, English otherwise. The EN/PL button is
remembered, `?lang=pl|en` forces a language, crawlers and link previews are never redirected. The default palette is `ice`.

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
