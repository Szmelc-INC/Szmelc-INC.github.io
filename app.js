/* Szmelc.INC landing page — vanilla JS, no dependencies.
   Tabs with a moving ink block, direction-aware panel entrances, display
   settings (mode, palette, motion, keys), terminal tabs, copy buttons,
   a live GitHub fetch with built-in fallbacks, and the status-line clock. */
(() => {
  "use strict";

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const store = {
    get(k) { try { return localStorage.getItem(`szmelc-${k}`); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(`szmelc-${k}`, v); } catch (e) {} },
  };
  const settings = $("#settings");
  const L = settings ? settings.dataset : {};
  const reducedOS = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionOn = () => root.dataset.motion !== "off" && !reducedOS.matches;
  const coarse = window.matchMedia("(pointer: coarse)");

  /* ---------------- announcer + haptics ---------------- */
  const live = $("[data-live]");
  function announce(msg) {
    if (!live) return;
    live.textContent = "";
    requestAnimationFrame(() => { live.textContent = msg; });
  }
  function buzz(ms = 8) {
    if (coarse.matches && motionOn() && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  /* ---------------- tabs ---------------- */
  const tablist = $("[data-tabs]");
  const tabs = $$("[role='tab']", tablist || document.createElement("div"));
  const ink = $("[data-ink]");
  const ghost = $("[data-ghost]");
  const stage = $("#stage");
  const stMode = $("[data-st-mode]");
  const stPath = $("[data-st-path]");
  let current = null;

  const panelOf = (tab) => document.getElementById(tab.getAttribute("aria-controls"));

  // Stagger index for every reveal element, in document order per panel.
  $$("[role='tabpanel'][id^='panel-']").forEach((panel) => {
    $$("[data-r]", panel).forEach((el, i) => el.style.setProperty("--i", String(i)));
  });

  function place(el, tab) {
    if (!el || !tab) return;
    el.style.width = `${tab.offsetWidth}px`;
    el.style.transform = `translateX(${tab.offsetLeft}px)`;
  }

  function reveal(tab) {
    const wrap = tablist.parentElement;
    if (!wrap || wrap.scrollWidth <= wrap.clientWidth) return;
    const left = tab.offsetLeft - wrap.clientWidth / 2 + tab.offsetWidth / 2;
    wrap.scrollTo({ left, behavior: motionOn() ? "smooth" : "auto" });
  }

  function select(tab, { focus = false, push = true, animate = true } = {}) {
    if (!tab || tab === current) {
      if (tab && focus) tab.focus();
      return;
    }
    const from = current ? tabs.indexOf(current) : -1;
    const to = tabs.indexOf(tab);
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const p = panelOf(t);
      if (p) {
        p.hidden = !on;
        p.dataset.active = String(on);
        p.classList.remove("enter");
      }
    });
    const panel = panelOf(tab);
    if (panel) {
      panel.scrollTop = 0;
      if (animate && motionOn()) {
        const dx = from < 0 ? 0 : (to > from ? 16 : -16);
        stage.style.setProperty("--dx", `${dx}px`);
        void panel.offsetWidth; // restart the CSS animations
        panel.classList.add("enter");
        if (tab.dataset.key === "szmelc") scrambleAll(panel);
      }
    }
    current = tab;
    place(ink, tab);
    reveal(tab);
    const key = tab.dataset.key || "";
    const label = $(".tab-l", tab)?.textContent.trim() || key;
    if (stMode) stMode.textContent = label.toUpperCase();
    if (stPath) stPath.textContent = key;
    document.dispatchEvent(new CustomEvent("szmelc:tab", { detail: key }));
    if (focus) tab.focus();
    if (push) {
      try { history.replaceState(null, "", `#${tab.getAttribute("aria-controls")}`); } catch (e) {}
      announce(`${L.lTab || ""} ${label}`.trim());
      buzz();
    }
  }

  const tabFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return null;
    return tabs.find((t) => t.getAttribute("aria-controls") === id || t.dataset.key === id) || null;
  };

  if (tablist && tabs.length) {
    tablist.addEventListener("click", (e) => {
      const t = e.target.closest("[role='tab']");
      if (t) select(t);
    });
    tablist.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(current);
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); select(next, { focus: true }); }
    });
    // hover follower
    tablist.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[role='tab']");
      if (t) place(ghost, t);
    });
    tablist.addEventListener("pointerleave", () => place(ghost, current));

    const first = tabFromHash() || tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    select(first, { push: false, animate: true });
    place(ghost, first);

    // Ink must not slide in from 0 on first paint.
    if (ink) {
      ink.style.transition = "none";
      requestAnimationFrame(() => requestAnimationFrame(() => { ink.style.transition = ""; }));
    }
    const sync = () => { place(ink, current); place(ghost, current); };
    window.addEventListener("resize", sync, { passive: true });
    document.fonts?.ready.then(sync);
    window.addEventListener("hashchange", () => select(tabFromHash(), { push: false }));
  }

  // In-page links to a panel switch tabs instead of jumping.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tab-link]");
    if (!a) return;
    const id = (a.getAttribute("href") || "").slice(1);
    const t = tabs.find((x) => x.getAttribute("aria-controls") === id);
    if (t) { e.preventDefault(); select(t, { focus: false }); t.focus({ preventScroll: true }); }
  });

  // Carry the current section across the language switch.
  $("[data-lang-link]")?.addEventListener("click", (e) => {
    if (!current) return;
    e.currentTarget.href = e.currentTarget.href.split("#")[0] + `#${current.getAttribute("aria-controls")}`;
  });

  /* ---------------- hero scramble (terminal decode) ---------------- */
  const GLYPHS = "▓▒░█/\\<>_-=+*#$%&01";
  function scramble(el) {
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    const start = performance.now();
    const dur = 520;
    cancelAnimationFrame(el._raf);
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const fixed = Math.floor(final.length * p);
      let out = final.slice(0, fixed);
      for (let k = fixed; k < final.length; k++) {
        out += final[k] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(tick);
      else el.textContent = final;
    };
    el._raf = requestAnimationFrame(tick);
  }
  function scrambleAll(panel) {
    $$("[data-scramble]", panel).forEach((el, i) => setTimeout(() => scramble(el), 120 + i * 160));
  }

  /* ---------------- the eye: pupil follows the pointer, blinks now and then ---------------- */
  const eye = $("[data-eye]");
  if (eye) {
    const pupil = $("[data-pupil]", eye);
    const lid = $("[data-lid]", eye);
    let raf = 0, px = 0, py = 0;
    window.addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (raf || !motionOn() || eye.offsetParent === null) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = eye.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * 0.5);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 400);
        pupil.style.transform = `translate(${((dx / d) * 12 * k).toFixed(1)}px, ${((dy / d) * 6 * k).toFixed(1)}px)`;
      });
    }, { passive: true });
    const blink = () => {
      if (motionOn() && !document.hidden && eye.offsetParent !== null) {
        lid.classList.remove("blink"); void lid.getBBox(); lid.classList.add("blink");
      }
      setTimeout(blink, 3500 + Math.random() * 5000);
    };
    setTimeout(blink, 2500);
    eye.addEventListener("click", () => { lid.classList.remove("blink"); void lid.getBBox(); lid.classList.add("blink"); buzz(10); });
  }

  /* ---------------- display settings ---------------- */
  const PALETTES = ["szmelc", "mono", "blood", "amber", "matrix", "ice"];
  let keysOn = store.get("keys") !== "off";

  function paintSettings() {
    if (!settings) return;
    $$("input[name='mode']", settings).forEach((r) => { r.checked = r.value === root.dataset.theme; });
    $$("input[name='palette']", settings).forEach((r) => { r.checked = r.value === root.dataset.palette; });
    const m = $("[data-set-motion]", settings);
    if (m) m.checked = root.dataset.motion !== "off";
    const k = $("[data-set-keys]", settings);
    if (k) k.checked = keysOn;
  }
  function setMode(mode) {
    root.dataset.theme = mode;
    store.set("theme", mode);
    paintSettings();
    announce(`${L.lTheme || ""} ${mode === "dark" ? L.lDark : L.lLight}`.trim());
  }
  function setPalette(p) {
    if (!PALETTES.includes(p)) return;
    root.dataset.palette = p;
    store.set("palette", p);
    paintSettings();
    announce(`${L.lTheme || ""} ${p}`.trim());
  }

  if (settings) {
    paintSettings();
    settings.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "mode") setMode(t.value);
      else if (t.name === "palette") setPalette(t.value);
      else if (t.matches("[data-set-motion]")) {
        if (t.checked) delete root.dataset.motion; else root.dataset.motion = "off";
        store.set("motion", t.checked ? "on" : "off");
      } else if (t.matches("[data-set-keys]")) {
        keysOn = t.checked;
        store.set("keys", keysOn ? "on" : "off");
      }
      buzz(6);
    });
  }

  // Follow the OS scheme only until the visitor picks a mode.
  window.matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", (e) => {
    if (!store.get("theme")) { root.dataset.theme = e.matches ? "light" : "dark"; paintSettings(); }
  });

  /* ---------------- single-key shortcuts (toggleable, WCAG 2.1.4) ---------------- */
  window.addEventListener("keydown", (e) => {
    if (!keysOn || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    if (el.closest?.("input, textarea, select, [contenteditable='true']")) return;
    try { if (settings?.matches(":popover-open")) return; } catch (err) {}
    if (/^[1-7]$/.test(e.key) && tabs[Number(e.key) - 1]) {
      e.preventDefault();
      select(tabs[Number(e.key) - 1], { focus: true });
    } else if (e.key === "t" || e.key === "T") {
      setMode(root.dataset.theme === "dark" ? "light" : "dark");
    }
  });

  /* ---------------- program filters ---------------- */
  const filterBar = $("[data-filters]");
  const rows = $$("[data-program]");
  const empty = $("[data-programs-empty]");
  const fStatus = $("[data-filter-status]");

  $$("[data-count]").forEach((c) => {
    const f = c.dataset.count;
    c.textContent = String(f === "all" ? rows.length : rows.filter((r) => r.dataset.program.split(" ").includes(f)).length);
  });

  function applyFilter(f) {
    let shown = 0;
    rows.forEach((r) => {
      const on = f === "all" || r.dataset.program.split(" ").includes(f);
      r.hidden = !on;
      r.classList.remove("in");
      if (on) {
        r.style.setProperty("--j", String(shown++));
        if (motionOn()) { void r.offsetWidth; r.classList.add("in"); }
      }
    });
    $$("button[data-filter]", filterBar).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
    if (empty) empty.hidden = shown > 0;
    if (fStatus) fStatus.textContent = `${shown} ${fStatus.dataset.label || ""}`;
  }
  filterBar?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-filter]");
    if (b) { applyFilter(b.dataset.filter); buzz(6); }
  });
  $("[data-filter-clear]")?.addEventListener("click", () => applyFilter("all"));

  /* ---------------- terminal tabs ---------------- */
  const term = $("[data-term]");
  if (term) {
    const ttabs = $$(".term-tabs [role='tab']", term);
    const pick = (t, focus) => {
      ttabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        const pane = document.getElementById(x.getAttribute("aria-controls"));
        if (pane) {
          pane.hidden = !on;
          pane.classList.remove("typing");
          if (on && motionOn()) { void pane.offsetWidth; pane.classList.add("typing"); }
        }
      });
      if (focus) t.focus();
      buzz(6);
    };
    term.addEventListener("click", (e) => {
      const t = e.target.closest(".term-tabs [role='tab']");
      if (t) pick(t);
    });
    $(".term-tabs", term).addEventListener("keydown", (e) => {
      const i = ttabs.findIndex((x) => x.getAttribute("aria-selected") === "true");
      let n = null;
      if (e.key === "ArrowRight") n = ttabs[(i + 1) % ttabs.length];
      else if (e.key === "ArrowLeft") n = ttabs[(i - 1 + ttabs.length) % ttabs.length];
      if (n) { e.preventDefault(); pick(n, true); }
    });
  }

  /* ---------------- Discord widget: tabs + live data (invite API + widget.json, CORS-enabled) ---------------- */
  const dw = $("[data-dw]");
  if (dw) {
    const dtabs = $$(".dw-tabs [role='tab']", dw);
    const pickD = (t, focus) => {
      dtabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        const pane = document.getElementById(x.getAttribute("aria-controls"));
        if (pane) {
          pane.hidden = !on;
          pane.classList.remove("in");
          if (on && motionOn()) { void pane.offsetWidth; pane.classList.add("in"); }
        }
      });
      if (focus) t.focus();
      buzz(6);
    };
    $(".dw-tabs", dw).addEventListener("click", (e) => {
      const t = e.target.closest("[role='tab']");
      if (t) pickD(t);
    });
    $(".dw-tabs", dw).addEventListener("keydown", (e) => {
      const i = dtabs.findIndex((x) => x.getAttribute("aria-selected") === "true");
      const n = e.key === "ArrowRight" ? dtabs[(i + 1) % dtabs.length] : e.key === "ArrowLeft" ? dtabs[(i - 1 + dtabs.length) % dtabs.length] : null;
      if (n) { e.preventDefault(); pickD(n, true); }
    });

    const CDN = "https://cdn.discordapp.com";
    const EMOJI = { thinking: "🤔", cat: "🐱", scales: "⚖️", atom: "⚛️", skull: "💀", fire: "🔥", robot: "🤖", computer: "💻", brain: "🧠", eye: "👁️", heart: "❤️" };
    const setText = (sel, v) => { if (v != null && v !== "") $$(sel, dw).forEach((el) => { el.textContent = String(v); }); };
    const cdnImg = (el, url) => {
      if (!el || !url) return;
      const probe = new Image();
      probe.onload = () => { el.src = url; };
      probe.src = url;
    };
    let loaded = false;
    async function loadDiscord() {
      if (loaded) return;
      loaded = true;
      try {
        const [inv, wid] = await Promise.all([
          fetch("https://discord.com/api/v10/invites/M45WJhJgyc?with_counts=true").then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
          fetch("https://discord.com/api/guilds/940431029037072416/widget.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        const g = inv.guild || {};
        const prof = inv.profile || {};
        const id = g.id;
        setText("[data-dw-name]", g.name);
        setText("[data-dw-desc]", g.description);
        setText("[data-dw-members]", inv.approximate_member_count);
        setText("[data-dw-online]", wid?.presence_count ?? inv.approximate_presence_count);
        if (prof.tag) setText("[data-dw-tag]", prof.tag);
        // Static images only: no animated GIF banner or icon.
        if (id && g.icon) cdnImg($("[data-dw-icon]", dw), `${CDN}/icons/${id}/${g.icon}.webp?size=128`);
        if (id && g.banner) cdnImg($("[data-dw-banner]", dw), `${CDN}/banners/${id}/${g.banner}.webp?size=600`);
        if (id && prof.badge_hash) cdnImg($("[data-dw-badge]", dw), `${CDN}/clan-badges/${id}/${prof.badge_hash}.png?size=32`);
        if (Array.isArray(prof.traits) && prof.traits.length) {
          const ul = $("[data-dw-traits]", dw);
          ul.replaceChildren(...prof.traits.slice(0, 8).map((t) => {
            const li = document.createElement("li");
            const em = document.createElement("span");
            em.setAttribute("aria-hidden", "true");
            const n = t.emoji_name || "";
            em.textContent = /^[a-z0-9_]+$/.test(n) ? (EMOJI[n] || "◆") : (n || "◆");
            li.append(em, document.createTextNode(String(t.label || "").trim()));
            return li;
          }));
        }
        if (wid && Array.isArray(wid.members)) {
          const people = $("[data-dw-people]", dw);
          people.replaceChildren(...wid.members.slice(0, 60).map((m, j) => {
            const li = document.createElement("li");
            li.dataset.st = ["online", "idle", "dnd"].includes(m.status) ? m.status : "online";
            if (motionOn()) { li.classList.add("in"); li.style.setProperty("--j", String(j)); }
            const av = document.createElement("span");
            av.className = "av";
            const img = document.createElement("img");
            img.alt = ""; img.width = 24; img.height = 24; img.loading = "lazy";
            if (typeof m.avatar_url === "string" && m.avatar_url.startsWith(CDN + "/")) img.src = m.avatar_url;
            av.append(img);
            const nm = document.createElement("span");
            nm.textContent = String(m.username || "?");
            li.append(av, nm);
            return li;
          }));
        }
        if (wid && Array.isArray(wid.channels) && wid.channels.length) {
          const v = $("[data-dw-voice]", dw);
          v.replaceChildren(...[...wid.channels].sort((x, y) => x.position - y.position).map((ch) => {
            const li = document.createElement("li");
            li.textContent = String(ch.name || "");
            return li;
          }));
        }
        const src = $("[data-dw-src]", dw);
        if (src) { src.textContent = src.dataset.lLive; src.classList.add("on"); }
      } catch (e) { /* built-in data stays */ }
    }
    document.addEventListener("szmelc:tab", (e) => { if (e.detail === "discord") loadDiscord(); });
    if (current && current.dataset.key === "discord") loadDiscord();
  }

  /* ---------------- Sernik's Discord card: live presence via Lanyard when available ---------------- */
  const du = $("[data-du]");
  if (du) {
    let tried = false;
    const loadDu = async () => {
      if (tried) return;
      tried = true;
      try {
        const r = await fetch("https://api.lanyard.rest/v1/users/818166724641030193");
        const j = await r.json();
        if (!j || !j.success || !j.data) return;
        const d = j.data, u = d.discord_user || {};
        const st = ["online", "idle", "dnd", "offline"].includes(d.discord_status) ? d.discord_status : "offline";
        const dot = $("[data-du-st]", du), lbl = $("[data-du-status]", du);
        dot.dataset.st = st; dot.hidden = false;
        lbl.textContent = du.dataset["l" + st[0].toUpperCase() + st.slice(1)] || st; lbl.hidden = false;
        if (u.global_name) $("[data-du-name]", du).textContent = String(u.global_name);
        if (u.id && u.avatar) {
          const url = `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.webp?size=160`;
          const probe = new Image();
          probe.onload = () => { $("[data-du-avatar]", du).src = url; };
          probe.src = url;
        }
        const act = (d.activities || []).find((x) => x.type !== 4) || (d.activities || []).find((x) => x.type === 4);
        const actEl = $("[data-du-activity]", du);
        if (act) {
          actEl.textContent = act.type === 4 ? String(act.state || "") : `${act.name}${act.details ? " · " + act.details : ""}`;
          actEl.hidden = !actEl.textContent;
        }
      } catch (e) { /* static card stays */ }
    };
    document.addEventListener("szmelc:tab", (e) => { if (e.detail === "discord") loadDu(); });
    if (current && current.dataset.key === "discord") loadDu();
  }

  /* ---------------- copy ---------------- */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    return ok;
  }
  function flash(btn, labelEl) {
    const el = labelEl || btn;
    const orig = btn.dataset.label;
    btn.classList.add("done");
    el.textContent = btn.dataset.done;
    announce(btn.dataset.done);
    buzz(12);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.classList.remove("done"); el.textContent = orig; }, 2000);
  }
  document.addEventListener("click", async (e) => {
    const termBtn = e.target.closest("[data-copy-term]");
    if (termBtn) {
      const pane = $(".term pre:not([hidden])");
      const text = pane ? $$("[data-cmd]", pane).map((s) => s.textContent).join("\n") : "";
      if (text && (await copyText(text))) flash(termBtn);
      return;
    }
    const btn = e.target.closest("[data-copy]");
    if (btn && (await copyText(btn.dataset.copy))) flash(btn, $("em", btn));
  });

  /* ---------------- status-line clock ---------------- */
  const clock = $("[data-clock]");
  if (clock) {
    const lang = root.lang || "en";
    const fmt = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: "short" });
    const full = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
    const tick = () => {
      const d = new Date();
      clock.textContent = fmt.format(d);
      clock.dateTime = d.toISOString();
      clock.title = full.format(d);
    };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------------- GitHub stats (live, with built-in fallback) ---------------- */
  function countTo(el, value) {
    const from = parseInt(el.textContent, 10);
    if (!motionOn() || Number.isNaN(from) || from === value) { el.textContent = String(value); return; }
    const start = performance.now(), dur = 600;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(from + (value - from) * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function relTime(iso, lang) {
    const diff = (Date.parse(iso) - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" });
    const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [u, s] of units) if (Math.abs(diff) >= s) return rtf.format(Math.round(diff / s), u);
    return rtf.format(Math.round(diff), "second");
  }

  async function fetchStats() {
    if (!window.fetch) return;
    const headers = { Accept: "application/vnd.github+json" };
    const repos = [];
    for (let page = 1; page <= 5; page++) {
      const r = await fetch(`https://api.github.com/orgs/Szmelc-INC/repos?type=public&per_page=100&page=${page}`, { headers });
      if (!r.ok) throw new Error(String(r.status));
      const batch = await r.json();
      if (!Array.isArray(batch)) break;
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const usable = repos.filter((r) => !r.archived && !r.fork);
    if (!usable.length) return;
    const now = Date.now();
    const stats = {
      repos: usable.length,
      stars: usable.reduce((s, r) => s + (r.stargazers_count || 0), 0),
      active: usable.filter((r) => (now - Date.parse(r.pushed_at)) / 864e5 <= 30).length,
      langs: new Set(usable.map((r) => r.language).filter(Boolean)).size,
    };
    $$("[data-stat]").forEach((el) => {
      const v = stats[el.dataset.stat];
      if (typeof v === "number") countTo(el, v);
    });

    const lang = root.lang || "en";
    const top = [...usable].sort((a, b) => b.stargazers_count - a.stargazers_count || a.name.localeCompare(b.name)).slice(0, 5);
    const topEl = $("[data-gh-top]");
    if (topEl) {
      topEl.innerHTML = top.map((r) =>
        `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener noreferrer"><span>${esc(r.name)}</span><b>${r.stargazers_count}</b></a></li>`).join("");
    }

    const counts = {};
    usable.forEach((r) => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
    const langs = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
    const max = langs.length ? langs[0][1] : 1;
    const langEl = $("[data-gh-langs]");
    if (langEl) {
      langEl.innerHTML = langs.map(([n, c]) =>
        `<li><span>${esc(n)}</span><i style="--v:${(c / max).toFixed(3)}"></i><b>${c}</b></li>`).join("");
    }

    const recent = [...usable].sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at)).slice(0, 5);
    const recEl = $("[data-gh-recent]");
    if (recEl) {
      const abs = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
      recEl.innerHTML = recent.map((r) =>
        `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener noreferrer"><span>${esc(r.name)}</span><time datetime="${esc(r.pushed_at)}" title="${esc(abs.format(new Date(r.pushed_at)))}">${esc(relTime(r.pushed_at, lang))}</time></a></li>`).join("");
    }

    const src = $("[data-gh-src]");
    if (src) { src.textContent = src.dataset.lLive; src.classList.add("on"); }
  }

  const runStats = () => fetchStats().catch(() => { /* built-in numbers stay when rate-limited */ });
  if ("requestIdleCallback" in window) requestIdleCallback(runStats, { timeout: 2500 });
  else setTimeout(runStats, 1200);
})();
