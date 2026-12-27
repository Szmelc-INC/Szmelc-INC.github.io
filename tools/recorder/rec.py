#!/usr/bin/env python3
"""Record real CLI/TUI sessions with their original colours for the Projects carousel.

Programs run in a bubblewrap sandbox (no network, empty $HOME, neutral user and host name) inside a private
tmux server that acts as the terminal; the pane is sampled and stored as line deltas with a style table.
"""
from __future__ import annotations
import json, os, re, subprocess, sys, time, unicodedata, shlex
from pathlib import Path

W, H = 104, 28
BASE = Path(os.environ.get("REC_BASE", "/tmp/szrec"))
SGR = re.compile(r"\x1b\[([0-9;:]*)m")
OTHER = re.compile(r"\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][A-Z0-9]|[\x0e\x0f]")


def sandbox(shell: str, cwd: str, home: Path, root: bool = False, extra=()) -> list[str]:
    a = ["bwrap", "--unshare-all", "--die-with-parent", "--hostname", "szmelc", "--uid", "0" if root else "1000", "--gid", "0" if root else "1000",
         "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin", "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib", "/lib64", "--symlink", "usr/bin", "/sbin",
         "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp", "--tmpfs", "/run", "--dir", "/etc", "--dir", "/var"]
    for f in ("passwd", "group", "hostname", "hosts"):
        a += ["--ro-bind", str(BASE / "etc" / f), f"/etc/{f}"]
    for f in ("ld.so.cache", "localtime", "ssl", "ca-certificates", "os-release", "fonts", "php"):
        if Path("/etc/" + f).exists():
            a += ["--ro-bind", os.path.realpath("/etc/" + f), "/etc/" + f]
    a += ["--ro-bind", str(BASE / "opt"), "/opt", "--bind", str(home), "/home/szmelc", *extra, "--clearenv"]
    for k, v in {"HOME": "/home/szmelc", "USER": "szmelc", "LOGNAME": "szmelc", "SHELL": "/bin/bash", "TERM": "tmux-256color", "COLORTERM": "truecolor", "CLICOLOR_FORCE": "1",
                 "LANG": "C.UTF-8", "LC_ALL": "C.UTF-8", "PATH": "/opt/bin:/usr/bin", "EDITOR": "nvim", "XDG_CONFIG_HOME": "/home/szmelc/.config", "GIT_PAGER": "cat", "PAGER": "cat"}.items():
        a += ["--setenv", k, v]
    return a + ["--chdir", cwd, "bash", "--norc", "--noprofile", "-c", shell]


class Tmux:
    def __init__(self):
        self.sock = f"szrec{os.getpid()}"
    def __call__(self, *a, check=True):
        return subprocess.run(["tmux", "-L", self.sock, "-f", "/dev/null", *a], check=check, capture_output=True, text=True, errors="replace").stdout
    def start(self, cmd: list[str]):
        subprocess.run(["tmux", "-L", self.sock, "kill-server"], capture_output=True)
        self("new-session", "-d", "-x", str(W), "-y", str(H), "sleep 600", ";", "set", "-g", "status", "off", ";", "set", "-g", "remain-on-exit", "on",
             ";", "set", "-g", "default-terminal", "tmux-256color", ";", "set", "-g", "escape-time", "0", ";", "set", "-ga", "terminal-features", ",*:RGB",
             ";", "set", "-g", "window-style", "fg=#d8dee0,bg=#0b0e10", ";", "set", "-g", "window-size", "manual", ";", "set", "-g", "remain-on-exit-format", "")
        self("respawn-pane", "-k", shlex.join(cmd))
    def grab(self) -> list[str]:
        return (self("capture-pane", "-e", "-p", "-N").split("\n") + [""] * H)[:H]
    def dead(self) -> bool:
        return self("display", "-p", "#{pane_dead}").strip() == "1"
    def stop(self):
        subprocess.run(["tmux", "-L", self.sock, "kill-server"], capture_output=True)


