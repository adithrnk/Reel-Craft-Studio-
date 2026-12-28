# ReelCraft Studio — v2 (Auto-Director Agent UI)

Upgraded v2 frontend built for **GitHub Pages**, iPad, and iPhone.

## What Is New in v2
- **Auto-Director Agent Mode (Default On):** Hides technical engine complexity behind an expandable Advanced drawer; the agent auto-selects avatar motion, lip-sync engine, pacing, captions, and BGM.
- **9 Inbuilt Studio Voices (English, Malayalam & Hindi):** Built-in voice cards with language filters and instant voice preview buttons (mapped to `edge-tts` neural voices on the backend).
- **3–4 Second Instant Voice Cloning:** Optimized upload + iPhone/iPad microphone recorder with live 3-second readiness indicator so a 3–4s clip can speak your entire script.
- **All Aspect Ratios (`9:16`, `16:9`, `1:1`, `4:5`):** Live framing stage, ratio-matched AI avatar generation, and full export dimensions passed to the backend.

## Deploy to GitHub Pages
1. Unzip `reelcraft-studio-v2.zip` in the iPad **Files** app.
2. Upload all files and folders (`css/`, `js/`, `assets/`, plus root files) into your Public GitHub repository.
3. Enable **Settings → Pages → Branch: `main` → Save**.
4. Next step: deploy the Hugging Face Docker Backend (`app.py` + `Dockerfile`) and paste its URL into the Settings modal.
