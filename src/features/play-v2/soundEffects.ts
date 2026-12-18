/**
 * Efectos sonoros opcionales con Web Audio API (activados tras gesto del usuario).
 * No requiere archivos externos ni servicios de audio de terceros.
 */
class PlayV2SoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(freq: number, durationSec: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playCue(cue: 'unlock' | 'correct' | 'wrong' | 'suspense' | 'hora_loca' | 'podium' | 'reveal', enabled = true) {
    if (!enabled) return;
    try {
      switch (cue) {
        case 'unlock':
          this.playTone(523.25, 0.25, 'triangle', 0.07, 0);
          this.playTone(659.25, 0.25, 'triangle', 0.07, 0.12);
          this.playTone(783.99, 0.45, 'sine', 0.09, 0.24);
          break;
        case 'correct':
          this.playTone(587.33, 0.18, 'sine', 0.08, 0);
          this.playTone(880, 0.32, 'sine', 0.09, 0.11);
          break;
        case 'wrong':
          this.playTone(220, 0.22, 'sawtooth', 0.04, 0);
          this.playTone(185, 0.28, 'sawtooth', 0.04, 0.14);
          break;
        case 'suspense':
          this.playTone(293.66, 0.35, 'triangle', 0.06, 0);
          this.playTone(311.13, 0.35, 'triangle', 0.06, 0.28);
          this.playTone(329.63, 0.45, 'triangle', 0.07, 0.56);
          break;
        case 'hora_loca':
          this.playTone(440, 0.16, 'triangle', 0.09, 0);
          this.playTone(554.37, 0.16, 'triangle', 0.09, 0.12);
          this.playTone(659.25, 0.22, 'triangle', 0.1, 0.24);
          this.playTone(880, 0.45, 'sine', 0.11, 0.38);
          break;
        case 'podium':
        case 'reveal':
          this.playTone(392, 0.25, 'sine', 0.07, 0);
          this.playTone(493.88, 0.25, 'sine', 0.08, 0.18);
          this.playTone(587.33, 0.32, 'sine', 0.08, 0.36);
          this.playTone(783.99, 0.65, 'triangle', 0.1, 0.55);
          break;
      }
    } catch {
      // Silencio seguro si el navegador bloquea audio antes del gesto
    }
  }
}

export const playV2Sound = new PlayV2SoundEngine();