class Cast:
    def __init__(self, title):
        self.styles, self.frames, self.prev, self.title = {}, [], [None] * H, title
    def style(self, s) -> int:
        return self.styles.setdefault(s, len(self.styles))
    def parse(self, lines):
        fg = bg = None; at = 0  # tmux carries SGR state across lines
        out = []
        for raw in lines:
            raw = OTHER.sub("", raw); runs = []; pos = 0
            def put(txt):
                while "\t" in txt:  # tmux keeps tabs: expand to the next stop
                    k = sum(len(r[0]) for r in runs) + txt.index("\t"); txt = txt.replace("\t", " " * (8 - k % 8), 1)
                txt = "".join("" if unicodedata.category(c) in ("Mn", "Me", "Cf") else ("·" if 0xE000 <= ord(c) <= 0xF8FF or ord(c) >= 0xF0000 else c) for c in txt if c >= " ")
                if not txt: return
                f, b = (bg or "bg", fg or "fg") if at & 4 else (fg, bg)
                k = self.style((f, b, at & ~4))
                if runs and runs[-1][1] == k: runs[-1][0] += txt
                else: runs.append([txt, k])
            for m in SGR.finditer(raw):
                put(raw[pos:m.start()]); pos = m.end()
                p = [int(x or 0) for x in re.split("[;:]", m[1] or "0")]; i = 0
                while i < len(p):
                    c = p[i]
                    if c == 0: fg = bg = None; at = 0
                    elif c == 1: at |= 1
                    elif c == 2: at |= 2
                    elif c == 7: at |= 4
                    elif c == 3: at |= 8
                    elif c == 4: at |= 16
                    elif c == 9: at |= 32
                    elif c == 22: at &= ~3
                    elif c == 27: at &= ~4
                    elif c == 23: at &= ~8
                    elif c == 24: at &= ~16
                    elif c == 29: at &= ~32
                    elif 30 <= c <= 37: fg = c - 30
                    elif 90 <= c <= 97: fg = c - 82
                    elif 40 <= c <= 47: bg = c - 40
                    elif 100 <= c <= 107: bg = c - 92
                    elif c == 39: fg = None
                    elif c == 49: bg = None
                    elif c in (38, 48):
                        if p[i + 1] == 5: v = p[i + 2]; i += 2
                        else: v = "#%02x%02x%02x" % tuple(p[i + 2:i + 5]); i += 4
                        if c == 38: fg = v
                        else: bg = v
                    i += 1
            put(raw[pos:])
            while runs and not runs[-1][0].strip() and self.blank(runs[-1][1]): runs.pop()
            if runs and self.blank(runs[-1][1]): runs[-1][0] = runs[-1][0].rstrip()
            out.append(runs)
        return out
    def blank(self, k) -> bool:
        s = next(s for s, n in self.styles.items() if n == k)
        return s[1] is None and not s[2] & 48
    def add(self, ms, lines):
        cur = self.parse(lines)
        d = [[i, r] for i, r in enumerate(cur) if r != (self.prev[i] or [])]
        if d: self.frames.append([int(ms), d]); self.prev = cur
    def add_runs(self, ms, rows):
        old = [r or [] for r in self.prev]; scroll = 0
        if old[1:] == [list(map(list, r)) for r in rows[:-1]] and any(old): old = old[1:] + [[]]; scroll = 1
        d = [[i, r] for i, r in enumerate(rows) if r != old[i]]
        if d or scroll: self.frames.append([int(ms), d] + ([1] if scroll else [])); self.prev = json.loads(json.dumps(rows))
    def data(self, end):
        st = [[*s] for s, _ in sorted(self.styles.items(), key=lambda x: x[1])]
        return {"title": self.title, "w": W, "h": H, "end": int(end), "styles": st, "frames": self.frames}


def cli(title, steps, cwd, home, **kw):
    """steps: commands; each is typed, then its real output scrolls in at reading pace."""
    c = Cast(title); buf = []; t = 0.0; tm = Tmux(); view = lambda: (buf[-H:] + [[]] * H)[:H]
    p = c.style((6, None, 1)); w = c.style((15, None, 1)); cur = c.style(("bg", 6, 0))
    for cmd in steps:
        shown, real = cmd if isinstance(cmd, tuple) else (re.sub(r" --color=always| \| head -\d+", "", cmd), re.sub(r"^ls\b", "ls --color=always", cmd))
        per = min(34, 800 / len(shown)); buf.append([])
        for k in range(0, len(shown) + 1):
            if k % max(1, round(45 / per)) and k != len(shown): continue
            buf[-1] = [["$ ", p], [shown[:k], w], [" ", cur]] if k else [["$ ", p], [" ", cur]]
            c.add_runs(t + k * per, view())
        t += len(shown) * per + 180
        buf[-1] = [["$ ", p], [shown, w]]
        # the pane is made tall so nothing scrolls away; output is captured once the command ends
        tm.start(sandbox(real, cwd, home, **kw)); tm("resize-window", "-x", str(W), "-y", "200")
        for _ in range(150):
            time.sleep(0.1)
            if tm.dead(): break
        time.sleep(0.1)
        lines = tm("capture-pane", "-e", "-p", "-N", "-S", "-").rstrip("\n").split("\n")
        rows = c.parse(lines); tm.stop()
        while rows and not rows[-1]: rows.pop()
        while rows and not rows[0]: rows.pop(0)
        rows = rows[:46]
        per = min(70, 2600 / max(1, len(rows)))
        for r in rows:
            buf.append(r); t += per; c.add_runs(t, view())
        t += 650
    return c.data(t + 900)


def tui(title, cmd, keys, cwd, home, dur=11.0, **kw):
    c = Cast(title); tm = Tmux(); p = c.style((6, None, 1)); w = c.style((15, None, 1))
    for k in range(0, len(title) + 1, 2): c.add_runs(k * 22, [[["$ ", p], [title[:k + 1], w]]] + [[]] * (H - 1))
    off = len(title) * 22 + 160
    tm.start(sandbox(cmd, cwd, home, **kw)); t0 = time.time(); keys = list(keys); nxt = t0 + (keys[0][0] if keys else 1e9)
    while (now := time.time()) - t0 < dur:
        if now >= nxt:
            _, k = keys.pop(0)
            tm("send-keys", *(["-l", k[1:]] if k.startswith("=") else k.split())); nxt = now + keys[0][0] if keys else 1e18
        if now >= t0: 
            g = tm.grab()
            if any(l.strip() for l in g): c.add(off + (now - t0) * 1000, g)
        time.sleep(max(0, 0.09 - (time.time() - now)))
        if tm.dead(): break
    end = off + (time.time() - t0) * 1000; last = tm.grab() if tm.dead() else []; tm.stop()
    d = c.data(end); d["died"] = [l for l in last if l.strip()][:6]
    return d
