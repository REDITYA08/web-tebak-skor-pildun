/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Sound Synthesizer using Web Audio API
class AudioSynthesizer {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Double-tone referee whistle (short-short-long)
  playWhistle() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const whistlePattern = [
        { start: 0, duration: 0.15, freq: 880 },
        { start: 0.2, duration: 0.15, freq: 880 },
        { start: 0.4, duration: 0.4, freq: 930 }
      ];

      whistlePattern.forEach((w) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(w.freq, now + w.start);
        
        // Whistle vibrato effect
        osc.frequency.linearRampToValueAtTime(w.freq + 20, now + w.start + w.duration);

        gain.gain.setValueAtTime(0, now + w.start);
        gain.gain.linearRampToValueAtTime(0.3, now + w.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + w.start + w.duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + w.start);
        osc.stop(now + w.start + w.duration);
      });
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  // Classic retro arcade coin chime
  playCoin() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Note 1 (E6) then Note 2 (B6)
      const notes = [
        { time: 0, freq: 1318.51, duration: 0.1 },
        { time: 0.08, freq: 1975.53, duration: 0.25 }
      ];

      notes.forEach((n) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.time);

        gain.gain.setValueAtTime(0, now + n.time);
        gain.gain.linearRampToValueAtTime(0.25, now + n.time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + n.time);
        osc.stop(now + n.time + n.duration);
      });
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  // Goal celebration synth chime (rising arpeggio)
  playGoalCheer() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((f, index) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + index * 0.1);

        // Low-pass filter for warmer sound
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);

        gain.gain.setValueAtTime(0, now + index * 0.1);
        gain.gain.linearRampToValueAtTime(0.15, now + index * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.1 + 0.3);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + index * 0.1);
        osc.stop(now + index * 0.1 + 0.35);
      });
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  // Error buzz sound
  playError() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.25);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }
}

export const synth = new AudioSynthesizer();
