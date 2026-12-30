/* ==========================================================================
   ReelCraft v2 Studio — Flat Root Configuration
   Developer-managed internal backend & studio presets (Zero end-user API setup)
   ========================================================================== */
window.REELCRAFT_CONFIG = {
  appName: "ReelCraft Studio",
  version: "2.1.0",
  storageKey: "reelcraft_v2_1_state",

  // Internal Backend Pipeline (Configured by developer — invisible to end users)
  // Set `baseUrl` here once your GPU/FastAPI/Cloudflare backend is live.
  backend: {
    baseUrl: "https://reel-craft-studio.onrender.com",
    renderEndpoint: "/api/v2/render",
    jobStatusEndpoint: "/api/v2/jobs",
    voiceCloneEndpoint: "/api/v2/voice-clone",
    healthEndpoint: "/health",
    chunkWordsTarget: 140 // Auto-chunks long 2–10+ min scripts cleanly for GPU lip-sync
  },

  // Strict HD Quality Floor: Minimum 720p HD, Default & Max 1080p Full HD
  qualities: {
    "1080p": {
      id: "1080p",
      label: "1080p Full HD",
      short: "1080p",
      badge: "Standard · Max",
      shortEdge: 1080,
      bitrateMbps: 10,
      audioKbps: 192,
      codec: "H.264 High@L4.2"
    },
    "720p": {
      id: "720p",
      label: "720p HD",
      short: "720p",
      badge: "Min Floor · Fast",
      shortEdge: 720,
      bitrateMbps: 5.5,
      audioKbps: 192,
      codec: "H.264 High@L4.0"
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
      platform: "Feed / LinkedIn",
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
    { id: "infinitetalk", name: "InfiniteTalk HD", badge: "Best Motion", desc: "Full head, torso & natural hand gesture sync up to 10+ min" },
    { id: "latentsync", name: "LatentSync 1.6", badge: "Sharp Lips", desc: "Frame-accurate phoneme alignment for close-up framing" },
    { id: "liveportrait", name: "LivePortrait v2", badge: "Expressive", desc: "Micro-expressions, natural blinking & subtle gaze control" }
  ],

  voiceEngines: [
    { id: "f5-tts", name: "F5-TTS Zero-Shot", sampleMin: "10–15s clean audio" },
    { id: "fish-speech", name: "Fish Speech 1.5", sampleMin: "15–30s natural tone" },
    { id: "xtts-v2", name: "Coqui XTTS-v2", sampleMin: "15–60s multilingual" }
  ],

  voices: [
    { id: "v_arjun", name: "Arjun — Storyteller", lang: "en-IN", tone: "Warm, grounded", rate: 0.96, pitch: 0.95 },
    { id: "v_maya", name: "Maya — Editorial", lang: "en-US", tone: "Crisp, studio", rate: 1.0, pitch: 1.04 },
    { id: "v_dev", name: "Dev — Malayalam Deep", lang: "ml-IN", tone: "Calm, narrative", rate: 0.94, pitch: 0.92 },
    { id: "v_clara", name: "Clara — Documentary", lang: "en-GB", tone: "Measured, cinematic", rate: 0.95, pitch: 1.0 },
    { id: "v_custom", name: "Cloned Voice Profile", lang: "en-US", tone: "User reference sample", rate: 1.0, pitch: 1.0 }
  ],

  avatars: [
    {
      id: "av_studio_01",
      name: "Kieran — Dark Desk",
      role: "Creator / Tech Host",
      framing: "Medium Shot",
      palette: ["#1E293B", "#0F172A", "#6366F1"],
      skinTone: "#D8A482",
      shirt: "#1E2433"
    },
    {
      id: "av_studio_02",
      name: "Elena — Warm Keylight",
      role: "Documentary / Explainer",
      framing: "Close-Up",
      palette: ["#27202E", "#12101A", "#A855F7"],
      skinTone: "#E4B89B",
      shirt: "#2B2D42"
    },
    {
      id: "av_studio_03",
      name: "Rohan — Minimal Slate",
      role: "Story Mode / Podcast",
      framing: "Medium Close",
      palette: ["#15222E", "#0B1219", "#10B981"],
      skinTone: "#B9805C",
      shirt: "#161B26"
    },
    {
      id: "av_studio_04",
      name: "Nadia — Daylight Loft",
      role: "Brand Strategist",
      framing: "Medium Shot",
      palette: ["#24262E", "#13151B", "#38BDF8"],
      skinTone: "#C99372",
      shirt: "#272A36"
    }
  ],

  templates: [
    {
      id: "tpl_story_169",
      title: "16:9 Long-Form Story Essay",
      ratio: "16:9",
      quality: "1080p",
      duration: "01:40",
      desc: "Built for 2 to 10+ minute YouTube stories with unlimited narration, natural pacing, and 1080p Full HD master output.",
      scenes: [
        {
          id: "sc_1",
          title: "Cold Open Hook",
          duration: 18,
          script: "[natural] Most people think cinema begins with a camera. [pause 0.5s] It doesn't. It begins in the exact second a silence holds too long."
        },
        {
          id: "sc_2",
          title: "Core Narrative",
          duration: 45,
          script: "[warm] When you frame a story around rhythm instead of noise, every cut earns its place. [emphasis] Keep the skin tones real, keep the lighting motivated, and let the delivery breathe across long scenes without artificial word caps."
        },
        {
          id: "sc_3",
          title: "Closing Resolution",
          duration: 37,
          script: "[calm] That is the difference between a generated clip and a scene someone actually remembers. [pause 0.5s] Let's break down the exact workflow step by step."
        }
      ]
    },
    {
      id: "tpl_reel_916",
      title: "9:16 High-Retention Reel",
      ratio: "9:16",
      quality: "1080p",
      duration: "00:52",
      desc: "Vertical 1080×1920 safe-zone layout calibrated for Instagram Reels & YouTube Shorts UI overlays.",
      scenes: [
        {
          id: "sc_1",
          title: "3-Second Pattern Interrupt",
          duration: 12,
          script: "[emphasis] Stop exporting flat talking-head clips that look like generic templates. [pause 0.3s]"
        },
        {
          id: "sc_2",
          title: "Visual Proof",
          duration: 24,
          script: "[natural] Lock your facial lighting, trim lip-sync offset to zero milliseconds, and frame inside the vertical safe zone."
        },
        {
          id: "sc_3",
          title: "Payoff",
          duration: 16,
          script: "[warm] Same script. Twice the watch time. Full 1080p clarity."
        }
      ]
    },
    {
      id: "tpl_doc_long",
      title: "16:9 5-Min Documentary Explainer",
      ratio: "16:9",
      quality: "1080p",
      duration: "03:00+",
      desc: "Structured multi-act talking-head template ready for long scripts (5–10+ mins) with automatic render chunking.",
      scenes: [
        {
          id: "sc_1",
          title: "Act I — Premise",
          duration: 30,
          script: "[natural] Every major breakthrough in independent filmmaking started with removing one bottleneck. Today, that bottleneck is studio production time."
        },
        {
          id: "sc_2",
          title: "Act II — Deep Dive",
          duration: 60,
          script: "[warm] Write as deeply as the story demands—three minutes, five minutes, or ten minutes straight. ReelCraft automatically splits long narrations into seamless lip-sync segments while preserving consistent lighting, skin tone, and vocal cadence from the first frame to the final fade."
        },
        {
          id: "sc_3",
          title: "Act III — Takeaway",
          duration: 30,
          script: "[calm] Export clean 1080p Full HD masters ready for YouTube or client delivery without compression artifacts."
        }
      ]
    }
  ],

  emotionTags: [
    "[natural]",
    "[warm]",
    "[emphasis]",
    "[pause 0.5s]",
    "[pause 1.0s]",
    "[whisper]",
    "[calm]"
  ]
};
