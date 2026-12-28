import { ASPECT_RATIOS, GENRES, INBUILT_VOICES, STORAGE_KEYS, loadSettings, saveSettings } from './config.js';
import { initFirebase, signInWithGoogle, signOutUser, getActiveUser, watchJobDocument } from './firebase-service.js';
import { VoiceRecorder } from './recorder.js';

const state = {
  settings: loadSettings(),
  autoAgent: true,
  avatarTab: 'avatar-upload',
  voiceTab: 'voice-inbuilt',
  voiceLangFilter: 'all',
  selectedInbuiltVoice: INBUILT_VOICES[0],
  avatarFile: null,
  avatarUrl: '',
  avatarIsVideo: false,
  voiceFile: null,
  directAudioFile: null,
  selectedGenre: GENRES[0],
  selectedRatio: ASPECT_RATIOS[0],
  isRendering: false,
  unsubscribeJob: null
};

const $ = (id) => document.getElementById(id);

const els = {
  statusPill: $('statusPill'),
  statusText: $('statusText'),
  openSettingsBtn: $('openSettingsBtn'),
  closeSettingsBtn: $('closeSettingsBtn'),
  settingsModal: $('settingsModal'),
  backendUrlInput: $('backendUrlInput'),
  hfTokenInput: $('hfTokenInput'),
  firebaseConfigInput: $('firebaseConfigInput'),
  simulationModeToggle: $('simulationModeToggle'),
  testBackendBtn: $('testBackendBtn'),
  saveSettingsBtn: $('saveSettingsBtn'),
  authBtn: $('authBtn'),
  authBtnText: $('authBtnText'),

  autoAgentToggle: $('autoAgentToggle'),
  agentSummaryLine: $('agentSummaryLine'),
  advancedOverrides: $('advancedOverrides'),

  avatarDropzone: $('avatarDropzone'),
  avatarFileInput: $('avatarFileInput'),
  avatarFileName: $('avatarFileName'),
  avatarPromptInput: $('avatarPromptInput'),
  avatarStyleSelect: $('avatarStyleSelect'),
  generateAvatarBtn: $('generateAvatarBtn'),
  generateAvatarBtnLabel: $('generateAvatarBtnLabel'),

  inbuiltVoiceGrid: $('inbuiltVoiceGrid'),
  voiceSampleInput: $('voiceSampleInput'),
  voiceSampleName: $('voiceSampleName'),
  savedVoiceSelect: $('savedVoiceSelect'),
  quickSaveUploadVoiceBtn: $('quickSaveUploadVoiceBtn'),
  recordToggleBtn: $('recordToggleBtn'),
  recordBtnLabel: $('recordBtnLabel'),
  recordTimer: $('recordTimer'),
  recordQualityBadge: $('recordQualityBadge'),
  levelFill: $('levelFill'),
  voiceProfileLabel: $('voiceProfileLabel'),
  saveVoiceProfileBtn: $('saveVoiceProfileBtn'),
  directAudioInput: $('directAudioInput'),
  directAudioName: $('directAudioName'),
  audioPreviewWrap: $('audioPreviewWrap'),
  audioPreviewTag: $('audioPreviewTag'),
  voiceAudioPreview: $('voiceAudioPreview'),

  scriptInput: $('scriptInput'),
  wordCountBadge: $('wordCountBadge'),
  durationBadge: $('durationBadge'),
  chunkBadge: $('chunkBadge'),
  genreGrid: $('genreGrid'),
  ratioCardGrid: $('ratioCardGrid'),
  toggleCaptions: $('toggleCaptions'),
  toggleBgm: $('toggleBgm'),
  toggleZoom: $('toggleZoom'),
  toggleEnhance: $('toggleEnhance'),
  motionModeSelect: $('motionModeSelect'),
  lipsyncEngineSelect: $('lipsyncEngineSelect'),
  voiceModelSelect: $('voiceModelSelect'),
  generateReelBtn: $('generateReelBtn'),
  generateReelBtnLabel: $('generateReelBtnLabel'),

  stageTitle: $('stageTitle'),
  activeVoiceBadge: $('activeVoiceBadge'),
  stageFrame: $('stageFrame'),
  stagePlaceholder: $('stagePlaceholder'),
  stageAvatarImg: $('stageAvatarImg'),
  stageAvatarVideo: $('stageAvatarVideo'),
  stageOutputVideo: $('stageOutputVideo'),
  liveCaptionPreview: $('liveCaptionPreview'),
  reelSafeHud: $('reelSafeHud'),
  genreDirectionSummary: $('genreDirectionSummary'),

  pipelineLabel: $('pipelineLabel'),
  pipelinePercent: $('pipelinePercent'),
  pipelineBar: $('pipelineBar'),
  pipelineSteps: $('pipelineSteps'),
  outputActions: $('outputActions'),
  downloadReelBtn: $('downloadReelBtn'),
  historyList: $('historyList'),
  clearHistoryBtn: $('clearHistoryBtn'),
  toastContainer: $('toastContainer')
};

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
  el.textContent = message;
  els.toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Auto-Agent Toggle
