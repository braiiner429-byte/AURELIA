/**
 * AudioManager centralizado para evitar que varias pistas se reproduzcan simultáneamente.
 * Soporta entrada/salida gradual (fade), volumen, bucle y detención limpia al salir.
 * Nunca inicia reproducción automática sin interacción previa del usuario.
 */

type Listener = (state: AudioManagerState) => void;

export interface AudioManagerState {
  src: string | null;
  isPlaying: boolean;
  volume: number;
  loop: boolean;
  mutedByGuest: boolean;
  error: string | null;
}

class AureviaAudioManager {
  private audio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private listeners = new Set<Listener>();
  private state: AudioManagerState = {
    src: null,
    isPlaying: false,
    volume: 0.35,
    loop: true,
    mutedByGuest: false,
    error: null,
  };

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => {
      this.listeners.delete(fn);
    };
  }

  getState(): AudioManagerState {
    return { ...this.state };
  }

  private emit() {
    const snapshot = { ...this.state };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeTo(targetVol: number, durationMs = 600, onDone?: () => void) {
    if (!this.audio) {
      onDone?.();
      return;
    }
    this.clearFade();
    const steps = 10;
    const stepMs = Math.max(25, Math.floor(durationMs / steps));
    const startVol = this.audio.volume;
    const delta = (targetVol - startVol) / steps;
    let count = 0;

    this.fadeTimer = window.setInterval(() => {
      count += 1;
      if (!this.audio) {
        this.clearFade();
        return;
      }
      if (count >= steps) {
        this.audio.volume = Math.max(0, Math.min(1, targetVol));
        this.clearFade();
        onDone?.();
      } else {
        this.audio.volume = Math.max(0, Math.min(1, this.audio.volume + delta));
      }
    }, stepMs);
  }

  async play(
    src: string,
    options: { volume?: number; loop?: boolean; fadeIn?: boolean } = {},
  ): Promise<boolean> {
    const targetVol = options.volume ?? this.state.volume;
    const loop = options.loop ?? true;
    const fadeIn = options.fadeIn ?? true;

    // Si la misma pista ya está sonando, evitar duplicados y solo sincronizar volumen/bucle
    if (this.audio && this.state.src === src && this.state.isPlaying && !this.audio.paused) {
      this.audio.loop = loop;
      this.setVolume(targetVol);
      return true;
    }

    // Detener cualquier pista anterior para garantizar reproducción única
    if (this.audio && this.state.src !== src) {
      this.stopImmediate();
    }

    try {
      if (!this.audio) {
        const el = new Audio(src);
        el.loop = loop;
        el.volume = fadeIn ? 0 : targetVol;
        el.onended = () => {
          if (!el.loop) {
            this.state = { ...this.state, isPlaying: false };
            this.emit();
          }
        };
        this.audio = el;
      } else {
        this.audio.loop = loop;
      }

      await this.audio.play();
      this.state = {
        ...this.state,
        src,
        isPlaying: true,
        volume: targetVol,
        loop,
        mutedByGuest: false,
        error: null,
      };
      this.emit();

      if (fadeIn) {
        this.fadeTo(targetVol, 700);
      } else if (this.audio) {
        this.audio.volume = targetVol;
      }
      return true;
    } catch {
      this.state = {
        ...this.state,
        isPlaying: false,
        error: 'No se pudo reproducir la pista de audio en este momento.',
      };
      this.emit();
      return false;
    }
  }

  pause(fadeOut = true) {
    if (!this.audio) return;
    if (fadeOut) {
      this.fadeTo(0, 450, () => {
        this.audio?.pause();
        this.state = { ...this.state, isPlaying: false };
        this.emit();
      });
    } else {
      this.audio.pause();
      this.state = { ...this.state, isPlaying: false };
      this.emit();
    }
  }

  stopImmediate() {
    this.clearFade();
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    this.state = { ...this.state, src: null, isPlaying: false };
    this.emit();
  }

  setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.state = { ...this.state, volume: clamped };
    if (this.audio && this.state.isPlaying) {
      this.audio.volume = clamped;
    }
    this.emit();
  }

  markMutedByGuest() {
    this.stopImmediate();
    this.state = { ...this.state, mutedByGuest: true };
    this.emit();
  }
}

export const audioManager = new AureviaAudioManager();
