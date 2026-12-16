// Settings for the TV home screen. Edit freely.
// Location is NOT stored here. The TV app passes it in, and a preview link
// can add ?city=YourCity to the URL.
window.TV_CONFIG = {
  // Minutes without a button press before the idle screen takes over.
  idleMinutes: 5,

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
  //   room:    little animations placed on the picture (1920x1080 spots):
  //            steam/smoke from a cup, glow for fire or candles, dust in sunbeams.
  //   effects: animations, replacing the season's own
  scenes: [
    { id: "christmas-1", name: "Living room by the fire", seasons: ["christmas"], weather: ["snow", "cloudy"], ground: "snow",
      indoor: true, effects: [],
      room: [{ type: "steam", at: [[660, 752]] }, { type: "glow", at: [[1185, 700, 240]], color: "255,150,60" },
        { type: "sparkle", rect: [1480, 200, 360, 640], count: 16, color: "255,220,150" }] },
    { id: "christmas-2", name: "Brownstones and the L", seasons: ["christmas"], weather: ["snow", "cloudy"], ground: "snow" },
    { id: "christmas-3", name: "Cabin in the pines", seasons: ["christmas"], weather: ["clear"], ground: "snow" },

    { id: "winter-1", name: "Frozen lakefront", seasons: ["winter"], weather: ["clear", "cloudy"], avoid: ["rain", "storm"], ground: "snow" },
    { id: "winter-2", name: "Window seat", seasons: ["winter", "christmas"], weather: ["snow"], ground: "snow",
      indoor: true, effects: [],
      room: [{ type: "steam", at: [[1395, 806]] }, { type: "glow", at: [[723, 222, 170]], color: "255,190,100", speed: 0.4 }] },
    { id: "winter-3", name: "Conservatory in the snow", seasons: ["winter"], weather: ["snow", "fog"], ground: "snow" },

    { id: "spring-1", name: "Riverwalk in bloom", seasons: ["spring"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "spring-2", name: "Sunroom in the rain", seasons: ["spring", "summer"], weather: ["rain", "storm", "cloudy"],
      indoor: true, effects: [],
      room: [{ type: "steam", at: [[1392, 732]] }, { type: "glow", at: [[1452, 712, 100]], color: "255,190,100", speed: 0.6 },
        { type: "dust", rect: [620, 160, 1100, 560] }] },
    { id: "spring-3", name: "Cottage by the creek", seasons: ["spring"], weather: ["clear", "cloudy"] },

    { id: "summer-1", name: "Rooftop by the ballpark", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "summer-2", name: "Lakefront beach", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm", "fog"] },
    { id: "summer-3", name: "Lake cabin", seasons: ["summer"], weather: ["clear", "cloudy"] },

    { id: "fall-1", name: "Bungalow street", seasons: ["fall", "halloween"], weather: ["clear", "cloudy"] },
    { id: "fall-2", name: "Porch over the hills", seasons: ["fall", "thanksgiving"], weather: ["rain", "cloudy"],
      windows: [[0, 90, 640, 920], [640, 330, 1120, 430]],
      room: [{ type: "steam", at: [[1755, 732]] }, { type: "glow", at: [[1728, 308, 150]], color: "255,190,100", speed: 0.5 }] },
    { id: "fall-3", name: "Apple orchard", seasons: ["fall"], weather: ["clear"], avoid: ["rain", "storm"] },

    { id: "halloween-1", name: "Victorian house", seasons: ["halloween"], weather: ["clear", "fog"] },
    { id: "halloween-2", name: "Pumpkin patch", seasons: ["halloween"], weather: ["clear", "cloudy"] },
    { id: "halloween-3", name: "Brick two-flats", seasons: ["halloween"], weather: ["cloudy", "rain", "fog"] },

    { id: "thanksgiving-1", name: "Harvest table", seasons: ["thanksgiving"], weather: ["cloudy", "rain", "snow"],
      indoor: true, effects: [],
      room: [{ type: "glow", at: [[1207, 552, 50], [1257, 604, 50], [1395, 559, 50], [1477, 639, 50], [1822, 312, 40], [1855, 319, 40]], color: "255,195,120", speed: 1.3 },
        { type: "glow", at: [[1915, 720, 220]], color: "255,150,60" }] },
    { id: "thanksgiving-2", name: "Harvest barn", seasons: ["thanksgiving"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "thanksgiving-3", name: "Pies on the sill", seasons: ["thanksgiving"], weather: ["cloudy", "rain"],
      indoor: true, effects: [],
      room: [{ type: "steam", at: [[900, 795], [935, 790], [1195, 775], [1235, 772]] }, { type: "steam", at: [[1705, 876]] }] },

    // Fantasy set. These are night scenes, so they stay moody all day.
    { id: "fantasy-1", name: "The tavern", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "storm", "cloudy"],
      indoor: true, effects: [],
      room: [{ type: "glow", at: [[1695, 705, 280]], color: "255,150,60" },
        { type: "glow", at: [[1072, 262, 45], [1144, 247, 45], [1245, 247, 45], [1299, 258, 45], [1560, 428, 45], [1602, 435, 45], [1449, 405, 45]], color: "255,195,120", speed: 1.3 },
        { type: "embers", rect: [1610, 560, 170, 150], count: 14 }] },
    { id: "fantasy-2", name: "Storm tower", group: "fantasy", single: true, seasons: ["spring", "summer", "fall", "halloween"], weather: ["rain", "storm"], effects: [] },
    { id: "fantasy-3", name: "Dungeon gate", group: "fantasy", single: true, seasons: ["fall", "halloween", "thanksgiving", "winter"], weather: ["fog", "cloudy"], effects: ["embers"] },
    { id: "fantasy-4", name: "Dwarven forge", group: "fantasy", single: true, seasons: ["winter", "christmas", "thanksgiving", "fall"], weather: ["snow", "cloudy"],
      indoor: true, effects: [],
      room: [{ type: "glow", at: [[1590, 600, 240]], color: "255,150,60" },
        { type: "glow", at: [[1050, 890, 330], [880, 620, 150]], color: "255,110,30", speed: 0.5 },
        { type: "glow", at: [[862, 345, 70], [1785, 292, 70], [1302, 397, 60], [1014, 435, 50]], color: "255,195,120", speed: 0.8 },
        { type: "smoke", at: [[1560, 330]] },
        { type: "embers", rect: [1500, 480, 200, 160], count: 14 }, { type: "embers", rect: [760, 560, 500, 420], count: 16 }] },
    { id: "fantasy-5", name: "Rune shrine", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear", "fog"], avoid: ["snow"], effects: ["runes", "fireflies"] },
    { id: "fantasy-6", name: "Adventurers' camp", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear"], avoid: ["rain", "storm", "snow"], effects: ["embers", "sparkle"] },
    { id: "fantasy-7", name: "Alchemist's study", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "cloudy"],
      indoor: true, effects: ["runes"],
      room: [{ type: "glow", at: [[597, 393, 50], [873, 660, 50], [1230, 517, 50], [1192, 532, 45], [1264, 540, 45], [1767, 405, 50], [1790, 660, 50], [1725, 780, 55]], color: "255,195,120", speed: 1.3 },
        { type: "steam", at: [[682, 680]], color: "200,255,190" }, { type: "steam", at: [[855, 812]], color: "255,200,150" }] },
    { id: "fantasy-8", name: "Elven ruins", group: "fantasy", single: true, seasons: ["spring", "summer"], weather: ["clear", "cloudy"], avoid: ["snow"], effects: ["fireflies", "petals"] },
    { id: "fantasy-christmas", name: "Snowed-in inn", group: "fantasy", single: true, seasons: ["christmas", "winter"], weather: ["snow", "clear"], ground: "snow", effects: ["snow", "sparkle"] },
    { id: "fantasy-halloween", name: "Haunted chapel", group: "fantasy", single: true, seasons: ["halloween"], weather: ["fog", "cloudy", "clear"], effects: ["runes", "leaves"] },
    { id: "fantasy-spring", name: "Druid grove", group: "fantasy", single: true, seasons: ["spring"], weather: ["rain", "cloudy"], effects: ["runes"] },
    { id: "fantasy-summer", name: "Harbor town", group: "fantasy", single: true, seasons: ["summer"], weather: ["clear"], avoid: ["storm"], effects: ["sparkle", "fireflies"] },
  ],
};
