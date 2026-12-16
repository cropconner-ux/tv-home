// Procedural pixel scene (used until real art is added) and the animated
// effects layer drawn over any scene.
(function () {
  "use strict";

  // ---------- helpers ----------
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(c) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix3(day, night, gold, dl, golden) {
    // Blend day/night by daylight, then pull toward gold.
    const base = hex(day).map((v, i) => v + (hex(night)[i] - v) * (1 - dl));
    const g = hex(gold);
    return "rgb(" + base.map((v, i) => Math.round(v + (g[i] - v) * golden * 0.6)).join(",") + ")";
  }

  const GROUND = {
    christmas:    { day: "#e8f0f8", night: "#4a5888", tree: "#1f4a3a", treeN: "#0e1f2a" },
    winter:       { day: "#e4ecf4", night: "#46537e", tree: "#2a4a44", treeN: "#0f1c28" },
    spring:       { day: "#6fae5a", night: "#1d3a35", tree: "#f2a7c3", treeN: "#5a3a5e" },
    summer:       { day: "#4f9a4a", night: "#173326", tree: "#2f7a3a", treeN: "#0f2a1e" },
    fall:         { day: "#b8743a", night: "#3a2a2a", tree: "#e0782f", treeN: "#4a2a1e" },
    halloween:    { day: "#8a5a32", night: "#2a1e2a", tree: "#d0601f", treeN: "#3a1e1e" },
    thanksgiving: { day: "#a8803e", night: "#33282a", tree: "#c98a2e", treeN: "#3d2a1a" },
  };

  // ---------- procedural scene ----------
  function drawProcedural(ctx, o) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const dl = o.daylight, golden = o.golden;
    const r = rng(o.seed || 7);
    ctx.clearRect(0, 0, W, H);

    // Sky in banded steps for a pixel look.
    const bands = 18;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const top = mix3("#5ea8e6", "#0a0f2e", "#5a4a8a", dl, golden * 0.4);
      const bot = mix3("#cfe6f6", "#2b2f6e", "#ff9a5a", dl, golden);
      ctx.fillStyle = mixRgb(top, bot, t);
      ctx.fillRect(0, Math.floor((i * H * 0.78) / bands), W, Math.ceil((H * 0.78) / bands) + 1);
    }

    // Stars.
    const starA = Math.max(0, 1 - dl * 1.6);
    if (starA > 0) {
      const sr = rng(99);
      for (let i = 0; i < 90; i++) {
        const x = Math.floor(sr() * W), y = Math.floor(sr() * H * 0.55);
        ctx.fillStyle = "rgba(255,255,240," + (starA * (0.4 + sr() * 0.6)).toFixed(2) + ")";
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Sun or moon.
    if (dl > 0.5) {
      const y = 40 + (1 - dl) * 60 + golden * 30;
      disc(ctx, W * 0.78, y, 11, golden > 0.3 ? "#ffcf7a" : "#fff3c4");
    } else {
      const mx = W * 0.8, my = 34;
      ctx.globalAlpha = 0.06; disc(ctx, mx, my, 22, "#f4f1dc");
      ctx.globalAlpha = 0.08; disc(ctx, mx, my, 16, "#f4f1dc");
      ctx.globalAlpha = 1; disc(ctx, mx, my, 11, "#f2eed6");
      ctx.fillStyle = "#d9d4b8";
      ctx.fillRect(mx - 4, my - 3, 3, 2); ctx.fillRect(mx + 3, my + 2, 2, 2); ctx.fillRect(mx - 1, my + 5, 2, 1);
    }

    // Distant skyline, weighted to the right so the left stays calm.
    const horizon = Math.floor(H * 0.7);
    const bld = mix3("#8aa0c2", "#141938", "#7a5a7a", dl, golden * 0.5);
    const winOn = Math.max(0, 1 - dl * 1.4);
    let x = Math.floor(W * 0.36);
    const br = rng(1234);
    while (x < W) {
      const w = 8 + Math.floor(br() * 14);
      let h = 18 + Math.floor(br() * 46);
      if (x > W * 0.58 && x < W * 0.6) h = 92;           // tall tower
      if (x > W * 0.7 && x < W * 0.72) h = 80;           // tapered tower
      ctx.fillStyle = bld;
      ctx.fillRect(x, horizon - h, w, h);
      if (h > 85) { ctx.fillRect(x + 2, horizon - h - 10, 1, 10); ctx.fillRect(x + w - 3, horizon - h - 10, 1, 10); }
      if (winOn > 0) {
        for (let wy = horizon - h + 3; wy < horizon - 2; wy += 3) {
          for (let wx = x + 2; wx < x + w - 1; wx += 3) {
            if (br() < 0.35) {
              ctx.fillStyle = "rgba(255,206,120," + (winOn * 0.9).toFixed(2) + ")";
              ctx.fillRect(wx, wy, 1, 1);
            }
          }
        }
      } else { for (let k = 0; k < h; k += 3) br(); }
      x += w + 1 + Math.floor(br() * 3);
    }

    // Ground.
    const g = GROUND[o.season] || GROUND.winter;
    const gFar = mix3(g.day, g.night, "#d08a5a", dl, golden * 0.5);
    ctx.fillStyle = gFar;
    for (let gx = 0; gx < W; gx++) {
      const hy = horizon - Math.round(4 + 4 * Math.sin(gx / 37) + 3 * Math.sin(gx / 13 + 1));
      ctx.fillRect(gx, hy, 1, H - hy);
    }
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    for (let gx = 0; gx < W; gx++) {
      const hy = Math.floor(H * 0.86) - Math.round(5 * Math.sin(gx / 29 + 2) + 3 * Math.sin(gx / 11));
      ctx.fillRect(gx, hy, 1, H - hy);
    }
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.floor(r() * W), horizon + 4 + Math.floor(r() * (H - horizon)), 3, 1);

    // Trees along the horizon, on the right side.
    const tc = mix3(g.tree, g.treeN, "#a05a3a", dl, golden * 0.3);
    const tr = rng(42);
    const pine = o.season === "christmas" || o.season === "winter";
    for (let i = 0; i < 16; i++) {
      const tx = Math.floor(W * 0.42 + tr() * W * 0.58);
      const th = 14 + Math.floor(tr() * 16);
      const base = horizon + 6 + Math.floor(tr() * 26);
      if (pine) drawPine(ctx, tx, base, th, tc, o.season === "christmas", tr, dl);
      else drawRoundTree(ctx, tx, base, th, tc, tr);
    }

    // Seasonal props.
    if (o.season === "halloween") {
      const pr = rng(5);
      for (let i = 0; i < 7; i++) drawPumpkin(ctx, Math.floor(W * 0.45 + pr() * W * 0.5), H - 18 - Math.floor(pr() * 20), dl);
    }
    if (o.season === "thanksgiving" || o.season === "fall") {
      const hr = rng(8);
      for (let i = 0; i < 4; i++) {
        const hx = Math.floor(W * 0.5 + hr() * W * 0.45), hy = H - 22 - Math.floor(hr() * 14);
        ctx.fillStyle = mix3("#d8b04a", "#4a3a2a", "#e0a050", dl, golden * 0.4);
        ctx.fillRect(hx, hy, 12, 7);
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(hx, hy + 3, 12, 1);
      }
    }
  }

  function mixRgb(a, b, t) {
    const pa = a.match(/\d+/g).map(Number), pb = b.match(/\d+/g).map(Number);
    return "rgb(" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",") + ")";
  }
  function disc(ctx, cx, cy, rad, color) {
    ctx.fillStyle = color;
    for (let y = -rad; y <= rad; y++) {
      const w = Math.floor(Math.sqrt(rad * rad - y * y));
      ctx.fillRect(Math.floor(cx - w), Math.floor(cy + y), w * 2 + 1, 1);
    }
  }
  function drawPine(ctx, x, base, h, color, lights, r, dl) {
    ctx.fillStyle = color;
    for (let y = 0; y < h; y++) {
      const w = Math.floor((y / h) * (h * 0.38)) + 1;
      ctx.fillRect(x - w, base - h + y, w * 2 + 1, 1);
    }
    ctx.fillStyle = "#3a2a22";
    ctx.fillRect(x, base, 1, 3);
    // Snow caps.
    ctx.fillStyle = "rgba(240,246,255,0.55)";
    ctx.fillRect(x, base - h, 1, 1);
    if (lights) {
      const cols = ["#ff5a5a", "#ffd25a", "#5ad1ff", "#7aff8a"];
      const a = 0.45 + (1 - dl) * 0.55;
      for (let i = 0; i < Math.floor(h / 3); i++) {
        const ly = base - h + 3 + Math.floor(r() * (h - 3));
        const span = Math.floor(((ly - (base - h)) / h) * (h * 0.38));
        const lx = x - span + Math.floor(r() * (span * 2 + 1));
        ctx.globalAlpha = a;
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(lx, ly, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
  }
  function drawRoundTree(ctx, x, base, h, color, r) {
    ctx.fillStyle = "#3a2a22";
    ctx.fillRect(x, base - Math.floor(h * 0.4), 2, Math.floor(h * 0.4) + 2);
    ctx.fillStyle = color;
    const rad = Math.floor(h * 0.38);
    disc(ctx, x + 1, base - Math.floor(h * 0.55), rad, color);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x - Math.floor(rad / 2), base - Math.floor(h * 0.55) - Math.floor(rad / 2), 2, 2);
    r();
  }
  function drawPumpkin(ctx, x, y, dl) {
    ctx.fillStyle = "#e0701f";
    ctx.fillRect(x, y, 7, 5);
    ctx.fillRect(x + 1, y - 1, 5, 7);
    ctx.fillStyle = "#3a5a2a";
    ctx.fillRect(x + 3, y - 2, 1, 1);
    if (dl < 0.6) {
      ctx.fillStyle = "#ffd25a";
      ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillRect(x + 5, y + 1, 1, 1);
      ctx.fillRect(x + 2, y + 3, 3, 1);
      ctx.globalAlpha = 0.12;
      disc(ctx, x + 3, y + 2, 7, "#ffb43c");
      ctx.globalAlpha = 1;
    }
  }

  // ---------- effects layer ----------
  function FX(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext("2d");
    this.W = canvas.width;
    this.H = canvas.height;
    this.types = [];
    this.parts = [];
    this.daylight = 1;
    this.running = false;
    this.last = 0;
    this._tick = this.tick.bind(this);
  }
  // list: [{ type, count?, clip? }]. Items with clip only draw inside
  // the windows (1920x1080 rects), for indoor scenes.
  FX.prototype.set = function (list, daylight, windows) {
    this.daylight = daylight;
    const key = JSON.stringify([list, windows || null]);
    if (key === this.key) return;
    this.key = key;
    this.windows = windows || null;
    this.parts = [];
    const counts = { snow: 140, rain: 160, leaves: 26, petals: 34, fireflies: 28, sparkle: 26, embers: 34, runes: 18, dust: 26,
      birds: 2, bats: 4, shimmer: 22, mist: 6, lightning: 1 };
    // Point effects (steam, smoke, glow) get their count per point in "at".
    const perPoint = { steam: 9, smoke: 14, glow: 1 };
    list.forEach((item) => {
      const pts = item.at || [null];
      pts.forEach((pt) => {
        const n = perPoint[item.type] ? (item.count || perPoint[item.type]) : (item.count || counts[item.type] || 0);
        for (let i = 0; i < n; i++) {
          const p = this.spawn(item.type, true, item, pt);
          p.clip = !!item.clip;
          this.parts.push(p);
        }
      });
    });
  };
  FX.prototype.respawn = function (i, p) {
    const q = this.spawn(p.type, false, p.src, p.pt);
    q.clip = p.clip;
    this.parts[i] = q;
  };
  FX.prototype.clipPath = function (ctx) {
    const k = this.W / 1920;
    ctx.beginPath();
    (this.windows || []).forEach((w) => {
      if (w[4] === "o") ctx.ellipse((w[0] + w[2] / 2) * k, (w[1] + w[3] / 2) * k, w[2] / 2 * k, w[3] / 2 * k, 0, 0, Math.PI * 2);
      else ctx.rect(w[0] * k, w[1] * k, w[2] * k, w[3] * k);
    });
    ctx.clip();
  };
  const PACE = { leaves: 0.65, petals: 0.65, snow: 0.8, birds: 0.7, bats: 0.7, fireflies: 0.7, dust: 0.7,
    runes: 0.7, sparkle: 0.6, embers: 0.75, steam: 0.75, smoke: 0.75, glow: 0.7, shimmer: 0.7, mist: 0.7 };
  FX.prototype.spawn = function (type, anywhere, src, pt) {
    const W = this.W, H = this.H, R = Math.random, k = W / 1920;
    const p = { type: type, x: R() * W, y: anywhere ? R() * H : -4, t: R() * 100, src: src || null, pt: pt || null };
    const rect = src && src.rect ? src.rect.map((v) => v * k) : null;
    switch (type) {
      case "snow": p.vy = 6 + R() * 16; p.size = R() < 0.25 ? 2 : 1; p.sway = 4 + R() * 8; break;
      case "rain": p.vy = 160 + R() * 80; p.len = 4 + Math.floor(R() * 4); break;
      case "leaves":
        p.vy = 10 + R() * 12; p.vx = 6 + R() * 10; p.sway = 10 + R() * 10;
        p.color = ["#e0782f", "#c8442a", "#e8b23a", "#a85a2a"][Math.floor(R() * 4)];
        break;
      case "petals": p.vy = 6 + R() * 8; p.vx = 8 + R() * 8; p.sway = 8; p.color = R() < 0.5 ? "#f7b6cf" : "#fde2ec"; break;
      case "fireflies": p.y = H * 0.45 + R() * H * 0.55; p.vx = 0; p.vy = 0; p.phase = R() * 6.28; break;
      case "birds": {
        // A small flock crossing the sky, then a pause before the next.
        const r = rect || [0, 0, W, H * 0.4];
        p.dir = R() < 0.5 ? 1 : -1;
        p.x = p.dir > 0 ? r[0] - 10 : r[0] + r[2] + 10;
        p.y = r[1] + R() * r[3] * 0.8;
        p.vx = p.dir * (9 + R() * 6);
        p.wait = anywhere ? R() * 20 : 8 + R() * 25;
        p.n = 3 + Math.floor(R() * 4);
        p.vee = src && src.vee;
        p.color = (src && src.color) || "40,38,48";
        break;
      }
      case "bats": {
        const r = rect || [0, 0, W, H * 0.5];
        p.x = r[0] + R() * r[2]; p.y = r[1] + R() * r[3];
        p.vx = (R() < 0.5 ? -1 : 1) * (10 + R() * 8); p.phase = R() * 6.28; p.wait = anywhere ? R() * 8 : 4 + R() * 14;
        break;
      }
      case "shimmer":
        if (rect) { p.x = rect[0] + R() * rect[2]; p.y = rect[1] + R() * rect[3]; } else { p.y = H * 0.6 + R() * H * 0.4; }
        p.phase = R() * 6.28; p.speed = 0.8 + R() * 1.6; p.len = 1 + Math.floor(R() * 3);
        p.color = (src && src.color) || "255,255,255";
        break;
      case "mist": {
        const r = rect || [0, H * 0.6, W, H * 0.4];
        p.r = (r[3] * 0.5) * (0.6 + R() * 0.6); p.x = anywhere ? r[0] + R() * r[2] : r[0] - p.r * 2;
        p.y = r[1] + r[3] * (0.3 + R() * 0.5); p.vx = 1.2 + R() * 1.5; p.phase = R() * 6.28;
        break;
      }
      case "lightning": p.next = 4 + R() * 10; p.flash = 0; break;
      case "sparkle":
        p.y = R() * H * 0.5; p.phase = R() * 6.28; p.speed = 0.6 + R() * 1.4;
        if (rect) { p.x = rect[0] + R() * rect[2]; p.y = rect[1] + R() * rect[3]; }
        p.color = (src && src.color) || "255,250,220";
        break;
      case "steam":
      case "smoke": {
        const big = type === "smoke";
        p.x = pt[0] * k + (R() - 0.5) * (big ? 6 : 2); p.y = pt[1] * k;
        p.vy = -(big ? 5 + R() * 5 : 3.5 + R() * 3); p.sway = big ? 3 : 2; p.phase = R() * 6.28;
        p.max = big ? 5 + R() * 4 : 2.8 + R() * 2.2;
        p.t = anywhere ? R() * p.max : 0;
        p.y += p.vy * p.t;
        p.color = (src && src.color) || (big ? "150,150,160" : "240,240,245");
        break;
      }
      case "glow":
        p.x = pt[0] * k; p.y = pt[1] * k; p.r = (pt[2] || 120) * k;
        p.phase = R() * 100; p.color = (src && src.color) || "255,170,80";
        p.speed = (src && src.speed) || 1;
        break;
      case "dust":
        if (rect) { p.x = rect[0] + R() * rect[2]; p.y = rect[1] + R() * rect[3]; }
        p.vx = (R() - 0.5) * 1.5; p.vy = (R() - 0.3) * 1; p.phase = R() * 6.28;
        break;
      case "embers":
        p.x = W * 0.35 + R() * W * 0.65; p.y = anywhere ? R() * H : H + 2;
        if (rect) { p.x = rect[0] + R() * rect[2]; p.y = rect[1] + rect[3] - (anywhere ? R() * rect[3] : 0); }
        p.vy = -(8 + R() * 14); p.sway = 6 + R() * 8; p.life = 0; p.max = 4 + R() * 6;
        break;
      case "runes":
        p.x = W * 0.35 + R() * W * 0.65; p.y = anywhere ? H * 0.3 + R() * H * 0.7 : H + 2;
        p.vy = -(3 + R() * 5); p.phase = R() * 6.28;
        p.color = R() < 0.7 ? "120,220,255" : "190,140,255";
        break;
    }
    if (rect && (type === "leaves" || type === "petals")) { p.x = rect[0] + R() * rect[2]; p.y = anywhere ? rect[1] + R() * (H - rect[1]) : rect[1] + R() * rect[3]; }
    if (rect && type === "fireflies") { p.x = rect[0] + R() * rect[2]; p.y = rect[1] + R() * rect[3]; }
    return p;
  };
  FX.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._tick);
  };
  FX.prototype.stop = function () { this.running = false; };
  FX.prototype.tick = function (now) {
    if (!this.running) return;
    const rdt = Math.min(0.1, (now - this.last) / 1000);
    // ~30 fps is plenty and keeps the TV box cool.
    if (rdt < 1 / 32) { requestAnimationFrame(this._tick); return; }
    this.last = now;
    const ctx = this.ctx, W = this.W, H = this.H, night = 1 - this.daylight;
    ctx.clearRect(0, 0, W, H);
    const hasClip = this.parts.some((p) => p.clip);
    if (hasClip) { ctx.save(); this.clipPath(ctx); }
    for (let pass = hasClip ? 0 : 1; pass < 2; pass++) {
    if (pass === 1 && hasClip) ctx.restore();
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (!!p.clip !== (pass === 0)) continue;
      // Each kind of particle runs at its own slowed pace (rain stays real).
      const dt = rdt * (PACE[p.type] || 1);
      p.t += dt;
      // Some things only show by day (birds) or by night (lit windows, bats).
      const when = p.src && p.src.when;
      const vis = when === "night" ? Math.max(0, night * 1.25 - 0.25) : when === "day" ? Math.max(0, this.daylight * 1.25 - 0.25) : 1;
      ctx.globalAlpha = vis;
      switch (p.type) {
        case "snow":
          p.y += p.vy * dt;
          p.x += Math.sin(p.t * 0.8 + i) * p.sway * dt;
          ctx.fillStyle = "rgba(255,255,255," + (0.65 + night * 0.25).toFixed(2) + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          break;
        case "rain":
          p.y += p.vy * dt; p.x -= p.vy * 0.15 * dt;
          ctx.fillStyle = "rgba(180,200,230,0.45)";
          for (let k = 0; k < p.len; k++) ctx.fillRect(Math.round(p.x + k * 0.15), Math.round(p.y - k), 1, 1);
          break;
        case "leaves":
        case "petals":
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(p.t * 1.6 + i) * p.sway) * dt;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = (0.9 - night * 0.3) * vis;
          if (Math.sin(p.t * 4 + i) > 0) ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
          else ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2);
          ctx.globalAlpha = vis;
          break;
        case "fireflies": {
          p.vx += (Math.random() - 0.5) * 20 * dt;
          p.vy += (Math.random() - 0.5) * 20 * dt;
          p.vx *= 0.98; p.vy *= 0.98;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const fr = p.src && p.src.rect;
          if (fr) {
            const k = W / 1920;
            if (p.x < fr[0] * k || p.x > (fr[0] + fr[2]) * k) p.vx = -p.vx;
            if (p.y < fr[1] * k || p.y > (fr[1] + fr[3]) * k) p.vy = -p.vy;
          } else if (p.y < H * 0.4) p.vy += 4 * dt;
          const glow = Math.max(0, Math.sin(p.t * 1.7 + p.phase)) * Math.max(0, night * 1.3 - 0.2);
          if (glow > 0.02) {
            ctx.fillStyle = "rgba(220,255,120," + (glow * 0.22).toFixed(3) + ")";
            ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
            ctx.fillStyle = "rgba(240,255,160," + glow.toFixed(3) + ")";
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          }
          break;
        }
        case "embers": {
          p.y += p.vy * dt;
          p.x += Math.sin(p.t * 2 + i) * p.sway * dt;
          const life = 1 - p.t / p.max;
          const a = Math.max(0, life) * (0.55 + 0.45 * Math.sin(p.t * 9 + i));
          ctx.fillStyle = "rgba(255," + (140 + Math.round(life * 80)) + ",60," + a.toFixed(3) + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          break;
        }
        case "runes": {
          p.y += p.vy * dt;
          p.x += Math.sin(p.t * 0.7 + p.phase) * 4 * dt;
          const a = 0.35 + 0.35 * Math.sin(p.t * 1.5 + p.phase);
          ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.3).toFixed(3) + ")";
          ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
          ctx.fillStyle = "rgba(" + p.color + "," + a.toFixed(3) + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          break;
        }
        case "birds": {
          if (p.wait > 0) { p.wait -= dt; break; }
          p.x += p.vx * dt;
          const by = p.y + Math.sin(p.t * 0.7) * 2;
          ctx.fillStyle = "rgba(" + p.color + ",0.75)";
          for (let b = 0; b < p.n; b++) {
            const off = p.vee ? Math.abs(b - (p.n - 1) / 2) : b;
            const bx = Math.round(p.x - p.dir * off * (p.vee ? 5 : 7)), byy = Math.round(by + (p.vee ? off * 3 : Math.sin(b * 1.7) * 4));
            const up = Math.sin(p.t * 9 + b * 1.3) > 0;
            ctx.fillRect(bx, byy, 1, 1);
            ctx.fillRect(bx - 1, byy - (up ? 1 : 0), 1, 1);
            ctx.fillRect(bx + 1, byy - (up ? 1 : 0), 1, 1);
          }
          const r = (p.src && p.src.rect) ? p.src.rect.map((v) => v * W / 1920) : [0, 0, W, H];
          if (p.x < r[0] - 60 || p.x > r[0] + r[2] + 60) this.respawn(i, p);
          continue;
        }
        case "bats": {
          if (p.wait > 0) { p.wait -= dt; continue; }
          p.x += p.vx * dt; p.y += Math.sin(p.t * 2.3 + p.phase) * 8 * dt;
          const up = Math.sin(p.t * 14 + p.phase) > 0, bx = Math.round(p.x), byy = Math.round(p.y);
          ctx.fillStyle = "rgba(18,14,26,0.9)";
          ctx.fillRect(bx, byy, 1, 1);
          ctx.fillRect(bx - 1, byy + (up ? -1 : 0), 1, 1); ctx.fillRect(bx + 1, byy + (up ? -1 : 0), 1, 1);
          ctx.fillRect(bx - 2, byy + (up ? -1 : 1), 1, 1); ctx.fillRect(bx + 2, byy + (up ? -1 : 1), 1, 1);
          if (p.x < -8 || p.x > W + 8) this.respawn(i, p);
          continue;
        }
        case "shimmer": {
          const a = Math.pow(Math.max(0, Math.sin(p.t * p.speed + p.phase)), 4) * (0.35 + night * 0.25);
          if (a > 0.02) {
            ctx.fillStyle = "rgba(" + p.color + "," + a.toFixed(3) + ")";
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.len, 1);
          } else if (Math.random() < 0.01) this.respawn(i, p);
          continue;
        }
        case "mist": {
          p.x += p.vx * dt;
          const a = 0.05 + 0.02 * Math.sin(p.t * 0.3 + p.phase);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, "rgba(200,205,220," + a.toFixed(3) + ")");
          g.addColorStop(1, "rgba(200,205,220,0)");
          ctx.save(); ctx.translate(p.x, p.y); ctx.scale(2.2, 0.6); ctx.translate(-p.x, -p.y);
          ctx.fillStyle = g;
          ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          ctx.restore();
          const r = (p.src && p.src.rect) ? p.src.rect.map((v) => v * W / 1920) : [0, 0, W, H];
          if (p.x - p.r * 2.2 > r[0] + r[2]) this.respawn(i, p);
          continue;
        }
        case "lightning": {
          p.next -= dt;
          if (p.next <= 0) { p.flash = 0.45; p.next = 7 + Math.random() * 16; }
          if (p.flash > 0) {
            p.flash -= dt;
            const k = p.flash > 0.3 ? 1 : p.flash > 0.2 ? 0.2 : p.flash > 0.1 ? 0.7 : 0.15;
            ctx.fillStyle = "rgba(210,205,255," + (0.16 * k).toFixed(3) + ")";
            ctx.fillRect(0, 0, W, H);
          }
          continue;
        }
        case "steam":
        case "smoke": {
          p.y += p.vy * dt;
          p.x += Math.sin(p.t * 1.3 + p.phase) * p.sway * dt;
          const life = p.t / p.max;
          const a = Math.sin(Math.PI * Math.min(1, life)) * (p.type === "smoke" ? 0.22 : 0.3);
          ctx.fillStyle = "rgba(" + p.color + "," + a.toFixed(3) + ")";
          const sz = p.type === "smoke" ? (life > 0.5 ? 3 : 2) : (life > 0.6 ? 2 : 1);
          ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
          if (p.t > p.max) this.respawn(i, p);
          continue;
        }
        case "glow": {
          // Firelight and candlelight: a soft pool of light that wavers.
          const n = Math.sin(p.t * 7.3 * p.speed + p.phase) * 0.5 + Math.sin(p.t * 3.1 * p.speed + p.phase * 2) * 0.35 +
            Math.sin(p.t * 13.7 * p.speed) * 0.15;
          const a = (0.16 + 0.07 * n) * (0.55 + night * 0.45);
          const r = p.r * (1 + 0.04 * n);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, "rgba(" + p.color + "," + a.toFixed(3) + ")");
          g.addColorStop(0.45, "rgba(" + p.color + "," + (a * 0.4).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + p.color + ",0)");
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = g;
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
          ctx.globalCompositeOperation = "source-over";
          continue;
        }
        case "dust": {
          p.x += (p.vx + Math.sin(p.t * 0.4 + p.phase) * 0.8) * dt;
          p.y += (p.vy + Math.cos(p.t * 0.3 + p.phase) * 0.6) * dt;
          const a = (0.25 + 0.25 * Math.sin(p.t * 0.9 + p.phase)) * (0.4 + this.daylight * 0.6);
          ctx.fillStyle = "rgba(255,245,210," + a.toFixed(3) + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          const rc = p.src && p.src.rect;
          if (rc) {
            const k = W / 1920;
            if (p.x < rc[0] * k || p.x > (rc[0] + rc[2]) * k || p.y < rc[1] * k || p.y > (rc[1] + rc[3]) * k) this.respawn(i, p);
          }
          continue;
        }
        case "sparkle": {
          const a = Math.pow(Math.max(0, Math.sin(p.t * p.speed + p.phase)), 6) * (0.25 + night * 0.75);
          if (a > 0.02) {
            const x = Math.round(p.x), y = Math.round(p.y);
            ctx.fillStyle = "rgba(" + p.color + "," + a.toFixed(3) + ")";
            ctx.fillRect(x, y, 1, 1);
            ctx.fillStyle = "rgba(" + p.color + "," + (a * 0.45).toFixed(3) + ")";
            ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1);
            ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
          }
          if (a === 0 && Math.random() < 0.002) this.respawn(i, p);
          break;
        }
      }
      if (p.type === "embers" || p.type === "runes" || p.type === "sparkle") {
        if (p.y < -4 || (p.max && p.t > p.max)) this.respawn(i, p);
        continue;
      }
      if (p.y > H + 4 || p.x > W + 6 || p.x < -6 || (p.type === "fireflies" && p.y > H + 2)) {
        if (p.type === "fireflies") { p.x = Math.random() * W; p.y = H * 0.5 + Math.random() * H * 0.45; p.vx = p.vy = 0; }
        else this.respawn(i, p);
      }
    }
    }
    ctx.globalAlpha = 1;
    if (this.after) this.after(ctx, rdt);
    requestAnimationFrame(this._tick);
  };

  window.Scene = { drawProcedural: drawProcedural, FX: FX };
})();
