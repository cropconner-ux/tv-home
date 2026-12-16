// Pixel decorations for the app tiles, matched to the scene:
// snow on top, frost in the corners, string lights, vines, fall leaves,
// cobwebs, rain running down the glass, or glowing gold corners.
(function () {
  const U = 6;          // one art pixel = 6 screen px, about the scenes' own pixel size
  const PADX = 2, PADT = 4, PADB = 3; // room around the tile, in art pixels

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  }
  function px(x, y, c, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"' + (extra || "") + "/>";
  }

  const MAKERS = {
    snow(w, h, R) {
      let s = "", hgt = 2;
      for (let x = 0; x < w; x++) {
        if (R() < 0.22) hgt = Math.max(2, Math.min(4, hgt + (R() < 0.5 ? -1 : 1)));
        const edge = Math.min(x, w - 1 - x);
        const hh = Math.min(hgt, edge + 1);
        for (let k = 0; k < hh; k++) s += px(PADX + x, PADT - k, k === 0 ? "#c4d3ec" : k === hh - 1 ? "#ffffff" : "#eef4ff");
        if (hh > 1 && R() < 0.1) {
          const len = 1 + Math.floor(R() * 2);
          for (let k = 1; k <= len; k++) s += px(PADX + x, PADT + k, "#dbe8ff", ' opacity="' + (0.9 - k * 0.2).toFixed(2) + '"');
        }
      }
      return s;
    },
    frost(w, h, R) {
      let s = "";
      const corners = [[0, 0, 1, 1], [w - 1, h - 1, -1, -1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1]];
      corners.forEach((c, i) => {
        const Rad = i < 2 ? 11 : 6;
        for (let dx = 0; dx < Rad; dx++) for (let dy = 0; dy < Rad; dy++) {
          const d = Math.sqrt(dx * dx + dy * dy) / Rad;
          if (d < 1 && R() < Math.pow(1 - d, 1.6) * 0.9) {
            s += px(PADX + c[0] + c[2] * dx, PADT + c[1] + c[3] * dy, R() < 0.3 ? "#ffffff" : "#d6e6ff",
              ' opacity="' + (0.35 + (1 - d) * 0.5).toFixed(2) + '"');
          }
        }
      });
      return s;
    },
    lights(w, h, R) {
      let s = "";
      const swags = Math.max(2, Math.round(w / 22));
      const colors = ["#ff5a4a", "#5fd36a", "#ffd25a", "#6ab8ff"];
      let n = 0;
      for (let x = 0; x < w; x++) {
        const y = Math.round(Math.abs(Math.sin(Math.PI * swags * x / w)) * 2.2);
        s += px(PADX + x, PADT - 1 + y, "#2c4a2a");
        if (x % 6 === 3) {
          const c = colors[n % 4];
          const cls = ' class="bulb" style="animation-delay:' + (-(n % 4) * 0.6 - R() * 0.3).toFixed(2) + 's"';
          s += '<g' + cls + ">" + px(PADX + x, PADT + y, c) + px(PADX + x, PADT + y + 1, c) + "</g>";
          n++;
        }
      }
      return s;
    },
    vines(w, h, R) {
      let s = "";
      const stem = "#3f7a3a", leaf = ["#5fb24f", "#7fcf6a", "#4a9a40"];
      // Along the top from one corner, then a couple of strands hanging down.
      const fromLeft = R() < 0.5, run = Math.floor(w * (0.35 + R() * 0.35));
      let y = 0;
      for (let i = 0; i < run; i++) {
        const x = fromLeft ? i : w - 1 - i;
        if (R() < 0.25) y = Math.max(-1, Math.min(1, y + (R() < 0.5 ? -1 : 1)));
        s += px(PADX + x, PADT + y, stem);
        if (i % 2 === 1) s += px(PADX + x, PADT + y + (R() < 0.5 ? -1 : 1), leaf[Math.floor(R() * 3)]);
      }
      const strands = 1 + Math.floor(R() * 2);
      for (let k = 0; k < strands; k++) {
        let x = fromLeft ? 2 + Math.floor(R() * (run - 2)) : w - 3 - Math.floor(R() * (run - 2));
        const len = 5 + Math.floor(R() * Math.min(12, h * 0.4));
        for (let j = 1; j <= len; j++) {
          if (R() < 0.2) x += R() < 0.5 ? -1 : 1;
          s += px(PADX + x, PADT + j, stem);
          if (j % 2 === 0) {
            const side = (j / 2) % 2 ? 1 : -1;
            s += px(PADX + x + side, PADT + j, leaf[Math.floor(R() * 3)]) + px(PADX + x + side * 2, PADT + j - 1, leaf[Math.floor(R() * 3)]);
          }
        }
      }
      return s;
    },
    leaves(w, h, R) {
      let s = "";
      const colors = ["#e0782f", "#c8442a", "#e8b23a", "#a85a2a"];
      const shapes = [[[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[1, 0], [2, 0], [0, 1], [1, 1], [0, 2]]];
      const n = 3 + Math.floor(R() * 2);
      for (let i = 0; i < n; i++) {
        const x = Math.floor((i + 0.2 + R() * 0.6) * w / n), c = colors[Math.floor(R() * 4)];
        const sh = shapes[Math.floor(R() * 3)], top = i === n - 1 && R() < 0.6 ? PADT + 4 + Math.floor(R() * (h - 10)) : PADT - 2;
        sh.forEach((p) => { s += px(PADX + Math.min(w - 3, x) + p[0], top + p[1], c); });
      }
      return s;
    },
    web(w, h, R) {
      let s = "";
      const cx = PADX + w - 1, cy = PADT, L = Math.min(14, h * 0.45);
      const col = "#ffffff";
      const angs = [0.5, 0.75, 1.0, 1.25].map((a) => a * Math.PI);
      angs.forEach((a) => {
        for (let r = 0; r < L; r++) s += px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), col, ' opacity="0.35"');
      });
      [4, 8, 12].filter((r) => r < L).forEach((r) => {
        for (let a = Math.PI * 0.5; a <= Math.PI; a += 0.9 / r) {
          s += px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * (0.92 + R() * 0.1)), col, ' opacity="0.28"');
        }
      });
      // A little spider on a thread.
      const sx = PADX + Math.floor(w * (0.2 + R() * 0.3)), drop = 4 + Math.floor(R() * 6);
      for (let j = 0; j < drop; j++) s += px(sx, PADT + j, col, ' opacity="0.3"');
      s += '<g class="spider">' + px(sx, PADT + drop, "#1a1a22") + px(sx - 1, PADT + drop + 1, "#1a1a22") +
        px(sx, PADT + drop + 1, "#1a1a22") + px(sx + 1, PADT + drop + 1, "#1a1a22") + "</g>";
      return s;
    },
    rain(w, h, R) {
      let s = "";
      // Beads sitting on the glass.
      const beads = Math.floor(w * h / 70);
      for (let i = 0; i < beads; i++) {
        s += px(PADX + 1 + Math.floor(R() * (w - 2)), PADT + 1 + Math.floor(R() * (h - 2)), "#dbeaff", ' opacity="' + (0.25 + R() * 0.35).toFixed(2) + '"');
      }
      // A few drops running down, leaving a trail.
      const runs = 2 + Math.floor(R() * 2);
      for (let i = 0; i < runs; i++) {
        const x = PADX + 2 + Math.floor(R() * (w - 4));
        const dur = (3.5 + R() * 3).toFixed(2), delay = (-R() * 6).toFixed(2);
        s += '<g class="drip" style="--fall:' + h + "px;animation-duration:" + dur + "s;animation-delay:" + delay + 's">' +
          px(x, PADT, "#eef6ff", ' opacity="0.85"') + px(x, PADT - 1, "#dbeaff", ' opacity="0.45"') + px(x, PADT - 2, "#dbeaff", ' opacity="0.2"') + "</g>";
      }
      return s;
    },
    runes(w, h) {
      let s = "";
      const g = "#e8c46a";
      [[0, 0, 1, 1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]].forEach((c) => {
        for (let k = 0; k < 5; k++) { s += px(PADX + c[0] + c[2] * k, PADT + c[1], g) + px(PADX + c[0], PADT + c[1] + c[3] * k, g); }
        s += px(PADX + c[0] + c[2] * 2, PADT + c[1] + c[3] * 2, g);
      });
      return '<g class="glowy">' + s + "</g>";
    },
  };

  // Draw the decoration for one tile (size in screen px).
  function draw(theme, width, height, seed) {
    const make = MAKERS[theme];
    if (!make) return "";
    const w = Math.round(width / U), h = Math.round(height / U);
    const W = w + PADX * 2, H = h + PADT + PADB;
    return '<svg class="deco-svg deco-' + theme + '" viewBox="0 0 ' + W + " " + H + '" width="' + W * U + '" height="' + H * U +
      '" shape-rendering="crispEdges" style="left:' + (-PADX * U) + "px;top:" + (-PADT * U) + 'px">' + make(w, h, rng(seed)) + "</svg>";
  }

  window.TileDeco = { draw: draw, themes: Object.keys(MAKERS) };
})();
