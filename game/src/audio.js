// Lantern Clash — all sound is synthesised with WebAudio. No audio files,
// no network. Created lazily on the first user gesture (browser autoplay rule).

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone({ freq = 440, freqEnd = null, dur = 0.12, type = 'sine', vol = 0.3, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.1, vol = 0.3, low = 400, high = 3000, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (low + high) / 2;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  punch() { this.noise({ dur: 0.09, vol: 0.5, low: 200, high: 900 }); this.tone({ freq: 160, freqEnd: 60, dur: 0.12, type: 'sine', vol: 0.5 }); }
  kick() { this.noise({ dur: 0.13, vol: 0.55, low: 120, high: 700 }); this.tone({ freq: 120, freqEnd: 45, dur: 0.16, type: 'sine', vol: 0.6 }); }
  block() { this.tone({ freq: 880, freqEnd: 660, dur: 0.07, type: 'square', vol: 0.12 }); this.noise({ dur: 0.05, vol: 0.15, low: 2000, high: 5000 }); }
  whiff() { this.noise({ dur: 0.08, vol: 0.12, low: 800, high: 2500 }); }
  special() { this.tone({ freq: 300, freqEnd: 1200, dur: 0.25, type: 'sawtooth', vol: 0.18 }); this.noise({ dur: 0.25, vol: 0.2, low: 600, high: 4000 }); }
  jump() { this.tone({ freq: 280, freqEnd: 520, dur: 0.1, type: 'sine', vol: 0.12 }); }
  bell() { this.tone({ freq: 1180, dur: 0.5, type: 'triangle', vol: 0.3 }); this.tone({ freq: 1180, dur: 0.5, type: 'triangle', vol: 0.25, when: 0.35 }); }
  ko() {
    this.tone({ freq: 220, freqEnd: 40, dur: 0.7, type: 'sine', vol: 0.7 });
    this.noise({ dur: 0.5, vol: 0.5, low: 100, high: 800 });
    this.tone({ freq: 660, freqEnd: 110, dur: 0.6, type: 'sawtooth', vol: 0.15, when: 0.05 });
  }
  click() { this.tone({ freq: 700, dur: 0.06, type: 'triangle', vol: 0.2 }); }
  roundWin() { [523, 659, 784].forEach((f, i) => this.tone({ freq: f, dur: 0.18, type: 'triangle', vol: 0.25, when: i * 0.12 })); }

  /** Quiet two-bar bass + drum loop, scheduled step by step. */
  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    const bass = [55, 0, 55, 0, 65.4, 0, 49, 0, 55, 0, 55, 0, 73.4, 65.4, 49, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted) { this.musicStep++; return; }
      const step = this.musicStep % 16;
      const f = bass[step];
      if (f) this.tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.14 });
      if (step % 4 === 0) this.noise({ dur: 0.05, vol: 0.1, low: 100, high: 300 });
      if (step % 8 === 4) this.noise({ dur: 0.04, vol: 0.08, low: 3000, high: 6000 });
      this.musicStep++;
    }, 150);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
