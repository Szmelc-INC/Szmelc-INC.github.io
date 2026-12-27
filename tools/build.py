#!/usr/bin/env python3
"""Build the Szmelc.INC landing page into static per-locale HTML files.

Zero runtime dependencies. Output:
  index.html      — English (default locale)
  pl/index.html   — Polish
  app.js          — shared behavior
  styles.css      — shared styles
"""
from __future__ import annotations

import hashlib
import html
import json
import re
from pathlib import Path

import icons
import pages

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
LOCALES = ROOT / "locales"
OUT = ROOT

I18N_RE = re.compile(r"\{\{([a-zA-Z0-9_.-]+)\}\}")
PAGE_SIZE = 24  # projects per index page, same as PAGE in app.js
INLINE_LINKS = {"MUH": ("wiki.muh", "sernik.muh")}
TEMPLATE_VARS = {"LANG", "LOCALE", "ALT_HREF", "ALT_LANG", "OG_LOCALE", "OG_ALT_LOCALE", "CANONICAL", "LANG_DIR", "DISCORD_QR", "DATA_SYMBOLS", "PROJECTS_INDEX", "DATA_PROJECTS", "DATA_GHSTATS", "DATA_DONATE", "ICONS", "VIEW_CV", "VIEW_MIND", "VIEW_PAPERS"}


def load(locale: str) -> dict[str, str]:
    data = json.loads((LOCALES / f"{locale}.json").read_text(encoding="utf-8"))
    flat: dict[str, str] = {}
    for key, value in data.items():
        flat[key] = value
    return flat


def translate(template: str, messages: dict[str, str]) -> str:
    def sub(match: re.Match[str]) -> str:
        key = match.group(1)
        if key in TEMPLATE_VARS:
            return match.group(0)
        if key not in messages:
            raise KeyError(f"missing translation key: {key}")
        return messages[key]

    return I18N_RE.sub(sub, template)


