// Settings for the TV home screen. Edit freely.
// Location is NOT stored here. The TV app passes it in, and a preview link
// can add ?city=YourCity to the URL.
window.TV_CONFIG = {
  // Minutes without a button press before the idle screen takes over.
  idleMinutes: 5,

  // Late-night dimming: from and to are hours (0 = midnight), brightness 0-1.
  lateDim: { from: 0, to: 6, brightness: 0.45 },

  // Which design to show (1, 2 or 3). Preview links can add ?look=2.
  look: 1,

  // Main row of apps, in order. "pkg" is the Android TV package name.
  apps: [
    { label: "Disney+", pkg: "com.disney.disneyplus", color: "#0e2a6b" },
    { label: "YouTube", pkg: "com.google.android.youtube.tv", color: "#b3201c" },
    { label: "Prime Video", pkg: "com.amazon.amazonvideo.livingroom", color: "#0f79af" },
  ],

  // Seasons in the order they are checked. Dates are inclusive, MM-DD.
  // "station" is a SomaFM channel id (https://somafm.com/listen/).
  // "effects" are the animated layers drawn over the art.
  seasons: {
    christmas:    { label: "Christmas",    station: "christmas",   effects: ["snow", "sparkle"] },
    thanksgiving: { label: "Thanksgiving", station: "folkfwd",     effects: ["leaves"] },
    halloween:    { label: "Halloween",    station: "secretagent", effects: ["leaves", "fireflies"] },
    fall:         { label: "Fall",         station: "groovesalad", effects: ["leaves"] },
    summer:       { label: "Summer",       station: "fluid",       effects: ["fireflies", "sparkle"] },
    spring:       { label: "Spring",       station: "gsclassic",   effects: ["petals"] },
    winter:       { label: "Winter",       station: "lush",        effects: ["snow"] },
  },

  // Used if a season's station will not play.
  fallbackStation: "groovesalad",

  // Forgotten Realms date in the info rows: "fantasy" (on fantasy scenes),
  // "always", or "off".
  fantasyCalendar: "fantasy",

  // Share of days that get a fantasy scene.
  fantasyShare: 0.25,

  // Every scene and when it fits. A scene only shows once its image is in
  // docs/art and listed in art/manifest.json. One scene is picked each
  // morning and stays all day (day art fading into night art). You can
  // change it from the screensaver with left/right, or from More > Scenes.
  //   name:    shown when you switch scenes
  //   seasons: when it can be picked ("all" for any time of year)
  //   weather: conditions that make it 4x as likely
  //            (clear, cloudy, rain, storm, snow, fog)
  //   avoid:   conditions that rule it out
  //   single:  one image instead of a day/night pair
  //   ground:  "snow" for snowy scenes. They never get rain drawn on them.
  //   windows: for indoor scenes, where the glass is, as [x, y, width, height]
  //            on a 1920x1080 picture ("o" at the end for a round window).
  //            Weather and outdoor effects only show inside these (porch).
  //   indoor:  a room. No weather at all; the window art already shows it.
  //   details: little animations placed on the picture (1920x1080 spots):
  //            steam/smoke, glow (fire, candles, lit windows), dust, shimmer on
  //            water or snow, birds, bats, mist, lightning. "when" limits one
  //            to "day" or "night".
  //   effects: animations, replacing the season's own
  scenes: [
    { id: "christmas-1", name: "Living room by the fire", seasons: ["christmas"], weather: ["snow", "cloudy"], ground: "snow",
      indoor: true, effects: [],
      details: [{ type: "steam", at: [[660, 752]] }, { type: "glow", at: [[1185, 700, 240]], color: "255,150,60" },
        { type: "sparkle", rect: [1480, 200, 360, 640], count: 16, color: "255,220,150" }] },
    { id: "christmas-2", name: "Brownstones and the L", seasons: ["christmas"], weather: ["snow", "cloudy"], avoid: ["rain", "storm"], ground: "snow",
      details: [{ type: "smoke", at: [[1420, 185], [980, 325]] },
        { type: "glow", at: [[916, 680, 90]], color: "255,190,100", when: "night" },
        { type: "sparkle", rect: [1200, 200, 720, 560], count: 12, color: "255,220,150", when: "night" }] },
    { id: "christmas-3", name: "Cabin in the pines", seasons: ["christmas"], weather: ["clear"], avoid: ["rain", "storm"], ground: "snow",
      details: [{ type: "smoke", at: [[1456, 290]] },
        { type: "glow", at: [[1200, 440, 70], [1540, 656, 60], [1300, 640, 60]], color: "255,200,120", when: "night" },
        { type: "glow", at: [[1210, 636, 45], [1040, 736, 40]], color: "255,190,100", when: "night" },
        { type: "sparkle", rect: [860, 520, 920, 160], count: 12, color: "255,220,150", when: "night" },
        { type: "shimmer", rect: [0, 880, 1920, 200], count: 14, when: "day" }] },

    { id: "winter-1", name: "Frozen lakefront", seasons: ["winter"], weather: ["clear", "cloudy"], avoid: ["rain", "storm"], ground: "snow",
      details: [{ type: "glow", at: [[1190, 450, 110]], color: "255,230,160", speed: 0.25, when: "night" },
        { type: "shimmer", rect: [760, 780, 680, 220], count: 16 },
        { type: "shimmer", rect: [0, 540, 1000, 120], count: 10 },
        { type: "sparkle", rect: [840, 380, 1080, 140], count: 10, color: "255,230,180", when: "night" },
        { type: "birds", rect: [0, 40, 1400, 320], count: 1, when: "day" }] },
    { id: "winter-2", name: "Window seat", seasons: ["winter", "christmas"], weather: ["snow"], ground: "snow",
      indoor: true, effects: [],
      details: [{ type: "steam", at: [[1395, 806]] }, { type: "glow", at: [[723, 222, 170]], color: "255,190,100", speed: 0.4 }] },
    { id: "winter-3", name: "Conservatory in the snow", seasons: ["winter"], weather: ["snow", "fog"], avoid: ["rain", "storm"], ground: "snow",
      details: [{ type: "glow", at: [[880, 520, 120], [1216, 576, 60]], color: "255,190,100", when: "night" },
        { type: "glow", at: [[1600, 580, 320]], color: "255,210,140", speed: 0.15, when: "night" },
        { type: "shimmer", rect: [0, 880, 1500, 200], count: 14, when: "day" }] },

    { id: "spring-1", name: "Riverwalk in bloom", seasons: ["spring"], weather: ["clear"], avoid: ["rain", "storm"], effects: [],
      details: [{ type: "shimmer", rect: [0, 720, 1200, 280], count: 24 },
        { type: "petals", rect: [1400, 0, 520, 500], count: 14 },
        { type: "glow", at: [[1756, 430, 90], [1560, 536, 60]], color: "255,190,100", when: "night" },
        { type: "birds", rect: [0, 0, 1300, 400], count: 1, when: "day" }] },
    { id: "spring-2", name: "Sunroom in the rain", seasons: ["spring", "summer"], weather: ["rain", "storm", "cloudy"], avoid: ["clear"],
      indoor: true, effects: [],
      details: [{ type: "steam", at: [[1392, 732]] }, { type: "glow", at: [[1452, 712, 100]], color: "255,190,100", speed: 0.6 },
        { type: "dust", rect: [620, 160, 1100, 560] }] },
    { id: "spring-3", name: "Cottage by the creek", seasons: ["spring"], weather: ["clear", "cloudy"], effects: [],
      details: [{ type: "smoke", at: [[1344, 220]] },
        { type: "shimmer", rect: [460, 700, 1000, 380], count: 14 },
        { type: "glow", at: [[1696, 410, 50], [1260, 530, 50], [1500, 540, 50], [1696, 544, 50]], color: "255,200,120", when: "night" },
        { type: "petals", rect: [900, 0, 1020, 500], count: 14 },
        { type: "fireflies", rect: [0, 700, 900, 380], count: 14, when: "night" }] },

    { id: "summer-1", name: "Rooftop by the ballpark", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm"], effects: [],
      details: [{ type: "sparkle", rect: [1080, 30, 800, 300], count: 16, color: "255,220,150" },
        { type: "glow", at: [[756, 390, 70], [900, 424, 70], [1260, 436, 60]], color: "230,240,255", when: "night" },
        { type: "glow", at: [[1874, 316, 60]], color: "255,190,100", when: "night" },
        { type: "birds", rect: [0, 0, 1000, 420], count: 1, when: "day" }] },
    { id: "summer-2", name: "Lakefront beach", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm", "fog"], effects: [],
      details: [{ type: "shimmer", rect: [0, 560, 1440, 340], count: 30 },
        { type: "birds", rect: [0, 40, 1400, 420], count: 2, color: "245,245,250", when: "day" },
        { type: "glow", at: [[1188, 706, 50]], color: "255,190,100", when: "night" },
        { type: "sparkle", rect: [1130, 330, 790, 180], count: 10, color: "255,230,180", when: "night" }] },
    { id: "summer-3", name: "Lake cabin", seasons: ["summer"], weather: ["clear", "cloudy"], effects: [],
      details: [{ type: "smoke", at: [[1540, 340]] },
        { type: "glow", at: [[1470, 800, 120]], color: "255,150,60", when: "night" },
        { type: "embers", rect: [1440, 740, 70, 60], count: 8, when: "night" },
        { type: "glow", at: [[816, 766, 50]], color: "255,190,100", when: "night" },
        { type: "shimmer", rect: [0, 600, 1100, 360], count: 20 },
        { type: "fireflies", rect: [600, 600, 1320, 400], count: 16, when: "night" }] },

    { id: "fall-1", name: "Bungalow street", seasons: ["fall", "halloween"], weather: ["clear", "cloudy"], effects: [],
      details: [{ type: "leaves", rect: [300, 0, 1620, 700], count: 18 },
        { type: "smoke", at: [[1360, 390]] },
        { type: "glow", at: [[1600, 570, 50]], color: "255,190,100", when: "night" }] },
    { id: "fall-2", name: "Porch over the hills", seasons: ["fall", "thanksgiving"], weather: ["rain", "cloudy"],
      windows: [[0, 40, 500, 1040], [500, 100, 290, 780]],
      details: [{ type: "steam", at: [[1755, 732]] }, { type: "glow", at: [[1728, 308, 150]], color: "255,190,100", speed: 0.5, when: "night" }] },
    { id: "fall-3", name: "Apple orchard", seasons: ["fall"], weather: ["clear"], avoid: ["rain", "storm"], effects: [],
      details: [{ type: "glow", at: [[1090, 784, 40], [1386, 760, 40], [1690, 836, 40]], color: "255,190,100", when: "night" },
        { type: "glow", at: [[1470, 450, 60]], color: "255,200,120", when: "night" },
        { type: "leaves", rect: [400, 400, 1520, 300], count: 12 },
        { type: "birds", rect: [0, 0, 1300, 420], count: 1, vee: true, when: "day" }] },

    { id: "halloween-1", name: "Victorian house", seasons: ["halloween"], weather: ["clear", "fog"], effects: [],
      details: [{ type: "glow", at: [[994, 920, 35], [1112, 1016, 35], [1314, 944, 35], [672, 1020, 35], [840, 970, 35], [1214, 976, 35], [1092, 870, 35]], color: "255,150,50", speed: 1.5, when: "night" },
        { type: "glow", at: [[1196, 664, 45], [1398, 664, 45]], color: "255,190,100", when: "night" },
        { type: "bats", rect: [0, 0, 1300, 600], count: 3, when: "night" },
        { type: "leaves", rect: [1200, 0, 720, 700], count: 10 }] },
    { id: "halloween-2", name: "Pumpkin patch", seasons: ["halloween"], weather: ["clear", "cloudy"], effects: [],
      details: [{ type: "glow", at: [[1370, 650, 45], [1616, 476, 40], [1440, 480, 40]], color: "255,190,100", when: "night" },
        { type: "glow", at: [[1530, 380, 50]], color: "255,200,120", when: "night" },
        { type: "mist", rect: [0, 560, 1920, 250], count: 5 },
        { type: "bats", rect: [0, 0, 1200, 500], count: 3, when: "night" },
        { type: "birds", rect: [0, 0, 1100, 400], count: 1, color: "30,26,34", when: "day" }] },
    { id: "halloween-3", name: "Brick two-flats", seasons: ["halloween"], weather: ["cloudy", "rain", "fog"], effects: [],
      details: [{ type: "glow", at: [[190, 676, 60], [240, 750, 50]], color: "255,190,100", when: "night" },
        { type: "glow", at: [[1224, 840, 30], [1276, 880, 30], [1320, 940, 30], [1372, 950, 30], [1536, 950, 30]], color: "255,150,50", speed: 1.5, when: "night" },
        { type: "bats", rect: [0, 0, 1300, 500], count: 3, when: "night" },
        { type: "leaves", rect: [1700, 300, 220, 500], count: 5 },
        { type: "leaves", rect: [0, 500, 500, 400], count: 5 }] },

    { id: "thanksgiving-1", name: "Harvest table", seasons: ["thanksgiving"], weather: ["cloudy", "rain", "snow"],
      indoor: true, effects: [],
      details: [{ type: "glow", at: [[1207, 552, 50], [1257, 604, 50], [1395, 559, 50], [1477, 639, 50], [1822, 312, 40], [1855, 319, 40]], color: "255,195,120", speed: 1.3 },
        { type: "glow", at: [[1915, 720, 220]], color: "255,150,60" }] },
    { id: "thanksgiving-2", name: "Harvest barn", seasons: ["thanksgiving"], weather: ["clear"], avoid: ["rain", "storm"], effects: [],
      details: [{ type: "glow", at: [[1390, 456, 50], [1200, 624, 40], [1520, 624, 40]], color: "255,200,120", when: "night" },
        { type: "birds", rect: [0, 0, 1400, 420], count: 1, vee: true, color: "50,45,50", when: "day" },
        { type: "leaves", rect: [1000, 280, 400, 300], count: 6 }] },
    { id: "thanksgiving-3", name: "Pies on the sill", seasons: ["thanksgiving"], weather: ["cloudy", "rain"],
      indoor: true, effects: [],
      details: [{ type: "steam", at: [[900, 795], [935, 790], [1195, 775], [1235, 772]] }, { type: "steam", at: [[1705, 876]] }] },

    // Fantasy set. These are night scenes, so they stay moody all day.
    { id: "fantasy-1", name: "The tavern", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "storm", "cloudy"],
      indoor: true, effects: [],
      details: [{ type: "glow", at: [[1695, 705, 280]], color: "255,150,60" },
        { type: "glow", at: [[1072, 262, 45], [1144, 247, 45], [1245, 247, 45], [1299, 258, 45], [1560, 428, 45], [1602, 435, 45], [1449, 405, 45]], color: "255,195,120", speed: 1.3 },
        { type: "embers", rect: [1610, 560, 170, 150], count: 14 }] },
    { id: "fantasy-2", name: "Storm tower", group: "fantasy", single: true, seasons: ["spring", "summer", "fall", "halloween"], weather: ["rain", "storm"], avoid: ["clear"], effects: [],
      details: [{ type: "lightning" },
        { type: "glow", at: [[1280, 370, 35], [1380, 380, 35], [1304, 476, 35], [1430, 496, 35], [1470, 500, 35]], color: "255,200,120" },
        { type: "glow", at: [[1136, 610, 45], [988, 664, 45], [912, 790, 45], [668, 870, 45]], color: "255,190,100" },
        { type: "shimmer", rect: [500, 760, 1420, 300], count: 16, color: "200,200,255" }] },
    { id: "fantasy-3", name: "Dungeon gate", group: "fantasy", single: true, seasons: ["fall", "halloween", "thanksgiving", "winter"], weather: ["fog", "cloudy"], effects: [],
      details: [{ type: "glow", at: [[1084, 480, 90], [1532, 456, 90]], color: "255,150,60", speed: 1.5 },
        { type: "embers", rect: [1070, 440, 30, 40], count: 5 },
        { type: "embers", rect: [1518, 416, 30, 40], count: 5 },
        { type: "glow", at: [[1330, 500, 170]], color: "120,200,255", speed: 0.2 },
        { type: "mist", rect: [0, 560, 900, 440], count: 5 }] },
    { id: "fantasy-4", name: "Dwarven forge", group: "fantasy", single: true, seasons: ["winter", "christmas", "thanksgiving", "fall"], weather: ["snow", "cloudy"],
      indoor: true, effects: [],
      details: [{ type: "glow", at: [[1590, 600, 240]], color: "255,150,60" },
        { type: "glow", at: [[1050, 890, 330], [880, 620, 150]], color: "255,110,30", speed: 0.5 },
        { type: "glow", at: [[862, 345, 70], [1785, 292, 70], [1302, 397, 60], [1014, 435, 50]], color: "255,195,120", speed: 0.8 },
        { type: "smoke", at: [[1560, 330]] },
        { type: "embers", rect: [1500, 480, 200, 160], count: 14 }, { type: "embers", rect: [760, 560, 500, 420], count: 16 }] },
    { id: "fantasy-5", name: "Rune shrine", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear", "fog"], avoid: ["snow"], effects: ["runes", "fireflies"],
      details: [{ type: "glow", at: [[1320, 480, 200]], color: "120,210,255", speed: 0.2 },
        { type: "glow", at: [[1730, 800, 70]], color: "120,170,255", speed: 0.3 },
        { type: "glow", at: [[1590, 640, 50]], color: "200,140,255", speed: 0.3 },
        { type: "glow", at: [[1372, 616, 35]], color: "255,190,100" },
        { type: "shimmer", rect: [600, 880, 1320, 200], count: 14, color: "180,220,255" }] },
    { id: "fantasy-6", name: "Adventurers' camp", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear"], avoid: ["rain", "storm", "snow"], effects: ["sparkle"],
      details: [{ type: "glow", at: [[1310, 810, 200]], color: "255,150,60" },
        { type: "embers", rect: [1260, 600, 100, 200], count: 14 },
        { type: "steam", at: [[1310, 690]] },
        { type: "mist", rect: [0, 600, 800, 300], count: 4 }] },
    { id: "fantasy-7", name: "Alchemist's study", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "cloudy"],
      indoor: true, effects: ["runes"],
      details: [{ type: "glow", at: [[597, 393, 50], [873, 660, 50], [1230, 517, 50], [1192, 532, 45], [1264, 540, 45], [1767, 405, 50], [1790, 660, 50], [1725, 780, 55]], color: "255,195,120", speed: 1.3 },
        { type: "steam", at: [[682, 680]], color: "200,255,190" }, { type: "steam", at: [[855, 812]], color: "255,200,150" }] },
    { id: "fantasy-8", name: "Elven ruins", group: "fantasy", single: true, seasons: ["spring", "summer"], weather: ["clear", "cloudy"], avoid: ["snow"], effects: ["fireflies", "petals"],
      details: [{ type: "glow", at: [[1310, 256, 70], [1864, 300, 60], [1200, 490, 40]], color: "255,190,100" },
        { type: "sparkle", rect: [1260, 460, 80, 220], count: 10, color: "220,240,255" },
        { type: "mist", rect: [1100, 620, 500, 160], count: 3 }] },
    { id: "fantasy-christmas", name: "Snowed-in inn", group: "fantasy", single: true, seasons: ["christmas", "winter"], weather: ["snow", "clear"], avoid: ["rain", "storm"], ground: "snow", effects: ["snow", "sparkle"],
      details: [{ type: "smoke", at: [[1420, 250]] },
        { type: "glow", at: [[1180, 444, 50], [960, 504, 45], [1580, 460, 45], [1336, 690, 45], [924, 690, 45]], color: "255,200,120" },
        { type: "glow", at: [[756, 710, 45], [1216, 690, 40], [1630, 690, 40]], color: "255,190,100" }] },
    { id: "fantasy-halloween", name: "Haunted chapel", group: "fantasy", single: true, seasons: ["halloween"], weather: ["fog", "cloudy", "clear"], effects: ["leaves"],
      details: [{ type: "glow", at: [[1010, 330, 35], [1484, 390, 35], [832, 572, 35], [1144, 800, 35], [1612, 820, 35], [1612, 576, 35]], color: "120,230,220", speed: 0.7 },
        { type: "glow", at: [[912, 950, 60], [1612, 950, 60], [1366, 856, 40], [774, 756, 35]], color: "255,150,50", speed: 1.5 },
        { type: "glow", at: [[1612, 440, 40], [1874, 464, 40]], color: "255,190,100" },
        { type: "mist", rect: [0, 780, 1920, 300], count: 6 },
        { type: "bats", rect: [0, 0, 1200, 500], count: 3 }] },
    { id: "fantasy-spring", name: "Druid grove", group: "fantasy", single: true, seasons: ["spring"], weather: ["rain", "cloudy"], avoid: ["clear"], effects: ["runes"],
      details: [{ type: "shimmer", rect: [700, 700, 800, 300], count: 14, color: "180,220,255" },
        { type: "glow", at: [[1560, 650, 40]], color: "220,200,140", speed: 0.4 }] },
    { id: "fantasy-summer", name: "Harbor town", group: "fantasy", single: true, seasons: ["summer"], weather: ["clear"], avoid: ["storm"], effects: ["sparkle"],
      details: [{ type: "glow", at: [[1596, 130, 130]], color: "255,230,160", speed: 0.25 },
        { type: "glow", at: [[1368, 624, 45], [1490, 720, 45], [866, 636, 40], [1760, 960, 45], [1652, 596, 40]], color: "255,190,100" },
        { type: "shimmer", rect: [0, 780, 1300, 300], count: 26, color: "230,230,255" }] },
  ],
  // Rare moments: every few minutes, something small happens in the scene.
  // Minutes between moments (a random wait between the two numbers).
  momentEvery: [4, 9],

  // Each scene's moments. Unlike "details", positions here are on a 480x270
  // grid (a quarter of the screen): [x, y] is where a creature's feet are.
  //   walk:  sprite goes from -> to ("back" returns after a pause; "hop" bounces)
  //   fly:   sprite crosses the sky; perch: fades in at a spot, blinks, leaves
  //   peek:  slides out from behind something ("clip" is the visible area)
  //   eyes, wisp, streak (shooting star), jump (fish), burst (sparks), puff,
  //   fireworks, flock (bats), serpent, tentacle
  //   when:  "day" or "night" only; weather: only in these conditions
  moments: {
    "christmas-1": [
      { kind: "walk", sprite: "cat", from: [-12, 262], to: [150, 262], back: true, pause: 6, speed: 16, scale: 2 },
      { kind: "burst", at: [292, 192], times: 2, every: 1.4, n: 14, color: "#ffc060" },
    ],
    "christmas-2": [
      { kind: "perch", sprite: "cardinal", at: [452, 221], hold: 10, when: "day" },
      { kind: "walk", sprite: "squirrel", from: [-10, 236], to: [180, 230], back: true, pause: 3, hop: true, speed: 28, step: 0.12, when: "day" },
      { kind: "walk", sprite: "blackcat", from: [-12, 238], to: [200, 232], back: true, pause: 4, speed: 12, when: "night" },
    ],
    "christmas-3": [
      { kind: "walk", sprite: "deer", from: [-14, 212], to: [110, 206], back: true, pause: 8, speed: 9, step: 0.3 },
      { kind: "walk", sprite: "fox", from: [-20, 256], to: [150, 252], back: true, pause: 3, speed: 22, scale: 2 },
      { kind: "fly", sprite: "sleigh", from: [180, 44], to: [330, 8], speed: 22, clip: [202, 0, 130, 70], when: "night", weather: ["clear", "cloudy", "snow"] },
      { kind: "streak", rect: [215, 2, 90, 30], when: "night", weather: ["clear"] },
    ],
    "winter-1": [
      { kind: "walk", sprite: "fox", from: [-16, 192], to: [496, 188], speed: 18 },
      { kind: "streak", rect: [220, 5, 240, 50], when: "night", weather: ["clear"] },
    ],
    "winter-2": [
      { kind: "perch", sprite: "cardinal", at: [338, 171], hold: 10, when: "day" },
      { kind: "perch", sprite: "owl", at: [430, 108], hold: 10, when: "night" },
    ],
    "winter-3": [
      { kind: "walk", sprite: "rabbit", from: [-14, 254], to: [300, 250], hop: true, speed: 26, step: 0.35, scale: 2 },
      { kind: "perch", sprite: "cardinal", at: [186, 204], hold: 9, when: "day" },
    ],
    "spring-1": [
      { kind: "walk", sprite: "duck", from: [360, 202], to: [-10, 214], speed: 7, step: 0.6 },
      { kind: "jump", at: [150, 205], when: "day" },
    ],
    "spring-2": [
      { kind: "walk", sprite: "cat", from: [-16, 264], to: [250, 264], back: true, pause: 6, speed: 16, scale: 2 },
    ],
    "spring-3": [
      { kind: "walk", sprite: "rabbit", from: [-10, 198], to: [140, 192], back: true, pause: 5, hop: true, speed: 18, step: 0.35 },
      { kind: "jump", at: [232, 244], color: "#c8a070" },
    ],
    "summer-1": [
      { kind: "fireworks", rect: [195, 22, 50, 35], when: "night", weather: ["clear", "cloudy"] },
      { kind: "perch", sprite: "cardinal", at: [214, 157], hold: 9, when: "day" },
    ],
    "summer-2": [
      { kind: "walk", sprite: "sailboat", from: [60, 135], to: [300, 135], speed: 4, step: 99 },
      { kind: "jump", at: [140, 190], when: "day" },
      { kind: "fireworks", rect: [330, 50, 100, 40], when: "night", weather: ["clear", "cloudy"] },
    ],
    "summer-3": [
      { kind: "jump", at: [90, 188] },
      { kind: "walk", sprite: "duck", from: [-10, 168], to: [120, 172], back: true, pause: 6, speed: 6, step: 0.6, when: "day" },
    ],
    "fall-1": [
      { kind: "walk", sprite: "squirrel", from: [-14, 262], to: [110, 262], back: true, pause: 3, hop: true, speed: 36, step: 0.12, when: "day", scale: 2 },
      { kind: "walk", sprite: "raccoon", from: [-20, 264], to: [120, 264], back: true, pause: 5, speed: 14, when: "night", scale: 2 },
    ],
    "fall-2": [
      { kind: "walk", sprite: "squirrel", from: [214, 148], to: [284, 148], back: true, pause: 4, hop: true, speed: 30, step: 0.12, when: "day", scale: 2, pal: { o: "#8e8c94", w: "#ecebef" } },
      { kind: "walk", sprite: "deer", from: [-14, 205], to: [85, 208], back: true, pause: 8, speed: 9, step: 0.3, clip: [0, 0, 196, 270] },
    ],
    "fall-3": [
      { kind: "walk", sprite: "deer", from: [-14, 196], to: [115, 200], back: true, pause: 9, speed: 9, step: 0.3 },
      { kind: "walk", sprite: "rabbit", from: [-10, 232], to: [180, 228], hop: true, back: true, pause: 3, speed: 18, step: 0.35, when: "day" },
    ],
    "halloween-1": [
      { kind: "walk", sprite: "blackcat", from: [-12, 191], to: [150, 191], back: true, pause: 6, speed: 11 },
      { kind: "perch", sprite: "owl", at: [447, 110], hold: 10, when: "night" },
      { kind: "perch", sprite: "ghost", at: [318, 108], hold: 5, alpha: 0.55, when: "night" },
    ],
    "halloween-2": [
      { kind: "perch", sprite: "crow", at: [440, 158], hold: 10 },
      { kind: "walk", sprite: "rabbit", from: [-10, 175], to: [200, 172], back: true, pause: 4, hop: true, speed: 18, step: 0.35 },
    ],
    "halloween-3": [
      { kind: "walk", sprite: "blackcat", from: [-16, 264], to: [220, 264], back: true, pause: 5, speed: 16, scale: 2 },
      { kind: "walk", sprite: "raccoon", from: [450, 256], to: [270, 256], back: true, pause: 5, speed: 14, clip: [0, 0, 422, 270], when: "night", scale: 2 },
    ],
    "thanksgiving-1": [
      { kind: "walk", sprite: "cat", from: [-16, 264], to: [150, 264], back: true, pause: 6, speed: 16, scale: 2 },
      { kind: "perch", sprite: "cardinal", at: [262, 137], hold: 9, when: "day" },
    ],
    "thanksgiving-2": [
      { kind: "walk", sprite: "turkey", from: [-20, 228], to: [150, 222], back: true, pause: 6, speed: 12, step: 0.3, scale: 2 },
      { kind: "perch", sprite: "crow", at: [356, 212], hold: 9, when: "day" },
    ],
    "thanksgiving-3": [
      { kind: "peek", sprite: "catpeek", at: [184, 229], dir: "up", dist: 7, hold: 5, clip: [0, 0, 480, 229], scale: 2 },
    ],
    "fantasy-1": [
      { kind: "walk", sprite: "mouse", from: [490, 252], to: [-10, 256], speed: 30, step: 0.1, scale: 2 },
      { kind: "eyes", at: [40, 200], color: "#ffd84a" },
    ],
    "fantasy-2": [
      { kind: "tentacle", at: [425, 222] },
      { kind: "fly", sprite: "dragon", from: [-50, 60], to: [540, 22], speed: 30, step: 0.35, bob: 2, scale: 2 },
    ],
    "fantasy-3": [
      { kind: "eyes", at: [336, 128], color: "#ff5a3a", gap: 4 },
      { kind: "flock", at: [338, 140], count: 8 },
    ],
    "fantasy-4": [
      { kind: "peek", sprite: "goblin", at: [255, 178], dir: "left", dist: 12, hold: 5, clip: [200, 100, 66, 72], scale: 2 },
      { kind: "burst", at: [314, 165], times: 3, every: 0.9, n: 18 },
    ],
    "fantasy-5": [
      { kind: "wisp", from: [190, 210], to: [430, 120], speed: 10 },
      { kind: "perch", sprite: "stag", at: [400, 212], hold: 9, alpha: 0.85, glowColor: "#bfe0ff" },
    ],
    "fantasy-6": [
      { kind: "streak", rect: [215, 5, 170, 55] },
      { kind: "perch", sprite: "owl", at: [452, 62], hold: 10 },
      { kind: "eyes", at: [407, 221], color: "#ffd84a", gap: 6 },
    ],
    "fantasy-7": [
      { kind: "walk", sprite: "mouse", from: [-14, 264], to: [250, 262], back: true, pause: 2, speed: 30, step: 0.1, scale: 2 },
      { kind: "puff", at: [204, 173], colors: ["#7fe08a", "#b88aff"] },
    ],
    "fantasy-8": [
      { kind: "perch", sprite: "stag", at: [215, 206], hold: 9, alpha: 0.85, glowColor: "#bfe0ff" },
      { kind: "wisp", from: [300, 200], to: [460, 110], speed: 10, color: "#c8ffb0" },
    ],
    "fantasy-christmas": [
      { kind: "fly", sprite: "sleigh", from: [-40, 48], to: [520, 10], speed: 26 },
      { kind: "walk", sprite: "fox", from: [-20, 256], to: [150, 256], back: true, pause: 4, speed: 22, scale: 2 },
    ],
    "fantasy-halloween": [
      { kind: "fly", sprite: "ghost", from: [255, 205], to: [335, 150], speed: 8, alpha: 0.6, bob: 2, step: 0.5 },
      { kind: "perch", sprite: "crow", at: [402, 110], hold: 9 },
    ],
    "fantasy-spring": [
      { kind: "wisp", from: [170, 220], to: [380, 150], speed: 10 },
      { kind: "eyes", at: [455, 150], color: "#c8ff8a" },
    ],
    "fantasy-summer": [
      { kind: "serpent", from: [105, 152], to: [205, 156], speed: 7 },
      { kind: "streak", rect: [215, 5, 90, 35] },
    ],
  },
};
