/* ReelCraft v2 Studio — Flat Root Configuration */
window.REELCRAFT_CONFIG = {
  appName: "ReelCraft Studio",
  version: "2.0.0",
  storageKey: "reelcraft_v2_state",
  defaultBackend: {
    baseUrl: "",
    apiKey: "",
    renderEndpoint: "/api/v2/render",
    voiceCloneEndpoint: "/api/v2/voice-clone",
    healthEndpoint: "/health"
  },
  ratios: {
    "16:9": {
      id: "16:9",
      label: "16:9 Landscape",
      short: "16:9",
      platform: "YouTube / Cinema",
      width: 1920,
      height: 1080,
      cssRatio: "16 / 9"
    },
    "9:16": {
      id: "9:16",
      label: "9:16 Vertical",
      short: "9:16",
      platform: "Reels / Shorts",
      width: 1080,
      height: 1920,
      cssRatio: "9 / 16"
    },
    "1:1": {
      id: "1:1",
      label: "1:1 Square",
      short: "1:1",
      platform: "Feed / LinkedIn",
      width: 1080,
      height: 1080,
      cssRatio: "1 / 1"
    },
    "4:5": {
      id: "4:5",
      label: "4:5 Portrait",
      short: "4:5",
      platform: "Instagram Feed",
      width: 1080,
      height: 1350,
      cssRatio: "4 / 5"
    }
  },
  engines: [
    { id: "infinitetalk", name: "InfiniteTalk HD", badge: "Best Motion", desc: "Full head, torso & natural hand gesture sync" },
    { id: "latentsync", name: "LatentSync 1.6", badge: "Sharp Lips", desc: "Frame-accurate phoneme alignment for close-ups" },
    { id: "liveportrait", name: "LivePortrait v2", badge: "Expressive", desc: "Micro-expressions, natural blinking & gaze control" },
    { id: "heygen-api", name: "HeyGen API Bridge", badge: "Cloud", desc: "Route jobs via external HeyGen / custom API key" }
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
      title: "16:9 Talking-Head Story",
      ratio: "16:9",
      duration: "01:35",
      desc: "Natural pacing, warm keylight framing, and subtitle timing built for 1–2 min YouTube essays.",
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
          duration: 42,
          script: "[warm] When you frame a story around rhythm instead of noise, every cut earns its place. [emphasis] Keep the skin tones real, keep the lighting motivated, and let the delivery breathe."
        },
        {
          id: "sc_3",
          title: "Closing Resolution",
          duration: 35,
          script: "[calm] That is the difference between a generated clip and a scene someone actually remembers. [pause 0.5s] Let's break down the exact workflow."
        }
      ]
    },
    {
      id: "tpl_reel_916",
      title: "9:16 High-Retention Reel",
      ratio: "9:16",
      duration: "00:52",
      desc: "Vertical safe-zone layout calibrated for Instagram Reels & YouTube Shorts UI chrome.",
      scenes: [
        {
          id: "sc_1",
          title: "3-Second Pattern Interrupt",
          duration: 12,
          script: "[emphasis] Stop exporting flat talking-head clips that look like 2023 templates. [pause 0.3s]"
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
          script: "[warm] Same script. Twice the watch time. Zero wasted motion."
        }
      ]
    },
    {
      id: "tpl_brand_11",
      title: "1:1 Product & Brand Brief",
      ratio: "1:1",
      duration: "01:10",
      desc: "Clean square studio format for LinkedIn launches, pitch explainers, and creator updates.",
      scenes: [
        {
          id: "sc_1",
          title: "Problem Statement",
          duration: 22,
          script: "[natural] Creative teams lose hours rebuilding assets across four aspect ratios every single week."
        },
        {
          id: "sc_2",
          title: "Studio Demo",
          duration: 30,
          script: "[warm] With a unified voice clone and precision lip-sync pipeline, one master script adapts cleanly across every feed."
        },
        {
          id: "sc_3",
          title: "Call to Action",
          duration: 18,
          script: "[emphasis] Connect your rendering endpoint and ship studio-ready cuts directly from the browser."
        }
      ]
    }
  ],
  emotionTags: [
    "[natural]",
    "[warm]",
    "[emphasis]",
    "[pause 0.5s]",
    "[whisper]",
    "[calm]"
  ]
};