def escape_attr(value: str) -> str:
    return (
        value.replace("&", "&amp;")
        .replace('"', "&quot;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def safe_json(data) -> str:
    """JSON for an inline <script type="application/json">: no '</' sequences."""
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def symbols_json(locale: str) -> str:
    raw = json.loads((SRC / "symbols.json").read_text(encoding="utf-8"))
    return safe_json([{"s": x["s"], "n": x[locale][0], "m": x[locale][1], "u": x[locale][2]} for x in raw])


def load_projects() -> list[dict]:
    projects = json.loads((SRC / "projects.json").read_text(encoding="utf-8"))
    for p in projects:
        for m in p["media"]:
            if "img" in m and not (ROOT / m["img"]).is_file():
                raise FileNotFoundError(f"{p['slug']}: {m['img']}")
            if "cast" in m:  # length and title come from the recording, so the page can time it before it loads
                raw = (ROOT / "assets/casts" / f"{m['cast']}.json").read_bytes()
                rec = json.loads(raw)
                m.update(end=rec["end"], title=rec["title"], v=hashlib.sha256(raw).hexdigest()[:8])
        p["icon"] = icons.IMAGES.get(p["slug"], "")
        if not p["icon"] and p["slug"] not in icons.G:
            raise KeyError(f"no icon for {p['slug']}: draw one in tools/icons.py")
    return projects


def projects_json(locale: str) -> str:
    keep = ("slug", "name", "line", "tags", "gh", "site", "f", "icon", "media")
    base = "" if locale == "en" else "../"  # same as {{LANG_DIR}}
    projects = load_projects()
    for m in (m for p in projects for m in p["media"] if "img" in m):
        m["img"] = base + m["img"]
    return safe_json([{**{k: p[k] for k in keep if k in p}, "desc": p[locale]} for p in projects])


def icon_html(p: dict, base: str) -> str:
    if p["icon"]:
        return f'<img class="pi" src="{base}assets/icons/{p["icon"]}" width="128" height="128" alt="" loading="lazy" />'
    return f'<svg class="pi" aria-hidden="true"><use href="#i-{p["slug"]}"/></svg>'


def projects_index(locale: str) -> str:
    rows = []
    for i, p in enumerate(load_projects()):
        off = ' class="off"' if i >= PAGE_SIZE else ""
        rows.append(
            f'<li data-program="{html.escape(p["f"])}"{off}><button type="button" class="pj" data-pick="{i}" aria-controls="car">'
            f'{icon_html(p, "" if locale == "en" else "../")}<span class="nm"><b>{html.escape(p["name"])}</b>'
            f'<small>{html.escape(p["line"])}</small></span><span class="ix">{i + 1:02d}</span></button></li>'
        )
    return "\n          ".join(rows)


def build(locale: str, html_lang: str, out_path: Path, alternate: str) -> None:
    messages = load(locale)
    template = (SRC / "index.template.html").read_text(encoding="utf-8")
    rendered = translate(template, messages)
    # Inline links that locale strings reference as {{NAME}}: resolved in a second pass.
    for name, (href_key, text_key) in INLINE_LINKS.items():
        rendered = rendered.replace(
            "{{" + name + "}}",
            '<a class="wiki" href="{{' + href_key + '}}" target="_blank" rel="noopener noreferrer">{{' + text_key + "}}</a>",
        )
    rendered = translate(rendered, messages)
    # Cache-busting: GitHub Pages serves assets with max-age=600, so a new page could meet old CSS/JS.
    for asset in ("styles.css", "app.js", "souls.js", "oracle.js"):
        digest = hashlib.sha256((ROOT / asset).read_bytes()).hexdigest()[:10]
        rendered = rendered.replace('{{LANG_DIR}}' + asset + '"', '{{LANG_DIR}}' + asset + "?v=" + digest + '"')
    rendered = rendered.replace("{{DATA_SYMBOLS}}", symbols_json(locale))
    rendered = rendered.replace("{{PROJECTS_INDEX}}", projects_index(locale))
    rendered = rendered.replace("{{DATA_GHSTATS}}", safe_json(json.loads((SRC / "ghstats.json").read_text(encoding="utf-8"))))
    rendered = rendered.replace("{{DATA_DONATE}}", safe_json(json.loads((SRC / "donate.json").read_text(encoding="utf-8"))))
    rendered = rendered.replace("{{ICONS}}", icons.sprite())
    for name, view in pages.views(locale, messages, load_projects()).items():
        rendered = rendered.replace("{{" + name + "}}", view)
    rendered = rendered.replace("{{DATA_PROJECTS}}", projects_json(locale))

    # Locale-specific document attributes and hreflang.
    rendered = rendered.replace("{{DISCORD_QR}}", (SRC / "discord-qr.svg").read_text(encoding="utf-8").strip())
    rendered = rendered.replace("{{LANG}}", html_lang)
    rendered = rendered.replace("{{LOCALE}}", locale)
    rendered = rendered.replace("{{ALT_HREF}}", alternate)
    rendered = rendered.replace("{{ALT_LANG}}", "en" if locale == "pl" else "pl")
    rendered = rendered.replace(
        "{{OG_LOCALE}}", "pl_PL" if locale == "pl" else "en_US"
    )
    rendered = rendered.replace(
        "{{OG_ALT_LOCALE}}", "en_US" if locale == "pl" else "pl_PL"
    )
    rendered = rendered.replace(
        "{{CANONICAL}}",
        "https://szmelc-inc.github.io/" if locale == "en" else "https://szmelc-inc.github.io/pl/",
    )
    rendered = rendered.replace(
        "{{LANG_DIR}}",
        "" if locale == "en" else "../",
    )

    leftover = [k for k in I18N_RE.findall(rendered) if k not in TEMPLATE_VARS]
    if leftover:
        raise KeyError(f"untranslated keys in {locale}: {sorted(set(leftover))}")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(rendered, encoding="utf-8")
    print(f"built {out_path.relative_to(ROOT)} ({locale}, {len(rendered)} bytes)")


def check_parity() -> None:
    """Every locale must define exactly the keys of the default locale."""
    base = set(load("en"))
    for path in sorted(LOCALES.glob("*.json")):
        keys = set(load(path.stem))
        missing, extra = sorted(base - keys), sorted(keys - base)
        if missing or extra:
            raise KeyError(f"{path.name}: missing {missing}, extra {extra}")


def main() -> None:
    check_parity()
    build("en", "en", OUT / "index.html", "https://szmelc-inc.github.io/pl/")
    build("pl", "pl", OUT / "pl" / "index.html", "https://szmelc-inc.github.io/")


if __name__ == "__main__":
    main()
