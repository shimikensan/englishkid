/* ==========================================================================
   SUNNY ENGLISH 3D - Bộ Âm Thanh Vui Nhộn & Giọng Đọc Tiếng Anh Chuẩn Cho Bé
   ========================================================================== */

class SunnyAudio {
  constructor() {
    this.muted = false;
    this.ctx = null;
    this.enVoice = null;
    this._initVoices();
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _initVoices() {
    if (!('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      // Prefer friendly natural US/UK English female/kids-clear voices
      const preferred = [
        'Google US English',
        'Microsoft Aria',
        'Microsoft Jenny',
        'Microsoft Zira',
        'Samantha',
        'Karen',
        'Google UK English Female'
      ];
      for (const name of preferred) {
        const found = voices.find(v => v.name.includes(name) && v.lang.startsWith('en'));
        if (found) {
          this.enVoice = found;
          return;
        }
      }
      this.enVoice = voices.find(v => v.lang === 'en-US') ||
                     voices.find(v => v.lang.startsWith('en')) ||
                     null;
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.muted;
  }

  speak(text, { rate = 0.88, pitch = 1.12, onEnd = null } = {}) {
    this._ensureContext();
    if (this.muted || !('speechSynthesis' in window)) {
      if (onEnd) setTimeout(onEnd, 300);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      if (this.enVoice) utter.voice = this.enVoice;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1;
      if (onEnd) {
        utter.onend = onEnd;
        utter.onerror = onEnd;
      }
      window.speechSynthesis.speak(utter);
    } catch (e) {
      if (onEnd) onEnd();
    }
  }

  speakSlow(word) {
    // Slow & extra clear pronunciation for young learners
    this.playPop(520);
    this.speak(word.toLowerCase(), { rate: 0.55, pitch: 1.08 });
  }

  speakLetter(letter) {
    this.playPop(660);
    this.speak(letter.toLowerCase(), { rate: 0.8, pitch: 1.18 });
  }

  /* --- Procedural Cute Toy Sound Effects (No external MP3 needed!) --- */
  playPop(freq = 600) {
    if (this.muted) return;
    this._ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playBoing() {
    if (this.muted) return;
    this._ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.26);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  playWin() {
    if (this.muted) return;
    this._ensureContext();
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 cheerful arpeggio
    notes.forEach((freq, idx) => {
      const now = this.ctx.currentTime + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  playOops() {
    if (this.muted) return;
    this._ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(210, now + 0.22);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}

window.sunnyAudio = new SunnyAudio();
