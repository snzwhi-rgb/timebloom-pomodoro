/**
 * 蒔光番茄 — 100% 離線 Web Audio API 音效與環境白噪音引擎
 */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.ambientNodes = null;
      this.ambientGain = null;
      this.ambientType = 'none';
      this.ambientVolume = 0.35;
      this.isAmbientPlaying = false;
      this.clockTimer = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    /**
     * 播放階段結束提示音
     */
    playChime(chimeId, volume) {
      if (chimeId === 'mute' || volume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const gain = Math.min(1, Math.max(0.05, volume));

      if (chimeId === 'marimba') {
        const notes = [392.0, 493.88, 587.33, 783.99]; // G4 B4 D5 G5
        notes.forEach((freq, i) => {
          this.playTone(ctx, freq, now + i * 0.13, 0.55, 'triangle', gain * 0.42);
        });
      } else if (chimeId === 'singing-bowl') {
        this.playTone(ctx, 261.63, now, 2.8, 'sine', gain * 0.34);
        this.playTone(ctx, 523.25, now, 2.2, 'sine', gain * 0.16);
        this.playTone(ctx, 784.0, now + 0.04, 1.8, 'sine', gain * 0.09);
      } else if (chimeId === 'soft-chime') {
        const notes = [659.25, 880.0, 1046.5]; // E5 A5 C6
        notes.forEach((freq, i) => {
          this.playTone(ctx, freq, now + i * 0.11, 0.7, 'sine', gain * 0.28);
        });
      } else {
        // warm-bell (default): pentatonic wind chime
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
        notes.forEach((freq, i) => {
          this.playTone(ctx, freq, now + i * 0.14, 1.15, 'sine', gain * 0.28);
          this.playTone(ctx, freq * 2, now + i * 0.14, 0.65, 'sine', gain * 0.06);
        });
      }
    }

    playTone(ctx, freq, startTime, duration, type, peakGain) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), startTime + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    }

    /**
     * 建立雜訊 Buffer（粉紅或棕噪音）
     */
    createNoiseBuffer(ctx, color) {
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (color === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 3.2;
        }
      } else {
        // Pink noise (Paul Kellet approximation)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        }
      }
      return buffer;
    }

    /**
     * 啟動環境白噪音
     */
    startAmbient(type, volume) {
      this.stopAmbient();
      this.ambientType = type;
      this.ambientVolume = volume;

      if (!type || type === 'none') return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(
        Math.max(0.001, volume * 0.45),
        ctx.currentTime + 0.45
      );
      master.connect(ctx.destination);

      this.ambientGain = master;
      this.isAmbientPlaying = true;
      const cleanupList = [];

      if (type === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 'pink');
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.45;

        const low = ctx.createBiquadFilter();
        low.type = 'lowpass';
        low.frequency.value = 3200;

        src.connect(filter);
        filter.connect(low);
        low.connect(master);
        src.start();
        cleanupList.push(() => {
          try { src.stop(); } catch (_) {}
        });
      } else if (type === 'cafe') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 'brown');
        src.loop = true;

        const low = ctx.createBiquadFilter();
        low.type = 'lowpass';
        low.frequency.value = 540;

        const warmth = ctx.createBiquadFilter();
        warmth.type = 'peaking';
        warmth.frequency.value = 260;
        warmth.gain.value = 4;

        src.connect(low);
        low.connect(warmth);
        warmth.connect(master);
        src.start();
        cleanupList.push(() => {
          try { src.stop(); } catch (_) {}
        });
      } else if (type === 'forest') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 'pink');
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 1.1;

        // Gentle breeze LFO modulating filter frequency
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 220;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        src.connect(filter);
        filter.connect(master);
        src.start();
        lfo.start();
        cleanupList.push(() => {
          try { src.stop(); lfo.stop(); } catch (_) {}
        });
      } else if (type === 'clock') {
        let tickToggle = true;
        const playTick = () => {
          if (!this.isAmbientPlaying || !this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(tickToggle ? 920 : 740, now);
          tickToggle = !tickToggle;

          env.gain.setValueAtTime(0.001, now);
          env.gain.exponentialRampToValueAtTime(0.28, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

          osc.connect(env);
          env.connect(master);
          osc.start(now);
          osc.stop(now + 0.06);
        };
        playTick();
        this.clockTimer = global.setInterval(playTick, 1000);
        cleanupList.push(() => {
          if (this.clockTimer) {
            global.clearInterval(this.clockTimer);
            this.clockTimer = null;
          }
        });
      }

      this.ambientNodes = cleanupList;
    }

    setAmbientVolume(volume) {
      this.ambientVolume = volume;
      if (this.ambientGain && this.ctx && this.isAmbientPlaying) {
        const target = Math.max(0.0001, volume * 0.45);
        this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    }

    stopAmbient() {
      this.isAmbientPlaying = false;
      if (this.clockTimer) {
        global.clearInterval(this.clockTimer);
        this.clockTimer = null;
      }
      if (this.ambientGain && this.ctx) {
        try {
          this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
        } catch (_) {}
      }
      if (this.ambientNodes) {
        const nodes = this.ambientNodes;
        this.ambientNodes = null;
        global.setTimeout(() => {
          nodes.forEach((fn) => fn());
        }, 120);
      }
    }
  }

  global.TimeBloom = global.TimeBloom || {};
  global.TimeBloom.Audio = new SoundEngine();
})(window);
