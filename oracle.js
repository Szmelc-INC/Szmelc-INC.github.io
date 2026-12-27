/* Szmelc.INC — the Oracle: the eye in the triangle, its symbols on two counter-rotating rings, and the hum.
   Rings and symbols are a spring system: symbols arrive from outside the view and settle into orbit. Hovering one builds a
   drone for 60 s; the deeper it goes, the more the orbits come apart, until the view opens into hyperbolic space
   (WebGL2: a {p,q} tiling of the Poincaré disk whose tiles are windows into a raymarched pseudo-Kleinian crystal). */
(() => {
  "use strict";
  if (document.documentElement.dataset.away) return;   // the language redirect is under way
  const S = window.szmelc; if (!S) return;
  const { $, $$, root, store, sfx, buzz, motionOn, announce } = S;
  const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
  const mk = (t, at = {}, p) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); p?.append(e); return e; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------------- tesseracts: 16 vertices of {-1,1}^4, 32 edges ---------------- */
  const V = Array.from({ length: 16 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const E = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const j = i ^ (1 << k); if (i < j) E.push([i, j, k]); }
  const makeTess = (g, scale, sa, sb, dir) => {
    const lines = E.map(([, , k]) => mk("line", { class: k === 3 ? "tw" : "tx" }, g));
    return (t, zoom = 1) => {
      const a = dir * t * sa, b = dir * t * sb, c = 0.42, m = scale * zoom;
      const ca = Math.cos(a), sA = Math.sin(a), cb = Math.cos(b), sB = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      const P = V.map(([x, y, z, w]) => {
        [x, w] = [x * ca - w * sA, x * sA + w * ca];
        [y, z] = [y * cb - z * sB, y * sB + z * cb];
        const k4 = 2.6 / (3.2 - w); x *= k4; y *= k4; z *= k4;
        [y, z] = [y * cc - z * sc, y * sc + z * cc];
        const k3 = 3.4 / (5 - z);
        return [x * k3 * m, y * k3 * m];
      });
      E.forEach(([i, j], n) => { const l = lines[n]; l.setAttribute("x1", P[i][0].toFixed(2)); l.setAttribute("y1", P[i][1].toFixed(2)); l.setAttribute("x2", P[j][0].toFixed(2)); l.setAttribute("y2", P[j][1].toFixed(2)); });
    };
  };

  /* ---------------- the quiet eye on the first tab ---------------- */
  const portal = $(".portal");
  if (portal) {
    const a = makeTess($("[data-tess]", portal), 7.5, 0.00055, 0.00031, 1), b = makeTess($("[data-tess2]", portal), 15, 0.00023, 0.00041, -1);
    a(2400); b(2400);
    const spin = (t) => { if (portal.offsetParent && !document.hidden && motionOn()) { a(t); b(t); } requestAnimationFrame(spin); };
    requestAnimationFrame(spin);
  }

  const panel = $("[data-oracle]"), eye = panel && $("[data-eye]", panel);
  if (!eye) return;
  const D = panel.dataset, lines = (k) => (D[k] || "").split("|"), pickLine = (k) => { const l = lines(k); return l[(Math.random() * l.length) | 0]; };
  let symbols = []; try { symbols = JSON.parse($("[data-symbols]", eye).textContent); } catch (e) {}
  const svg = $("svg", eye), core = $("[data-core]", eye), pupil = $("[data-pupil]", eye), lid = $("[data-lid]", eye), sigG = $("[data-sigils]", eye), trailG = $("[data-trails]", eye), relicG = $("[data-relics]", eye);
  const tessPupil = makeTess($("[data-tess]", eye), 7.5, 0.00055, 0.00031, 1), tessIris = makeTess($("[data-tess2]", eye), 15, 0.00023, 0.00041, -1);
  const CX = 120, CY = 140, RAD = [152, 200], SPIN = [TAU / 95000, -TAU / 140000];
  // No purple: teal, aqua, mint, green, lime, yellow, amber, orange, red, coral, rose, sky, cyan, blue, steel, gold, white.
  const COLORS = ["#2fd4c4", "#7fffd4", "#9cf5b8", "#4ade80", "#bef264", "#fde047", "#fbbf24", "#fb923c", "#f87171", "#ff8f7a", "#fb7185", "#7dd3fc", "#22d3ee", "#60a5fa", "#94a3b8", "#e3c16f", "#f4f4f4"];
  const NOTES = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
  const YT = "https://www.youtube.com/watch?v=";
  const COMBOS = [
    { seq: ["∞", "0", "0", "0"], id: "QHc3LWZcHi0", title: "AlgoRytmy — Nieskończoność i zero" },
    { seq: ["Ψ", "∫", "Ψ"], id: "AzGHUTuEFW8", title: "AlgoRytmy — Fale Prawdopodobieństwa" },
    { seq: ["Σ", "λ", "Ψ"], id: "3vRO3TSjrxc", title: "AlgoRytmy — Superpozycja" },
    { seq: ["Σ", "∫", "∂", "∇"], id: "LoZFi-R0xvE", title: "AlgoRytmy — Matematyka" },
    { seq: ["Δ", "Δ"], id: "KgrNmv6FySA", title: "AlgoRytmy — Delta-V" },
  ];

  /* ---------------- the hum: every symbol has its own voice; seconds of listening unlock layers ---------------- */
  const hum = (() => {
    let bus = null, v = null;
    const rnd = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    const setup = () => {
      const b = sfx.bus(); if (!b) return null;
      if (bus && bus.c === b.ctx) return bus;
      const c = b.ctx, lim = c.createDynamicsCompressor(), g = c.createGain();
      lim.threshold.value = -18; lim.knee.value = 14; lim.ratio.value = 14; lim.attack.value = 0.004; lim.release.value = 0.35; g.gain.value = 0.8;
      lim.connect(g).connect(b.out);
      const room = (sec, pow, tone) => {
        const n = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, n, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { y += tone * (Math.random() * 2 - 1 - y); d[i] = y * Math.pow(1 - i / n, pow); } }
        const r = c.createConvolver(); r.buffer = buf; r.connect(lim); return r;
      };
      return (bus = { c, lim, rooms: [room(1.8, 2.2, 0.6), room(5.5, 2.6, 0.18), room(3.2, 1.4, 0.08)] });
    };
    const start = (i) => {
      const b = setup(); if (!b) return false;
      const c = b.c, all = [], node = (n, set = {}) => { for (const k in set) (n[k] instanceof AudioParam ? (n[k].value = set[k]) : (n[k] = set[k])); return n; };
      const gain = (g) => node(c.createGain(), { gain: g });
      const osc = (f, type, to, det = 0) => { const o = node(c.createOscillator(), { type, frequency: f, detune: det }); o.connect(to); o.start(); all.push(o); return o; };
      const r = (k) => rnd(i, k);
      const f = 55 * [1, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 3 / 2, 8 / 5, 5 / 3, 16 / 9][i % 9] * [0.75, 1, 1.5][i % 3] * (i > 8 ? 1.0145 : 1);
      const out = gain(0), trem = gain(1), lp = node(c.createBiquadFilter(), { type: "lowpass", frequency: 170, Q: 0.7 + r(1) * 7 }), send = gain(0.15 + r(2) * 0.5);
      const pan = c.createStereoPanner();
      lp.connect(trem).connect(pan).connect(out).connect(b.lim); out.connect(send).connect(b.rooms[i % 3]);
      if (i % 4 === 1 || i % 5 === 2) { const dl = node(c.createDelay(1.2), { delayTime: 0.13 + r(3) * 0.6 }), fb = gain(0.32 + r(4) * 0.3), wet = gain(0.4); trem.connect(dl).connect(fb).connect(dl); dl.connect(wet).connect(out); }
      const lfo = osc([0.13, 0.31, 0.7, 1.6, 3.1, 5.2][(i * 5) % 6] * (0.85 + r(5) * 0.4), ["sine", "triangle", "sine", "sawtooth"][i % 4], gain(0)), depth = gain(0);
      lfo.disconnect(); lfo.connect(depth).connect(trem.gain);
      const pl = osc(0.05 + r(6) * 0.16, "sine", gain(0)), pg = gain(0.5); pl.disconnect(); pl.connect(pg).connect(pan.pan);
      const body = gain(1); body.connect(lp);
      const osc2 = [];                                        // everything that follows the pitch
      const put = (ratio, type, g, det) => { const w = gain(g); w.connect(body); const o = osc(f * ratio, type, w, det); osc2.push(o); return w; };
      // six kinds of voice
      const kind = i % 6;
      put(1, "sine", 0.8); put(1.0035 + r(7) * 0.012, "sine", 0.6);
      if (kind === 0) { put(2, "sine", 0.4); put(3, "sine", 0.16, 4); }
      if (kind === 1) { [-11, 0, 9].forEach((d) => put(2, "sawtooth", 0.16, d)); }
      if (kind === 2) { const m = osc(f * 1.414, "sine", gain(0)), mg = gain(f * 1.8), w = gain(0.4); m.disconnect(); const o = osc(f * 2, "sine", w); m.connect(mg).connect(o.frequency); w.connect(body); }
      if (kind === 3) { const src = gain(0.7); [-7, 6].forEach((d) => osc(f * 2, "sawtooth", src, d)); [[320, 9], [870, 11], [2240, 14]].forEach(([q, Q], k) => { const bp = node(c.createBiquadFilter(), { type: "bandpass", frequency: q * (0.8 + r(8 + k) * 0.5), Q }), w = gain(0.9 / (k + 1)); src.connect(bp).connect(w).connect(trem); }); }
      if (kind === 4) { const rm = gain(0), w = gain(0.55), car = osc(f * 3, "triangle", rm), mod = osc(f * (1.5 + r(9)), "sine", gain(0)); void car; mod.disconnect(); mod.connect(rm.gain); rm.connect(w).connect(body); }
      if (kind === 5) { const ph = [0, 1, 2, 3].map((k) => node(c.createBiquadFilter(), { type: "allpass", frequency: 260 * (k + 1) })), s = gain(0.2), l = osc(0.09 + r(9) * 0.2, "sine", gain(0)), lg = gain(420); l.disconnect(); l.connect(lg); ph.forEach((p) => lg.connect(p.frequency)); osc(f * 2, "square", s, 5); s.connect(ph[0]); ph.reduce((p, q) => (p.connect(q), q)); ph[3].connect(body); s.connect(body); }
      // layers: [seconds, level, gain]
      const layers = [];
      const layer = (at, max, build) => { const g = gain(0); g.connect(lp); build(g); layers.push({ at, max, g: g.gain }); };
      layer(6, 0.75, (g) => osc2.push(osc(f / 2, "sine", g)));
      layer(12, 0.42, (g) => { osc2.push(osc(f * 1.5, "triangle", g), osc(f * 1.503, "sine", g)); });
      layer(20, 0.24, (g) => [-19, -8, 8, 21].forEach((d) => osc2.push(osc(f * 4, "sawtooth", g, d))));
      layer(36, 0.2, (g) => { const n = c.createBufferSource(), nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = nb.getChannelData(0); let y = 0; for (let k = 0; k < d.length; k++) { y += 0.04 * (Math.random() * 2 - 1 - y); d[k] = y * 6; } n.buffer = nb; n.loop = true; n.connect(g); n.start(); all.push(n); });
      layer(46, 0.3, (g) => { const s2 = gain(1); [2, 3, 4, 6].forEach((k) => osc2.push(osc(f * k, "sawtooth", s2, k * 3))); [410, 990, 2600].forEach((q) => { const bp = node(c.createBiquadFilter(), { type: "bandpass", frequency: q, Q: 10 }); s2.connect(bp).connect(g); }); });
      // an endless descent (Shepard tone): seven octaves that keep sinking and never arrive
      const shG = gain(0); shG.connect(trem);
      const shep = Array.from({ length: 7 }, () => { const w = gain(0); w.connect(shG); return { o: osc(60, "sine", w), g: w.gain }; });
      v = { c, i, f, out, lp, depth, lfo, pg, send, layers, shG, shep, osc2, all, d0: 0.08 + r(10) * 0.5, r0: lfo.frequency.value, s0: send.gain.value, ph: 0, t: c.currentTime, q: lp.Q.value };
      return true;
    };
    const set = (T, open) => {                                // T: seconds listened, open: 0..1 past the threshold
      if (!v) return;
      const c = v.c, now = c.currentTime, L = clamp(T / 60), to = (p, x, k = 0.25) => p.setTargetAtTime(x, now, k);
      to(v.out.gain, 0.02 + 0.36 * Math.pow(L, 1.15) + open * 0.1, 0.3);
      to(v.lp.frequency, 170 * (1 + 10 * L * L) * (1 + 0.35 * L * Math.sin(now * 0.7)) + open * 1500, 0.3);
      to(v.lfo.frequency, v.r0 * (1 + L * 2.2 + 0.5 * L * Math.sin(now * 0.23)), 0.4);
      to(v.depth.gain, Math.min(0.6, v.d0 * 0.5 + L * 0.35) * (1 - open * 0.4), 0.4);
      to(v.pg.gain, 0.15 + L * 0.7); to(v.send.gain, v.s0 + L * 0.7 + open * 0.5, 0.5);
      v.layers.forEach((l) => to(l.g, l.max * smooth(l.at, l.at + 7, T), 0.6));
      const bend = -L * L * 260 - open * 340 + 40 * L * Math.sin(now * 0.31);   // cents: it sinks as you go
      v.osc2.forEach((o, k) => to(o.detune, bend + ((k * 37) % 23) - 11 + 22 * L * Math.sin(now * (0.2 + k * 0.07)), 0.5));
      const dt = Math.min(0.2, now - v.t); v.t = now; v.ph = (v.ph + dt * (0.03 + 0.05 * L)) % 1;
      to(v.shG.gain, 0.34 * smooth(28, 40, T), 0.8);
      v.shep.forEach((s, k) => { const p = (k + 1 - v.ph) / 7, amp = Math.exp(-Math.pow((p - 0.45) / 0.2, 2)); s.o.frequency.setValueAtTime(27.5 * Math.pow(2, p * 7), now); to(s.g, p > 0.985 || p < 0.02 ? 0 : amp, 0.08); });
    };
    const stop = (fade = 0.7) => {
      if (!v) return; const x = v; v = null; const now = x.c.currentTime;
      x.out.gain.cancelScheduledValues(now); x.out.gain.setTargetAtTime(0, now, fade);
      setTimeout(() => { x.all.forEach((o) => { try { o.stop(); o.disconnect(); } catch (e) {} }); x.out.disconnect(); x.send.disconnect(); }, fade * 6500);
    };
    const pluck = (i) => {                                    // the click: the symbol's note in its own timbre and room
      const b = setup(); if (!b) return; const c = b.c, now = c.currentTime, f = NOTES[i % NOTES.length], g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), s = c.createGain(), vb = c.createOscillator(), vg = c.createGain();
      o.type = ["triangle", "sine", "square", "sawtooth"][i % 4]; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * [2, 0.5, 1.5, 3, 2.76][i % 5];
      const peak = [0.05, 0.06, 0.016, 0.014][i % 4]; vb.frequency.value = 3 + rnd(i, 1) * 6; vg.gain.value = rnd(i, 2) * 14; vb.connect(vg); vg.connect(o.detune);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(peak, now + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7 + rnd(i, 3));
      g2.gain.value = 0.35; s.gain.value = 0.5 + rnd(i, 4); o.connect(g); o2.connect(g2).connect(g); g.connect(b.lim); g.connect(s).connect(b.rooms[i % 3]);
      [o, o2, vb].forEach((x) => { x.start(now); x.stop(now + 2); });
    };
    return { start, set, stop, pluck, setup, get on() { return !!v; } };
  })();

  /* ---------------- symbols: bodies on springs ---------------- */
  const seals = symbols.map((sym, i) => {
    const g = mk("g", { class: "sig", tabindex: "0", role: "button", "aria-label": `${sym.s} ${sym.n}: ${sym.m}`, "aria-describedby": "sig-tip" }, sigG);
    mk("rect", { x: -17, y: -17, width: 34, height: 34, class: "sig-hit" }, g);
    mk("text", { class: "sig-t", "text-anchor": "middle", "dominant-baseline": "central" }, g).textContent = sym.s;
    g.style.setProperty("--c", COLORS[i % COLORS.length]);
    const trail = mk("path", { class: "trail" }, trailG); trail.style.stroke = COLORS[i % COLORS.length];
    return { g, sym, i, trail, ring: i % 5 === 1 || i % 5 === 3 ? 0 : 1, x: 0, y: 0, vx: 0, vy: 0, home: false, at: 0, p: Math.random() * 9 };
  });
  [0, 1].forEach((r) => { const on = seals.filter((s) => s.ring === r); on.forEach((s, k) => { s.base = (k / on.length) * TAU - Math.PI / 2 + r * 0.2; }); });
  const ringEl = [0, 1].map((r) => $(`[data-ring="${r}"]`, eye)), turn = [0, 0];
  let clock = 0, jolt = 0, active = null, T = 0, L = 0, open = 0, held = false, focusHold = false, ptrX = -1e4, ptrY = -1e4, phase = "off", began = 0;
  const wave = (r, a, amp) => { const t = clock / 1000, s = r ? 1 : -1; return amp * (0.055 * Math.sin(3 * a + t * 1.3 * s) + 0.045 * Math.sin(5 * a - t * 1.9 * s) + 0.03 * Math.sin(8 * a + t * 2.7) + 0.02 * Math.sin(13 * a - t * 3.9 * s)); };
  const chaos = () => Math.pow(smooth(0.1, 1, L), 1.4) * 1.7 + jolt;
  const place = (s) => s.g.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`);
  const target = (s, c) => { const a = s.base + turn[s.ring] + (c > 0.05 ? c * 0.35 * Math.sin(clock / 1400 + s.p * 3) : 0), R = RAD[s.ring] * (1 + wave(s.ring, a, c)); return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; };
  const drawRings = (c) => ringEl.forEach((el, r) => {
    let d = ""; const n = c > 0.02 ? 120 : 72;
    for (let k = 0; k <= n; k++) { const a = (k / n) * TAU, R = RAD[r] * (1 + wave(r, a, c)); d += `${k ? "L" : "M"}${(CX + R * Math.cos(a)).toFixed(1)} ${(CY + R * Math.sin(a)).toFixed(1)}`; }
    el.setAttribute("d", d + "Z"); if (r) el.style.strokeDashoffset = (turn[1] * 200).toFixed(1);
  });
  const ping = (s) => { const c = mk("circle", { class: "ping", cx: s.x, cy: s.y, r: 6 }, trailG); c.style.stroke = COLORS[s.i % COLORS.length]; setTimeout(() => c.remove(), 700); };

  let opened = 0, timers = [];
  const summon = () => {
    timers.forEach(clearTimeout); timers = []; T = L = open = 0; jolt = 0;
    say("idle"); eye.classList.remove("phase", "lit-up");
    if (!motionOn()) { phase = "on"; eye.classList.add("phase"); seals.forEach((s) => { s.home = true; [s.x, s.y] = target(s, 0); place(s); s.g.style.opacity = 1; }); drawRings(0); return; }
    phase = "wait"; const first = !opened++; const t0 = first ? 2000 : 350;
    seals.forEach((s) => { s.home = false; s.at = Infinity; s.g.style.opacity = 0; s.g.style.pointerEvents = "none"; s.trail.setAttribute("d", ""); });
    timers.push(setTimeout(() => eye.classList.add("phase"), t0));
    timers.push(setTimeout(() => {
      phase = "on"; began = clock;
      const box = svg.getBoundingClientRect(), k = 460 / (box.width || 460), far = Math.hypot(innerWidth, innerHeight) * 0.62 * k;
      const order = seals.map((s) => s).sort(() => Math.random() - 0.5);
      order.forEach((s, n) => {
        const a = (n / order.length) * TAU + Math.random() * 0.3, D = far * (1 + Math.random() * 0.35);     // from every side of the world
        s.x = CX + D * Math.cos(a); s.y = CY + D * Math.sin(a);
        const side = Math.random() < 0.5 ? 1 : -1, sp = far * 1.6; s.vx = -Math.sin(a) * sp * side; s.vy = Math.cos(a) * sp * side;   // a sideways kick, so they curve in
        s.at = clock + n * 85 + Math.random() * 120;
      });
    }, t0 + (first ? 700 : 250)));
  };

  const step = (dt) => {
    const c = chaos(), n = Math.max(1, Math.ceil(dt / 8)), h = dt / n / 1000, wild = smooth(0.25, 1, L);
    turn[0] += dt * SPIN[0] * (1 + c * 9); turn[1] += dt * SPIN[1] * (1 + c * 7);
    seals.forEach((s) => {
      if (clock < s.at) return;
      if (s === active) { s.vx = s.vy = 0; return; }                         // the one you listen to holds still
      s.g.style.opacity = 1;
      const [tx, ty] = target(s, c), k = s.home ? 130 - wild * 96 : 30, z = s.home ? 17 - wild * 12 : 5.6;
      for (let q = 0; q < n; q++) {
        let ax = k * (tx - s.x) - z * s.vx, ay = k * (ty - s.y) - z * s.vy;
        if (wild > 0) { const t = clock / 1000, w = wild * wild * 5200; ax += w * Math.sin(t * 1.7 + s.p * 5 + s.y * 0.021); ay += w * Math.cos(t * 1.3 + s.p * 7 + s.x * 0.019); const dx = s.x - CX, dy = s.y - CY; ax += -dy * wild * 26 * (s.ring ? -1 : 1); ay += dx * wild * 26 * (s.ring ? -1 : 1); }
        s.vx += ax * h; s.vy += ay * h; s.x += s.vx * h; s.y += s.vy * h;
      }
      if (!s.home && Math.hypot(tx - s.x, ty - s.y) < 16) { s.home = true; s.g.style.pointerEvents = ""; jolt = Math.min(0.9, jolt + 0.22); ping(s); sfx.thud(s.i); if (seals.every((x) => x.home)) eye.classList.add("lit-up"); }
      const sp = Math.hypot(s.vx, s.vy);
      s.trail.setAttribute("d", sp > 130 ? `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${(s.x - s.vx * 0.055).toFixed(1)} ${(s.y - s.vy * 0.055).toFixed(1)}` : "");
      place(s);
    });
    drawRings(c);
  };

  /* ---------------- listening ---------------- */
  const info = $("[data-or-info]", panel), idle = $("[data-or-idle]", panel), secEl = $("[data-or-sec]", panel), bar = $("[data-or-bar]", panel), lvl = $("[data-or-level]", panel), LV = lines("levels"), AT = [0, 6, 14, 24, 36, 48, 60];
  const head = Number(new URLSearchParams(location.search).get("trip")) || 0;   // ?trip=55 starts deeper
  const listen = (o) => {
    if (active === o || !o.home || (active && T > 3)) return;                 // once it holds you, passing symbols cannot steal it
    if (active) active.g.classList.remove("on"); hum.stop(0.35);
    active = o; held = true; T = Math.max(head, T * 0.25); o.g.classList.add("on");
    $("[data-t-s]", info).textContent = o.sym.s; $("[data-t-n]", info).textContent = o.sym.n; $("[data-t-m]", info).textContent = o.sym.m; $("[data-t-u]", info).textContent = o.sym.u;
    info.style.setProperty("--c", COLORS[o.i % COLORS.length]); info.hidden = false; idle.hidden = true;
    hum.start(o.i);
  };
  const release = () => { if (!active) return; active.g.classList.remove("on"); active = null; held = false; focusHold = false; hum.stop(0.5 + L * 1.4); };
  seals.forEach((o) => {
    let down = 0;
    o.g.addEventListener("pointerenter", () => listen(o));
    o.g.addEventListener("focus", () => { if (o.g.matches(":focus-visible")) { focusHold = true; listen(o); } });
    o.g.addEventListener("blur", () => { if (focusHold && active === o) release(); });
    o.g.addEventListener("pointerdown", (e) => { down = performance.now(); if (e.pointerType !== "mouse") { try { o.g.releasePointerCapture(e.pointerId); } catch (err) {} listen(o); } });
    o.g.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") release(); });
    o.g.addEventListener("contextmenu", (e) => e.preventDefault());
    o.g.addEventListener("click", () => { if (performance.now() - down < 900 || !down) cast(o); });
    o.g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cast(o); } });
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && active) { const a = active; release(); a.g.blur(); T = Math.min(T, 20); } });
  window.addEventListener("pointermove", (e) => { ptrX = e.clientX; ptrY = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { ptrX = ptrY = -1e4; });
  window.addEventListener("blur", release);

  /* ---------------- dialling ---------------- */
  const sayEl = $("[data-or-say]", panel), numEl = $("[data-or-num]", panel);
  const say = (k) => { sayEl.textContent = pickLine(k); sayEl.dataset.k = k; if (motionOn()) { sayEl.classList.remove("in"); void sayEl.offsetWidth; sayEl.classList.add("in"); } };
  let seq = [], seqTimer = 0; const lit = new Set();
  const paintNum = (cls = "") => {
    numEl.className = "or-num " + cls;
    numEl.replaceChildren(...Array.from({ length: 4 }, (_, k) => { const b = document.createElement("b"); const o = seq[k]; if (o) { b.textContent = o.sym.s; b.style.setProperty("--c", COLORS[o.i % COLORS.length]); b.className = "on"; } else b.textContent = "·"; return b; }));
  };
  const clearLit = () => { lit.forEach((o) => o.g.classList.remove("lit")); lit.clear(); seq = []; paintNum(); };
  const isPrefix = (s) => COMBOS.some((c) => s.every((x, k) => c.seq[k] === x.sym.s));
  const cast = (o) => {
    clearTimeout(seqTimer); hum.pluck(o.i); buzz(10, null);
    seq.push(o);
    if (!isPrefix(seq)) {
      sfx.fizzle(); paintNum("bad"); say("miss");
      lit.forEach((x) => { if (x !== o) x.g.classList.remove("lit"); }); [...lit].forEach((x) => { if (x !== o) lit.delete(x); });
      seq = isPrefix([o]) ? [o] : []; setTimeout(() => { if (numEl.classList.contains("bad")) paintNum(); }, 480);
    } else { paintNum(); say("near"); }
    o.g.classList.add("lit"); lit.add(o);
    if (!seq.length) { setTimeout(() => { if (!seq.length) { o.g.classList.remove("lit"); lit.delete(o); } }, 500); return; }
    const n = COMBOS.findIndex((c) => c.seq.length === seq.length && c.seq.every((x, k) => x === seq[k].sym.s));
    if (n >= 0) {
      const c = COMBOS[n];
      window.open(YT + c.id, "_blank", "noopener");                          // must run inside the click
      sfx.fanfare(seq.map((x) => NOTES[x.i] || 440));
      eye.classList.remove("cast"); void eye.offsetWidth; eye.classList.add("cast"); jolt = 0.8;
      const box = $("[data-cast]", eye); box.textContent = "▶ " + c.title; box.hidden = false; clearTimeout(box._t); box._t = setTimeout(() => { box.hidden = true; }, 4200);
      announce(c.title); paintNum("ok"); say("hit"); earn(n); seqTimer = setTimeout(clearLit, 1800); return;
    }
    seqTimer = setTimeout(() => { clearLit(); say("idle"); }, 6000);
  };

  /* ---------------- relics: what the set has earned; kept between visits ---------------- */
  let won; try { won = JSON.parse(store.get("oracle")) || {}; } catch (e) { won = {}; }
  won.f = won.f || []; won.n = won.n || 0;                                     // f: numbers found, n: answered calls, d: reached the depth
  const ringPts = (R, n, off = 0) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU + off; return [CX + R * Math.cos(a), CY + R * Math.sin(a), a]; });
  const RELIC = [
    () => { let d = ""; for (let k = 0; k <= 160; k++) { const a = (k / 160) * TAU, q = 178 / (1 + Math.sin(a) ** 2); d += `${k ? "L" : "M"}${(CX + q * Math.cos(a)).toFixed(1)} ${(CY + 8 + q * Math.sin(a) * Math.cos(a) * 0.8).toFixed(1)}`; } return d; },
    () => { let d = ""; for (let k = 0; k <= 360; k++) { const a = (k / 360) * TAU, q = 176 + 6 * Math.sin(30 * a); d += `${k ? "L" : "M"}${(CX + q * Math.cos(a)).toFixed(1)} ${(CY + q * Math.sin(a)).toFixed(1)}`; } return d + "Z"; },
    () => "M120 268L8 74L232 74ZM120 244L29 86L211 86Z",
    () => ringPts(211, 72).map(([, , a], k) => { const q = k % 6 ? 215 : 221; return `M${(CX + 210 * Math.cos(a)).toFixed(1)} ${(CY + 210 * Math.sin(a)).toFixed(1)}L${(CX + q * Math.cos(a)).toFixed(1)} ${(CY + q * Math.sin(a)).toFixed(1)}`; }).join(""),
    () => ringPts(217, 6, -Math.PI / 2 + TAU / 12).map(([, , a]) => { const p = (R, o) => `${(CX + R * Math.cos(a + o)).toFixed(1)} ${(CY + R * Math.sin(a + o)).toFixed(1)}`; return `M${p(225, 0)}L${p(211, 0.035)}L${p(211, -0.035)}Z`; }).join("") + "M8 206l-9 14h18zM232 206l-9 14h18z",
    () => { const R = 200, r = R * Math.tan(Math.PI / 6); return ringPts(R, 6, Math.PI / 6).map(([x, y], k, all) => { const [u, w] = all[(k + 1) % 6]; return `M${x.toFixed(1)} ${y.toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 ${u.toFixed(1)} ${w.toFixed(1)}`; }).join(""); },   // six geodesics of the hyperbolic plane
  ];
  const relics = (fresh = -1) => {
    relicG.replaceChildren();
    [...won.f, ...(won.d ? [5] : [])].forEach((k) => { const p = mk("path", { d: RELIC[k](), class: `relic r${k}${k === fresh ? " new" : ""}`, pathLength: k === 2 || k === 3 ? undefined : 1 }, relicG); if (k === 2 || k === 3) p.removeAttribute("pathLength"); });
    for (let k = 0; k < Math.min(24, won.n); k++) { const a = k * 2.39996 - Math.PI / 2, x = CX + 176 * Math.cos(a), y = CY + 176 * Math.sin(a); mk("path", { d: `M${x.toFixed(1)} ${(y - 3.4).toFixed(1)}l3.4 3.4l-3.4 3.4l-3.4-3.4z`, class: "bead" + (k === won.n - 1 && fresh >= 0 ? " new" : "") }, relicG); }
    eye.classList.toggle("full", won.f.length === COMBOS.length);
    $("[data-or-count]", panel).textContent = `${won.f.length}/${COMBOS.length}`;
    $("[data-or-reset]", panel).hidden = !won.n && !won.d;
    $("[data-or-found]", panel).replaceChildren(...COMBOS.map((c, k) => {
      const li = document.createElement("li"), b = document.createElement("b"), on = won.f.includes(k); b.textContent = on ? c.seq.join(" ") : c.seq.map(() => "?").join(" "); li.append(b);
      if (on) { const a = document.createElement("a"); a.href = YT + c.id; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = c.title.replace("AlgoRytmy — ", ""); li.append(a); li.className = "on"; } else { const s = document.createElement("span"); s.textContent = D.locked; li.append(s); }
      return li;
    }));
  };
  const save = () => store.set("oracle", JSON.stringify(won));
  const earn = (k) => { if (!won.f.includes(k)) won.f.push(k); won.n++; save(); relics(k); };
  $("[data-or-reset]", panel).addEventListener("click", () => { won = { f: [], n: 0 }; save(); relics(); buzz(6); });
  relics(); paintNum();

  /* ---------------- the breakthrough: letters turn into mathematics, then space opens ---------------- */
  const MATH = "∀∂∃∅∇∈∏∑√∝∞∠∧∨∩∪∫≅≈≡⊂⊃⊕⊗⊥⋄⌈⌋◊ℵℏℝℂ⟁⟨⟩";
  let texts = null, morphAt = 0;
  const morph = (k, now) => {
    if (k <= 0) { if (texts) { texts.forEach(([n, s]) => { if (n._m) { n.data = s; n._m = 0; } }); texts = null; } return; }
    if (now - morphAt < 130) return; morphAt = now;
    if (!texts) { texts = []; const w = document.createTreeWalker($(".shell"), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() && n.parentElement.offsetParent && !n.parentElement.closest("script,style,svg,.st-clock,[data-or-num],[data-or-say],.or-hum,.settings") ? 1 : 2) }); while (w.nextNode()) texts.push([w.currentNode, w.currentNode.data]); }
    texts.forEach(([n, s]) => { if (n._m && Math.random() > 0.35) return; let o = ""; for (const ch of s) o += ch.trim() && Math.random() < k * 0.85 ? MATH[(Math.random() * MATH.length) | 0] : ch; n.data = o; n._m = 1; });
  };
  const FS = `#version 300 es
precision highp float;
uniform vec2 R, C; uniform float t, L, B, S; uniform vec2 PQ; uniform vec3 H; out vec4 o;
#define PI 3.14159265
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// light through gemstones: teal, ice, mint, gold, amber, ruby, night, deep blue (never purple)
const vec3 GEM[8]=vec3[8](vec3(.02,.72,.74),vec3(.50,.93,1.),vec3(.36,1.,.66),vec3(1.,.84,.30),vec3(1.,.45,.10),vec3(.86,.07,.12),vec3(.03,.03,.05),vec3(.04,.26,.86));
vec3 pal(float x){ x=fract(x)*8.; int i=int(x); float f=fract(x); f=f*f*(3.-2.*f); return mix(GEM[i],GEM[(i+1)&7],f); }
vec2 mob(vec2 z, vec2 a){ vec2 n=z-a, d=vec2(1.-(a.x*z.x+a.y*z.y), -(a.x*z.y-a.y*z.x)); return vec2(n.x*d.x+n.y*d.y, n.y*d.x-n.x*d.y)/dot(d,d); }
// reflect z into the fundamental triangle of the {p,q} tiling: mirrors at angle 0, pi/p and a circle orthogonal to the unit circle
vec2 fold(vec2 z, int m, out float n, out float e){
  float w=PI/PQ.x, sp=sin(w), cq=cos(PI/PQ.y), k=1./sqrt(max(cq*cq-sp*sp,1e-4)), d=cq*k, r=sp*k; n=0.; vec2 c=vec2(d,0.);
  for(int i=0;i<m;i++){ float a=mod(atan(z.y,z.x)+w,2.*w)-w; if(a<0.) n+=1.; a=abs(a); z=length(z)*vec2(cos(a),sin(a)); vec2 v=z-c; float l=dot(v,v); if(l>=r*r) break; z=c+v*r*r/l; n+=1.; }
  e=min(min(abs(z.y),abs(z.x*sin(w)-z.y*cos(w))),abs(length(z-c)-r)); return z; }
// pseudo-Kleinian group: box folds and sphere inversions, in four dimensions
float trap;
float de(vec3 p){ const vec3 cs=vec3(.9244,.9076,.9244); p=abs(mod(p-cs,4.*cs)-2.*cs)-cs; vec4 q=vec4(p,.22*sin(t*.11)); float a=.1*sin(t*.07); q.xw*=rot(a); q.yw*=rot(a*1.3); float s=1.; trap=9.;
  vec4 c4=vec4(cs,.8); for(int i=0;i<7;i++){ q=2.*clamp(q,-c4,c4)-q; float r2=dot(q,q), k=max(1.02/r2,1.); q*=k; s*=k; trap=min(trap,r2); }
  float xy=length(q.xy); return .42*max(xy-1.1, abs(xy*q.z)/max(length(q),1e-3))/s; }
vec3 normal(vec3 p, float h){ vec2 e=vec2(h,0.); float d=de(p); return normalize(vec3(de(p+e.xyy)-d,de(p+e.yxy)-d,de(p+e.yyx)-d)+1e-6); }
// march; returns distance or -1, g gathers light near surfaces
float march(vec3 ro, vec3 rd, float d, int m, float far, out float g){ g=0.; for(int i=0;i<m;i++){ float h=de(ro+rd*d); g+=exp(-h*30.); if(h<.0007*(1.+d*2.)) return d; d+=h; if(d>far) break; } return -1.; }
vec3 gem(vec3 p, vec3 n, vec3 rd, float d, float id){                                       // thin film: colour from orbit, angle and thickness
  float fr=pow(1.-abs(dot(n,rd)),2.); vec3 ld=normalize(vec3(.4,.75,-.55)); float df=.5+.5*dot(n,ld), sp=pow(max(dot(reflect(rd,n),ld),0.),32.);
  return pal(trap*.95+fr*.6+d*.13+id*.05+t*.018)*(.05+.62*df*df*df)+pal(trap*.5+.45+d*.05+t*.013)*fr*.95+vec3(1.,.97,.9)*sp*1.3; }
void main(){
  vec2 u=(gl_FragCoord.xy-C)/S; float r0=length(u); vec2 z=u;
  z+=.05*L*vec2(sin(u.y*4.+t*.6),cos(u.x*4.-t*.5));                                    // the plane breathes
  float l=length(z); if(l>1.) z/=l*l;                                                     // outside the disk: its mirror image
  z=mob(z,(.25+.4*L)*vec2(cos(t*.13),sin(t*.17))*smoothstep(.1,.6,L)); z*=rot(t*.06);
  float b=1.-dot(z,z), n,e; vec2 w=fold(z,26,n,e); float par=mod(n,2.);
  float fade=smoothstep(.0,.10,b), x=max(smoothstep(.72,1.,L)*.6,B);
  float line=(exp(-e*(150.-60.*L))*1.2+exp(-e*26.)*.22*(1.-x))*mix(1.,.55,x);
  vec3 hue=pal(.05+n*.03+t*.021+.22*r0);
  vec3 col=mix(H,mix(hue,vec3(1.),.25*x),smoothstep(.3,.75,L))*line*fade*smoothstep(.12,.5,L);
  // inside each tile: an inversion fractal, so every triangle holds the whole again
  float m=smoothstep(.42,.85,L)*(1.-.75*x);
  if(m>0.){ vec2 k=w*2.7+.12*vec2(sin(t*.19),cos(t*.23)); float tr=9., sm=0.; for(int i=0;i<8;i++){ k=abs(k)/clamp(dot(k,k),.06,9.)-vec2(.78+.09*sin(t*.11),.58+.08*cos(t*.13)); float q=abs(length(k)-.62); tr=min(tr,q+.015*float(i)); sm+=exp(-5.*q); }
    col+=pal(tr*1.2+n*.06-t*.03+sm*.07)*(exp(-tr*16.)*1.3+sm*.03)*m*fade; }
  // past the threshold every tile is a window, each at its own angle, into the same crystal
  if(x>.01){ float n2,e2; vec2 f=fold(z,4+int(3.*B),n2,e2); float s2=mod(n2,2.)>.5?1.:-1.;
    vec2 q=mix(u*.5,f*(1.7+.45*sin(t*.09)),.55+.4*sin(t*.037)*(1.-B)+.25*B); q*=rot(s2*t*.05+n2*.03);
    vec3 ro=vec3(.42*sin(t*.10),.36*cos(t*.083),t*.14), rd=normalize(vec3(q,1.1-.3*B)); rd.xz*=rot(.5*sin(t*.061)); rd.xy*=rot(t*.045); rd.yz*=rot(.4*sin(t*.047));
    float g,g2; float d=march(ro,rd,.38,90,11.,g); vec3 c3=pal(t*.013+n2*.05+.1)*g*.0035;
    if(d>0.){ vec3 p=ro+rd*d, nn=normal(p,.0011*(1.+d)); de(p); c3+=gem(p,nn,rd,d,n2)*exp(-d*.13);
      vec3 r2=reflect(rd,nn); float d2=march(p+nn*.004,r2,.012,36,4.,g2);                     // one bounce: facets that hold other facets
      if(d2>0.){ vec3 p2=p+r2*d2, n3=normal(p2,.002*(1.+d2)); de(p2); c3+=gem(p2,n3,r2,d+d2,n2+2.)*exp(-d2*.6)*.5; }
      vec3 r3=refract(rd,nn,.72); if(dot(r3,r3)<.1) r3=rd; float d3=march(p,r3,.16,44,6.,g2);    // and the stone is clear: what lies behind shines through
      if(d3>0.){ vec3 p3=p+r3*d3, n3=normal(p3,.002*(1.+d3)); de(p3); c3+=gem(p3,n3,r3,d+d3,n2+5.)*exp(-d3*.3)*.6; } }
    c3+=vec3(.75,.92,1.)*exp(-r0*r0*9.)*.22*B;                                                // the light at the centre
    col=mix(col,c3*1.15+col*.26,x)*mix(1.,.35+.65*fade,x); col+=mix(pal(t*.02+.12+r0*.1),vec3(1.,.98,.94),.55)*exp(-b*b*9000.)*x*.9; }   // and the horizon, infinitely far away
  float reach=mix(.35,7.,pow(smoothstep(.1,1.,L),2.6)); col*=smoothstep(reach,reach*.45,r0);
  col=1.-exp(-col*1.7); col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.+.32*x); col=clamp(col,0.,1.); col=mix(col,col*col*(3.-2.*col),.65+.35*x); o=vec4(col,1.); }`;
  let gl = null, U = null, canvas = null, wires = null, wctx = null, res = 0.6, slow = 0, tripT = 0;
  const openGl = () => {
    if (canvas) return; canvas = document.createElement("canvas"); canvas.className = "hyper"; canvas.setAttribute("aria-hidden", "true"); wires = canvas.cloneNode(); document.body.append(canvas, wires); wctx = wires.getContext("2d");
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) return;
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr); U = Object.fromEntries(["R", "C", "t", "L", "B", "S", "PQ", "H"].map((k) => [k, gl.getUniformLocation(pr, k)]));
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; });
  };
  // {p,q} drifts between tilings; 1/p + 1/q < 1/2 everywhere on the way, so the plane stays hyperbolic
  const TILES = [[7, 3], [8, 3], [6, 4], [5, 4], [5, 5], [4, 5], [4, 6], [7, 4]];
  const tiling = (t) => { const p = t / 14, i = Math.floor(p), f = smooth(0.62, 1, p - i), a = TILES[i % 8], b = TILES[(i + 1) % 8]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  // a six-dimensional cube: 64 vertices, 192 edges, seen in two
  const CUBE = Array.from({ length: 64 }, (_, i) => Array.from({ length: 6 }, (_, k) => (i >> k) & 1 ? 1 : -1)), CE = [];
  for (let i = 0; i < 64; i++) for (let k = 0; k < 6; k++) { const j = i ^ (1 << k); if (i < j) CE.push([i, j, k]); }
  const drawCube = (cx, cy, size, a) => {
    const w = innerWidth, h = innerHeight; if (wires.width !== w || wires.height !== h) { wires.width = w; wires.height = h; }
    wctx.clearRect(0, 0, w, h); if (a <= 0.01) return;
    const t = tripT, P = CUBE.map((v) => { const p = v.slice(); [[0, 3, 0.31], [1, 4, 0.23], [2, 5, 0.27], [0, 5, 0.13], [3, 4, 0.17], [1, 2, 0.19]].forEach(([i, j, s]) => { const c = Math.cos(t * s), z = Math.sin(t * s), x = p[i], y = p[j]; p[i] = x * c - y * z; p[j] = x * z + y * c; }); let k = 1; for (let d = 5; d > 1; d--) { const f = 3.4 / (4.4 - p[d] * k); k *= f; } return [cx + p[0] * k * size, cy + p[1] * k * size]; });
    wctx.globalCompositeOperation = "lighter"; wctx.lineWidth = 1.1;
    for (let k = 0; k < 6; k++) { wctx.globalAlpha = a * 0.42; wctx.strokeStyle = COLORS[(k * 3 + ((t / 9) | 0)) % COLORS.length]; wctx.beginPath(); CE.forEach(([i, j, d]) => { if (d !== k) return; wctx.moveTo(P[i][0], P[i][1]); wctx.lineTo(P[j][0], P[j][1]); }); wctx.stroke(); }
  };
  let wasDark = null;
  const trip = (dt, now) => {
    const on = motionOn() ? L : 0, k = smooth(0.62, 1, on);
    if (on < 0.12) { if (canvas) { canvas.style.opacity = 0; wires.style.opacity = 0; } if (wasDark !== null) { root.dataset.theme = wasDark; wasDark = null; } root.style.removeProperty("--trip"); document.body.classList.remove("tripping"); morph(0); return; }
    openGl(); tripT += (dt / 1000) * (0.6 + on * 0.6);
    if (wasDark === null) { wasDark = root.dataset.theme; if (on > 0.2 && wasDark === "light") root.dataset.theme = "dark"; } else if (on > 0.2 && root.dataset.theme === "light") root.dataset.theme = "dark";
    root.style.setProperty("--trip", (k * 0.55 + open * 0.45).toFixed(3)); document.body.classList.add("tripping"); morph(smooth(0.55, 1, on), now);
    const b = core.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * 0.56;
    wires.style.opacity = 1; drawCube(cx, cy, b.width * (0.16 + 0.1 * k + 0.12 * open), smooth(0.7, 1, on));
    if (!gl) return;
    const w = Math.round(innerWidth * res), h = Math.round(innerHeight * res); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    canvas.style.opacity = smooth(0.12, 0.3, on).toFixed(3);
    const c = getComputedStyle(root).getPropertyValue("--p-acct").trim(), n = parseInt(c.slice(1), 16) || 0x4fb3e8, pq = tiling(tripT);
    gl.uniform2f(U.R, w, h); gl.uniform2f(U.C, cx * res, h - cy * res); gl.uniform1f(U.t, tripT); gl.uniform1f(U.L, on); gl.uniform1f(U.B, open); gl.uniform1f(U.S, b.width * res * (0.62 + 0.5 * on + 0.5 * open)); gl.uniform2f(U.PQ, pq[0], pq[1]); gl.uniform3f(U.H, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    slow = slow * 0.94 + dt * 0.06; if (slow > 27 && res > 0.26) { res = Math.max(0.26, res * 0.88); slow = 17; }      // keep it fluid on weaker GPUs
  };

  /* ---------------- loop ---------------- */
  let last = performance.now(), raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - last); last = now;
    if (document.hidden) { if (active) release(); return; }
    clock += dt; jolt *= Math.pow(0.5, dt / 420);
    if (active && !focusHold) {
      const r = active.g.getBoundingClientRect(), d = Math.hypot(ptrX - r.left - r.width / 2, ptrY - r.top - r.height / 2);
      if (held && d > 26 + 130 * L && ptrX > -1e3) release();
    }
    T = active ? Math.min(60, T + dt / 1000) : Math.max(0, T - dt / 1000 * 8); L = T / 60;
    open = clamp(open + (active && T >= 60 ? dt / 6000 : -dt / 1800));
    if (open > 0.6 && !won.d) { won.d = 1; save(); relics(5); }
    if (active && !hum.on && sfx.on) hum.start(active.i);                     // audio may unlock later than the hover
    hum.set(T, open);
    if (phase === "on") { if (motionOn()) step(dt); }
    const z = 1 + chaos() * 0.35 + open * 1.2; if (motionOn()) { const k = clock * (1 + L * 1.5); tessIris(k, z); tessPupil(k, z); }
    core.style.transform = L > 0.08 || jolt > 0.01 ? `rotate(${(Math.sin(clock / 1700) * L * L * 16).toFixed(2)}deg) scale(${(1 + jolt * 0.03 + 0.05 * L * Math.sin(clock / 900)).toFixed(4)}) skewX(${(Math.sin(clock / 2300) * L * L * 9).toFixed(2)}deg)` : "";
    eye.style.setProperty("--power", clamp(L * 1.3 + jolt * 0.3).toFixed(3));
    const name = LV[active || T > 0.5 ? AT.filter((x) => T >= x).length : 0]; if (lvl.textContent !== name) lvl.textContent = name;
    secEl.textContent = T >= 60 ? "∞" : `${Math.floor(T)} s`; bar.style.transform = `scaleX(${L.toFixed(4)})`;
    if (!active && T < 0.4 && !info.hidden) { info.hidden = true; idle.hidden = false; }
    trip(dt, now);
  };
  const enter = () => { if (raf) return; last = performance.now(); summon(); raf = requestAnimationFrame(frame); setTimeout(() => hum.setup(), 900); };
  const leave = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; release(); hum.stop(0.3); T = L = open = 0; timers.forEach(clearTimeout); trip(0, 0); clearLit(); };
  tessIris(2400); tessPupil(2400); drawRings(0);
  document.addEventListener("szmelc:tab", (e) => (e.detail === "oracle" ? enter() : leave()));
  if (!panel.hidden) enter();

  let pr = 0;
  window.addEventListener("pointermove", () => {
    if (pr || !motionOn() || !raf) return;
    pr = requestAnimationFrame(() => { pr = 0; const r = eye.getBoundingClientRect(), dx = ptrX - (r.left + r.width / 2), dy = ptrY - (r.top + r.height * 0.5), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 400); pupil.style.transform = `translate(${((dx / d) * 10 * k).toFixed(1)}px, ${((dy / d) * 4 * k).toFixed(1)}px)`; });
  }, { passive: true });
  const blink = () => { if (motionOn() && !document.hidden && raf && !active) { lid.classList.remove("blink"); void lid.getBBox(); lid.classList.add("blink"); } setTimeout(blink, 4000 + Math.random() * 5000); };
  setTimeout(blink, 5000);
})();
