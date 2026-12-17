// Rare moments: every few minutes something small happens in the scene.
// A cat walks along a wall, a goblin peeks around a pillar, a sleigh
// crosses the moon. Each scene lists its own in config.js ("moments").
//
// Positions are on a 480x270 grid (a quarter of the screen), the same
// grid as the effects layer, so one sprite pixel is 4 screen pixels.
(function () {
  "use strict";

  // ---------- sprites ----------
  // Each sprite faces right. "." is see-through; other letters come from pal.
  const SPRITES = {
    cat: {
      pal: { o: "#d98a3a", d: "#a85a22", e: "#2a2a1a", p: "#f0a0a0" },
      frames: [
        ["o.........o.o", "o.........ooo", ".o.dodododoeo", "..oooooooooop", "..ooooooooo..", "..o.o....o.o.", "..o.o....o.o."],
        ["o.........o.o", "o.........ooo", ".o.dodododoeo", "..oooooooooop", "..ooooooooo..", "...o.o..o.o..", "...o.o..o.o.."],
      ],
    },
    blackcat: {
      pal: { o: "#1d1b26", d: "#2a2836", e: "#e8d64a", p: "#1d1b26" }, lit: "e",
      from: "cat",
    },
    fox: {
      pal: { o: "#d8692a", w: "#f2ece0", k: "#2a1e18", e: "#1a1410" },
      frames: [
        ["............o.o..", "............ooo..", ".ooo.......ooooek", "wooooooooooooooo.", "....oooooooooo...", "....o.o.....o.o..", "....k.k.....k.k.."],
        ["............o.o..", "............ooo..", ".ooo.......ooooek", "wooooooooooooooo.", "....oooooooooo...", ".....o.o...o.o...", ".....k.k...k.k..."],
      ],
    },
    rabbit: {
      pal: { o: "#9a8270", w: "#f2ece4", e: "#2a1e18" },
      frames: [
        ["......o.", ".....oo.", ".....ooe", "..ooooo.", "wooooo..", "..o..o.."],
        ["......o.", ".....oo.", ".....ooe", "..ooooo.", "wooooo..", ".o....o."],
      ],
    },
    deer: {
      pal: { o: "#b88452", w: "#f2e6d0", k: "#2a1e18", e: "#1a1410" },
      frames: [
        ["...........oo.", "..........oooe", "..........ooo.", ".........oo...", "w.ooooooooo...", ".ooooooooooo..", "..ooooooooo...", "..o.o....o.o..", "..o.o....o.o..", "..k.k....k.k.."],
        ["...........oo.", "..........oooe", "..........ooo.", ".........oo...", "w.ooooooooo...", ".ooooooooooo..", "..ooooooooo...", "...o.o..o.o...", "...o.o..o.o...", "...k.k..k.k..."],
      ],
    },
    stag: {
      pal: { o: "#e8f2ff", w: "#ffffff", k: "#b8d0f0", e: "#6a88b0" }, lit: "owke",
      frames: [
        ["..........k.k.", "..........kk.k", "...........kk.", "...........oo.", "..........oooe", "..........ooo.", ".........oo...", "w.ooooooooo...", ".ooooooooooo..", "..ooooooooo...", "..o.o....o.o..", "..o.o....o.o..", "..k.k....k.k.."],
      ],
    },
    squirrel: {
      pal: { o: "#a86a3a", w: "#f0e0c8", e: "#1a1410" },
      frames: [
        [".oo......", "o..o..o..", "o..o.ooe.", ".ooooooo.", "..oowoo..", "..o...o.."],
        [".oo......", "o..o..o..", "o..o.ooe.", ".ooooooo.", "..oowoo..", ".o.....o."],
      ],
    },
    cardinal: {
      pal: { r: "#d0302a", k: "#1a1414", y: "#f0a030", d: "#8a2020" },
      frames: [
        ["...r..", "..rrr.", ".rrkry", "rrrrr.", "d.rr..", "..k.k."],
        ["...r..", "..rrr.", ".rrkry", "rrrrr.", ".drr..", "..k.k."],
      ],
    },
    crow: {
      pal: { k: "#16141c", g: "#4a4856", e: "#c8c0a0" },
      frames: [
        ["....kk.", "...kkeg", "kkkkkk.", ".kkkk..", "..k.k.."],
        ["....kk.", "...kkeg", ".kkkkk.", "kkkkk..", "..k.k.."],
      ],
    },
    owl: {
      pal: { o: "#7a5a3a", w: "#d8c8a8", y: "#f2c84a", k: "#1a1410", b: "#e0a040" }, lit: "y",
      frames: [
        [".o...o.", ".ooooo.", "oykoyko", "oooboo.", ".owwwo.", ".owwwo.", ".ooooo.", "..k.k.."],
        [".o...o.", ".ooooo.", "ooooooo", "oooboo.", ".owwwo.", ".owwwo.", ".ooooo.", "..k.k.."],
      ],
    },
    goblin: {
      pal: { g: "#5f8a3a", h: "#4a6e2c", y: "#ffe04a", k: "#1a1410", w: "#f0ead0", b: "#6a4a2a" }, lit: "y",
      frames: [
        ["...gggg....", "..gggggg...", "hggggggggggh", "..gykggykg.", "..gggggggg.", "..ggwgwgg..", "...gggggg..", "..bbbbbbb..", ".gbbbbbbbg.", "..bbbbbbb..", "...g...g..."],
        ["...gggg....", "..gggggg...", "hggggggggggh", "..gggggggg.", "..gggggggg.", "..ggwgwgg..", "...gggggg..", "..bbbbbbb..", ".gbbbbbbbg.", "..bbbbbbb..", "...g...g..."],
      ],
    },
    ghost: {
      pal: { w: "#eef2ff", k: "#2a2a44" }, lit: "w",
      frames: [
        ["...www...", "..wwwww..", ".wwwwwww.", ".wkwwwkw.", ".wwwwwww.", ".wwwkwww.", "wwwwwwwww", "wwwwwwwww", "w.ww.ww.w"],
        ["...www...", "..wwwww..", ".wwwwwww.", ".wkwwwkw.", ".wwwwwww.", ".wwwkwww.", "wwwwwwwww", "wwwwwwwww", ".ww.ww.w."],
      ],
    },
    sleigh: {
      pal: { k: "#141020", r: "#ff4a3a" }, lit: "r",
      frames: [
        ["k..............k.k....k.k....k.k.", "kk..kkk.........kk.....kk.....kkr", "kkkkkkkkkkkkkkkkkk.kkkkkk.kkkkkk..", ".kkkkkk.......k..k...k..k...k..k..", "kkkkkkkkk.........................."],
        ["k..............k.k....k.k....k.k.", "kk..kkk.........kk.....kk.....kkr", "kkkkkkkkkkkkkkkkkk.kkkkkk.kkkkkk..", ".kkkkkk.......kk.....kk.....kk....", "kkkkkkkkk.........................."],
      ],
    },
    dragon: {
      pal: { k: "#120e1a" },
      frames: [
        ["..........kk...........", ".........kkk...........", "........kkkk...........", ".......kkkk.......kk...", "k.....kkkkkkkkkkkkkkkkk", ".kkkkkkkkkkkkk.....kkk.", ".......k...k..........."],
        ["......................", "......................", "..................kk...", "k.....kkkkkkkkkkkkkkkkk", ".kkkkkkkkkkkkk.....kkk.", ".......kkkk............", "........kkkk...........", "..........kk..........."],
      ],
    },
    mouse: {
      pal: { o: "#8a8790", p: "#e0a0a0", t: "#a09aa0", k: "#3a3840" },
      frames: [
        ["......o.", "..ooooop", "tooooooo", "...k.k.."],
        ["......o.", "..ooooop", "tooooooo", "..k...k."],
      ],
    },
    raccoon: {
      pal: { g: "#a09ea8", k: "#2e2c34", w: "#eeecf2", e: "#f0e0a0" }, lit: "e",
      frames: [
        ["..........g.g.", "..........ggg.", "gkgk.....gwkwk", "gkgkggggggggg.", ".gggggggggg...", "..g.g....g.g..", "..k.k....k.k.."],
        ["..........g.g.", "..........ggg.", "gkgk.....gwkwk", "gkgkggggggggg.", ".gggggggggg...", "...g.g..g.g...", "...k.k..k.k..."],
      ],
    },
    duck: {
      pal: { g: "#2e7a4a", k: "#141414", y: "#f0b030", w: "#f0f0f0", b: "#8a6a4a", c: "#c8c0b0" },
      frames: [
        [".....gg.", "....gkgy", "w...gg..", "bbbwbbb.", ".bcccbb."],
        [".....gg.", "....gkgy", ".w..gg..", "bbbwbbb.", ".bcccbb."],
      ],
    },
    turkey: {
      pal: { a: "#8a5a2a", o: "#c08a4a", b: "#4a3020", k: "#7a7a90", r: "#d03a2a", y: "#c9a040" },
      frames: [
        ["..aaa.....", ".aobbo....", "aobbbo..k.", "aobbbbbkkr", ".aobbbbbb.", "..bbbbbb..", "...bbbb...", "....y.y...", "....y.y..."],
        ["..aaa.....", ".aobbo....", "aobbbo..k.", "aobbbbbkkr", ".aobbbbbb.", "..bbbbbb..", "...bbbb...", "...y...y..", "...y...y.."],
      ],
    },
    sailboat: {
      pal: { w: "#f4f2ea", k: "#4a3a30", b: "#a04a3a", s: "#d8d4c8" },
      frames: [
        ["...w...", "...ww..", "...sww.", "...swww", "...swww", "...k...", "bbbbbbb", ".bbbbb."],
      ],
    },
    blimp: {
      pal: { w: "#c9ccd4", s: "#9a9eaa", b: "#2a4a8a", k: "#4a4a54" },
      frames: [
        ["....wwwwwwwwww....", "s.wwwwwwwwwwwwwww.", "sswbbbbbbbbbbbbww.", "s.wwwwwwwwwwwwwww.", "....wwwwwwwwww....", "........kkk......."],
      ],
    },
    catpeek: {
      pal: { o: "#d98a3a", d: "#a85a22", e: "#5ac85a", p: "#f0a0a0", w: "#f2ebe0" },
      frames: [
        [".o.....o.", ".oo...oo.", ".odooodo.", "ooooooooo", "ooeoooeoo", "oooopoooo", "wwoooooww"],
        [".o.....o.", ".oo...oo.", ".odooodo.", "ooooooooo", "oododddoo", "oooopoooo", "wwoooooww"],
      ],
    },
  };
  SPRITES.blackcat.frames = SPRITES.cat.frames;

  // ---------- drawing helpers ----------
  function hex(c) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const NIGHT = [16, 20, 42];
  function shade(c, s) {
    const h = hex(c);
    return "rgb(" + h.map((v, i) => Math.round(v + (NIGHT[i] - v) * s)).join(",") + ")";
  }
  const cache = {};
  // A sprite frame drawn once to its own small canvas, per shade and facing.
  function frameCanvas(name, f, s, flip, palOver) {
    const sp = SPRITES[name];
    const rows = sp.frames[f % sp.frames.length];
    const key = name + f + "|" + Math.round(s * 8) + (flip ? "f" : "") + (palOver ? JSON.stringify(palOver) : "");
    if (cache[key]) return cache[key];
    const w = Math.max.apply(null, rows.map((r) => r.length)), h = rows.length;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d");
    const pal = Object.assign({}, sp.pal, palOver || {});
    rows.forEach((r, y) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === "." || !pal[ch]) continue;
        x.fillStyle = (sp.lit || "").indexOf(ch) >= 0 ? pal[ch] : shade(pal[ch], Math.round(s * 8) / 8);
        x.fillRect(flip ? w - 1 - i : i, y, 1, 1);
      }
    });
    cache[key] = c;
    return c;
  }
  // Draw with the bottom-centre at (x, y).
  // sc: 2 for creatures close to the viewer (bottom of the screen, indoors).
  function drawSprite(ctx, name, f, x, y, s, flip, alpha, palOver, sc) {
    const c = frameCanvas(name, f, s, flip, palOver);
    sc = sc || 1;
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, Math.round(x - c.width * sc / 2), Math.round(y - c.height * sc), c.width * sc, c.height * sc);
  }
  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + color + "," + a + ")");
    g.addColorStop(1, "rgba(" + color + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function rgb(c) { return hex(c).join(","); }
  const ease = (t) => t * t * (3 - 2 * t);
  const R = Math.random;
  // Everything walks and flies a bit slower than its config speed. Cozy pace.
  const PACE = 0.7;

  // ---------- one running moment ----------
  function start(m) {
    const a = { m: m, t: 0, done: false, parts: [] };
    switch (m.kind) {
      case "walk": {
        const d = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        a.legT = d / ((m.speed || 14) * PACE);
        a.pause = m.back ? (m.pause || 4) : 0;
        a.total = a.legT * (m.back ? 2 : 1) + a.pause;
        break;
      }
      case "fly": {
        const d = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        a.total = d / ((m.speed || 30) * PACE);
        break;
      }
      case "wisp": {
        const d = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        a.total = d / ((m.speed || 12) * PACE);
        break;
      }
      case "perch": a.total = (m.hold || 9) + 1.6; break;
      case "peek": a.total = (m.hold || 4) + 2.4; break;
      case "eyes": a.total = m.hold || 7; break;
      case "streak": {
        const r = m.rect;
        a.x = r[0] + R() * r[2]; a.y = r[1] + R() * r[3];
        a.dx = (R() < 0.5 ? -1 : 1) * (70 + R() * 40); a.dy = 30 + R() * 20;
        a.total = 0.9;
        break;
      }
      case "jump": a.total = 2.2; break;
      case "burst": a.total = (m.times || 1) * (m.every || 0.9) + 1.2; a.next = 0; a.fired = 0; break;
      case "puff": a.total = 3.5; a.next = 0; break;
      case "fireworks": a.total = (m.count || 6) * 0.8 + 2.5; a.next = 0; a.fired = 0; break;
      case "flock": {
        a.total = 5;
        for (let i = 0; i < (m.count || 7); i++) {
          a.parts.push({ x: m.at[0], y: m.at[1], vx: (R() - 0.5) * 50 + (m.dir || 0) * 20, vy: -15 - R() * 25, d: R() * 0.8, ph: R() * 6 });
        }
        break;
      }
      case "serpent": {
        const d = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        a.total = d / ((m.speed || 8) * PACE);
        break;
      }
      case "tentacle": a.total = 9; break;
      default: a.total = 0;
    }
    return a;
  }

  function step(ctx, a, dt, s) {
    const m = a.m;
    a.t += dt;
    const t = a.t, T = a.total;
    if (t >= T) { a.done = true; return; }
    const edge = Math.min(1, t / 0.5, (T - t) / 0.5); // fade in and out
    ctx.save();
    if (m.clip) { ctx.beginPath(); ctx.rect(m.clip[0], m.clip[1], m.clip[2], m.clip[3]); ctx.clip(); }
    switch (m.kind) {
      case "walk": {
        let u, moving = true, flip;
        if (t < a.legT) { u = t / a.legT; flip = m.to[0] < m.from[0]; }
        else if (t < a.legT + a.pause) { u = 1; moving = false; flip = m.to[0] < m.from[0]; }
        else { u = 1 - (t - a.legT - a.pause) / a.legT; flip = m.to[0] > m.from[0]; }
        const x = m.from[0] + (m.to[0] - m.from[0]) * u, y = m.from[1] + (m.to[1] - m.from[1]) * u;
        const f = moving ? Math.floor(t / (m.step || 0.18)) % 2 : 0;
        const hop = m.hop && moving ? -Math.abs(Math.sin(t * 9)) * 3 : 0;
        drawSprite(ctx, m.sprite, f, x, y + hop * (m.scale || 1), s, flip, (m.alpha || 1) * edge, m.pal, m.scale);
        break;
      }
      case "fly": {
        const u = t / T;
        const x = m.from[0] + (m.to[0] - m.from[0]) * u;
        const y = m.from[1] + (m.to[1] - m.from[1]) * u + Math.sin(t * (m.bobSpeed || 2)) * (m.bob || 1.5);
        const f = Math.floor(t / (m.step || 0.3)) % 2;
        if (m.glowColor) glow(ctx, x, y - 3, 10, rgb(m.glowColor), 0.25 * edge);
        drawSprite(ctx, m.sprite, f, x, y, s, m.to[0] < m.from[0], (m.alpha || 1) * edge, m.pal, m.scale);
        if (m.sprite === "sleigh" && s > 0.3) glow(ctx, x + (m.to[0] < m.from[0] ? -16 : 16), y - 4, 4, "255,80,60", 0.6 * edge);
        break;
      }
      case "wisp": {
        const u = t / T;
        const x = m.from[0] + (m.to[0] - m.from[0]) * u + Math.sin(t * 0.9) * 4;
        const y = m.from[1] + (m.to[1] - m.from[1]) * u + Math.sin(t * 1.7) * 6;
        const c = rgb(m.color || "#9fe0ff");
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y, 9, c, 0.35 * edge);
        glow(ctx, x, y, 3, "255,255,255", 0.9 * edge);
        if (R() < 0.3) a.parts.push({ x: x, y: y, t: 0 });
        a.parts.forEach((p) => {
          p.t += dt; p.y += dt * 4;
          ctx.fillStyle = "rgba(" + c + "," + Math.max(0, 0.7 - p.t) * edge + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        });
        a.parts = a.parts.filter((p) => p.t < 0.7);
        ctx.globalCompositeOperation = "source-over";
        break;
      }
      case "perch": {
        const fade = Math.min(1, t / 0.8, (T - t) / 0.8);
        const blink = (t % 2.6) < 0.15 ? 1 : 0;
        if (m.glowColor) glow(ctx, m.at[0], m.at[1] - 6, 16, rgb(m.glowColor), 0.3 * fade);
        drawSprite(ctx, m.sprite, blink, m.at[0], m.at[1], s, !!m.flip, (m.alpha || 1) * fade, m.pal, m.scale);
        break;
      }
      case "peek": {
        // Slide out from behind something (the clip hides the rest), look, slide back.
        const hold = m.hold || 4;
        const u = t < 1.2 ? ease(t / 1.2) : t < 1.2 + hold ? 1 : ease(Math.max(0, 1 - (t - 1.2 - hold) / 1.2));
        const d = (m.dist || 8) * (m.scale || 1) * (1 - u);
        const dx = m.dir === "right" ? -d : m.dir === "left" ? d : 0;
        const dy = m.dir === "up" ? d : 0;
        const blink = t > 1.2 && ((t - 1.2) % 1.8) < 0.15 ? 1 : 0;
        drawSprite(ctx, m.sprite, blink, m.at[0] + dx, m.at[1] + dy, s, m.dir === "left", 1, m.pal, m.scale);
        break;
      }
      case "eyes": {
        const fade = Math.min(1, t / 1.2, (T - t) / 1.2);
        const shut = (t > 2.2 && t < 2.35) || (t > 4.4 && t < 4.55);
        if (!shut) {
          const c = rgb(m.color || "#ffd84a");
          ctx.globalCompositeOperation = "lighter";
          [0, m.gap || 3].forEach((dx) => {
            glow(ctx, m.at[0] + dx, m.at[1], 3, c, 0.5 * fade);
            ctx.fillStyle = "rgba(" + c + "," + fade + ")";
            ctx.fillRect(m.at[0] + dx, m.at[1], 1, 1);
          });
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "streak": {
        const u = t / T;
        const x = a.x + a.dx * u, y = a.y + a.dy * u;
        const a2 = Math.sin(u * Math.PI);
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = "rgba(255,250,230," + (a2 * (1 - i / 12)).toFixed(3) + ")";
          ctx.fillRect(Math.round(x - a.dx * 0.02 * i), Math.round(y - a.dy * 0.02 * i), 1, 1);
        }
        break;
      }
      case "jump": {
        // A fish leaps out of the water and drops back in, with ripples.
        const [x0, y0] = m.at;
        const jt = t - 0.3, J = 1.0;
        if (jt > 0 && jt < J) {
          const u = jt / J;
          const x = x0 + u * 10, y = y0 - Math.sin(u * Math.PI) * (m.h || 12);
          const up = u < 0.5;
          ctx.globalAlpha = 1;
          ctx.fillStyle = shade(m.color || "#d8dce0", s * 0.6);
          ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
          ctx.fillRect(Math.round(x - 1), Math.round(y + (up ? 1 : -1)), 1, 1);
          ctx.fillRect(Math.round(x - 2), Math.round(y + (up ? 2 : -2)), 1, 1);
          ctx.fillRect(Math.round(x + 1), Math.round(y + (up ? -1 : 1)), 1, 1);
        }
        [[0, x0], [0.3 + J, x0 + 10]].forEach(([t0, x]) => {
          const rt = t - t0;
          if (rt < 0 || rt > 1.2) return;
          const r = 1 + rt * 6;
          ctx.globalAlpha = (1 - rt / 1.2) * 0.8;
          ctx.strokeStyle = "rgba(230,240,255,1)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y0, r, r * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
        break;
      }
      case "burst":
      case "fireworks":
      case "puff": {
        const fw = m.kind === "fireworks";
        if (t >= a.next && (m.kind === "puff" ? t < 1.2 : a.fired < (fw ? (m.count || 6) : (m.times || 1)))) {
          a.fired = (a.fired || 0) + 1;
          if (m.kind === "puff") {
            a.next = t + 0.12;
            const cols = m.colors || ["#7fe08a"];
            for (let i = 0; i < 3; i++) a.parts.push({ x: m.at[0] + (R() - 0.5) * 2, y: m.at[1], vx: (R() - 0.5) * 6, vy: -6 - R() * 6, t: 0, life: 2 + R(), c: cols[Math.floor(R() * cols.length)], r: 1 + R() * 1.5 });
          } else if (fw) {
            a.next = t + 0.5 + R() * 0.6;
            const r = m.rect, cx = r[0] + R() * r[2], cy = r[1] + R() * r[3];
            const cols = m.colors || ["#ff6a5a", "#ffd25a", "#7ad0ff", "#b88aff", "#7fe08a", "#fff4e0"];
            const c = cols[Math.floor(R() * cols.length)];
            // Far-off and soft: a thin ring of sparks, no bright flash.
            const n = 26 + Math.floor(R() * 10), sp = 16 + R() * 8;
            a.parts.push({ x: cx, y: cy + 30, vx: 0, vy: -60, t: 0, life: 0.5, c: "#fff0d0", rocket: true });
            for (let i = 0; i < n; i++) {
              const ang = (i / n) * Math.PI * 2 + R() * 0.1;
              const v = sp * (0.55 + R() * 0.5);
              a.parts.push({ x: cx, y: cy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: -0.5, life: 1.6 + R() * 0.6, c: c, g: 12 });
            }
          } else {
            a.next = t + (m.every || 0.9);
            for (let i = 0; i < (m.n || 16); i++) {
              a.parts.push({ x: m.at[0], y: m.at[1], vx: (R() - 0.5) * 50, vy: -20 - R() * 30, t: 0, life: 0.5 + R() * 0.5, c: m.color || "#ffb040", g: 80 });
            }
          }
        }
        ctx.globalCompositeOperation = "lighter";
        a.parts.forEach((p) => {
          if (p.t < 0) { p.t += dt; return; }
          p.t += dt;
          if (p.flash) { glow(ctx, p.x, p.y, 16, rgb(p.c), 0.5 * Math.max(0, 1 - p.t / p.life)); return; }
          p.vy += (p.g || 0) * dt;
          if (fw && !p.rocket) { p.vx *= 0.97; p.vy *= 0.97; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const life = 1 - p.t / p.life;
          if (life <= 0) return;
          if (m.kind === "puff") {
            p.r += dt * 2;
            glow(ctx, p.x, p.y, p.r * 2, rgb(p.c), 0.25 * life);
          } else {
            ctx.fillStyle = "rgba(" + rgb(p.c) + "," + (life * (fw ? 0.7 : 1)).toFixed(3) + ")";
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
            if (fw && life > 0.45) {
              ctx.fillStyle = "rgba(" + rgb(p.c) + "," + (life * 0.35).toFixed(3) + ")";
              ctx.fillRect(Math.round(p.x - p.vx * 0.04), Math.round(p.y - p.vy * 0.04), 1, 1);
              ctx.fillRect(Math.round(p.x - p.vx * 0.08), Math.round(p.y - p.vy * 0.08), 1, 1);
            }
          }
        });
        a.parts = a.parts.filter((p) => p.t < p.life);
        ctx.globalCompositeOperation = "source-over";
        break;
      }
      case "flock": {
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#0e0a14";
        a.parts.forEach((p) => {
          if (t < p.d) return;
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 3 * dt;
          const up = Math.sin((t + p.ph) * 18) > 0;
          const x = Math.round(p.x), y = Math.round(p.y);
          ctx.fillRect(x, y, 1, 1);
          ctx.fillRect(x - 1, y + (up ? -1 : 0), 1, 1);
          ctx.fillRect(x + 1, y + (up ? -1 : 0), 1, 1);
          ctx.fillRect(x - 2, y + (up ? -2 : 1), 1, 1);
          ctx.fillRect(x + 2, y + (up ? -2 : 1), 1, 1);
        });
        break;
      }
      case "serpent": {
        // Humps rise and sink as something long swims past, head leading.
        const u = t / T;
        const x = m.from[0] + (m.to[0] - m.from[0]) * u, y = m.from[1] + (m.to[1] - m.from[1]) * u;
        ctx.globalAlpha = edge;
        const body = "#24464a", rim = "#9cc4c0";
        for (let i = 0; i < 3; i++) {
          const hx = x - 6 - i * 13, r = 5 - i * 0.7;
          const lift = 0.5 + Math.max(0, Math.sin(t * 1.3 - i * 1.1)) * 0.7;
          for (let dx = -Math.floor(r); dx <= Math.floor(r); dx++) {
            const hgt = Math.max(1, Math.round(Math.sqrt(r * r - dx * dx) * lift * 1.2));
            ctx.fillStyle = body;
            ctx.fillRect(Math.round(hx + dx), Math.round(y - hgt), 1, hgt);
            ctx.fillStyle = rim;
            ctx.fillRect(Math.round(hx + dx), Math.round(y - hgt), 1, 1);
          }
          ctx.fillStyle = "rgba(210,225,255,0.55)";
          ctx.fillRect(Math.round(hx - r - 2), Math.round(y), 3, 1);
          ctx.fillRect(Math.round(hx + r), Math.round(y), 3, 1);
        }
        // neck and head
        const nx = Math.round(x + 4), ny = Math.round(y);
        ctx.fillStyle = body;
        ctx.fillRect(nx, ny - 9, 3, 9);
        ctx.fillRect(nx, ny - 11, 6, 3);
        ctx.fillStyle = rim;
        ctx.fillRect(nx, ny - 11, 6, 1);
        ctx.fillRect(nx, ny - 9, 1, 9);
        ctx.fillStyle = "#ffe25a";
        ctx.fillRect(nx + 3, ny - 10, 1, 1);
        ctx.fillStyle = "rgba(210,225,255,0.6)";
        ctx.fillRect(nx - 2, ny, 7, 1);
        break;
      }
      case "tentacle": {
        // A tentacle rises from the sea, curls, and sinks back.
        const rise = t < 2.5 ? ease(t / 2.5) : t < 6.5 ? 1 : ease(Math.max(0, 1 - (t - 6.5) / 2.5));
        const L = Math.round(34 * rise);
        const [bx, by] = m.at;
        ctx.globalAlpha = 1;
        for (let i = 0; i < L; i++) {
          const v = i / 34;
          // curls over at the tip
          const x = bx + Math.sin(t * 1.3 + v * 3) * v * 8 + v * v * v * 10;
          const w = Math.max(1, Math.round(7 * (1 - v)));
          ctx.fillStyle = "#4a3058";
          ctx.fillRect(Math.round(x - w / 2), by - i, w, 1);
          ctx.fillStyle = "#6e4a80";
          ctx.fillRect(Math.round(x - w / 2), by - i, 1, 1);
          if (i % 3 === 1 && w > 2) { ctx.fillStyle = "#c8a0d0"; ctx.fillRect(Math.round(x + w / 2 - 1), by - i, 1, 1); }
        }
        if (L > 0) {
          ctx.fillStyle = "rgba(220,230,255,0.8)";
          ctx.fillRect(bx - 6, by, 3, 1); ctx.fillRect(bx + 4, by, 3, 1);
          ctx.fillRect(bx - 3, by + 1, 7, 1);
        }
        break;
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------- scheduler ----------
  function Moments() {
    this.list = [];
    this.active = null;
    this.next = 0;
    this.clock = 0;
    this.last = -1;
    this.every = [4, 9]; // minutes between moments
  }
  Moments.prototype.set = function (list, key) {
    if (key === this.key) { this.list = list || []; return; }
    this.key = key;
    this.list = list || [];
    this.active = null;
    this.last = -1;
    this.schedule(0.4);
  };
  Moments.prototype.schedule = function (scale) {
    const a = this.every[0] * 60, b = this.every[1] * 60;
    this.next = this.clock + (a + Math.random() * (b - a)) * (scale || 1);
  };
  // ok(m) says whether a moment fits right now (time of day, weather).
  Moments.prototype.play = function (index) {
    if (index != null && this.list[index]) {
      this.last = index;
      this.active = start(this.list[index]);
      return true;
    }
    const ok = this.ok || (() => true);
    let pool = this.list.map((m, i) => i).filter((i) => ok(this.list[i]));
    if (index == null && pool.length > 1) pool = pool.filter((i) => i !== this.last);
    if (!pool.length) return false;
    const i = index != null && this.list[index] ? index : pool[Math.floor(Math.random() * pool.length)];
    this.last = i;
    this.active = start(this.list[i]);
    return true;
  };
  Moments.prototype.draw = function (ctx, dt, shadeAmt) {
    this.clock += dt;
    // "paused": no new moments start (the home screen stays calm); one already
    // on screen finishes. The timer keeps waiting until the idle screen.
    if (this.paused && this.clock >= this.next) this.next = this.clock + 20;
    if (!this.active && !this.paused && this.list.length && this.clock >= this.next) {
      this.play();
      this.schedule();
    }
    if (this.active) {
      step(ctx, this.active, dt, shadeAmt);
      if (this.active.done) this.active = null;
    }
  };

  window.Moments = Moments;
  window.MomentSprites = SPRITES;
})();