els.autoAgentToggle.addEventListener('change', () => {
  state.autoAgent = els.autoAgentToggle.checked;
  if (state.autoAgent) {
    els.motionModeSelect.value = 'auto';
    els.lipsyncEngineSelect.value = 'auto';
    els.voiceModelSelect.value = 'auto';
    els.advancedOverrides.open = false;
    els.agentSummaryLine.textContent = 'Automatically handles script pacing, 3–4s voice cloning, lip-sync accuracy, framing, captions & BGM.';
  } else {
    els.advancedOverrides.open = true;
    els.agentSummaryLine.textContent = 'Manual Override Mode — customize motion, lip-sync, and voice clone engines below.';
  }
});

// Tab Groups
document.querySelectorAll('.segmented-tabs').forEach((group) => {
  const groupName = group.dataset.tabGroup;
  group.querySelectorAll('.seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      group.querySelectorAll('.seg-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const targetId = btn.dataset.tab;
      const card = group.closest('.studio-card');
      card.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      card.querySelector(`#${targetId}`)?.classList.add('active');

      if (groupName === 'avatar') state.avatarTab = targetId;
      if (groupName === 'voice') {
        state.voiceTab = targetId;
        updateActiveVoiceBadge();
      }
    });
  });
});

// Active Voice Badge Helper
function updateActiveVoiceBadge() {
  if (state.voiceTab === 'voice-inbuilt') {
    els.activeVoiceBadge.textContent = `${state.selectedInbuiltVoice.name} (${state.selectedInbuiltVoice.langBadge})`;
  } else if (state.voiceTab === 'voice-direct') {
    els.activeVoiceBadge.textContent = state.directAudioFile ? 'Ready Audio' : 'Upload Audio';
  } else {
    els.activeVoiceBadge.textContent = state.voiceFile ? '3–4s Voice Clone' : 'Add 3–4s Sample';
  }
}

// Inbuilt Voices Filter & Grid
document.querySelectorAll('.filter-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    state.voiceLangFilter = chip.dataset.lang;
    renderInbuiltVoices();
  });
});

async function previewInbuiltVoice(voice, btnEl) {
  // If live backend is connected, request real edge-tts neural preview
  if (state.settings.backendUrl && !state.settings.simulationMode) {
    try {
      btnEl.disabled = true;
      const res = await fetch(`${state.settings.backendUrl.replace(/\/$/, '')}/api/preview-voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice_id: voice.id, text: voice.sampleText })
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        els.voiceAudioPreview.src = url;
        els.audioPreviewTag.textContent = `Preview: ${voice.name}`;
        els.audioPreviewWrap.classList.remove('hidden');
        els.voiceAudioPreview.play().catch(() => {});
        return;
      }
    } catch {
      // Fallback to browser speech preview
    } finally {
      btnEl.disabled = false;
    }
  }

  // Zero-backend instant browser speech preview
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(voice.sampleText);
    utter.lang = voice.id.slice(0, 5);
    window.speechSynthesis.speak(utter);
    toast(`Previewing ${voice.name} (${voice.langBadge}) — neural studio quality runs on backend.`);
  } else {
    toast(`Selected inbuilt voice: ${voice.name} (${voice.langBadge})`);
  }
}

function renderInbuiltVoices() {
  els.inbuiltVoiceGrid.innerHTML = '';
  const filtered = state.voiceLangFilter === 'all'
    ? INBUILT_VOICES
    : INBUILT_VOICES.filter((v) => v.lang === state.voiceLangFilter);

  filtered.forEach((voice) => {
    const isSelected = state.selectedInbuiltVoice.id === voice.id;
    const card = document.createElement('div');
    card.className = `voice-card ${isSelected ? 'active' : ''}`;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(isSelected));
    card.innerHTML = `
      <div class="voice-meta">
        <strong>${escapeHtml(voice.name)} <span class="lang-pill">${escapeHtml(voice.langBadge)}</span></strong>
        <span>${escapeHtml(voice.vibe)}</span>
      </div>
      <button class="voice-play-btn" type="button" aria-label="Preview ${escapeHtml(voice.name)}" title="Preview Voice">
        <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
      </button>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.voice-play-btn')) return;
      state.selectedInbuiltVoice = voice;
      renderInbuiltVoices();
      updateActiveVoiceBadge();
    });

    const playBtn = card.querySelector('.voice-play-btn');
    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedInbuiltVoice = voice;
      renderInbuiltVoices();
      updateActiveVoiceBadge();
      previewInbuiltVoice(voice, playBtn);
    });

    els.inbuiltVoiceGrid.appendChild(card);
  });
}

