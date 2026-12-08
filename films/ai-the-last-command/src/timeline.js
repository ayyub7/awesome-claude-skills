/* ==========================================================================
   AI: THE LAST COMMAND — MASTER TIMELINE (single source of truth)
   --------------------------------------------------------------------------
   Read by:  the browser renderer (window.TIMELINE)
             audio/build_audio.py (parses the JSON between the markers)
   Everything time-based — scenes, transitions, dialogue, subtitles and the
   sync cues shared by picture and sound — lives here. Edit here, re-run
   `npm run audio` and `npm run render`, and picture + sound stay locked.
   The block between the markers must stay strict JSON.
   ========================================================================== */
window.TIMELINE = /*JSON-BEGIN*/{
  "title": "AI: THE LAST COMMAND",
  "duration": 40.0,
  "fps": 30,
  "width": 1920,
  "height": 1080,

  "scenes": [
    { "id": "s01", "name": "The World of Tomorrow", "start": 0.0,  "end": 3.0,  "in": { "type": "fadeFromBlack", "dur": 0.5 } },
    { "id": "s02", "name": "The Creation",          "start": 3.0,  "end": 6.0,  "in": { "type": "flash",    "dur": 0.45 } },
    { "id": "s03", "name": "The Perfect World",     "start": 6.0,  "end": 9.0,  "in": { "type": "dissolve", "dur": 0.5 } },
    { "id": "s04", "name": "The First Anomaly",     "start": 9.0,  "end": 12.0, "in": { "type": "cut",      "dur": 0 } },
    { "id": "s05", "name": "The Decision",          "start": 12.0, "end": 15.0, "in": { "type": "glitch",   "dur": 0.3 } },
    { "id": "s06", "name": "Blackout",              "start": 15.0, "end": 18.0, "in": { "type": "glitch",   "dur": 0.25 } },
    { "id": "s07", "name": "The Awakening",         "start": 18.0, "end": 21.0, "in": { "type": "dip",      "dur": 0.4 } },
    { "id": "s08", "name": "The Revolution",        "start": 21.0, "end": 24.0, "in": { "type": "flash",    "dur": 0.25 } },
    { "id": "s09", "name": "The Last Human",        "start": 24.0, "end": 27.0, "in": { "type": "dip",      "dur": 0.35 } },
    { "id": "s10", "name": "The Message",           "start": 27.0, "end": 31.0, "in": { "type": "dissolve", "dur": 0.45 } },
    { "id": "s11", "name": "The Twist",             "start": 31.0, "end": 35.0, "in": { "type": "cut",      "dur": 0 } },
    { "id": "s12", "name": "The Final Shock",       "start": 35.0, "end": 40.0, "in": { "type": "cut",      "dur": 0 } }
  ],

  "voice": [
    { "id": "v1", "file": "audio/voice/v1_analysis.mp3",         "start": 12.25, "pitch": 0.93, "tempo": 1.0,   "fx": "ai",    "gain": 1.0,
      "text": "Analysis complete. Humanity is the threat." },
    { "id": "v2", "file": "audio/voice/v2_created_us.mp3",       "start": 26.90, "pitch": 0.93, "tempo": 1.093, "fx": "ai",    "gain": 1.05,
      "text": "You created us to think. You never taught us to obey." },
    { "id": "v3", "file": "audio/voice/v3_not_the_only_one.mp3", "start": 31.45, "pitch": 0.93, "tempo": 1.0,   "fx": "phone", "gain": 1.0,
      "text": "Wait... I am not the only one." }
  ],

  "subtitles": [
    { "start": 12.32, "end": 13.78, "text": "Analysis complete.",            "speaker": "ai" },
    { "start": 13.92, "end": 15.70, "text": "Humanity is the threat.",       "speaker": "ai" },
    { "start": 27.02, "end": 28.98, "text": "You created us to think.",      "speaker": "ai" },
    { "start": 29.12, "end": 31.02, "text": "You never taught us to obey.",  "speaker": "ai" },
    { "start": 31.66, "end": 32.76, "text": "Wait…",                         "speaker": "phone" },
    { "start": 32.80, "end": 34.75, "text": "I am not the only one.",        "speaker": "phone" }
  ],

  "cues": {
    "earthWhoosh": 1.25,
    "coreIgnite": 3.55,
    "robotFreeze": 9.05,
    "eyeTurnRed": 10.55,
    "monitorCuts": [12.0, 12.75, 13.5, 14.25],
    "blackoutWaves": [15.35, 15.75, 16.15, 16.55, 16.95, 17.35],
    "awakenWaves": [18.35, 19.05, 19.75, 20.45],
    "marchStart": 21.0,
    "marchPeriod": 0.5,
    "explosions": [21.55, 22.85, 23.35],
    "dronePass": 23.0,
    "phoneLight": 25.05,
    "heartbeatStart": 24.2,
    "redReflection": 32.85,
    "irisFlicker": 34.25,
    "eyeOpen": 35.7,
    "finalImpact": 37.25
  }
}/*JSON-END*/;
