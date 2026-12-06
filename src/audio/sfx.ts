class SoundEffects {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'square', gainVal = 0.04, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  click() {
    this.playTone(520, 0.05, 'triangle', 0.035);
  }

  place() {
    this.playTone(330, 0.06, 'square', 0.03);
    this.playTone(494, 0.08, 'square', 0.03, 0.05);
  }

  error() {
    this.playTone(190, 0.12, 'sawtooth', 0.035);
  }

  cash() {
    this.playTone(659, 0.07, 'triangle', 0.04);
    this.playTone(987, 0.14, 'triangle', 0.04, 0.06);
  }

  fanfare() {
    this.playTone(523, 0.1, 'square', 0.035, 0);
    this.playTone(659, 0.1, 'square', 0.035, 0.09);
    this.playTone(784, 0.1, 'square', 0.035, 0.18);
    this.playTone(1046, 0.24, 'square', 0.04, 0.27);
  }
}

export const sfx = new SoundEffects();
