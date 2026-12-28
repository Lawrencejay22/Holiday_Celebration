(() => {
  "use strict";

  const DEFAULT_TRACKS = [
    {
      id: "christmas-rap",
      title: "Christmas Rap (Upbeat Remix)",
      desc: "Kevin MacLeod (Incompetech) • Sleigh Bells & Beat Remix",
      badge: "MP3 • Remix",
      url: "https://commons.wikimedia.org/wiki/Special:FilePath/Christmas_Rap_(ISRC_USUAN1500080).mp3"
    },
    {
      id: "jingle-bells",
      title: "Jingle Bells",
      desc: "Kevin MacLeod (Incompetech) • Studio Holiday Band",
      badge: "MP3 • CC-BY",
      url: "https://commons.wikimedia.org/wiki/Special:FilePath/Jingle_Bells_(ISRC_USUAN1100187).mp3"
    },
    {
      id: "we-wish",
      title: "We Wish You a Merry Christmas",
      desc: "Kevin MacLeod (Incompetech) • Orchestral Arrangement",
      badge: "MP3 • CC-BY",
      url: "https://commons.wikimedia.org/wiki/Special:FilePath/We_Wish_you_a_Merry_Christmas_(ISRC_USUAN1100369).mp3"
    },
    {
      id: "silent-night",
      title: "Silent Night",
      desc: "Kevin MacLeod (Incompetech) • Warm Strings & Celesta",
      badge: "MP3 • CC-BY",
      url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/42/Silent_Night_%28Kevin_MacLeod%29_%28ISRC_USUAN1100075%29.oga/Silent_Night_%28Kevin_MacLeod%29_%28ISRC_USUAN1100075%29.oga.mp3"
    },
    {
      id: "deck-the-halls",
      title: "Deck the Halls",
      desc: "Kevin MacLeod (Incompetech) • Festive Instrumental",
      badge: "MP3 • CC-BY",
      url: "https://commons.wikimedia.org/wiki/Special:FilePath/Deck_the_Halls_B_(ISRC_USUAN1100368).mp3"
    },
    {
      id: "auld-lang-syne",
      title: "Auld Lang Syne (New Year's Eve)",
      desc: "Les Deux Love Orchestra • Live Band Recording",
      badge: "OGG • CC-BY",
      url: "https://commons.wikimedia.org/wiki/Special:FilePath/Auld_Lang_Syne_New_Year's_Eve.ogg",
      fallbackUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Auld_Lang_Syne.ogg"
    }
  ];

  const DELETED_STORAGE_KEY = "holiday_tv_deleted_tracks";

  function loadDeletedTrackIds() {
    try {
      const raw = localStorage.getItem(DELETED_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveDeletedTrackIds(idSet) {
    try {
      localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(Array.from(idSet)));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  class FestiveAudioEngine {
    constructor() {
      this.deletedIds = loadDeletedTrackIds();
      this.tracks = DEFAULT_TRACKS
        .filter((t) => !this.deletedIds.has(t.id))
        .map((t) => ({ ...t }));
      this.trackIndex = 0;

      // Real HTML5 Audio player for studio MP3/OGG & user local files
      this.audioEl = new Audio();
      this.audioEl.preload = "metadata";

      this.isPlaying = false;
      this.isMuted = true;
      this.volume = 0.7;
      this.isLoading = false;
      this.errorMessage = "";
      this.triedFallback = false;
      this.onChange = null;
      this.onProgress = null;

      // Web Audio context for realistic firework sound effects
      this.ctx = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
      this.fireworksSoundEnabled = true;

      this.bindAudioEvents();
      this.loadTrackSource(0);
      this.syncMediaSettings();
    }

    bindAudioEvents() {
      this.audioEl.addEventListener("loadstart", () => {
        this.isLoading = true;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("canplay", () => {
        this.isLoading = false;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("playing", () => {
        this.isPlaying = true;
        this.isLoading = false;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("pause", () => {
        if (!this.audioEl.ended) {
          this.isPlaying = false;
          this.emitChange();
        }
      });

      this.audioEl.addEventListener("ended", () => {
        this.nextTrack(true);
      });

      this.audioEl.addEventListener("timeupdate", () => {
        this.emitProgress();
      });

      this.audioEl.addEventListener("loadedmetadata", () => {
        this.emitProgress();
      });

      this.audioEl.addEventListener("error", () => {
        const current = this.getCurrentTrack();
        if (current?.fallbackUrl && !this.triedFallback) {
          this.triedFallback = true;
          this.audioEl.src = current.fallbackUrl;
          if (this.isPlaying) {
            this.audioEl.play().catch(() => {});
          }
          return;
        }
        this.isLoading = false;
        this.isPlaying = false;
        this.errorMessage = "Stream unavailable offline — connect to Wi-Fi or load your own MP3 files.";
        this.emitChange();
      });
    }

    getTracks() {
      return this.tracks;
    }

    getCurrentTrack() {
      if (!this.tracks.length) {
        return {
          id: "empty",
          title: "Playlist is empty",
          desc: "Click Add Own MP3s to load songs from your device",
          badge: "Empty",
          url: ""
        };
      }
      return this.tracks[this.trackIndex] || this.tracks[0];
    }

    loadTrackSource(index) {
      if (!this.tracks.length) {
        this.trackIndex = 0;
        this.audioEl.pause();
        this.audioEl.removeAttribute("src");
        this.audioEl.load();
        this.isPlaying = false;
        this.emitProgress();
        return;
      }
      const safeIndex = ((index % this.tracks.length) + this.tracks.length) % this.tracks.length;
      this.trackIndex = safeIndex;
      this.triedFallback = false;
      this.errorMessage = "";
      const track = this.getCurrentTrack();
      if (track && this.audioEl.src !== track.url) {
        this.audioEl.src = track.url;
        this.audioEl.load();
      }
      this.emitProgress();
    }

    removeTrack(index) {
      if (index < 0 || index >= this.tracks.length) return false;
      const wasPlaying = this.isPlaying;
      const [removed] = this.tracks.splice(index, 1);
      if (removed?.url && removed.url.startsWith("blob:")) {
        URL.revokeObjectURL(removed.url);
      } else if (removed?.id) {
        this.deletedIds.add(removed.id);
        saveDeletedTrackIds(this.deletedIds);
      }

      if (!this.tracks.length) {
        this.loadTrackSource(0);
        this.emitChange();
        return true;
      }

      if (index < this.trackIndex) {
        this.trackIndex -= 1;
        this.emitChange();
        return true;
      }

      if (index === this.trackIndex) {
        const nextIdx = Math.min(index, this.tracks.length - 1);
        this.loadTrackSource(nextIdx);
        if (wasPlaying) {
          this.play();
          return true;
        }
      }

      this.emitChange();
      return true;
    }

    addLocalFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name));
      if (!files.length) return 0;

      const firstNewIndex = this.tracks.length;
      files.forEach((file) => {
        const cleanTitle = file.name.replace(/\.[^.]+$/, "");
        this.tracks.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanTitle,
          desc: "Local Audio File (From Your Device)",
          badge: "Local MP3",
          url: URL.createObjectURL(file)
        });
      });

      this.selectTrack(firstNewIndex, true);
      return files.length;
    }

    syncMediaSettings() {
      this.audioEl.volume = this.volume;
      this.audioEl.muted = this.isMuted;
      if (this.ctx && this.sfxGain) {
        const sfxTarget = this.fireworksSoundEnabled ? Math.max(0.2, this.volume) : 0;
        this.sfxGain.gain.setTargetAtTime(sfxTarget, this.ctx.currentTime, 0.03);
      }
    }

    async play() {
      if (!this.tracks.length) {
        this.isPlaying = false;
        this.errorMessage = "Playlist is empty — click Add Own MP3s to load songs.";
        this.emitChange();
        return false;
      }
      if (!this.audioEl.src) {
        this.loadTrackSource(this.trackIndex);
      }
      this.syncMediaSettings();
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.errorMessage = "";
        this.emitChange();
        return true;
      } catch (err) {
        this.isPlaying = false;
        if (err && err.name === "NotAllowedError") {
          this.errorMessage = "Click Play Music or Unmute to allow audio playback.";
        }
        this.emitChange();
        return false;
      }
    }

    pause() {
      this.audioEl.pause();
      this.isPlaying = false;
      this.emitChange();
    }

    async togglePlay() {
      if (this.isPlaying && !this.audioEl.paused) {
        this.pause();
      } else {
        if (this.isMuted) {
          this.isMuted = false;
        }
        await this.play();
      }
    }

    async setMuted(muted) {
      this.isMuted = Boolean(muted);
      this.syncMediaSettings();
      if (!this.isMuted && this.audioEl.paused) {
        await this.play();
        return;
      }
      this.emitChange();
    }

    async toggleMute() {
      await this.setMuted(!this.isMuted);
    }

    setVolume(value) {
      const clamped = Math.max(0, Math.min(1, value));
      this.volume = clamped;
      if (clamped > 0 && this.isMuted && this.isPlaying) {
        this.isMuted = false;
      }
      this.syncMediaSettings();
      this.emitChange();
    }

    seekToRatio(ratio) {
      const duration = this.audioEl.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const clamped = Math.max(0, Math.min(1, ratio));
      this.audioEl.currentTime = clamped * duration;
      this.emitProgress();
    }

    selectTrack(index, autoPlay = false) {
      this.loadTrackSource(index);
      if (autoPlay) {
        this.isMuted = false;
        this.play();
        return;
      }
      this.emitChange();
    }

    selectTrackById(id, autoPlay = false) {
      const idx = this.tracks.findIndex((t) => t.id === id);
      if (idx !== -1) {
        this.selectTrack(idx, autoPlay);
      }
    }

    nextTrack(forcePlay = this.isPlaying) {
      this.selectTrack(this.trackIndex + 1, forcePlay);
    }

    prevTrack() {
      this.selectTrack(this.trackIndex - 1, this.isPlaying);
    }

    getProgress() {
      const currentTime = Number.isFinite(this.audioEl.currentTime) ? this.audioEl.currentTime : 0;
      const duration = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
      return { currentTime, duration };
    }

    // --- Firework SFX Web Audio Synthesizer ---
    ensureContext() {
      if (this.ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.fireworksSoundEnabled ? Math.max(0.25, this.volume) : 0;
      this.sfxGain.connect(this.ctx.destination);

      const bufferSize = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return true;
    }

    async unlockAudio() {
      if (!this.ensureContext()) return false;
      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }
      this.syncMediaSettings();
      return true;
    }

    setFireworksSoundEnabled(enabled) {
      this.fireworksSoundEnabled = Boolean(enabled);
      this.syncMediaSettings();
    }

    playFireworkLaunch() {
      if (!this.fireworksSoundEnabled || !this.ctx || this.ctx.state !== "running" || !this.sfxGain || !this.noiseBuffer) {
        return;
      }
      const now = this.ctx.currentTime;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.Q.value = 3.2;
      bandpass.frequency.setValueAtTime(550, now);
      bandpass.frequency.exponentialRampToValueAtTime(1950, now + 0.38);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.sfxGain);

      noise.start(now);
      noise.stop(now + 0.44);
    }

    playFireworkBurst() {
      if (!this.fireworksSoundEnabled || !this.ctx || this.ctx.state !== "running" || !this.sfxGain || !this.noiseBuffer) {
        return;
      }
      const now = this.ctx.currentTime;

      const subOsc = this.ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(135 + Math.random() * 25, now);
      subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.32);

      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.42, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);
      subOsc.start(now);
      subOsc.stop(now + 0.45);

      const burst = this.ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(1800, now);
      lowpass.frequency.exponentialRampToValueAtTime(220, now + 0.75);

      const burstGain = this.ctx.createGain();
      burstGain.gain.setValueAtTime(0.38, now);
      burstGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      burst.connect(lowpass);
      lowpass.connect(burstGain);
      burstGain.connect(this.sfxGain);
      burst.start(now);
      burst.stop(now + 0.82);

      for (let i = 0; i < 3; i++) {
        const delay = 0.09 + i * 0.08 + Math.random() * 0.06;
        const crackle = this.ctx.createBufferSource();
        crackle.buffer = this.noiseBuffer;

        const highpass = this.ctx.createBiquadFilter();
        highpass.type = "highpass";
        highpass.frequency.value = 2600 + Math.random() * 1400;

        const crackleGain = this.ctx.createGain();
        crackleGain.gain.setValueAtTime(0.0001, now + delay);
        crackleGain.gain.linearRampToValueAtTime(0.09, now + delay + 0.01);
        crackleGain.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.14);

        crackle.connect(highpass);
        highpass.connect(crackleGain);
        crackleGain.connect(this.sfxGain);
        crackle.start(now + delay);
        crackle.stop(now + delay + 0.16);
      }
    }

    emitProgress() {
      if (typeof this.onProgress === "function") {
        this.onProgress(this.getProgress());
      }
    }

    emitChange() {
      if (typeof this.onChange === "function") {
        this.onChange({
          isPlaying: this.isPlaying,
          isMuted: this.isMuted,
          isLoading: this.isLoading,
          errorMessage: this.errorMessage,
          volume: this.volume,
          trackIndex: this.trackIndex,
          track: this.getCurrentTrack()
        });
      }
    }
  }

  window.FestiveAudioEngine = FestiveAudioEngine;
})();
