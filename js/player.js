export const audioSources = [
  { url: './assets/audio/voice.mp3', type: 'audio/mpeg', label: 'voice.mp3' },
  { url: './assets/audio/voice.m4a', type: 'audio/mp4', label: 'voice.m4a' }
];

function decodeAudioBuffer(ctx, arrayBuffer) {
  return new Promise((resolve, reject) => {
    const maybePromise = ctx.decodeAudioData(arrayBuffer.slice(0), resolve, reject);
    if (maybePromise?.then) maybePromise.then(resolve, reject);
  });
}

export function createAudioPlayer(audioEl, options = {}) {
  const volumeMultiplier = options.volumeMultiplier || 2;

  return {
    buffer: null,
    ctx: null,
    gainNode: null,
    source: null,
    usingFallback: false,
    fallbackReady: false,
    loadPromise: null,
    startedAt: 0,
    pausedAt: 0,
    duration: 0,
    activeSourceLabel: audioSources[0].url,
    _isPlaying: false,

    get isPlaying() {
      return this.usingFallback ? !audioEl.paused : this._isPlaying;
    },

    setStatus(status) {
      options.onStatus?.(status);
    },

    async ensureContext({ resume = true } = {}) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) throw new Error('当前浏览器不支持 Web Audio AudioContext');
      if (!this.ctx) {
        this.ctx = new AudioContextCtor();
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.value = volumeMultiplier;
        this.gainNode.connect(this.ctx.destination);
      }
      this.gainNode.gain.value = volumeMultiplier;
      if (resume && this.ctx.state === 'suspended') await this.ctx.resume();
      return this.ctx;
    },

    async loadWebAudioBuffer() {
      this.setStatus('web audio loading');
      const ctx = await this.ensureContext({ resume: false });
      const errors = [];

      for (const item of audioSources) {
        try {
          const response = await fetch(item.url, { cache: 'no-store' });
          if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
          const arrayBuffer = await response.arrayBuffer();
          this.buffer = await decodeAudioBuffer(ctx, arrayBuffer);
          this.duration = this.buffer.duration;
          this.usingFallback = false;
          this.fallbackReady = false;
          this.activeSourceLabel = item.url;
          this.setStatus(`web audio ready ${item.label}`);
          return;
        } catch (error) {
          errors.push(`${item.label}: ${error.message}`);
          console.error(`[Web Audio 音频解码失败] ${item.url}`, error);
        }
      }

      throw new Error(errors.join(' / ') || 'Web Audio 音频加载失败');
    },

    async loadFallback() {
      this.setStatus('fallback loading');
      const fallbackSource = audioSources.find((item) => item.label === 'voice.m4a') || audioSources[0];
      audioEl.src = fallbackSource.url;
      audioEl.preload = 'metadata';
      audioEl.load();

      await new Promise((resolve, reject) => {
        const cleanup = () => {
          audioEl.removeEventListener('loadedmetadata', handleLoaded);
          audioEl.removeEventListener('error', handleError);
        };
        const handleLoaded = () => {
          cleanup();
          resolve();
        };
        const handleError = () => {
          cleanup();
          reject(new Error('fallback audio metadata 加载失败'));
        };
        if (audioEl.readyState >= 1) {
          cleanup();
          resolve();
        } else {
          audioEl.addEventListener('loadedmetadata', handleLoaded, { once: true });
          audioEl.addEventListener('error', handleError, { once: true });
        }
      });

      this.usingFallback = true;
      this.fallbackReady = true;
      this.duration = Number.isFinite(audioEl.duration) ? audioEl.duration : this.duration;
      this.activeSourceLabel = fallbackSource.url;
      this.setStatus('audio fallback');
    },

    async load() {
      if (this.buffer || this.fallbackReady) return;
      if (this.loadPromise) return this.loadPromise;

      this.loadPromise = this.loadWebAudioBuffer()
        .catch((error) => {
          console.error('[Web Audio 加载失败，尝试 audio fallback]', error);
          return this.loadFallback().catch((fallbackError) => {
            options.onError?.(fallbackError);
            throw fallbackError;
          });
        })
        .finally(() => {
          this.loadPromise = null;
        });

      return this.loadPromise;
    },

    createSource() {
      const node = this.ctx.createBufferSource();
      node.buffer = this.buffer;
      node.connect(this.gainNode);
      node.onended = () => {
        if (this.source !== node) return;
        this.source = null;
        this._isPlaying = false;
        this.pausedAt = this.duration;
        options.onEnded?.();
      };
      return node;
    },

    stopSource() {
      if (!this.source) return;
      const node = this.source;
      this.source = null;
      node.onended = null;
      try { node.stop(0); } catch (error) {}
      try { node.disconnect(); } catch (error) {}
    },

    restartSource() {
      if (!this.buffer) return;
      const startOffset = Math.max(0, Math.min(this.duration - 0.001, this.pausedAt));
      this.stopSource();
      this.source = this.createSource();
      this.startedAt = this.ctx.currentTime - startOffset;
      this._isPlaying = true;
      this.source.start(0, startOffset);
    },

    async play() {
      await this.load();

      if (this.usingFallback) {
        const promise = audioEl.play();
        if (promise?.then) await promise;
        return;
      }

      const ctx = await this.ensureContext();
      this.ctx = ctx;
      if (this._isPlaying) return;
      if (this.pausedAt >= this.duration - 0.02) this.pausedAt = 0;
      this.restartSource();
    },

    pause() {
      if (this.usingFallback) {
        audioEl.pause();
        return;
      }
      if (!this._isPlaying) return;
      this.pausedAt = this.getCurrentTime();
      this._isPlaying = false;
      this.stopSource();
    },

    seek(time) {
      const duration = this.getDuration() || Infinity;
      const nextTime = Math.max(0, Math.min(duration, Number.isFinite(Number(time)) ? Number(time) : 0));
      this.pausedAt = nextTime;

      if (this.usingFallback) {
        audioEl.currentTime = nextTime;
      } else if (this._isPlaying) {
        this.restartSource();
      }

      return nextTime;
    },

    getDuration() {
      if (this.usingFallback && Number.isFinite(audioEl.duration)) return audioEl.duration;
      return this.duration;
    },

    getCurrentTime() {
      if (this.usingFallback) return audioEl.currentTime || 0;
      if (!this._isPlaying || !this.ctx) return this.pausedAt || 0;
      return Math.min(this.duration || Infinity, Math.max(0, this.ctx.currentTime - this.startedAt));
    },

    getGainValue() {
      return this.gainNode ? this.gainNode.gain.value : volumeMultiplier;
    },

    getSourceLabel() {
      return this.activeSourceLabel;
    }
  };
}
