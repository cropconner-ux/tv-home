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
  //            Weather and outdoor effects only show inside these.
  //            An empty list means no weather at all (underground).
  //   effects: animations, replacing the season's own
  scenes: [
    { id: "christmas-1", name: "Living room by the fire", seasons: ["christmas"], weather: ["snow", "cloudy"], ground: "snow",
      windows: [[150, 110, 650, 560]], effects: ["snow"] },
    { id: "christmas-2", name: "Brownstones and the L", seasons: ["christmas"], weather: ["snow", "cloudy"], ground: "snow" },
    { id: "christmas-3", name: "Cabin in the pines", seasons: ["christmas"], weather: ["clear"], ground: "snow" },

    { id: "winter-1", name: "Frozen lakefront", seasons: ["winter"], weather: ["clear", "cloudy"], avoid: ["rain", "storm"], ground: "snow" },
    { id: "winter-2", name: "Window seat", seasons: ["winter", "christmas"], weather: ["snow"], ground: "snow",
      windows: [[0, 60, 120, 680], [1125, 95, 700, 615]], effects: ["snow"] },
    { id: "winter-3", name: "Conservatory in the snow", seasons: ["winter"], weather: ["snow", "fog"], ground: "snow" },

    { id: "spring-1", name: "Riverwalk in bloom", seasons: ["spring"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "spring-2", name: "Sunroom in the rain", seasons: ["spring", "summer"], weather: ["rain", "storm", "cloudy"],
      windows: [[0, 135, 455, 455], [640, 0, 1280, 650]], effects: [] },
    { id: "spring-3", name: "Cottage by the creek", seasons: ["spring"], weather: ["clear", "cloudy"] },

    { id: "summer-1", name: "Rooftop by the ballpark", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "summer-2", name: "Lakefront beach", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm", "fog"] },
    { id: "summer-3", name: "Lake cabin", seasons: ["summer"], weather: ["clear", "cloudy"] },

    { id: "fall-1", name: "Bungalow street", seasons: ["fall", "halloween"], weather: ["clear", "cloudy"] },
    { id: "fall-2", name: "Porch over the hills", seasons: ["fall", "thanksgiving"], weather: ["rain", "cloudy"],
      windows: [[0, 90, 640, 920], [640, 330, 1120, 430]] },
    { id: "fall-3", name: "Apple orchard", seasons: ["fall"], weather: ["clear"], avoid: ["rain", "storm"] },

    { id: "halloween-1", name: "Victorian house", seasons: ["halloween"], weather: ["clear", "fog"] },
    { id: "halloween-2", name: "Pumpkin patch", seasons: ["halloween"], weather: ["clear", "cloudy"] },
    { id: "halloween-3", name: "Brick two-flats", seasons: ["halloween"], weather: ["cloudy", "rain", "fog"] },

    { id: "thanksgiving-1", name: "Harvest table", seasons: ["thanksgiving"], weather: ["cloudy", "rain", "snow"],
      windows: [[905, 125, 560, 475]] },
    { id: "thanksgiving-2", name: "Harvest barn", seasons: ["thanksgiving"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "thanksgiving-3", name: "Pies on the sill", seasons: ["thanksgiving"], weather: ["cloudy", "rain"],
      windows: [[700, 0, 760, 780]] },

    // Fantasy set. These are night scenes, so they stay moody all day.
    { id: "fantasy-1", name: "The tavern", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "storm", "cloudy"],
      windows: [[1030, 330, 360, 215]], effects: ["embers"] },
    { id: "fantasy-2", name: "Storm tower", group: "fantasy", single: true, seasons: ["spring", "summer", "fall", "halloween"], weather: ["rain", "storm"], effects: [] },
    { id: "fantasy-3", name: "Dungeon gate", group: "fantasy", single: true, seasons: ["fall", "halloween", "thanksgiving", "winter"], weather: ["fog", "cloudy"], effects: ["embers"] },
    { id: "fantasy-4", name: "Dwarven forge", group: "fantasy", single: true, seasons: ["winter", "christmas", "thanksgiving", "fall"], weather: ["snow", "cloudy"],
      windows: [], effects: ["embers"] },
    { id: "fantasy-5", name: "Rune shrine", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear", "fog"], avoid: ["snow"], effects: ["runes", "fireflies"] },
    { id: "fantasy-6", name: "Adventurers' camp", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear"], avoid: ["rain", "storm", "snow"], effects: ["embers", "sparkle"] },
    { id: "fantasy-7", name: "Alchemist's study", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "cloudy"],
      windows: [[1340, 215, 290, 295, "o"]], effects: ["runes"] },
    { id: "fantasy-8", name: "Elven ruins", group: "fantasy", single: true, seasons: ["spring", "summer"], weather: ["clear", "cloudy"], avoid: ["snow"], effects: ["fireflies", "petals"] },
    { id: "fantasy-christmas", name: "Snowed-in inn", group: "fantasy", single: true, seasons: ["christmas", "winter"], weather: ["snow", "clear"], ground: "snow", effects: ["snow", "sparkle"] },
    { id: "fantasy-halloween", name: "Haunted chapel", group: "fantasy", single: true, seasons: ["halloween"], weather: ["fog", "cloudy", "clear"], effects: ["runes", "leaves"] },
    { id: "fantasy-spring", name: "Druid grove", group: "fantasy", single: true, seasons: ["spring"], weather: ["rain", "cloudy"], effects: ["runes"] },
    { id: "fantasy-summer", name: "Harbor town", group: "fantasy", single: true, seasons: ["summer"], weather: ["clear"], avoid: ["storm"], effects: ["sparkle", "fireflies"] },
  ],
};
