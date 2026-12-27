/* Szmelc.INC — single-viewport landing behavior.
   Zero dependencies. Progressive enhancement: content is server-rendered in
   the HTML, this file only wires tabs, the moving indicator, copy buttons,
   theme and the small GitHub stat fetch. */
(() => {
  "use strict";

  const root = document.documentElement;
  const nav = document.querySelector("[data-nav]");
  const indicator = document.querySelector("[data-nav-indicator]");
  const panels = Array.from(document.querySelectorAll("[data-panel]"));
  const tabs = nav ? Array.from(nav.querySelectorAll("[role='tab']")) : [];
  const filterStatus = document.querySelector("[data-filter-status]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------- theme ---------------- */
  const themeBtn = document.querySelector("[data-theme-toggle]");

  function paintThemeButton() {
    if (!themeBtn) return;
    const label = themeBtn.querySelector("[data-theme-label]");
    if (label) {
      label.textContent =
        root.dataset.theme === "dark"
          ? themeBtn.dataset.darkLabel || "dark"
          : themeBtn.dataset.lightLabel || "light";
    }
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem("szmelc-theme", theme);
    } catch (e) {}
    paintThemeButton();
  }

  paintThemeButton();

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    });
  }

  const osTheme = window.matchMedia("(prefers-color-scheme: light)");
  osTheme.addEventListener?.("change", (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem("szmelc-theme");
    } catch (e) {}
    if (!stored) setTheme(event.matches ? "light" : "dark");
  });

  /* ---------------- tabs ---------------- */
  const TAB_KEYS = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
  };

  function panelFor(tab) {
    return document.getElementById(tab.getAttribute("aria-controls"));
  }

  function moveIndicator(tab) {
    if (!indicator || !tab || !nav) return;
    // offsetLeft/offsetWidth are layout values: unaffected by the track's
    // horizontal scroll and by the indicator's own animated properties.
    const navStyle = window.getComputedStyle(nav);
    const navPaddingLeft = parseFloat(navStyle.paddingLeft) || 0;
    indicator.style.left = `${tab.offsetLeft - navPaddingLeft}px`;
    indicator.style.width = `${tab.offsetWidth}px`;
  }

  function select(tab, { focus = false, push = true } = {}) {
    if (!tab) return;
    tabs.forEach((other) => {
      const active = other === tab;
      other.setAttribute("aria-selected", String(active));
      other.tabIndex = active ? 0 : -1;
      const panel = panelFor(other);
      if (panel) {
        panel.hidden = !active;
        panel.dataset.active = String(active);
      }
    });
    moveIndicator(tab);
    if (focus) tab.focus();
    if (push) {
      const id = tab.getAttribute("aria-controls");
      try {
        history.replaceState(null, "", `#${id}`);
      } catch (e) {}
    }
  }

  function tabFromHash() {
    const id = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!id) return null;
    return tabs.find((tab) => tab.getAttribute("aria-controls") === id) || null;
  }

  function tabFromKey(key) {
    const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const delta = TAB_KEYS[key];
    if (delta === undefined || index < 0) return null;
    return tabs[(index + delta + tabs.length) % tabs.length];
  }

  if (nav && tabs.length) {
    nav.addEventListener("click", (event) => {
      const tab = event.target.closest("[role='tab']");
      if (tab) select(tab);
    });

    nav.addEventListener("keydown", (event) => {
      if (event.key === "Home") {
        event.preventDefault();
        select(tabs[0], { focus: true });
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        select(tabs[tabs.length - 1], { focus: true });
        return;
      }
      const next = tabFromKey(event.key);
      if (next) {
        event.preventDefault();
        select(next, { focus: true });
      }
    });

    // Keep the indicator glued to the active tab on resize and font load.
    const active = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
    select(tabFromHash() || active, { push: false });

    const sync = () => moveIndicator(tabs.find((tab) => tab.getAttribute("aria-selected") === "true"));
    window.addEventListener("resize", sync);
    document.fonts?.ready?.then(sync, () => {});
    window.requestAnimationFrame(sync);
  }

  /* Single-character shortcuts are toggleable, per WCAG 2.1.4. */
  const shortcutKey = "szmelc-shortcuts";
  let shortcutsOn = true;
  try {
    shortcutsOn = localStorage.getItem(shortcutKey) !== "off";
  } catch (e) {}

  function announce(message) {
    const region = document.querySelector("[data-live]");
    if (!region) return;
    region.textContent = "";
    window.requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  window.addEventListener("keydown", (event) => {
    if (!shortcutsOn) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target.isContentEditable) return;

    if (event.key === "t" || event.key === "T") {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark");
      announce(`theme: ${root.dataset.theme}`);
    }
  });

  /* ---------------- copy to clipboard ---------------- */
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const text = button.getAttribute("data-copy") || "";
    const original = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = button.dataset.copiedLabel || "Copied";
      announce(button.dataset.copiedLabel || "Copied");
    } catch (e) {
      // Clipboard can be unavailable on plain HTTP or embedded frames.
      button.textContent = button.dataset.copyFailedLabel || "Select and copy";
    }
    window.setTimeout(() => {
      button.textContent = original;
    }, 2000);
  });

  /* ---------------- program filters ---------------- */
  const filterBar = document.querySelector("[data-filters]");
  const programs = Array.from(document.querySelectorAll("[data-program]"));

  if (filterBar && programs.length) {
    filterBar.addEventListener("click", (event) => {
      const chip = event.target.closest("[data-filter]");
      if (!chip) return;
      const value = chip.getAttribute("data-filter");
      filterBar.querySelectorAll("[data-filter]").forEach((other) => {
        other.setAttribute("aria-pressed", String(other === chip));
      });
      let shown = 0;
      programs.forEach((program) => {
        const tags = (program.getAttribute("data-program") || "").split(" ");
        const match = value === "all" || tags.includes(value);
        program.hidden = !match;
        if (match) shown += 1;
      });
      if (filterStatus) {
        filterStatus.textContent = `${shown}`;
      }
      const empty = document.querySelector("[data-programs-empty]");
      if (empty) empty.hidden = shown !== 0;
      announce(`${shown}`);
    });
  }

  /* ---------------- live GitHub numbers ---------------- */
  const ghRepos = document.querySelector("[data-gh-repos]");
  const ghStars = document.querySelector("[data-gh-stars]");
  const ghLangs = document.querySelector("[data-gh-langs]");
  const statRepos = document.querySelector("[data-stat-repos]");
  const statStars = document.querySelector("[data-stat-stars]");
  const statActive = document.querySelector("[data-stat-active]");

  function fetchStats() {
    if (!window.fetch) return;
    const perPage = 100;
    const maxPages = 5;
    const headers = { Accept: "application/vnd.github+json" };

    const loadPage = (page) =>
      fetch(`https://api.github.com/orgs/Szmelc-INC/repos?type=public&per_page=${perPage}&page=${page}`, { headers })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))));

    (async () => {
      const repos = [];
      for (let page = 1; page <= maxPages; page++) {
        const batch = await loadPage(page);
        if (!Array.isArray(batch)) break;
        repos.push(...batch);
        if (batch.length < perPage) break;
      }
      if (!repos.length) return;

      const usable = repos.filter((repo) => !repo.archived && !repo.fork);
      const now = Date.now();
      const stars = usable.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
      const active = usable.filter((repo) => (now - Date.parse(repo.pushed_at)) / 864e5 <= 30).length;
      const langs = new Set(usable.map((repo) => repo.language).filter(Boolean)).size;
      if (ghRepos) ghRepos.textContent = String(usable.length);
      if (ghStars) ghStars.textContent = String(stars);
      if (ghLangs) ghLangs.textContent = String(langs);
      if (statRepos) statRepos.textContent = String(usable.length);
      if (statStars) statStars.textContent = String(stars);
      if (statActive) statActive.textContent = String(active);
    })().catch(() => {
      /* Static defaults stay in place when the API is rate-limited. */
    });
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(fetchStats, { timeout: 2500 });
  } else {
    window.setTimeout(fetchStats, 1200);
  }
})();
