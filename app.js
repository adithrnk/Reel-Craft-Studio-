/* ==========================================================================
   ReelCraft Studio v2.2 — Colab GPU Frontend (Zero Dummy Code)
   Fixes: iPad audio/mp4 recording & playback, script overwrite bug,
   real Colab SadTalker + GFPGAN async rendering, real Neural TTS previews.
   ========================================================================== */
(() => {
  "use strict";

  // Purge any old cached Service Workers from v2.0/v2.1 so GitHub Pages updates immediately
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    }).catch(() => {});
  }

  const CFG = window.REELCRAFT_CONFIG;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const createDefaultState = () => ({
    projectTitle: "Avatar Video",
    ratio: "16:9",
    quality: "1080p",
    safeZone: false,
    activeView: "studio",
    activeDock: "script",
    activeSceneId: "sc_1",
    scenes: [{ id: "sc_1", title: "Main Scene", duration: 15, script: "" }],
    voiceId: "user_audio",
    rate: 1.0,
    avatarZoom: 100,
    avatarPosY: 0,
    engineId: "sadtalker_natural",
    expression: 1.0,
    skinLock: true,
    captions: false,
    grade: { exp: 100, con: 100, sat: 100 }
  });

  let state = loadState();
  let customAvatarUrl = null;
  let customAvatarFile = null;
  let cloneAudioUrl = null;
  let cloneAudioBlob = null;
  let cloneAudioFilename = "recorded_voice.m4a";
  let renderedVideoUrl = null;
  let activeBackendUrl = resolveInitialBackendUrl();
  let gpuOnline = false;

  let isPlaying = false;
  let playTimer = null;
  let currentSec = 0;
  let mediaRecorder = null;
  let recordedChunks = [];
  let audioCtx = null;
  let analyser = null;
  let waveAnimId = null;

  function resolveInitialBackendUrl() {
    const params = new URLSearchParams(window.location.search);
    const apiParam = params.get("api");
    if (apiParam && /^https?:\/\//i.test(apiParam.trim())) {
      const clean = apiParam.trim().replace(/\/+$/, "");
      localStorage.setItem(CFG.backendStorageKey, clean);
      window.history.replaceState({}, document.title, window.location.pathname);
      return clean;
    }
    const saved = localStorage.getItem(CFG.backendStorageKey) || CFG.backend.baseUrl || "";
    return saved.trim().replace(/\/+$/, "");
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CFG.storageKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const merged = {
        ...createDefaultState(),
        ...parsed,
        grade: { ...createDefaultState().grade, ...(parsed.grade || {}) }
      };
      if (!CFG.qualities[merged.quality]) merged.quality = "1080p";
      if (!CFG.ratios[merged.ratio]) merged.ratio = "16:9";
      if (!CFG.voices.some((v) => v.id === merged.voiceId)) merged.voiceId = "user_audio";
      if (!CFG.engines.some((e) => e.id === merged.engineId)) merged.engineId = "sadtalker_natural";
      if (!Array.isArray(merged.scenes) || merged.scenes.length === 0) {
        merged.scenes = createDefaultState().scenes;
      }
      return merged;
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try { localStorage.setItem(CFG.storageKey, JSON.stringify(state)); } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  // Helpers
  const getActiveScene = () => state.scenes.find((s) => s.id === state.activeSceneId) || state.scenes[0];
  const getActiveQuality = () => CFG.qualities[state.quality] || CFG.qualities["1080p"];
  const getActiveResolution = (rId = state.ratio, qId = state.quality) =>
    (CFG.ratios[rId] || CFG.ratios["16:9"]).res[CFG.qualities[qId] ? qId : "1080p"];

  const cleanText = (t) => String(t || "").replace(/\[[^\]]+\]/g, "").replace(/\s+/g, " ").trim();
  const countWords = (t) => { const c = cleanText(t); return c ? c.split(/\s+/).length : 0; };
  const estimateSeconds = (t) => {
    const w = countWords(t);
    return w === 0 ? 15 : Math.max(4, Math.round((w / 2.2) / Math.max(0.75, state.rate)));
  };

  function formatTime(sec, withTenths = false) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    const t = Math.floor((s % 1) * 10);
    return withTenths
      ? `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}.${t}`
      : `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  const totalDuration = () => state.scenes.reduce((sum, s) => sum + (Number(s.duration) || 10), 0);

  // Colab GPU Health Check
  async function checkBackendHealth(notify = false) {
    const dot = $("#gpuStatusDot");
    const stageDot = $("#stageStatusDot");
    const txt = $("#gpuStatusText");
    const modalTxt = $("#gpuModalStatusText");

    if (!activeBackendUrl) {
      gpuOnline = false;
      dot.className = "status-dot";
      stageDot.className = "status-dot";
      txt.textContent = "Link GPU";
      modalTxt.textContent = "No Colab URL set";
      updateSyncHud();
      return false;
    }

    txt.textContent = "Checking...";
    modalTxt.textContent = "Checking Colab tunnel...";
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${activeBackendUrl}${CFG.backend.healthEndpoint}`, {
        method: "GET",
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      gpuOnline = Boolean(data.ok);
      dot.className = "status-dot online";
      stageDot.className = "status-dot online";
      txt.textContent = data.gpu ? "GPU Online" : "Colab Online";
      modalTxt.textContent = data.gpu ? "Connected · NVIDIA T4 GPU Active" : "Connected · CPU Mode";
      if (notify) showToast("Colab GPU Connected!");
      updateSyncHud();
      return true;
    } catch {
      gpuOnline = false;
      dot.className = "status-dot offline";
      stageDot.className = "status-dot offline";
      txt.textContent = "GPU Offline";
      modalTxt.textContent = "Unreachable — Start Cell 2 in Colab & paste fresh URL";
      if (notify) showToast("Colab GPU unreachable. Check Colab tab.");
      updateSyncHud();
      return false;
    }
  }

  function buildPlaceholderSVG() {
    return `
      <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block;">
        <rect width="640" height="420" fill="#0B0F1A"/>
        <circle cx="320" cy="155" r="50" fill="#161D2F" stroke="#6366F1" stroke-width="2"/>
        <path d="M225 320 C240 245, 400 245, 415 320 Z" fill="#161D2F" stroke="#334155" stroke-width="2"/>
        <text x="320" y="366" text-anchor="middle" fill="#94A3B8" font-family="Inter, sans-serif" font-size="14">Open Avatar tab and upload your portrait photo</text>
      </svg>
    `;
  }

  // UI Renderers
  function renderVoices() {
    $("#voiceSelect").innerHTML = CFG.voices
      .map((v) => `<option value="${v.id}">${v.name} (${v.tone})</option>`)
      .join("");
    $("#voiceSelect").value = state.voiceId;
    updateVoiceHint();
  }

  function updateVoiceHint() {
    const isCustom = state.voiceId === "user_audio";
    $("#voiceHintText").textContent = isCustom
      ? (cloneAudioBlob
          ? `Active audio ready: ${cloneAudioFilename}. Tap Test Audio to verify.`
          : "Go to the Voice tab to record on iPad mic or upload an audio file.")
      : "Colab Neural TTS active: type Malayalam or English script below and tap Test Audio.";
  }

  function renderEngines() {
    $("#engineList").innerHTML = CFG.engines
      .map((eng) => `
        <button type="button" class="engine-card ${eng.id === state.engineId ? "active" : ""}" data-engine="${eng.id}">
          <div class="engine-head">
            <span class="engine-name">${eng.name}</span>
            <span class="engine-badge">${eng.badge}</span>
          </div>
          <span class="engine-desc">${eng.desc}</span>
        </button>
      `).join("");
    const active = CFG.engines.find((e) => e.id === state.engineId) || CFG.engines[0];
    $("#activeEngineBadge").textContent = active.name;
  }

  function renderTemplates() {
    $("#templateGrid").innerHTML = CFG.templates
      .map((tpl) => `
        <div class="tpl-card">
          <div>
            <div class="tpl-meta">${tpl.ratio} · ${tpl.quality}</div>
            <h3 class="tpl-title">${tpl.title}</h3>
            <p class="tpl-desc">${tpl.desc}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-full" data-load-tpl="${tpl.id}">Start Clean Project</button>
        </div>
      `).join("");
  }

  function renderScenes() {
    const active = getActiveScene();
    $("#sceneStrip").innerHTML = state.scenes
      .map((sc, idx) => `
        <button type="button" class="scene-card ${sc.id === active.id ? "active" : ""}" data-scene="${sc.id}">
          <div class="scene-head">
            <span>SCENE ${String(idx + 1).padStart(2, "0")}</span>
            <span>${formatTime(sc.duration)}</span>
          </div>
          <div style="font-weight:600; font-size:12px;">${sc.title || "Main Scene"}</div>
          <div class="scene-snippet">${cleanText(sc.script) || "Empty script / Using recorded voice"}</div>
        </button>
      `).join("") + `<button type="button" class="add-scene-btn" id="addSceneBtn"><span>+ Add Scene</span></button>`;

    const idx = state.scenes.findIndex((s) => s.id === active.id);
    $("#activeSceneLabel").textContent = `Scene ${idx + 1} of ${state.scenes.length}`;
    $("#sceneTitleInput").value = active.title;
    $("#scriptTextarea").value = active.script;
    updateScriptMetrics();
    updateCanvasCaption();
    updateTimecodeUI();
  }

  function updateScriptMetrics() {
    const active = getActiveScene();
    const words = countWords(active.script);
    const chars = String(active.script || "").length;
    const total = totalDuration();
    $("#scriptStatsBadge").textContent = `${words} words · ${chars} chars`;
    $("#scriptDurBadge").textContent = `Est. ${formatTime(active.duration)}`;
    $("#modalScriptMetrics").textContent = `${words} words · ${chars} chars`;
    $("#specRuntime").textContent = formatTime(total);
  }

  function updateQualityAndRatioUI() {
    const rObj = CFG.ratios[state.ratio] || CFG.ratios["16:9"];
    const qObj = getActiveQuality();
    const dim = getActiveResolution();
    const dim720 = getActiveResolution(rObj.id, "720p");
    const dim1080 = getActiveResolution(rObj.id, "1080p");

    $("#previewFrame").setAttribute("data-ratio", rObj.id);
    $("#qualityBadgeTop").textContent = qObj.short;
    $("#resolutionReadout").textContent = `${dim.width} × ${dim.height}`;
    $("#specRes").textContent = `${dim.width}×${dim.height}`;
    $("#stagePlatformLabel").textContent = `${rObj.platform}`;
    $("#safeZoneTag").textContent = `SAFE ZONE ${rObj.id}`;
    $("#mobileRatioCycleBtn").textContent = `${rObj.id} · ${qObj.short}`;
    $("#q720ResLabel").textContent = `${dim720.width}×${dim720.height} · Fast`;
    $("#q1080ResLabel").textContent = `${dim1080.width}×${dim1080.height} · Master`;

    $$("#ratioSwitcher .ratio-btn").forEach((b) => b.classList.toggle("active", b.dataset.ratio === rObj.id));
    $$("#inspectorQualityControl .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.quality === qObj.id));
    $$("#exportQualityCards .quality-option").forEach((b) => b.classList.toggle("active", b.dataset.quality === qObj.id));
    if ($("#exportModal").classList.contains("open")) refreshExportModal();
  }

  function updateCanvasMedia() {
    const imgEl = $("#previewCustomImg");
    const vidEl = $("#previewCustomVideo");
    const artEl = $("#previewStudioArt");
    const clearBtn = $("#clearCustomAvatarBtn");

    if (renderedVideoUrl) {
      vidEl.src = renderedVideoUrl;
      vidEl.load();
      vidEl.style.display = "block";
      imgEl.style.display = "none";
      artEl.style.display = "none";
      clearBtn.style.display = "inline-flex";
    } else if (customAvatarUrl) {
      imgEl.src = customAvatarUrl;
      imgEl.style.display = "block";
      vidEl.style.display = "none";
      artEl.style.display = "none";
      clearBtn.style.display = "inline-flex";
    } else {
      artEl.innerHTML = buildPlaceholderSVG();
      artEl.style.display = "block";
      imgEl.style.display = "none";
      vidEl.style.display = "none";
      clearBtn.style.display = "none";
    }
    applyCanvasTransformAndGrade();
  }

  function applyCanvasTransformAndGrade() {
    const layer = $("#previewMediaLayer");
    if (renderedVideoUrl) {
      layer.style.transform = "none";
      layer.style.filter = "none";
      return;
    }
    layer.style.transform = `scale(${state.avatarZoom / 100}) translateY(${state.avatarPosY}%)`;
    layer.style.filter = `brightness(${state.grade.exp}%) contrast(${state.grade.con}%) saturate(${state.grade.sat}%)`;
  }

  function updateCanvasCaption() {
    const overlay = $("#captionOverlay");
    const pill = $("#captionText");
    const txt = cleanText(getActiveScene().script).slice(0, 110);
    overlay.classList.toggle("hidden", !state.captions || !txt);
    pill.textContent = txt;
  }

  function updateSyncHud() {
    if (renderedVideoUrl) $("#syncHudLabel").textContent = "RENDERED MP4 READY";
    else if (gpuOnline) $("#syncHudLabel").textContent = "COLAB T4 GPU ONLINE";
    else $("#syncHudLabel").textContent = "TAP 'LINK GPU' TOP RIGHT";
    $("#previewFrame").classList.toggle("is-playing", isPlaying);
  }

  function updateTimecodeUI() {
    const total = totalDuration();
    $("#timecodeDisplay").textContent = `${formatTime(currentSec, true)} / ${formatTime(total, true)}`;
    $("#timelineScrubber").value = total > 0 ? Math.min(100, (currentSec / total) * 100) : 0;
  }

  function setView(viewName, dockName = null) {
    state.activeView = viewName;
    $("#dashboardView").classList.toggle("active", viewName === "dashboard");
    $("#studioView").classList.toggle("active", viewName === "studio");
    if (dockName) {
      state.activeDock = dockName;
      $$(".dock-panel").forEach((p) => p.classList.toggle("active", p.id === `dock-${dockName}`));
      const titles = {
        script: "Script & Voice",
        avatars: "Avatar Photo",
        voice: "Voice Recorder",
        lipsync: "Lip-Sync Engine"
      };
      $("#leftDockTitle").textContent = titles[dockName] || "Studio";
    }
    $$(".rail-btn[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName && (!btn.dataset.dock || btn.dataset.dock === state.activeDock));
    });
  }

  // Clean Playback (Never overwrites user's script!)
  function togglePlayback() {
    if (renderedVideoUrl) {
      const vid = $("#previewCustomVideo");
      if (vid.paused) vid.play().catch(() => showToast("Tap the play button directly on the video."));
      else vid.pause();
      return;
    }

    if (isPlaying) {
      isPlaying = false;
      clearInterval(playTimer);
      $("#playIcon").innerHTML = `<polygon points="6 4 20 12 6 20 6 4"/>`;
      const p = $("#cloneAudioPlayer");
      if (!p.paused) p.pause();
      updateSyncHud();
      return;
    }

    if (cloneAudioUrl) {
      const p = $("#cloneAudioPlayer");
      p.currentTime = 0;
      p.play().catch(() => showToast("Tap the audio player in Voice tab to listen."));
    } else {
      showToast("Preview plays recorded audio or rendered MP4. Use Export for lip-sync.");
    }

    isPlaying = true;
    $("#playIcon").innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    updateSyncHud();
    playTimer = setInterval(() => {
      currentSec += 0.1;
      if (currentSec >= totalDuration()) {
        currentSec = 0;
        togglePlayback();
        return;
      }
      updateTimecodeUI();
    }, 100);
  }

  // Real Voice Test (Recorded voice OR Colab Edge-TTS MP3)
  async function previewSpeech() {
    if (state.voiceId === "user_audio") {
      if (!cloneAudioUrl) {
        showToast("Record or upload your audio in the Voice tab first.");
        return;
      }
      const p = $("#cloneAudioPlayer");
      p.currentTime = 0;
      p.play().catch(() => showToast("Tap Play on the audio bar inside Voice tab."));
      return;
    }

    if (!activeBackendUrl) {
      showToast("Connect Google Colab GPU first!");
      openGpuModal();
      return;
    }

    const text = cleanText(getActiveScene().script);
    if (!text) {
      showToast("Type your Malayalam or English script first.");
      return;
    }

    const btn = $("#previewSpeechBtn");
    btn.disabled = true;
    showToast("Generating real AI voice on Colab...");
    try {
      const ratePct = `${state.rate >= 1 ? "+" : ""}${Math.round((state.rate - 1) * 100)}%`;
      const res = await fetch(`${activeBackendUrl}${CFG.backend.ttsEndpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 1200), voice: state.voiceId, rate: ratePct })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const ttsPlayer = $("#ttsAudioPlayer");
      ttsPlayer.src = url;
      ttsPlayer.style.display = "block";
      ttsPlayer.load();
      await ttsPlayer.play().catch(() => {});
      showToast("AI Voice Ready!");
    } catch (err) {
      showToast(`AI voice failed: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  // iPad / Safari Compatible Mic Recorder
  function getSupportedAudioMime() {
    const types = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
    for (const t of types) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t;
    }
    return "";
  }

  function drawIdleWave() {
    const canvas = $("#waveCanvas");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1E2436";
    for (let i = 0; i < 42; i++) {
      const h = 6 + Math.sin(i * 0.55) * 4;
      ctx.fillRect(i * (canvas.width / 42) + 2, (canvas.height - h) / 2, 3, h);
    }
  }

  async function toggleMicRecording() {
    const btn = $("#recordVoiceBtn");
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      btn.textContent = "Start Recording";
      btn.classList.remove("btn-danger");
      btn.classList.add("btn-secondary");
      $("#recStatusText").textContent = "Captured";
      cancelAnimationFrame(waveAnimId);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Microphone capture requires HTTPS.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      recordedChunks = [];
      const mime = getSupportedAudioMime();
      mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);

      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const src = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const canvas = $("#waveCanvas");
        const ctx = canvas.getContext("2d");
        const data = new Uint8Array(analyser.frequencyBinCount);
        const drawLive = () => {
          waveAnimId = requestAnimationFrame(drawLive);
          analyser.getByteFrequencyData(data);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const bw = canvas.width / data.length;
          for (let i = 0; i < data.length; i++) {
            const h = Math.max(4, (data[i] / 255) * (canvas.height - 6));
            ctx.fillStyle = "#6366F1";
            ctx.fillRect(i * bw + 1, (canvas.height - h) / 2, bw - 2, h);
          }
        };
        drawLive();
      } catch {}

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
        const finalMime = mediaRecorder.mimeType || mime || "audio/mp4";
        const ext = finalMime.includes("mp4") || finalMime.includes("aac") ? "m4a" : "webm";
        cloneAudioBlob = new Blob(recordedChunks, { type: finalMime });
        cloneAudioFilename = `recorded_voice.${ext}`;
        if (cloneAudioUrl) URL.revokeObjectURL(cloneAudioUrl);
        cloneAudioUrl = URL.createObjectURL(cloneAudioBlob);

        const player = $("#cloneAudioPlayer");
        player.src = cloneAudioUrl;
        player.style.display = "block";
        player.load();
        $("#playCloneSampleBtn").disabled = false;
        $("#audioFileLabel").textContent = `${cloneAudioFilename} (Captured)`;
        state.voiceId = "user_audio";
        $("#voiceSelect").value = "user_audio";
        updateVoiceHint();
        saveState();
        showToast("Voice captured! Tap Play to verify sound.");
      };

      mediaRecorder.start(250);
      btn.textContent = "Stop Recording";
      btn.classList.remove("btn-secondary");
      btn.classList.add("btn-danger");
      $("#recStatusText").textContent = "Recording...";
    } catch {
      showToast("Microphone permission denied.");
    }
  }

  // Export Modal & Real Async Colab Render
  function refreshExportModal() {
    const dim = getActiveResolution();
    const fullScript = state.scenes.map((s) => cleanText(s.script)).filter(Boolean).join(" ");
    $("#exportGpuState").textContent = gpuOnline ? "Colab T4 Online" : (activeBackendUrl ? "Check GPU Link" : "Not Linked");
    $("#exportAvatarState").textContent = customAvatarFile ? customAvatarFile.name : "Upload Photo First";
    $("#exportVoiceState").textContent = state.voiceId === "user_audio"
      ? (cloneAudioBlob ? cloneAudioFilename : "Record/Upload Audio")
      : (fullScript ? state.voiceId : "Script Empty");
    $("#exportSummarySpec").textContent = `${state.ratio} · ${dim.width}×${dim.height}`;
    $("#downloadMp4Btn").disabled = !renderedVideoUrl;
  }

  function triggerDownload(url, filename) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function dispatchRender() {
    const fill = $("#renderProgressFill");
    const pct = $("#renderPctText");
    const stage = $("#renderStageText");
    const renderBtn = $("#startRenderBtn");

    if (!activeBackendUrl) {
      showToast("Link your Google Colab GPU URL first.");
      $("#exportModal").classList.remove("open");
      openGpuModal();
      return;
    }
    if (!customAvatarFile) {
      showToast("Upload a portrait photo in the Avatar tab first!");
      stage.textContent = "Missing Avatar Photo — upload in Avatar tab.";
      return;
    }

    const fullScript = state.scenes.map((s) => cleanText(s.script)).filter(Boolean).join(" ");
    if (state.voiceId === "user_audio" && !cloneAudioBlob) {
      showToast("Record or upload your audio in the Voice tab first!");
      stage.textContent = "Missing Audio — record/upload in Voice tab or pick an AI Voice.";
      return;
    }
    if (state.voiceId !== "user_audio" && !fullScript) {
      showToast("Write your script in the Script tab first!");
      stage.textContent = "Missing Script — write text for the selected AI voice.";
      return;
    }

    const dim = getActiveResolution();
    const form = new FormData();
    form.append("avatar", customAvatarFile, customAvatarFile.name);
    form.append("script", fullScript);
    form.append("voice", state.voiceId);
    form.append("rate", `${state.rate >= 1 ? "+" : ""}${Math.round((state.rate - 1) * 100)}%`);
    form.append("still_mode", state.engineId === "sadtalker_still" ? "true" : "false");
    form.append("expression_scale", String(state.expression));
    form.append("enhancer", state.skinLock ? "gfpgan" : "none");
    form.append("target_width", String(dim.width));
    form.append("target_height", String(dim.height));
    if (state.voiceId === "user_audio" && cloneAudioBlob) {
      form.append("audio", cloneAudioBlob, cloneAudioFilename);
    }

    renderBtn.disabled = true;
    try {
      fill.style.width = "10%";
      pct.textContent = "10%";
      stage.textContent = "Uploading portrait & audio to Colab T4 GPU...";

      const startRes = await fetch(`${activeBackendUrl}${CFG.backend.renderEndpoint}`, {
        method: "POST",
        body: form
      });
      if (!startRes.ok) {
        const errTxt = await startRes.text();
        throw new Error(errTxt || `HTTP ${startRes.status}`);
      }
      const { job_id } = await startRes.json();

      let done = false;
      while (!done) {
        await new Promise((r) => setTimeout(r, 3000));
        const stRes = await fetch(`${activeBackendUrl}${CFG.backend.jobStatusEndpoint}/${job_id}`);
        if (!stRes.ok) throw new Error("Lost connection to Colab tunnel.");
        const st = await stRes.json();

        const pVal = Math.max(15, Math.min(99, Number(st.progress) || 25));
        fill.style.width = `${pVal}%`;
        pct.textContent = `${pVal}%`;
        stage.textContent = st.message || "Rendering lip-sync on T4 GPU...";

        if (st.status === "error") throw new Error(st.error || "GPU render failed.");
        if (st.status === "done") {
          done = true;
          stage.textContent = "Fetching final MP4 from Colab...";
          const dlRes = await fetch(`${activeBackendUrl}${CFG.backend.downloadEndpoint}/${job_id}`);
          if (!dlRes.ok) throw new Error("Could not download final MP4.");
          const vidBlob = await dlRes.blob();
          if (renderedVideoUrl) URL.revokeObjectURL(renderedVideoUrl);
          renderedVideoUrl = URL.createObjectURL(vidBlob);

          fill.style.width = "100%";
          pct.textContent = "100%";
          stage.textContent = "Done! Video loaded in Studio & ready to download.";
          $("#downloadMp4Btn").disabled = false;
          updateCanvasMedia();
          updateSyncHud();
          triggerDownload(renderedVideoUrl, `${state.projectTitle.replace(/[^a-z0-9]+/gi, "_") || "avatar"}_${state.quality}.mp4`);
          showToast("Lip-sync video rendered successfully!");
        }
      }
    } catch (err) {
      fill.style.width = "0%";
      pct.textContent = "ERR";
      stage.textContent = `Error: ${err.message}`;
      showToast("Render failed — check Colab notebook output.");
    } finally {
      renderBtn.disabled = false;
    }
  }

  function openGpuModal() {
    $("#colabUrlInput").value = activeBackendUrl || "";
    $("#gpuModal").classList.add("open");
  }

  function handleScriptChange(val, source) {
    const sc = getActiveScene();
    sc.script = val;
    sc.duration = estimateSeconds(val);
    if (source !== "dock") $("#scriptTextarea").value = val;
    if (source !== "modal") $("#fullscreenScriptTextarea").value = val;
    updateScriptMetrics();
    updateCanvasCaption();
    updateTimecodeUI();
    const card = $(`.scene-card[data-scene="${sc.id}"]`);
    if (card) {
      card.querySelector(".scene-snippet").textContent = cleanText(val) || "Empty script / Using recorded voice";
    }
    saveState();
  }

  function syncSliders() {
    $("#rateSlider").value = state.rate;
    $("#rateVal").textContent = `${state.rate.toFixed(2)}x`;
    $("#avatarZoomSlider").value = state.avatarZoom;
    $("#zoomVal").textContent = `${state.avatarZoom}%`;
    $("#avatarPosYSlider").value = state.avatarPosY;
    $("#posYVal").textContent = `${state.avatarPosY}%`;
    $("#exprSlider").value = state.expression;
    $("#exprVal").textContent = state.expression.toFixed(1);
    $("#skinLockToggle").checked = state.skinLock;
    $("#captionsToggle").checked = state.captions;
    $("#expSlider").value = state.grade.exp;
    $("#expVal").textContent = `${state.grade.exp}%`;
    $("#conSlider").value = state.grade.con;
    $("#conVal").textContent = `${state.grade.con}%`;
    $("#satSlider").value = state.grade.sat;
    $("#satVal").textContent = `${state.grade.sat}%`;
    $("#safeZoneOverlay").classList.toggle("visible", state.safeZone);
    $("#toggleSafeZoneBtn").classList.toggle("active", state.safeZone);
  }

  function bindEvents() {
    $("#projectTitleInput").value = state.projectTitle;
    $("#projectTitleInput").addEventListener("input", (e) => { state.projectTitle = e.target.value; saveState(); });

    $("#openGpuModalBtn").addEventListener("click", openGpuModal);
    $("#saveGpuUrlBtn").addEventListener("click", async () => {
      activeBackendUrl = $("#colabUrlInput").value.trim().replace(/\/+$/, "");
      localStorage.setItem(CFG.backendStorageKey, activeBackendUrl);
      const ok = await checkBackendHealth(true);
      if (ok) $("#gpuModal").classList.remove("open");
    });
    $("#clearGpuUrlBtn").addEventListener("click", () => {
      activeBackendUrl = "";
      localStorage.removeItem(CFG.backendStorageKey);
      $("#colabUrlInput").value = "";
      checkBackendHealth(false);
      showToast("Colab GPU disconnected.");
    });

    $$(".rail-btn[data-view]").forEach((btn) =>
      btn.addEventListener("click", () => setView(btn.dataset.view, btn.dataset.dock || null))
    );
    $("#brandHomeBtn").addEventListener("click", (e) => { e.preventDefault(); setView("dashboard"); });
    $("#dashResumeBtn").addEventListener("click", () => setView("studio", state.activeDock));

    $("#templateGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-load-tpl]");
      if (!btn) return;
      const tpl = CFG.templates.find((t) => t.id === btn.dataset.loadTpl);
      if (!tpl) return;
      state.projectTitle = tpl.title;
      state.ratio = tpl.ratio;
      state.quality = tpl.quality;
      state.scenes = JSON.parse(JSON.stringify(tpl.scenes));
      state.activeSceneId = state.scenes[0].id;
      $("#projectTitleInput").value = state.projectTitle;
      updateQualityAndRatioUI();
      renderScenes();
      setView("studio", "script");
      saveState();
      showToast(`Started: ${tpl.title}`);
    });

    $("#ratioSwitcher").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ratio]");
      if (!btn) return;
      state.ratio = btn.dataset.ratio;
      updateQualityAndRatioUI();
      saveState();
    });
    $("#mobileRatioCycleBtn").addEventListener("click", () => {
      const keys = Object.keys(CFG.ratios);
      state.ratio = keys[(keys.indexOf(state.ratio) + 1) % keys.length];
      updateQualityAndRatioUI();
      saveState();
    });

    const onQuality = (e) => {
      const btn = e.target.closest("[data-quality]");
      if (!btn || !CFG.qualities[btn.dataset.quality]) return;
      state.quality = btn.dataset.quality;
      updateQualityAndRatioUI();
      saveState();
    };
    $("#inspectorQualityControl").addEventListener("click", onQuality);
    $("#exportQualityCards").addEventListener("click", onQuality);

    $("#toggleSafeZoneBtn").addEventListener("click", () => {
      state.safeZone = !state.safeZone;
      $("#safeZoneOverlay").classList.toggle("visible", state.safeZone);
      $("#toggleSafeZoneBtn").classList.toggle("active", state.safeZone);
      saveState();
    });

    $("#sceneTitleInput").addEventListener("input", (e) => { getActiveScene().title = e.target.value; renderScenes(); saveState(); });
    $("#scriptTextarea").addEventListener("input", (e) => handleScriptChange(e.target.value, "dock"));
    $("#fullscreenScriptTextarea").addEventListener("input", (e) => handleScriptChange(e.target.value, "modal"));
    $("#expandScriptBtn").addEventListener("click", () => {
      $("#fullscreenScriptTextarea").value = getActiveScene().script;
      $("#scriptModal").classList.add("open");
    });

    $("#previewSpeechBtn").addEventListener("click", previewSpeech);
    $("#voiceSelect").addEventListener("change", (e) => {
      state.voiceId = e.target.value;
      updateVoiceHint();
      saveState();
    });
    $("#rateSlider").addEventListener("input", (e) => {
      state.rate = Number(e.target.value);
      $("#rateVal").textContent = `${state.rate.toFixed(2)}x`;
      saveState();
    });

    $("#avatarFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (customAvatarUrl) URL.revokeObjectURL(customAvatarUrl);
      customAvatarFile = file;
      customAvatarUrl = URL.createObjectURL(file);
      renderedVideoUrl = null;
      $("#avatarFileLabel").textContent = file.name;
      updateCanvasMedia();
      updateSyncHud();
      showToast(`Portrait ready: ${file.name}`);
    });

    $("#clearCustomAvatarBtn").addEventListener("click", () => {
      customAvatarFile = null;
      if (customAvatarUrl) URL.revokeObjectURL(customAvatarUrl);
      customAvatarUrl = null;
      renderedVideoUrl = null;
      $("#avatarFileInput").value = "";
      $("#avatarFileLabel").textContent = "Tap to upload front-facing portrait";
      updateCanvasMedia();
      updateSyncHud();
    });

    $("#avatarZoomSlider").addEventListener("input", (e) => { state.avatarZoom = Number(e.target.value); $("#zoomVal").textContent = `${state.avatarZoom}%`; applyCanvasTransformAndGrade(); saveState(); });
    $("#avatarPosYSlider").addEventListener("input", (e) => { state.avatarPosY = Number(e.target.value); $("#posYVal").textContent = `${state.avatarPosY}%`; applyCanvasTransformAndGrade(); saveState(); });

    $("#engineList").addEventListener("click", (e) => {
      const card = e.target.closest("[data-engine]");
      if (!card) return;
      state.engineId = card.dataset.engine;
      renderEngines();
      saveState();
    });
    $("#exprSlider").addEventListener("input", (e) => { state.expression = Number(e.target.value); $("#exprVal").textContent = state.expression.toFixed(1); saveState(); });
    $("#skinLockToggle").addEventListener("change", (e) => { state.skinLock = e.target.checked; saveState(); });

    $("#audioFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      cloneAudioBlob = file;
      cloneAudioFilename = file.name;
      if (cloneAudioUrl) URL.revokeObjectURL(cloneAudioUrl);
      cloneAudioUrl = URL.createObjectURL(file);
      const player = $("#cloneAudioPlayer");
      player.src = cloneAudioUrl;
      player.style.display = "block";
      player.load();
      $("#playCloneSampleBtn").disabled = false;
      $("#audioFileLabel").textContent = file.name;
      $("#recStatusText").textContent = "File Ready";
      state.voiceId = "user_audio";
      $("#voiceSelect").value = "user_audio";
      updateVoiceHint();
      saveState();
      showToast(`Audio ready: ${file.name}`);
    });

    $("#recordVoiceBtn").addEventListener("click", toggleMicRecording);
    $("#playCloneSampleBtn").addEventListener("click", () => {
      const el = $("#cloneAudioPlayer");
      if (!el.src) return;
      if (el.paused) el.play().catch(() => showToast("Tap the play control directly below."));
      else el.pause();
    });

    $("#captionsToggle").addEventListener("change", (e) => { state.captions = e.target.checked; updateCanvasCaption(); saveState(); });
    $("#expSlider").addEventListener("input", (e) => { state.grade.exp = Number(e.target.value); $("#expVal").textContent = `${state.grade.exp}%`; applyCanvasTransformAndGrade(); saveState(); });
    $("#conSlider").addEventListener("input", (e) => { state.grade.con = Number(e.target.value); $("#conVal").textContent = `${state.grade.con}%`; applyCanvasTransformAndGrade(); saveState(); });
    $("#satSlider").addEventListener("input", (e) => { state.grade.sat = Number(e.target.value); $("#satVal").textContent = `${state.grade.sat}%`; applyCanvasTransformAndGrade(); saveState(); });
    $("#resetGradeBtn").addEventListener("click", () => {
      state.grade = { exp: 100, con: 100, sat: 100 };
      state.avatarZoom = 100;
      state.avatarPosY = 0;
      syncSliders();
      applyCanvasTransformAndGrade();
      saveState();
    });

    $("#playPauseBtn").addEventListener("click", togglePlayback);
    $("#timelineScrubber").addEventListener("input", (e) => {
      currentSec = (Number(e.target.value) / 100) * totalDuration();
      updateTimecodeUI();
    });

    $("#sceneStrip").addEventListener("click", (e) => {
      if (e.target.closest("#addSceneBtn")) {
        const sc = { id: "sc_" + Date.now(), title: `Scene ${state.scenes.length + 1}`, duration: 15, script: "" };
        state.scenes.push(sc);
        state.activeSceneId = sc.id;
        renderScenes();
        saveState();
        return;
      }
      const card = e.target.closest("[data-scene]");
      if (card) { state.activeSceneId = card.dataset.scene; renderScenes(); }
    });

    $("#deleteSceneBtn").addEventListener("click", () => {
      if (state.scenes.length <= 1) return showToast("At least 1 scene is required.");
      const idx = state.scenes.findIndex((s) => s.id === state.activeSceneId);
      state.scenes.splice(idx, 1);
      state.activeSceneId = state.scenes[Math.max(0, idx - 1)].id;
      renderScenes();
      saveState();
    });

    $("#mobileTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mtab]");
      if (!btn) return;
      const tab = btn.dataset.mtab;
      $$("#mobileTabs .mobile-tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      ["#leftDock", "#rightDock", "#timelineDock"].forEach((s) => $(s).classList.remove("mobile-active"));
      if (tab === "inspector") $("#rightDock").classList.add("mobile-active");
      else if (tab === "timeline") $("#timelineDock").classList.add("mobile-active");
      else { $("#leftDock").classList.add("mobile-active"); setView("studio", tab); }
    });

    $("#openExportModalBtn").addEventListener("click", () => {
      refreshExportModal();
      $("#exportModal").classList.add("open");
    });

    $$("[data-close-modal]").forEach((btn) =>
      btn.addEventListener("click", () => $(`#${btn.dataset.closeModal}`).classList.remove("open"))
    );
    $$(".modal-backdrop").forEach((bg) =>
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); })
    );

    $("#startRenderBtn").addEventListener("click", dispatchRender);
    $("#downloadMp4Btn").addEventListener("click", () => {
      if (renderedVideoUrl) {
        triggerDownload(renderedVideoUrl, `${state.projectTitle.replace(/[^a-z0-9]+/gi, "_") || "avatar"}_${state.quality}.mp4`);
      }
    });
  }

  function init() {
    renderVoices();
    renderEngines();
    renderTemplates();
    syncSliders();
    updateQualityAndRatioUI();
    updateCanvasMedia();
    renderScenes();
    updateSyncHud();
    drawIdleWave();
    bindEvents();
    checkBackendHealth(false);
  }

  init();
})();
