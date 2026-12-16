(function () {
  "use strict";

  const CFG = window.TV_CONFIG;
  const $ = (id) => document.getElementById(id);
  const host = window.TVHost || null; // Android bridge, missing in a browser
  const params = new URLSearchParams(location.search);
  const isPreview = !host;

  const STATIONS = {
    christmas: "Christmas Lounge", folkfwd: "Folk Forward", secretagent: "Secret Agent",
    groovesalad: "Groove Salad", fluid: "Fluid", gsclassic: "Groove Salad Classic",
    lush: "Lush", xmasinfrisko: "Xmas in Frisko", jollysoul: "Jolly Ol' Soul",
    dronezone: "Drone Zone", beatblender: "Beat Blender", bossa: "Bossa Beyond",
  };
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
    musicBlocked: false,
  };

  // ---------- stage scaling ----------
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $("stage").style.transform = "translate(" + (-960 * s) + "px," + (-540 * s) + "px) scale(" + s + ")";
  }
  addEventListener("resize", fit);
  fit();

  // ---------- time ----------
  function now() {
    const d = new Date();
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

  function renderClock() {
    const t = now();
    const [h, m] = fmtTime(t).split(":");
    $("time").innerHTML = h + '<span class="colon">:</span>' + m;
    $("ampm").textContent = t.getHours() < 12 ? "AM" : "PM";
    $("date").textContent = DAYS[t.getDay()] + "  " + MONTHS[t.getMonth()] + " " + t.getDate();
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
    const segs = []; // [icon, html]
    if (state.sun) {
      const beforeRise = t < state.sun.rise, beforeSet = t < state.sun.set;
      if (beforeRise) segs.push(["sunrise", "Sunrise <b>" + fmtShort(state.sun.rise) + "</b>"]);
      else if (beforeSet) segs.push(["sunset", "Sunset <b>" + fmtShort(state.sun.set) + "</b>"]);
      else {
        const tomorrow = new Date(t.getTime() + 86400000);
        const lat = state.loc ? state.loc.lat : 41.88, lon = state.loc ? state.loc.lon : -87.63;
        segs.push(["sunrise", "Sunrise <b>" + fmtShort(sunTimes(tomorrow, lat, lon).rise) + "</b>"]);
      }
    }
    const hol = nextHoliday(t);
    if (hol && hol.days > 0 && hol.days <= 60) {
      if (hol.days === 1) segs.push(["calendar", esc(cap(hol.name)) + " is <b class=\"hl\">tomorrow</b>"]);
      else segs.push(["calendar", "<b class=\"hl\">" + hol.days + " days</b> to " + esc(hol.name)]);
    }
    if (state.weather && state.weather.next) {
      segs.push([/^Snow/.test(state.weather.next) ? "snow" : /^Storm/.test(state.weather.next) ? "storm" : "rain", state.weather.next]);
    }
    $("info").innerHTML = segs.map((s) =>
      '<span class="seg"><span class="ic">' + icon(s[0]) + "</span><span>" + s[1] + "</span></span>").join("");
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- weather ----------
  const ICONS = {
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
    calendar: ["............", "..w......w..", ".wwwwwwwwww.", ".wwwwwwwwww.", ".w........w.", ".w.yy.....w.",
               ".w.yy.....w.", ".w........w.", ".w........w.", ".wwwwwwwwww.", "............", "............"],
    fog: ["............", "............", "..wwwwwwww..", "............", ".gggggggggg.", "............",
          "..wwwwwwwwww", "............", ".gggggggg...", "............", "............", "............"],
  };
  const ICON_COLORS = { y: "#ffd25a", w: "#f2f4fa", g: "#aab4c8", b: "#6ab8ff", o: "#ff9a4a" };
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
        "&current=temperature_2m,weather_code,is_day&hourly=precipitation_probability,weather_code" +
        "&daily=temperature_2m_max,temperature_2m_min,weather_code&temperature_unit=fahrenheit&timezone=auto&forecast_days=2";
      const j = await (await fetch(u)).json();
      const c = j.current;
      const [ic, desc] = wxInfo(c.weather_code, c.is_day);
      state.weather = {
        code: c.weather_code,
        temp: Math.round(c.temperature_2m),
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
    const cands = CFG.scenes.filter((s) => available(s.id) && fitsSeason(s, season) && (s.avoid || []).indexOf(wcat) < 0);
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
  const OUTDOOR = ["snow", "rain", "leaves", "petals", "fireflies", "sparkle"];
  function sceneEffects(pick, season, wcat) {
    const amb = (pick && pick.effects) || CFG.seasons[season].effects || [];
    const snowy = !!(pick && pick.ground === "snow");
    const allowRain = !snowy;
    const allowSnow = !pick || snowy ||
      ["all", "winter", "christmas", "thanksgiving", "fall", "halloween"].some((x) => pick.seasons.indexOf(x) >= 0);
    const wet = wcat === "rain" || wcat === "storm";
    const list = [];
    amb.forEach((type) => {
      if (type === "snow" || type === "rain") return;          // weather is added below
      if (wet && (type === "petals" || type === "fireflies" || type === "sparkle")) return;
      list.push({ type: type });
    });
    if (wcat === "snow" && allowSnow) list.push({ type: "snow" });
    else if (wet && allowRain) list.push({ type: "rain", count: wcat === "storm" ? 240 : 160 });
    else if (!wet && wcat !== "snow" && snowy && amb.indexOf("snow") >= 0) list.push({ type: "snow", count: 45 }); // light flurries
    const indoor = !!(pick && pick.windows);
    return list
      .filter((e) => !(indoor && e.type === "sparkle"))
      .map((e) => (indoor && OUTDOOR.indexOf(e.type) >= 0 ? Object.assign(e, { clip: true }) : e));
  }

  function applyScene() {
    updateSun();
    const t = now();
    const season = seasonFor(t);
    state.season = season;
    const accent = ACCENTS[season] || "#ffb454";
    document.documentElement.style.setProperty("--accent", accent);
    document.documentElement.style.setProperty("--accent-soft", accent + "59");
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
    $("tint-gold").style.opacity = (state.golden * (single ? 0.4 : 0.9)).toFixed(3);
    $("tint-night").style.opacity = pick ? ((1 - state.daylight) * (single ? 0.1 : 0.18)).toFixed(3) : 0;

    const effects = sceneEffects(pick, season, wcat);
    fx.set(effects, state.daylight, pick && pick.windows);
    syncStation();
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
  // SomaFM streams. If one server fails, try the next, then the fallback station.
  const audio = $("audio");
  const SERVERS = ["ice1", "ice2", "ice4", "ice6"];
  let currentStation = "";
  let serverIdx = 0;
  function stationFor(season) { return (CFG.seasons[season] || {}).station || CFG.fallbackStation; }
  function streamUrl(id) { return "https://" + SERVERS[serverIdx] + ".somafm.com/" + id + "-128-mp3"; }
  function setStation(id) {
    currentStation = id;
    serverIdx = 0;
    audio.src = streamUrl(id);
    renderMusic();
  }
  function syncStation() {
    const id = stationFor(state.season);
    if (id !== currentStation && !(currentStation === CFG.fallbackStation && state.stationFailed === id)) {
      const wasPlaying = !audio.paused;
      setStation(id);
      if (wasPlaying) playMusic();
    }
  }
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src")) return;
    if (serverIdx < SERVERS.length - 1) {
      serverIdx++;
    } else if (currentStation !== CFG.fallbackStation) {
      state.stationFailed = currentStation;
      currentStation = CFG.fallbackStation;
      serverIdx = 0;
    } else {
      renderMusic();
      return; // nothing left to try
    }
    audio.src = streamUrl(currentStation);
    if (state.music) playMusic();
  });
  audio.addEventListener("playing", renderMusic);
  audio.addEventListener("pause", renderMusic);
  function audible() { return !document.hidden; }
  function playMusic() {
    if (!state.music || !audible()) return;
    if (!audio.getAttribute("src")) setStation(stationFor(state.season));
    audio.volume = 0;
    const p = audio.play();
    if (p) p.then(() => { state.musicBlocked = false; fadeIn(); renderMusic(); }).catch((e) => {
      // Browsers block sound until you click or press a key.
      if (e && e.name === "NotAllowedError") state.musicBlocked = true;
      renderMusic();
    });
  }
  let fadeTimer = null;
  function fadeIn() {
    let v = 0;
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => { v = Math.min(0.85, v + 0.05); audio.volume = v; if (v >= 0.85) clearInterval(fadeTimer); }, 120);
  }
  function stopMusic() {
    audio.pause();
    renderMusic();
  }
  function renderMusic() {
    const el = $("music");
    if (!el) return;
    const playing = state.music && !audio.paused;
    el.classList.toggle("off", !state.music);
    el.classList.toggle("paused", !playing);
    const name = STATIONS[currentStation] || currentStation || "Music";
    let txt = name;
    if (!state.music) txt = "Music off";
    else if (!playing && state.musicBlocked) txt = "Press OK for music";
    $("music-text").textContent = txt;
  }
  // The music button: plays if it's on but silent, otherwise switches it on or off.
  function musicButton() {
    if (state.music && audio.paused) { playMusic(); return; }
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
    $("music").addEventListener("click", musicButton);
    setFocus(state.focus);
    renderMusic();
  }
  // Everything you can move between on the home screen: the apps, then music.
  function tiles() { return Array.from($("row").children).concat([$("music")]); }
  function setFocus(i) {
    const t = tiles();
    state.focus = Math.max(0, Math.min(t.length - 1, i));
    t.forEach((el, k) => el.classList.toggle("focused", k === state.focus));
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
  function setLook(n) {
    state.look = [1, 2, 3].indexOf(n) >= 0 ? n : 1;
    localStorage.setItem("look", state.look);
    const st = $("stage");
    st.classList.remove("look-1", "look-2", "look-3");
    st.classList.add("look-" + state.look);
    // Look 3 keeps a greeting headline; the others tuck the info under the weather.
    (state.look === 3 ? $("headline") : $("clock-block")).appendChild($("info"));
  }

  // ---------- modes + input ----------
  function setMode(m) {
    state.mode = m;
    $("stage").classList.remove("mode-home", "mode-ambient");
    $("stage").classList.add("mode-" + m);
    if (m === "ambient") closeMore();
  }

  function onKey(e) {
    state.lastInput = Date.now();
    const k = e.key;
    if (isPreview && previewKey(k)) return;
    // The first key press is what lets a browser start the sound.
    const onMusic = state.mode === "home" && !state.moreOpen && tiles()[state.focus] === $("music");
    if (state.music && audio.paused && !(onMusic && (k === "Enter" || k === " "))) playMusic();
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
    if (k === "ArrowRight") setFocus(state.focus + 1);
    else if (k === "ArrowLeft") setFocus(state.focus - 1);
    else if (k === "Enter" || k === " ") tiles()[state.focus].click();
    else return;
    e.preventDefault();
  }
  document.addEventListener("keydown", onKey);
  ["mousemove", "mousedown", "touchstart"].forEach((ev) =>
    document.addEventListener(ev, () => {
      state.lastInput = Date.now();
      if (state.mode === "ambient" && ev !== "mousemove") setMode("home");
    }, { passive: true }));
  document.addEventListener("click", (e) => {
    if (state.music && audio.paused && !e.target.closest("#music")) playMusic();
  });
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
  const PREVIEW_TIMES = ["08:30", "12:30", "16:10", "16:40", "21:00"];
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
    h.innerHTML = "<div><b>← →</b>move  <b>Enter</b>open</div><div><b>A</b>idle screen</div>" +
      "<div><b>L</b>try design 1, 2, 3</div><div><b>A</b>then <b>← →</b>change scene</div>" +
      "<div><b>S</b>change season</div><div><b>W</b>change weather</div><div><b>T</b>change time of day</div><div><b>M</b>music on/off</div>";
    h.hidden = false;
    setTimeout(() => h.classList.add("faded"), 12000);
  }

  // ---------- boot ----------
  function tick() {
    renderClock();
    idleCheck();
  }

  async function boot() {
    setMode(state.mode);
    setLook(state.look);
    buildRow();
    renderClock();
    await loadManifest();
    state.loc = await resolveLocation();
    applyScene();
    renderHeadline();
    fx.start();
    try { state.weather = JSON.parse(localStorage.getItem("wx") || "null"); } catch (e) { /* ignore */ }
    renderWeather();
    updateWeather();
    if (isPreview) showPreviewHelp();
    if (state.music) playMusic();

    setInterval(tick, 1000);
    setInterval(() => { applyScene(); renderHeadline(); }, 60000);
    setInterval(updateWeather, 15 * 60000);
    setInterval(async () => { await loadManifest(); applyScene(); }, 30 * 60000);
  }
  boot();
})();
