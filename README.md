# ReelCraft v2 Studio (Flat-Root Build)

Zero subfolders. Unzip and upload all files straight into your GitHub repository root for instant GitHub Pages deployment.

## Files Included (All Flat at Root)
- `index.html` — Main studio workspace shell
- `styles.css` — Dark studio UI/UX stylesheet (Desktop, iPad, iPhone responsive)
- `config.js` — Aspect ratios, avatars, voices, lip-sync engines & templates
- `app.js` — Interactive studio logic, voice preview, mic recorder, custom avatar upload, timeline playback & backend dispatcher
- `logo.svg` — Minimal geometric ReelCraft v2 wordmark
- `favicon.svg` — Minimal geometric browser icon

## Deploy to GitHub Pages
1. Unzip `reelcraft-v2-root.zip`.
2. Open your GitHub repository -> **Add file** -> **Upload files**.
3. Select all files inside and click **Commit changes** (no folders needed).
4. Go to **Settings** -> **Pages** -> Branch: `main` (`/root`) -> **Save**.

## Connecting a Python / GPU Backend
Click **Backend** in the top bar and paste your FastAPI / Colab Cloudflare Tunnel / RunPod URL. ReelCraft sends the full structured render JSON payload to `/api/v2/render` and checks `/health`.
