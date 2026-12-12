// Procedural Web Audio API Sound Engine 3.0 (Independent Music & SFX)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicVol = parseFloat(localStorage.getItem('metrodash_music_vol') ?? '0.7');
    this.sfxVol = parseFloat(localStorage.getItem('metrodash_sfx_vol') ?? '0.85');
    this.coinStreak = 0;
    this.lastCoinTime = 0;
    this.beatTimer = null;
    this.beatStep = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMusicVolume(v) {
    this.musicVol = Math.max(0, Math.min(1, v));
    localStorage.setItem('metrodash_music_vol', String(this.musicVol));
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, v));
    localStorage.setItem('metrodash_sfx_vol', String(this.sfxVol));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBeat();
    return this.muted;
  }

  _playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.15, delay = 0, isMusic = false) {
    if (this.muted || !this.ctx) return;
    const vol = isMusic ? this.musicVol : this.sfxVol;
    if (vol <= 0.005) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  startBeat() {
    if (this.beatTimer || this.muted || !this.ctx) return;
    const bassNotes = [110, 110, 146.83, 130.81, 110, 110, 164.81, 146.83];
    const leadNotes = [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 493.88];
    this.beatTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.beatStep % bassNotes.length;
      const bass = bassNotes[idx];
      this._playTone(bass, bass * 0.96, 0.14, 'triangle', 0.07, 0, true);

      const lead = leadNotes[idx];
      if (lead > 0 && this.beatStep % 16 < 12) {
        this._playTone(lead, lead, 0.09, 'sine', 0.03, 0, true);
      }

      if (this.beatStep % 2 === 1) {
        this._playTone(1800, 600, 0.025, 'square', 0.02, 0, true);
      }
      this.beatStep++;
    }, 165);
  }

  stopBeat() {
    if (this.beatTimer) {
      clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }

  playClick() {
    this._playTone(640, 820, 0.045, 'sine', 0.08);
  }

  playCoin() {
    if (this.muted || !this.ctx) return;
    const now = performance.now();
    this.coinStreak = (now - this.lastCoinTime < 450) ? Math.min(this.coinStreak + 1, 12) : 0;
    this.lastCoinTime = now;
    const base = 880 + this.coinStreak * 45;
    this._playTone(base, base * 1.25, 0.09, 'sine', 0.14);
    this._playTone(base * 1.5, base * 1.5, 0.11, 'triangle', 0.09, 0.04);
  }

  playJump() {
    this._playTone(230, 580, 0.16, 'sine', 0.15);
  }

  playLand() {
    this._playTone(130, 55, 0.09, 'triangle', 0.12);
  }

  playSlide() {
    this._playTone(360, 110, 0.15, 'triangle', 0.14);
  }

  playLane() {
    this._playTone(280, 340, 0.06, 'sine', 0.07);
  }

  playNearMiss() {
    this._playTone(420, 920, 0.12, 'sine', 0.11);
  }

  playStumble() {
    this._playTone(150, 70, 0.22, 'sawtooth', 0.16);
    this._playTone(420, 260, 0.09, 'sawtooth', 0.12, 0.1);
    this._playTone(460, 240, 0.1, 'sawtooth', 0.12, 0.22);
  }

  playTrainHorn() {
    this._playTone(220, 215, 0.35, 'sawtooth', 0.07);
    this._playTone(277, 272, 0.35, 'sawtooth', 0.06);
  }

  playPowerup() {
    this._playTone(523.25, 523.25, 0.1, 'triangle', 0.14, 0);
    this._playTone(659.25, 659.25, 0.1, 'triangle', 0.14, 0.07);
    this._playTone(783.99, 783.99, 0.12, 'triangle', 0.14, 0.14);
    this._playTone(1046.5, 1046.5, 0.22, 'sine', 0.16, 0.21);
  }

  playMystery() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this._playTone(f, f * 1.05, 0.12, 'sine', 0.12, i * 0.06);
    });
  }

  playHoverboard() {
    this._playTone(300, 720, 0.22, 'sawtooth', 0.1);
    this._playTone(600, 900, 0.2, 'sine', 0.12, 0.08);
  }

  playShieldBreak() {
    this._playTone(480, 90, 0.3, 'sawtooth', 0.18);
  }

  playCrash() {
    this.stopBeat();
    this._playTone(180, 45, 0.38, 'sawtooth', 0.22);
    this._playTone(120, 35, 0.45, 'square', 0.14, 0.04);
  }
}

window.soundEngine = new SoundEngine();
