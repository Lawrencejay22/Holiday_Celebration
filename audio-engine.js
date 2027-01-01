(() => {
  "use strict";

  const DEFAULT_TRACKS = [
    {
      id: "christmas-remix-nonstop-2026",
      title: "CHRISTMAS REMIX NONSTOP DISCO 2026",
      desc: "Nonstop Christmas Disco Remix (Built-in for TV & Web)",
      badge: "MP3 • Remix",
      url: "./CHRISTMAS%20REMIX%20NONSTOP%20DISCO%202026.mp3"
    }
  ];

  const DELETED_STORAGE_KEY = "holiday_tv_deleted_tracks";
  const LAST_TRACK_KEY = "holiday_tv_last_track_id";
  const MUSIC_DB_NAME = "Holiday2027MusicDB";
  const MUSIC_DB_VERSION = 1;
  const MUSIC_STORE_NAME = "tracks";
  const USER_AUDIO_CACHE = "holiday-2027-user-audio";

  async function requestPersistentStorage() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === "function") {
        await navigator.storage.persist();
      }
    } catch {
      // Ignore if unsupported
    }
  }

  async function cacheSaveAudioBlob(id, file) {
    if (!("caches" in window)) return false;
    const cache = await caches.open(USER_AUDIO_CACHE);
    const req = new Request(`./__user_audio__/${encodeURIComponent(id)}`);
    const res = new Response(file, {
      headers: { "Content-Type": file.type || "audio/mpeg" }
    });
    await cache.put(req, res);
    return true;
  }

  async function cacheGetAudioBlob(id) {
    if (!("caches" in window)) return null;
    const cache = await caches.open(USER_AUDIO_CACHE);
    const res = await cache.match(`./__user_audio__/${encodeURIComponent(id)}`);
    return res ? await res.blob() : null;
  }

  async function cacheDeleteAudioBlob(id) {
    if (!("caches" in window)) return;
    const cache = await caches.open(USER_AUDIO_CACHE);
    await cache.delete(`./__user_audio__/${encodeURIComponent(id)}`);
  }

  function openMusicDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      const req = window.indexedDB.open(MUSIC_DB_NAME, MUSIC_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MUSIC_STORE_NAME)) {
          db.createObjectStore(MUSIC_STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
    });
  }

  async function dbGetAllTracks() {
    const db = await openMusicDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MUSIC_STORE_NAME, "readonly");
      const store = tx.objectStore(MUSIC_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }

  async function dbSaveTrack(record) {
    const db = await openMusicDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MUSIC_STORE_NAME, "readwrite");
      const store = tx.objectStore(MUSIC_STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }

  async function dbDeleteTrack(id) {
    const db = await openMusicDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MUSIC_STORE_NAME, "readwrite");
      const store = tx.objectStore(MUSIC_STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }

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
      this.storageNotice = "";
      this.errorMessage = "";
      this.triedFallback = false;
      this.mediaUnlocked = false;
      this._priming = false;
      this._userPlayIntent = false;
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
        if (this._priming) return;
        this.isLoading = true;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("canplay", () => {
        if (this._priming) return;
        this.isLoading = false;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("playing", () => {
        if (this._priming) return;
        this.isPlaying = true;
        this.isLoading = false;
        this.errorMessage = "";
        this.emitChange();
      });

      this.audioEl.addEventListener("pause", () => {
        if (this._priming) return;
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
        this.errorMessage = navigator.onLine === false
          ? "Offline Mode — click Add Own MP3s (saved on this device) or reconnect Wi-Fi."
          : "Audio unavailable — connect to Wi-Fi or load your own MP3 files.";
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
      if (track) {
        let resolvedUrl = track.url;
        try {
          resolvedUrl = new URL(track.url, window.location.href).href;
        } catch {
          // Keep raw url
        }
        if (this.audioEl.src !== resolvedUrl || this.audioEl.error) {
          this.audioEl.src = track.url;
          this.audioEl.load();
        }
      }
      try {
        if (track?.id) localStorage.setItem(LAST_TRACK_KEY, track.id);
      } catch {
        // Ignore storage errors
      }
      this.emitProgress();
    }

    async initSavedTracks() {
      requestPersistentStorage();
      try {
        const rows = await dbGetAllTracks();
        if (!rows.length) {
          this.emitChange();
          return 0;
        }

        const existingIds = new Set(this.tracks.map((t) => t.id));
        let added = 0;

        for (const row of rows) {
          if (!row?.id || existingIds.has(row.id)) continue;
          let blob = null;
          if (row.file instanceof Blob) {
            blob = row.file;
          } else if (row.buffer instanceof ArrayBuffer) {
            blob = new Blob([row.buffer], { type: row.mimeType || "audio/mpeg" });
          } else if (row.storedInCache) {
            blob = await cacheGetAudioBlob(row.id).catch(() => null);
          }
          if (!blob) continue;

          this.tracks.push({
            id: row.id,
            title: row.title || "Saved Song",
            desc: row.desc || "Saved on This Device (Persists on Refresh)",
            badge: row.badge || "Saved MP3",
            url: URL.createObjectURL(blob)
          });
          added += 1;
        }

        if (added > 0) {
          let startIndex = 0;
          try {
            const lastId = localStorage.getItem(LAST_TRACK_KEY);
            const found = lastId ? this.tracks.findIndex((t) => t.id === lastId) : -1;
            if (found !== -1) startIndex = found;
          } catch {
            // Ignore storage errors
          }
          this.loadTrackSource(startIndex);
          this.emitChange();
        }
        return added;
      } catch {
        this.emitChange();
        return 0;
      }
    }

    removeTrack(index) {
      if (index < 0 || index >= this.tracks.length) return false;
      const wasPlaying = this.isPlaying;
      const [removed] = this.tracks.splice(index, 1);
      if (removed?.url && removed.url.startsWith("blob:")) {
        URL.revokeObjectURL(removed.url);
      }
      if (removed?.id) {
        dbDeleteTrack(removed.id).catch(() => {});
        cacheDeleteAudioBlob(removed.id).catch(() => {});
        if (DEFAULT_TRACKS.some((d) => d.id === removed.id)) {
          this.deletedIds.add(removed.id);
          saveDeletedTrackIds(this.deletedIds);
        }
      }

      if (!this.tracks.length) {
        try {
          localStorage.removeItem(LAST_TRACK_KEY);
        } catch {
          // Ignore storage errors
        }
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

    async addLocalFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name));
      if (!files.length) return 0;

      await requestPersistentStorage();

      const firstNewIndex = this.tracks.length;
      const baseTime = Date.now();
      const newTracks = [];

      files.forEach((file, idx) => {
        const cleanTitle = file.name.replace(/\.[^.]+$/, "");
        const id = `local-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 7)}`;
        const track = {
          id,
          title: cleanTitle,
          desc: "Saving to this device…",
          badge: "Saving…",
          url: URL.createObjectURL(file),
          _file: file,
          _addedAt: baseTime + idx
        };
        this.tracks.push(track);
        newTracks.push(track);
      });

      this.storageNotice = "Saving song(s) to this device…";
      this.selectTrack(firstNewIndex, true);

      let savedCount = 0;
      let failedCount = 0;

      for (const track of newTracks) {
        const file = track._file;
        delete track._file;
        let saved = false;

        // 1. Store File/Blob directly in IndexedDB (streams large files without doubling RAM)
        try {
          await dbSaveTrack({
            id: track.id,
            title: track.title,
            desc: "Saved on This Device (Persists on Refresh)",
            badge: "Saved MP3",
            addedAt: track._addedAt,
            mimeType: file.type || "audio/mpeg",
            file
          });
          saved = true;
        } catch {
          // 2. Fallback: CacheStorage + IndexedDB metadata (for WebViews that reject Blob in IDB)
          try {
            const cached = await cacheSaveAudioBlob(track.id, file);
            if (cached) {
              await dbSaveTrack({
                id: track.id,
                title: track.title,
                desc: "Saved on This Device (Persists on Refresh)",
                badge: "Saved MP3",
                addedAt: track._addedAt,
                mimeType: file.type || "audio/mpeg",
                storedInCache: true
              });
              saved = true;
            }
          } catch {
            saved = false;
          }
        }

        if (saved) {
          track.desc = "Saved on This Device (Persists on Refresh)";
          track.badge = "Saved MP3";
          savedCount += 1;
        } else {
          track.desc = "Session Only (File too large for this device's browser storage)";
          track.badge = "Session Only";
          failedCount += 1;
        }
      }

      if (failedCount > 0) {
        this.storageNotice = `${failedCount} file(s) exceeded this browser's storage quota and may not stay after refresh.`;
      } else if (savedCount > 0) {
        this.storageNotice = "";
      }
      this.emitChange();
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
      this._userPlayIntent = true;
      if (!this.audioEl.src || this.audioEl.error) {
        this.loadTrackSource(this.trackIndex);
      }
      this.syncMediaSettings();
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.mediaUnlocked = true;
        this.errorMessage = "";
        this.emitChange();
        return true;
      } catch (err) {
        this.isPlaying = false;
        if (err && err.name === "NotAllowedError") {
          this._userPlayIntent = false;
          this.errorMessage = "Click Play Music or Unmute to allow audio playback.";
        }
        this.emitChange();
        return false;
      }
    }

    pause() {
      this._userPlayIntent = false;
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
        return true;
      }
      return false;
    }

    async playCountdownCelebrationMusic(preferAuld = true) {
      if (!this.tracks.length) return false;
      this._userPlayIntent = true;
      if (preferAuld && this.selectTrackById("auld-lang-syne", true)) {
        return true;
      }
      this.isMuted = false;
      const started = await this.play();
      if (started) return true;

      // Fallback if browser blocks unmuted autoplay: start muted so user sees it playing
      this.isMuted = true;
      return await this.play();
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

    async unlockMediaElement() {
      if (this._userPlayIntent || this.mediaUnlocked || this.isPlaying || !this.audioEl.paused || !this.audioEl.src) {
        return;
      }
      this._priming = true;
      try {
        this.audioEl.muted = true;
        await this.audioEl.play();
        this.mediaUnlocked = true;
        if (this._userPlayIntent) {
          return;
        }
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore if not yet allowed
      } finally {
        this._priming = false;
        this.syncMediaSettings();
      }
    }

    async unlockAudio(skipMediaPrime = false) {
      let ctxOk = false;
      if (this.ensureContext()) {
        if (this.ctx.state === "suspended") {
          await this.ctx.resume().catch(() => {});
        }
        ctxOk = true;
      }
      if (!skipMediaPrime && !this._userPlayIntent) {
        await this.unlockMediaElement();
      }
      this.syncMediaSettings();
      return ctxOk;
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
          storageNotice: this.storageNotice,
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
