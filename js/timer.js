/**
 * 蒔光番茄 — 彈性番茄鐘計時核心（真實時間戳防飄移 + Wake Lock）
 */
(function (global) {
  'use strict';

  class PomodoroTimer {
    constructor(options) {
      this.getSettings = options.getSettings;
      this.onTick = options.onTick || (() => {});
      this.onComplete = options.onComplete || (() => {});
      this.onStateChange = options.onStateChange || (() => {});

      this.mode = 'focus'; // 'focus' | 'shortBreak' | 'longBreak'
      this.isRunning = false;
      this.hasStartedCurrent = false;
      this.totalSeconds = 25 * 60;
      this.remainingSeconds = 25 * 60;
      this.endTimestamp = null;
      this.intervalId = null;
      this.wakeLock = null;
      this.currentSeedPlant = null;
    }

    getDurationForMode(mode) {
      const s = this.getSettings();
      if (mode === 'shortBreak') return s.shortBreakMinutes * 60;
      if (mode === 'longBreak') return s.longBreakMinutes * 60;
      return s.focusMinutes * 60;
    }

    initFromSettings() {
      this.totalSeconds = this.getDurationForMode(this.mode);
      this.remainingSeconds = this.totalSeconds;
      this.hasStartedCurrent = false;
      this.isRunning = false;
      this.endTimestamp = null;
      this.currentSeedPlant = null;
      this.emitState();
    }

    setMode(mode, opts) {
      const preserveSeed = opts && opts.preserveSeed;
      this.stopInterval();
      this.releaseWakeLock();
      this.mode = mode;
      this.isRunning = false;
      this.hasStartedCurrent = false;
      this.totalSeconds = this.getDurationForMode(mode);
      this.remainingSeconds = this.totalSeconds;
      this.endTimestamp = null;
      if (!preserveSeed) {
        this.currentSeedPlant = null;
      }
      this.emitState();
    }

    syncDurationsIfIdle() {
      if (!this.isRunning && !this.hasStartedCurrent) {
        this.totalSeconds = this.getDurationForMode(this.mode);
        this.remainingSeconds = this.totalSeconds;
        this.emitState();
      }
    }

    start() {
      if (this.isRunning) return;
      if (this.remainingSeconds <= 0) {
        this.remainingSeconds = this.totalSeconds;
      }
      if (this.mode === 'focus' && !this.currentSeedPlant) {
        this.currentSeedPlant = global.TimeBloom.Plants.rollMysteryPlant();
      }

      this.isRunning = true;
      this.hasStartedCurrent = true;
      this.endTimestamp = Date.now() + this.remainingSeconds * 1000;

      this.requestWakeLock();
      this.startInterval();
      this.emitState();
    }

    pause() {
      if (!this.isRunning) return;
      this.updateRemaining();
      this.isRunning = false;
      this.endTimestamp = null;
      this.stopInterval();
      this.releaseWakeLock();
      this.emitState();
    }

    toggle() {
      if (this.isRunning) {
        this.pause();
      } else {
        this.start();
      }
    }

    reset() {
      const hadSeed = this.mode === 'focus' && this.hasStartedCurrent;
      this.stopInterval();
      this.releaseWakeLock();
      this.isRunning = false;
      this.hasStartedCurrent = false;
      this.totalSeconds = this.getDurationForMode(this.mode);
      this.remainingSeconds = this.totalSeconds;
      this.endTimestamp = null;
      this.currentSeedPlant = null;
      this.emitState();
      return { cancelledPlanting: hadSeed };
    }

    getElapsedSeconds() {
      return Math.max(0, Math.round(this.totalSeconds - this.remainingSeconds));
    }

    getProgress() {
      if (this.totalSeconds <= 0) return 0;
      return Math.min(1, Math.max(0, 1 - this.remainingSeconds / this.totalSeconds));
    }

    startInterval() {
      this.stopInterval();
      this.intervalId = global.setInterval(() => this.tick(), 200);
    }

    stopInterval() {
      if (this.intervalId) {
        global.clearInterval(this.intervalId);
        this.intervalId = null;
      }
    }

    updateRemaining() {
      if (!this.endTimestamp) return;
      const diffMs = this.endTimestamp - Date.now();
      this.remainingSeconds = Math.max(0, diffMs / 1000);
    }

    tick() {
      if (!this.isRunning) return;
      this.updateRemaining();
      this.onTick(this.getSnapshot());

      if (this.remainingSeconds <= 0) {
        this.stopInterval();
        this.releaseWakeLock();
        const completedMode = this.mode;
        const completedPlant = this.currentSeedPlant;
        const durationMinutes = Math.max(1, Math.round(this.totalSeconds / 60));

        this.isRunning = false;
        this.hasStartedCurrent = false;
        this.endTimestamp = null;
        this.remainingSeconds = 0;

        this.onComplete({
          mode: completedMode,
          plant: completedPlant,
          durationMinutes
        });
      }
    }

    async requestWakeLock() {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          this.wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch (_) {
        // Silently ignore unsupported or denied wake lock
      }
    }

    releaseWakeLock() {
      if (this.wakeLock) {
        try {
          this.wakeLock.release();
        } catch (_) {}
        this.wakeLock = null;
      }
    }

    getSnapshot() {
      return {
        mode: this.mode,
        isRunning: this.isRunning,
        hasStartedCurrent: this.hasStartedCurrent,
        totalSeconds: this.totalSeconds,
        remainingSeconds: this.remainingSeconds,
        progress: this.getProgress(),
        currentSeedPlant: this.currentSeedPlant
      };
    }

    emitState() {
      const snap = this.getSnapshot();
      this.onStateChange(snap);
      this.onTick(snap);
    }
  }

  function formatMMSS(totalSeconds) {
    const secs = Math.max(0, Math.ceil(totalSeconds));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  global.TimeBloom = global.TimeBloom || {};
  global.TimeBloom.Timer = {
    PomodoroTimer,
    formatMMSS
  };
})(window);
