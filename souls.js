/* Szmelc.INC — the souls of the Oracle's symbols: what each one sounds, looks and bends space like.
   c: colour (its hyperspace uses only shades of it)      f: resonance in Hz      d: seconds to full resonance (15..180)
   pq: hyperbolic tiling, cells with p walls, q of them around every corner
   ka: cell box x, y, z and corridor radius    kb: inversion radius, twist, inner fractal x, y    kc: kaleidoscope order, window zoom, flight, spin
   wm: standing waves on the rings [mode, amplitude, speed]   mv: how the page answers [x, y, turn, breath, shear]   sw: swirl of the other symbols
   v: kind of voice   p: partials [ratio, gain]   tr: tremolo Hz   rm: room   g: letters it speaks in
   ring: 2D curves of the outer and inner ring   fig: solids, dimension after dimension */
(() => {
  "use strict";
  const TAU = Math.PI * 2, PHI = (1 + Math.sqrt(5)) / 2, H = Math.PI / 2;

  /* ---------------- flat curves: u in 0..1 → a point in the unit disk ---------------- */
  const path = (pts) => (u) => { const x = (((u % 1) + 1) % 1) * pts.length, i = Math.floor(x) % pts.length, f = x - Math.floor(x), a = pts[i], b = pts[(i + 1) % pts.length]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const star = (n, k = 1, rot = -H) => path(Array.from({ length: n }, (_, j) => [Math.cos(rot + (j * k * TAU) / n), Math.sin(rot + (j * k * TAU) / n)]));
  const petals = (n, q = 0.3, rot = -H) => (u) => { const a = u * TAU, r = 1 - q + q * Math.cos(n * a); return [r * Math.cos(a + rot), r * Math.sin(a + rot)]; };
  const wheel = (n, q, rot = 0) => (u) => { const a = u * TAU; return [(1 - q) * Math.cos(a + rot) + q * Math.cos(n * a + rot), (1 - q) * Math.sin(a + rot) + q * Math.sin(n * a + rot)]; };
  const liss = (a, b, s = 0) => (u) => [0.94 * Math.sin(a * u * TAU + s), 0.94 * Math.sin(b * u * TAU)];
  const oval = (x, y) => (u) => [x * Math.cos(u * TAU), y * Math.sin(u * TAU)];
  const eight = (turn) => (u) => { const a = u * TAU, x = Math.cos(a), y = Math.sin(a) * Math.cos(a) * 1.25; return turn ? [y, x] : [x, y]; };
  const heart = (s) => (u) => { const a = u * TAU, r = (1 + 0.86 * Math.cos(a)) / 1.86; return [s * (r * Math.cos(a) * 1.25 - 0.3), r * Math.sin(a) * 1.25]; };
  const gear = (n, q = 0.16) => path(Array.from({ length: n * 4 }, (_, j) => { const a = ((j + 0.5) / (n * 4)) * TAU, r = j % 4 < 2 ? 1 : 1 - q; return [r * Math.cos(a), r * Math.sin(a)]; }));
  const koch = (level, rot) => {
    let p = Array.from({ length: 3 }, (_, j) => [Math.cos(rot - (j * TAU) / 3), Math.sin(rot - (j * TAU) / 3)]);
    for (let l = 0; l < level; l++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], x = (b[0] - a[0]) / 3, y = (b[1] - a[1]) / 3, c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3); return [a, [a[0] + x, a[1] + y], [a[0] + x + x * c - y * s, a[1] + y + x * s + y * c], [a[0] + 2 * x, a[1] + 2 * y]]; });
    return path(p);
  };

  /* ---------------- solids: vertices in any dimension; the edges join nearest neighbours ---------------- */
  const dist = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += (a[k] - b[k]) ** 2; return s; };
  const near = (v) => { let m = Infinity; const e = []; for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) m = Math.min(m, dist(v[i], v[j])); for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) if (dist(v[i], v[j]) < m * 1.001) e.push([j, i]); return { v, e }; };
  const flat = ({ v, e }) => {                                  // move to the centre and drop the dimensions a figure does not use
    const n = v[0].length, c = v[0].map((_, k) => v.reduce((s, p) => s + p[k], 0) / v.length), q = v.map((p) => p.map((x, k) => x - c[k])), B = [];
    for (const p of q) { const r = p.slice(); for (const b of B) { const d = r.reduce((s, x, k) => s + x * b[k], 0); for (let k = 0; k < n; k++) r[k] -= d * b[k]; } const l = Math.hypot(...r); if (l > 1e-6) B.push(r.map((x) => x / l)); if (B.length === n) break; }
    return { v: q.map((p) => B.map((b) => p.reduce((s, x, k) => s + x * b[k], 0))), e };
  };
  const perms = (a) => { const out = new Map(), go = (h, t) => { if (!t.length) out.set(h.join(), h); else t.forEach((x, i) => { if (t.indexOf(x) === i) go([...h, x], [...t.slice(0, i), ...t.slice(i + 1)]); }); }; go([], a); return [...out.values()]; };
  const pad = (n, ...a) => [...a, ...Array(n - a.length).fill(0)];
  const cubeV = (n) => Array.from({ length: 1 << n }, (_, i) => Array.from({ length: n }, (_, k) => ((i >> k) & 1 ? 1 : -1)));
  const odd = (p) => p.filter((x) => x > 0).length % 2;
  const signs = (v) => v.flatMap((p) => { let out = [[]]; for (const x of p) out = out.flatMap((h) => (x ? [[...h, x], [...h, -x]] : [[...h, 0]])); return out; });
  const cube = (n) => near(cubeV(n)), cross = (n) => near(signs(perms(pad(n, 1)))), demi = (n) => near(cubeV(n).filter((p) => !odd(p)));
  const twins = (n) => { const v = cubeV(n), e = []; v.forEach((p, i) => v.forEach((q, j) => { if (j < i && dist(p, q) === 8) e.push([j, i]); })); return { v, e }; };
  const simplex = (n, ...a) => flat(near(perms(pad(n + 1, ...(a.length ? a : [1])))));   // (1): simplex, (2,1): truncated, (1,-1): roots that sum to zero
  const order = (n) => flat(near(perms(Array.from({ length: n }, (_, k) => k))));      // permutohedron: every order of n things
  const roots = (n) => near(signs(perms(pad(n, 1, 1))));
  const cyc = (v) => v.flatMap(([a, b, c]) => [[a, b, c], [c, a, b], [b, c, a]]);
  const ico = () => near(cyc(signs([[0, 1, PHI]]))), dode = () => near([...cubeV(3), ...cyc(signs([[0, 1 / PHI, PHI]]))]);
  const rhombic = () => near([...cubeV(3), ...signs(perms([2, 0, 0]))]);
  const cell600 = () => { const even = perms([0, 1, 2, 3]).filter((p) => { let s = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) s += p[j] > p[i]; return !(s % 2); }), b = signs([[PHI, 1, 1 / PHI, 0]]); return near([...signs(perms([2, 0, 0, 0])), ...cubeV(4), ...b.flatMap((v) => even.map((p) => p.map((k) => v[k])))]); };
  const gon = (n, k = 1) => ({ v: Array.from({ length: n }, (_, j) => [Math.cos((j * TAU) / n), Math.sin((j * TAU) / n)]), e: Array.from({ length: n }, (_, j) => [j, (j + k) % n]) });
  const times = (...f) => f.reduce((A, B) => { const m = B.v.length; return { v: A.v.flatMap((a) => B.v.map((b) => [...a, ...b])), e: [...A.e.flatMap(([i, j]) => B.v.map((_, k) => [i * m + k, j * m + k])), ...A.v.flatMap((_, i) => B.e.map(([j, k]) => [i * m + j, i * m + k]))] }; });
  const stick = { v: [[-0.8], [0.8]], e: [[0, 1]] };
  const e8 = () => [...signs(perms(pad(8, 1, 1))), ...cubeV(8).filter((p) => !odd(p)).map((p) => p.map((x) => x / 2))];
  const e6 = () => flat(near(e8().filter((r) => r[0] - r[1] === 1 && r[1] - r[2] === 0)));       // 2_21: 27 vertices, the 27 lines on a cubic surface
  const gasket = (n, level) => { const s = simplex(n); let cells = [{ o: Array(n).fill(0), k: 1 }]; for (let l = 0; l < level; l++) cells = cells.flatMap((c) => s.v.map((p) => ({ o: c.o.map((x, i) => x + (p[i] * c.k) / 2), k: c.k / 2 }))); const v = [], e = []; cells.forEach((c) => { const b = v.length; s.v.forEach((p) => v.push(p.map((x, i) => c.o[i] + x * c.k))); s.e.forEach(([i, j]) => e.push([b + i, b + j])); }); return { v, e }; };
  const curve = (n, fn) => ({ v: Array.from({ length: n }, (_, j) => fn((j / n) * TAU)), e: Array.from({ length: n }, (_, j) => [j, (j + 1) % n]) });
  const many = (...f) => f.reduce((A, B) => ({ v: [...A.v, ...B.v], e: [...A.e, ...B.e.map(([i, j]) => [i + A.v.length, j + A.v.length])] }));
  const weave = (a, b, n, fn) => many(...Array.from({ length: a }, (_, i) => curve(n, (t) => fn((i / a) * TAU, t))), ...Array.from({ length: b }, (_, i) => curve(n, (t) => fn(t, (i / b) * TAU))));
  const { cos, sin } = Math;
  const torus = () => weave(10, 6, 36, (u, w) => [(1 + 0.42 * cos(w)) * cos(u), (1 + 0.42 * cos(w)) * sin(u), 0.42 * sin(w)]);
  const clifford = () => weave(10, 10, 36, (u, w) => [cos(u), sin(u), cos(w), sin(w)]);
  const torus3 = () => many(...[0, 1, 2].flatMap((ax) => Array.from({ length: 9 }, (_, i) => curve(24, (t) => { const a = [((i % 3) / 3) * TAU, (Math.floor(i / 3) / 3) * TAU]; a.splice(ax, 0, t); return a.flatMap((x) => [cos(x), sin(x)]); }))));
  const mobius = () => { const v = [], e = []; for (let i = 0; i < 48; i++) for (let j = 0; j < 5; j++) { const u = (i / 48) * TAU, w = (j - 2) * 0.22; v.push([(1 + w * cos(u / 2)) * cos(u), (1 + w * cos(u / 2)) * sin(u), w * sin(u / 2)]); const n = i < 47 ? (i + 1) * 5 + j : 4 - j; e.push([i * 5 + j, n]); if (j < 4 && i % 2 === 0) e.push([i * 5 + j, i * 5 + j + 1]); } return { v, e }; };
  const klein = () => many(...Array.from({ length: 6 }, (_, i) => curve(72, (t) => { const w = (i / 6) * Math.PI, u = 2 * t; return [(1.4 + cos(w)) * cos(u), (1.4 + cos(w)) * sin(u), sin(w) * cos(t), sin(w) * sin(t)]; })), ...Array.from({ length: 12 }, (_, i) => curve(20, (w) => { const u = (i / 12) * TAU; return [(1.4 + cos(w)) * cos(u), (1.4 + cos(w)) * sin(u), sin(w) * cos(u / 2), sin(w) * sin(u / 2)]; })));
  const sphere = (fn) => many(...Array.from({ length: 6 }, (_, i) => curve(36, (t) => { const a = (i / 6) * Math.PI; return fn(sin(t) * cos(a), sin(t) * sin(a), cos(t)); })), ...Array.from({ length: 5 }, (_, i) => curve(36, (t) => { const b = ((i + 1) / 6) * Math.PI; return fn(sin(b) * cos(t), sin(b) * sin(t), cos(b)); })));
  const veronese = () => flat(sphere((x, y, z) => [x * x, y * y, z * z, Math.SQRT2 * x * y, Math.SQRT2 * y * z, Math.SQRT2 * x * z]));   // the projective plane, whole only from five dimensions on
  const hopf = (m) => many(...Array.from({ length: 18 }, (_, i) => curve(40, (t) => { const h = 0.35 + (i % 3) * 0.43, a = (i / 18) * TAU * 5; const p = [cos(h) * cos(t + a), cos(h) * sin(t + a), sin(h) * cos(t), sin(h) * sin(t)]; return m ? [...p, 0.6 * cos(2 * t + a), 0.6 * sin(2 * t + a)] : p; })));
  const knot = (p, q) => many(...[0, 0.5, 1].map((o) => curve(120, (t) => { const r = 1 + 0.42 * cos(q * t + o * TAU / 3); return [r * cos(p * t), r * sin(p * t), 0.42 * sin(q * t + o * TAU / 3)]; })));
  const eightKnot = () => many(...[-0.12, 0, 0.12].map((o) => curve(160, (t) => [(2 + cos(2 * t)) * cos(3 * t) / 3 + o, (2 + cos(2 * t)) * sin(3 * t) / 3, sin(4 * t) / 3 + o])));
  const waves = (n) => many(...[0, 0.35].map((o) => curve(240, (t) => Array.from({ length: n }, (_, k) => cos((k + 1) * t + k * k * 0.7 + o)))));

  const souls = {
    "Δ": { c: "#ff5a36", f: 116.5, d: 15, pq: [3, 7], ka: [0.92, 0.92, 0.92, 1.05], kb: [1.0, 0.05, 0.86, 0.5], kc: [3, 1.0, 0.24, 1.3], wm: [[3, 0.09, 1.3], [6, 0.04, -2.1]], mv: [1, 0.1, 0, 0.1, 0.9], sw: 1.4, v: 1, p: [[2, 0.4], [3, 0.3], [5, 0.12]], tr: 5.2, rm: 0, g: "Δ∆△▲▽▼◁▷⊿⟁", ring: [star(3), star(3, 1, H)], fig: [() => simplex(3), () => simplex(4), () => simplex(5), () => simplex(7)] },
    "Ψ": { c: "#22d3ee", f: 73.4, d: 52, pq: [6, 4], ka: [0.84, 0.94, 1.02, 1.12], kb: [1.05, 0.16, 0.72, 0.62], kc: [6, 0.9, 0.12, 0.6], wm: [[3, 0.05, 0.9], [4, 0.05, 1.1], [7, 0.03, 1.9]], mv: [0.3, 1, 0.4, 0.3, 0], sw: -0.8, v: 4, p: [[2, 0.4], [2.02, 0.35], [4, 0.1]], tr: 0.7, rm: 1, g: "ΨψΦħ⟨⟩|℘∿≈", ring: [petals(3, 0.42), petals(6, 0.24)], fig: [() => knot(2, 3), () => times(gon(3), gon(3)), () => times(gon(3), gon(3), gon(3))] },
    "φ": { c: "#e3b23c", f: 80.9, d: 61.8, pq: [5, 4], ka: [0.95, 0.88, 0.8, 1.15], kb: [1.0, 0.1, 0.809, 0.618], kc: [5, 1.05, 0.1, 0.62], wm: [[5, 0.08, 0.62], [8, 0.03, -1], [13, 0.02, 1.62]], mv: [0.2, 0.2, 1, 0.5, 0], sw: 0.62, v: 0, p: [[PHI, 0.45], [PHI * PHI, 0.3], [4.236, 0.14]], tr: 0.31, rm: 1, g: "φϕΦ⅁⟡✦⬟⬠⭑√", ring: [star(5, 2), star(5)], fig: [ico, cell600, () => times(gon(5, 2), gon(5), gon(5, 2))] },
    "η": { c: "#bef264", f: 123.5, d: 21, pq: [4, 5], ka: [1.0, 0.8, 0.92, 1.0], kb: [1.03, 0.03, 0.66, 0.66], kc: [4, 0.85, 0.3, 1.0], wm: [[4, 0.09, 2.2], [12, 0.02, -3]], mv: [0.8, 0.8, 0, 0, 0.3], sw: 1.1, v: 7, p: [[2, 0.3], [3, 0.2], [7, 0.08]], tr: 6.4, rm: 0, g: "ηη%‰→⇒⇢⇝ƞ≫", ring: [star(4), petals(4, 0.45)], fig: [rhombic, () => roots(4), () => roots(5), () => roots(6)] },
    "Σ": { c: "#4ade80", f: 87.3, d: 44, pq: [8, 3], ka: [0.88, 0.88, 1.0, 1.08], kb: [1.06, 0.08, 0.9, 0.44], kc: [2, 1.1, 0.16, 0.8], wm: [[2, 0.05, 0.8], [4, 0.04, 1.2], [6, 0.03, 1.6], [8, 0.025, 2]], mv: [0.1, 0.9, 0, 0.9, 0], sw: 0.5, v: 5, p: [[2, 0.35], [3, 0.25], [4, 0.18], [5, 0.12], [6, 0.08]], tr: 1.6, rm: 2, g: "Σ∑+±⊕∔⨁#≡=", ring: [star(8, 3), star(8)], fig: [() => simplex(3, 1, -1), () => simplex(4, 1, -1), () => simplex(5, 1, -1), () => simplex(6, 1, -1)] },
    "∫": { c: "#14b8a6", f: 58.3, d: 75, pq: [7, 3], ka: [0.8, 1.02, 1.05, 1.2], kb: [1.02, 0.24, 0.6, 0.74], kc: [1, 0.8, 0.2, 0.4], wm: [[2, 0.1, 0.5], [5, 0.03, 0.9]], mv: [0.2, 1, 0.2, 0, 0.8], sw: -1.2, v: 6, p: [[1.5, 0.3], [2, 0.3], [3, 0.1]], tr: 0.21, rm: 1, g: "∫∬∭∮∯∰ƒ∂𝑥⌠⌡", ring: [liss(1, 2), wheel(3, 0.26)], fig: [torus, clifford, torus3] },
    "∂": { c: "#fb923c", f: 138.6, d: 19, pq: [5, 5], ka: [1.04, 0.92, 0.84, 0.98], kb: [0.98, 0.2, 0.74, 0.4], kc: [1, 1.2, 0.26, 1.6], wm: [[1, 0.1, 1.7], [9, 0.03, 3.1]], mv: [0.4, 0, 0.3, 0, 1.2], sw: -1.5, v: 2, p: [[1.41, 0.25], [2, 0.35]], tr: 3.1, rm: 0, g: "∂ðδ∇ƌ⟠∆ძ∂∂", ring: [heart(1), heart(-1)], fig: [mobius, klein, veronese] },
    "∇": { c: "#f43f5e", f: 103.8, d: 26, pq: [3, 8], ka: [0.9, 0.98, 0.88, 1.12], kb: [1.04, 0.02, 1.0, 0.36], kc: [4, 0.95, 0.34, 0.9], wm: [[3, 0.07, -1.8], [9, 0.04, 1.2]], mv: [0, 1.2, 0.2, 0.3, 0], sw: 0.9, v: 3, p: [[2, 0.3], [4, 0.14]], tr: 2.3, rm: 2, g: "∇▽▼⊽⍒↓⇓⟱∆", ring: [star(3, 1, H), star(9, 4)], fig: [() => cross(3), () => cross(4), () => cross(5), () => cross(8)] },
    "π": { c: "#fde047", f: 62.8, d: 31.4, pq: [12, 3], ka: [0.96, 0.96, 0.96, 1.18], kb: [1.08, 0.12, 0.95, 0.58], kc: [12, 1.15, 0.14, 0.314], wm: [[22, 0.02, 3.14], [7, 0.05, 1]], mv: [0, 0, 1.4, 0.4, 0], sw: 1.7, v: 0, p: [[2, 0.45], [3.1416, 0.35], [6.2832, 0.12]], tr: 0.314, rm: 1, g: "π3.14159265○◯◌", ring: [star(22, 7), gear(22, 0.08)], fig: [() => sphere((x, y, z) => [x, y, z]), () => hopf(0), () => hopf(1)] },
    "∞": { c: "#3b82f6", f: 41.2, d: 180, pq: [8, 8], ka: [0.78, 0.86, 1.08, 1.26], kb: [1.03, 0.3, 0.7, 0.7], kc: [2, 0.7, 0.34, 0.2], wm: [[2, 0.12, 0.3], [3, 0.04, 0.5]], mv: [1, 0.5, 0.3, 0.2, 0.2], sw: -0.4, v: 5, p: [[2, 0.4], [3, 0.2], [4, 0.2], [8, 0.08]], tr: 0.09, rm: 1, g: "∞∝⧜⧝⧞♾…↻⟳∞", ring: [eight(0), eight(1)], fig: [eightKnot, () => waves(4), () => waves(5), () => waves(7)] },
    "0": { c: "#94a3b8", f: 50, d: 90, pq: [4, 6], ka: [1.06, 1.06, 1.06, 0.92], kb: [0.96, 0.0, 0.5, 0.5], kc: [1, 1.0, 0.08, 0.1], wm: [[2, 0.06, 0.4], [4, 0.02, 0.4]], mv: [0, 0, 0, 1.6, 0], sw: 0.15, v: 1, p: [[2, 0.5], [4, 0.2]], tr: 0.5, rm: 2, g: "0∅○⓪⊘◦∘Οo·", ring: [oval(0.62, 1), oval(1, 0.62)], fig: [() => cube(3), () => cube(4), () => cube(5), () => cube(7)] },
    "ℵ": { c: "#f4f4f4", f: 46.2, d: 144, pq: [3, 12], ka: [0.86, 0.8, 0.86, 1.02], kb: [1.1, 0.14, 0.82, 0.7], kc: [3, 1.3, 0.1, 0.3], wm: [[3, 0.05, 0.4], [9, 0.04, 0.7], [27, 0.02, 1.3]], mv: [0.3, 0.3, 0.5, 0.7, 0.4], sw: 0.8, v: 8, p: [[2, 0.25], [3, 0.15], [9, 0.05]], tr: 0.13, rm: 1, g: "ℵℶℷℸאבגד⊃∈", ring: [koch(2, -H), koch(1, H)], fig: [() => gasket(3, 2), () => gasket(4, 2), () => gasket(5, 2)] },
    "λ": { c: "#7dd3fc", f: 92.5, d: 37, pq: [6, 5], ka: [0.94, 0.82, 0.96, 1.1], kb: [1.01, 0.18, 0.56, 0.82], kc: [6, 1.0, 0.22, 1.1], wm: [[6, 0.1, 2.6], [12, 0.03, -2.6]], mv: [0.2, 1.3, 0, 0, 0.4], sw: -1, v: 2, p: [[2, 0.4], [3, 0.12]], tr: 4.1, rm: 0, g: "λΛƛ∿〜≋⌇⟿∼λ", ring: [petals(6, 0.3), petals(12, 0.16)], fig: [() => times(gon(6), stick), () => times(gon(6), gon(6)), () => times(gon(6), gon(6), gon(6))] },
    "ε": { c: "#a7f3c0", f: 155.6, d: 17, pq: [7, 4], ka: [0.74, 0.74, 0.74, 1.06], kb: [1.0, 0.06, 1.1, 0.62], kc: [8, 1.7, 0.18, 1.8], wm: [[13, 0.03, 4], [17, 0.025, -5]], mv: [0.6, 0.6, 0.2, 0, 0], sw: 0.3, v: 7, p: [[2, 0.2], [5, 0.12], [9, 0.05]], tr: 9.3, rm: 0, g: "εϵ∈∊≪·.,'˙", ring: [liss(3, 2, H), liss(2, 3, H)], fig: [() => simplex(3, 2, 1), () => simplex(4, 2, 1), () => simplex(5, 2, 1)] },
    "ζ": { c: "#7fffd4", f: 69.3, d: 108, pq: [7, 7], ka: [1.0, 0.9, 1.08, 1.16], kb: [1.07, 0.22, 0.62, 0.56], kc: [7, 0.75, 0.15, 0.5], wm: [[7, 0.06, 0.6], [11, 0.03, 0.9], [13, 0.025, -1.1]], mv: [0.7, 0.2, 0.7, 0, 0.5], sw: -0.6, v: 3, p: [[2, 0.25], [3, 0.2], [5, 0.12], [7, 0.1], [11, 0.05]], tr: 0.41, rm: 2, g: "ζ2357ℙ11137½", ring: [star(7, 2), star(7, 3)], fig: [() => order(4), () => order(5), e6] },
    "Ω": { c: "#dc2626", f: 36.7, d: 160, pq: [10, 3], ka: [0.9, 1.05, 0.9, 1.3], kb: [1.05, 0.09, 1.05, 0.82], kc: [5, 0.6, 0.09, 0.25], wm: [[5, 0.09, 0.25], [12, 0.03, 0.4]], mv: [0.1, 0.5, 0.2, 1.3, 0], sw: 0.4, v: 6, p: [[1.5, 0.3], [2, 0.4], [2.5, 0.14], [4, 0.12]], tr: 0.17, rm: 1, g: "ΩωΩ℧☉⏚⍵●■▉", ring: [star(12, 5), gear(12, 0.14)], fig: [dode, () => near(signs(perms([1, 1, 1, 0]))), () => near(e8())] },
    "∃": { c: "#ffa3b5", f: 98, d: 124, pq: [4, 7], ka: [0.82, 1.0, 0.82, 1.08], kb: [0.99, 0.13, 0.78, 0.9], kc: [2, 1.25, 0.28, 0.7], wm: [[4, 0.07, 0.8], [1, 0.05, 0.3], [16, 0.02, 2]], mv: [1.2, 0, 0.1, 0.2, 0.6], sw: 1.2, v: 8, p: [[2, 0.35], [2.67, 0.2], [4, 0.1]], tr: 1.1, rm: 2, g: "∃∄∀∴∵⊢⊨¬∧∨", ring: [star(4, 1, Math.PI / 4), gear(4, 0.3)], fig: [() => twins(3), () => twins(4), () => demi(5), () => demi(6)] },
  };

  /* ---------------- every figure becomes the same 720 strokes in eight dimensions, so any of them can turn into any other ---------------- */
  const M = 720, D = 8, cache = new Map();
  // One thread through every edge (an Euler trail; edges are doubled where a figure needs it), so a figure stays whole while it turns into another
  const thread = (n, edges) => {
    const e = edges.slice(), adj = Array.from({ length: n }, () => []); e.forEach(([i, j], k) => { adj[i].push([j, k]); adj[j].push([i, k]); });
    const odds = new Set(adj.flatMap((a, i) => (a.length % 2 ? [i] : [])));
    while (odds.size) {                                          // pair odd corners along the shortest way
      const from = odds.values().next().value, prev = new Map([[from, -1]]), q = [from]; let to = -1; odds.delete(from);
      for (let h = 0; h < q.length && to < 0; h++) for (const [j] of adj[q[h]]) if (!prev.has(j)) { prev.set(j, q[h]); q.push(j); if (odds.has(j)) { to = j; break; } }
      if (to < 0) continue; odds.delete(to);
      for (let x = to; prev.get(x) >= 0; x = prev.get(x)) { const y = prev.get(x), k = e.push([x, y]) - 1; adj[x].push([y, k]); adj[y].push([x, k]); }
    }
    const used = new Uint8Array(e.length), at = new Uint32Array(n), out = [];
    for (let s = 0; s < n; s++) {
      if (!adj[s].some(([, k]) => !used[k])) continue;
      const stack = [s], trail = [];
      while (stack.length) { const x = stack[stack.length - 1]; while (at[x] < adj[x].length && used[adj[x][at[x]][1]]) at[x]++; if (at[x] === adj[x].length) trail.push(stack.pop()); else { const [y, k] = adj[x][at[x]]; used[k] = 1; stack.push(y); } }
      for (let k = 1; k < trail.length; k++) out.push([trail[k - 1], trail[k]]);
    }
    return out;
  };
  const strokes = (v, edges, scale = 0) => {
    const e = thread(v.length, edges).slice(0, M), W = e.length, out = new Float32Array(M * 2 * D), r = scale || Math.max(...v.map((p) => Math.hypot(...p))) || 1;
    for (let j = 0, k = 0; j < W; j++) { const end = Math.floor(((j + 1) * M) / W), per = end - k, a = v[e[j][0]], b = v[e[j][1]]; for (let i = 0; i < per; i++, k++) for (let q = 0; q < 2; q++) { const f = (i + q) / per; for (let d = 0; d < a.length; d++) out[(k * 2 + q) * D + d] = (a[d] + (b[d] - a[d]) * f) / r; } }
    return out;
  };
  const outline = (parts) => { const out = new Float32Array(M * 2 * D); let k = 0; for (const [n, fn] of parts) for (let j = 0; j < n; j++, k++) for (let q = 0; q < 2; q++) { const p = fn(j, q); for (let d = 0; d < p.length; d++) out[(k * 2 + q) * D + d] = p[d]; } return out; };
  const tri = (pts, n) => { const f = path(pts); return (j, q) => f((j + q) / n - (q && j === n - 1 ? 1e-9 : 0)); };
  // stage 0: the eye's own triangle and tesseract; 1: the flat figure; 2, 3, 4…: solids of a growing number of dimensions
  const figure = (sym, stage) => {
    const key = stage ? sym + stage : "home"; let o = cache.get(key); if (o) return o;
    const s = souls[sym];
    if (!stage) { const t = cube(4), w = strokes(t.v, t.e); o = { dim: 2, x: outline([[240, tri([[0, -1], [0.875, 0.516], [-0.875, 0.516]], 240)], [240, tri([[0, -0.8125], [0.711, 0.422], [-0.711, 0.422]], 240)], [240, (j, q) => Array.from({ length: 4 }, (_, d) => w[(j * 6 + q * 2) * D + d] * 0.32 - (d === 1 ? 0.09 : 0))]]) }; }
    else if (stage === 1) { const [a, b] = s.ring, at = (fn, n, k, turn) => (j, q) => { const [x, y] = fn((j + q) / n), c = Math.cos(turn), z = Math.sin(turn); return [k * (x * c - y * z), k * (x * z + y * c)]; }; o = { dim: 2, x: outline([[300, at(a, 300, 1, 0)], [240, at(b, 240, 0.66, 0)], [180, at(a, 180, 0.4, Math.PI)]]) }; }
    else { const f = s.fig[Math.min(stage - 2, s.fig.length - 1)](); o = { dim: f.v[0].length, x: strokes(f.v, f.e), n: [f.v.length, f.e.length] }; }
    cache.set(key, o); return o;
  };
  // 241 points of a ring's curve, started and turned so that it grows out of the circle with the least travel
  const ringTable = (sym, r) => {
    const key = "ring" + r + sym; let t = cache.get(key); if (t) return t;
    const fn = souls[sym].ring[r]; let best = [-Infinity, 0, 1];
    for (const way of [1, -1]) for (let o = 0; o < 48; o++) { let m = 0; for (let k = 0; k < 48; k++) { const p = fn((((way * k) / 48 + o / 48) % 1 + 1) % 1), a = (k / 48) * TAU; m += p[0] * Math.cos(a) + p[1] * Math.sin(a); } if (m > best[0] + 1e-6) best = [m, o / 48, way]; }
    t = new Float32Array(482); for (let k = 0; k <= 240; k++) { const p = fn((((best[2] * k) / 240 + best[1]) % 1 + 1) % 1); t[k * 2] = p[0]; t[k * 2 + 1] = p[1]; }
    cache.set(key, t); return t;
  };
  window.szmelcSouls = { souls, figure, ringTable, M, D };
})();
