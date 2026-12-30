# ReelCraft Studio v2.2 — Colab GPU Edition

Complete fixed replacement package for GitHub Pages + Free Google Colab T4 GPU backend.

## Files Included
- `index.html`, `styles.css`, `config.js`, `app.js`, `manifest.json`, `icon.svg`, `sw.js` — Upload these to the root of your GitHub Pages repository (replace old files; you can delete unused `main.py`, `requirements.txt`, `firebase-service.js`, `recorder.js`).
- `reelcraft_colab_backend.ipynb` — Upload this directly to Google Colab (`https://colab.research.google.com/`).

## Quick Setup
1. Replace the files in your GitHub repository with the frontend files from this ZIP.
2. Open Google Colab -> **Upload notebook** -> select `reelcraft_colab_backend.ipynb`.
3. Select **Runtime -> Change runtime type -> T4 GPU**.
4. Run **Cell 1** (installs SadTalker, GFPGAN, Edge-TTS, Cloudflared).
5. In **Cell 2**, replace `GITHUB_SITE_URL` with your GitHub Pages URL and run it.
6. Tap the printed `?api=https://....trycloudflare.com` link — your website opens with **GPU Online** (green dot).
