import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class SoundService {
  private ctx: AudioContext | null = null;
  public soundEnabled = true;
  public musicEnabled = false;
  public hapticsEnabled = true;
  public profile: 'gem' | 'wood' | 'neon' | 'candy' = 'gem';

  private musicTimer: number | null = null;
  private musicStep = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseMusicTimer();
        } else if (this.musicEnabled) {
          this.startMusicTimer();
        }
      });
    }
  }

  private ensureContext(forceForMusic = false): AudioContext | null {
    if (!this.soundEnabled && !forceForMusic) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMusic(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusicTimer();
    } else {
      this.pauseMusicTimer();
    }
  }

  private startMusicTimer() {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    // Gentle relaxing pentatonic kalimba ambient loop
    const melody = [
      261.63, 329.63, 392.0, 523.25, 392.0, 329.63,
      293.66, 392.0, 440.0, 587.33, 440.0, 392.0,
      220.0, 329.63, 392.0, 493.88, 392.0, 329.63,
      261.63, 329.63, 392.0, 523.25, 659.25, 523.25,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || document.hidden) return;
      const ctx = this.ensureContext(true);
      if (!ctx || ctx.state !== 'running') return;

      const freq = melody[this.musicStep % melody.length];
      this.musicStep++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.62);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.65);
    }, 520);
  }

  private pauseMusicTimer() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.16,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public tap() {
    if (this.profile === 'wood') {
      this.playTone(240, 0.06, 'triangle', 0.14, 0, 140);
    } else if (this.profile === 'neon') {
      this.playTone(580, 0.05, 'sawtooth', 0.07, 0, 740);
    } else {
      this.playTone(520, 0.06, 'sine', 0.12, 0, 660);
    }
    this.vibrateLight();
  }

  public wheelTick() {
    this.playTone(740, 0.035, 'triangle', 0.09, 0, 520);
  }

  public pickup() {
    this.playTone(390, 0.07, 'sine', 0.11, 0, 520);
  }

  public place() {
    if (this.profile === 'wood') {
      this.playTone(190, 0.09, 'triangle', 0.22, 0, 115);
      this.playTone(380, 0.04, 'sine', 0.08, 0.01);
    } else if (this.profile === 'neon') {
      this.playTone(320, 0.09, 'triangle', 0.16, 0, 480);
    } else {
      this.playTone(290, 0.08, 'triangle', 0.18, 0, 210);
      this.playTone(680, 0.06, 'sine', 0.09, 0.01, 820);
    }
    this.vibrateLight();
  }

  public invalid() {
    this.playTone(180, 0.11, 'sawtooth', 0.08, 0, 130);
  }

  public hammerHit() {
    this.playTone(340, 0.12, 'triangle', 0.22, 0, 110);
    this.playTone(880, 0.09, 'sine', 0.14, 0.02, 1240);
    this.vibrateMedium();
  }

  public lineClear(linesCount: number, comboStreak: number) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const baseIdx = Math.min(scale.length - 3, Math.max(0, comboStreak - 1));
    const wave: OscillatorType = this.profile === 'neon' ? 'triangle' : 'sine';

    const notes = Math.min(5, linesCount + 2);
    for (let i = 0; i < notes; i++) {
      const freq = scale[(baseIdx + i) % scale.length] * (i >= 3 ? 1.25 : 1);
      this.playTone(freq, 0.22, wave, 0.16, i * 0.055);
    }
    this.vibrateMedium();
  }

  public bombBlast() {
    this.playTone(150, 0.32, 'sawtooth', 0.2, 0, 42);
    this.playTone(95, 0.36, 'triangle', 0.24, 0.02, 35);
    this.vibrateHeavy();
  }

  public jackpot() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.3, 'triangle', 0.19, idx * 0.075);
    });
    this.vibrateSuccess();
  }

  public levelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.18, idx * 0.09);
    });
    this.vibrateSuccess();
  }

  public gameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'sine', 0.14, idx * 0.1);
    });
  }

  public vibrateLight() {
    if (!this.hapticsEnabled) return;
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
  }

  public vibrateMedium() {
    if (!this.hapticsEnabled) return;
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(18);
    }
  }

  public vibrateHeavy() {
    if (!this.hapticsEnabled) return;
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([25, 30, 35]);
    }
  }

  public vibrateSuccess() {
    if (!this.hapticsEnabled) return;
    if (Capacitor.isNativePlatform()) {
      Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    }
  }
}

export const sound = new SoundService();