// Render All Aspect Ratios (9:16, 16:9, 1:1, 4:5)
function renderAspectRatios() {
  els.ratioCardGrid.innerHTML = '';
  ASPECT_RATIOS.forEach((ratio) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ratio-card ${ratio.id === state.selectedRatio.id ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="ratio-box-icon" style="width:${ratio.iconW}px;height:${ratio.iconH}px;"></div>
      <strong>${ratio.id}</strong>
      <span>${ratio.label}</span>
    `;
    btn.addEventListener('click', () => selectRatio(ratio));
    els.ratioCardGrid.appendChild(btn);
  });
  applyRatioToStage();
}

function selectRatio(ratio) {
  state.selectedRatio = ratio;
  renderAspectRatios();
}

function applyRatioToStage() {
  const r = state.selectedRatio;
  els.stageFrame.className = `stage-frame ${r.cssClass}`;
  els.stageTitle.textContent = `${r.id} ${r.label} Stage`;
  els.reelSafeHud.classList.toggle('hidden', !r.showReelHud);
  els.generateAvatarBtnLabel.textContent = `Generate ${r.id} Avatar`;
  els.generateReelBtnLabel.textContent = `Generate Synced ${r.id} Video`;
  updateGenrePreview();
}

// Render Genres
function renderGenres() {
  els.genreGrid.innerHTML = '';
  GENRES.forEach((genre) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `genre-card ${genre.id === state.selectedGenre.id ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="genre-top">
        ${genre.icon}
        <strong>${genre.name}</strong>
      </div>
      <span>${genre.summary}</span>
    `;
    btn.addEventListener('click', () => {
      state.selectedGenre = genre;
      renderGenres();
    });
    els.genreGrid.appendChild(btn);
  });
  updateGenrePreview();
}

function updateGenrePreview() {
  const g = state.selectedGenre;
  const r = state.selectedRatio;
  els.genreDirectionSummary.textContent = `${g.name} • ${r.resolution} • ${g.direction.voice_speed}x`;
  els.liveCaptionPreview.className = `caption-overlay ${g.captionStyle}`;
  els.liveCaptionPreview.classList.toggle('hidden', !els.toggleCaptions.checked);

  const text = els.scriptInput.value.trim();
  const words = text
    ? text.split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w.toUpperCase())
    : g.sampleWords;

  els.liveCaptionPreview.innerHTML = words
    .map((w, idx) => `<span class="cap-word ${idx === 1 ? 'highlight' : ''}">${escapeHtml(w)}</span>`)
    .join('');
}

// Avatar Stage Preview
function showAvatarOnStage({ url, isVideo }) {
  state.avatarUrl = url;
  state.avatarIsVideo = isVideo;
  els.stagePlaceholder.classList.add('hidden');
  els.stageOutputVideo.classList.add('hidden');
  els.stageOutputVideo.pause();

  if (isVideo) {
    els.stageAvatarImg.classList.add('hidden');
    els.stageAvatarVideo.src = url;
    els.stageAvatarVideo.classList.remove('hidden');
    els.stageAvatarVideo.play().catch(() => {});
  } else {
    els.stageAvatarVideo.classList.add('hidden');
    els.stageAvatarImg.src = url;
    els.stageAvatarImg.classList.remove('hidden');
  }
}

function handleAvatarFile(file) {
  if (!file) return;
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isVideo && !isImage) {
    toast('Upload a PNG/JPG/WEBP photo or MP4/MOV base video.', 'error');
    return;
  }
  state.avatarFile = file;
  els.avatarFileName.textContent = file.name;
  showAvatarOnStage({ url: URL.createObjectURL(file), isVideo });
  toast(`Avatar ready (${isVideo ? 'Base Video Loop' : 'Portrait Photo'})`, 'success');
}

els.avatarFileInput.addEventListener('change', (e) => handleAvatarFile(e.target.files[0]));

['dragenter', 'dragover'].forEach((ev) => {
  els.avatarDropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    els.avatarDropzone.classList.add('drag-over');
  });
});
['dragleave', 'drop'].forEach((ev) => {
  els.avatarDropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    els.avatarDropzone.classList.remove('drag-over');
  });
});
els.avatarDropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handleAvatarFile(file);
});

// Generate AI Avatar matching active Aspect Ratio
els.generateAvatarBtn.addEventListener('click', async () => {
  const prompt = els.avatarPromptInput.value.trim();
  if (!prompt) {
    toast('Describe your AI avatar first.', 'error');
    return;
  }
  const style = els.avatarStyleSelect.value;
  const r = state.selectedRatio;
  const fullPrompt = `${prompt}, ${style}, front-facing head and shoulders portrait, mouth closed neutral expression, natural skin texture, photorealistic`;

  els.generateAvatarBtn.disabled = true;
  els.generateAvatarBtnLabel.textContent = 'Generating Avatar...';

  try {
    let imageUrl = '';
    if (state.settings.backendUrl && !state.settings.simulationMode) {
      const res = await fetch(`${state.settings.backendUrl.replace(/\/$/, '')}/api/generate-avatar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          ratio: r.id,
          width: r.genWidth,
          height: r.genHeight,
          hf_token: state.settings.hfToken || undefined
        })
      });
      if (!res.ok) throw new Error('Backend avatar generation failed');
      const data = await res.json();
      imageUrl = data.avatar_url;
    } else {
      const seed = Math.floor(Math.random() * 999999);
      imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=${r.genWidth}&height=${r.genHeight}&seed=${seed}&nologo=true`;
    }

    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) throw new Error('Could not fetch generated avatar image');
    const blob = await imgRes.blob();
    state.avatarFile = new File([blob], `ai-avatar-${r.id.replace(':', 'x')}-${Date.now()}.png`, { type: blob.type || 'image/png' });
    showAvatarOnStage({ url: URL.createObjectURL(blob), isVideo: false });
    toast(`${r.id} AI Avatar loaded on stage!`, 'success');
  } catch (err) {
    toast(err.message || 'Avatar generation failed', 'error');
  } finally {
    els.generateAvatarBtn.disabled = false;
    els.generateAvatarBtnLabel.textContent = `Generate ${state.selectedRatio.id} Avatar`;
  }
});

// Voice Clone Sample (3-4s+) & Direct Audio
function setVoicePreview(file, tagText) {
  const url = URL.createObjectURL(file);
  els.voiceAudioPreview.src = url;
  els.audioPreviewTag.textContent = tagText;
  els.audioPreviewWrap.classList.remove('hidden');
  updateActiveVoiceBadge();
}

function inspectAudioDuration(file, callback) {
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.onloadedmetadata = () => {
    const sec = Math.round(audio.duration * 10) / 10;
    URL.revokeObjectURL(audio.src);
    callback(sec);
  };
  audio.src = URL.createObjectURL(file);
}

els.voiceSampleInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  state.voiceFile = file;
  els.voiceSampleName.textContent = file.name;
  els.quickSaveUploadVoiceBtn.disabled = false;
  setVoicePreview(file, '3–4s Clone Sample');

  inspectAudioDuration(file, (sec) => {
    if (sec < 2.5) {
      toast(`Clip is ${sec}s — use at least 3–4 seconds for accurate cloning.`, 'error');
    } else {
      toast(`Voice sample loaded (${sec}s) — ready to clone entire script!`, 'success');
    }
  });
});

els.directAudioInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  state.directAudioFile = file;
  els.directAudioName.textContent = file.name;
  setVoicePreview(file, 'Ready Voiceover');
  toast('Full voiceover attached — lip-sync will match this audio directly.', 'success');
});

// Voice Recorder (3-4s optimized for iPhone / iPad)
let recordedFile = null;
const recorder = new VoiceRecorder({
  onLevel: (pct) => {
    els.levelFill.style.width = `${pct}%`;
  },
  onTick: (sec) => {
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    els.recordTimer.textContent = `${mm}:${ss}`;
    if (sec >= 3) {
      els.recordQualityBadge.textContent = sec <= 12 ? 'Ideal for 3–4s Clone' : 'Great Sample Length';
      els.recordQualityBadge.classList.add('success-chip');
    } else {
      els.recordQualityBadge.textContent = `Keep speaking (${3 - sec}s left)`;
      els.recordQualityBadge.classList.remove('success-chip');
    }
  },
  onComplete: ({ file, durationSec }) => {
    recordedFile = file;
    state.voiceFile = file;
    els.recordToggleBtn.classList.remove('recording');
    els.recordBtnLabel.textContent = 'Record Again';
    els.saveVoiceProfileBtn.disabled = false;
    setVoicePreview(file, `Mic Clone (${durationSec}s)`);
    if (durationSec < 3) {
      toast('Recording under 3 seconds — record 4–6 seconds for clean cloning.', 'error');
    } else {
      toast(`Clean ${durationSec}s voice clip captured!`, 'success');
    }
  },
  onError: (err) => {
    els.recordToggleBtn.classList.remove('recording');
    els.recordBtnLabel.textContent = 'Start Recording';
    toast(err.message || 'Microphone error', 'error');
  }
});

els.recordToggleBtn.addEventListener('click', () => {
  if (recorder.isRecording) {
    recorder.stop();
  } else {
    els.recordTimer.textContent = '00:00';
    els.recordQualityBadge.textContent = 'Recording...';
    els.recordQualityBadge.classList.remove('success-chip');
    els.recordToggleBtn.classList.add('recording');
    els.recordBtnLabel.textContent = 'Stop Recording';
    recorder.start();
  }
});

// Save & Load Voice Profiles in Browser
function loadVoiceProfiles() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOICE_PROFILES) || '[]');
    els.savedVoiceSelect.innerHTML = '<option value="">-- Use Uploaded / Recorded Clip --</option>';
    list.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (${p.date})`;
      els.savedVoiceSelect.appendChild(opt);
    });
    return list;
  } catch {
    return [];
  }
}

