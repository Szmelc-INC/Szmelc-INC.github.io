"""Static HTML of Sernik's sub-tabs: Absolute CV, Mind Atlas and research (src/cv.json, mind.json, papers.json).

Everything is in the page without JavaScript; app.js adds the atlas graph, filters and the links between entries.
A link is written as "kind:id": project:<slug>, paper:<id>, mind:<id>, view:<name> or tab:<panel>.
"""
from __future__ import annotations

import html
import json
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "src"
esc = html.escape


def load(name: str) -> dict:
    return json.loads((SRC / name).read_text(encoding="utf-8"))


def views(lang: str, t: dict[str, str], projects: list[dict]) -> dict[str, str]:
    cv, mind, papers = load("cv.json"), load("mind.json"), load("papers.json")
    names = {f"project:{p['slug']}": p["name"] for p in projects}
    names |= {f"paper:{p['id']}": p[lang]["t"].split(":")[0] for p in papers["papers"]}
    names |= {f"mind:{n['id']}": n[lang]["t"] for n in mind["nodes"]}
    names |= {"view:cv": t["stats.cv"], "view:mind": t["stats.mind"], "view:papers": t["stats.papers"], "tab:oracle": t["nav.oracle"],
              "tab:programs": t["nav.programs"], "tab:discord": t["nav.discord"]}

    def go(ref: str) -> str:
        return f'<button type="button" class="go go-{ref.split(":")[0]}" data-go="{esc(ref)}">{esc(names[ref])}</button>'

    def gos(refs: list[str]) -> str:
        return f'<p class="gos">{"".join(map(go, refs))}</p>' if refs else ""

    def items(key: str) -> str:
        return "".join(f"<li><span>{esc(x[lang])}</span>{go(x['go']) if 'go' in x else ''}</li>" for x in cv[key])

    level = lambda n: f'<span class="lv" role="img" aria-label="{n}/5">' + "".join(f'<i{" class=on" if k < n else ""}></i>' for k in range(5)) + "</span>"
    matrix = "".join(f'<article class="fr-box cv-skill"><header><h4>{esc(m[lang]["t"])}</h4>{level(m["l"])}</header><p>{esc(m[lang]["d"])}</p>{gos(m["go"])}</article>' for m in cv["matrix"])
    stack = "".join(f"<div><dt>{esc(a)}</dt><dd>{esc(b)}</dd></div>" for a, b in cv["stack"][lang])
    out_cv = (f'<div class="cv-grid">{matrix}</div><div class="cv-cols">'
              f'<section class="fr-box"><h4>{t["cv.done"]}</h4><ul class="cv-list">{items("done")}</ul></section>'
              f'<section class="fr-box"><h4>{t["cv.how"]}</h4><ul class="cv-list">{items("how")}</ul></section>'
              f'<section class="fr-box"><h4>{t["cv.gaps"]}</h4><ul class="cv-list">{items("gaps")}</ul></section>'
              f'<section class="fr-box"><h4>{t["cv.stack"]}</h4><dl class="cv-stack">{stack}</dl></section></div>')

    cats = {c["id"]: c for c in mind["cats"]}
    cards = "".join(
        f'<article class="mn" id="mind-{n["id"]}" data-mind="{n["id"]}" data-links="{" ".join(n["links"])}" data-cat="{n["cat"]}" data-s="{esc(n["s"])}" style="--c:{cats[n["cat"]]["c"]}">'
        f'<p class="mn-cat">{esc(cats[n["cat"]][lang])}</p><h4>{esc(n[lang]["t"])}</h4><p class="mn-d">{esc(n[lang]["d"])}</p>'
        + (f'<blockquote>{esc(n["q"][lang])}</blockquote>' if "q" in n else "")
        + f'<p class="mn-l">{t["mind.links"]}</p>{gos(["mind:" + x for x in n["links"]])}'
        + (f'<p class="mn-l">{t["mind.refs"]}</p>{gos(n["refs"])}' if n["refs"] else "") + "</article>"
        for n in mind["nodes"])
    legend = "".join(f'<button type="button" data-cat="{c["id"]}" style="--c:{c["c"]}" aria-pressed="false">{esc(c[lang])}</button>' for c in mind["cats"])
    out_mind = f'<div class="mind" data-mind-atlas><div class="mind-map fr-box" data-mind-map><div class="mind-legend">{legend}</div></div><div class="mind-cards">{cards}</div></div>'

    def paper(p: dict) -> str:
        x = p[lang]
        eq = "".join(f'<p class="eq">{row}</p>' for row in p.get("f", "").split("||") if row)
        links = "".join(f'<a class="link" href="{esc(l["u"])}" target="_blank" rel="noopener noreferrer">{esc(l[lang])} ↗</a>' for l in p["links"])
        ver = ""
        if p["id"] == "final":
            ver = '<ol class="vers">' + "".join(f'<li><b>{v["v"]}</b><span>{esc(v[lang])}</span></li>' for v in papers["versions"]) + "</ol>"
        return (f'<article class="fr-box pp{" pp-feat" if p.get("feat") else ""}{" pp-main" if p["id"] == "final" else ""}" id="paper-{p["id"]}" data-kind="{p["kind"]}">'
                f'<header><span class="pp-s" aria-hidden="true">{esc(p["s"])}</span><div><p class="pp-m"><b>{papers["kinds"][p["kind"]][lang]}</b><em class="st-{p["status"]}">{papers["stats"][p["status"]][lang]}</em></p>'
                f'<h4>{esc(x["t"])}</h4></div></header><p class="pp-c">{esc(x["claim"])}</p>{eq}<p class="pp-r">{esc(x["res"])}</p>{ver}'
                f'<footer><small>{esc(p["by"][lang])}</small>{links}</footer>{gos(["mind:" + m for m in p["mind"]])}</article>')

    kinds = "".join(f'<button type="button" data-kind="{k}" aria-pressed="false">{esc(v[lang])}</button>' for k, v in papers["kinds"].items())
    out_papers = (f'<div class="filters pp-f" role="group" aria-label="{t["papers.filter"]}" data-pp-filter><button type="button" data-kind="all" aria-pressed="true">{t["programs.filterAll"]}</button>{kinds}</div>'
                  f'<div class="pp-grid">{"".join(map(paper, papers["papers"]))}</div>')
    return {"VIEW_CV": out_cv, "VIEW_MIND": out_mind, "VIEW_PAPERS": out_papers}
