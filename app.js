/* ==========================================================================
   ReelCraft v2 Studio — Core Interactive Application (Flat Root)
   ========================================================================== */
(() => {
  "use strict";

  const CFG = window.REELCRAFT_CONFIG;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Default studio state
  const createDefaultState = () => ({
    projectTitle: "Untitled Avatar Reel",
    ratio: "16:9",
    safeZone: false,
    activeView: "studio",
    activeDock: "script",
    activeSceneId: "sc_1",
    scenes: JSON.parse(JSON.stringify(CFG.templates[0].scenes)),
    voiceId: CFG.voices[0].id,
    rate: 0.96,
    pitch: 0.95,
    avatarId: CFG.avatars[0].id,
    avatarZoom: 100,
    avatarPosY: 0,
    syncMode: "precision",
    engineId: CFG.engines[0].id,
    expression: 72,
    motion: 58,
    offsetMs: 0,
    skinLock: true,
    voiceEngineId: CFG.voiceEngines[0].id,
    stability: 78,
    denoise: true,
    captions: true,
    captionStyle: "glass",
    captionPos: "bottom",
    grade: { exp: 100, con: 104, sat: 100 },
    backend: { ...CFG.defaultBackend }
  });

  let state = loadState();
  let customAvatarUrl = null;
  let customAvatarType = null; // "image" | "video"
  let cloneAudioUrl = null;
  let isPlaying = false;
  let playTimer = null;
  let currentSec = 0;
  let mediaRecorder = null;
  let recordedChunks = [];
  let audioCtx = null;
  let analyser = null;
  let waveAnimId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(CFG.storageKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return { ...createDefaultState(), ...parsed, grade: { ...createDefaultState().grade, ...(parsed.grade || {}) }, backend: { ...CFG.defaultBackend, ...(parsed.backend || {}) } };
    } catch {
      return createDefaultState();
    }
  }

  function saveState(label = "Saved") {
    try {
      localStorage.setItem(CFG.storageKey, JSON.stringify(state));
      $("#saveStateText").textContent = label;
    } catch {
      // Ignore quota issues
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Helpers
  const getActiveScene = () => state.scenes.find((s) => s.id === state.activeSceneId) || state.scenes[0];

  function estimateSeconds(text) {
    const clean = text.replace(/\[[^\]]+\]/g, "").trim();
    if (!clean) return 4;
    const words = clean.split(/\s+/).length;
    return Math.max(4, Math.round((words / 2.45) / state.rate));
  }

  function formatTime(sec, withTenths = false) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const tenths = Math.floor((sec % 1) * 10);
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return withTenths ? `${mm}:${ss}.${tenths}` : `${mm}:${ss}`;
  }

  function totalDuration() {
    return state.scenes.reduce((sum, s) => sum + (Number(s.duration) || 5), 0);
  }

  function stripTags(text) {
    return text.replace(/\[[^\]]+\]/g, "").replace(/\s+/g, " ").trim();
  }

  // Stylized clean architectural studio avatar SVG (shown when no custom photo/video uploaded)
  function buildStudioAvatarSVG(av) {
    const [c1, c2, accent] = av.palette;
    return `
      <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block;">
        <defs>
          <radialGradient id="bg_${av.id}" cx="50%" cy="32%" r="72%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c2}"/>
          </radialGradient>
          <radialGradient id="rim_${av.id}" cx="75%" cy="22%" r="48%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="640" height="420" fill="url(#bg_${av.id})"/>
        <rect width="640" height="420" fill="url(#rim_${av.id})"/>
        <!-- Subtle studio light panel -->
        <rect x="46" y="42" width="110" height="220" rx="10" fill="#FFFFFF" fill-opacity="0.03" stroke="#FFFFFF" stroke-opacity="0.06"/>
        <rect x="492" y="64" width="96" height="190" rx="10" fill="${accent}" fill-opacity="0.06" stroke="${accent}" stroke-opacity="0.16"/>
        <!-- Shoulders & Jacket -->
        <path d="M170 420 C180 326, 232 292, 320 292 C408 292, 460 326, 470 420 Z" fill="${av.shirt}"/>
        <path d="M286 294 L320 356 L354 294 Z" fill="#0B0E14" fill-opacity="0.55"/>
        <!-- Neck -->
        <rect x="294" y="246" width="52" height="58" rx="22" fill="${av.skinTone}" filter="brightness(0.92)"/>
        <!-- Head -->
        <ellipse cx="320" cy="186" rx="58" ry="72" fill="${av.skinTone}"/>
        <!-- Hair silhouette -->
        <path d="M261 174 C260 116, 290 102, 322 104 C358 106, 381 124, 379 176 C370 144, 348 134, 318 134 C290 134, 272 146, 261 174 Z" fill="#151822"/>
        <!-- Minimal studio facial landmarks -->
        <ellipse cx="298" cy="184" rx="4.5" ry="3.5" fill="#141821"/>
        <ellipse cx="342" cy="184" rx="4.5" ry="3.5" fill="#141821"/>
        <path d="M304 222 Q320 230 336 222" stroke="#5A372C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <!-- Studio key badge -->
        <rect x="20" y="382" width="170" height="22" rx="6" fill="#080A0F" fill-opacity="0.65"/>
        <text x="32" y="397" fill="#CBD5E1" font-family="JetBrains Mono, monospace" font-size="10">${av.name} · ${av.framing}</text>
      </svg>
    `;
  }

  // =========================================================================
  // Render UI Sections
  // =========================================================================
  function renderEmotionTags() {
    const bar = $("#emotionTagBar");
    bar.innerHTML = CFG.emotionTags
      .map((tag) => `<button type="button" class="tag-chip" data-tag="${tag}">${tag}</button>`)
      .join("");
  }

  function renderVoices() {
    const sel = $("#voiceSelect");
    sel.innerHTML = CFG.voices
      .map((v) => `<option value="${v.id}">${v.name} (${v.tone})</option>`)
      .join("");
    sel.value = state.voiceId;

    const vEng = $("#voiceEngineSelect");
    vEng.innerHTML = CFG.voiceEngines
      .map((e) => `<option value="${e.id}">${e.name} — ${e.sampleMin}</option>`)
      .join("");
    vEng.value = state.voiceEngineId;
  }

  function renderAvatars() {
    const grid = $("#avatarGrid");
    grid.innerHTML = CFG.avatars
      .map((av) => {
        const active = av.id === state.avatarId && !customAvatarUrl ? "active" : "";
        return `
          <button type="button" class="avatar-card ${active}" data-avatar="${av.id}">
            <div class="avatar-thumb">${buildStudioAvatarSVG(av)}</div>
            <div class="avatar-name">${av.name}</div>
            <div class="avatar-role">${av.role}</div>
          </button>
        `;
      })
      .join("");
  }

  function renderEngines() {
    const list = $("#engineList");
    list.innerHTML = CFG.engines
      .map((eng) => `
        <button type="button" class="engine-card ${eng.id === state.engineId ? "active" : ""}" data-engine="${eng.id}">
          <div class="engine-head">
            <span class="engine-name">${eng.name}</span>
            <span class="engine-badge">${eng.badge}</span>
          </div>
          <span class="engine-desc">${eng.desc}</span>
        </button>
      `)
      .join("");

    const active = CFG.engines.find((e) => e.id === state.engineId) || CFG.engines[0];
    $("#activeEngineBadge").textContent = active.name;
  }

  function renderTemplates() {
    const grid = $("#templateGrid");
    grid.innerHTML = CFG.templates
      .map((tpl) => `
        <div class="tpl-card">
          <div>
            <div class="tpl-meta">
              <span>${tpl.ratio}</span>
              <span>·</span>
              <span>${tpl.duration}</span>
              <span>·</span>
              <span>${tpl.scenes.length} Scenes</span>
            </div>
            <h3 class="tpl-title">${tpl.title}</h3>
            <p class="tpl-desc">${tpl.desc}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-full" data-load-tpl="${tpl.id}">Load Blueprint into Studio</button>
        </div>
      `)
      .join("");
  }

  function renderScenes() {
    const strip = $("#sceneStrip");
    const active = getActiveScene();

    strip.innerHTML = state.scenes
      .map((sc, idx) => `
        <button type="button" class="scene-card ${sc.id === active.id ? "active" : ""}" data-scene="${sc.id}">
          <div class="scene-head">
            <span class="scene-index">SCENE ${String(idx + 1).padStart(2, "0")}</span>
            <span class="scene-dur">${formatTime(sc.duration)}</span>
          </div>
          <div style="font-weight:600; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${sc.title || "Untitled Scene"}</div>
          <div class="scene-snippet">${stripTags(sc.script) || "Empty script..."}</div>
        </button>
      `)
      .join("") + `
      <button type="button" class="add-scene-btn" id="addSceneBtn">
        <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>Add Scene</span>
      </button>
    `;

    // Sync active scene form inputs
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
    const words = stripTags(active.script) ? stripTags(active.script).split(/\s+/).length : 0;
    const total = totalDuration();
    $("#scriptStatsBadge").textContent = `${words}w · ${formatTime(active.duration)}`;
    $("#specRuntime").textContent = formatTime(total);
  }

  function updateCanvasMedia() {
    const imgEl = $("#previewCustomImg");
    const vidEl = $("#previewCustomVideo");
    const artEl = $("#previewStudioArt");
    const clearBtn = $("#clearCustomAvatarBtn");

    if (customAvatarUrl && customAvatarType === "image") {
      imgEl.src = customAvatarUrl;
      imgEl.style.display = "block";
      vidEl.style.display = "none";
      artEl.style.display = "none";
      clearBtn.style.display = "inline-flex";
    } else if (customAvatarUrl && customAvatarType === "video") {
      vidEl.src = customAvatarUrl;
      vidEl.style.display = "block";
      vidEl.play().catch(() => {});
      imgEl.style.display = "none";
      artEl.style.display = "none";
      clearBtn.style.display = "inline-flex";
    } else {
      const av = CFG.avatars.find((a) => a.id === state.avatarId) || CFG.avatars[0];
      artEl.innerHTML = buildStudioAvatarSVG(av);
      artEl.style.display = "block";
      imgEl.style.display = "none";
      vidEl.style.display = "none";
      clearBtn.style.display = "none";
    }
    applyCanvasTransformAndGrade();
  }

  function applyCanvasTransformAndGrade() {
    const layer = $("#previewMediaLayer");
    const scale = state.avatarZoom / 100;
    const y = state.avatarPosY;
    layer.style.transform = `scale(${scale}) translateY(${y}%)`;
    layer.style.filter = `brightness(${state.grade.exp}%) contrast(${state.grade.con}%) saturate(${state.grade.sat}%)`;
  }

  function updateRatioUI() {
    const r = CFG.ratios[state.ratio] || CFG.ratios["16:9"];
    $("#previewFrame").setAttribute("data-ratio", r.id);
    $("#resolutionReadout").textContent = `${r.width} × ${r.height}`;
    $("#specRes").textContent = `${r.width}×${r.height}`;
    $("#stagePlatformLabel").textContent = r.platform;
    $("#safeZoneTag").textContent = `SAFE ZONE ${r.id}`;
    $("#mobileRatioCycleBtn").textContent = `Ratio: ${r.id}`;

    $$("#ratioSwitcher .ratio-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ratio === r.id);
    });
  }

  function updateCanvasCaption() {
    const overlay = $("#captionOverlay");
    const pill = $("#captionText");
    const active = getActiveScene();
    const clean = stripTags(active.script);
    const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
    const previewLine = sentences[0] || "Write your scene narration to preview live captions.";

    overlay.classList.toggle("hidden", !state.captions);
    overlay.classList.remove("pos-top", "pos-middle", "pos-bottom");
    overlay.classList.add(`pos-${state.captionPos}`);

    pill.className = "caption-pill";
    if (state.captionStyle === "bold") pill.classList.add("style-bold");
    if (state.captionStyle === "minimal") pill.classList.add("style-minimal");
    pill.textContent = previewLine;
  }

  function updateSyncHud() {
    const sign = state.offsetMs > 0 ? "+" : "";
    const modeLabel = state.syncMode === "precision" ? "PRECISION" : "DRAFT";
    $("#syncHudLabel").textContent = `${modeLabel} · ${sign}${state.offsetMs}ms`;
    $("#previewFrame").classList.toggle("is-playing", isPlaying);
  }

  function updateTimecodeUI() {
    const total = totalDuration();
    $("#timecodeDisplay").textContent = `${formatTime(currentSec, true)} / ${formatTime(total, true)}`;
    const pct = total > 0 ? Math.min(100, (currentSec / total) * 100) : 0;
    $("#timelineScrubber").value = pct;
  }

  function updateBackendDot() {
    const connected = Boolean(state.backend.baseUrl && state.backend.baseUrl.trim());
    $("#backendDot").classList.toggle("offline", !connected);
  }

  // Switch active view & dock
  function setView(viewName, dockName = null) {
    state.activeView = viewName;
    $("#dashboardView").classList.toggle("active", viewName === "dashboard");
    $("#studioView").classList.toggle("active", viewName === "studio");

    if (dockName) {
      state.activeDock = dockName;
      $$(".dock-panel").forEach((p) => p.classList.toggle("active", p.id === `dock-${dockName}`));
      const titles = {
        script: "Script & Delivery",
        avatars: "Avatar Studio",
        lipsync: "Lip-Sync Engine",
        voice: "Voice Cloning Lab"
      };
      $("#leftDockTitle").textContent = titles[dockName] || "Studio";
    }

    $$(".rail-btn[data-view]").forEach((btn) => {
      const matchView = btn.dataset.view === viewName;
      const matchDock = !btn.dataset.dock || btn.dataset.dock === state.activeDock;
      btn.classList.toggle("active", matchView && matchDock);
    });
  }

  // =========================================================================
  // Timeline Playback Engine (Live Scene & Subtitle Sync)
  // =========================================================================
  function togglePlayback() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function startPlayback() {
    const total = totalDuration();
    if (currentSec >= total) currentSec = 0;
    isPlaying = true;
    $("#playIcon").innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    updateSyncHud();

    // Play uploaded clone audio if present
    const audioEl = $("#cloneAudioPlayer");
    if (cloneAudioUrl && audioEl.src) {
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
    }

    playTimer = setInterval(() => {
      currentSec += 0.1;
      const tot = totalDuration();
      if (currentSec >= tot) {
        currentSec = 0;
        stopPlayback();
        return;
      }
      syncSceneToPlayhead();
      updateTimecodeUI();
    }, 100);
  }

  function stopPlayback() {
    isPlaying = false;
    clearInterval(playTimer);
    $("#playIcon").innerHTML = `<polygon points="6 4 20 12 6 20 6 4"/>`;
    const audioEl = $("#cloneAudioPlayer");
    if (!audioEl.paused) audioEl.pause();
    updateSyncHud();
  }

  function syncSceneToPlayhead() {
    let acc = 0;
    for (const sc of state.scenes) {
      const start = acc;
      const end = acc + sc.duration;
      if (currentSec >= start && currentSec < end) {
        if (state.activeSceneId !== sc.id) {
          state.activeSceneId = sc.id;
          renderScenes();
        }
        // Kinetic sentence stepping inside scene
        const clean = stripTags(sc.script);
        const parts = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
        if (parts.length > 0) {
          const progress = (currentSec - start) / Math.max(1, sc.duration);
          const lineIdx = Math.min(parts.length - 1, Math.floor(progress * parts.length));
          $("#captionText").textContent = parts[lineIdx];
        }
        break;
      }
      acc = end;
    }
  }

  // =========================================================================
  // Web Speech API Instant Narration Preview
  // =========================================================================
  function previewSpeech() {
    if (!("speechSynthesis" in window)) {
      showToast("Browser speech preview unavailable on this device.");
      return;
    }
    window.speechSynthesis.cancel();
    const text = stripTags(getActiveScene().script);
    if (!text) return showToast("Add narration text first.");

    const utter = new SpeechSynthesisUtterance(text);
    const voiceMeta = CFG.voices.find((v) => v.id === state.voiceId);
    if (voiceMeta) utter.lang = voiceMeta.lang;
    utter.rate = state.rate;
    utter.pitch = state.pitch;
    utter.onstart = () => {
      $("#previewFrame").classList.add("is-playing");
      showToast("Playing voice preview...");
    };
    utter.onend = () => {
      if (!isPlaying) $("#previewFrame").classList.remove("is-playing");
    };
    window.speechSynthesis.speak(utter);
  }

  // =========================================================================
  // Live Mic Voice Clone Recorder + Canvas Waveform Visualizer
  // =========================================================================
  function drawIdleWave() {
    const canvas = $("#waveCanvas");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1E2436";
    const bars = 42;
    const gap = canvas.width / bars;
    for (let i = 0; i < bars; i++) {
      const h = 6 + Math.sin(i * 0.55) * 4 + (i % 3 === 0 ? 5 : 0);
      ctx.fillRect(i * gap + 2, (canvas.height - h) / 2, gap - 3, h);
    }
  }

  async function toggleMicRecording() {
    const btn = $("#recordVoiceBtn");
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      btn.textContent = "Start Mic Capture";
      btn.classList.remove("btn-danger");
      btn.classList.add("btn-secondary");
      $("#recStatusText").textContent = "Captured";
      cancelAnimationFrame(waveAnimId);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Microphone requires HTTPS or localhost.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);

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

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunks, { type: "audio/webm" });
        cloneAudioUrl = URL.createObjectURL(blob);
        $("#cloneAudioPlayer").src = cloneAudioUrl;
        $("#playCloneSampleBtn").disabled = false;
        $("#audioFileLabel").textContent = "Mic sample captured (ready)";
        showToast("Voice reference sample saved.");
      };

      mediaRecorder.start();
      btn.textContent = "Stop Recording";
      btn.classList.remove("btn-secondary");
      btn.classList.add("btn-danger");
      $("#recStatusText").textContent = "Recording...";
    } catch {
      showToast("Mic permission denied.");
    }
  }

  // =========================================================================
  // Export Job Payload & Backend Dispatch
  // =========================================================================
  function buildRenderPayload() {
    const r = CFG.ratios[state.ratio];
    return {
      studio: CFG.appName,
      version: CFG.version,
      projectTitle: state.projectTitle,
      output: {
        aspectRatio: r.id,
        width: r.width,
        height: r.height,
        fps: 30,
        format: "mp4"
      },
      avatar: {
        presetId: customAvatarUrl ? "custom_upload" : state.avatarId,
        zoom: state.avatarZoom,
        verticalOffset: state.avatarPosY,
        naturalSkinLock: state.skinLock
      },
      lipsync: {
        engine: state.engineId,
        mode: state.syncMode,
        expressionIntensity: state.expression,
        headMotion: state.motion,
        audioOffsetMs: state.offsetMs
      },
      voice: {
        profileId: state.voiceId,
        cloningEngine: state.voiceEngineId,
        speakingRate: state.rate,
        pitch: state.pitch,
        stability: state.stability,
        denoise: state.denoise,
        hasReferenceAudio: Boolean(cloneAudioUrl)
      },
      captions: {
        enabled: state.captions,
        style: state.captionStyle,
        position: state.captionPos
      },
      colorGrade: state.grade,
      scenes: state.scenes
    };
  }

  async function dispatchRender() {
    const payload = buildRenderPayload();
    const fill = $("#renderProgressFill");
    const pct = $("#renderPctText");
    const stage = $("#renderStageText");

    if (state.backend.baseUrl && state.backend.baseUrl.trim()) {
      stage.textContent = "Dispatching job to configured GPU backend...";
      fill.style.width = "35%";
      pct.textContent = "35%";
      try {
        const url = state.backend.baseUrl.replace(/\/+$/, "") + CFG.defaultBackend.renderEndpoint;
        const headers = { "Content-Type": "application/json" };
        if (state.backend.apiKey) headers["Authorization"] = `Bearer ${state.backend.apiKey}`;
        const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        fill.style.width = "100%";
        pct.textContent = "100%";
        stage.textContent = "Render job accepted by backend.";
        showToast("Render job queued on backend.");
      } catch (err) {
        fill.style.width = "0%";
        pct.textContent = "ERR";
        stage.textContent = `Backend unreachable (${err.message}). Download JSON package instead.`;
      }
      return;
    }

    // Simulated local studio preflight when running purely static on GitHub Pages
    const steps = [
      [25, "Validating scene timings & delivery tags..."],
      [55, "Packaging voice clone & lip-sync parameters..."],
      [85, "Locking aspect-ratio framing & subtitle track..."],
      [100, "Job package ready — connect GPU backend or download JSON."]
    ];
    for (const [p, text] of steps) {
      fill.style.width = `${p}%`;
      pct.textContent = `${p}%`;
      stage.textContent = text;
      await new Promise((r) => setTimeout(r, 380));
    }
    showToast("Studio job package verified.");
  }

  function downloadPayloadJson() {
    const payload = buildRenderPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${state.projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "reelcraft"}-job.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("Downloaded ReelCraft job JSON.");
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function bindEvents() {
    // Project Title
    $("#projectTitleInput").value = state.projectTitle;
    $("#projectTitleInput").addEventListener("input", (e) => {
      state.projectTitle = e.target.value;
      saveState();
    });

    // Rail Navigation
    $$(".rail-btn[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.view, btn.dataset.dock || null));
    });
    $("#brandHomeBtn").addEventListener("click", (e) => {
      e.preventDefault();
      setView("dashboard");
    });
    $("#dashResumeBtn").addEventListener("click", () => setView("studio", state.activeDock));

    // Templates Loader
    $("#templateGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-load-tpl]");
      if (!btn) return;
      const tpl = CFG.templates.find((t) => t.id === btn.dataset.loadTpl);
      if (!tpl) return;
      stopPlayback();
      state.projectTitle = tpl.title;
      state.ratio = tpl.ratio;
      state.scenes = JSON.parse(JSON.stringify(tpl.scenes));
      state.activeSceneId = state.scenes[0].id;
      currentSec = 0;
      $("#projectTitleInput").value = state.projectTitle;
      updateRatioUI();
      renderScenes();
      setView("studio", "script");
      saveState();
      showToast(`Loaded "${tpl.title}"`);
    });

    // Ratio Switcher (Desktop + Mobile cycle button)
    $("#ratioSwitcher").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ratio]");
      if (!btn) return;
      state.ratio = btn.dataset.ratio;
      updateRatioUI();
      saveState();
    });
    $("#mobileRatioCycleBtn").addEventListener("click", () => {
      const keys = Object.keys(CFG.ratios);
      const next = keys[(keys.indexOf(state.ratio) + 1) % keys.length];
      state.ratio = next;
      updateRatioUI();
      saveState();
    });

    // Safe Zone Guides Toggle
    $("#toggleSafeZoneBtn").addEventListener("click", () => {
      state.safeZone = !state.safeZone;
      $("#safeZoneOverlay").classList.toggle("visible", state.safeZone);
      $("#toggleSafeZoneBtn").classList.toggle("active", state.safeZone);
      saveState();
    });

    // Script Inputs & Tags
    $("#sceneTitleInput").addEventListener("input", (e) => {
      const sc = getActiveScene();
      sc.title = e.target.value;
      renderScenes();
      saveState();
    });
    $("#scriptTextarea").addEventListener("input", (e) => {
      const sc = getActiveScene();
      sc.script = e.target.value;
      sc.duration = estimateSeconds(sc.script);
      updateScriptMetrics();
      updateCanvasCaption();
      updateTimecodeUI();
      // Update active card snippet cleanly without losing textarea focus
      const card = $(`.scene-card[data-scene="${sc.id}"]`);
      if (card) {
        card.querySelector(".scene-dur").textContent = formatTime(sc.duration);
        card.querySelector(".scene-snippet").textContent = stripTags(sc.script) || "Empty script...";
      }
      saveState();
    });

    $("#emotionTagBar").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-tag]");
      if (!chip) return;
      const ta = $("#scriptTextarea");
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const tag = chip.dataset.tag + " ";
      ta.value = ta.value.slice(0, start) + tag + ta.value.slice(end);
      ta.focus();
      ta.setSelectionRange(start + tag.length, start + tag.length);
      ta.dispatchEvent(new Event("input"));
    });

    $("#previewSpeechBtn").addEventListener("click", previewSpeech);

    // Voice Controls
    $("#voiceSelect").addEventListener("change", (e) => {
      state.voiceId = e.target.value;
      saveState();
    });
    $("#rateSlider").addEventListener("input", (e) => {
      state.rate = Number(e.target.value);
      $("#rateVal").textContent = `${state.rate.toFixed(2)}x`;
      getActiveScene().duration = estimateSeconds(getActiveScene().script);
      updateScriptMetrics();
      saveState();
    });
    $("#pitchSlider").addEventListener("input", (e) => {
      state.pitch = Number(e.target.value);
      $("#pitchVal").textContent = state.pitch.toFixed(2);
      saveState();
    });

    // Avatar Presets & Custom Upload
    $("#avatarGrid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-avatar]");
      if (!card) return;
      customAvatarUrl = null;
      customAvatarType = null;
      state.avatarId = card.dataset.avatar;
      renderAvatars();
      updateCanvasMedia();
      saveState();
    });

    $("#avatarFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (customAvatarUrl) URL.revokeObjectURL(customAvatarUrl);
      customAvatarUrl = URL.createObjectURL(file);
      customAvatarType = file.type.startsWith("video/") ? "video" : "image";
      renderAvatars();
      updateCanvasMedia();
      showToast(`Loaded custom avatar: ${file.name}`);
    });

    $("#clearCustomAvatarBtn").addEventListener("click", () => {
      customAvatarUrl = null;
      customAvatarType = null;
      renderAvatars();
      updateCanvasMedia();
    });

    $("#avatarZoomSlider").addEventListener("input", (e) => {
      state.avatarZoom = Number(e.target.value);
      $("#zoomVal").textContent = `${state.avatarZoom}%`;
      applyCanvasTransformAndGrade();
      saveState();
    });
    $("#avatarPosYSlider").addEventListener("input", (e) => {
      state.avatarPosY = Number(e.target.value);
      $("#posYVal").textContent = `${state.avatarPosY}%`;
      applyCanvasTransformAndGrade();
      saveState();
    });

    // Lip-Sync Controls
    $("#syncModeControl").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mode]");
      if (!btn) return;
      state.syncMode = btn.dataset.mode;
      $$("#syncModeControl .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === state.syncMode));
      updateSyncHud();
      saveState();
    });

    $("#engineList").addEventListener("click", (e) => {
      const card = e.target.closest("[data-engine]");
      if (!card) return;
      state.engineId = card.dataset.engine;
      renderEngines();
      saveState();
    });

    $("#exprSlider").addEventListener("input", (e) => {
      state.expression = Number(e.target.value);
      $("#exprVal").textContent = `${state.expression}%`;
      saveState();
    });
    $("#motionSlider").addEventListener("input", (e) => {
      state.motion = Number(e.target.value);
      $("#motionVal").textContent = `${state.motion}%`;
      saveState();
    });
    $("#offsetSlider").addEventListener("input", (e) => {
      state.offsetMs = Number(e.target.value);
      $("#offsetVal").textContent = `${state.offsetMs > 0 ? "+" : ""}${state.offsetMs} ms`;
      updateSyncHud();
      saveState();
    });
    $("#skinLockToggle").addEventListener("change", (e) => {
      state.skinLock = e.target.checked;
      saveState();
    });

    // Voice Cloning Lab
    $("#voiceEngineSelect").addEventListener("change", (e) => {
      state.voiceEngineId = e.target.value;
      saveState();
    });
    $("#audioFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (cloneAudioUrl) URL.revokeObjectURL(cloneAudioUrl);
      cloneAudioUrl = URL.createObjectURL(file);
      $("#cloneAudioPlayer").src = cloneAudioUrl;
      $("#playCloneSampleBtn").disabled = false;
      $("#audioFileLabel").textContent = file.name;
      $("#recStatusText").textContent = "File Ready";
      showToast(`Audio sample attached: ${file.name}`);
    });
    $("#recordVoiceBtn").addEventListener("click", toggleMicRecording);
    $("#playCloneSampleBtn").addEventListener("click", () => {
      const el = $("#cloneAudioPlayer");
      if (!el.src) return;
      if (el.paused) el.play();
      else el.pause();
    });
    $("#stabilitySlider").addEventListener("input", (e) => {
      state.stability = Number(e.target.value);
      $("#stabilityVal").textContent = `${state.stability}%`;
      saveState();
    });
    $("#denoiseToggle").addEventListener("change", (e) => {
      state.denoise = e.target.checked;
      saveState();
    });

    // Inspector: Captions & Real-Time Color Grade
    $("#captionsToggle").addEventListener("change", (e) => {
      state.captions = e.target.checked;
      updateCanvasCaption();
      saveState();
    });
    $("#captionStyleSelect").addEventListener("change", (e) => {
      state.captionStyle = e.target.value;
      updateCanvasCaption();
      saveState();
    });
    $("#captionPosSelect").addEventListener("change", (e) => {
      state.captionPos = e.target.value;
      updateCanvasCaption();
      saveState();
    });
    $("#expSlider").addEventListener("input", (e) => {
      state.grade.exp = Number(e.target.value);
      $("#expVal").textContent = `${state.grade.exp}%`;
      applyCanvasTransformAndGrade();
      saveState();
    });
    $("#conSlider").addEventListener("input", (e) => {
      state.grade.con = Number(e.target.value);
      $("#conVal").textContent = `${state.grade.con}%`;
      applyCanvasTransformAndGrade();
      saveState();
    });
    $("#satSlider").addEventListener("input", (e) => {
      state.grade.sat = Number(e.target.value);
      $("#satVal").textContent = `${state.grade.sat}%`;
      applyCanvasTransformAndGrade();
      saveState();
    });
    $("#resetGradeBtn").addEventListener("click", () => {
      state.grade = { exp: 100, con: 104, sat: 100 };
      state.avatarZoom = 100;
      state.avatarPosY = 0;
      syncSlidersFromState();
      applyCanvasTransformAndGrade();
      saveState();
      showToast("Look & framing reset.");
    });

    // Timeline Controls
    $("#playPauseBtn").addEventListener("click", togglePlayback);
    $("#timelineScrubber").addEventListener("input", (e) => {
      const pct = Number(e.target.value) / 100;
      currentSec = pct * totalDuration();
      syncSceneToPlayhead();
      updateTimecodeUI();
    });

    $("#sceneStrip").addEventListener("click", (e) => {
      if (e.target.closest("#addSceneBtn")) {
        const nextNum = state.scenes.length + 1;
        const newScene = {
          id: "sc_" + Date.now(),
          title: `Scene ${nextNum}`,
          duration: 12,
          script: "[natural] Enter the next beat of your story here."
        };
        state.scenes.push(newScene);
        state.activeSceneId = newScene.id;
        renderScenes();
        saveState();
        return;
      }
      const card = e.target.closest("[data-scene]");
      if (!card) return;
      state.activeSceneId = card.dataset.scene;
      renderScenes();
    });

    $("#duplicateSceneBtn").addEventListener("click", () => {
      const active = getActiveScene();
      const copy = { ...active, id: "sc_" + Date.now(), title: `${active.title} (Copy)` };
      const idx = state.scenes.findIndex((s) => s.id === active.id);
      state.scenes.splice(idx + 1, 0, copy);
      state.activeSceneId = copy.id;
      renderScenes();
      saveState();
      showToast("Scene duplicated.");
    });

    $("#deleteSceneBtn").addEventListener("click", () => {
      if (state.scenes.length <= 1) return showToast("At least one scene is required.");
      const idx = state.scenes.findIndex((s) => s.id === state.activeSceneId);
      state.scenes.splice(idx, 1);
      state.activeSceneId = state.scenes[Math.max(0, idx - 1)].id;
      renderScenes();
      saveState();
      showToast("Scene removed.");
    });

    // Mobile Tabs Switcher
    $("#mobileTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mtab]");
      if (!btn) return;
      const tab = btn.dataset.mtab;
      $$("#mobileTabs .mobile-tab-btn").forEach((b) => b.classList.toggle("active", b === btn));

      const left = $("#leftDock");
      const right = $("#rightDock");
      const tl = $("#timelineDock");
      left.classList.remove("mobile-active");
      right.classList.remove("mobile-active");
      tl.classList.remove("mobile-active");

      if (tab === "inspector") {
        right.classList.add("mobile-active");
      } else if (tab === "timeline") {
        tl.classList.add("mobile-active");
      } else {
        left.classList.add("mobile-active");
        setView("studio", tab);
      }
    });

    // Modals (API Hub & Export)
    const openApiModal = () => {
      $("#backendUrlInput").value = state.backend.baseUrl || "";
      $("#backendKeyInput").value = state.backend.apiKey || "";
      $("#apiModal").classList.add("open");
    };
    $("#openApiModalBtn").addEventListener("click", openApiModal);
    $("#railApiBtn").addEventListener("click", openApiModal);

    $("#openExportModalBtn").addEventListener("click", () => {
      const r = CFG.ratios[state.ratio];
      const eng = CFG.engines.find((e) => e.id === state.engineId);
      $("#exportSummarySpec").textContent = `${r.id} · ${r.width}×${r.height} · ${eng.name}`;
      $("#payloadPreview").textContent = JSON.stringify(buildRenderPayload(), null, 2);
      $("#renderProgressFill").style.width = "0%";
      $("#renderPctText").textContent = "0%";
      $("#renderStageText").textContent = "Ready to dispatch job payload";
      $("#exportModal").classList.add("open");
    });

    $$("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $(`#${btn.dataset.closeModal}`).classList.remove("open");
      });
    });

    $$(".modal-backdrop").forEach((bg) => {
      bg.addEventListener("click", (e) => {
        if (e.target === bg) bg.classList.remove("open");
      });
    });

    $("#saveBackendBtn").addEventListener("click", () => {
      state.backend.baseUrl = $("#backendUrlInput").value.trim();
      state.backend.apiKey = $("#backendKeyInput").value.trim();
      updateBackendDot();
      saveState();
      $("#apiModal").classList.remove("open");
      showToast("Backend endpoint saved.");
    });

    $("#testBackendBtn").addEventListener("click", async () => {
      const base = $("#backendUrlInput").value.trim().replace(/\/+$/, "");
      if (!base) {
        $("#apiTestStatus").textContent = "Enter URL first";
        return;
      }
      $("#apiTestStatus").textContent = "Checking...";
      try {
        const res = await fetch(base + CFG.defaultBackend.healthEndpoint);
        $("#apiTestStatus").textContent = res.ok ? "Connected (200 OK)" : `HTTP ${res.status}`;
      } catch {
        $("#apiTestStatus").textContent = "Unreachable / CORS blocked";
      }
    });

    $("#startRenderBtn").addEventListener("click", dispatchRender);
    $("#downloadJsonBtn").addEventListener("click", downloadPayloadJson);
  }

  function syncSlidersFromState() {
    $("#rateSlider").value = state.rate;
    $("#rateVal").textContent = `${state.rate.toFixed(2)}x`;
    $("#pitchSlider").value = state.pitch;
    $("#pitchVal").textContent = state.pitch.toFixed(2);
    $("#avatarZoomSlider").value = state.avatarZoom;
    $("#zoomVal").textContent = `${state.avatarZoom}%`;
    $("#avatarPosYSlider").value = state.avatarPosY;
    $("#posYVal").textContent = `${state.avatarPosY}%`;
    $("#exprSlider").value = state.expression;
    $("#exprVal").textContent = `${state.expression}%`;
    $("#motionSlider").value = state.motion;
    $("#motionVal").textContent = `${state.motion}%`;
    $("#offsetSlider").value = state.offsetMs;
    $("#offsetVal").textContent = `${state.offsetMs > 0 ? "+" : ""}${state.offsetMs} ms`;
    $("#skinLockToggle").checked = state.skinLock;
    $("#stabilitySlider").value = state.stability;
    $("#stabilityVal").textContent = `${state.stability}%`;
    $("#denoiseToggle").checked = state.denoise;
    $("#captionsToggle").checked = state.captions;
    $("#captionStyleSelect").value = state.captionStyle;
    $("#captionPosSelect").value = state.captionPos;
    $("#expSlider").value = state.grade.exp;
    $("#expVal").textContent = `${state.grade.exp}%`;
    $("#conSlider").value = state.grade.con;
    $("#conVal").textContent = `${state.grade.con}%`;
    $("#satSlider").value = state.grade.sat;
    $("#satVal").textContent = `${state.grade.sat}%`;
    $("#safeZoneOverlay").classList.toggle("visible", state.safeZone);
    $("#toggleSafeZoneBtn").classList.toggle("active", state.safeZone);
  }

  // Boot
  function init() {
    renderEmotionTags();
    renderVoices();
    renderAvatars();
    renderEngines();
    renderTemplates();
    syncSlidersFromState();
    updateRatioUI();
    updateCanvasMedia();
    renderScenes();
    updateSyncHud();
    updateBackendDot();
    drawIdleWave();
    bindEvents();
  }

  init();
})();