function saveClipAsProfile(file, customName) {
  if (!file) return;
  if (file.size > 3 * 1024 * 1024) {
    toast('Browser saved profiles must be under 3MB (3–15s clip).', 'error');
    return;
  }
  const name = customName || `Voice ${new Date().toLocaleTimeString()}`;
  const reader = new FileReader();
  reader.onload = () => {
    const list = loadVoiceProfiles();
    list.unshift({
      id: `vp_${Date.now()}`,
      name,
      mime: file.type || 'audio/mp4',
      dataUrl: reader.result,
      date: new Date().toLocaleDateString()
    });
    localStorage.setItem(STORAGE_KEYS.VOICE_PROFILES, JSON.stringify(list.slice(0, 8)));
    loadVoiceProfiles();
    toast(`Saved clone voice "${name}"`, 'success');
  };
  reader.readAsDataURL(file);
}

els.saveVoiceProfileBtn.addEventListener('click', () => {
  saveClipAsProfile(recordedFile || state.voiceFile, els.voiceProfileLabel.value.trim());
  els.voiceProfileLabel.value = '';
});

els.quickSaveUploadVoiceBtn.addEventListener('click', () => {
  if (!state.voiceFile) return;
  const baseName = state.voiceFile.name.replace(/\.[^.]+$/, '');
  saveClipAsProfile(state.voiceFile, baseName);
});

