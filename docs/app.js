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
    song: "",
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
    const segs = [];
    if (state.sun) {
      const beforeRise = t < state.sun.rise, beforeSet = t < state.sun.set;
      if (beforeRise) segs.push("Sunrise at <b>" + fmtShort(state.sun.rise) + "</b>");
      else if (beforeSet) segs.push("Sunset at <b>" + fmtShort(state.sun.set) + "</b>");
      else {
        const tomorrow = new Date(t.getTime() + 86400000);
        const lat = state.loc ? state.loc.lat : 41.88, lon = state.loc ? state.loc.lon : -87.63;
        segs.push("Sunrise at <b>" + fmtShort(sunTimes(tomorrow, lat, lon).rise) + "</b>");
      }
    }
    const hol = nextHoliday(t);
    if (hol && hol.days > 0 && hol.days <= 60) {
      if (hol.days === 1) segs.push(esc(cap(hol.name)) + " is <b class=\"hl\">tomorrow</b>");
      else segs.push("<b class=\"hl\">" + hol.days + " days</b> to " + esc(hol.name));
    }
    if (state.weather && state.weather.next) segs.push(state.weather.next);
    $("info").innerHTML = segs.map((s) => '<span class="seg">' + s + "</span>").join("");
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
    fog: ["............", "............", "..wwwwwwww..", "............", ".gggggggggg.", "............",
          "..wwwwwwwwww", "............", ".gggggggg...", "............", "............", "............"],
  };
  const ICON_COLORS = { y: "#ffd25a", w: "#f2f4fa", g: "#aab4c8", b: "#6ab8ff" };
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
        "&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto&forecast_days=2";
      const j = await (await fetch(u)).json();
      const c = j.current;
      const [ic, desc] = wxInfo(c.weather_code, c.is_day);
      state.weather = {
        code: c.weather_code,
        temp: Math.round(c.temperature_2m),
        hi: Math.round(j.daily.temperature_2m_max[0]),
        lo: Math.round(j.daily.temperature_2m_min[0]),
        icon: ic, desc: desc,
        next: upcomingPrecip(j.hourly),
      };
      localStorage.setItem("wx", JSON.stringify(state.weather));
    } catch (e) {
      try { state.weather = state.weather || JSON.parse(localStorage.getItem("wx") || "null"); } catch (_) { /* ignore */ }
    }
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
    const c = w.code;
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

  // Pick a scene for this season, weather and time slot.
  // Scenes tagged for today's weather are 4x as likely, scenes that "avoid"
  // today's weather are skipped, and fantasy scenes make up about
  // CFG.fantasyShare of picks. The pick holds steady for a whole slot unless
  // the season or the weather changes.
  function chooseScene(season, wcat, slot) {
    const key = season + "|" + wcat + "|" + slot;
    if (state.pickKey === key) return state.pick;
    const have = new Set(state.manifest.scenes || []);
    const fits = (s) => have.has(s.id) &&
      (s.seasons.indexOf("all") >= 0 || s.seasons.indexOf(season) >= 0) &&
      (s.avoid || []).indexOf(wcat) < 0;
    const cands = CFG.scenes.filter(fits);
    if (!cands.length) { state.pickKey = key; state.pick = null; return null; }

    const weight = (s) => ((s.weather || []).indexOf(wcat) >= 0 ? 4 : 1);
    const isF = (s) => s.group === "fantasy";
    const wS = cands.filter((s) => !isF(s)).reduce((a, s) => a + weight(s), 0);
    const wF = cands.filter(isF).reduce((a, s) => a + weight(s), 0);
    const share = CFG.fantasyShare;
    const fScale = wS && wF ? (wS * share / (1 - share)) / wF : 1;

    let pool = cands;
    // Don't show the same scene twice in a row if there is a choice.
    if (state.pick && cands.length > 1) pool = cands.filter((s) => s.id !== state.pick.id);
    const ws = pool.map((s) => weight(s) * (isF(s) ? fScale : 1));
    const total = ws.reduce((a, b) => a + b, 0);
    let r = (hashStr(key) % 100000) / 100000 * total;
    let pick = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) { pick = pool[i]; break; } }

    state.pickKey = key;
    state.pick = pick;
    return pick;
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
    const slot = Math.floor(t.getTime() / (CFG.sceneRotateMinutes * 60000));
    const pick = chooseScene(season, wcat, slot);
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
      window.Scene.drawProcedural(procCtx, { season, daylight: state.daylight, golden: state.golden, seed: slot });
    }
    const single = pick && pick.single;
    $("art-night").style.opacity = pick && !single ? (1 - state.daylight).toFixed(3) : 0;
    $("tint-gold").style.opacity = (state.golden * (single ? 0.4 : 0.9)).toFixed(3);
    $("tint-night").style.opacity = pick ? ((1 - state.daylight) * (single ? 0.1 : 0.18)).toFixed(3) : 0;

    // Effects: the scene's own if it has them, else the season's,
    // plus whatever is really happening outside.
    const effects = ((pick && pick.effects) || CFG.seasons[season].effects || []).slice();
    if (wcat === "snow" && effects.indexOf("snow") < 0) effects.push("snow");
    if ((wcat === "rain" || wcat === "storm") && !(pick && pick.indoor)) {
      if (effects.indexOf("rain") < 0) effects.push("rain");
      ["petals", "fireflies"].forEach((e) => { const i = effects.indexOf(e); if (i >= 0) effects.splice(i, 1); });
    }
    fx.set(effects, state.daylight);
    syncStation();
  }

  function swapArt(files, key) {
    const art = $("art");
    const day = new Image(), night = new Image();
    let loaded = 0;
    state.pendingKey = key;
    const done = () => {
      if (++loaded < 2) return;
      art.classList.add("fading");
      setTimeout(() => {
        $("art-day").src = day.src;
        $("art-night").src = night.src;
        $("art-day").style.opacity = 1;
        state.sceneKey = key;
        state.pendingKey = "";
        art.classList.remove("fading");
      }, state.sceneKey ? 1600 : 0);
    };
    day.onload = night.onload = done;
    day.onerror = night.onerror = done;
    day.src = "art/" + files.day;
    night.src = "art/" + files.night;
  }

  // ---------- music ----------
  const audio = $("audio");
  let currentStation = "";
  let songTimer = null;
  function stationFor(season) { return (CFG.seasons[season] || {}).station || CFG.fallbackStation; }
  function streamUrl(id) { return "https://ice1.somafm.com/" + id + "-128-mp3"; }

  function syncStation() {
    const id = stationFor(state.season);
    if (id !== currentStation) {
      currentStation = id;
      audio.src = streamUrl(id);
      audio.onerror = () => {
        if (currentStation !== CFG.fallbackStation) {
          currentStation = CFG.fallbackStation;
          audio.src = streamUrl(currentStation);
          if (state.music && audible()) audio.play().catch(() => {});
        }
      };
      state.song = "";
      if (state.music && audible()) playMusic();
      renderNowPlaying();
    }
  }
  function audible() { return !document.hidden; }
  function playMusic() {
    if (!state.music) return;
    audio.volume = 0;
    const p = audio.play();
    if (p) p.then(fadeIn).catch(() => {
      if (isPreview) toast("Press OK or click to start the music");
    });
    fetchSong();
    clearInterval(songTimer);
    songTimer = setInterval(fetchSong, 30000);
    renderNowPlaying();
  }
  function fadeIn() {
    let v = 0;
    const id = setInterval(() => { v = Math.min(0.85, v + 0.05); audio.volume = v; if (v >= 0.85) clearInterval(id); }, 120);
  }
  function stopMusic() {
    audio.pause();
    clearInterval(songTimer);
    renderNowPlaying();
  }
  async function fetchSong() {
    try {
      let txt = null;
      if (host && host.fetchText) txt = host.fetchText("https://somafm.com/songs/" + currentStation + ".json");
      else txt = await (await fetch("https://somafm.com/songs/" + currentStation + ".json")).text();
      const j = JSON.parse(txt);
      const s = j.songs && j.songs[0];
      state.song = s ? (s.title + (s.artist ? " · " + s.artist : "")) : "";
    } catch (e) { state.song = ""; }
    renderNowPlaying();
  }
  function renderNowPlaying() {
    const np = $("nowplaying");
    const playing = state.music && !audio.paused;
    np.classList.toggle("on", state.music);
    np.classList.toggle("paused", !playing);
    const name = STATIONS[currentStation] || currentStation;
    $("np-text").innerHTML = "<b>" + esc(name) + "</b>" + (state.song ? "  ·  " + esc(state.song) : "");
    const mt = document.querySelector(".tile.music");
    if (mt) {
      mt.classList.toggle("off", !state.music);
      mt.querySelector(".label").textContent = state.music ? "Music on" : "Music off";
    }
  }
  function toggleMusic() {
    state.music = !state.music;
    localStorage.setItem("music", state.music ? "on" : "off");
    if (state.music) playMusic(); else stopMusic();
  }

  // ---------- app row ----------
  const GLYPHS = {
    more: ["............", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", "............",
           "............", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", ".wwww..wwww.", "............"],
    music: ["............", "......wwwww.", "....wwwwwww.", "....ww....w.", "....w.....w.", "....w.....w.",
            "....w.....w.", "....w...www.", "..www..wwww.", ".wwww..wwww.", ".wwww...ww..", "..ww........"],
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
    el.innerHTML = '<div class="tile-bg"></div><span class="label"></span>';
    el.querySelector(".label").textContent = app.label;
    el.querySelector(".tile-bg").style.background =
      "linear-gradient(135deg, " + (app.color || "#2a3050") + ", rgba(10,12,26,0.4))";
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
    const music = document.createElement("div");
    music.className = "tile small music";
    music.innerHTML = '<div class="glyph">' + glyph("music") + '</div><span class="label">Music on</span>';
    music.addEventListener("click", toggleMusic);
    row.appendChild(music);
    setFocus(state.focus);
    renderNowPlaying();
  }
  function tiles() { return Array.from($("row").children); }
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
  function openMore() {
    const grid = $("more-grid");
    grid.innerHTML = "";
    allApps().forEach((a) => {
      const el = makeTile(a);
      if (a.banner) {
        const img = document.createElement("img");
        img.className = "banner"; img.src = a.banner;
        el.appendChild(img); el.classList.add("has-banner");
      }
      grid.appendChild(el);
    });
    state.moreOpen = true;
    state.moreFocus = 0;
    $("more").hidden = false;
    setMoreFocus(0);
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

  // ---------- modes + input ----------
  function setMode(m) {
    state.mode = m;
    $("stage").className = "mode-" + m;
    if (m === "ambient") closeMore();
  }

  function onKey(e) {
    state.lastInput = Date.now();
    const k = e.key;
    if (isPreview && previewKey(k)) return;
    if (state.mode === "ambient") {
      e.preventDefault();
      setMode("home");
      if (state.music && audio.paused) playMusic();
      return;
    }
    if (state.music && audio.paused && (k === "Enter" || k === " ")) playMusic();
    if (state.moreOpen) {
      const cols = 5;
      if (k === "ArrowRight") setMoreFocus(state.moreFocus + 1);
      else if (k === "ArrowLeft") setMoreFocus(state.moreFocus - 1);
      else if (k === "ArrowDown") setMoreFocus(state.moreFocus + cols);
      else if (k === "ArrowUp") setMoreFocus(state.moreFocus - cols);
      else if (k === "Enter" || k === " ") $("more-grid").children[state.moreFocus].click();
      else if (k === "Escape" || k === "Backspace" || k === "GoBack") closeMore();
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
  document.addEventListener("click", () => { if (state.music && audio.paused) playMusic(); });

  // Hooks the Android app calls.
  window.tvBack = function () {
    if (state.moreOpen) { closeMore(); return true; }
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
    if (key === "m") { toggleMusic(); return true; }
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

    setInterval(tick, 1000);
    setInterval(() => { applyScene(); renderHeadline(); }, 60000);
    setInterval(updateWeather, 15 * 60000);
    setInterval(async () => { await loadManifest(); applyScene(); }, 30 * 60000);
  }
  boot();
})();
