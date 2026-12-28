// iPhone/iPad Safari & Desktop compatible MediaRecorder + Live Level Meter

export class VoiceRecorder {
  constructor({ onLevel, onTick, onComplete, onError }) {
    this.onLevel = onLevel;
    this.onTick = onTick;
    this.onComplete = onComplete;
    this.onError = onError;

    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.audioCtx = null;
    this.analyser = null;
    this.rafId = null;
    this.timerId = null;
    this.startTime = 0;
    this.elapsedSec = 0;
    this.isRecording = false;
  }

  static getSupportedMimeType() {
    const candidates = [
      'audio/mp4',
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus'
    ];
    if (typeof MediaRecorder === 'undefined') return '';
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return '';
  }

  async start() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access requires HTTPS (GitHub Pages) and permission.');
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const mimeType = VoiceRecorder.getSupportedMimeType();
      this.chunks = [];
      this.elapsedSec = 0;
      this.mediaRecorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      };

      this.mediaRecorder.onstop = () => {
        const finalMime = this.mediaRecorder.mimeType || mimeType || 'audio/mp4';
        const ext = finalMime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(this.chunks, { type: finalMime });
        const durationSec = Math.max(1, Math.round((Date.now() - this.startTime) / 1000));
        const file = new File([blob], `voice-clone-${Date.now()}.${ext}`, { type: finalMime });
        this.cleanup();
        this.onComplete?.({ blob, file, durationSec, url: URL.createObjectURL(blob) });
      };

      this.mediaRecorder.start(250);
      this.isRecording = true;
      this.startTime = Date.now();
      this.startMeter();
      this.timerId = setInterval(() => {
        this.elapsedSec = Math.floor((Date.now() - this.startTime) / 1000);
        this.onTick?.(this.elapsedSec);
      }, 200);
    } catch (err) {
      this.cleanup();
      this.onError?.(err);
    }
  }

  stop() {
    if (this.mediaRecorder && this.isRecording) {
      this.isRecording = false;
      this.mediaRecorder.stop();
    }
  }

  startMeter() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContextClass();
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const data = new Uint8Array(this.analyser.frequencyBinCount);
      const tick = () => {
        if (!this.isRecording) return;
        this.analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const pct = Math.min(100, Math.round((avg / 90) * 100));
        this.onLevel?.(pct);
        this.rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Non-fatal on restricted WebKit contexts
    }
  }

  cleanup() {
    this.isRecording = false;
    if (this.timerId) clearInterval(this.timerId);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.onLevel?.(0);
  }
}