els.savedVoiceSelect.addEventListener('change', async () => {
  const id = els.savedVoiceSelect.value;
  if (!id) return;
  const list = loadVoiceProfiles();
  const profile = list.find((p) => p.id === id);
  if (!profile) return;
  const res = await fetch(profile.dataUrl);
  const blob = await res.blob();
  const file = new File([blob], `${profile.name}.m4a`, { type: profile.mime });
  state.voiceFile = file;
  setVoicePreview(file, `Saved: ${profile.name}`);
});

// Script Stats & Chunk Calculator
function updateScriptStats() {
  const text = els.scriptInput.value.trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const estSeconds = Math.ceil((words / 140) * 60);
  const chunks = estSeconds > 0 ? Math.max(1, Math.ceil(estSeconds / 18)) : 0;

  els.wordCountBadge.textContent = `${words} words`;
  els.durationBadge.textContent = `~${estSeconds}s`;
  els.chunkBadge.textContent = `${chunks} ${chunks === 1 ? 'chunk' : 'chunks'}`;
  updateGenrePreview();
}

els.scriptInput.addEventListener('input', updateScriptStats);
els.toggleCaptions.addEventListener('change', updateGenrePreview);

// Pipeline UI
const PIPELINE_ORDER = ['upload', 'genre', 'voice', 'lipsync', 'edit'];

