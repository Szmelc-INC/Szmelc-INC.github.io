#!/usr/bin/env python3
"""Snapshot Sernik's public GitHub stats into src/ghstats.json (run before a build; needs `gh` auth).

Only public, aggregate numbers: the contribution calendar, totals, streaks and languages of public repos.
"""
from __future__ import annotations

import collections
import datetime as dt
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER = "sernik77"
ORGS = ["Szmelc-INC", "Entropy-Linux", "BlockGame-Stuff", "Szmelc-OS"]

Q = """query($login:String!){ user(login:$login){
  createdAt followers{totalCount}
  repositories(ownerAffiliations:OWNER,privacy:PUBLIC){totalCount}
  contributionsCollection{ totalCommitContributions totalPullRequestContributions totalIssueContributions
    totalPullRequestReviewContributions totalRepositoriesWithContributedCommits
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }"""


def gh(*args: str) -> str:
    return subprocess.run(["gh", *args], check=True, capture_output=True, text=True).stdout


def main() -> None:
    u = json.loads(gh("api", "graphql", "-f", f"query={Q}", "-F", f"login={USER}"))["data"]["user"]
    cc = u["contributionsCollection"]
    days = [d for w in cc["contributionCalendar"]["weeks"] for d in w["contributionDays"]]
    counts = [d["contributionCount"] for d in days]
    # streaks
    longest = cur = run = 0
    for c in counts:
        run = run + 1 if c else 0
        longest = max(longest, run)
    tail = counts[:-1] if counts and counts[-1] == 0 else counts   # today may still be empty
    for c in reversed(tail):
        if not c:
            break
        cur += 1
    weekday = [0] * 7
    months = collections.OrderedDict()
    for d in days:
        day = dt.date.fromisoformat(d["date"])
        weekday[day.weekday()] += d["contributionCount"]
        key = day.strftime("%Y-%m")
        months[key] = months.get(key, 0) + d["contributionCount"]
    best = max(days, key=lambda d: d["contributionCount"])
    # languages of public, non-fork repos across the user and the orgs
    langs = collections.Counter()
    stars = 0
    for owner, kind in [(USER, "users")] + [(o, "orgs") for o in ORGS]:
        page = 1
        while True:
            repos = json.loads(gh("api", f"{kind}/{owner}/repos?type=public&per_page=100&page={page}"))
            for r in repos:
                if r.get("fork") or r.get("archived") or r.get("private"):
                    continue
                stars += r.get("stargazers_count", 0)
                if r.get("language"):
                    langs[r["language"]] += 1
            if len(repos) < 100:
                break
            page += 1
    out = {
        "generated": dt.date.today().isoformat(),
        "since": u["createdAt"][:10],
        "followers": u["followers"]["totalCount"],
        "repos": u["repositories"]["totalCount"],
        "total": cc["contributionCalendar"]["totalContributions"],
        "commits": cc["totalCommitContributions"],
        "prs": cc["totalPullRequestContributions"],
        "issues": cc["totalIssueContributions"],
        "reviews": cc["totalPullRequestReviewContributions"],
        "contributedRepos": cc["totalRepositoriesWithContributedCommits"],
        "longestStreak": longest,
        "currentStreak": cur,
        "bestDay": {"date": best["date"], "count": best["contributionCount"]},
        "weekday": weekday,
        "months": [[k, v] for k, v in months.items()],
        "days": [[d["date"], d["contributionCount"]] for d in days],
        "langs": langs.most_common(8),
        "stars": stars,
    }
    (ROOT / "src" / "ghstats.json").write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"ghstats: {out['total']} contributions, streak {cur}/{longest}, {len(days)} days")


if __name__ == "__main__":
    main()
