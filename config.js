/* ==========================================================================
   ReelCraft Studio v2.2 — Colab GPU Configuration (Flat Root)
   Zero dummy voices · Auto-connects via ?api=https://xxxx.trycloudflare.com
   ========================================================================== */
window.REELCRAFT_CONFIG = {
  appName: "ReelCraft Studio",
  version: "2.2.0",
  storageKey: "reelcraft_v2_2_state",
  backendStorageKey: "reelcraft_colab_gpu_url",

  backend: {
    baseUrl: "",
    renderEndpoint: "/api/v2/render",
    jobStatusEndpoint: "/api/v2/jobs",
    downloadEndpoint: "/api/v2/download",
    ttsEndpoint: "/api/v2/tts",
    healthEndpoint: "/health"
  },

  qualities: {
    "1080p": {
      id: "1080p",
      label: "1080p Full HD",
      short: "1080p",
      badge: "GFPGAN HD",
      bitrateMbps: 8,
      audioKbps: 192
    },
    "720p": {
      id: "720p",
      label: "720p HD",
      short: "720p",
      badge: "Fast Render",
      bitrateMbps: 5,
      audioKbps: 192
    }
  },

  ratios: {
    "16:9": {
      id: "16:9",
      label: "16:9 Landscape",
      platform: "YouTube / Cinema",
      res: {
        "1080p": { width: 1920, height: 1080 },
        "720p": { width: 1280, height: 720 }
      }
    },
    "9:16": {
      id: "9:16",
      label: "9:16 Vertical",
      platform: "Reels / Shorts",
      res: {
        "1080p": { width: 1080, height: 1920 },
        "720p": { width: 720, height: 1280 }
      }
    },
    "1:1": {
      id: "1:1",
      label: "1:1 Square",
      platform: "Feed / Square",
      res: {
        "1080p": { width: 1080, height: 1080 },
        "720p": { width: 720, height: 720 }
      }
    },
    "4:5": {
      id: "4:5",
      label: "4:5 Portrait",
      platform: "Instagram Feed",
      res: {
        "1080p": { width: 1080, height: 1350 },
        "720p": { width: 720, height: 900 }
      }
    }
  },

  engines: [
    {
      id: "sadtalker_natural",
      name: "SadTalker Natural Motion",
      badge: "Colab T4",
      desc: "Natural head movement, eye blinking & accurate lip-sync from 1 portrait photo."
    },
    {
      id: "sadtalker_still",
      name: "SadTalker Still Lock",
      badge: "Locked Frame",
      desc: "Minimal head drift with sharp lip-sync — ideal for tight framing & full-body shots."
    }
  ],

  voiceEngines: [
    { id: "direct_audio", name: "Recorded / Uploaded Audio (Best for Malayalam)", sampleMin: "Direct lip-sync" },
    { id: "edge-tts", name: "Microsoft Neural TTS (Free on Colab)", sampleMin: "Malayalam & English AI" }
  ],

  // 100% Real Working Voices — Zero Dummy Profiles
  voices: [
    { id: "user_audio", name: "My Recorded / Uploaded Voice", lang: "custom", tone: "Original Audio" },
    { id: "ml-IN-MidhunNeural", name: "Midhun — Malayalam Male", lang: "ml-IN", tone: "Neural AI" },
    { id: "ml-IN-SobhanaNeural", name: "Sobhana — Malayalam Female", lang: "ml-IN", tone: "Neural AI" },
    { id: "en-IN-PrabhatNeural", name: "Prabhat — Indian English Male", lang: "en-IN", tone: "Neural AI" },
    { id: "en-IN-NeerjaNeural", name: "Neerja — Indian English Female", lang: "en-IN", tone: "Neural AI" },
    { id: "en-US-AndrewNeural", name: "Andrew — US Storyteller", lang: "en-US", tone: "Cinematic" },
    { id: "en-GB-RyanNeural", name: "Ryan — UK Documentary", lang: "en-GB", tone: "Calm" }
  ],

  templates: [
    {
      id: "tpl_clean_169",
      title: "16:9 Clean Avatar Video",
      ratio: "16:9",
      quality: "1080p",
      desc: "Blank single-scene workspace ready for your Malayalam or English narration.",
      scenes: [{ id: "sc_1", title: "Main Scene", duration: 15, script: "" }]
    },
    {
      id: "tpl_clean_916",
      title: "9:16 Vertical Reel / Short",
      ratio: "9:16",
      quality: "1080p",
      desc: "Vertical framing calibrated for Instagram Reels & YouTube Shorts.",
      scenes: [{ id: "sc_1", title: "Reel Scene", duration: 15, script: "" }]
    }
  ]
};
