#!/usr/bin/env python3
"""Project icons: one hard-edged family. Writes assets/icons/<slug>.svg; build.py inlines them as a sprite.

Tile: chamfered square in the accent colour. Glyph: white, one mint detail. Grid 64, stroke 4, miter joins.
s = white stroke, f = white fill, m = mint stroke, a = mint fill. Projects with their own logo use it (IMAGES).
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "icons"
IMAGES = {"entropy": "entropy.webp", "blockgame": "blockgame.webp", "szmelcos": "szmelcos.webp", "cdvd": "cdvd.webp", "venom": "venom.webp", "sernikjs": "sernikjs.webp"}
G = {
    "conventions": dict(s="M16 9h22l10 10v36H16zM38 9v10h10", m="M23 37l7 7 11-14"),
    "wrapi": dict(s="M9 12h46v32H31l-11 10V44H9z", m="M27 21l-7 7 7 7M37 21l7 7-7 7"),
    "saur": dict(f="M28 10h24v16H40v4h8v4h-8v8h-4v12h-6V44h-4v10h-6V40h-4v-4h-4V22h4v6h4v4h4v-4h4z", a="M33 15h5v5h-5z"),
    "core": dict(s7="M47 17H20v15h25v15H17", a="M47 44h6v6h-6z"),
    "silk": dict(s="M6 20h14l24 24h14", m="M6 44h14l24-24h14", f="M27 27h10v10H27z"),
    "sernicord": dict(s="M8 38L40 12l16 16v24H8zM8 38h48", a="M20 42h7v6h-7zM37 42h7v6h-7z", f="M36 22h6v6h-6z"),
    "commandos": dict(s="M8 11h48v42H8zM8 21h48", m="M16 29l8 7-8 7", f="M28 41h16v4H28z"),
    "code": dict(s="M32 8L58 54H6z", m="M19 45l6-9 7 9 7-9 6 9"),
    "agentic": dict(s="M14 14l36 36M50 14L14 50", f="M8 8h12v12H8zM44 8h12v12H44zM8 44h12v12H8zM44 44h12v12H44z", a="M32 19l13 13-13 13-13-13z"),
    "interlace": dict(s="M21 7v9M21 28v29M43 7v29M43 48v9", m="M7 22h30M49 22h8M7 42h8M27 42h30"),
    "password": dict(s="M13 28h38v27H13zM21 28V17l7-8h8l7 8v11", a="M28 35h8v5l-2 2v7h-4v-7l-2-2z"),
    "tesserae": dict(f="M9 9h22v22H9zM33 33h22v22H33z", s="M36 11h17v17H36z", a="M9 34h10v10H9zM21 45h10v10H21z"),
    "pipefire": dict(s="M32 6l15 18-3 4 4 8-8 12H24l-8-12 4-14 5 5z", a="M32 27l7 11-7 8-7-8z", f="M12 52h40v5H12z"),
    "cronos": dict(s="M22 8h20l14 14v20L42 56H22L8 42V22z", m="M32 17v16l11 7"),
    "demomaker": dict(s="M7 13h50v38H7z", f="M12 18h4v5h-4zM12 41h4v5h-4zM48 18h4v5h-4zM48 41h4v5h-4zM12 30h4v4h-4zM48 30h4v4h-4z", a="M27 21h10l6 6v10l-6 6H27l-6-6V27z"),
    "synth": dict(s="M9 8v47h47", m="M14 32l6-14h4l12 28h4l6-14h8"),
    "svg": dict(s="M9 13h46v38H9z", f="M9 13h8v38H9zM41 22h8v4h-8zM41 32h8v4h-8zM41 42h8v3h-8z", m="M29 21v15", a="M27 41h4v5h-4z"),
    "udb": dict(s="M14 32h38", f="M27 26h12v12H27zM46 26h12v12H46z", a="M5 23h18v18H5z"),
    "tme": dict(f="M15 9h9v6h-9zM15 18h21v6H15zM15 40h21v6H15zM15 49h9v6h-9z", a="M15 27h36v10H15z"),
    "hyperspace": dict(s="M8 8l14 14M56 8L42 22M8 56l14-14M56 56L42 42M32 5v10M32 49v10M5 32h10M49 32h10", a="M32 21l11 11-11 11-11-11z"),
    "router": dict(s="M16 32h36M22 32l14-18h16M22 32l14 18h16", f="M49 9h10v10H49zM49 27h10v10H49zM49 45h10v10H49z", a="M5 24h16v16H5z"),
    "kombinat": dict(f="M14 11h9v17l17-17h12L33 30l20 23H41L23 34v19h-9z", a="M47 11h7v7h-7z"),
    "kplugins": dict(s="M17 27h30v11l-9 9H26l-9-9zM32 47v11", m="M25 10v15M39 10v15"),
    "research": dict(s="M22 9h20M27 9v16L11 55h42L37 25V9", a="M21 41h22l5 10H16z"),
    "ada": dict(s="M32 5l27 27-27 27L5 32z", m="M20 32l9 9 15-17"),
    "ultui": dict(s="M8 9h48v46H8zM27 9v46M27 32h29", a="M33 38h17v11H33z", f="M13 16h9v4h-9zM13 25h9v4h-9z"),
    "msh": dict(s="M9 20L32 7l23 13v24L32 57 9 44z", m="M21 24l9 8-9 8", f="M34 38h11v4H34z"),
    "asciiviz": dict(f="M7 33h7v13H7zM16 23h7v23h-7zM41 23h7v23h-7zM50 33h7v13h-7z", a="M25 11h6v35h-6zM33 11h6v35h-6z", s="M7 54h50"),
    "lfs": dict(s="M23 8h18v16l11 18-6 13H18l-6-13 11-18z", f="M27 14h4v5h-4zM34 14h4v5h-4zM25 36h14v13H25z", a="M27 22h11l-5 8z"),
    "localui": dict(s="M6 31L32 8l26 23M14 26v29h36V26", m="M22 42h12", a="M33 36h11v12H33z"),
    "pragmatic": dict(s="M25 8l-6 48M46 8l-6 48M9 22h48M6 42h48", a="M26 27h13l-1 10H25z"),
    "languages": dict(s="M7 9h34v25H24l-9 9v-9H7z", m="M47 21h10v23h-6v9l-9-9H30", f="M14 17h20v4H14zM14 25h12v4H14z"),
    "linguist": dict(s="M27 7h16l11 11v15L43 44H27L16 33V18zM20 40L7 56", m="M31 18l-7 7 7 7M39 18l7 7-7 7"),
    "deployments": dict(s="M32 5l12 16v23H20V21zM20 31L9 43v10l11-7M44 31l11 12v10l-11-7", a="M28 21h8v9h-8zM26 49h12l-6 11z"),
    "landing": dict(s="M32 7l27 48H5zM17 41l8-7h14l8 7-8 7H25z", a="M32 35l6 6-6 6-6-6z"),
    "trash": dict(s="M9 17h46M15 17l4 39h26l4-39M24 17V8h16v9", m="M32 48V28M23 36l9-9 9 9"),
    "gohz": dict(s="M8 27v10M16 19v26M48 19v26M56 27v10", m="M24 9v46M32 22v20M40 13v38"),
    "ocr": dict(s="M8 20V8h12M44 8h12v12M56 44v12H44M20 56H8V44", m="M21 45l11-26 11 26M26 36h12"),
    "scrapers": dict(s="M12 8v24h40V8M25 8v24M39 8v24", m="M32 32v25", a="M12 44h6v6h-6zM46 40h6v6h-6zM42 52h6v6h-6z"),
    "streampipes": dict(s="M5 15h30v34h24M47 5v28h12", m="M5 31h15v28"),
    "injectty": dict(s="M33 15l16 16-20 20H13V35zM41 23l12-12M46 5l13 13", m="M14 50l-9 9", a="M23 34l8 8-5 5h-9v-9z"),
    "basharmor": dict(s="M32 5l23 9v21L32 59 9 35V14z", m="M41 21H25v10h14v10H23", f="M30 15h4v5h-4zM30 42h4v5h-4z"),
    "pkmax": dict(s="M9 21h46v34H9zM9 21l7-12h32l7 12", a="M29 11h6v5h-6zM29 24h6v5h-6zM29 33h6v5h-6z", f="M25 42h14v6H25z"),
    "silver": dict(s="M12 13l17 19-17 19", m="M32 13l17 19-17 19"),
    "zrc": dict(s="M7 17l13 15L7 47", m="M29 17h24L29 47h26"),
    "tmuxcnc": dict(s="M8 8h48v48H8zM32 8v48M8 32h48", a="M32 20l12 12-12 12-12-12z"),
    "fsc": dict(s="M11 25l21-15 21 15M11 39l21-15 21 15", m="M11 54l21-15 21 15"),
    "etcher": dict(s="M16 26h32v31H16zM22 26V8h20v18", f="M26 14h4v6h-4zM34 14h4v6h-4z", a="M35 30L24 43h7l-2 10 11-14h-7z"),
    "wikiscripts": dict(s="M8 13l13 32 11-25 11 25 13-32", a="M9 51h46v5H9z"),
    "zendocs": dict(s="M16 27h32v10H16zM9 43h46v11H9z", a="M22 11h20v10H22z"),
    "szmelcinstall": dict(s="M9 38v17h46V38", m="M32 7v31M20 27l12 12 12-12", f="M41 45h7v4h-7z"),
    "entropyiso": dict(s="M22 7h20l15 15v20L42 57H22L7 42V22z", m="M32 18l13 23H19z", f="M29 31h6v6h-6z"),
    "recovery": dict(s="M22 7h20l15 15v20L42 57H22L7 42V22z", a="M27 17h10v10h10v10H37v10H27V37H17V27h10z"),
    "esm": dict(s="M9 10h16v16H9zM9 38h16v16H9z", m="M12 45l5 5 12-14", f="M34 15h21v5H34zM34 43h21v5H34z"),
    "wtfaur": dict(s="M32 6l27 49H5z", a="M29 23h7v16h-7zM29 43h7v6h-7z"),
    "jsmacros": dict(a="M12 13h14v14H12zM38 13h14v14H38z", f="M26 27h12v7h7v19h-7v-7H26v7h-7V34h7z"),
    "bgmacros": dict(m="M10 55l31-31", s="M20 11h18l15 15v18"),
    "assembler": dict(s="M9 34h21v21H9zM34 34h21v21H34z", a="M21 9h22v21H21z"),
}
TILE = "M0 0h54l10 10v54H10L0 54z"


def body(g: dict) -> str:
    out = f'<path fill="var(--i-t,#105c5c)" d="{TILE}"/>'
    order = (("s", 'fill="none" stroke="var(--i-w,#fff)" stroke-width="4"'), ("s7", 'fill="none" stroke="var(--i-w,#fff)" stroke-width="8"'),
             ("m", 'fill="none" stroke="var(--i-a,#7fffd4)" stroke-width="4"'), ("f", 'fill="var(--i-w,#fff)"'), ("a", 'fill="var(--i-a,#7fffd4)"'))
    return out + "".join(f'<path {attr} d="{g[k]}"/>' for k, attr in order if k in g)


def sprite() -> str:
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + "".join(f'<symbol id="i-{k}" viewBox="0 0 64 64">{body(g)}</symbol>' for k, g in G.items()) + "</svg>"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for k, g in G.items():
        (OUT / f"{k}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{body(g)}</svg>\n', encoding="utf-8")
    print(f"{len(G)} icons, sprite {len(sprite())} bytes")


if __name__ == "__main__":
    main()
