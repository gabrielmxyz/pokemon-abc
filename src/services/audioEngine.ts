export interface AudioStatusUpdate {
  cryStatus: 'idle' | 'playing' | 'played' | 'fallback-speech' | 'error';
  cryDetail: string;
  speechSupport: 'available' | 'unavailable';
  webAudioState: string;
}

class SoundController {
  private audioCtx: AudioContext | null = null;
  private activeCry: HTMLAudioElement | null = null;
  private statusListener: ((update: Partial<AudioStatusUpdate>) => void) | null = null;

  public setStatusListener(listener: (update: Partial<AudioStatusUpdate>) => void) {
    this.statusListener = listener;
  }

  public isSpeechSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getWebAudioState(): string {
    if (typeof window === 'undefined') return 'unavailable';
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return 'unavailable';
    return this.audioCtx ? this.audioCtx.state : 'ready';
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      if (!this.audioCtx) {
        this.audioCtx = new Ctor();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      this.emit({ webAudioState: this.audioCtx.state });
      return this.audioCtx;
    } catch {
      this.emit({ webAudioState: 'error' });
      return null;
    }
  }

  private emit(update: Partial<AudioStatusUpdate>) {
    this.statusListener?.(update);
  }

  public stopAll(): void {
    if (this.activeCry) {
      try {
        this.activeCry.pause();
        this.activeCry.currentTime = 0;
      } catch {
        // Ignore media stop issues
      }
      this.activeCry = null;
    }
    if (this.isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancel issues
      }
    }
  }

  public playTapTone(freq = 520): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // Ignore Web Audio errors
    }
  }

  public playCelebrationChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      const baseTime = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = baseTime + idx * 0.085;
        osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    } catch {
      // Ignore Web Audio errors
    }
  }

  public speakText(text: string): boolean {
    if (!this.isSpeechSupported()) {
      this.emit({ speechSupport: 'unavailable' });
      this.playTapTone(440);
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.88;
      utter.pitch = 1.08;
      utter.volume = 1;
      window.speechSynthesis.speak(utter);
      this.emit({ speechSupport: 'available' });
      return true;
    } catch {
      this.playTapTone(440);
      return false;
    }
  }

  public async playPokemonCry(cryUrl: string, pokemonName: string, letter: string): Promise<'cry' | 'fallback'> {
    this.stopAll();
    this.ensureContext();
    this.emit({ cryStatus: 'playing', cryDetail: `Loading ${pokemonName} cry (.ogg)` });

    try {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.volume = 0.55;
      audio.src = cryUrl;
      this.activeCry = audio;

      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          reject(new Error('Cry audio timed out'));
        }, 4500);

        const cleanup = () => {
          window.clearTimeout(timer);
          audio.removeEventListener('canplay', onCanPlay);
          audio.removeEventListener('error', onError);
        };

        const onCanPlay = () => {
          cleanup();
          resolve();
        };
        const onError = () => {
          cleanup();
          reject(new Error('Cry file unavailable or unsupported (.ogg)'));
        };

        audio.addEventListener('canplay', onCanPlay, { once: true });
        audio.addEventListener('error', onError, { once: true });
        audio.load();
      });

      if (this.activeCry !== audio) {
        return 'cry';
      }

      await audio.play();
      this.emit({
        cryStatus: 'played',
        cryDetail: `Played ${pokemonName} cry (.ogg)`,
      });
      return 'cry';
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Playback blocked';
      this.emit({
        cryStatus: 'fallback-speech',
        cryDetail: `Fallback speech (${reason})`,
      });
      const spoke = this.speakText(`${letter} is for ${pokemonName}!`);
      if (!spoke) {
        this.playCelebrationChime();
      }
      return 'fallback';
    }
  }
}

export const soundController = new SoundController();
