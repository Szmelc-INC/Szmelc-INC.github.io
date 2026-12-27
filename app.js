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
  /* ---------------- sound: tiny synthesized cues, no files, off with the Sound toggle or "m" ---------------- */
  const sfx = (() => {
    let ctx = null, on = store.get("sound") !== "off", master = null;
    const ready = () => {
      if (!on) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx.state === "running" ? ctx : null;
    };
    const tone = ({ f = 880, f2 = 0, t = 0.06, type = "sine", vol = 0.03, delay = 0 }) => {
      const c = ready(); if (!c) return;
      const now = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, now);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + t);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t);
      o.connect(g).connect(master); o.start(now); o.stop(now + t + 0.03);
    };
    const noise = ({ t = 0.14, vol = 0.03, from = 400, to = 2400 }) => {
      const c = ready(); if (!c) return;
      const now = c.currentTime, len = Math.floor(c.sampleRate * t), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 2.5;
      bp.frequency.setValueAtTime(from, now); bp.frequency.exponentialRampToValueAtTime(to, now + t);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + t);
      src.connect(bp).connect(g).connect(master); src.start(now);
    };
    return {
      get on() { return on; },
      set(v) { on = v; store.set("sound", v ? "on" : "off"); if (v) { ready(); tone({ f: 990, t: 0.06, type: "triangle", vol: 0.025 }); } },
      tick: (i = 0) => { tone({ f: 520 + i * 70, t: 0.07, type: "triangle", vol: 0.03 }); tone({ f: 1560 + i * 210, t: 0.03, vol: 0.008, delay: 0.01 }); },
      click: () => tone({ f: 1800, f2: 1200, t: 0.025, type: "square", vol: 0.008 }),
      chime: () => { tone({ f: 1318.5, t: 0.22, vol: 0.016 }); tone({ f: 1975.5, t: 0.3, vol: 0.009, delay: 0.035 }); },
      ok: () => { tone({ f: 880, t: 0.07, type: "triangle", vol: 0.025 }); tone({ f: 1318.5, t: 0.11, type: "triangle", vol: 0.022, delay: 0.07 }); },
      whoosh: (dir = 1) => noise(dir > 0 ? { from: 500, to: 2600 } : { from: 2600, to: 500 }),
      toggle: (v) => tone({ f: v ? 990 : 560, f2: v ? 1320 : 420, t: 0.06, type: "triangle", vol: 0.022 }),
      note: (f) => { tone({ f, t: 0.9, vol: 0.03 }); tone({ f: f * 2, t: 0.5, type: "triangle", vol: 0.008, delay: 0.004 }); },
      fizzle: () => tone({ f: 330, f2: 110, t: 0.35, type: "sawtooth", vol: 0.012 }),
      fanfare: (notes) => notes.forEach((f, i) => { tone({ f, t: 0.7, vol: 0.026, delay: i * 0.11 }); tone({ f: f * 1.5, t: 0.6, type: "triangle", vol: 0.01, delay: i * 0.11 + 0.02 }); }),
      // A low, fundamental hum. level 0..1; it only sounds once audio is unlocked by a click.
      drone: (() => {
        let nodes = null;
        return (level) => {
          const c = ready();
          if (!c) { if (nodes) nodes.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); return; }
          if (!nodes) {
            const g = c.createGain(); g.gain.value = 0;
            const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 240; lp.Q.value = 0.7;
            const lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = 0.27; lfoG.gain.value = 0.35;
            const wob = c.createGain(); wob.gain.value = 1;
            lfo.connect(lfoG).connect(wob.gain);
            [[55, "sine", 1], [82.41, "sine", 0.55], [110.6, "triangle", 0.25], [54.6, "sine", 0.6]].forEach(([f, type, v]) => {
              const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f; og.gain.value = v;
              o.connect(og).connect(lp); o.start();
            });
            lp.connect(wob).connect(g).connect(master); lfo.start();
            nodes = { g, lp };
          }
          nodes.g.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.05, c.currentTime, 0.35);
          nodes.lp.frequency.setTargetAtTime(180 + level * 420, c.currentTime, 0.4);
        };
      })(),
    };
  })();

  function buzz(ms = 8, sound = "click") {
    if (coarse.matches && motionOn() && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
    if (sound && sfx[sound]) sfx[sound]();
  }

  /* ---------------- tabs ---------------- */
  const tablist = $("[data-tabs]");
  const tabs = $$("[role='tab']", tablist || document.createElement("div"));
  const ink = $("[data-ink]");
  const ghost = $("[data-ghost]");
  const stage = $("#stage");
  const stMode = $("[data-st-mode]");
  const sweep = document.createElement("div");
  sweep.className = "fx-sweep"; sweep.setAttribute("aria-hidden", "true");
  stage?.appendChild(sweep);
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
      buzz(8, null);
      sfx.tick(to);
      if (motionOn() && sweep) { sweep.classList.remove("go"); void sweep.offsetWidth; sweep.classList.add("go"); }
    }
  }

  const tabFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return null;
    const alias = { "panel-github": "panel-programs", github: "panel-programs" }[id] || id;   // old GitHub tab lives in Projects now
    return tabs.find((t) => t.getAttribute("aria-controls") === alias || t.dataset.key === alias) || null;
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

  /* ---------------- the eye: tesseract pupil, orbiting math seals, blinks ---------------- */
  const eye = $("[data-eye]");
  if (eye) {
    const SVGNS = "http://www.w3.org/2000/svg";
    const pupil = $("[data-pupil]", eye);
    const lid = $("[data-lid]", eye);
    const tessG = $("[data-tess]", eye);
    const sigG = $("[data-sigils]", eye);
    const tip = $("[data-sig-tip]", eye);
    let symbols = [];
    try { symbols = JSON.parse($("[data-symbols]", eye).textContent); } catch (e) {}

    // Tesseracts: 16 vertices of {-1,1}^4, 32 edges between vertices that differ in one coordinate.
    // Two of them, one inside the other: the small one is the pupil, the big one the iris.
    const V = [];
    for (let i = 0; i < 16; i++) V.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
    const E = [];
    for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const j = i ^ (1 << k); if (i < j) E.push([i, j, k]); }
    const makeTess = (g, scale, sa, sb, dir) => {
      const lines = E.map(([, , k]) => {
        const l = document.createElementNS(SVGNS, "line");
        l.setAttribute("class", k === 3 ? "tw" : "tx");
        g.appendChild(l);
        return l;
      });
      return (t) => {
        const a = dir * t * sa, b = dir * t * sb, c = 0.42;
        const ca = Math.cos(a), sA = Math.sin(a), cb = Math.cos(b), sB = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
        const P = V.map(([x, y, z, w]) => {
          [x, w] = [x * ca - w * sA, x * sA + w * ca];        // rotate in the XW plane
          [y, z] = [y * cb - z * sB, y * sB + z * cb];        // rotate in the YZ plane
          const k4 = 2.6 / (3.2 - w);                         // 4D -> 3D perspective
          x *= k4; y *= k4; z *= k4;
          [y, z] = [y * cc - z * sc, y * sc + z * cc];        // tilt for depth
          const k3 = 3.4 / (5 - z);                           // 3D -> 2D perspective
          return [x * k3 * scale, y * k3 * scale];
        });
        E.forEach(([i, j], n) => {
          const l = lines[n];
          l.setAttribute("x1", P[i][0].toFixed(2)); l.setAttribute("y1", P[i][1].toFixed(2));
          l.setAttribute("x2", P[j][0].toFixed(2)); l.setAttribute("y2", P[j][1].toFixed(2));
        });
      };
    };
    const tessPupil = makeTess(tessG, 7.5, 0.00055, 0.00031, 1);
    const tessIris = makeTess($("[data-tess2]", eye), 15, 0.00023, 0.00041, -1);
    const drawTess = (t) => { tessIris(t); tessPupil(t); };

    // Seals: one per symbol on a ring around the triangle; hover or focus stops the ring and explains.
    const R = 162, CX = 120, CY = 140;
    // No purple: teal, aqua, mint, green, lime, yellow, amber, orange, red, coral, rose, sky, cyan, blue, steel, gold, white.
    const SEAL_COLORS = ["#2fd4c4", "#7fffd4", "#9cf5b8", "#4ade80", "#bef264", "#fde047", "#fbbf24", "#fb923c", "#f87171", "#ff8f7a", "#fb7185", "#7dd3fc", "#22d3ee", "#60a5fa", "#94a3b8", "#e3c16f", "#f4f4f4"];
    // A minor pentatonic, low to high: every seal has its own note.
    const NOTES = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
    const YT = "https://www.youtube.com/watch?v=";
    const COMBOS = [
      { seq: ["∞", "0", "0", "0"], id: "QHc3LWZcHi0", title: "AlgoRytmy — Nieskończoność i zero" },
      { seq: ["Ψ", "∫", "Ψ"], id: "AzGHUTuEFW8", title: "AlgoRytmy — Fale Prawdopodobieństwa" },
      { seq: ["Σ", "λ", "Ψ"], id: "3vRO3TSjrxc", title: "AlgoRytmy — Superpozycja" },
      { seq: ["Σ", "∫", "∂", "∇"], id: "LoZFi-R0xvE", title: "AlgoRytmy — Matematyka" },
      { seq: ["Δ", "Δ"], id: "KgrNmv6FySA", title: "AlgoRytmy — Delta-V" },
    ];
    let seq = [], seqTimer = 0;
    const seals = symbols.map((sym, i) => {
      const g = document.createElementNS(SVGNS, "g");
      g.setAttribute("class", "sig");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${sym.s} ${sym.n}: ${sym.m}`);
      g.setAttribute("aria-describedby", "sig-tip");
      const hit = document.createElementNS(SVGNS, "rect");
      hit.setAttribute("x", "-17"); hit.setAttribute("y", "-17"); hit.setAttribute("width", "34"); hit.setAttribute("height", "34");
      hit.setAttribute("class", "sig-hit");
      const tx = document.createElementNS(SVGNS, "text");
      tx.setAttribute("class", "sig-t");
      tx.setAttribute("text-anchor", "middle");
      tx.setAttribute("dominant-baseline", "central");
      tx.textContent = sym.s;
      g.style.setProperty("--c", SEAL_COLORS[i % SEAL_COLORS.length]);
      g.append(hit, tx);
      sigG.appendChild(g);
      return { g, sym, base: (i / symbols.length) * Math.PI * 2 };
    });
    let ring = 0, paused = false, active = null;
    let clock = 0;
    const placeSeals = () => {
      seals.forEach((o, i) => {
        const ang = o.base + ring;
        const bob = o === active ? 0 : Math.sin(clock / 900 + i * 1.7) * 4;   // slow floating
        o.g.setAttribute("transform", `translate(${(CX + (R + bob) * Math.cos(ang)).toFixed(2)} ${(CY + (R + bob) * Math.sin(ang)).toFixed(2)})`);
      });
    };
    const showTip = (o) => {
      active = o; paused = true;
      seals.forEach((x) => x.g.classList.toggle("on", x === o));
      $("[data-t-s]", tip).textContent = o.sym.s;
      $("[data-t-n]", tip).textContent = o.sym.n;
      $("[data-t-m]", tip).textContent = o.sym.m;
      $("[data-t-u]", tip).textContent = o.sym.u;
      tip.hidden = false;
      const fr = eye.getBoundingClientRect(), sr = o.g.getBoundingClientRect();
      const cx = sr.left + sr.width / 2 - fr.left, cy = sr.top + sr.height / 2 - fr.top;
      const left = Math.max(0, Math.min(fr.width - tip.offsetWidth, cx - tip.offsetWidth / 2));
      const below = cy < fr.height / 2;
      tip.style.left = `${left}px`;
      tip.style.top = `${below ? cy + sr.height / 2 + 8 : cy - sr.height / 2 - 8 - tip.offsetHeight}px`;
      buzz(5, "chime");
    };
    const hideTip = (o) => {
      if (active !== o) return;
      active = null; paused = false; tip.hidden = true;
      o.g.classList.remove("on");
    };
    seals.forEach((o) => {
      o.g.addEventListener("pointerenter", () => showTip(o));
      o.g.addEventListener("pointerleave", () => hideTip(o));
      o.g.addEventListener("focus", () => showTip(o));
      o.g.addEventListener("blur", () => hideTip(o));
      o.g.addEventListener("click", () => cast(o));
      o.g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cast(o); } });
      o.g.addEventListener("keydown", (e) => { if (e.key === "Escape") { hideTip(o); o.g.blur(); } });
    });

    const lit = new Set();
    const clearLit = () => { lit.forEach((o) => o.g.classList.remove("lit")); lit.clear(); seq = []; };
    const isPrefix = (s) => COMBOS.some((c) => s.every((x, k) => c.seq[k] === x));
    const cast = (o) => {
      clearTimeout(seqTimer);
      const i = seals.indexOf(o);
      sfx.note(NOTES[i % NOTES.length]);
      buzz(10, null);
      seq.push(o.sym.s);
      if (!isPrefix(seq)) {                       // broken spell: fizzle, keep the last seal if it starts a new one
        sfx.fizzle();
        lit.forEach((x) => { if (x !== o) x.g.classList.remove("lit"); });
        [...lit].forEach((x) => { if (x !== o) lit.delete(x); });
        seq = isPrefix([o.sym.s]) ? [o.sym.s] : [];
      }
      o.g.classList.add("lit"); lit.add(o);
      if (!seq.length) { setTimeout(() => { if (!seq.length) { o.g.classList.remove("lit"); lit.delete(o); } }, 500); return; }
      const hit = COMBOS.find((c) => c.seq.length === seq.length && c.seq.every((x, k) => x === seq[k]));
      if (hit) {
        window.open(YT + hit.id, "_blank", "noopener");   // must run inside the click
        sfx.fanfare(hit.seq.map((s) => NOTES[symbols.findIndex((x) => x.s === s)] || 440));
        eye.classList.remove("cast"); void eye.offsetWidth; eye.classList.add("cast");
        const box = $("[data-cast]", eye);
        if (box) { box.textContent = "▶ " + hit.title; box.hidden = false; clearTimeout(box._t); box._t = setTimeout(() => { box.hidden = true; }, 4200); }
        announce(hit.title);
        setTimeout(clearLit, 1600);
        return;
      }
      seqTimer = setTimeout(clearLit, 6000);       // an unfinished spell fades after a while
    };

    // The drone: closer to the eye, and longer, means louder and brighter.
    let dwell = 0, prox = 0, ptrX = -1e4, ptrY = -1e4;
    window.addEventListener("pointermove", (e) => { ptrX = e.clientX; ptrY = e.clientY; }, { passive: true });
    document.addEventListener("pointerleave", () => { ptrX = ptrY = -1e4; });

    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const visible = eye.offsetParent !== null && !document.hidden;
      if (visible) {
        if (motionOn()) {
          if (!paused) ring += dt * (Math.PI * 2 / 120000);   // one turn per two minutes
          clock += dt;
          drawTess(now);
        }
        placeSeals();
        const r = eye.getBoundingClientRect();
        const d = Math.hypot(ptrX - (r.left + r.width / 2), ptrY - (r.top + r.height * 0.45));
        prox = Math.max(0, Math.min(1, 1 - d / (r.width * 0.62)));
        dwell = prox > 0.45 ? Math.min(1, dwell + dt / 6000) : Math.max(0, dwell - dt / 2500);
        sfx.drone(prox * prox * (0.35 + 0.65 * dwell));
        eye.style.setProperty("--power", (prox * (0.4 + 0.6 * dwell)).toFixed(3));
      } else {
        sfx.drone(0);
      }
      requestAnimationFrame(frame);
    };
    drawTess(2400);
    placeSeals();
    requestAnimationFrame(frame);

    let raf = 0, px = 0, py = 0;
    window.addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (raf || !motionOn() || eye.offsetParent === null) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = eye.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * 0.5);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 400);
        pupil.style.transform = `translate(${((dx / d) * 10 * k).toFixed(1)}px, ${((dy / d) * 4 * k).toFixed(1)}px)`;
      });
    }, { passive: true });
    const blink = () => {
      if (motionOn() && !document.hidden && eye.offsetParent !== null && !paused) {
        lid.classList.remove("blink"); void lid.getBBox(); lid.classList.add("blink");
      }
      setTimeout(blink, 4000 + Math.random() * 5000);
    };
    setTimeout(blink, 3000);
  }

  /* ---------------- visual fx: cursor spotlight, square ripples, carousel tilt ---------------- */
  if (stage) {
    let fxRaf = 0, mx = 0, my = 0;
    stage.addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (fxRaf) return;
      fxRaf = requestAnimationFrame(() => {
        fxRaf = 0;
        const r = stage.getBoundingClientRect();
        stage.style.setProperty("--mx", `${mx - r.left}px`);
        stage.style.setProperty("--my", `${my - r.top}px`);
        stage.classList.add("lit");
      });
    }, { passive: true });
    stage.addEventListener("pointerleave", () => stage.classList.remove("lit"));
  }
  document.addEventListener("pointerdown", (e) => {
    if (!motionOn()) return;
    const host = e.target.closest(".btn, .tab, .tool, .cb, .filters button, .pj, .term-tabs button, .dw-tabs button, .copy, .seg span, .invite-url, .du-chip");
    if (!host) return;
    const r = host.getBoundingClientRect(), rip = document.createElement("span");
    rip.className = "rip"; rip.setAttribute("aria-hidden", "true");
    rip.style.left = `${e.clientX - r.left}px`; rip.style.top = `${e.clientY - r.top}px`;
    host.appendChild(rip);
    rip.addEventListener("animationend", () => rip.remove(), { once: true });
  }, { passive: true });
  const carStage = $("[data-car-stage]");
  if (carStage) {
    carStage.addEventListener("pointermove", (e) => {
      if (!motionOn()) return;
      const r = carStage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      carStage.style.transform = `perspective(900px) rotateY(${(x * 4).toFixed(2)}deg) rotateX(${(-y * 3).toFixed(2)}deg)`;
    });
    carStage.addEventListener("pointerleave", () => { carStage.style.transform = ""; });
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
    const so = $("[data-set-sound]", settings);
    if (so) so.checked = sfx.on;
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
      } else if (t.matches("[data-set-sound]")) {
        sfx.set(t.checked);
        return;
      }
      buzz(6, null);
      sfx.toggle(t.checked !== false);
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
    if (/^[1-9]$/.test(e.key) && tabs[Number(e.key) - 1]) {
      e.preventDefault();
      select(tabs[Number(e.key) - 1], { focus: true });
    } else if (e.key === "m" || e.key === "M") {
      sfx.set(!sfx.on); paintSettings();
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

  /* index pages: 24 projects each (PAGE_SIZE in tools/build.py) */
  const PAGE = 24;
  const pg = $("[data-pg]");
  let page = 0;
  const shownRows = () => rows.filter((r) => !r.hidden);
  function setPage(n, force) {
    const list = shownRows(), pages = Math.max(1, Math.ceil(list.length / PAGE));
    const next = ((n % pages) + pages) % pages;
    if (next === page && !force) return;
    page = next;
    let j = 0;
    rows.forEach((r) => r.classList.remove("in"));
    list.forEach((r, i) => {
      const on = Math.floor(i / PAGE) === page;
      r.classList.toggle("off", !on);
      if (on) r.style.setProperty("--j", String(j++));
    });
    if (motionOn()) { void pg?.offsetWidth; list.forEach((r) => { if (!r.classList.contains("off")) r.classList.add("in"); }); }
    const box = $("[data-pjx]"); if (box) box.scrollTop = 0;
    if (!pg) return;
    const two = (v) => String(v).padStart(2, "0"), from = page * PAGE;
    $("[data-pg-range]", pg).textContent = list.length ? `${two(from + 1)}–${two(Math.min(from + PAGE, list.length))} / ${two(list.length)}` : "0";
    $$("button", pg).forEach((b) => { b.disabled = pages < 2; });
    $("[data-pg-dots]", pg).replaceChildren(...Array.from({ length: pages }, (_, i) => {
      const d = document.createElement("i"); if (i === page) d.className = "on"; return d;
    }));
  }
  if (pg) {
    $("[data-pg-prev]", pg).addEventListener("click", () => { setPage(page - 1); buzz(6); sfx.whoosh(-1); });
    $("[data-pg-next]", pg).addEventListener("click", () => { setPage(page + 1); buzz(6); sfx.whoosh(1); });
    setPage(0, true);
  }

  function applyFilter(f) {
    let shown = 0;
    rows.forEach((r) => {
      r.hidden = !(f === "all" || r.dataset.program.split(" ").includes(f));
      if (!r.hidden) shown++;
    });
    setPage(0, true);
    $$("button[data-filter]", filterBar).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
    if (empty) empty.hidden = shown > 0;
    if (fStatus) fStatus.textContent = `${shown} ${fStatus.dataset.label || ""}`;
    document.dispatchEvent(new CustomEvent("szmelc:filter", { detail: f }));
  }
  filterBar?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-filter]");
    if (b) { applyFilter(b.dataset.filter); buzz(6); }
  });
  $("[data-filter-clear]")?.addEventListener("click", () => applyFilter("all"));

  /* ---------------- terminal recordings (assets/casts/*.json, made by tools/recorder) ----------------
     {w, h, end, styles: [[fg, bg, attrs]], frames: [[ms, [[row, [[text, style]…]]…], scroll?]]}: line deltas with the
     colours the program really printed. fg/bg: null, 0-255 (ANSI) or "#rrggbb"; "bg"/"fg" mean the reversed defaults. */
  const castCss = (() => {
    const base = ["#1d2326", "#e0565b", "#5fc27e", "#d9b25f", "#5b9be0", "#b57bdc", "#3fb8b8", "#c7d0d3", "#66737a", "#ff7a7e", "#8be3a3", "#f2d08a", "#8bbcf5", "#d4a5f0", "#7fe3dc", "#f4f8f9"];
    const col = (c) => {
      if (c === "fg") return "var(--t-fg)"; if (c === "bg") return "var(--t-bg)";
      if (typeof c === "string") return c;
      if (c < 16) return base[c];
      if (c > 231) { const g = 8 + (c - 232) * 10; return `rgb(${g} ${g} ${g})`; }
      const v = (n) => (n ? 55 + n * 40 : 0), k = c - 16;
      return `rgb(${v((k / 36) | 0)} ${v(((k / 6) | 0) % 6)} ${v(k % 6)})`;
    };
    return ([f, b, at]) => (f != null ? `color:${col(f)};` : "") + (b != null ? `background:${col(b)};` : "") + (at & 1 ? "font-weight:700;" : "") + (at & 2 ? "opacity:.62;" : "")
      + (at & 8 ? "font-style:italic;" : "") + (at & 48 ? `text-decoration:${at & 32 ? "line-through" : "underline"};` : "");
  })();
  const castFiles = {};
  const loadCast = (m, base) => castFiles[m.cast] ||= fetch(`${base}assets/casts/${m.cast}.json?v=${m.v}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .catch((e) => { delete castFiles[m.cast]; throw e; });
  // Glyphs the font lacks come from another font and may be wider or narrower: those get a cell of their own.
  const glyphs = { font: "", ctx: null, w: {} };
  const offGrid = (ch) => {
    if (ch < "\u007f") return false;
    if (!(ch in glyphs.w)) {
      const one = glyphs.ctx.measureText("0").width;
      glyphs.w[ch] = Math.abs(glyphs.ctx.measureText(ch).width - one) > 1.5;
    }
    return glyphs.w[ch];
  };
  const castPlayer = (host) => {
    let timer = 0, rows = [], css = [];
    const paint = (row, runs) => {
      row.replaceChildren(...runs.map(([txt, k]) => {
        const s = document.createElement("span"); if (css[k]) s.style.cssText = css[k];
        const block = /^([▀▄█])\1*$/.exec(txt); // half blocks are pixels: paint them, font glyphs leave seams
        if (block) {
          const cs = s.style, f = cs.color || "var(--t-fg)", b = cs.backgroundColor || "transparent";
          s.style.cssText = `background:${block[1] === "█" ? f : `linear-gradient(${block[1] === "▀" ? `${f} 50%, ${b} 50%` : `${b} 50%, ${f} 50%`})`};`;
          s.textContent = " ".repeat(txt.length); return s;
        }
        let buf = "";
        for (const ch of txt) {
          if (!offGrid(ch)) { buf += ch; continue; }
          if (buf) { s.append(buf); buf = ""; }
          const g = document.createElement("i"); g.textContent = ch; if (/\p{Emoji_Presentation}/u.test(ch)) g.className = "w2"; s.append(g);
        }
        if (buf) s.append(buf);
        return s;
      }));
    };
    const apply = ([, ch, scroll]) => {
      if (scroll) { const top = rows.shift(); top.replaceChildren(); host.append(top); rows.push(top); }
      ch.forEach(([i, runs]) => paint(rows[i], runs));
    };
    return {
      stop: () => clearTimeout(timer),
      play(d, still) {
        clearTimeout(timer);
        if (!glyphs.font) {
          glyphs.font = getComputedStyle(host).fontFamily;
          glyphs.ctx = document.createElement("canvas").getContext("2d"); glyphs.ctx.font = `100px ${glyphs.font}`;
          root.style.setProperty("--chr", (glyphs.ctx.measureText("0").width / 100).toFixed(4)); // cell width of the visitor's font
        }
        css = d.styles.map(castCss);
        rows = Array.from({ length: d.h }, () => document.createElement("div")); host.replaceChildren(...rows);
        let k = 0; const t0 = performance.now();
        const tick = () => {
          const t = still ? Infinity : performance.now() - t0;
          while (k < d.frames.length && d.frames[k][0] <= t) apply(d.frames[k++]);
          if (k < d.frames.length) timer = setTimeout(tick, Math.max(16, d.frames[k][0] - (performance.now() - t0)));
        };
        tick();
      },
    };
  };

  /* ---------------- projects carousel ----------------
     Every project opens the same way: its CLI recording starts at once under the big title, which begins to fade
     after 1.75 s and is gone at 3.5 s. When the CLI demo ends the TUI demo plays in full, then the gallery: 3 s per
     image, then a swipe to the next. */
  const car = $("[data-car]");
  if (car) {
    let P = [];
    try { P = JSON.parse($("[data-projects]", car).textContent); } catch (e) {}
    const stage = $("[data-car-stage]", car), dotsEl = $("[data-car-dots]", car), prog = $("[data-car-prog]", car);
    const playBtn = $("[data-car-play]", car);
    const idxRows = $$("[data-pick]");
    const stars = {};
    const TITLE_MS = 1750, IMG_MS = 3000;
    const base = root.lang === "pl" ? "../" : "";
    let cur = -1, fi = 0, frames = [], timer = 0, playing = true, hold = false, titleTimer = 0, outTimer = 0;
    const visible = () => idxRows.filter((b) => !b.closest("li").hidden).map((b) => Number(b.dataset.pick));
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

    const iconEl = (p) => {
      if (p.icon) { const im = el("img", "pi"); im.src = `${base}assets/icons/${p.icon}`; im.alt = ""; return im; }
      const NS = "http://www.w3.org/2000/svg", v = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use");
      v.setAttribute("class", "pi"); v.setAttribute("aria-hidden", "true"); u.setAttribute("href", `#i-${p.slug}`); v.append(u); return v;
    };
    const titleEl = (p) => {
      const t = el("div", "car-title"), plate = el("div", "ct-plate"), ico = el("div", "ct-ico");
      const owner = (p.gh.split("github.com/")[1] || "Szmelc-INC").split("/")[0];
      plate.append(el("span", "fr-k", owner + " /"), el("b", "fr-n", p.name), el("p", "fr-l", p.line));
      ico.append(iconEl(p)); t.append(plate, ico);
      return t;
    };
    const setTitle = (on) => {
      clearTimeout(titleTimer);
      stage.classList.toggle("ttl-off", !on); // left early: do not linger over the next frame
      stage.classList.toggle("titled", on);
      if (on) titleTimer = setTimeout(() => stage.classList.remove("titled"), TITLE_MS);
    };
    const frameEl = (p, m) => {
      if (m.img) {
        const f = el("div", "fr fr-img" + (m.fit ? " fit" : ""));
        const im = el("img"); im.alt = m.alt || p.name; im.decoding = "async"; im.dataset.src = m.img;
        f.append(im);
        return f;
      }
      if (m.cast) { const f = el("div", "fr fr-cast"); f.append(el("div", "cast")); return f; }
      return el("div", "fr");
    };
    const durationOf = (f) => f.m.img ? f.roll || IMG_MS : Math.max(f.intro ? 4200 : 0, (f.m.end || 2000) + 1300);
    const playCast = (f) => {
      f.player ||= castPlayer(f.el.firstChild);
      loadCast(f.m, base).then((d) => { if (frames[fi] === f) { f.player.play(d, !motionOn()); schedule(); } })
        .catch(() => { if (frames[fi] === f && playing && motionOn()) timer = setTimeout(() => showFrame(fi + 1), 2500); });
    };

    // Images fill the width; a taller one pans from top to bottom while it is on.
    const rollImage = (f) => {
      const im = $("img", f.el);
      if (!im || !f.el.classList.contains("on")) return;
      f.anim?.cancel(); f.roll = 0;
      if (!f.m.fit) {
        const over = im.offsetHeight - f.el.clientHeight;
        im.classList.toggle("short", over <= 0);
        if (over > 8 && motionOn()) {
          f.roll = Math.min(5000, IMG_MS + over * 3);
          f.anim = im.animate([{ transform: "translateY(0)" }, { transform: "translateY(0)", offset: 0.2 }, { transform: `translateY(${-over}px)`, offset: 0.9 }, { transform: `translateY(${-over}px)` }],
            { duration: f.roll, easing: "linear", fill: "forwards" });
        }
      }
      if (frames[fi] === f) schedule();
    };
    // how: "swipe" (default), "fade" (title card gives way to the gallery) or "cut"
    const showFrame = (k, how = "swipe") => {
      clearTimeout(timer); clearTimeout(outTimer);
      frames.forEach((f) => f.player?.stop());
      if (!frames.length) return;
      const old = frames[fi];
      const back = k < fi;
      fi = (k + frames.length) % frames.length;
      const f = frames[fi];
      if (old?.m.cast && f !== old && how === "swipe") how = "fade";
      if (old === f || !motionOn()) how = "cut";
      frames.forEach((x) => { x.el.classList.remove("on", "out", "t-fade", "t-swipe"); x.el.setAttribute("aria-hidden", String(x !== f)); });
      stage.style.setProperty("--sw", back ? "-1" : "1");
      void stage.offsetWidth;
      f.el.classList.add("on");
      if (how !== "cut") {
        f.el.classList.add("t-" + how); old.el.classList.add("out", "t-" + how);
        outTimer = setTimeout(() => old.el.classList.remove("out", "t-" + how), 850);
      }
      setTitle(!!f.intro);
      const im = $("img", f.el);
      if (im) {
        if (!im.src) im.src = im.dataset.src;
        const prep = () => rollImage(f);
        if (im.complete && im.naturalWidth) prep(); else im.onload = prep;
      }
      $("[data-car-kind]", car).replaceChildren(...(f.m.cast ? [el("b", "", f.m.cast.slice(-3).toUpperCase()), ` $ ${f.m.title}`] : [el("b", "", "IMG"), ` ${f.m.alt || ""}`]));
      $$("button", dotsEl).forEach((d, n) => d.setAttribute("aria-current", String(n === fi)));
      // preload what comes next
      const nx = frames[(fi + 1) % frames.length]; if (nx.m.cast) loadCast(nx.m, base).catch(() => {}); const nim = nx && $("img", nx.el); if (nim && !nim.src) nim.src = nim.dataset.src;
      if (f.m.cast) playCast(f); else schedule();
    };
    const schedule = () => {
      clearTimeout(timer);
      prog.style.transition = "none"; prog.style.transform = "scaleX(0)";
      if (!playing || hold || !motionOn() || car.offsetParent === null) return;
      const d = durationOf(frames[fi]);
      void prog.offsetWidth;
      prog.style.transition = `transform ${d}ms linear`; prog.style.transform = "scaleX(1)";
      timer = setTimeout(() => {
        if (fi + 1 < frames.length) showFrame(fi + 1);
        else step(1, true);
      }, d);
    };

    const pageOf = (i) => Math.max(0, Math.floor(visible().indexOf(i) / PAGE));
    const go = (i, dir = 1, auto = false) => {
      if (!P[i]) return;
      // The index follows the carousel, unless the visitor is browsing another page of it.
      const follow = !auto || cur < 0 || page === pageOf(cur);
      cur = i;
      if (follow) setPage(pageOf(i));
      const p = P[i];
      $("[data-car-name]", car).textContent = p.name;
      $("[data-car-ico]", car).replaceChildren(iconEl(p));
      const desc = $("[data-car-desc]", car); desc.textContent = p.desc; desc.title = p.desc;
      $("[data-car-line]", car).textContent = p.line;
      const vis = visible(), pos = vis.indexOf(i);
      $("[data-car-ix]", car).textContent = `${String((pos < 0 ? i : pos) + 1).padStart(2, "0")} / ${String(vis.length || P.length).padStart(2, "0")}`;
      $("[data-car-tags]", car).replaceChildren(...p.tags.map((t) => el("li", "", t)));
      const gh = $("[data-car-gh]", car); gh.href = p.gh;
      const site = $("[data-car-site]", car); if (p.site) { site.href = p.site; site.hidden = false; } else site.hidden = true;
      const repo = p.gh.split("/").pop(), st = $("[data-car-stars]", car);
      if (stars[repo] > 0) { st.textContent = `★ ${stars[repo]}`; st.hidden = false; } else st.hidden = true;
      idxRows.forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.pick) === i)));
      const plan = [...p.media.filter((m) => m.cast), ...p.media.filter((m) => m.img)].map((m, n) => ({ m, intro: n === 0 }));
      frames.forEach((f) => f.player?.stop());
      frames = plan.map((f) => ({ ...f, el: frameEl(p, f.m) }));
      stage.replaceChildren(...frames.map((f) => f.el), titleEl(p));
      fi = 0;
      dotsEl.replaceChildren(...frames.map((f, n) => {
        const d = el("button"); d.type = "button"; d.setAttribute("aria-label", `${n + 1} / ${frames.length}`);
        d.addEventListener("click", () => { showFrame(n); buzz(5); });
        return d;
      }));
      car.classList.remove("swap-l", "swap-r"); void car.offsetWidth;
      if (motionOn()) car.classList.add(dir < 0 ? "swap-l" : "swap-r");
      showFrame(0, "cut");
    };
    const step = (dir, auto = false) => {
      const vis = visible(); if (!vis.length) return;
      const pos = vis.indexOf(cur);
      go(vis[((pos < 0 ? -1 : pos) + dir + vis.length) % vis.length], dir, auto);
      if (!auto) buzz(6, null), sfx.whoosh(dir);
    };
    const random = () => {
      const vis = visible().filter((i) => i !== cur); if (!vis.length) return;
      go(vis[(Math.random() * vis.length) | 0], 1); buzz(8, null); sfx.whoosh(1); sfx.tick(3);
    };
    const setPlaying = (on) => {
      playing = on;
      playBtn.setAttribute("aria-pressed", String(on));
      playBtn.textContent = on ? "❚❚" : "▶";
      playBtn.setAttribute("aria-label", on ? car.dataset.lPause : car.dataset.lPlay);
      schedule();
    };

    $("[data-car-prev]", car).addEventListener("click", () => step(-1));
    $("[data-car-next]", car).addEventListener("click", () => step(1));
    $("[data-car-rand]", car).addEventListener("click", random);
    playBtn.addEventListener("click", () => setPlaying(!playing));
    idxRows.forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.pick);
      go(i, i < cur ? -1 : 1);
      buzz(6);
      if (window.matchMedia("(max-width: 56rem)").matches) car.scrollIntoView({ block: "start", behavior: motionOn() ? "smooth" : "auto" });
    }));
    car.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    });
    // Keyboard focus inside holds the show; a mouse click on a button does not.
    car.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { hold = true; schedule(); } });
    car.addEventListener("focusout", (e) => { if (!car.contains(e.relatedTarget)) { hold = false; schedule(); } });
    let sx = null;
    stage.addEventListener("pointerdown", (e) => { sx = e.clientX; });
    stage.addEventListener("pointerup", (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
      else showFrame(fi + 1);
    });
    document.addEventListener("szmelc:filter", () => {
      const vis = visible();
      if (vis.length && !vis.includes(cur)) go(vis[0]);
      else if (cur >= 0) go(cur);
    });
    document.addEventListener("szmelc:repos", (e) => {
      (e.detail || []).forEach((r) => { stars[r.name] = r.stargazers_count; });
      if (cur >= 0) {
        const repo = P[cur].gh.split("/").pop(), st = $("[data-car-stars]", car);
        if (stars[repo] > 0) { st.textContent = `★ ${stars[repo]}`; st.hidden = false; }
      }
    });
    document.addEventListener("szmelc:tab", (e) => { if (e.detail === "projects") { fit(); showFrame(fi, "cut"); } else { clearTimeout(timer); frames.forEach((f) => f.player?.stop()); } });
    document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else schedule(); });

    // Desktop: the stage is always 16:9, so its width follows from the height that is left in the panel.
    const panel = car.closest(".panel"), body = $(".car-body", car), wide = window.matchMedia("(min-width: 56.01rem)");
    const fit = () => {
      if (!wide.matches) { panel.style.removeProperty("--car-w"); return; }
      if (!panel.clientHeight) return;
      const cs = getComputedStyle(panel), n = (k) => parseFloat(cs[k]) || 0, rem = parseFloat(getComputedStyle(root).fontSize);
      const W = panel.clientWidth - n("paddingLeft") - n("paddingRight"), gap = n("columnGap");
      const H = panel.clientHeight - n("paddingTop") - n("paddingBottom") - $(".phead", panel).offsetHeight - n("rowGap");
      const cap = Math.min(W * 0.72, W - gap - Math.max(20 * rem, Math.min(28 * rem, W * 0.36)));
      let w = cap;
      body.style.flex = "none";
      for (let k = 0; k < 2; k++) { // the description takes 3 lines on a narrow card, so measure again
        panel.style.setProperty("--car-w", `${w}px`);
        w = Math.max(26 * rem, Math.min(cap, w, ((H - (body.offsetHeight + $(".car-rail", car).offsetHeight + 4)) * 16) / 9));
      }
      body.style.flex = "";
      panel.style.setProperty("--car-w", `${Math.floor(w)}px`);
      panel.classList.toggle("tight", W - gap - w < 31 * rem); // GitHub box: header and numbers on separate rows
    };
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(panel);
    document.fonts?.ready.then(fit);
    if (P.length) go(0, 1, true);
    fit();
  }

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

  /* ---------------- Sernik: profile / GitHub stats switch and visualizations ---------------- */
  const snPanel = $("#panel-sernik");
  const snStats = $("[data-sn-stats]");
  if (snPanel && snStats) {
    let G = null;
    try { G = JSON.parse($("[data-ghstats]", snStats).textContent); } catch (e) {}
    const SVGNS = "http://www.w3.org/2000/svg";
    const lang = root.lang || "en";
    const nf = new Intl.NumberFormat(lang);
    const df = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" });
    const mk = (tag, attrs = {}) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
    let drawn = false;
    const draw = () => {
      if (drawn || !G) return;
      drawn = true;
      const tl = $("[data-sn-tiles]", snStats);
      const vals = { total: G.total, commits: G.commits, prs: G.prs, issues: G.issues, repos: G.contributedRepos, streak: G.currentStreak, longest: G.longestStreak, best: G.bestDay.count, followers: G.followers, stars: G.stars };
      $$("[data-k]", tl).forEach((el, i) => {
        const v = vals[el.dataset.k] ?? 0;
        if (!motionOn()) { el.textContent = nf.format(v); return; }
        const t0 = performance.now() + i * 60, dur = 900;
        const step = (now) => { const p = Math.max(0, Math.min(1, (now - t0) / dur)); el.textContent = nf.format(Math.round(v * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
      $("[data-sn-since]", snStats).textContent = `· ${tl.dataset.lSince} ${G.since} · ${tl.dataset.lSnapshot} ${G.generated}`;
      $("[data-sn-total]", snStats).textContent = `· ${nf.format(G.total)}`;

      // contribution calendar: weeks as columns, Monday on top
      const days = G.days.map(([d, c]) => ({ d, c }));
      const first = new Date(days[0].d + "T00:00:00");
      const offset = (first.getDay() + 6) % 7;
      const cells = Array(offset).fill(null).concat(days);
      const weeks = Math.ceil(cells.length / 7), S = 11, GAP = 2;
      const nz = days.map((x) => x.c).filter(Boolean).sort((a, b) => a - b);
      const q = (p) => nz.length ? nz[Math.min(nz.length - 1, Math.floor(p * nz.length))] : 1;
      const cuts = [q(0.25), q(0.5), q(0.75), q(0.93)];
      const level = (c) => c === 0 ? 0 : 1 + cuts.filter((x) => c > x).length;
      const svg = mk("svg", { viewBox: `0 0 ${weeks * (S + GAP)} ${7 * (S + GAP)}`, class: "heat", role: "img" });
      cells.forEach((x, i) => {
        if (!x) return;
        const w = Math.floor(i / 7), dday = i % 7;
        const r = mk("rect", { x: w * (S + GAP), y: dday * (S + GAP), width: S, height: S, class: "l" + level(x.c) });
        r.style.setProperty("--d", `${w * 12}ms`);
        r.dataset.d = x.d; r.dataset.c = x.c;
        svg.appendChild(r);
      });
      const heat = $("[data-sn-heat]", snStats); heat.appendChild(svg);
      const tip = $("[data-sn-tip]", snStats);
      svg.addEventListener("pointerover", (e) => {
        const r = e.target.closest("rect"); if (!r) return;
        tip.textContent = `${nf.format(+r.dataset.c)} ${snStats.dataset.lContrib} ${df.format(new Date(r.dataset.d + "T00:00:00"))}`;
        tip.hidden = false;
        const fr = heat.getBoundingClientRect(), rr = r.getBoundingClientRect();
        tip.style.left = `${Math.max(0, Math.min(fr.width - tip.offsetWidth, rr.left - fr.left - tip.offsetWidth / 2))}px`;
        tip.style.top = `${rr.top - fr.top - tip.offsetHeight - 6}px`;
      });
      svg.addEventListener("pointerleave", () => { tip.hidden = true; });

      // weekly rhythm: a stepped waveform with a hatched fill
      const wk = []; for (let i = 0; i < cells.length; i += 7) wk.push(cells.slice(i, i + 7).reduce((s, x) => s + (x ? x.c : 0), 0));
      const W = 300, H = 90, mx = Math.max(...wk, 1), bw = W / wk.length;
      let dpath = `M0 ${H}`;
      wk.forEach((v, i) => { const y = H - (v / mx) * (H - 6); dpath += ` L${(i * bw).toFixed(1)} ${y.toFixed(1)} L${((i + 1) * bw).toFixed(1)} ${y.toFixed(1)}`; });
      const wsvg = mk("svg", { viewBox: `0 0 ${W} ${H}`, class: "wave", preserveAspectRatio: "none" });
      const defs = mk("defs"); const pat = mk("pattern", { id: "hatch", width: 4, height: 4, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
      pat.appendChild(mk("line", { x1: 0, y1: 0, x2: 0, y2: 4, class: "hatch" })); defs.appendChild(pat); wsvg.appendChild(defs);
      wsvg.appendChild(mk("path", { d: dpath + ` L${W} ${H} Z`, class: "wave-fill" }));
      wsvg.appendChild(mk("path", { d: dpath.replace(/^M0 \d+ L/, "M"), class: "wave-line" }));
      const lastY = H - (wk[wk.length - 1] / mx) * (H - 6);
      wsvg.appendChild(mk("rect", { x: W - 5, y: lastY - 2.5, width: 5, height: 5, class: "wave-dot" }));
      $("[data-sn-wave]", snStats).appendChild(wsvg);

      // weekday bars
      const names = snStats.dataset.lDays.split(","), wmx = Math.max(...G.weekday, 1);
      $("[data-sn-wd]", snStats).replaceChildren(...G.weekday.map((v, i) => {
        const col = document.createElement("div"); col.className = "wd";
        const bar = document.createElement("i"); bar.style.setProperty("--v", (v / wmx).toFixed(3)); bar.style.setProperty("--d", `${i * 60}ms`); bar.title = nf.format(v);
        const lab = document.createElement("span"); lab.textContent = names[i] || "";
        const num = document.createElement("b"); num.textContent = nf.format(v);
        col.append(num, bar, lab); return col;
      }));

      // languages: one stacked bar plus a legend
      const tot = G.langs.reduce((s, [, n]) => s + n, 0) || 1;
      const COLORS = ["#2fd4c4", "#7fffd4", "#fbbf24", "#60a5fa", "#f87171", "#9cf5b8", "#e3c16f", "#94a3b8"];
      const stack = document.createElement("div"); stack.className = "lang-stack";
      const legend = document.createElement("ul"); legend.className = "lang-legend";
      G.langs.forEach(([n, c], i) => {
        const seg = document.createElement("i"); seg.style.flex = String(c); seg.style.background = COLORS[i % COLORS.length]; seg.title = `${n}: ${c}`; stack.appendChild(seg);
        const li = document.createElement("li"); const sw = document.createElement("i"); sw.style.background = COLORS[i % COLORS.length];
        li.append(sw, document.createTextNode(`${n} `)); const b = document.createElement("b"); b.textContent = `${Math.round((c / tot) * 100)}%`; li.append(b); legend.appendChild(li);
      });
      $("[data-sn-langs]", snStats).replaceChildren(stack, legend);
    };
    const sw = $("[data-sn-switch]", snPanel);
    const setView = (v) => {
      const stats = v === "stats";
      snPanel.classList.toggle("show-stats", stats);
      snStats.hidden = !stats;
      $$("button", sw).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
      if (stats) { draw(); if (motionOn()) { snStats.classList.remove("enter"); void snStats.offsetWidth; snStats.classList.add("enter"); } }
    };
    sw.addEventListener("click", (e) => { const b = e.target.closest("button[data-view]"); if (b) { setView(b.dataset.view); buzz(6, null); sfx.toggle(b.dataset.view === "stats"); } });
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

  /* ---------------- Support tab: counter, channels, goals from src/donate.json ---------------- */
  const dn = $("#panel-donate");
  if (dn) {
    let D = null;
    try { D = JSON.parse($("[data-donate]", dn).textContent); } catch (e) {}
    if (D) {
      const lang = root.lang || "en";
      const money = new Intl.NumberFormat(lang, { style: "currency", currency: D.currency || "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
      const parts = money.formatToParts(0);
      $("[data-dn-cur]", dn).textContent = (parts.find((p) => p.type === "currency") || { value: "$" }).value;
      const raisedEl = $("[data-dn-raised]", dn);
      raisedEl.textContent = new Intl.NumberFormat(lang).format(D.raised || 0);
      $("[data-dn-updated]", dn).textContent = D.updated ? ` · ${D.updated}` : "";
      $$("[data-way]", dn).forEach((li) => {
        const k = li.dataset.way;
        if (k === "bank") {
          const b = D.bank || {}, dl = $("[data-bank]", li);
          if (b.iban) {
            const rows = [["holder", b.holder], ["iban", b.iban], ["swift", b.swift], ["title", b.title]].filter(([, v]) => v);
            dl.replaceChildren(...rows.flatMap(([key, v]) => {
              const dt = document.createElement("dt"); dt.textContent = dl.dataset["l" + key[0].toUpperCase() + key.slice(1)] || key;
              const dd = document.createElement("dd");
              const btn = document.createElement("button"); btn.type = "button"; btn.dataset.copy = v; btn.dataset.label = v; btn.dataset.done = dl.dataset.lDone;
              const em = document.createElement("em"); em.textContent = v; btn.append(em); dd.append(btn);
              return [dt, dd];
            }));
            dl.hidden = false; $("[data-way-soon]", li).hidden = true; li.classList.add("ready");
          }
          return;
        }
        const url = (D.links || {})[k];
        if (url && /^https:\/\//.test(url)) {
          const a = $("[data-way-link]", li); a.href = url; a.hidden = false;
          $("[data-way-soon]", li).hidden = true; li.classList.add("ready");
        }
      });
      const gl = $("[data-dn-goals]", dn);
      (D.goals || []).forEach((g) => {
        const li = $(`[data-goal="${g.id}"]`, gl); if (!li) return;
        const pct = g.target ? Math.min(100, (g.raised / g.target) * 100) : 0;
        li.style.setProperty("--p", `${pct}%`);
        $(".gv", li).textContent = `${money.format(g.raised || 0)} ${gl.dataset.lOf} ${money.format(g.target)}${g.monthly ? " " + gl.dataset.lMonth : ""} · ${Math.round(pct)}%`;
      });
      const pulse = () => { if (motionOn()) { dn.classList.remove("count"); void dn.offsetWidth; dn.classList.add("count"); } };
      document.addEventListener("szmelc:tab", (e) => { if (e.detail === "donate") pulse(); });
    }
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
    buzz(12, "ok");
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
    document.dispatchEvent(new CustomEvent("szmelc:repos", { detail: repos }));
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
