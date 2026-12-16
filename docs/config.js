// Settings for the TV home screen. Edit freely.
// Location is NOT stored here. The TV app passes it in, and a preview link
// can add ?city=YourCity to the URL.
window.TV_CONFIG = {
  // Minutes without a button press before the idle screen takes over.
  idleMinutes: 5,

  // How often the background scene changes, in minutes.
  sceneRotateMinutes: 180,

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

  // Share of scene changes that pull from the fantasy set.
  fantasyShare: 0.25,

  // Every scene and when it fits. A scene only shows once its image is in
  // docs/art and listed in art/manifest.json.
  //   seasons: when it can appear ("all" for any time of year)
  //   weather: conditions that make it 4x as likely
  //            (clear, cloudy, rain, storm, snow, fog)
  //   avoid:   conditions that rule it out
  //   single:  one image instead of a day/night pair
  //   indoor:  no rain drawn over it when it rains outside
  //   effects: animations, replacing the season's own
  scenes: [
    { id: "christmas-1", seasons: ["christmas"], weather: ["snow", "cloudy"], indoor: true, effects: ["sparkle"] },
    { id: "christmas-2", seasons: ["christmas"], weather: ["snow", "cloudy"] },
    { id: "christmas-3", seasons: ["christmas"], weather: ["clear"] },

    { id: "winter-1", seasons: ["winter"], weather: ["clear", "cloudy"], avoid: ["rain", "storm"] },
    { id: "winter-2", seasons: ["winter", "christmas"], weather: ["snow"], indoor: true, effects: ["snow"] },
    { id: "winter-3", seasons: ["winter"], weather: ["snow", "fog"] },

    { id: "spring-1", seasons: ["spring"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "spring-2", seasons: ["spring", "summer"], weather: ["rain", "storm", "cloudy"], indoor: true, effects: ["rain"] },
    { id: "spring-3", seasons: ["spring"], weather: ["clear", "cloudy"] },

    { id: "summer-1", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "summer-2", seasons: ["summer"], weather: ["clear"], avoid: ["rain", "storm", "fog"] },
    { id: "summer-3", seasons: ["summer"], weather: ["clear", "cloudy"] },

    { id: "fall-1", seasons: ["fall", "halloween"], weather: ["clear", "cloudy"] },
    { id: "fall-2", seasons: ["fall", "thanksgiving"], weather: ["rain", "cloudy"], indoor: true },
    { id: "fall-3", seasons: ["fall"], weather: ["clear"], avoid: ["rain", "storm"] },

    { id: "halloween-1", seasons: ["halloween"], weather: ["clear", "fog"] },
    { id: "halloween-2", seasons: ["halloween"], weather: ["clear", "cloudy"] },
    { id: "halloween-3", seasons: ["halloween"], weather: ["cloudy", "rain", "fog"] },

    { id: "thanksgiving-1", seasons: ["thanksgiving"], weather: ["cloudy", "rain", "snow"], indoor: true },
    { id: "thanksgiving-2", seasons: ["thanksgiving"], weather: ["clear"], avoid: ["rain", "storm"] },
    { id: "thanksgiving-3", seasons: ["thanksgiving"], weather: ["cloudy", "rain"], indoor: true },

    // Fantasy set
    { id: "fantasy-1", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "storm", "cloudy"], indoor: true, effects: ["embers"] },
    { id: "fantasy-2", group: "fantasy", single: true, seasons: ["spring", "summer", "fall", "halloween"], weather: ["rain", "storm"], effects: ["rain"] },
    { id: "fantasy-3", group: "fantasy", single: true, seasons: ["fall", "halloween", "thanksgiving", "winter"], weather: ["fog", "cloudy"], effects: ["embers"] },
    { id: "fantasy-4", group: "fantasy", single: true, seasons: ["winter", "christmas", "thanksgiving", "fall"], weather: ["snow", "cloudy"], indoor: true, effects: ["embers"] },
    { id: "fantasy-5", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear", "fog"], avoid: ["snow"], effects: ["runes", "fireflies"] },
    { id: "fantasy-6", group: "fantasy", single: true, seasons: ["spring", "summer", "fall"], weather: ["clear"], avoid: ["rain", "storm", "snow"], effects: ["embers", "sparkle"] },
    { id: "fantasy-7", group: "fantasy", single: true, seasons: ["all"], weather: ["rain", "snow", "cloudy"], indoor: true, effects: ["runes"] },
    { id: "fantasy-8", group: "fantasy", single: true, seasons: ["spring", "summer"], weather: ["clear", "cloudy"], avoid: ["snow"], effects: ["fireflies", "petals"] },
    { id: "fantasy-christmas", group: "fantasy", single: true, seasons: ["christmas", "winter"], weather: ["snow", "clear"], effects: ["snow", "sparkle"] },
    { id: "fantasy-halloween", group: "fantasy", single: true, seasons: ["halloween"], weather: ["fog", "cloudy", "clear"], effects: ["runes", "leaves"] },
    { id: "fantasy-spring", group: "fantasy", single: true, seasons: ["spring"], weather: ["rain", "cloudy"], effects: ["runes", "rain"] },
    { id: "fantasy-summer", group: "fantasy", single: true, seasons: ["summer"], weather: ["clear"], avoid: ["storm"], effects: ["sparkle", "fireflies"] },
  ],
};
