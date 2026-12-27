# szmelc-inc.github.io

Landing page of **Szmelc.INC** — independent, open-source, no-bloat technology.

The page is a zero-dependency single HTML file. It presents:

- who Szmelc.INC is and what it stands for,
- the founder (Sernik),
- mission, principles and current goals,
- selected projects and what is already shipped,
- what the organisation shares with the world.

It follows the `CONVENTIONS.md` visual system (dark/light theme, greys + teal + aqua, terminal language) and uses native HTML/CSS/JS only: no framework, no build step, no external stylesheet or font.

Live: <https://szmelc-inc.github.io/>

## Files

- `index.html` — the landing page
- `og-image.png` — 1200×630 social card

## Local preview

Open `index.html` directly, or:

```sh
python3 -m http.server 8767
```

Theme switches with the header button or `T`; `?theme=light` / `?theme=dark` forces a theme for previews.