function setPipelineProgress(stepKey, percent, label) {
  els.pipelineLabel.textContent = label;
  els.pipelinePercent.textContent = `${Math.round(percent)}%`;
  els.pipelineBar.style.width = `${Math.min(100, Math.max(0, percent))}%`;

  const activeIdx = PIPELINE_ORDER.indexOf(stepKey);
  els.pipelineSteps.querySelectorAll('li').forEach((li) => {
    const idx = PIPELINE_ORDER.indexOf(li.dataset.step);
    li.classList.remove('active', 'done');
    if (stepKey === 'complete' || idx < activeIdx) {
      li.classList.add('done');
    } else if (idx === activeIdx) {
      li.classList.add('active');
    }
  });
}

// Generate Video Handler
els.generateReelBtn.addEventListener('click', async () => {
  if (state.isRendering) return;

  const voiceMode = state.voiceTab === 'voice-inbuilt'
    ? 'inbuilt'
    : state.voiceTab === 'voice-direct'
      ? 'direct_audio'
      : 'clone';

  const script = els.scriptInput.value.trim();

  if (!state.avatarFile) {
    toast('Upload or generate an Avatar in Step 01 first.', 'error');
    return;
  }
  if (voiceMode === 'direct_audio' && !state.directAudioFile) {
    toast('Upload your ready voiceover audio in Step 02.', 'error');
    return;
  }
  if (voiceMode === 'clone' && !state.voiceFile) {
    toast('Upload or record a 3–4s voice sample in Step 02.', 'error');
    return;
  }
  if (voiceMode !== 'direct_audio' && !script) {
    toast('Enter your full script in Step 03.', 'error');
    return;
  }

  state.isRendering = true;
  els.generateReelBtn.disabled = true;
  els.outputActions.classList.add('hidden');

  const payloadMeta = {
    auto_agent: state.autoAgent,
    script,
    genre: state.selectedGenre.id,
    genre_direction: state.selectedGenre.direction,
    voice_mode: voiceMode,
    inbuilt_voice_id: voiceMode === 'inbuilt' ? state.selectedInbuiltVoice.id : null,
    aspect_ratio: state.selectedRatio.id,
    output_width: state.selectedRatio.width,
    output_height: state.selectedRatio.height,
    motion_mode: state.autoAgent ? 'auto' : els.motionModeSelect.value,
    lipsync_engine: state.autoAgent ? 'auto' : els.lipsyncEngineSelect.value,
    voice_model: state.autoAgent ? 'auto' : els.voiceModelSelect.value,
    captions: els.toggleCaptions.checked,
    bgm: els.toggleBgm.checked,
    punch_zoom: els.toggleZoom.checked,
    face_enhance: els.toggleEnhance.checked,
    uid: getActiveUser()?.uid || 'guest'
  };

  try {
    if (state.settings.simulationMode || !state.settings.backendUrl) {
      await runSimulationPipeline(payloadMeta);
    } else {
      await runLiveBackendPipeline(payloadMeta);
    }
  } catch (err) {
    toast(err.message || 'Render failed', 'error');
    setPipelineProgress('upload', 0, 'Render stopped — check Settings');
  } finally {
    state.isRendering = false;
    els.generateReelBtn.disabled = false;
  }
});

