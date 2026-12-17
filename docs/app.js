(function () {
  "use strict";

  const CFG = window.TV_CONFIG;
  const $ = (id) => document.getElementById(id);
  const host = window.TVHost || null; // Android bridge, missing in a browser
  const params = new URLSearchParams(location.search);
  const isPreview = !host;

  const ACCENTS = {
    christmas: "#ff7a6b", winter: "#8fd3ff", spring: "#ffa6c9", summer: "#ffd166",
    fall: "#ffa552", halloween: "#ff9636", thanksgiving: "#f0b25a",
  };

  const state = {
    mode: params.get("mode") === "ambient" ? "ambient" : "home",
    screensaver: params.get("mode") === "ambient" && params.get("saver") === "1",
    loc: null,
    weather: null,
    season: null,
    daylight: 1,
    golden: 0,
    focus: 0,
    moreFocus: 0,
    moreOpen: false,
    music: localStorage.getItem("music") !== "off",
    manifest: {},
    sceneKey: "",
    timeOverride: params.get("time"),     // "HH:MM" for previews
    seasonOverride: params.get("season"),
    weatherOverride: params.get("weather"),
    lastInput: Date.now(),
    look: +(params.get("look") || localStorage.getItem("look") || CFG.look || 1),
    weatherTried: false,
    greet: (params.get("greet") || localStorage.getItem("greet") || (CFG.greeting ? "1" : "0")) === "1",
    infoStyle: params.get("info") || localStorage.getItem("infoStyle") || CFG.infoStyle || "line",
    musicStyle: params.get("musicstyle") || localStorage.getItem("musicStyle") || CFG.musicStyle || 1,
    musicBlocked: false,
    debug: params.get("debug") === "1",
  };

  // ---------- stage scaling ----------
  // The TV's web view can report its size oddly (or late), so take the
  // smallest of the sizes it gives, keep re-checking, and never scroll.
  function fit() {
    const de = document.documentElement, vv = window.visualViewport;
    const w = Math.min(innerWidth || 9999, de.clientWidth || 9999, vv ? vv.width * (vv.scale || 1) : 9999);
    const h = Math.min(innerHeight || 9999, de.clientHeight || 9999, vv ? vv.height * (vv.scale || 1) : 9999);
    if (!(w > 0 && w < 9999 && h > 0 && h < 9999)) { setTimeout(fit, 250); return; }
    const s = Math.min(w / 1920, h / 1080);
    $("stage").style.transform = "translate(" + (-960 * s) + "px," + (-540 * s) + "px) scale(" + s + ")";
    if (scrollX || scrollY) scrollTo(0, 0);
  }
  addEventListener("resize", fit);
  addEventListener("load", fit);
  addEventListener("scroll", () => { if (scrollX || scrollY) scrollTo(0, 0); });
  if (window.visualViewport) visualViewport.addEventListener("resize", fit);
  setInterval(fit, 5000);
  fit();

  // ---------- time ----------
  function now() {
    const d = new Date();
    const day = params.get("date"); // "YYYY-MM-DD" for previews
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) { const [y, mo, da] = day.split("-").map(Number); d.setFullYear(y, mo - 1, da); }
    if (state.timeOverride) {
      const [h, m] = state.timeOverride.split(":").map(Number);
      d.setHours(h, m || 0, 0, 0);
    }
    return d;
  }

  // Sunrise/sunset from the standard sunrise equation.
  function sunTimes(date, lat, lon) {
    const rad = Math.PI / 180;
    const noon = new Date(date); noon.setHours(12, 0, 0, 0);
    const jd = noon.getTime() / 86400000 + 2440587.5;
    const lw = -lon; // west-positive longitude
    const n = Math.round(jd - 2451545.0009 - lw / 360);
    const jStar = 2451545.0009 + lw / 360 + n;
    const M = (357.5291 + 0.98560028 * (jStar - 2451545)) % 360;
    const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const L = (M + C + 180 + 102.9372) % 360;
    const jT = jStar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    const w = Math.acos(Math.max(-1, Math.min(1, cosW))) / rad;
    const toDate = (j) => new Date((j - 2440587.5) * 86400000);
    return { rise: toDate(jT - w / 360), set: toDate(jT + w / 360) };
  }

  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function updateSun() {
    const t = now();
    const lat = state.loc ? state.loc.lat : 41.88, lon = state.loc ? state.loc.lon : -87.63;
    const s = sunTimes(t, lat, lon);
    state.sun = s;
    const m = 60000, x = t.getTime();
    const rise = s.rise.getTime(), set = s.set.getTime();
    state.daylight = x < (rise + set) / 2
      ? smooth(rise - 40 * m, rise + 50 * m, x)
      : 1 - smooth(set - 50 * m, set + 40 * m, x);
    const g = (c) => Math.exp(-Math.pow((x - c) / (45 * m), 2));
    state.golden = Math.max(g(rise + 10 * m), g(set - 10 * m));
    // Blue hour: the cool light just before sunrise and just after sunset.
    const b = (c) => Math.exp(-Math.pow((x - c) / (30 * m), 2));
    state.blue = Math.max(b(rise - 30 * m), b(set + 35 * m));
  }

  // ---------- seasons + holidays ----------
  function nthWeekday(year, month, weekday, n) {
    const d = new Date(year, month, 1);
    const shift = (weekday - d.getDay() + 7) % 7;
    return new Date(year, month, 1 + shift + (n - 1) * 7);
  }
  function lastWeekday(year, month, weekday) {
    const d = new Date(year, month + 1, 0);
    return new Date(year, month, d.getDate() - ((d.getDay() - weekday + 7) % 7));
  }
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }
  function holidays(y) {
    return [
      ["New Year's Day", new Date(y, 0, 1)],
      ["Valentine's Day", new Date(y, 1, 14)],
      ["St. Patrick's Day", new Date(y, 2, 17)],
      ["Easter", easter(y)],
      ["Memorial Day", lastWeekday(y, 4, 1)],
      ["the Fourth of July", new Date(y, 6, 4)],
      ["Labor Day", nthWeekday(y, 8, 1, 1)],
      ["Halloween", new Date(y, 9, 31)],
      ["Thanksgiving", nthWeekday(y, 10, 4, 4)],
      ["Christmas", new Date(y, 11, 25)],
      ["New Year's Eve", new Date(y, 11, 31)],
    ];
  }
  // Other dates worth a heads-up: more holidays, first days of the seasons,
  // and the clock changes. Season dates are close enough (+/- a day).
  function events(y) {
    return holidays(y).map((h) => ({ name: h[0], date: h[1], icon: "calendar", kind: "holiday" })).concat([
      { name: "Mother's Day", date: nthWeekday(y, 4, 0, 2), icon: "calendar", kind: "holiday" },
      { name: "Father's Day", date: nthWeekday(y, 5, 0, 3), icon: "calendar", kind: "holiday" },
      { name: "spring", date: new Date(y, 2, 20), icon: "flower", kind: "season" },
      { name: "summer", date: new Date(y, 5, 21), icon: "sun", kind: "season" },
      { name: "fall", date: new Date(y, 8, 22), icon: "leaf", kind: "season" },
      { name: "winter", date: new Date(y, 11, 21), icon: "flake", kind: "season" },
      { name: "forward", date: nthWeekday(y, 2, 0, 2), icon: "clock", kind: "clock" },
      { name: "back", date: nthWeekday(y, 10, 0, 1), icon: "clock", kind: "clock" },
    ]).sort((a, b) => a.date - b.date);
  }
  // The date worth a heads-up: a holiday in the next two weeks wins,
  // otherwise whatever comes first (holidays up to 60 days out, the rest 21).
  function nextEvent(t) {
    const all = events(t.getFullYear()).concat(events(t.getFullYear() + 1))
      .map((e) => Object.assign({ days: dayDiff(t, e.date) }, e))
      .filter((e) => e.days >= 0 && !(e.kind === "holiday" && e.days === 0)) // today's holiday is in the greeting
      .filter((e) => e.days <= (e.kind === "holiday" ? 14 : 3)); // only once it's close
    return all[0] || null;
  }
  function eventText(e) {
    const when = e.days === 0 ? "today" : e.days === 1 ? "tomorrow" : "in " + e.days + " days";
    if (e.kind === "season") return e.days === 0 ? "First day of <b class=\"hl\">" + e.name + "</b>" : cap(e.name) + " starts <b class=\"hl\">" + when + "</b>";
    if (e.kind === "clock") return "Clocks " + (e.name === "forward" ? "spring forward " : "fall back ") + "<b class=\"hl\">" + when + "</b>";
    if (e.days === 1) return esc(cap(e.name)) + " is <b class=\"hl\">tomorrow</b>";
    return "<b class=\"hl\">" + e.days + " days</b> to " + esc(e.name);
  }
  // Moon age in days (0 new, ~14.8 full).
  function moonAge(t) {
    const syn = 29.530588853;
    const days = (t.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
    return ((days % syn) + syn) % syn;
  }
  function dayDiff(a, b) {
    const A = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const B = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((B - A) / 86400000);
  }
  function nextHoliday(t) {
    const all = holidays(t.getFullYear()).concat(holidays(t.getFullYear() + 1));
    for (const [name, d] of all) {
      const days = dayDiff(t, d);
      if (days >= 0) return { name, days };
    }
    return null;
  }
  function seasonFor(t) {
    if (state.seasonOverride && CFG.seasons[state.seasonOverride]) return state.seasonOverride;
    const m = t.getMonth() + 1, d = t.getDate();
    const tg = nthWeekday(t.getFullYear(), 10, 4, 4);
    if (m === 12 || (m === 11 && dayDiff(tg, t) > 0)) return "christmas";
    if (m === 11) return "thanksgiving";
    if (m === 10 && d >= 15) return "halloween";
    if (m === 9 || m === 10) return "fall";
    if (m >= 6 && m <= 8) return "summer";
    if ((m === 3 && d >= 20) || m === 4 || m === 5) return "spring";
    return "winter";
  }

  // ---------- clock + headline ----------
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtTime(d) {
    let h = d.getHours() % 12; if (h === 0) h = 12;
    return h + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function fmtShort(d) {
    return fmtTime(d) + (d.getHours() < 12 ? " AM" : " PM");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  // Hand-drawn 5x7 pixel digits for the clock, so every number reads clearly.
  const DIGITS = {
    0: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    3: [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
    4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    6: ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
    7: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    9: [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
    H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
    J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
    K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
    R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
    X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    h: ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
    m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  };
  function pixelDigits(str, cell) {
    const C = cell || 20; // one pixel = 20 screen px on the clock
    let x = 0, rects = "", colon = "";
    for (const ch of str) {
      if (ch === " ") { x += 3; continue; }
      if (ch === ":") {
        colon = '<g class="colon"><rect x="' + (x * C) + '" y="' + (2 * C) + '" width="' + C + '" height="' + C + '"/>' +
          '<rect x="' + (x * C) + '" y="' + (4 * C) + '" width="' + C + '" height="' + C + '"/></g>';
        x += 2;
        continue;
      }
      (DIGITS[ch] || []).forEach((row, y) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === "#") rects += '<rect x="' + ((x + i) * C) + '" y="' + (y * C) + '" width="' + C + '" height="' + C + '"/>';
        }
      });
      x += 6;
    }
    const w = Math.max(1, (x - 1) * C);
    return '<svg class="digits' + (cell ? " small" : "") + '" width="' + w + '" height="' + 7 * C + '" viewBox="0 0 ' + w + " " + 7 * C +
      '" shape-rendering="crispEdges">' + rects + colon + "</svg>";
  }
  // Swap the numbers in a bit of text for the same pixel digits as the clock.
  function pixelNums(html, cell) {
    return html.replace(/(>|^)([^<]*)/g, (m, a, text) => a + text.replace(/[+-]?\d+(:\d\d)?( ?(AM|PM)|h|m\b)?/g, (n) => pixelDigits(n, cell)));
  }
  let lastClock = "", lastDate = "";
  function renderClock() {
    const t = now();
    const hm = fmtTime(t);
    if (hm !== lastClock) { $("time").innerHTML = pixelDigits(hm); lastClock = hm; }
    const ap = t.getHours() < 12 ? "AM" : "PM";
    if ($("ampm").dataset.v !== ap) { $("ampm").innerHTML = pixelDigits(ap, 6); $("ampm").dataset.v = ap; }
    const date = (DAYS[t.getDay()] + " " + MONTHS[t.getMonth()] + " " + t.getDate()).toUpperCase();
    if (date !== lastDate) { $("date").innerHTML = pixelDigits(date.split("").join(""), 4); lastDate = date; }
  }

  function greeting(t) {
    const h = t.getHours();
    const part = h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
    const hol = nextHoliday(t);
    if (hol && hol.days === 0) {
      const special = { "Christmas": "Merry <em>Christmas</em>.", "New Year's Day": "Happy <em>New Year</em>." };
      return special[hol.name] || "Happy <em>" + esc(hol.name.replace(/^the /, "")) + "</em>.";
    }
    return "Good <em>" + part + "</em>.";
  }

  function renderHeadline() {
    const t = now();
    $("greeting").innerHTML = greeting(t);
    $("greet1").innerHTML = state.greet ? greeting(t).replace(/\.$/, "").replace(/\.<\/em>$/, "</em>") : "";
    // Each line only shows when it matters, most important first, never more
    // than 3 (CFG.infoMax). They're then shown in a steady order.
    const cand = []; // [priority, order, icon, html]
    const w = state.weather, h = t.getHours() + t.getMinutes() / 60;
    if (w && w.next) {
      cand.push([1, 2, /^Snow/.test(w.next) ? "snow" : /^Storm/.test(w.next) ? "storm" : "rain", w.next]);
    }
    if (w && w.feels != null && Math.abs(w.feels - w.temp) >= 8) {
      cand.push([2, 3, w.feels < w.temp ? "cold" : "hot", "Feels like <b>" + w.feels + "°</b>"]);
    }
    if (w && w.tmrHi != null && h >= 18) {
      const [ti, td] = wxInfo(w.tmrCode, 1);
      cand.push([3, 4, ti, "Tomorrow <b>" + w.tmrHi + "°</b>" + (td ? " " + esc(td.toLowerCase()) : "")]);
    }
    const ev = nextEvent(t);
    if (ev) cand.push([4, 1, ev.icon, eventText(ev)]);
    if (state.sun) {
      const toSet = (state.sun.set - t) / 3600000, toRise = (state.sun.rise - t) / 3600000;
      if (toSet > 0 && toSet <= 3 && toRise < 0) cand.push([5, 0, "sunset", "Sunset <b>" + fmtShort(state.sun.set) + "</b>"]);
      else if (toRise > 0 && toRise <= 2.5) cand.push([5, 0, "sunrise", "Sunrise <b>" + fmtShort(state.sun.rise) + "</b>"]);
    }
    if (h >= 16 && Math.abs(moonAge(t) - 14.77) < 1.2) cand.push([6, 5, "fullmoon", "Full moon <b>tonight</b>"]);
    const segs = cand.sort((x, y) => x[0] - y[0]).slice(0, CFG.infoMax || 3)
      .sort((x, y) => x[1] - y[1]).map((c) => [c[2], c[3]]);
    $("info").innerHTML = segs.map((s) =>
      '<span class="seg"><span class="ic">' + icon(s[0]) + "</span><span>" + pixelNums(s[1], 3) + "</span></span>").join("");
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- weather ----------
  const ICONS = {
    cold: ["....www.....", "....w.w.....", "....wbw.....", "....wbw.....", "....wbw.....", "....wbw.....", "...wbbbw....", "..wbbbbbw...", "..wbbbbbw...", "..wbbbbbw...", "...wbbbw....", "....www....."],
    hot: ["....www.....", "....w.w.....", "....wow.....", "....wow.....", "....wow.....", "....wow.....", "...wooow....", "..wooooow...", "..wooooow...", "..wooooow...", "...wooow....", "....www....."],
    sun: ["....y..y....", "............", "..y.yyyy.y..", "...yyyyyy...", "..yyyyyyyy..", "y.yyyyyyyy.y",
          "y.yyyyyyyy.y", "..yyyyyyyy..", "...yyyyyy...", "..y.yyyy.y..", "............", "....y..y...."],
    moon: ["............", ".....www....", "...www......", "..www.......", "..ww........", ".www........",
           ".www........", "..ww........", "..www.......", "...www....w.", ".....wwwww..", "............"],
    cloud: ["............", "............", ".....ww.....", "....wwww....", "..wwwwwwww..", ".wwwwwwwwww.",
            ".wwwwwwwwww.", "..gggggggg..", "............", "............", "............", "............"],
    partly: ["..y.........", "....yyy.....", "...yyyyy....", "..yyyyww....", "..yyywwww...", "...wwwwwwww.",
             "..wwwwwwwwww", "..wwwwwwwwww", "...gggggggg.", "............", "............", "............"],
    rain: ["............", ".....ww.....", "....wwww....", "..wwwwwwww..", ".wwwwwwwwww.", "..gggggggg..",
           "............", "..b...b...b.", ".b...b...b..", "............", "...b...b....", "..b...b....."],
    snow: ["............", ".....ww.....", "....wwww....", "..wwwwwwww..", ".wwwwwwwwww.", "..gggggggg..",
           "............", "..w...w...w.", "............", "....w...w...", "............", "..w...w...w."],
    storm: ["............", ".....ww.....", "....wwww....", "..wwwwwwww..", ".wwwwwwwwww.", "..gggggggg..",
            ".....yy.....", "....yy......", "...yyyy.....", ".....yy.....", "....yy......", "............"],
    sunrise: ["............", ".....yy.....", "....yyyy....", ".....yy.....", "............", "..y.yyyy.y..",
              "...yyyyyy...", "..yyyyyyyy..", "gggggggggggg", "............", ".gggggggggg.", "............"],
    sunset: ["............", "....oooo....", ".....oo.....", "............", "............", "..o.oooo.o..",
             "...oooooo...", "..oooooooo..", "gggggggggggg", "............", ".gggggggggg.", "............"],
    clock: ["............", "...wwwwww...", "..w......w..", ".w...y....w.", ".w...y....w.", ".w...yyy..w.",
            ".w........w.", ".w........w.", "..w......w..", "...wwwwww...", "............", "............"],
    fullmoon: ["............", "....wwww....", "...wwwwww...", "..wwwwggww..", "..wwwwwwww..", "..wggwwwww..",
               "..wggwwwww..", "..wwwwwgww..", "...wwwwww...", "....wwww....", "............", "............"],
    daylight: ["............", ".....yy.....", "....yyyy....", "...y.yy.y...", ".....yy.....", ".....yy.....",
               "..y.yyyy.y..", "...yyyyyy...", "..yyyyyyyy..", "gggggggggggg", "............", "............"],
    flower: ["............", "....p..p....", "...pppppp...", "....pyyp....", "...pppppp...", "....p..p....",
             ".....ee.....", "..ee.ee.....", "...eeee.....", ".....ee.....", "............", "............"],
    leaf: ["............", "........oo..", "......oooo..", ".....ooooo..", "....oooooo..", "...ooooooo..",
           "...ooooo.o..", "...oooo.....", "..o.........", ".o..........", "............", "............"],
    flake: ["............", ".....w......", "...w.w.w....", "....www.....", ".wwwwwwwww..", "....www.....",
            "...w.w.w....", ".....w......", "............", "............", "............", "............"],
    note: ["............", "....wwwwwww.", "....wwwwwww.", "....w.....w.", "....w.....w.", "....w.....w.",
           "....w.....w.", "..www...www.", ".wwww..wwww.", ".wwww..wwww.", "..ww....ww..", "............"],
    record: ["....dddd....", "..dddddddd..", ".ddkddddkdd.", ".dkddddddkd.", "ddddooooddd.", "dddoowwoodd.",
             "dddoowwoodd.", "ddddooooddd.", ".dkddddddkd.", ".ddkddddkdd.", "..dddddddd..", "....dddd...."],
    calendar: ["............", "..w......w..", ".wwwwwwwwww.", ".wwwwwwwwww.", ".w........w.", ".w.yy.....w.",
               ".w.yy.....w.", ".w........w.", ".w........w.", ".wwwwwwwwww.", "............", "............"],
    d20: ["............", ".....vv.....", "...vv..vv...", ".vv.vvvv.vv.", ".v..v..v..v.", ".v.v....v.v.",
          ".vv......vv.", ".v.vvvvvv.v.", ".vv......vv.", "...vv..vv...", ".....vv.....", "............"],
    fog: ["............", "............", "..wwwwwwww..", "............", ".gggggggggg.", "............",
          "..wwwwwwwwww", "............", ".gggggggg...", "............", "............", "............"],
  };
  const ICON_COLORS = { y: "#ffd25a", w: "#f2f4fa", g: "#aab4c8", b: "#6ab8ff", o: "#ff9a4a", p: "#f7a6c8", e: "#7fcf6a", d: "#3a3744", k: "#7a7686", v: "#b88aff" };
  function icon(name) {
    const rows = ICONS[name] || ICONS.cloud;
    let s = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    rows.forEach((row, y) => row.split("").forEach((c, x) => {
      if (ICON_COLORS[c]) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + ICON_COLORS[c] + '"/>';
    }));
    return s + "</svg>";
  }
  function wxInfo(code, isDay) {
    if (code === 0) return [isDay ? "sun" : "moon", "Clear"];
    if (code === 1) return [isDay ? "sun" : "moon", "Mostly clear"];
    if (code === 2) return [isDay ? "partly" : "cloud", "Partly cloudy"];
    if (code === 3) return ["cloud", "Cloudy"];
    if (code === 45 || code === 48) return ["fog", "Foggy"];
    if (code >= 51 && code <= 57) return ["rain", "Drizzle"];
    if (code >= 61 && code <= 67) return ["rain", "Rain"];
    if (code >= 71 && code <= 77) return ["snow", "Snow"];
    if (code >= 80 && code <= 82) return ["rain", "Showers"];
    if (code === 85 || code === 86) return ["snow", "Snow showers"];
    if (code >= 95) return ["storm", "Storms"];
    return ["cloud", ""];
  }

  async function resolveLocation() {
    // 1) the TV app, 2) ?lat=&lon=, 3) ?city=, 4) last known.
    try {
      if (host && host.getLocation) {
        const l = JSON.parse(host.getLocation() || "null");
        if (l && l.lat) return l;
      }
    } catch (e) { /* ignore */ }
    if (params.get("lat") && params.get("lon")) return { lat: +params.get("lat"), lon: +params.get("lon") };
    const city = params.get("city");
    if (city) {
      try {
        const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent(city));
        const j = await r.json();
        if (j.results && j.results[0]) {
          const l = { lat: j.results[0].latitude, lon: j.results[0].longitude };
          localStorage.setItem("loc", JSON.stringify(l));
          return l;
        }
      } catch (e) { /* ignore */ }
    }
    try { return JSON.parse(localStorage.getItem("loc") || "null"); } catch (e) { return null; }
  }

  async function updateWeather() {
    if (!state.loc) return;
    try {
      const u = "https://api.open-meteo.com/v1/forecast?latitude=" + state.loc.lat + "&longitude=" + state.loc.lon +
        "&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=precipitation_probability,weather_code" +
        "&daily=temperature_2m_max,temperature_2m_min,weather_code&temperature_unit=fahrenheit&timezone=auto&forecast_days=2";
      const j = await (await fetch(u)).json();
      const c = j.current;
      const [ic, desc] = wxInfo(c.weather_code, c.is_day);
      state.weather = {
        code: c.weather_code,
        temp: Math.round(c.temperature_2m),
        feels: Math.round(c.apparent_temperature),
        tmrHi: Math.round(j.daily.temperature_2m_max[1]),
        tmrLo: Math.round(j.daily.temperature_2m_min[1]),
        tmrCode: j.daily.weather_code ? j.daily.weather_code[1] : null,
        hi: Math.round(j.daily.temperature_2m_max[0]),
        lo: Math.round(j.daily.temperature_2m_min[0]),
        dayCode: j.daily.weather_code ? j.daily.weather_code[0] : null,
        icon: ic, desc: desc,
        next: upcomingPrecip(j.hourly),
      };
      localStorage.setItem("wx", JSON.stringify(state.weather));
    } catch (e) {
      try { state.weather = state.weather || JSON.parse(localStorage.getItem("wx") || "null"); } catch (_) { /* ignore */ }
    }
    state.weatherTried = true;
    renderWeather();
    renderHeadline();
    applyScene();
  }
  function upcomingPrecip(h) {
    // "Snow around 9 PM" if precipitation is likely in the next 8 hours.
    if (!h || !h.time) return "";
    const t = Date.now();
    for (let i = 0; i < h.time.length; i++) {
      const ht = new Date(h.time[i]).getTime();
      if (ht < t || ht > t + 8 * 3600000) continue;
      if ((h.precipitation_probability[i] || 0) >= 60) {
        const code = h.weather_code[i];
        const kind = (code >= 71 && code <= 77) || code === 85 || code === 86 ? "Snow" : code >= 95 ? "Storms" : "Rain";
        return esc(kind) + " around <b>" + fmtShort(new Date(ht)).replace(":00", "") + "</b>";
      }
    }
    return "";
  }
  function renderWeather() {
    const w = state.weather;
    if (!w) return;
    $("weather").hidden = false;
    $("wx-icon").innerHTML = icon(w.icon);
    $("wx-temp").textContent = w.temp + "°";
    $("wx-desc").textContent = w.desc;
    $("wx-range").textContent = "H " + w.hi + "°  L " + w.lo + "°";
  }

  // ---------- scene ----------
  const fx = new window.Scene.FX($("fx"));
  // Rare moments (a cat on the wall, a goblin peeking out) drawn on the same layer.
  const moments = new window.Moments();
  moments.every = CFG.momentEvery || [4, 9];
  fx.after = (ctx, dt) => moments.draw(ctx, dt, state.momentShade || 0);
  const procCtx = $("procedural").getContext("2d");

  async function loadManifest() {
    try {
      const r = await fetch("art/manifest.json", { cache: "no-cache" });
      if (r.ok) state.manifest = await r.json();
    } catch (e) { state.manifest = {}; }
  }

  // Weather in one word, for matching scenes to conditions outside.
  function weatherCat() {
    if (state.weatherOverride) return state.weatherOverride;
    const w = state.weather;
    if (!w) return "unknown";
    return codeCat(w.code);
  }
  // The day's overall weather, used for the morning scene pick.
  function dayWeatherCat() {
    if (state.weatherOverride) return state.weatherOverride;
    const w = state.weather;
    if (!w) return "unknown";
    return codeCat(w.dayCode != null ? w.dayCode : w.code);
  }
  function codeCat(c) {
    if (c >= 95) return "storm";
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return "rain";
    if (c === 45 || c === 48) return "fog";
    if (c === 3) return "cloudy";
    return "clear";
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function sceneById(id) { return CFG.scenes.find((s) => s.id === id) || null; }
  function available(id) { return (state.manifest.scenes || []).indexOf(id) >= 0; }
  function fitsSeason(s, season) { return s.seasons.indexOf("all") >= 0 || s.seasons.indexOf(season) >= 0; }
  function dayKey(t) {
    return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  }
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }

  // Pick a scene for this season and the day's weather. Scenes tagged for
  // the weather are 4x as likely, scenes that "avoid" it are skipped, and
  // fantasy scenes make up about CFG.fantasyShare of days.
  function chooseScene(season, wcat, seedKey, avoidId) {
    let cands = CFG.scenes.filter((s) => available(s.id) && fitsSeason(s, season) && (s.avoid || []).indexOf(wcat) < 0);
    // If every scene for the season would clash with the weather, use them anyway.
    if (!cands.length) cands = CFG.scenes.filter((s) => available(s.id) && fitsSeason(s, season));
    if (!cands.length) return null;
    const weight = (s) => ((s.weather || []).indexOf(wcat) >= 0 ? 4 : 1);
    const isF = (s) => s.group === "fantasy";
    const wS = cands.filter((s) => !isF(s)).reduce((a, s) => a + weight(s), 0);
    const wF = cands.filter(isF).reduce((a, s) => a + weight(s), 0);
    const share = CFG.fantasyShare;
    const fScale = wS && wF ? (wS * share / (1 - share)) / wF : 1;
    let pool = cands;
    // Not the same scene as yesterday if there is a choice.
    if (avoidId && cands.length > 1) pool = cands.filter((s) => s.id !== avoidId);
    const ws = pool.map((s) => weight(s) * (isF(s) ? fScale : 1));
    const total = ws.reduce((a, b) => a + b, 0);
    let r = (hashStr(seedKey + "|" + season + "|" + wcat) % 100000) / 100000 * total;
    let pick = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) { pick = pool[i]; break; } }
    return pick;
  }

  // Today's scene. A scene you chose wins for the rest of the day. Otherwise
  // one is picked in the morning and kept all day, even if the weather turns.
  function todaysScene(t, season) {
    const day = dayKey(t);
    const forced = params.get("scene");
    if (forced && available(forced)) return sceneById(forced);
    const pin = readJSON("scenePin");
    if (pin && pin.date === day && pin.season === season && available(pin.id)) return sceneById(pin.id);
    const previewing = state.seasonOverride || state.weatherOverride;
    const auto = readJSON("sceneAuto");
    if (!previewing && auto && auto.date === day && auto.season === season && available(auto.id)) return sceneById(auto.id);
    const last = readJSON("sceneLast");
    const pick = chooseScene(season, dayWeatherCat(), day, last && last.date !== day ? last.id : null);
    // Wait for the forecast before locking in the day's pick.
    if (pick && !previewing && (state.weather || state.weatherTried)) {
      localStorage.setItem("sceneAuto", JSON.stringify({ date: day, season: season, id: pick.id }));
      localStorage.setItem("sceneLast", JSON.stringify({ date: day, id: pick.id }));
    }
    return pick;
  }
  function pinScene(id) {
    const t = now();
    if (id) localStorage.setItem("scenePin", JSON.stringify({ date: dayKey(t), season: state.season || seasonFor(t), id: id }));
    else localStorage.removeItem("scenePin");
    applyScene();
  }
  // Scenes for the current season first, then fantasy, then everything else.
  function sceneOrder() {
    const season = state.season;
    const have = CFG.scenes.filter((s) => available(s.id));
    const inSeason = have.filter((s) => fitsSeason(s, season) && s.group !== "fantasy");
    const fantasy = have.filter((s) => fitsSeason(s, season) && s.group === "fantasy");
    const rest = have.filter((s) => inSeason.indexOf(s) < 0 && fantasy.indexOf(s) < 0);
    return inSeason.concat(fantasy, rest);
  }
  function cycleScene(dir) {
    const list = sceneOrder().filter((s) => fitsSeason(s, state.season));
    if (!list.length) return;
    const cur = list.findIndex((s) => s.id === state.currentId);
    const next = list[(cur + dir + list.length) % list.length];
    pinScene(next.id);
    toast(next.name || next.id);
  }

  // Animations for the scene: its own (or the season's), with weather that
  // fits the picture. Snowy scenes never get rain, green summer scenes never
  // get snow, and indoor scenes only show weather through their windows.
  const OUTDOOR = ["snow", "rain", "leaves", "petals", "fireflies", "sparkle", "mist", "birds", "bats"];
  // Scene details that only make sense in fair weather.
  const FAIR_ONLY = ["birds", "fireflies", "petals", "bats"];
  function sceneEffects(pick, season, wcat) {
    const wet = wcat === "rain" || wcat === "storm";
    const bad = wet || wcat === "snow";
    const details = ((pick && pick.details) || []).filter((d) => {
      if (bad && FAIR_ONLY.indexOf(d.type) >= 0) return false;
      if (d.type === "birds" && wcat === "fog") return false;
      if (d.type === "shimmer" && d.when === "day" && wcat !== "clear") return false; // sun glints need sun
      return true;
    });
    // Rooms: no weather at all. Their own little details instead.
    if (pick && pick.indoor) return (pick.effects || []).map((type) => ({ type: type })).concat(details);
    const amb = (pick && pick.effects) || CFG.seasons[season].effects || [];
    const snowy = !!(pick && pick.ground === "snow");
    const allowRain = !snowy;
    const allowSnow = !pick || snowy ||
      ["all", "winter", "christmas", "thanksgiving", "fall", "halloween"].some((x) => pick.seasons.indexOf(x) >= 0);
    const list = [];
    amb.forEach((type) => {
      if (type === "snow" || type === "rain") return;          // weather is added below
      if (wet && (type === "petals" || type === "fireflies" || type === "sparkle")) return;
      list.push({ type: type });
    });
    if (wcat === "snow" && allowSnow) list.push({ type: "snow" });
    else if (wet && allowRain) list.push({ type: "rain", count: wcat === "storm" ? 240 : 160 });
    else if (wcat === "cloudy" && snowy && amb.indexOf("snow") >= 0) list.push({ type: "snow", count: 45 }); // light flurries from gray skies
    if (wcat === "fog" && !details.some((d) => d.type === "mist")) list.push({ type: "mist", rect: [0, 560, 1920, 520], count: 7 });
    if (wcat === "storm" && !details.some((d) => d.type === "lightning")) list.push({ type: "lightning" });
    // A porch: weather only past the railing and roof.
    const open = !!(pick && pick.windows);
    return list.concat(details)
      .map((e) => (open && OUTDOOR.indexOf(e.type) >= 0 ? Object.assign({}, e, { clip: true }) : e));
  }

  // Which decoration the app tiles wear. Each scene has a few that fit,
  // and the day picks one, so it varies without clashing.
  function decoChoices(pick, season, wcat, night) {
    if (pick && pick.deco) return [].concat(pick.deco);
    if (wcat === "rain" || wcat === "storm") return ["rain"];
    const indoor = pick && pick.indoor, snowy = pick && pick.ground === "snow";
    if (pick && pick.group === "fantasy") return season === "halloween" ? ["web", "runes"] : snowy ? ["snow", "runes"] : ["runes", "ivy"];
    if (season === "christmas") return indoor ? ["lights", "frost"] : ["lights", "snow", "icicles"];
    if (snowy || season === "winter") return indoor ? ["frost"] : ["snow", "icicles", "frost"];
    if (season === "halloween") return ["web", "pumpkins"];
    if (season === "thanksgiving") return ["leaves", "pumpkins"];
    if (season === "fall") return ["leaves"];
    if (season === "spring") return ["blossoms", "vines"];
    if (season === "summer") {
      const water = pick && /beach|lake|harbor/i.test(pick.name || "");
      if (night) return ["fireflies"];
      return water ? ["shine"] : ["vines", "shine"];
    }
    return ["none"];
  }
  function decoTheme(pick, season, wcat) {
    if (state.decoOverride) return state.decoOverride;
    if (pick && pick.seasons && pick.seasons.length && !pick.seasons.includes("all") && !pick.seasons.includes(season)) season = pick.seasons[0];
    const list = decoChoices(pick, season, wcat, state.daylight < 0.3);
    return list[hashStr(dayKey(now()) + (pick ? pick.id : "")) % list.length];
  }
  function applyDeco() {
    const theme = state.deco || "none";
    Array.from($("row").querySelectorAll(".tile")).forEach((el, i) => {
      let d = el.querySelector(".deco");
      if (!d) { d = document.createElement("div"); d.className = "deco"; el.appendChild(d); }
      const key = theme + "|" + el.offsetWidth + "x" + el.offsetHeight;
      if (d.dataset.key === key) return;
      d.dataset.key = key;
      d.innerHTML = window.TileDeco ? window.TileDeco.draw(theme, el.offsetWidth, el.offsetHeight, hashStr(dayKey(now()) + i) + i * 7919) : "";
    });
  }

  function applyScene() {
    updateSun();
    const t = now();
    const season = seasonFor(t);
    state.season = season;
    const accent = ACCENTS[season] || "#ffb454";
    document.documentElement.style.setProperty("--accent", accent);
    document.documentElement.style.setProperty("--accent-soft", accent + "59");
    applyTone();
    // Text needs more backing on bright daytime art.
    document.documentElement.style.setProperty("--scrim", (0.32 + state.daylight * 0.22).toFixed(2));

    const wcat = weatherCat();
    const slot = dayKey(t);
    const pick = todaysScene(t, season);
    state.currentId = pick ? pick.id : "";
    const ext = state.manifest.ext || "webp";
    if (pick) {
      const files = pick.single
        ? { day: pick.id + "." + ext, night: pick.id + "." + ext }
        : { day: pick.id + "-day." + ext, night: pick.id + "-night." + ext };
      if (pick.id !== state.sceneKey && pick.id !== state.pendingKey) swapArt(files, pick.id);
      $("procedural").style.display = "none";
    } else {
      state.sceneKey = "";
      $("art-day").style.opacity = 0;
      $("art-night").style.opacity = 0;
      $("procedural").style.display = "";
      window.Scene.drawProcedural(procCtx, { season, daylight: state.daylight, golden: state.golden, seed: hashStr(slot) });
    }
    const single = pick && pick.single;
    // A new scene (or startup) jumps straight to the right light; only the
    // slow day-to-night drift within a scene fades.
    $("scene").classList.toggle("instant", !!pick && pick.id !== state.sceneKey);
    $("art-night").style.opacity = pick && !single ? (1 - state.daylight).toFixed(3) : 0;
    $("tint-gold").style.opacity = (state.golden * (single ? 0.4 : 1)).toFixed(3);
    $("tint-blue").style.opacity = (state.blue * (single ? 0.3 : 0.85)).toFixed(3);
    $("tint-night").style.opacity = pick ? ((1 - state.daylight) * (single ? 0.1 : 0.18)).toFixed(3) : 0;

    const effects = sceneEffects(pick, season, wcat);
    fx.set(effects, pick && pick.single ? 0 : state.daylight, pick && pick.windows); // fantasy art is always night
    if (state.debug) window.__tv = { sceneEffects: sceneEffects, CFG: CFG };
    state.deco = decoTheme(pick, season, wcat);
    applyDeco();
    // Moments: darker sprites at night so they sit in the art.
    const night = 1 - state.daylight;
    state.momentShade = !pick ? 0 : pick.single ? 0.45 : pick.indoor ? night * 0.3 : night * 0.4;
    moments.ok = (m) => {
      if (m.when === "night" && !(single || state.daylight < 0.35)) return false;
      if (m.when === "day" && (single || state.daylight < 0.65)) return false;
      if (m.weather && m.weather.indexOf(wcat || "clear") < 0) return false;
      return true;
    };
    moments.set(pick ? (pick.moments || (CFG.moments || {})[pick.id] || []) : [], pick ? pick.id : "");
    if (state.booted) renderHeadline();
    syncStation();
  }

  // The music bars and the tile glow take a color from the scene itself:
  // the most common rich hue in the art, made soft and bright enough to read.
  function sampleTone(img) {
    try {
      if (!img.naturalWidth) return null;
      const c = document.createElement("canvas"); c.width = 64; c.height = 36;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img, 0, 0, 64, 36);
      const d = x.getImageData(0, 0, 64, 36).data, bins = new Array(24).fill(0), px = [];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, ch = mx - mn;
        if (ch < 0.18 || l < 0.18 || l > 0.9) continue; // skip greys, shadows and glare
        let h = mx === r ? ((g - b) / ch) % 6 : mx === g ? (b - r) / ch + 2 : (r - g) / ch + 4;
        h = (h * 60 + 360) % 360;
        const wgt = ch * (0.5 + l); // brighter, richer pixels count more
        bins[Math.floor(h / 15)] += wgt;
        px.push([h, ch / (1 - Math.abs(2 * l - 1) || 1), wgt]);
      }
      let best = 0, bs = -1;
      for (let i = 0; i < 24; i++) {
        const sm = bins[i] + 0.5 * (bins[(i + 23) % 24] + bins[(i + 1) % 24]);
        if (sm > bs) { bs = sm; best = i; }
      }
      if (!bins[best]) return null;
      // Average the actual shades near the winning hue, so each scene gets its own.
      const c0 = best * 15 + 7.5;
      let sx = 0, sy = 0, ss = 0, sw = 0;
      px.forEach((q) => {
        const dh = Math.abs(((q[0] - c0 + 540) % 360) - 180);
        if (dh > 25) return;
        sx += Math.cos(q[0] * Math.PI / 180) * q[2]; sy += Math.sin(q[0] * Math.PI / 180) * q[2];
        ss += q[1] * q[2]; sw += q[2];
      });
      const hue = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
      const sat = Math.max(55, Math.min(82, Math.round(ss / sw * 115)));
      return "hsl(" + Math.round(hue) + ", " + sat + "%, 66%)";
    } catch (e) { return null; }
  }
  function applyTone() {
    const t = state.tones || {};
    const tone = (state.daylight > 0.5 ? t.day : t.night) || t.day || t.night || "var(--accent)";
    document.documentElement.style.setProperty("--tone", tone);
  }

  function swapArt(files, key) {
    const art = $("art");
    const day = new Image(), night = new Image();
    let loaded = 0;
    state.pendingKey = key;
    const done = () => {
      if (++loaded < 2 || state.pendingKey !== key) return;
      art.classList.add("fading");
      setTimeout(() => {
        if (state.pendingKey !== key) return;
        $("art-day").src = day.src;
        $("art-night").src = night.src;
        state.tones = { day: sampleTone(day), night: sampleTone(night) };
        applyTone();
        $("art-day").style.opacity = 1;
        state.sceneKey = key;
        state.pendingKey = "";
        art.classList.remove("fading");
        requestAnimationFrame(() => requestAnimationFrame(() => $("scene").classList.remove("instant")));
      }, state.sceneKey ? 1600 : 0);
    };
    day.onload = night.onload = done;
    day.onerror = night.onerror = done;
    day.src = "art/" + files.day;
    night.src = "art/" + files.night;
  }

  // ---------- music ----------
  // Lo-fi streams, tried in order. If one fails, wait a little and try the
  // next one, and keep going (a TV left on overnight should recover itself).
  const audio = $("audio");
  const STREAMS = CFG.streams && CFG.streams.length ? CFG.streams : [{ name: "Lofi", url: "https://stream.laut.fm/lofi" }];
  let streamIdx = 0;
  // Your own songs, copied onto the box into a folder named for the season
  // (christmas, halloween, ...) or "all" for year round. They play shuffled
  // and take over from the radio while there are any.
  let tracks = [], trackIdx = 0, playlist = "";
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function readTracks(folder) {
    try { return host && host.getTracks ? JSON.parse(host.getTracks(folder) || "[]") : []; } catch (e) { return []; }
  }
  function current() {
    if (tracks.length) return { name: cap(playlist === "all" ? "my" : playlist) + " playlist", url: tracks[trackIdx] };
    return STREAMS[streamIdx];
  }
  function setStation() {
    fails = 0;
    audio.src = current().url;
    renderMusic();
  }
  function syncStation() {
    let folder = state.season || "", list = folder ? readTracks(folder) : [];
    if (!list.length) { folder = "all"; list = readTracks("all"); }
    if (!list.length) folder = "";
    if (folder === playlist && list.length === tracks.length) return;
    playlist = folder;
    tracks = shuffle(list);
    trackIdx = 0;
    if (audio.getAttribute("src")) {
      const was = !audio.paused;
      setStation();
      if (was) playMusic();
    }
  }
  function nextTrack() {
    if (!tracks.length) return;
    trackIdx = (trackIdx + 1) % tracks.length;
    if (trackIdx === 0) shuffle(tracks);
    audio.src = current().url;
    renderMusic();
    playMusic();
  }
  audio.addEventListener("ended", () => { if (tracks.length) nextTrack(); });
  let fails = 0, retryTimer = null;
  const musicLog = [];
  function logMusic(msg) {
    const t = new Date();
    musicLog.push(t.toTimeString().slice(0, 8) + " " + msg);
    if (musicLog.length > 6) musicLog.shift();
  }
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src")) return;
    logMusic("error " + (audio.error ? audio.error.code : "?") + " on " + current().name);
    fails++;
    if (tracks.length) {
      // A song that won't play: skip it. If none of them play, use the radio.
      if (fails >= tracks.length) { tracks = []; playlist = ""; setStation(); playMusic(); }
      else { const f = fails; nextTrack(); fails = f; }
      return;
    }
    streamIdx = (streamIdx + 1) % STREAMS.length;
    renderMusic();
    clearTimeout(retryTimer);
    const wait = Math.min(60000, 1500 * Math.pow(2, Math.min(5, Math.floor(fails / STREAMS.length))));
    retryTimer = setTimeout(() => {
      if (!state.music) return;
      audio.src = current().url;
      logMusic("trying " + current().name);
      playMusic();
    }, wait);
  });
  audio.addEventListener("playing", () => { fails = 0; logMusic("playing " + current().name); });
  audio.addEventListener("stalled", () => logMusic("stalled"));
  audio.addEventListener("playing", renderMusic);
  audio.addEventListener("pause", renderMusic);
  function audible() { return !document.hidden && !state.sleeping; }
  // Browsers won't play sound until you click or press a key. Until then the
  // stream starts muted (which they do allow), so it's ready the moment you do.
  // The TV app allows sound right away.
  let unlocked = !!host;
  let unlockedAt = 0;
  let gotPlaying = false;
  let watchdog = null;
  function unlock() {
    if (unlocked) return false;
    unlocked = true;
    unlockedAt = Date.now();
    if (state.music) {
      audio.muted = false;
      if (audio.paused) playMusic();
      else { fadeIn(); renderMusic(); }
    }
    return true;
  }
  function playMusic() {
    if (!state.music || !audible()) return;
    if (!audio.getAttribute("src")) setStation();
    audio.muted = !unlocked;
    if (!audio.paused) { renderMusic(); return; }
    audio.volume = 0;
    gotPlaying = false;
    // A stream that never starts counts as broken: try the next server.
    clearTimeout(watchdog);
    watchdog = setTimeout(() => { if (!gotPlaying && state.music && audible()) audio.dispatchEvent(new Event("error")); }, 15000);
    const p = audio.play();
    if (p) p.then(() => { state.musicBlocked = false; fadeIn(); renderMusic(); }).catch((e) => {
      if (e && e.name === "NotAllowedError") { state.musicBlocked = true; clearTimeout(watchdog); }
      renderMusic();
    });
  }
  audio.addEventListener("playing", () => { gotPlaying = true; clearTimeout(watchdog); });
  let fadeTimer = null;
  function fadeIn() {
    let v = 0;
    clearInterval(fadeTimer);
    // Fade in slowly to a quiet level (volume in config.js).
    const top = Math.max(0.05, Math.min(1, CFG.volume || 0.3));
    fadeTimer = setInterval(() => { v = Math.min(top, v + 0.01); audio.volume = v; if (v >= top) clearInterval(fadeTimer); }, 120);
  }
  // Sleep timer: a long, gentle fade to silence, then stop.
  function fadeOutStop() {
    state.sleeping = true;
    clearInterval(fadeTimer);
    if (audio.paused) { renderMusic(); return; }
    fadeTimer = setInterval(() => {
      audio.volume = Math.max(0, audio.volume - 0.003);
      if (audio.volume <= 0) { clearInterval(fadeTimer); stopMusic(); }
    }, 300);
  }
  function stopMusic() {
    clearTimeout(watchdog);
    audio.pause();
    renderMusic();
  }
  // On the TV, the music button can open a music app instead (config.js,
  // musicApp). Pick your songs there, press Home, and they keep playing.
  // TV Home's own music stays off then, so the two never play at once.
  let appMusic = null;
  function musicApp() {
    if (appMusic !== null) return appMusic;
    appMusic = false;
    try {
      const want = CFG.musicApp;
      if (host && want && JSON.parse(host.getApps() || "[]").some((a) => a.pkg === want.pkg)) appMusic = want;
    } catch (e) { appMusic = false; }
    return appMusic;
  }
  if (musicApp()) state.music = false;
  function renderMusic() {
    const el = $("music");
    if (!el) return;
    const playing = state.music && !audio.paused && !audio.muted;
    el.classList.toggle("off", !state.music);
    el.classList.toggle("paused", !playing);
    el.classList.toggle("waiting", state.music && !playing);
    // The station name only shows when the button is selected.
    $("music-text").textContent = musicApp() ? musicApp().name : state.music ? current().name : "Music off";
  }
  // The music button: plays if it's on but silent, otherwise switches it on or off.
  function musicButton() {
    if (musicApp()) { state.music = false; stopMusic(); host.launchApp(musicApp().pkg); return; }
    if (Date.now() - unlockedAt < 600) return; // this press just turned the sound on
    state.sleeping = false; // pressing it wakes the music back up
    if (state.music && (audio.paused || audio.muted)) { unlock(); playMusic(); return; }
    state.music = !state.music;
    localStorage.setItem("music", state.music ? "on" : "off");
    if (state.music) playMusic(); else stopMusic();
  }

  // ---------- app row ----------
  const GLYPHS = {
    more: ["............", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", "............",
           "............", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", "............"],
    scenes: ["............", ".wwwwwwwwww.", ".w........w.", ".w.....ww.w.", ".w.....ww.w.", ".w...w....w.",
             ".w..www...w.", ".w.wwwww..w.", ".wwwwwwwwww.", ".wwwwwwwwww.", "............", "............"],
  };
  function glyph(name) {
    const rows = GLYPHS[name];
    let s = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    rows.forEach((row, y) => row.split("").forEach((c, x) => {
      if (c === "w") s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#f6f1e7"/>';
    }));
    return s + "</svg>";
  }

  function makeTile(app) {
    const el = document.createElement("div");
    el.className = "tile";
    el.innerHTML = '<span class="label"></span>';
    el.querySelector(".label").textContent = app.label;
    el.style.setProperty("--brand", app.color || "#2a3050");
    let banner = "";
    try { banner = host && host.getBanner ? host.getBanner(app.pkg) : ""; } catch (e) { banner = ""; }
    if (banner) {
      const img = document.createElement("img");
      img.className = "banner";
      img.src = banner;
      el.appendChild(img);
      el.classList.add("has-banner");
    }
    el.addEventListener("click", () => launch(app));
    return el;
  }

  function buildRow() {
    const row = $("row");
    row.innerHTML = "";
    CFG.apps.forEach((a) => row.appendChild(makeTile(a)));
    const more = document.createElement("div");
    more.className = "tile small";
    more.innerHTML = '<div class="glyph">' + glyph("more") + '</div><span class="label">More</span>';
    more.addEventListener("click", openMore);
    row.appendChild(more);
    const bar = document.createElement("div");
    bar.id = "focus-bar";
    row.appendChild(bar);
    $("music").addEventListener("click", musicButton);
    setFocus(state.focus);
    renderMusic();
  }
  // Everything you can move between on the home screen: the apps, then music.
  function tiles() { return Array.from($("row").querySelectorAll(".tile")).concat([$("music")]); }
  function setFocus(i) {
    const t = tiles();
    state.focus = Math.max(0, Math.min(t.length - 1, i));
    t.forEach((el, k) => el.classList.toggle("focused", k === state.focus));
    // Glide the glow bar under the selected card (hidden on the music button).
    const bar = $("focus-bar"), el = t[state.focus];
    if (!bar) return;
    const onRow = el && el.parentNode === $("row");
    bar.classList.toggle("off", !onRow);
    if (onRow) {
      const w = el.offsetWidth * 0.46;
      bar.style.width = w + "px";
      bar.style.transform = "translateX(" + (el.offsetLeft + (el.offsetWidth - w) / 2) + "px)";
    }
  }

  function launch(app) {
    if (host && host.launchApp) {
      const ok = host.launchApp(app.pkg);
      if (!ok) toast(app.label + " isn't installed");
    } else {
      toast("On the TV, this opens " + app.label);
    }
  }

  // ---------- more apps ----------
  function allApps() {
    try {
      if (host && host.getApps) return JSON.parse(host.getApps());
    } catch (e) { /* ignore */ }
    return [
      { label: "Netflix", pkg: "com.netflix.ninja", color: "#8a0f14" },
      { label: "Hulu", pkg: "com.hulu.livingroomplus", color: "#137a4a" },
      { label: "Max", pkg: "com.wbd.stream", color: "#1d2bb3" },
      { label: "Spotify", pkg: "com.spotify.tv.android", color: "#1a8a45" },
      { label: "Plex", pkg: "com.plexapp.android", color: "#a8780f" },
      { label: "Google TV Home", pkg: "com.google.android.apps.tv.launcherx", color: "#3a4a6a" },
      { label: "Settings", pkg: "com.android.tv.settings", color: "#3a3f55" },
    ];
  }
  function openGrid(title, items) {
    const grid = $("more-grid");
    grid.innerHTML = "";
    items.forEach((el) => grid.appendChild(el));
    $("more-title").textContent = title;
    state.moreOpen = true;
    state.moreFocus = 0;
    $("more").hidden = false;
    setMoreFocus(0);
  }
  function openMore() {
    const items = [];
    const scenes = document.createElement("div");
    scenes.className = "tile small";
    scenes.innerHTML = '<div class="glyph">' + glyph("scenes") + '</div><span class="label">Scenes</span>';
    scenes.addEventListener("click", openScenes);
    items.push(scenes);
    allApps().forEach((a) => {
      const el = makeTile(a);
      if (a.banner) {
        const img = document.createElement("img");
        img.className = "banner"; img.src = a.banner;
        el.appendChild(img); el.classList.add("has-banner");
      }
      items.push(el);
    });
    state.moreView = "apps";
    openGrid("All apps", items);
  }
  // Pick today's scene. "Auto" goes back to the morning pick.
  function openScenes() {
    const items = [];
    const pinned = readJSON("scenePin");
    const auto = document.createElement("div");
    auto.className = "tile small" + (pinned && pinned.date === dayKey(now()) ? "" : " current");
    auto.innerHTML = '<div class="glyph">' + glyph("scenes") + '</div><span class="label">Auto</span>';
    auto.addEventListener("click", () => { pinScene(null); closeMore(); toast("Scene: picked for today"); });
    items.push(auto);
    sceneOrder().forEach((sc) => {
      const el = document.createElement("div");
      el.className = "tile scene" + (sc.id === state.currentId ? " current" : "");
      el.innerHTML = '<img class="banner" alt=""><span class="label"></span>';
      el.querySelector("img").src = "art/thumbs/" + sc.id + ".webp";
      el.querySelector(".label").textContent = sc.name || sc.id;
      if (!fitsSeason(sc, state.season)) el.classList.add("other-season");
      el.addEventListener("click", () => { pinScene(sc.id); closeMore(); toast(sc.name || sc.id); });
      items.push(el);
    });
    state.moreView = "scenes";
    openGrid("Scenes", items);
  }
  function closeMore() {
    state.moreOpen = false;
    $("more").hidden = true;
  }
  function setMoreFocus(i) {
    const t = Array.from($("more-grid").children);
    if (!t.length) return;
    state.moreFocus = Math.max(0, Math.min(t.length - 1, i));
    t.forEach((el, k) => el.classList.toggle("focused", k === state.moreFocus));
    t[state.moreFocus].scrollIntoView({ block: "nearest" });
  }

  // ---------- design options ----------
  // Three looks to compare. Each moves the info lines and restyles the dock.
  // Design options you can flip through in the preview (and set in config.js).
  function setStageOption(prefix, value, values) {
    const st = $("stage");
    values.forEach((v) => st.classList.remove(prefix + v));
    st.classList.add(prefix + value);
  }
  const INFO_STYLES = ["line", "card", "bar"];
  const MUSIC_STYLES = [1, 2, 3];
  // The music button's icon. All are equalizer bars that dance while music plays.
  function musicIcon(n) {
    const bars = (k, cls) => '<span class="eq ' + (cls || "") + '">' + "<i></i>".repeat(k) + "</span>";
    if (n === 2) return bars(7, "wave");
    if (n === 3) return bars(5, "leds");
    return bars(4);
  }
  function setInfoStyle(v) {
    state.infoStyle = INFO_STYLES.indexOf(v) >= 0 ? v : "line";
    localStorage.setItem("infoStyle", state.infoStyle);
    setStageOption("info-", state.infoStyle, INFO_STYLES);
  }
  function setMusicStyle(v) {
    state.musicStyle = MUSIC_STYLES.indexOf(+v) >= 0 ? +v : 1;
    localStorage.setItem("musicStyle", state.musicStyle);
    setStageOption("music-", state.musicStyle, MUSIC_STYLES);
    $("music-icon").innerHTML = musicIcon(state.musicStyle);
  }
  function setLook(n) {
    state.look = [1, 2, 3].indexOf(n) >= 0 ? n : 1;
    localStorage.setItem("look", state.look);
    const st = $("stage");
    st.classList.remove("look-1", "look-2", "look-3");
    st.classList.add("look-" + state.look);
    // Look 3 keeps a greeting headline; the others tuck the info under the weather.
    (state.look === 3 ? $("headline") : $("clock-block")).appendChild($("info"));
    if ($("row").children.length) requestAnimationFrame(applyDeco);
  }

  // ---------- modes + input ----------
  function setMode(m) {
    state.mode = m;
    $("stage").classList.remove("mode-home", "mode-ambient");
    $("stage").classList.add("mode-" + m);
    // Rare moments only play on the idle screen.
    moments.paused = m !== "ambient" && CFG.momentsOnHome !== true;
    if (m === "ambient") closeMore();
  }

  function onKey(e) {
    state.lastInput = Date.now();
    const k = e.key;
    unlock(); // the first key press is what lets a browser play sound
    if (isPreview && previewKey(k)) return;
    if (state.mode === "ambient") {
      e.preventDefault();
      // Left/right on the screensaver changes the scene; anything else wakes it.
      if (k === "ArrowRight" || k === "ArrowLeft") { cycleScene(k === "ArrowRight" ? 1 : -1); return; }
      setMode("home");
      return;
    }
    if (state.moreOpen) {
      const cols = 5;
      if (k === "ArrowRight") setMoreFocus(state.moreFocus + 1);
      else if (k === "ArrowLeft") setMoreFocus(state.moreFocus - 1);
      else if (k === "ArrowDown") setMoreFocus(state.moreFocus + cols);
      else if (k === "ArrowUp") setMoreFocus(state.moreFocus - cols);
      else if (k === "Enter" || k === " ") $("more-grid").children[state.moreFocus].click();
      else if (k === "Escape" || k === "Backspace" || k === "GoBack") moreBack();
      else return;
      e.preventDefault();
      return;
    }
    const last = tiles().length - 1;
    if (k === "ArrowRight") setFocus(state.focus + 1);
    else if (k === "ArrowLeft") setFocus(state.focus - 1);
    else if (k === "ArrowUp" && state.focus !== last) { state.rowFocus = state.focus; setFocus(last); }
    else if (k === "ArrowDown" && state.focus === last) setFocus(state.rowFocus || 0);
    else if (k === "Enter" || k === " ") tiles()[state.focus].click();
    else return;
    e.preventDefault();
  }
  document.addEventListener("keydown", onKey);
  ["mousemove", "mousedown", "touchstart"].forEach((ev) =>
    document.addEventListener(ev, () => {
      state.lastInput = Date.now();
      if (ev !== "mousemove") unlock();
      if (state.mode === "ambient" && ev !== "mousemove") setMode("home");
    }, { passive: true }));
  document.addEventListener("click", unlock);
  function moreBack() { if (state.moreView === "scenes") openMore(); else closeMore(); }

  // Hooks the Android app calls.
  window.tvBack = function () {
    if (state.moreOpen) { moreBack(); return true; }
    if (state.mode === "ambient") { setMode("home"); return true; }
    return true; // Home screen swallows Back.
  };
  window.tvResume = function () {
    state.lastInput = Date.now();
    if (!state.screensaver) setMode("home");
    applyScene();
    if (state.music) playMusic();
  };
  window.tvPause = function () { stopMusic(); };
  window.tvAmbient = function () { setMode("ambient"); };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { stopMusic(); fx.stop(); }
    else { fx.start(); if (state.music) playMusic(); }
  });

  function idleCheck() {
    if (state.mode === "home" && !state.moreOpen && Date.now() - state.lastInput > CFG.idleMinutes * 60000) {
      setMode("ambient");
    }
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------- preview controls (browser only) ----------
  const PREVIEW_TIMES = ["07:00", "08:30", "12:30", "16:10", "16:40", "17:00", "21:00", "01:30"];
  function previewKey(k) {
    const key = k.toLowerCase();
    if (key === "s") {
      const names = Object.keys(CFG.seasons);
      const i = names.indexOf(state.season);
      state.seasonOverride = names[(i + 1) % names.length];
      applyScene(); renderHeadline();
      toast("Season: " + CFG.seasons[state.seasonOverride].label);
      return true;
    }
    if (key === "t") {
      const i = PREVIEW_TIMES.indexOf(state.timeOverride);
      state.timeOverride = i === PREVIEW_TIMES.length - 1 ? null : PREVIEW_TIMES[i + 1];
      tick(); applyScene();
      toast(state.timeOverride ? "Time: " + fmtShort(now()) : "Time: now");
      return true;
    }
    if (key === "a") {
      setMode(state.mode === "home" ? "ambient" : "home");
      return true;
    }
    if (key === "m") { musicButton(); return true; }
    if (key === "l") {
      setLook(state.look % 3 + 1);
      toast("Design " + state.look + " of 3");
      return true;
    }
    if (key === "r") {
      toast(moments.play() ? "A rare moment" : "No moment fits right now");
      return true;
    }
    if (key === "d") {
      const list = [null].concat(window.TileDeco.themes, ["none"]);
      state.decoOverride = list[(list.indexOf(state.decoOverride || null) + 1) % list.length];
      applyScene();
      toast("Tile look: " + (state.decoOverride || "matches the scene"));
      return true;
    }
    if (key === "i") {
      setInfoStyle(INFO_STYLES[(INFO_STYLES.indexOf(state.infoStyle) + 1) % INFO_STYLES.length]);
      toast("Info style " + (INFO_STYLES.indexOf(state.infoStyle) + 1) + " of 3");
      return true;
    }
    if (key === "g") {
      state.greet = !state.greet;
      localStorage.setItem("greet", state.greet ? "1" : "0");
      renderHeadline();
      toast("Greeting " + (state.greet ? "on" : "off"));
      return true;
    }
    if (key === "n") {
      setMusicStyle(state.musicStyle % 3 + 1);
      toast("Music button " + state.musicStyle + " of 3");
      return true;
    }
    if (key === "w") {
      const ws = [null, "clear", "cloudy", "rain", "storm", "snow", "fog"];
      state.weatherOverride = ws[(ws.indexOf(state.weatherOverride || null) + 1) % ws.length];
      applyScene();
      toast("Weather: " + (state.weatherOverride || "real"));
      return true;
    }
    return false;
  }
  function showPreviewHelp() {
    const h = $("preview-help");
    h.innerHTML = "<div><b>← →</b>move  <b>Enter</b>open</div><div><b>↑</b>music button</div><div><b>A</b>idle screen</div>" +
      "<div><b>L</b>try design 1, 2, 3</div><div><b>I</b>info style</div><div><b>N</b>music button style</div><div><b>G</b>greeting on/off</div><div><b>D</b>tile decoration</div><div><b>R</b>rare moment now</div><div><b>A</b>then <b>← →</b>change scene</div>" +
      "<div><b>S</b>change season</div><div><b>W</b>change weather</div><div><b>T</b>change time of day</div><div><b>M</b>music on/off</div>";
    h.hidden = false;
    setTimeout(() => h.classList.add("faded"), 12000);
  }

  // ---------- boot ----------
  // ?debug=1 shows what the music player is doing, to help track down problems.
  function renderDebug() {
    let d = $("debug");
    if (!d) { d = document.createElement("div"); d.id = "debug"; $("stage").appendChild(d); }
    const err = audio.error ? " error " + audio.error.code : "";
    d.textContent = "music: " + (state.music ? "on" : "off") + (unlocked ? "" : " (waiting for a click)") +
      " | " + (audio.paused ? "paused" : "playing") + (audio.muted ? " muted" : "") + err +
      " | ready " + audio.readyState + " | " + (audio.currentSrc || audio.src || "no stream") +
      (musicLog.length ? "\n" + musicLog.join("\n") : "");
  }
  // Late-night dimming, and the slow drift that keeps the TV from burning in.
  let lastCare = "";
  function nightCare() {
    const t = now();
    const key = state.mode + Math.floor(t.getTime() / 60000) + (state.timeOverride || "");
    if (key === lastCare) return;
    lastCare = key;
    const L = CFG.lateDim || { from: 0, to: 6, brightness: 0.45 };
    const h = t.getHours() + t.getMinutes() / 60;
    const late = L.from < L.to ? h >= L.from && h < L.to : h >= L.from || h < L.to;
    const st = $("stage");
    st.classList.toggle("late", late);
    st.style.setProperty("--late", L.brightness);
    st.style.setProperty("--fade", state.timeOverride ? "1s" : "90s"); // previews change at once
    // Sleep timer: in the late dim the music slowly fades out and stops.
    if (late && !state.lateMusicDone && CFG.sleepMusic !== false) { state.lateMusicDone = true; fadeOutStop(); }
    if (!late && state.lateMusicDone) { state.lateMusicDone = false; state.sleeping = false; if (state.music) playMusic(); }
    const mi = Math.floor(Date.now() / 60000);
    const amp = state.mode === "ambient" ? 22 : 8;
    st.style.setProperty("--dx", Math.round(Math.sin(mi / 9) * amp) + "px");
    st.style.setProperty("--dy", Math.round(Math.sin(mi / 13 + 1) * amp * 0.6) + "px");
  }

  function tick() {
    nightCare();
    if (state.debug) renderDebug();
    renderClock();
    idleCheck();
  }

  async function boot() {
    setMode(state.mode);
    setLook(state.look);
    setInfoStyle(state.infoStyle);
    setMusicStyle(state.musicStyle);
    buildRow();
    renderClock();
    await loadManifest();
    state.loc = await resolveLocation();
    applyScene();
    renderHeadline();
    state.booted = true;
    fx.start();
    try { state.weather = JSON.parse(localStorage.getItem("wx") || "null"); } catch (e) { /* ignore */ }
    renderWeather();
    renderHeadline(); // saved weather can add lines before fresh weather arrives
    updateWeather();
    if (isPreview) showPreviewHelp();
    // ?moment=N plays that scene's moment N right away (for previews).
    if (params.get("moment") != null) setTimeout(() => moments.play(+params.get("moment")), 800);
    if (state.music) playMusic();

    setInterval(tick, 1000);
    setInterval(() => { applyScene(); renderHeadline(); }, 60000);
    setInterval(updateWeather, 15 * 60000);
    setInterval(async () => { await loadManifest(); applyScene(); }, 30 * 60000);
  }
  boot();
})();
