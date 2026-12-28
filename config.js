export const STORAGE_KEYS = {
  SETTINGS: 'reelcraft_settings_v2',
  VOICE_PROFILES: 'reelcraft_voice_profiles_v2',
  HISTORY: 'reelcraft_history_v2'
};

export const DEFAULT_SETTINGS = {
  backendUrl: '',
  hfToken: '',
  firebaseConfig: '',
  simulationMode: true
};

export const ASPECT_RATIOS = [
  {
    id: '9:16',
    label: 'Reels / Shorts',
    resolution: '1080×1920',
    width: 1080,
    height: 1920,
    genWidth: 768,
    genHeight: 1344,
    cssClass: 'ratio-9-16',
    iconW: 14,
    iconH: 24,
    showReelHud: true
  },
  {
    id: '16:9',
    label: 'YouTube / Wide',
    resolution: '1920×1080',
    width: 1920,
    height: 1080,
    genWidth: 1280,
    genHeight: 720,
    cssClass: 'ratio-16-9',
    iconW: 24,
    iconH: 14,
    showReelHud: false
  },
  {
    id: '1:1',
    label: 'Square Post',
    resolution: '1080×1080',
    width: 1080,
    height: 1080,
    genWidth: 1024,
    genHeight: 1024,
    cssClass: 'ratio-1-1',
    iconW: 18,
    iconH: 18,
    showReelHud: false
  },
  {
    id: '4:5',
    label: 'IG Feed Portrait',
    resolution: '1080×1350',
    width: 1080,
    height: 1350,
    genWidth: 896,
    genHeight: 1120,
    cssClass: 'ratio-4-5',
    iconW: 16,
    iconH: 20,
    showReelHud: false
  }
];

export const INBUILT_VOICES = [
  {
    id: 'en-GB-RyanNeural',
    name: 'Ryan',
    lang: 'en',
    langBadge: 'EN-UK',
    vibe: 'Deep cinematic narrator',
    sampleText: 'Every frame tells a story when the pacing hits just right.'
  },
  {
    id: 'en-US-AndrewMultilingualNeural',
    name: 'Andrew',
    lang: 'en',
    langBadge: 'EN-US',
    vibe: 'Warm storytelling host',
    sampleText: 'Here is how you turn a single script into a synced studio video.'
  },
  {
    id: 'en-US-AriaNeural',
    name: 'Aria',
    lang: 'en',
    langBadge: 'EN-US',
    vibe: 'Crisp modern creator',
    sampleText: 'Stop scrolling for a second because this workflow changes everything.'
  },
  {
    id: 'en-IN-PrabhatNeural',
    name: 'Prabhat',
    lang: 'en',
    langBadge: 'EN-IN',
    vibe: 'Clear Indian English male',
    sampleText: 'Let us break this down into three practical steps you can use today.'
  },
  {
    id: 'en-IN-NeerjaNeural',
    name: 'Neerja',
    lang: 'en',
    langBadge: 'EN-IN',
    vibe: 'Expressive Indian English',
    sampleText: 'Your avatar, your script, and seamless lip sync in any aspect ratio.'
  },
  {
    id: 'ml-IN-MidhunNeural',
    name: 'Midhun',
    lang: 'ml',
    langBadge: 'ML',
    vibe: 'Natural Malayalam male',
    sampleText: 'നമസ്കാരം, നിങ്ങളുടെ സ്ക്രിപ്റ്റ് ഇനി മിനിറ്റുകൾക്കുള്ളിൽ റീൽസ് വീഡിയോ ആക്കി മാറ്റാം.'
  },
  {
    id: 'ml-IN-SobhanaNeural',
    name: 'Sobhana',
    lang: 'ml',
    langBadge: 'ML',
    vibe: 'Warm Malayalam female',
    sampleText: 'കൃത്യമായ ലിപ്-സിങ്കും വ്യക്തമായ ശബ്ദവും ചേർന്ന പുതിയ എഐ സ്റ്റുഡിയോ.'
  },
  {
    id: 'hi-IN-MadhurNeural',
    name: 'Madhur',
    lang: 'hi',
    langBadge: 'HI',
    vibe: 'Confident Hindi male',
    sampleText: 'अब आपकी स्क्रिप्ट और अवतार के साथ प्रोफेशनल रील्स बनाना बेहद आसान है।'
  },
  {
    id: 'hi-IN-SwaraNeural',
    name: 'Swara',
    lang: 'hi',
    langBadge: 'HI',
    vibe: 'Engaging Hindi female',
    sampleText: 'सिर्फ एक स्क्रिप्ट डालिए और हर रेशियो में वीडियो तैयार पाइए।'
  }
];

export const GENRES = [
  {
    id: 'storytelling',
    name: 'Storytelling',
    summary: 'Warm natural pacing & clean highlight captions',
    captionStyle: 'style-story',
    sampleWords: ['EVERY', 'STORY', 'MATTERS'],
    direction: {
      voice_speed: 0.98,
      exaggeration: 0.55,
      pause_ms: 350,
      bgm_mood: 'warm_ambient',
      zoom_interval_sec: 6
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  },
  {
    id: 'thriller',
    name: 'Dark / Suspense',
    summary: 'Deliberate pauses, intense tone & bold red accents',
    captionStyle: 'style-thriller',
    sampleWords: ['WAIT', 'FOR THE', 'TWIST'],
    direction: {
      voice_speed: 0.90,
      exaggeration: 0.45,
      pause_ms: 520,
      bgm_mood: 'dark_tension',
      zoom_interval_sec: 4
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`
  },
  {
    id: 'comedy',
    name: 'Sharp Comedy',
    summary: 'Snappy timing, punchy pop captions & upbeat pace',
    captionStyle: 'style-comedy',
    sampleWords: ['NO WAY', 'THAT', 'WORKED'],
    direction: {
      voice_speed: 1.08,
      exaggeration: 0.72,
      pause_ms: 210,
      bgm_mood: 'quirky_groove',
      zoom_interval_sec: 3.5
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
  },
  {
    id: 'explainer',
    name: 'Tech / Explainer',
    summary: 'Crisp high-retention delivery & structured emphasis',
    captionStyle: 'style-explainer',
    sampleWords: ['HERE IS', 'THE', 'SECRET'],
    direction: {
      voice_speed: 1.04,
      exaggeration: 0.50,
      pause_ms: 260,
      bgm_mood: 'modern_pulse',
      zoom_interval_sec: 5
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>`
  },
  {
    id: 'motivation',
    name: 'Cinematic',
    summary: 'Deep dramatic pauses & minimalist editorial captions',
    captionStyle: 'style-motivation',
    sampleWords: ['BUILD', 'IN', 'SILENCE'],
    direction: {
      voice_speed: 0.93,
      exaggeration: 0.62,
      pause_ms: 480,
      bgm_mood: 'cinematic_piano',
      zoom_interval_sec: 7
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>`
  }
];

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
}
