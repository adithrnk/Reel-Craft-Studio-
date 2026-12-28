# ReelCraft v2.1 Studio (Flat-Root Build)

Zero subfolders, zero external image dependencies. Unzip and replace all files directly in your GitHub repository root.

## What's New in v2.1
- **Original Inline SVG Brand Mark & Favicon:** Embedded directly inside `index.html`—no external logo image files that can break or misalign.
- **Zero User-Facing Backend Buttons:** Removed the Backend button and API modal completely. Backend integration lives privately inside `config.js` (`backend.baseUrl`) so end users never have to configure servers.
- **Unlimited Long-Form Script Engine:** Zero character or word caps. Includes a distraction-free **Expand** fullscreen editor and automatic sentence-boundary render chunking for 2, 5, and 10+ minute videos.
- **Strict HD Video Export Quality (720p Min · 1080p Max):** Default 1080p Full HD master output with 720p HD minimum floor across all ratios (`16:9`, `9:16`, `1:1`, `4:5`), live bitrate & file-size estimation.

## Flat Root Files (5 files)
- `index.html`
- `styles.css`
- `config.js`
- `app.js`
- `README.md`

## Replace in GitHub Pages
1. Delete old `logo.svg` and `favicon.svg` from your repo root (no longer needed).
2. Unzip `reelcraft-v2-root-v2.zip` and upload all 5 files straight into the repository root (`Commit changes`).
3. Hard refresh your live GitHub Pages URL.
