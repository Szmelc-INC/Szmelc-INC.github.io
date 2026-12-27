# szmelc-inc.github.io

Single-viewport landing page of **Szmelc.INC** — independent, open-source, no-bloat technology.

Seven sections, one screen: **Szmelc · Sernik · Programs · Systems · Discord · GitHub · About**.
Each tab has its own layout; the nav indicator glides between tabs, and content cross-fades.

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
tools/build.py            static generator
styles.css                design tokens, layouts, motion
app.js                    tabs, indicator, filters, copy, theme, GitHub stats
favicon.svg               brand mark
og-image.png              1200×630 social card
```

## Interaction

- Tabs follow the WAI-ARIA tabs pattern: roving `tabindex`, Arrow/Home/End navigation, `aria-selected`.
- The moving indicator is positioned from `offsetLeft`/`offsetWidth`, so it stays aligned when the nav track scrolls.
- `T` toggles the theme; the choice persists in `localStorage`.
- Program filters (`All / CLI / AI / Security / Web / Fun`) hide non-matching cards and announce the count.
- Copy buttons use `navigator.clipboard` and report success through an `aria-live` region.
- Reduced motion disables drift, spin and panel transitions.
- Forced colors keeps borders and the selected tab visible.

Live: <https://szmelc-inc.github.io/>
