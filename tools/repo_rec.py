#!/usr/bin/env python3
"""Record a real terminal session for a public repo and print it as a `term` media frame.

  python3 tools/repo_rec.py Szmelc-INC/cdvd            # clone, ls, git log, README head
  python3 tools/repo_rec.py --cmd "cdvd --help"        # output of one command you trust

Every line is actual output (colours stripped, cut to 96 columns, $HOME shown as ~).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

COLS, MAX_LINES = 96, 46
ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07|\r")


def tidy(text: str, limit: int = MAX_LINES) -> list[str]:
    text = ANSI.sub("", text).replace("\t", "    ").replace(str(Path.home()), "~")
    lines = [l.rstrip() for l in text.strip("\n").splitlines()]
    lines = [l if len(l) <= COLS else l[: COLS - 1] + "…" for l in lines]
    return lines[:limit] + (["…"] if len(lines) > limit else [])


def run(args: list[str] | str, cwd: str | None = None) -> str:
    env = {**os.environ, "NO_COLOR": "1", "TERM": "xterm-256color", "COLUMNS": str(COLS), "LC_ALL": "C.UTF-8"}
    p = subprocess.run(args, shell=isinstance(args, str), cwd=cwd, env=env, text=True, errors="replace", timeout=180,
                       stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    return p.stdout


def readme_head(path: Path, n: int = 14) -> list[str]:
    """First prose lines of the README, without HTML, images and badges."""
    text = re.sub(r"<!--.*?-->", "", path.read_text(encoding="utf-8", errors="replace"), flags=re.S)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\[?!\[[^\]]*\]\([^)]*\)(\]\([^)]*\))?", "", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    out: list[str] = []
    for line in text.splitlines():
        if line.strip() or (out and out[-1]):
            out.append(line.strip("\n"))
    return tidy("\n".join(out), 200)[:n]


def record(repo: str) -> dict:
    name = repo.split("/")[1]
    with tempfile.TemporaryDirectory() as tmp:
        run(["git", "clone", "-q", "--depth", "1", f"https://github.com/{repo}", name], tmp)
        root = Path(tmp) / name
        out = [f"Cloning into '{name}'...", f"$ cd {name} && ls"]
        out += tidy(run(["ls", "-C", "-T0", "-w", str(COLS)], str(root)), 10)
        out += ["$ git log -1 --format='%h  %ad  %s' --date=short"]
        out += tidy(run(["git", "log", "-1", "--format=%h  %ad  %s", "--date=short"], str(root)), 1)
        readme = next((p for p in (root / "README.md", root / "profile/README.md") if p.exists()), None)
        if readme:
            out += [f"$ less {readme.relative_to(root)}"] + readme_head(readme)
    return {"term": f"git clone --depth 1 https://github.com/{repo}", "out": "\n".join(out)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("repo", nargs="?", help="OWNER/REPO")
    ap.add_argument("--cmd", help="record this command instead of a repo")
    a = ap.parse_args()
    if not (a.repo or a.cmd):
        ap.error("give OWNER/REPO or --cmd")
    rec = {"term": a.cmd, "out": "\n".join(tidy(run(a.cmd)))} if a.cmd else record(a.repo)
    print(json.dumps(rec, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