async function runSimulationPipeline(meta) {
  const voiceStepMsg = meta.voice_mode === 'inbuilt'
    ? `Synthesizing full script with ${state.selectedInbuiltVoice.name} (${state.selectedInbuiltVoice.langBadge})...`
    : meta.voice_mode === 'direct_audio'
      ? 'Aligning uploaded voiceover track...'
      : 'Denoising 3–4s clip & cloning full script...';

  const stages = [
    ['upload', 16, 'Uploading avatar & project assets...'],
    ['genre', 34, `Agent planning ${state.selectedGenre.name} pacing & chunking...`],
    ['voice', 58, voiceStepMsg],
    ['lipsync', 82, 'Syncing avatar lips & natural facial motion...'],
    ['edit', 96, `Exporting ${meta.aspect_ratio} (${meta.output_width}×${meta.output_height}) with captions...`]
  ];

  for (const [key, pct, label] of stages) {
    setPipelineProgress(key, pct, label);
    await new Promise((r) => setTimeout(r, 820));
  }

  setPipelineProgress('complete', 100, `v2 Preview Complete (${meta.aspect_ratio}) — Ready for Backend`);
  saveRenderHistory({
    id: `sim_${Date.now()}`,
    title: meta.script ? meta.script.slice(0, 36) : 'Direct Audio Video',
    genre: `${state.selectedGenre.name} • ${meta.aspect_ratio}`,
    date: new Date().toLocaleTimeString(),
    videoUrl: '',
    simulated: true
  });
  toast('v2 Preview complete! Connect your Hugging Face Backend next to render real MP4s.', 'success');
}

async function runLiveBackendPipeline(meta) {
  const baseUrl = state.settings.backendUrl.replace(/\/$/, '');
  const form = new FormData();
  form.append('avatar', state.avatarFile);
  if (meta.voice_mode === 'clone' && state.voiceFile) {
    form.append('audio', state.voiceFile);
  } else if (meta.voice_mode === 'direct_audio' && state.directAudioFile) {
    form.append('audio', state.directAudioFile);
  }
  form.append('config', JSON.stringify(meta));
  if (state.settings.hfToken) form.append('hf_token', state.settings.hfToken);

  setPipelineProgress('upload', 15, 'Sending assets to Studio Backend...');

  const res = await fetch(`${baseUrl}/api/generate-reel`, {
    method: 'POST',
    body: form
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Backend Error (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  if (data.video_url) {
    finishWithVideo(data.video_url, meta);
    return;
  }
  if (!data.job_id) throw new Error('Backend did not return job_id or video_url');

  await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (url) => {
      if (settled) return;
      settled = true;
      clearInterval(pollTimer);
      state.unsubscribeJob?.();
      finishWithVideo(url, meta);
      resolve();
    };
    const fail = (msg) => {
      if (settled) return;
      settled = true;
      clearInterval(pollTimer);
      state.unsubscribeJob?.();
      reject(new Error(msg));
    };

    const handleJobState = (job) => {
      if (!job) return;
      if (job.status === 'failed') return fail(job.error || 'Backend render failed');
      if (job.status === 'completed' && job.video_url) return finish(job.video_url);
      setPipelineProgress(job.stage || 'lipsync', job.progress || 50, job.message || 'Processing video...');
    };

    state.unsubscribeJob = watchJobDocument(data.job_id, handleJobState);

    const pollTimer = setInterval(async () => {
      try {
        const pollRes = await fetch(`${baseUrl}/api/jobs/${data.job_id}`);
        if (!pollRes.ok) return;
        const job = await pollRes.json();
        handleJobState(job);
      } catch {
        // Retry silently on transient network blip
      }
    }, 3500);
  });
}

function finishWithVideo(videoUrl, meta) {
  setPipelineProgress('complete', 100, `Synced ${meta.aspect_ratio} video ready!`);
  els.stageAvatarImg.classList.add('hidden');
  els.stageAvatarVideo.classList.add('hidden');
  els.stagePlaceholder.classList.add('hidden');
  els.stageOutputVideo.src = videoUrl;
  els.stageOutputVideo.classList.remove('hidden');
  els.stageOutputVideo.play().catch(() => {});

  els.downloadReelBtn.href = videoUrl;
  els.downloadReelBtn.download = `reelcraft-${meta.aspect_ratio.replace(':', 'x')}-${Date.now()}.mp4`;
  els.outputActions.classList.remove('hidden');

  saveRenderHistory({
    id: `vid_${Date.now()}`,
    title: meta.script ? meta.script.slice(0, 36) : 'Direct Audio Video',
    genre: `${state.selectedGenre.name} • ${meta.aspect_ratio}`,
    date: new Date().toLocaleTimeString(),
    videoUrl,
    simulated: false
  });
  toast(`${meta.aspect_ratio} video generated successfully!`, 'success');
}

// History
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  } catch {
    return [];
  }
}

function saveRenderHistory(item) {
  const list = loadHistory();
  list.unshift(item);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list.slice(0, 12)));
  renderHistory();
}

