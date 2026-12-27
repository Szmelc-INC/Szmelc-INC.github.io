/* Szmelc.INC — the Oracle: the eye in the triangle, its symbols on two counter-rotating rings, and the hum.
   Rings and symbols are a spring system: symbols arrive from outside the view and settle into orbit. Every symbol has a soul
   (souls.js): its own pitch, colour, time to resonance (15 s to 3 min), figures and geometry of space. Hovering one builds its drone;
   the orbits, the triangle and the page answer in its rhythm, the figures climb from two dimensions up, until the view opens into
   hyperbolic space (WebGL2: a {p,q} tiling of the Poincaré disk whose tiles are windows into a raymarched pseudo-Kleinian crystal).
   Up to five symbols can be picked at once: everything above is then a drifting blend of their souls. */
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
  const { souls, figure, ringTable, M, D: DIM } = window.szmelcSouls, soulOf = (i) => souls[symbols[i].s], tone = (i) => soulOf(i).f * 4, MAX = 5;
  Object.values(souls).forEach((s) => {                                         // shades of one colour; how fast its frequency shakes what you see
    const n = parseInt(s.c.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255]; s.rgb = rgb.map((x) => x / 255);
    s.pale = `rgb(${rgb.map((x) => Math.round(x + (255 - x) * 0.55)).join(" ")})`; s.hz = 0.16 * Math.pow(s.f / 36.7, 1.9); s.glyphs = Array.from(s.g);
  });
  const YT = "https://www.youtube.com/watch?v=";
  const COMBOS = [
    { seq: ["∞", "0", "0", "0"], id: "QHc3LWZcHi0", title: "AlgoRytmy — Nieskończoność i zero" },
    { seq: ["Ψ", "∫", "Ψ"], id: "AzGHUTuEFW8", title: "AlgoRytmy — Fale Prawdopodobieństwa" },
    { seq: ["Σ", "λ", "Ψ"], id: "3vRO3TSjrxc", title: "AlgoRytmy — Superpozycja" },
    { seq: ["Σ", "∫", "∂", "∇"], id: "LoZFi-R0xvE", title: "AlgoRytmy — Matematyka" },
    { seq: ["Δ", "Δ"], id: "KgrNmv6FySA", title: "AlgoRytmy — Delta-V" },
  ];


  /* ---------------- the hum: every symbol has its own voice; a chord of up to five; depth unlocks layers ---------------- */
  const hum = (() => {
    let bus = null; const on = new Map();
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
      const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); let y = 0; for (let k = 0; k < nd.length; k++) { y += 0.04 * (Math.random() * 2 - 1 - y); nd[k] = y * 6; }
      return (bus = { c, lim, nb, rooms: [room(1.8, 2.2, 0.6), room(5.5, 2.6, 0.18), room(3.2, 1.4, 0.08)] });
    };
    const start = (i, lead) => {
      const b = setup(); if (!b) return null;
      const c = b.c, S0 = soulOf(i), f = S0.f, all = [], node = (n, set = {}) => { for (const k in set) (n[k] instanceof AudioParam ? (n[k].value = set[k]) : (n[k] = set[k])); return n; };
      const gain = (g) => node(c.createGain(), { gain: g });
      const osc = (f, type, to, det = 0) => { const o = node(c.createOscillator(), { type, frequency: f, detune: det }); if (to) o.connect(to); o.start(); all.push(o); return o; };
      const noise = (to) => { const n = c.createBufferSource(); n.buffer = b.nb; n.loop = true; n.connect(to); n.start(); all.push(n); };
      const r = (k) => rnd(i, k);
      const out = gain(0), trem = gain(1), lp = node(c.createBiquadFilter(), { type: "lowpass", frequency: 170, Q: 0.7 + r(1) * 6 }), send = gain(0.15 + r(2) * 0.4), pan = c.createStereoPanner();
      lp.connect(trem).connect(pan).connect(out).connect(b.lim); out.connect(send).connect(b.rooms[S0.rm]);
      if (i % 3 === 1) { const dl = node(c.createDelay(1.2), { delayTime: 0.13 + r(3) * 0.6 }), fb = gain(0.32 + r(4) * 0.3), wet = gain(0.4); trem.connect(dl).connect(fb).connect(dl); dl.connect(wet).connect(out); }
      const lfo = osc(S0.tr, ["sine", "triangle", "sine", "sawtooth"][i % 4]), depth = gain(0); lfo.connect(depth).connect(trem.gain);
      const pg = gain(0.5); osc(0.05 + r(6) * 0.16, "sine", pg); pg.connect(pan.pan);
      const body = gain(1), osc2 = []; body.connect(lp);                        // osc2: everything that follows the pitch
      const put = (ratio, type, g, det) => { const w = gain(g); w.connect(body); osc2.push(osc(f * ratio, type, w, det)); return w; };
      // its own spectrum, then one of nine ways to sing it
      put(1, "sine", 0.8); put(1.0035 + r(7) * 0.012, "sine", 0.5); S0.p.forEach(([q, g], k) => put(q, "sine", g, k * 2));
      const kind = S0.v, bp = (q, Q) => node(c.createBiquadFilter(), { type: "bandpass", frequency: q, Q });
      if (kind === 0) { [2.756, 5.404].forEach((q, k) => { const w = put(q, "sine", 0), l = gain(0.1 / (k + 1)); osc(S0.tr * (k + 1.5), "sine", l); l.connect(w.gain); }); }                  // glass: partials that breathe
      if (kind === 1) [-11, 0, 9].forEach((d) => put(2, "sawtooth", 0.15, d + r(8) * 5));                                                                                                // strings
      if (kind === 2) { const mg = gain(f * (1.2 + r(8) * 1.4)), w = gain(0.4); osc(f * (1.2 + r(9)), "sine", mg); mg.connect(osc(f * 2, "sine", w).frequency); w.connect(body); }        // metal (FM)
      if (kind === 3) { const s = gain(0.7); [-7, 6].forEach((d) => osc(f * 2, "sawtooth", s, d)); [[320, 9], [870, 11], [2240, 14]].forEach(([q, Q], k) => { const w = gain(0.8 / (k + 1)); s.connect(bp(q * (0.75 + r(8 + k) * 0.6), Q)).connect(w).connect(trem); }); }   // a throat
      if (kind === 4) { const rm = gain(0), w = gain(0.55); osc(f * 3, "triangle", rm); osc(f * (1.5 + r(9)), "sine").connect(rm.gain); rm.connect(w).connect(body); }                  // ring modulation
      if (kind === 5) { const ph = [0, 1, 2, 3].map((k) => node(c.createBiquadFilter(), { type: "allpass", frequency: 260 * (k + 1) })), s = gain(0.2), lg = gain(420); osc(0.09 + r(9) * 0.2, "sine", lg); ph.forEach((p) => lg.connect(p.frequency)); osc(f * 2, "square", s, 5); s.connect(ph[0]); ph.reduce((p, q) => (p.connect(q), q)); ph[3].connect(body); s.connect(body); }   // phaser
      if (kind === 6) { const s = gain(0.5), q = bp(f * 6, 5), lg = gain(f * 4); osc(f, "sawtooth", s, -5); osc(f * 1.002, "sawtooth", s, 6); osc(0.07 + r(8) * 0.1, "sine", lg); lg.connect(q.frequency); s.connect(q).connect(body); }   // a bow, slowly turned
      if (kind === 7) { const w = gain(0.2), sm = node(c.createBiquadFilter(), { type: "lowpass", frequency: 40 }), lg = gain(0.2); osc(S0.tr * 1.5, "square", sm); sm.connect(lg).connect(w.gain); osc(f * 4, "triangle", w); osc(f * 6.01, "sine", w); w.connect(body); }   // pulses
      if (kind === 8) [2, 3.01, 5].forEach((q, k) => { const w = gain(3.2 / (k + 1)); const z = bp(f * q, 38); noise(z); z.connect(w).connect(trem); });                                    // breath
      const layers = [], layer = (at, max, build) => { const g = gain(0); g.connect(lp); build(g); layers.push({ at, max, g: g.gain }); };
      layer(0.1, 0.7, (g) => osc2.push(osc(f / 2, "sine", g)));
      layer(0.2, 0.4, (g) => { osc2.push(osc(f * 1.5, "triangle", g), osc(f * 1.503, "sine", g)); });
      const shep = [], shG = gain(0); shG.connect(trem);
      if (lead) {
        layer(0.33, 0.22, (g) => [-19, -8, 8, 21].forEach((d) => osc2.push(osc(f * 4, "sawtooth", g, d))));
        layer(0.6, 0.2, noise);
        layer(0.76, 0.28, (g) => { const s2 = gain(1); [2, 3, 4, 6].forEach((k) => osc2.push(osc(f * k, "sawtooth", s2, k * 3))); [410, 990, 2600].forEach((q) => s2.connect(bp(q * (0.8 + r(11) * 0.4), 10)).connect(g)); });
        // an endless descent (Shepard tone): seven octaves that keep sinking and never arrive
        for (let k = 0; k < 7; k++) { const w = gain(0); w.connect(shG); shep.push({ o: osc(60, "sine", w), g: w.gain }); }
      }
      return { c, i, f, lead, out, lp, depth, lfo, pg, send, layers, shG, shep, osc2, all, d0: 0.08 + r(10) * 0.5, r0: S0.tr, s0: send.gain.value, ph: 0, t: c.currentTime };
    };
    const kill = (v, fade) => {
      const now = v.c.currentTime; v.out.gain.cancelScheduledValues(now); v.out.gain.setTargetAtTime(0, now, fade);
      setTimeout(() => { v.all.forEach((o) => { try { o.stop(); o.disconnect(); } catch (e) {} }); v.out.disconnect(); v.send.disconnect(); }, fade * 6500);
    };
    const chord = (ids) => {                                  // the first one leads: it alone has every layer
      for (const [i, v] of on) if (!ids.includes(i) || v.lead !== (i === ids[0])) { kill(v, 0.45); on.delete(i); }
      ids.forEach((i, k) => { if (!on.has(i)) { const v = start(i, k === 0); if (v) on.set(i, v); } });
    };
    const set = (L, open, weight) => {                        // L: 0..1 to full resonance, open: 0..1 past it
      const n = on.size; if (!n) return;
      on.forEach((v) => {
        const now = v.c.currentTime, w = weight(v.i), to = (p, x, k = 0.25) => p.setTargetAtTime(x, now, k);
        to(v.out.gain, (0.045 + 0.32 * Math.pow(L, 0.9) + open * 0.1) * (n > 1 ? (0.35 + 0.9 * w) / Math.pow(n, 0.35) : 1), 0.5);
        to(v.lp.frequency, (170 + v.f) * (1 + 9 * L * L) * (1 + 0.35 * L * Math.sin(now * 0.7 + v.i)) + open * 1500, 0.3);
        to(v.lfo.frequency, v.r0 * (1 + L * 1.4 + 0.4 * L * Math.sin(now * 0.23)), 0.4);
        to(v.depth.gain, Math.min(0.6, v.d0 * 0.5 + L * 0.35) * (1 - open * 0.4), 0.4);
        to(v.pg.gain, 0.15 + L * 0.7); to(v.send.gain, v.s0 + L * 0.6 + open * 0.4, 0.5);
        v.layers.forEach((l) => to(l.g, l.max * smooth(l.at, l.at + 0.12, L), 0.6));
        const bend = -L * L * 200 - open * 260 + 30 * L * Math.sin(now * 0.31 + v.i);   // cents: it sinks as you go
        v.osc2.forEach((o, k) => to(o.detune, bend + ((k * 37) % 17) - 8 + 18 * L * Math.sin(now * (0.2 + k * 0.07)), 0.5));
        if (!v.lead) return;
        const dt = Math.min(0.2, now - v.t); v.t = now; v.ph = (v.ph + dt * (0.03 + 0.05 * L)) % 1;
        to(v.shG.gain, 0.32 * smooth(0.46, 0.68, L), 0.8);
        v.shep.forEach((s, k) => { const p = (k + 1 - v.ph) / 7, amp = Math.exp(-Math.pow((p - 0.45) / 0.2, 2)); s.o.frequency.setValueAtTime((v.f / 2) * Math.pow(2, p * 6.4), now); to(s.g, p > 0.985 || p < 0.02 ? 0 : amp, 0.08); });
      });
    };
    const stop = (fade = 0.7) => { on.forEach((v) => kill(v, fade)); on.clear(); };
    const pluck = (i, k = 1) => {                             // the click: the symbol's own note, two octaves up, in its own timbre and room
      const b = setup(); if (!b) return; const c = b.c, now = c.currentTime, f = tone(i) * k, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), s = c.createGain(), vb = c.createOscillator(), vg = c.createGain();
      o.type = ["triangle", "sine", "square", "sawtooth"][i % 4]; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * soulOf(i).p[0][0];
      const peak = [0.05, 0.06, 0.016, 0.014][i % 4]; vb.frequency.value = 3 + rnd(i, 1) * 6; vg.gain.value = rnd(i, 2) * 14; vb.connect(vg); vg.connect(o.detune);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(peak * k, now + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7 + rnd(i, 3));
      g2.gain.value = 0.35; s.gain.value = 0.5 + rnd(i, 4); o.connect(g); o2.connect(g2).connect(g); g.connect(b.lim); g.connect(s).connect(b.rooms[soulOf(i).rm]);
      [o, o2, vb].forEach((x) => { x.start(now); x.stop(now + 2); });
    };
    return { chord, set, stop, pluck, setup, get on() { return on.size > 0; } };
  })();

  /* ---------------- symbols: bodies on springs ---------------- */
  symbols = symbols.filter((x) => souls[x.s]);
  const bondG = mk("g", { class: "bonds" }, trailG);
  const seals = symbols.map((sym, i) => {
    const g = mk("g", { class: "sig", tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": `${sym.s} ${sym.n}: ${sym.m}` }, sigG), soul = soulOf(i);
    mk("rect", { x: -17, y: -17, width: 34, height: 34, class: "sig-hit" }, g);
    mk("text", { class: "sig-t", "text-anchor": "middle", "dominant-baseline": "central" }, g).textContent = sym.s;
    g.style.setProperty("--c", soul.c);
    const trail = mk("path", { class: "trail" }, trailG); trail.style.stroke = soul.c;
    return { g, sym, i, soul, trail, w: 0, ring: i % 5 === 1 || i % 5 === 3 ? 0 : 1, x: 0, y: 0, vx: 0, vy: 0, home: false, at: 0, p: Math.random() * 9 };
  });
  [0, 1].forEach((r) => { const on = seals.filter((s) => s.ring === r); on.forEach((s, k) => { s.base = (k / on.length) * TAU - Math.PI / 2 + r * 0.2; }); });
  const ringEl = [0, 1].map((r) => $(`[data-ring="${r}"]`, eye)), turn = [0, 0];
  let clock = 0, jolt = 0, active = null, heard = 0, L = 0, open = 0, held = false, focusHold = false, ptrX = -1e4, ptrY = -1e4, phase = "off", began = 0;

  /* The blend: whoever you listen to plus everyone picked, five at most. Weights drift, so the mixture keeps visiting each soul and
     everything in between. */
  let picked = [], team = [], dur = 60;
  const gather = () => {
    if (active) team = [active, ...picked.filter((s) => s !== active)].slice(0, MAX); else if (L <= 0) team = [];
    if (!team.length) return;
    dur = Math.exp(team.reduce((a, s) => a + Math.log(s.soul.d), 0) / team.length);
    let sum = 0; team.forEach((s, k) => { s.w = 0.05 + Math.pow(0.5 + 0.5 * Math.sin((clock / 1000) * (0.23 + s.i * 0.013) + (k / team.length) * TAU), 3) + (s === active ? 0.22 : 0); sum += s.w; });
    team.forEach((s) => { s.w /= sum; });
  };
  const blend = (fn) => team.reduce((a, s) => a + s.w * fn(s.soul), 0);
  const CALM = [{ w: 1, soul: { wm: [[3, 0.055, 1.3], [5, 0.045, -1.9], [8, 0.03, 2.7]] } }];
  const wave = (r, a, amp) => { const t = clock / 1000, s = r ? 1 : -1; let x = 0; for (const m of team.length ? team : CALM) for (const [n, h, v] of m.soul.wm) x += m.w * h * Math.sin(n * a + t * v * s); return x * amp; };
  const chaos = () => Math.pow(smooth(0.06, 1, L), 1.4) * 1.5 + jolt;
  const place = (s) => s.g.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`);
  // A point of a ring: circle → the blend's own curve → that curve tilted out of the page like a gyroscope
  const orbit = (r, a, c) => {
    const R = RAD[r] * (1 + (c > 0.01 ? wave(r, a, c) : 0)); let x = Math.cos(a), y = Math.sin(a);
    const m = team.length ? smooth(0.07, 0.34, L) * 0.94 : 0;
    if (m > 0) {
      const u = (((a / TAU) % 1) + 1) % 1 * 240, i = Math.floor(u), f = u - i; let p = 0, q = 0;
      for (const s of team) { const t = ringTable(s.sym.s, r), k = i * 2; p += s.w * (t[k] + (t[k + 2] - t[k]) * f); q += s.w * (t[k + 1] + (t[k + 3] - t[k + 1]) * f); }
      x += (p * 1.08 - x) * m; y += (q * 1.08 - y) * m;
      const tilt = smooth(0.36, 0.8, L) * 1.15 * Math.sin(clock / (r ? 2900 : 2100) + r * 2);
      if (tilt) { const e = clock / (r ? 9000 : -7000), ce = Math.cos(e), se = Math.sin(e), along = x * ce + y * se, up = -x * se + y * ce, z = up * Math.sin(tilt), k = 1 / (1 - z * 0.3), v = up * Math.cos(tilt); x = (along * ce - v * se) * k; y = (along * se + v * ce) * k; }
    }
    return [CX + R * x, CY + R * y];
  };
  const target = (s, c) => orbit(s.ring, s.base + turn[s.ring] + (c > 0.05 ? c * 0.35 * Math.sin(clock / 1400 + s.p * 3) : 0), c);
  const drawRings = (c) => ringEl.forEach((el, r) => {
    let d = ""; const n = L > 0.06 ? 240 : c > 0.02 ? 120 : 72;
    for (let k = 0; k < n; k++) { const p = orbit(r, (k / n) * TAU, c); d += `${k ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }
    el.setAttribute("d", d + "Z"); if (r) el.style.strokeDashoffset = (turn[1] * 200).toFixed(1);
    el.style.stroke = team.length && L > 0.04 ? team[r % team.length].soul.c : "";
  });
  const ping = (s) => { const c = mk("circle", { class: "ping", cx: s.x, cy: s.y, r: 6 }, trailG); c.style.stroke = s.soul.c; setTimeout(() => c.remove(), 700); };
  // threads between the picked ones
  const bonds = () => {
    const n = picked.length < 2 ? 0 : picked.length === 2 ? 1 : picked.length;
    while (bondG.children.length > n) bondG.lastChild.remove(); while (bondG.children.length < n) mk("line", { class: "bond" }, bondG);
    for (let k = 0; k < n; k++) { const a = picked[k], b = picked[(k + 1) % picked.length], l = bondG.children[k]; l.setAttribute("x1", a.x.toFixed(1)); l.setAttribute("y1", a.y.toFixed(1)); l.setAttribute("x2", b.x.toFixed(1)); l.setAttribute("y2", b.y.toFixed(1)); l.style.stroke = a.soul.c; }
  };

  let opened = 0, timers = [];
  const summon = () => {
    timers.forEach(clearTimeout); timers = []; L = open = 0; jolt = 0; team = [];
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
    const c = chaos(), n = Math.max(1, Math.ceil(dt / 8)), h = dt / n / 1000, wild = smooth(0.25, 1, L), t = clock / 1000, sw = blend((s) => s.sw) || 0;
    turn[0] += dt * SPIN[0] * (1 + c * 9 * (0.4 + Math.abs(sw))); turn[1] += dt * SPIN[1] * (1 + c * 7 * (0.4 + Math.abs(sw)));
    seals.forEach((s) => {
      if (clock < s.at) return;
      const mine = team.includes(s); s.g.style.opacity = mine ? 1 : (1 - 0.92 * smooth(0.3, 0.9, L)).toFixed(3);   // deep down only the colours that called it stay
      if (s === active) { s.vx = s.vy = 0; return; }                         // the one you listen to holds still
      const [tx, ty] = target(s, c), k = s.home ? 130 - wild * 96 : 30, z = s.home ? 17 - wild * 12 : 5.6;
      let fx = 0, fy = 0; if (wild > 0) for (const m of team) { const w = m.w * wild * wild * 5200, q = TAU * m.soul.hz; fx += w * Math.sin(t * q * 0.7 + s.p * 5 + s.y * 0.021) * (0.4 + Math.abs(m.soul.mv[0])); fy += w * Math.cos(t * q * 0.55 + s.p * 7 + s.x * 0.019) * (0.4 + Math.abs(m.soul.mv[1])); }
      for (let q = 0; q < n; q++) {
        let ax = k * (tx - s.x) - z * s.vx + fx, ay = k * (ty - s.y) - z * s.vy + fy;
        if (wild > 0) { const g = wild * 24 * sw * (s.ring ? -1 : 1); ax -= (s.y - CY) * g; ay += (s.x - CX) * g; }
        s.vx += ax * h; s.vy += ay * h; s.x += s.vx * h; s.y += s.vy * h;
      }
      if (!s.home && Math.hypot(tx - s.x, ty - s.y) < 16) { s.home = true; s.g.style.pointerEvents = ""; jolt = Math.min(0.9, jolt + 0.22); ping(s); sfx.thud(s.i); if (seals.every((x) => x.home)) eye.classList.add("lit-up"); }
      const sp = Math.hypot(s.vx, s.vy);
      s.trail.setAttribute("d", sp > 130 && mine | (L < 0.6) ? `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${(s.x - s.vx * 0.055).toFixed(1)} ${(s.y - s.vy * 0.055).toFixed(1)}` : "");
      place(s);
    });
    drawRings(c); bonds();
  };


  /* ---------------- listening ---------------- */
  const info = $("[data-or-info]", panel), idle = $("[data-or-idle]", panel), secEl = $("[data-or-sec]", panel), bar = $("[data-or-bar]", panel), lvl = $("[data-or-level]", panel), LV = lines("levels"), AT = [0, 0.1, 0.23, 0.4, 0.6, 0.8, 1];
  const head = clamp((Number(new URLSearchParams(location.search).get("trip")) || 0) / 100);   // ?trip=80 starts at 80% of the way
  const sing = () => { gather(); hum.chord(team.map((s) => s.i)); };
  const listen = (o) => {
    if (active === o || !o.home) return;
    if (active && !focusHold) { const r = active.g.getBoundingClientRect(); if (heard > 3 || Math.hypot(ptrX - r.left - r.width / 2, ptrY - r.top - r.height / 2) < 30) return; }   // symbols rushing past cannot steal you
    if (active) active.g.classList.remove("on");
    active = o; held = true; heard = 0; L = Math.max(head, L * 0.25); o.g.classList.add("on");
    $("[data-t-s]", info).textContent = o.sym.s; $("[data-t-n]", info).textContent = o.sym.n; $("[data-t-m]", info).textContent = o.sym.m; $("[data-t-u]", info).textContent = o.sym.u;
    info.style.setProperty("--c", o.soul.c); info.hidden = false; idle.hidden = true;
    sing();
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
  window.addEventListener("keydown", (e) => { if (e.key !== "Escape" || !raf) return; if (active) { const a = active; release(); a.g.blur(); L = Math.min(L, 0.33); } else clearPicked(); });
  window.addEventListener("pointermove", (e) => { ptrX = e.clientX; ptrY = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { ptrX = ptrY = -1e4; });
  window.addEventListener("blur", release);

  /* ---------------- picking and dialling: a click picks a symbol (up to five) or lets it go; the last clicks are the number ---------------- */
  const sayEl = $("[data-or-say]", panel), numEl = $("[data-or-num]", panel);
  const say = (k) => { sayEl.textContent = pickLine(k); sayEl.dataset.k = k; if (motionOn()) { sayEl.classList.remove("in"); void sayEl.offsetWidth; sayEl.classList.add("in"); } };
  let seq = [], seqTimer = 0;
  const paintNum = (cls = "") => {
    const tail = seq.slice(-4); numEl.className = "or-num " + cls;
    numEl.replaceChildren(...Array.from({ length: 4 }, (_, k) => { const b = document.createElement("b"); const o = tail[k]; if (o) { b.textContent = o.sym.s; b.style.setProperty("--c", o.soul.c); b.className = "on"; } else b.textContent = "·"; return b; }));
  };
  const mark = (o, on) => { o.g.classList.toggle("lit", on); o.g.setAttribute("aria-pressed", String(on)); };
  const drop = (o) => { picked = picked.filter((x) => x !== o); mark(o, false); };
  const pick = (o) => { if (picked.includes(o)) return; if (picked.length === MAX) drop(picked[0]); picked.push(o); mark(o, true); ping(o); };
  const clearPicked = () => { picked.slice().forEach(drop); bonds(); seq = []; paintNum(); };
  const cast = (o) => {
    clearTimeout(seqTimer); buzz(10, null);
    if (picked.includes(o)) { drop(o); hum.pluck(o.i, 0.5); } else { pick(o); hum.pluck(o.i); }
    seq = [...seq, o].slice(-6);
    const n = COMBOS.findIndex((c) => c.seq.length <= seq.length && c.seq.every((x, k) => x === seq[seq.length - c.seq.length + k].sym.s));
    if (n >= 0) {
      const c = COMBOS[n], call = seq.slice(-c.seq.length);
      window.open(YT + c.id, "_blank", "noopener");                          // must run inside the click
      call.forEach(pick); sfx.fanfare(call.map((x) => tone(x.i)));
      eye.classList.remove("cast"); void eye.offsetWidth; eye.classList.add("cast"); jolt = 0.8;
      const box = $("[data-cast]", eye); box.textContent = "▶ " + c.title; box.hidden = false; clearTimeout(box._t); box._t = setTimeout(() => { box.hidden = true; }, 4200);
      announce(c.title); seq = call; paintNum("ok"); say("hit"); earn(n); seq = []; seqTimer = setTimeout(() => paintNum(), 1800);
    } else {
      const near = COMBOS.some((c) => [3, 2].some((k) => k < c.seq.length && k <= seq.length && seq.slice(-k).every((x, j) => x.sym.s === c.seq[j])));
      paintNum(); say(near ? "near" : seq.length > 1 ? "miss" : "idle"); seqTimer = setTimeout(() => { seq = []; paintNum(); say("idle"); }, 7000);
    }
    bonds(); if (active) sing();
  };

  /* ---------------- the furniture is hidden: every answered call brings back one random piece ---------------- */
  const bits = $$("[data-or-bit]", panel);
  const furnish = (fresh) => bits.forEach((b) => { const on = won.s.includes(b.dataset.orBit); b.classList.toggle("off", !on); b.classList.toggle("fresh", b.dataset.orBit === fresh); });
  const reveal = () => { const left = bits.map((b) => b.dataset.orBit).filter((k) => !won.s.includes(k)); if (!left.length) return; const k = left[(Math.random() * left.length) | 0]; won.s.push(k); furnish(k); };

  /* ---------------- relics: what the set has earned; kept between visits ---------------- */
  let won; try { won = JSON.parse(store.get("oracle")) || {}; } catch (e) { won = {}; }
  won.f = won.f || []; won.n = won.n || 0; won.s = won.s || [];                                     // f: numbers found, n: answered calls, d: reached the depth, s: pieces of the page brought back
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
  const earn = (k) => { if (!won.f.includes(k)) won.f.push(k); won.n++; reveal(); save(); relics(k); };
  $("[data-or-reset]", panel).addEventListener("click", () => { won = { f: [], n: 0, s: [] }; save(); relics(); furnish(); buzz(6); });
  relics(); furnish(); paintNum();

  /* ---------------- the breakthrough: letters turn into mathematics, then space opens ---------------- */
  let texts = null, morphAt = 0;
  const morph = (k, now) => {
    const MATH = team.length ? team.flatMap((s) => s.soul.glyphs) : ["·"];
    if (k <= 0) { if (texts) { texts.forEach(([n, s]) => { if (n._m) { n.data = s; n._m = 0; } }); texts = null; } return; }
    if (now - morphAt < 130) return; morphAt = now;
    if (!texts) { texts = []; const w = document.createTreeWalker($(".shell"), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() && n.parentElement.offsetParent && !n.parentElement.closest("script,style,svg,.st-clock,[data-or-num],[data-or-say],.or-hum,.or-warn,.settings") ? 1 : 2) }); while (w.nextNode()) texts.push([w.currentNode, w.currentNode.data]); }
    texts.forEach(([n, s]) => { if (n._m && Math.random() > 0.35) return; let o = ""; for (const ch of s) o += ch.trim() && Math.random() < k * 0.85 ? MATH[(Math.random() * MATH.length) | 0] : ch; n.data = o; n._m = 1; });
  };
  const FS = `#version 300 es
precision highp float;
uniform vec2 R, C; uniform float t, L, B, S, Z; uniform vec2 PQ; uniform vec4 Q; uniform int N; uniform vec3 G[5]; uniform vec4 KA[5], KB[5], KC[5]; out vec4 o;
#define PI 3.14159265
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// Whose tile is it? Every tile belongs to one symbol of the blend and leans towards the next one.
int me=0, nx=0; float lean=0.; vec4 kA, kB, kC;
void own(float id){ me=int(mod(id,float(N))); nx=(me+1)%N; lean=N>1?smoothstep(.35,1.,.5+.5*sin(t*.19+id*.9))*.85:0.; kA=mix(KA[me],KA[nx],lean); kB=mix(KB[me],KB[nx],lean); kC=mix(KC[me],KC[nx],lean); kC.x=KC[me].x; }
// Shades of the tile's own colour, then of its neighbour's; one passes into the other only through darkness, so hues never blur into a third
vec3 pal(float x){ x=fract(x)*6.; int i=int(x); float f=fract(x); f=f*f*(3.-2.*f); vec3 a=G[me], b=G[nx];
  vec3 s[6]=vec3[6](a*.05,a,mix(a,vec3(1.),.5),b*.05,b*.6,mix(b,vec3(1.),.22)); return mix(s[i],s[(i+1)%6],f); }
vec3 tint(float k){ return mix(G[me],vec3(1.),k); }
vec2 mob(vec2 z, vec2 a){ vec2 n=z-a, d=vec2(1.-(a.x*z.x+a.y*z.y), -(a.x*z.y-a.y*z.x)); return vec2(n.x*d.x+n.y*d.y, n.y*d.x-n.x*d.y)/dot(d,d); }
// reflect z into the fundamental triangle of the {p,q} tiling: mirrors at angle 0, pi/p and a circle orthogonal to the unit circle
vec2 fold(vec2 z, int m, out float n, out float e){
  float w=PI/PQ.x, sp=sin(w), cq=cos(PI/PQ.y), k=1./sqrt(max(cq*cq-sp*sp,1e-4)), d=cq*k, r=sp*k; n=0.; vec2 c=vec2(d,0.);
  for(int i=0;i<m;i++){ float a=mod(atan(z.y,z.x)+w,2.*w)-w; if(a<0.) n+=1.; a=abs(a); z=length(z)*vec2(cos(a),sin(a)); vec2 v=z-c; float l=dot(v,v); if(l>=r*r) break; z=c+v*r*r/l; n+=1.; }
  e=min(min(abs(z.y),abs(z.x*sin(w)-z.y*cos(w))),abs(length(z-c)-r)); return z; }
// pseudo-Kleinian group: box folds and sphere inversions, in four dimensions
float trap;
float de(vec3 p){ if(kC.x>1.5){ float w=PI/kC.x, a=abs(mod(atan(p.y,p.x)+w,2.*w)-w); p.xy=length(p.xy)*vec2(cos(a),sin(a)); }   // corridors with as many walls as the symbol asks for
  vec3 cs=kA.xyz; p=abs(mod(p-cs,4.*cs)-2.*cs)-cs; vec4 q=vec4(p,.22*sin(t*.11)); float a=kB.y+.1*sin(t*.07); q.xw*=rot(a); q.yw*=rot(a*1.3); float s=1.; trap=9.;
  vec4 c4=vec4(cs,.8); for(int i=0;i<7;i++){ q=2.*clamp(q,-c4,c4)-q; float r2=dot(q,q), k=max(kB.x/r2,1.); q*=k; s*=k; trap=min(trap,r2); }
  float xy=length(q.xy); return .42*max(xy-kA.w, abs(xy*q.z)/max(length(q),1e-3))/s; }
vec3 normal(vec3 p, float h){ vec2 e=vec2(h,0.); float d=de(p); return normalize(vec3(de(p+e.xyy)-d,de(p+e.yxy)-d,de(p+e.yyx)-d)+1e-6); }
// march; returns distance or -1, g gathers light near surfaces
float march(vec3 ro, vec3 rd, float d, int m, float far, out float g){ g=0.; for(int i=0;i<m;i++){ float h=de(ro+rd*d); g+=exp(-h*30.); if(h<.0007*(1.+d*2.)) return d; d+=h; if(d>far) break; } return -1.; }
vec3 gem(vec3 p, vec3 n, vec3 rd, float d, float id){                                       // thin film: colour from orbit, angle and thickness
  float fr=pow(1.-abs(dot(n,rd)),2.); vec3 ld=normalize(vec3(.4,.75,-.55)); float df=.5+.5*dot(n,ld), sp=pow(max(dot(reflect(rd,n),ld),0.),32.);
  return pal(trap*.95+fr*.6+d*.13+id*.05+t*.018)*(.05+.62*df*df*df)+pal(trap*.5+.45+d*.05+t*.013)*fr*.95+tint(.6)*sp*1.3; }
void main(){
  vec2 u=(gl_FragCoord.xy-C)/S; float r0=length(u); vec2 z=u;
  z+=Q.z*L*vec2(sin(u.y*Q.x+t*Q.w),cos(u.x*Q.y-t*Q.w*.8));                                    // the plane breathes
  float l=length(z); if(l>1.) z/=l*l;                                                     // outside the disk: its mirror image
  z=mob(z,(.25+.4*L)*vec2(cos(t*.13),sin(t*.17))*smoothstep(.1,.6,L)); z*=rot(t*.06);
  float b=1.-dot(z,z), n,e; vec2 w=fold(z,26,n,e); own(n);
  float fade=smoothstep(.0,.10,b), x=max(smoothstep(.72,1.,L)*.6,B);
  float line=(exp(-e*(150.-60.*L))*1.2+exp(-e*26.)*.22*(1.-x))*mix(1.,.55,x);
  vec3 hue=mix(G[me],pal(.05+n*.03+t*.021+.22*r0),.55);
  vec3 col=mix(G[me],mix(hue,tint(.7),.25*x),smoothstep(.3,.75,L))*line*fade*smoothstep(.12,.5,L);
  // inside each tile: an inversion fractal, so every triangle holds the whole again
  float m=smoothstep(.42,.85,L)*(1.-.75*x);
  if(m>0.){ vec2 k=w*2.7+.12*vec2(sin(t*.19),cos(t*.23)); float tr=9., sm=0.; for(int i=0;i<8;i++){ k=abs(k)/clamp(dot(k,k),.06,9.)-(kB.zw+vec2(.09*sin(t*.11),.08*cos(t*.13))); float q=abs(length(k)-.62); tr=min(tr,q+.015*float(i)); sm+=exp(-5.*q); }
    col+=pal(tr*1.2+n*.06-t*.03+sm*.07)*(exp(-tr*16.)*1.3+sm*.03)*m*fade; }
  // past the threshold every tile is a window, each at its own angle, into the same crystal
  if(x>.01){ float n2,e2; vec2 f=fold(z,4+int(3.*B),n2,e2); own(n2); float s2=mod(n2,2.)>.5?1.:-1.;
    vec2 q=mix(u*.5,f*kC.y*(1.7+.45*sin(t*.09)),.55+.4*sin(t*.037)*(1.-B)+.25*B); q*=rot(s2*t*.05*kC.w+n2*.03);
    vec3 ro=vec3(.42*sin(t*.10),.36*cos(t*.083),Z), rd=normalize(vec3(q,1.1-.3*B)); rd.xz*=rot(.5*sin(t*.061)); rd.xy*=rot(t*.045*kC.w); rd.yz*=rot(.4*sin(t*.047));
    float g,g2; float d=march(ro,rd,.38,90,11.,g); vec3 c3=pal(t*.013+n2*.05+.1)*g*.0035;
    if(d>0.){ vec3 p=ro+rd*d, nn=normal(p,.0011*(1.+d)); de(p); c3+=gem(p,nn,rd,d,n2)*exp(-d*.13);
      vec3 r2=reflect(rd,nn); float d2=march(p+nn*.004,r2,.012,36,4.,g2);                     // one bounce: facets that hold other facets
      if(d2>0.){ vec3 p2=p+r2*d2, n3=normal(p2,.002*(1.+d2)); de(p2); c3+=gem(p2,n3,r2,d+d2,n2+2.)*exp(-d2*.6)*.5; }
      vec3 r3=refract(rd,nn,.72); if(dot(r3,r3)<.1) r3=rd; float d3=march(p,r3,.16,44,6.,g2);    // and the stone is clear: what lies behind shines through
      if(d3>0.){ vec3 p3=p+r3*d3, n3=normal(p3,.002*(1.+d3)); de(p3); c3+=gem(p3,n3,r3,d+d3,n2+5.)*exp(-d3*.3)*.6; } }
    c3+=tint(.55)*exp(-r0*r0*9.)*.22*B;                                                // the light at the centre
    col=mix(col,c3*1.15+col*.26,x)*mix(1.,.35+.65*fade,x); col+=tint(.5)*exp(-b*b*9000.)*x*.9; }   // and the horizon, infinitely far away
  float reach=mix(.35,7.,pow(smoothstep(.1,1.,L),2.6)); col*=smoothstep(reach,reach*.45,r0);
  // tone mapping on brightness alone, so the hue stays exactly the symbol's
  float v=max(col.r,max(col.g,col.b))+1e-5, w1=1.-exp(-v*1.7); w1=mix(w1,w1*w1*(3.-2.*w1),.65+.35*x); col=mix(col/v,vec3(1.),smoothstep(1.8,7.,v)*.28)*w1; o=vec4(col,1.); }`;
  let gl = null, U = null, canvas = null, wires = null, wctx = null, res = 0.75, slow = 0, tripT = 0, fly = 0;
  const openGl = () => {
    if (canvas) return; canvas = document.createElement("canvas"); canvas.className = "hyper"; canvas.setAttribute("aria-hidden", "true"); wires = canvas.cloneNode(); wires.classList.add("wires"); document.body.append(canvas, wires); wctx = wires.getContext("2d");
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) return;
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr); U = Object.fromEntries(["R", "C", "t", "L", "B", "S", "Z", "PQ", "Q", "N", "G", "KA", "KB", "KC"].map((k) => [k, gl.getUniformLocation(pr, k)]));
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; });
  };
  // {p,q}: one symbol keeps its own tiling; a blend travels between theirs. The set 1/p + 1/q < 1/2 is convex, so the plane stays hyperbolic on the way
  const tiling = (t) => { const n = team.length, p = t / 10, i = Math.floor(p), f = smooth(0.5, 1, p - i), a = team[i % n].soul.pq, b = team[(i + 1) % n].soul.pq; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };

  /* ---------------- the figure: triangle and tesseract → flat figure → solids of three, four, five… up to eight dimensions ---------------- */
  const PLANES = [[0, 1, 0.09], [0, 2, 0.47], [1, 2, 0.31], [0, 3, 0.37], [2, 3, 0.23], [1, 4, 0.29], [3, 4, 0.19], [0, 5, 0.27], [2, 5, 0.17], [1, 6, 0.21], [4, 6, 0.13], [0, 7, 0.15], [3, 7, 0.25]];
  const angle = PLANES.map(() => 0), late = Float32Array.from({ length: M + 1 }, (_, k) => 0.5 - 0.5 * Math.cos((k / M) * TAU)), P2 = new Float32Array(M * 4), deep = new Float32Array(M);
  let dimNow = 2, aeon = 0, fit = 1;
  const stageOf = (s) => {                                                    // which two figures a symbol is between, and how far
    const K = s.soul.fig.length + 1;
    if (L >= 1 || aeon > 0) { const x = aeon / 7, i = Math.floor(x), n = K - 1, at = (j) => 2 + ((n - 1 + j) % n); return [at(i), at(i + 1), smooth(0.45, 1, x - i)]; }
    const x = clamp((L - 0.07) / 0.93) * K, i = Math.min(K - 1, Math.floor(x)); return [i, i + 1, smooth(0, 0.6, x - i)];
  };
  const drawFigure = (dt, cx, cy, unit, alpha, k0) => {
    const w = innerWidth, h = innerHeight; if (wires.width !== w || wires.height !== h) { wires.width = w; wires.height = h; }
    wctx.clearRect(0, 0, w, h); if (alpha <= 0.01 || !team.length) return;
    if (L >= 1) aeon += dt / 1000; else if (!active) aeon = 0;
    const now = team.map((s) => { const [a, b, f] = stageOf(s), A = figure(s.sym.s, a), B = figure(s.sym.s, b); return { a: A.x, b: B.x, f, w: s.w, dim: A.dim + (B.dim - A.dim) * f }; });
    dimNow = now.reduce((x, m) => x + m.w * m.dim, 0); const spin = blend((s) => 0.5 + 0.5 * s.kc[3]);
    PLANES.forEach(([, j, v], n) => { angle[n] += (dt / 1000) * v * spin * (j === 1 ? 1 : clamp(dimNow - j)) * (1 + L);
      if (j > 1) angle[n] += (Math.round(angle[n] / Math.PI) * Math.PI - angle[n]) * Math.min(1, dt / 900) * (1 - clamp(dimNow - j)); });   // a dimension that closes unwinds, so solids are not left squashed

    const T = Array.from({ length: DIM }, (_, i) => Array.from({ length: DIM }, (_, j) => +(i === j)));      // one rotation for all planes
    PLANES.forEach(([i, j], n) => { if (!angle[n]) return; const c = Math.cos(angle[n]), s = Math.sin(angle[n]); for (let k = 0; k < DIM; k++) { const x = T[i][k], y = T[j][k]; T[i][k] = x * c - y * s; T[j][k] = x * s + y * c; } });
    const R = T.flat(), X = new Float32Array(DIM), top = Math.max(2, Math.ceil(dimNow)), N = team.length;
    // with company, a second echo of the blend is drawn half a turn out of step
    let sum = 0;
    for (let pass = 0; pass < (N > 1 ? 2 : 1); pass++) {
      const size = unit * fit * (pass ? 1.42 : 1), W = pass ? now.map((_, k) => now[(k + 1) % N].w) : now.map((m) => m.w);
      for (let k = 0; k < M; k++) for (let q = 0; q < 2; q++) {
        X.fill(0); const at = (k * 2 + q) * DIM;
        for (let m = 0; m < N; m++) { const g = now[m], f = clamp(g.f * 1.7 - late[k + q] * 0.7), wa = W[m] * (1 - f), wb = W[m] * f; for (let d = 0; d < DIM; d++) X[d] += g.a[at + d] * wa + g.b[at + d] * wb; }
        let z = 1, dep = 0, px = 0, py = 0;
        for (let i = DIM - 1; i >= 0; i--) { let v = 0; for (let d = 0; d < DIM; d++) v += R[i * DIM + d] * X[d]; if (i > 1) { z *= 3 / (3 - clamp(v * z, -1.6, 1.6) * 0.8); if (i === 2) dep = v; } else if (i) py = v * z; else px = v * z; }
        P2[k * 4 + q * 2] = cx + px * size; P2[k * 4 + q * 2 + 1] = cy + py * size; if (!pass) sum += px * px + py * py; if (q) deep[k] += dep; else deep[k] = dep;
      }
      wctx.globalCompositeOperation = root.dataset.theme === "light" ? "source-over" : "lighter"; wctx.lineCap = "round";
      if (!pass && L > 0.3) { wctx.globalCompositeOperation = "source-over"; wctx.strokeStyle = "#000"; wctx.globalAlpha = alpha * 0.4 * smooth(0.3, 0.8, L); wctx.lineWidth = 6 * k0; wctx.beginPath(); for (let k = 0; k < M; k++) { const o = k * 4; wctx.moveTo(P2[o], P2[o + 1]); wctx.lineTo(P2[o + 2], P2[o + 3]); } wctx.stroke(); wctx.globalCompositeOperation = "lighter"; }   // a shadow, so it stands out from the space behind
      for (let m = 0; m < N; m++) for (let near = 0; near < 2; near++) {
        wctx.beginPath(); for (let k = 0; k < M; k++) { if ((k >> 4) % N !== m || (deep[k] >= 0) != near) continue; const o = k * 4; wctx.moveTo(P2[o], P2[o + 1]); wctx.lineTo(P2[o + 2], P2[o + 3]); }
        const s = team[m].soul, a = alpha * (pass ? 0.35 : 1); wctx.strokeStyle = s.c;
        if (near && !pass) { wctx.globalAlpha = a * 0.13; wctx.lineWidth = 7 * k0; wctx.stroke(); }
        wctx.strokeStyle = near && L > 0.2 ? s.pale : s.c; wctx.globalAlpha = a * (near || top < 3 ? 0.85 : 0.45); wctx.lineWidth = (near ? 1.6 : 1.1) * k0 * (1 + 0.4 * L); wctx.stroke();
      }
    }
    // many dimensions fold a figure small and turning flattens it: keep its apparent size (not in the first stage, which must sit on the triangle)
    const want = 1 + (clamp(0.74 / Math.sqrt(sum / (M * 2) + 1e-4), 0.7, 2.1) - 1) * smooth(0.12, 0.3, L); fit += (want - fit) * Math.min(1, dt / 350);
  };

  /* ---------------- the page answers: each frequency sways, shakes, turns, breathes or shears it in its own proportions ---------------- */
  const quake = () => {
    const t = clock / 1000, a = smooth(0.08, 1, L), out = [0, 0, 0, 0, 0]; if (a <= 0) return out;
    for (const s of team) { const m = s.soul, calm = 1 / (0.6 + m.hz); m.mv.forEach((v, k) => { out[k] += s.w * v * Math.sin(t * TAU * m.hz * [1, 0.83, 0.5, 0.37, 0.61][k] + k * 1.7) * calm; }); }
    return out.map((x) => x * a);
  };

  let wasDark = null;
  const GA = new Float32Array(15), K3 = [new Float32Array(20), new Float32Array(20), new Float32Array(20)];
  const trip = (dt, now, q) => {
    const on = motionOn() ? L : 0, k = smooth(0.62, 1, on), st = root.style;
    core.style.opacity = on > 0.07 ? (1 - smooth(0.08, 0.2, on)).toFixed(3) : "";                      // the triangle hands over to its living copy
    if (on < 0.05 || !team.length) { if (canvas) { canvas.style.opacity = 0; wires.style.opacity = 0; } if (wasDark !== null) { root.dataset.theme = wasDark; wasDark = null; } ["--trip", "--qx", "--qy", "--qr", "--qs", "--qk"].forEach((p) => st.removeProperty(p)); document.body.classList.remove("tripping"); morph(0); aeon = 0; angle.fill(0); relicG.style.opacity = ""; return; }
    relicG.style.opacity = (1 - smooth(0.2, 0.7, on)).toFixed(3); openGl(); tripT += (dt / 1000) * (0.6 + on * 0.6); fly += (dt / 1000) * blend((s) => s.kc[2]) * (0.6 + on * 0.6);
    if (wasDark === null) wasDark = root.dataset.theme; if (on > 0.2 && root.dataset.theme === "light") root.dataset.theme = "dark";
    st.setProperty("--trip", (k * 0.55 + open * 0.45).toFixed(3)); document.body.classList.add("tripping"); morph(smooth(0.5, 1, on), now);
    st.setProperty("--qx", (q[0] * 9).toFixed(2) + "px"); st.setProperty("--qy", (q[1] * 9).toFixed(2) + "px"); st.setProperty("--qr", (q[2] * 1.6).toFixed(3) + "deg"); st.setProperty("--qs", (1 + q[3] * 0.03).toFixed(4)); st.setProperty("--qk", (q[4] * 3).toFixed(3) + "deg");
    const b = svg.getBoundingClientRect(), u = b.width / 460, cx = b.left + 230 * u, cy = b.top + 226 * u;
    wires.style.opacity = 1; drawFigure(dt, cx, cy, u * (128 + 14 * smooth(0.3, 0.8, on) + 120 * open), smooth(0.07, 0.16, on), clamp(u, 0.7, 1.6));
    if (!gl || on < 0.12) { canvas.style.opacity = 0; return; }
    const w = Math.round(innerWidth * res), h = Math.round(innerHeight * res); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    canvas.style.opacity = smooth(0.12, 0.3, on).toFixed(3);
    const pq = tiling(tripT), side = b.width * 0.62;
    team.forEach((s, n) => { GA.set(s.soul.rgb, n * 3); K3[0].set(s.soul.ka, n * 4); K3[1].set(s.soul.kb, n * 4); K3[2].set(s.soul.kc, n * 4); });
    gl.uniform2f(U.R, w, h); gl.uniform2f(U.C, cx * res, h - cy * res); gl.uniform1f(U.t, tripT); gl.uniform1f(U.L, on); gl.uniform1f(U.B, open); gl.uniform1f(U.Z, fly); gl.uniform1f(U.S, side * res * (0.62 + 0.5 * on + 0.5 * open)); gl.uniform2f(U.PQ, pq[0], pq[1]);
    gl.uniform4f(U.Q, blend((s) => 2 + Math.min(12, s.wm[0][0]) * 0.55), blend((s) => 2 + Math.min(12, s.wm[1][0]) * 0.45), 0.05, blend((s) => 0.25 + s.hz * 0.5));
    gl.uniform1i(U.N, team.length); gl.uniform3fv(U.G, GA); gl.uniform4fv(U.KA, K3[0]); gl.uniform4fv(U.KB, K3[1]); gl.uniform4fv(U.KC, K3[2]);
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
    gather(); if (active) heard += dt / 1000;
    L = active ? Math.min(1, L + dt / 1000 / dur) : Math.max(0, L - dt / 7500);
    open = clamp(open + (active && L >= 1 ? dt / 6000 : -dt / 1800));
    if (open > 0.6 && !won.d) { won.d = 1; save(); relics(5); }
    if (active && !hum.on && sfx.on) sing();                     // audio may unlock later than the hover
    hum.set(L, open, (i) => seals[i].w);
    if (phase === "on" && motionOn()) step(dt);
    const z = 1 + chaos() * 0.35 + open * 1.2; if (motionOn()) { const k = clock * (1 + L * 1.5); tessIris(k, z); tessPupil(k, z); }
    const q = quake();
    core.style.transform = jolt > 0.01 ? `scale(${(1 + jolt * 0.03).toFixed(4)})` : "";
    eye.style.setProperty("--power", clamp(L * 1.3 + jolt * 0.3).toFixed(3));
    const name = LV[active || L > 0.01 ? AT.filter((x) => L >= x).length : 0]; if (lvl.textContent !== name) lvl.textContent = name;
    secEl.textContent = team.length ? `${team.map((s) => s.soul.f).join(" + ")} Hz · ${L >= 1 ? "∞" : Math.floor(L * dur) + "/" + Math.round(dur) + " s"}` : "0 Hz"; bar.style.transform = `scaleX(${L.toFixed(4)})`;
    if (!active && L < 0.01 && !info.hidden) { info.hidden = true; idle.hidden = false; }
    trip(dt, now, q);
  };
  const enter = () => { if (raf) return; last = performance.now(); summon(); raf = requestAnimationFrame(frame); setTimeout(() => hum.setup(), 900); };
  const leave = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; release(); hum.stop(0.3); L = open = 0; team = []; timers.forEach(clearTimeout); trip(0, 0); clearPicked(); };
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
