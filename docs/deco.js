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
      const cx = PADX + w - 1, cy = PADT, L = Math.min(11, w * 0.28, h * 0.4);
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
      if (w < 35) return s; // small tile: just the web
      const sx = PADX + Math.floor(w * (0.2 + R() * 0.3)), drop = 3 + Math.floor(R() * 4);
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
    icicles(w, h, R) {
      let s = "";
      for (let x = 0; x < w; x++) s += px(PADX + x, PADT - 1, "#eef4ff") + px(PADX + x, PADT, "#c4d3ec");
      for (let x = 2; x < w - 2; x += 2 + Math.floor(R() * 3)) {
        const len = 1 + Math.floor(R() * 5);
        for (let k = 1; k <= len; k++) s += px(PADX + x, PADT + k, k === len ? "#ffffff" : "#cfe0f8", ' opacity="' + (0.95 - k * 0.08).toFixed(2) + '"');
        if (len >= 4 && R() < 0.5) s += '<g class="drop" style="--fall:' + (h - len) + 'px;animation-delay:' + (-R() * 6).toFixed(2) + 's">' + px(PADX + x, PADT + len + 1, "#dbeaff", ' opacity="0.8"') + "</g>";
      }
      return s;
    },
    pumpkins(w, h, R) {
      // One little pumpkin sitting on the tile, sometimes two.
      let s = "";
      const n = w > 40 && R() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = PADX + Math.floor((0.15 + R() * 0.7) * (w - 6)), y = PADT - 4;
        const body = ["..oooo..", ".oOooOo.", "oOooooOo", "oOooooOo", ".oOooOo."];
        s += px(x + 3, y - 1, "#5a7a2a") + px(x + 4, y - 2, "#5a7a2a");
        body.forEach((row, ry) => row.split("").forEach((c, rx) => {
          if (c === "o") s += px(x + rx - 1, y + ry, "#e8862a");
          if (c === "O") s += px(x + rx - 1, y + ry, "#c8601e");
        }));
      }
      return s;
    },
    blossoms(w, h, R) {
      // A flowering branch along the top, a petal or two resting on the glass.
      let s = "";
      const fromLeft = R() < 0.5, run = Math.floor(w * (0.4 + R() * 0.3));
      let y = 0;
      for (let i = 0; i < run; i++) {
        const x = fromLeft ? i : w - 1 - i;
        if (R() < 0.2) y = Math.max(-1, Math.min(1, y + (R() < 0.5 ? -1 : 1)));
        s += px(PADX + x, PADT + y, "#6a4a3a");
        if (R() < 0.45) {
          const c = R() < 0.6 ? "#f7b6cf" : "#fde2ec", dy = R() < 0.5 ? -1 : 1;
          s += px(PADX + x, PADT + y + dy, c) + (R() < 0.5 ? px(PADX + x + 1, PADT + y + dy, c) : "");
        }
      }
      for (let k = 0; k < 2; k++) s += px(PADX + 3 + Math.floor(R() * (w - 6)), PADT + 4 + Math.floor(R() * (h - 8)), "#f7b6cf", ' opacity="0.8"');
      return s;
    },
    fireflies(w, h, R) {
      let s = "";
      const n = 3 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const x = PADX - 1 + Math.floor(R() * (w + 2)), y = R() < 0.5 ? PADT - 2 - Math.floor(R() * 2) : PADT + h - 1 + Math.floor(R() * 3);
        s += '<g class="fly" style="animation-delay:' + (-R() * 4).toFixed(2) + 's;animation-duration:' + (2.5 + R() * 2.5).toFixed(2) + 's">' +
          px(x, y, "#f0ff9a") + px(x - 1, y, "#d8ff60", ' opacity="0.35"') + px(x + 1, y, "#d8ff60", ' opacity="0.35"') +
          px(x, y - 1, "#d8ff60", ' opacity="0.35"') + px(x, y + 1, "#d8ff60", ' opacity="0.35"') + "</g>";
      }
      return s;
    },
    shine(w, h) {
      // A soft streak of sunlight that sweeps across the glass now and then.
      let s = "";
      for (let k = 0; k < 4; k++) {
        for (let y = 0; y < h; y++) s += px(PADX + k + Math.floor(y * 0.6), PADT + y, "#ffffff", ' opacity="' + (k === 1 || k === 2 ? 0.22 : 0.1) + '"');
      }
      const id = "clip" + Math.floor(Math.random() * 1e9);
      return '<defs><clipPath id="' + id + '"><rect x="' + PADX + '" y="' + PADT + '" width="' + w + '" height="' + h + '" rx="4"/></clipPath></defs>' +
        '<g clip-path="url(#' + id + ')"><g class="sweep" style="--sweep:' + (w + 10) + 'px">' + s + "</g></g>";
    },
    ivy(w, h, R) {
      let s = "";
      const side = R() < 0.5 ? 0 : w - 1, dir = side ? -1 : 1;
      let x = side;
      const len = Math.floor(h * (0.5 + R() * 0.4));
      for (let y = 0; y < len; y++) {
        if (R() < 0.3) x = Math.max(0, Math.min(w - 1, x + (R() < 0.6 ? dir : -dir)));
        s += px(PADX + x, PADT + y, "#3f6a34");
        if (y % 3 === 1) s += px(PADX + x + dir, PADT + y, "#6aa858") + px(PADX + x + dir, PADT + y - 1, "#6aa858");
        if (y % 7 === 4) s += px(PADX + x - dir, PADT + y, "#e8c46a");
      }
      for (let i = 0; i < w * 0.3; i++) {
        s += px(PADX + side + dir * i, PADT, "#3f6a34");
        if (i % 3 === 2) s += px(PADX + side + dir * i, PADT - 1, "#6aa858");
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