function renderHistory() {
  const list = loadHistory();
  if (!list.length) {
    els.historyList.innerHTML = '<p class="empty-history">No renders yet. Generate your first video.</p>';
    return;
  }
  els.historyList.innerHTML = '';
  list.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'history-item';
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.genre)} • ${escapeHtml(item.date)}${item.simulated ? ' • Preview' : ''}</span>
      </div>
      ${item.videoUrl ? `<a class="btn-outline" href="${escapeHtml(item.videoUrl)}" target="_blank" rel="noopener">Open</a>` : `<span class="stat-chip">Demo</span>`}
    `;
    els.historyList.appendChild(row);
  });
}

els.clearHistoryBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
  renderHistory();
});

// Settings & Backend Health
function updateStatusPill(mode, text) {
  els.statusPill.classList.remove('status-demo', 'status-live', 'status-error');
  els.statusPill.classList.add(`status-${mode}`);
  els.statusText.textContent = text;
}

function openSettings() {
  els.backendUrlInput.value = state.settings.backendUrl || '';
  els.hfTokenInput.value = state.settings.hfToken || '';
  els.firebaseConfigInput.value = state.settings.firebaseConfig || '';
  els.simulationModeToggle.checked = Boolean(state.settings.simulationMode);
  els.settingsModal.classList.remove('hidden');
}

function closeSettings() {
  els.settingsModal.classList.add('hidden');
}

els.openSettingsBtn.addEventListener('click', openSettings);
els.statusPill.addEventListener('click', openSettings);
els.closeSettingsBtn.addEventListener('click', closeSettings);
els.settingsModal.addEventListener('click', (e) => {
  if (e.target === els.settingsModal) closeSettings();
});

async function testBackendConnection(url) {
  if (!url) {
    updateStatusPill('demo', 'Preview Mode');
    return false;
  }
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/health`);
    if (res.ok) {
      updateStatusPill('live', 'Backend Live');
      return true;
    }
    updateStatusPill('error', 'Backend Offline');
    return false;
  } catch {
    updateStatusPill('error', 'Unreachable');
    return false;
  }
}

els.testBackendBtn.addEventListener('click', async () => {
  const url = els.backendUrlInput.value.trim();
  if (!url) {
    toast('Enter your Hugging Face Space Backend URL first.', 'error');
    return;
  }
  toast('Checking backend /health...');
  const ok = await testBackendConnection(url);
  toast(ok ? 'Backend connected and ready!' : 'Could not reach backend /health endpoint.', ok ? 'success' : 'error');
});

els.saveSettingsBtn.addEventListener('click', async () => {
  const next = {
    backendUrl: els.backendUrlInput.value.trim(),
    hfToken: els.hfTokenInput.value.trim(),
    firebaseConfig: els.firebaseConfigInput.value.trim(),
    simulationMode: els.simulationModeToggle.checked
  };
  state.settings = next;
  saveSettings(next);
  closeSettings();

  if (next.firebaseConfig) {
    const fb = await initFirebase(next.firebaseConfig, handleAuthState);
    if (!fb.ok) toast(fb.reason, 'error');
  }

  if (next.simulationMode || !next.backendUrl) {
    updateStatusPill('demo', 'Preview Mode');
  } else {
    await testBackendConnection(next.backendUrl);
  }
  toast('Settings saved!', 'success');
});

// Auth
function handleAuthState(user) {
  els.authBtnText.textContent = user ? (user.displayName ? user.displayName.split(' ')[0] : 'Account') : 'Sign In';
}

els.authBtn.addEventListener('click', async () => {
  try {
    if (getActiveUser()) {
      await signOutUser();
      toast('Signed out');
    } else {
      await signInWithGoogle();
      toast('Signed in with Google!', 'success');
    }
  } catch (err) {
    toast(err.message, 'error');
  }
});

// Init
async function init() {
  renderInbuiltVoices();
  renderAspectRatios();
  renderGenres();
  loadVoiceProfiles();
  renderHistory();
  updateScriptStats();
  updateActiveVoiceBadge();

  if (state.settings.firebaseConfig) {
    await initFirebase(state.settings.firebaseConfig, handleAuthState);
  }
  if (!state.settings.simulationMode && state.settings.backendUrl) {
    testBackendConnection(state.settings.backendUrl);
  } else {
    updateStatusPill('demo', 'Preview Mode');
  }
}

init();
