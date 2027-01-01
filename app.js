(() => {
  "use strict";

  const STORAGE_KEYS = {
    familySignature: "holiday_tv_family_signature",
    tzMode: "holiday_tv_tz_mode",
    nudgeSec: "holiday_tv_nudge_sec"
  };

  function pad2(num) {
    return String(Math.max(0, Math.floor(num))).padStart(2, "0");
  }

  function formatDuration(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return "0:00";
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${pad2(secs)}`;
  }

  function getManilaParts(nowMs = Date.now()) {
    const phtDate = new Date(nowMs + 8 * 3600 * 1000);
    return {
      year: phtDate.getUTCFullYear(),
      month: phtDate.getUTCMonth(),
      date: phtDate.getUTCDate(),
      day: phtDate.getUTCDay(),
      hours: phtDate.getUTCHours(),
      minutes: phtDate.getUTCMinutes(),
      seconds: phtDate.getUTCSeconds()
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize Audio Engine & Visuals
    const audio = new window.FestiveAudioEngine();

    const lights = new window.HolidayVisuals.ChristmasLightsController(
      document.getElementById("christmas-lights")
    );
    const snow = new window.HolidayVisuals.SnowEngine(
      document.getElementById("snow-canvas")
    );
    const stageFireworks = new window.HolidayVisuals.FireworksEngine(
      document.getElementById("fireworks-canvas"),
      {
        autoShow: false,
        transparentBg: false,
        onLaunch: () => audio.playFireworkLaunch(),
        onExplode: () => audio.playFireworkBurst()
      }
    );
    const celebrationFireworks = new window.HolidayVisuals.FireworksEngine(
      document.getElementById("celebration-canvas"),
      {
        autoShow: false,
        transparentBg: true,
        onLaunch: () => audio.playFireworkLaunch(),
        onExplode: () => audio.playFireworkBurst()
      }
    );

    // DOM References
    const topMuteBtn = document.getElementById("top-mute-btn");
    const topMuteIcon = document.getElementById("top-mute-icon");
    const topMuteLabel = document.getElementById("top-mute-label");
    const lightsModeBtn = document.getElementById("lights-mode-btn");
    const lightsModeLabel = document.getElementById("lights-mode-label");
    const snowToggleBtn = document.getElementById("snow-toggle-btn");
    const installTvBtn = document.getElementById("install-tv-btn");
    const installTvLabel = document.getElementById("install-tv-label");

    const scrollUpBtn = document.getElementById("scroll-up-btn");
    const scrollDownBtn = document.getElementById("scroll-down-btn");

    const installTvModal = document.getElementById("install-tv-modal");
    const installModalStatus = document.getElementById("install-modal-status");
    const closeInstallModalBtn = document.getElementById("close-install-modal-btn");
    const doneInstallModalBtn = document.getElementById("done-install-modal-btn");
    const triggerNativeInstallBtn = document.getElementById("trigger-native-install-btn");

    const liveClockBadge = document.getElementById("live-clock-badge");
    const seasonBadge = document.getElementById("season-badge");
    const networkStatusPill = document.getElementById("network-status-pill");
    const networkStatusLabel = document.getElementById("network-status-label");
    const networkAlertToast = document.getElementById("network-alert-toast");
    const networkAlertIcon = document.getElementById("network-alert-icon");
    const networkAlertTitle = document.getElementById("network-alert-title");
    const networkAlertDesc = document.getElementById("network-alert-desc");
    const networkAlertClose = document.getElementById("network-alert-close");
    const targetYearDisplay = document.getElementById("target-year-display");
    const captionYear = document.getElementById("caption-year");
    const celebrationYear = document.getElementById("celebration-year");
    const countdownCaption = document.getElementById("countdown-caption");
    const cdDays = document.getElementById("cd-days");
    const cdHours = document.getElementById("cd-hours");
    const cdMinutes = document.getElementById("cd-minutes");
    const cdSeconds = document.getElementById("cd-seconds");
    const midnightBanner = document.getElementById("midnight-banner");
    const tzButtons = document.querySelectorAll(".tz-btn[data-tz]");
    const nudgeSlowerBtn = document.getElementById("nudge-slower-btn");
    const nudgeResetBtn = document.getElementById("nudge-reset-btn");
    const nudgeFasterBtn = document.getElementById("nudge-faster-btn");

    const countdownCard = document.getElementById("countdown-card");
    const countdownBody = document.getElementById("countdown-body");
    const floatCountdownBtn = document.getElementById("float-countdown-btn");
    const minimizeCountdownBtn = document.getElementById("minimize-countdown-btn");
    const miniCountdownDock = document.getElementById("mini-countdown-dock");
    const miniTargetYear = document.getElementById("mini-target-year");
    const miniCdReadout = document.getElementById("mini-cd-readout");
    const miniFloatBtn = document.getElementById("mini-float-btn");
    const miniTvPatrolLink = document.getElementById("mini-tv-patrol-link");
    const heroTvPatrolLink = document.getElementById("hero-tv-patrol-link");
    const expandCountdownBtn = document.getElementById("expand-countdown-btn");

    const nyOverlay = document.getElementById("new-year-2027-overlay");
    const nyOverlayYear = document.getElementById("ny-overlay-year");
    const nyMoreFireworksBtn = document.getElementById("ny-more-fireworks-btn");
    const nyCloseOverlayBtn = document.getElementById("ny-close-overlay-btn");

    const heroPlayMusicBtn = document.getElementById("hero-play-music-btn");
    const heroPlayLabel = document.getElementById("hero-play-label");
    const previewCelebrationBtn = document.getElementById("preview-celebration-btn");
    const testCountdownBtn = document.getElementById("test-countdown-btn");

    const familySignatureText = document.getElementById("family-signature-text");
    const familyForm = document.getElementById("family-form");
    const familyNameInput = document.getElementById("family-name-input");

    const vinylDisc = document.getElementById("vinyl-disc");
    const audioStatusPill = document.getElementById("audio-status-pill");
    const currentTrackTitle = document.getElementById("current-track-title");
    const currentTrackDesc = document.getElementById("current-track-desc");
    const playPauseBtn = document.getElementById("play-pause-btn");
    const playPauseIcon = document.getElementById("play-pause-icon");
    const playPauseLabel = document.getElementById("play-pause-label");
    const prevTrackBtn = document.getElementById("prev-track-btn");
    const nextTrackBtn = document.getElementById("next-track-btn");
    const playerMuteBtn = document.getElementById("player-mute-btn");
    const playerMuteIcon = document.getElementById("player-mute-icon");
    const playerMuteLabel = document.getElementById("player-mute-label");
    const volumeSlider = document.getElementById("volume-slider");
    const volumePercent = document.getElementById("volume-percent");
    const trackListEl = document.getElementById("track-list");
    const uploadAudioBtn = document.getElementById("upload-audio-btn");
    const customAudioInput = document.getElementById("custom-audio-input");
    const seekSlider = document.getElementById("seek-slider");
    const timeElapsed = document.getElementById("time-elapsed");
    const timeDuration = document.getElementById("time-duration");
    const midnightAuldToggle = document.getElementById("midnight-auld-toggle");
    const visualizerCanvas = document.getElementById("visualizer-canvas");
    const visCtx = visualizerCanvas.getContext("2d");

    const fireworksCanvas = document.getElementById("fireworks-canvas");
    const launchBurstBtn = document.getElementById("launch-burst-btn");
    const fireworksSoundBtn = document.getElementById("fireworks-sound-btn");
    const autoFireworksBtn = document.getElementById("auto-fireworks-btn");
    const fullscreenFireworksBtn = document.getElementById("fullscreen-fireworks-btn");
    const footerYear = document.getElementById("footer-year");

    // Holiday calendar
    const calendarGrid = document.getElementById("calendar-grid");
    const calendarMonthTitle = document.getElementById("calendar-month-title");
    const calendarPrev = document.getElementById("calendar-prev");
    const calendarNext = document.getElementById("calendar-next");
    const calendarToday = document.getElementById("calendar-today");
    let calendarDate = new Date();

    function renderCalendar() {
      if (!calendarGrid) return;
      const year = calendarDate.getFullYear();
      const month = calendarDate.getMonth();
      const today = new Date();
      const firstDay = new Date(year, month, 1);
      const gridStart = new Date(year, month, 1 - firstDay.getDay());

      calendarMonthTitle.textContent = calendarDate.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric"
      });
      calendarGrid.innerHTML = "";

      for (let i = 0; i < 42; i++) {
        const date = new Date(gridStart);
        date.setDate(gridStart.getDate() + i);
        const day = document.createElement("div");
        day.className = "calendar-day";

        if (date.getMonth() !== month) day.classList.add("other-month");
        if (date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate()) {
          day.classList.add("today");
        }
        if (date.getMonth() === 11 && date.getDate() === 25) {
          day.classList.add("christmas");
        }
        if (date.getMonth() === 0 && date.getDate() === 1) {
          day.classList.add("new-year");
        }

        const number = document.createElement("span");
        number.className = "day-number";
        number.textContent = String(date.getDate());
        day.appendChild(number);

        if (date.getMonth() === 11 && date.getDate() === 25) {
          const event = document.createElement("span");
          event.className = "day-event";
          event.textContent = "Christmas";
          day.appendChild(event);
        }
        if (date.getMonth() === 0 && date.getDate() === 1) {
          const event = document.createElement("span");
          event.className = "day-event";
          event.textContent = "New Year";
          day.appendChild(event);
        }

        day.setAttribute("aria-label", date.toLocaleDateString(undefined, { dateStyle: "full" }));
        calendarGrid.appendChild(day);
      }
    }

    calendarPrev?.addEventListener("click", () => {
      calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
      renderCalendar();
    });
    calendarNext?.addEventListener("click", () => {
      calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
      renderCalendar();
    });
    calendarToday?.addEventListener("click", () => {
      calendarDate = new Date();
      renderCalendar();
    });
    renderCalendar();

    // 3. Playlist Rendering & Audio State Sync
    function renderTrackList() {
      const tracks = audio.getTracks();
      trackListEl.innerHTML = "";

      if (!tracks.length) {
        const emptyLi = document.createElement("li");
        emptyLi.className = "track-empty";
        emptyLi.textContent = "No songs in your playlist. Click Add Own MP3s to load songs.";
        trackListEl.appendChild(emptyLi);
        return;
      }

      tracks.forEach((track, idx) => {
        const li = document.createElement("li");
        li.className = "track-row";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "track-item" + (idx === audio.trackIndex ? " active" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", idx === audio.trackIndex ? "true" : "false");

        const titleSpan = document.createElement("span");
        titleSpan.textContent = `${idx + 1}. ${track.title}`;

        const badgeSpan = document.createElement("span");
        badgeSpan.className = "track-badge";
        badgeSpan.textContent = track.badge;

        btn.appendChild(titleSpan);
        btn.appendChild(badgeSpan);
        btn.addEventListener("click", () => {
          audio.selectTrack(idx, true);
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "track-delete-btn";
        delBtn.setAttribute("aria-label", `Delete ${track.title} from playlist`);
        delBtn.title = `Remove "${track.title}"`;
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          audio.removeTrack(idx);
        });

        li.appendChild(btn);
        li.appendChild(delBtn);
        trackListEl.appendChild(li);
      });
    }

    function syncAudioUI(state) {
      const playingAudibly = state.isPlaying && !state.isMuted;

      // Top Mute Button
      topMuteBtn.setAttribute("aria-pressed", String(state.isMuted));
      topMuteBtn.classList.toggle("is-muted", state.isMuted);
      topMuteBtn.classList.toggle("is-unmuted", !state.isMuted);
      topMuteIcon.textContent = state.isMuted ? "🔇" : "🔊";
      topMuteLabel.textContent = state.isMuted ? "Unmute Music" : "Mute Music";

      // Hero Play Button
      heroPlayLabel.textContent = playingAudibly ? "Pause Festive Music" : "Start Festive Music";

      // Player Controls
      playPauseIcon.textContent = state.isPlaying ? "⏸" : "▶";
      playPauseLabel.textContent = state.isPlaying ? "Pause" : "Play Music";

      playerMuteBtn.setAttribute("aria-pressed", String(state.isMuted));
      playerMuteIcon.textContent = state.isMuted ? "🔇" : "🔊";
      playerMuteLabel.textContent = state.isMuted ? "Muted" : "Sound On";

      vinylDisc.classList.toggle("spinning", playingAudibly);
      currentTrackTitle.textContent = state.track.title;
      currentTrackDesc.textContent = state.track.desc;

      if (state.errorMessage) {
        audioStatusPill.textContent = state.errorMessage;
      } else if (state.storageNotice) {
        audioStatusPill.textContent = state.storageNotice;
      } else if (!audio.getTracks().length) {
        audioStatusPill.textContent = "Playlist is empty";
      } else if (state.isLoading && state.isPlaying) {
        audioStatusPill.textContent = "Loading audio…";
      } else if (!state.isPlaying) {
        audioStatusPill.textContent = state.isMuted
          ? "Paused (Muted by default for browser autoplay rules)"
          : "Paused";
      } else if (state.isMuted) {
        audioStatusPill.textContent = "Playing silently (Muted — click Unmute)";
      } else {
        audioStatusPill.textContent = "Now Playing";
      }

      volumeSlider.value = String(Math.round(state.volume * 100));
      volumePercent.textContent = `${Math.round(state.volume * 100)}%`;

      renderTrackList();
      if (playingAudibly && !document.hidden) {
        startVisualizer();
      } else {
        drawStaticVisualizer();
      }
    }

    audio.onChange = syncAudioUI;
    audio.initSavedTracks();
    audio.onProgress = ({ currentTime, duration }) => {
      timeElapsed.textContent = formatDuration(currentTime);
      timeDuration.textContent = formatDuration(duration);
      if (duration > 0) {
        seekSlider.value = String(Math.round((currentTime / duration) * 1000));
      } else {
        seekSlider.value = "0";
      }
    };

    // Audio Visualizer Loop (only animates while music is audibly playing)
    let visPhase = 0;
    let visRafId = null;
    let visLastDraw = 0;
    const visGrad = visCtx.createLinearGradient(0, 0, 0, visualizerCanvas.height);
    visGrad.addColorStop(0, "#ffe18d");
    visGrad.addColorStop(0.6, "#f5c451");
    visGrad.addColorStop(1, "#d93848");

    function renderVisualizerBars(animated) {
      const w = visualizerCanvas.width;
      const h = visualizerCanvas.height;
      visCtx.clearRect(0, 0, w, h);

      const bars = 24;
      const barWidth = (w - 24) / bars;
      visCtx.fillStyle = visGrad;

      for (let i = 0; i < bars; i++) {
        let ratio = 0.08;
        if (animated) {
          const waveA = Math.abs(Math.sin(visPhase + i * 0.38));
          const waveB = Math.abs(Math.cos(visPhase * 0.65 - i * 0.22));
          ratio = 0.16 + 0.62 * (waveA * 0.65 + waveB * 0.35);
        }

        const barHeight = Math.max(6, ratio * (h - 16));
        const x = 12 + i * barWidth;
        const y = h - 8 - barHeight;
        visCtx.fillRect(x + 2, y, Math.max(4, barWidth - 5), barHeight);
      }
    }

    function drawStaticVisualizer() {
      if (visRafId) {
        window.cancelAnimationFrame(visRafId);
        visRafId = null;
      }
      renderVisualizerBars(false);
    }

    function startVisualizer() {
      if (visRafId) return;
      const step = (now) => {
        if (!audio.isPlaying || audio.isMuted || document.hidden) {
          visRafId = null;
          renderVisualizerBars(false);
          return;
        }
        if (now - visLastDraw >= 45) {
          visLastDraw = now;
          visPhase += 0.14;
          renderVisualizerBars(true);
        }
        visRafId = window.requestAnimationFrame(step);
      };
      visRafId = window.requestAnimationFrame(step);
    }

    syncAudioUI({
      isPlaying: audio.isPlaying,
      isMuted: audio.isMuted,
      isLoading: audio.isLoading,
      errorMessage: audio.errorMessage,
      volume: audio.volume,
      trackIndex: audio.trackIndex,
      track: audio.getCurrentTrack()
    });

    // Music Event Listeners
    topMuteBtn.addEventListener("click", () => audio.toggleMute());
    playerMuteBtn.addEventListener("click", () => audio.toggleMute());
    playPauseBtn.addEventListener("click", () => audio.togglePlay());
    heroPlayMusicBtn.addEventListener("click", () => audio.togglePlay());
    prevTrackBtn.addEventListener("click", () => audio.prevTrack());
    nextTrackBtn.addEventListener("click", () => audio.nextTrack());
    volumeSlider.addEventListener("input", (e) => {
      audio.setVolume(Number(e.target.value) / 100);
    });
    seekSlider.addEventListener("input", (e) => {
      audio.seekToRatio(Number(e.target.value) / 1000);
    });
    uploadAudioBtn.addEventListener("click", () => {
      customAudioInput.click();
    });
    customAudioInput.addEventListener("change", async (e) => {
      const files = e.target.files;
      await audio.addLocalFiles(files);
      customAudioInput.value = "";
    });

    // 4. Countdown & Clocks (aligned to exact second ticks + Manila PHT default like timeanddate p0=145)
    let tzMode = localStorage.getItem(STORAGE_KEYS.tzMode) === "local" ? "local" : "pht";
    let manualNudgeSec = Number(localStorage.getItem(STORAGE_KEYS.nudgeSec) || "0");
    if (!Number.isFinite(manualNudgeSec)) manualNudgeSec = 0;
    let clockOffsetMs = 0;
    let midnightCelebratedYear = null;
    let lastTotalSeconds = null;
    let testCountdownTargetMs = null;
    let countdownTickTimer = null;

    // Slight 350ms lag guard so the countdown never ticks slightly early ahead of timeanddate.com
    const SLIGHT_SLOW_GUARD_MS = 350;

    function getCorrectedNowMs() {
      return Date.now() + clockOffsetMs - (manualNudgeSec * 1000) - SLIGHT_SLOW_GUARD_MS;
    }

    function syncNudgeUI() {
      if (!nudgeResetBtn) return;
      nudgeResetBtn.textContent = manualNudgeSec === 0
        ? "0s"
        : manualNudgeSec > 0
          ? `+${manualNudgeSec}s`
          : `${manualNudgeSec}s`;
    }
    syncNudgeUI();

    nudgeSlowerBtn?.addEventListener("click", () => {
      manualNudgeSec += 1;
      localStorage.setItem(STORAGE_KEYS.nudgeSec, String(manualNudgeSec));
      syncNudgeUI();
      scheduleCountdownTick(true);
    });

    nudgeResetBtn?.addEventListener("click", () => {
      manualNudgeSec = 0;
      localStorage.setItem(STORAGE_KEYS.nudgeSec, "0");
      syncNudgeUI();
      scheduleCountdownTick(true);
    });

    nudgeFasterBtn?.addEventListener("click", () => {
      manualNudgeSec -= 1;
      localStorage.setItem(STORAGE_KEYS.nudgeSec, String(manualNudgeSec));
      syncNudgeUI();
      scheduleCountdownTick(true);
    });

    async function syncServerTime() {
      if (window.location.protocol === "file:") return;
      try {
        const t0 = Date.now();
        const res = await fetch(`./manifest.webmanifest?__netcheck=${t0}`, { method: "HEAD", cache: "no-store" });
        const t1 = Date.now();
        const dateHeader = res.headers.get("Date");
        if (!dateHeader) return;
        const serverMs = Date.parse(dateHeader);
        if (!Number.isFinite(serverMs)) return;
        const rtt = t1 - t0;
        const estimatedServerMs = serverMs + 500 + Math.round(rtt / 2);
        const drift = estimatedServerMs - t1;
        if (Math.abs(drift) > 400) {
          clockOffsetMs = drift;
          scheduleCountdownTick(true);
        }
      } catch {
        // Ignore when offline
      }
    }

    // Unlock Web Audio on the first user click or TV remote press so midnight sounds can auto-play
    function unlockAudioOnce(e) {
      const target = e && e.target && typeof e.target.closest === "function" ? e.target : null;
      const isMusicControl = Boolean(target && target.closest("#music-player, #top-mute-btn, #hero-play-music-btn"));
      audio.unlockAudio(isMusicControl);
      document.removeEventListener("pointerdown", unlockAudioOnce);
      document.removeEventListener("keydown", unlockAudioOnce);
    }
    document.addEventListener("pointerdown", unlockAudioOnce, { passive: true });
    document.addEventListener("keydown", unlockAudioOnce);

    function syncTzButtons() {
      tzButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tz === tzMode);
      });
    }
    syncTzButtons();

    tzButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        tzMode = btn.dataset.tz === "pht" ? "pht" : "local";
        localStorage.setItem(STORAGE_KEYS.tzMode, tzMode);
        syncTzButtons();
        updateClockAndCountdown();
      });
    });

    function showHappyNewYear2027(year, durationMs = 30000) {
      audio.unlockAudio(true);
      setCountdownMinimized(false);
      nyOverlayYear.textContent = String(year);
      celebrationYear.textContent = String(year);
      midnightBanner.classList.remove("hidden");
      nyOverlay.classList.remove("hidden");
      celebrationFireworks.triggerCelebration(durationMs);
      stageFireworks.triggerCelebration(durationMs);
      audio.playCountdownCelebrationMusic(midnightAuldToggle.checked);
    }

    const BASE_TITLE = document.title;
    let floatingWin = null;
    let floatingTimerEl = null;
    let floatingYearEl = null;
    let floatingClockEl = null;
    let floatingOpening = false;

    function buildFloatingContent(win, targetYearText, timerText) {
      const doc = win.document;
      doc.title = `NY ${targetYearText} Countdown`;
      doc.head.innerHTML = `
        <meta charset="UTF-8" />
        <style>
          * { box-sizing: border-box; }
          body {
            position: relative;
            margin: 0;
            min-height: 100vh;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 10px;
            padding: 14px 16px;
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
            background: linear-gradient(180deg, #07111e 0%, #101e36 55%, #181326 100%);
            color: #f8f6f0;
            border: 2px solid rgba(245, 196, 81, 0.58);
          }
          .pip-bg {
            position: fixed;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: 0;
            pointer-events: none;
          }
          .top,
          .center-stage,
          .actions {
            position: relative;
            z-index: 1;
          }
          .top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 0.08em;
            color: #f5c451;
            text-transform: uppercase;
          }
          .clock {
            color: #d6e0ea;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
          }
          .center-stage {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 14px 12px;
            border-radius: 16px;
            background: rgba(7, 15, 26, 0.68);
            border: 1px solid rgba(245, 196, 81, 0.34);
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
          }
          .greeting-mini {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: #ffe18d;
          }
          .timer {
            font-size: clamp(22px, 7vw, 34px);
            font-weight: 800;
            font-variant-numeric: tabular-nums;
            letter-spacing: 0.03em;
            text-align: center;
            color: #fff;
            text-shadow: 0 2px 14px rgba(245, 196, 81, 0.45);
          }
          .timer.ny-hit {
            font-size: clamp(18px, 5.5vw, 24px);
            color: #ffe18d;
          }
          .actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 8px 11px;
            border-radius: 9px;
            border: 1px solid rgba(255, 255, 255, 0.18);
            font-size: 12px;
            font-weight: 700;
            text-decoration: none;
            cursor: pointer;
            font-family: inherit;
          }
          .btn-yt {
            background: #d93848;
            color: #fff;
            flex: 1;
          }
          .btn-celeb {
            background: #f5c451;
            color: #1b1204;
          }
        </style>
      `;
      doc.body.innerHTML = `
        <svg class="pip-bg" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="g1" cx="20%" cy="20%" r="55%">
              <stop offset="0%" stop-color="#d93848" stop-opacity="0.34" />
              <stop offset="100%" stop-color="#d93848" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="g2" cx="85%" cy="25%" r="55%">
              <stop offset="0%" stop-color="#1f8a5b" stop-opacity="0.32" />
              <stop offset="100%" stop-color="#1f8a5b" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="g3" cx="50%" cy="55%" r="60%">
              <stop offset="0%" stop-color="#f5c451" stop-opacity="0.22" />
              <stop offset="100%" stop-color="#f5c451" stop-opacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="320" fill="url(#g1)" />
          <rect width="400" height="320" fill="url(#g2)" />
          <rect width="400" height="320" fill="url(#g3)" />
          <!-- Festive string lights arc -->
          <path d="M0,18 Q100,48 200,18 T400,18" fill="none" stroke="#244d38" stroke-width="2" opacity="0.8" />
          <circle cx="38" cy="30" r="4" fill="#ff4d5a" />
          <circle cx="95" cy="34" r="4" fill="#ffd166" />
          <circle cx="152" cy="27" r="4" fill="#34d399" />
          <circle cx="248" cy="27" r="4" fill="#60a5fa" />
          <circle cx="305" cy="34" r="4" fill="#ff4d5a" />
          <circle cx="362" cy="30" r="4" fill="#ffd166" />
          <!-- Stars & sparkles -->
          <g fill="#fff6d1" opacity="0.75">
            <circle cx="54" cy="82" r="1.5" />
            <circle cx="130" cy="64" r="1.2" />
            <circle cx="275" cy="70" r="1.6" />
            <circle cx="348" cy="94" r="1.4" />
            <circle cx="72" cy="195" r="1.3" />
            <circle cx="332" cy="205" r="1.7" />
            <circle cx="200" cy="52" r="1.8" />
          </g>
          <!-- Stylized Christmas trees along the bottom -->
          <g fill="#0c261d" opacity="0.92">
            <polygon points="18,320 52,235 86,320" />
            <polygon points="64,320 92,255 120,320" />
            <polygon points="282,320 310,255 338,320" />
            <polygon points="318,320 352,230 386,320" />
          </g>
          <!-- Tree ornaments -->
          <circle cx="52" cy="276" r="2.6" fill="#ff4d5a" />
          <circle cx="44" cy="296" r="2.4" fill="#ffd166" />
          <circle cx="352" cy="274" r="2.6" fill="#ffd166" />
          <circle cx="360" cy="294" r="2.4" fill="#ff4d5a" />
          <circle cx="52" cy="233" r="3" fill="#ffe18d" />
          <circle cx="352" cy="228" r="3" fill="#ffe18d" />
        </svg>
        <div class="top">
          <span>🎆 NY <span id="pip-year">${targetYearText}</span></span>
          <span class="clock" id="pip-clock">--:--:--</span>
        </div>
        <div class="center-stage">
          <span class="greeting-mini">🎄 Merry Christmas &amp; Happy New Year</span>
          <div class="timer" id="pip-timer">${timerText}</div>
        </div>
        <div class="actions">
          <a class="btn btn-yt" href="https://www.youtube.com/@abscbnnews/live" target="_blank" rel="noopener noreferrer">📺 TV Patrol on YouTube ↗</a>
          <button type="button" class="btn btn-celeb" id="pip-celeb-btn">🎉 2027</button>
        </div>
      `;

      floatingYearEl = doc.getElementById("pip-year");
      floatingTimerEl = doc.getElementById("pip-timer");
      floatingClockEl = doc.getElementById("pip-clock");
      const celebBtn = doc.getElementById("pip-celeb-btn");
      celebBtn?.addEventListener("click", () => {
        window.focus();
        launch2027Preview();
      });

      win.addEventListener("pagehide", () => {
        floatingWin = null;
        floatingTimerEl = null;
        floatingYearEl = null;
        floatingClockEl = null;
      });
    }

    async function openFloatingCountdown() {
      if (floatingWin && !floatingWin.closed) {
        floatingWin.focus?.();
        return;
      }
      if (floatingOpening) return;
      floatingOpening = true;

      try {
        const targetYearText = targetYearDisplay.textContent || "2027";
        const timerText = miniCdReadout.textContent || "00d : 00h : 00m : 00s";

        if ("documentPictureInPicture" in window) {
          floatingWin = await window.documentPictureInPicture.requestWindow({
            width: 390,
            height: 155
          });
          buildFloatingContent(floatingWin, targetYearText, timerText);
          setCountdownMinimized(true);
          updateClockAndCountdown();
          return;
        }

        const popup = window.open(
          "",
          "ny2027_floating_countdown",
          "popup=yes,width=390,height=165,left=40,top=40"
        );
        if (popup) {
          floatingWin = popup;
          buildFloatingContent(floatingWin, targetYearText, timerText);
          setCountdownMinimized(true);
          updateClockAndCountdown();
        }
      } catch {
        // Ignore if browser blocks pop-out; mini dock remains available
      } finally {
        floatingOpening = false;
      }
    }

    function setCountdownMinimized(minimized) {
      countdownCard.classList.toggle("is-minimized", minimized);
      countdownBody.classList.toggle("hidden", minimized);
      miniCountdownDock.classList.toggle("hidden", !minimized);
      if (!minimized) {
        document.title = BASE_TITLE;
      }
      minimizeCountdownBtn.innerHTML = minimized
        ? '<span aria-hidden="true">▴</span><span>Expand</span>'
        : '<span aria-hidden="true">▾</span><span>Minimize</span>';
    }

    floatCountdownBtn?.addEventListener("click", openFloatingCountdown);
    miniFloatBtn?.addEventListener("click", openFloatingCountdown);

    [heroTvPatrolLink, miniTvPatrolLink].forEach((link) => {
      link?.addEventListener("click", () => {
        if (!floatingWin || floatingWin.closed) {
          openFloatingCountdown();
        }
      });
    });

    minimizeCountdownBtn.addEventListener("click", () => {
      const next = !countdownCard.classList.contains("is-minimized");
      setCountdownMinimized(next);
    });

    expandCountdownBtn.addEventListener("click", () => {
      setCountdownMinimized(false);
      countdownCard.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    function updateClockAndCountdown() {
      const nowMs = getCorrectedNowMs();
      const now = new Date(nowMs);
      const pht = getManilaParts(nowMs);

      footerYear.textContent = String(now.getFullYear());

      // Live badge (Manila PHT when PHT is active, or Device Time when Local is active)
      if (tzMode === "pht") {
        const phtUtcDate = new Date(nowMs + 8 * 3600 * 1000);
        liveClockBadge.textContent = phtUtcDate.toLocaleString(undefined, {
          timeZone: "UTC",
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        }) + " PHT";
      } else {
        liveClockBadge.textContent = now.toLocaleString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
      }

      // Target Year & Remaining Time
      let currentYear;
      let isJan1;
      let isDec25;
      let targetMs;

      if (tzMode === "pht") {
        currentYear = pht.year;
        isJan1 = pht.month === 0 && pht.date === 1;
        isDec25 = pht.month === 11 && pht.date === 25;
        const targetYear = currentYear + 1;
        targetMs = Date.UTC(targetYear, 0, 1, 0, 0, 0) - 8 * 3600 * 1000;
      } else {
        currentYear = now.getFullYear();
        isJan1 = now.getMonth() === 0 && now.getDate() === 1;
        isDec25 = now.getMonth() === 11 && now.getDate() === 25;
        const targetYear = currentYear + 1;
        targetMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
      }

      const displayTargetYear = currentYear + 1;
      targetYearDisplay.textContent = String(displayTargetYear);
      captionYear.textContent = String(displayTargetYear);
      miniTargetYear.textContent = String(displayTargetYear);
      countdownCaption.textContent = `Countdown to Jan 1, ${displayTargetYear} (${tzMode === "pht" ? "PHT" : "Local"})`;

      if (isDec25) {
        seasonBadge.textContent = "🎄 Merry Christmas! Wishing Your Home Peace & Joy";
      } else if (isJan1) {
        seasonBadge.textContent = `🥂 HAPPY NEW YEAR ${currentYear}!`;
      } else {
        seasonBadge.textContent = "🎄 Merry Christmas & Happy New Year";
      }

      const effectiveTargetMs = testCountdownTargetMs !== null ? testCountdownTargetMs : targetMs;
      const wholeNowSec = Math.floor(nowMs / 1000);
      const targetSec = Math.floor(effectiveTargetMs / 1000);
      const totalSeconds = Math.max(0, targetSec - wholeNowSec);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      cdDays.textContent = pad2(days);
      cdHours.textContent = pad2(hours);
      cdMinutes.textContent = pad2(minutes);
      cdSeconds.textContent = pad2(seconds);
      const compactText = `${pad2(days)}d : ${pad2(hours)}h : ${pad2(minutes)}m : ${pad2(seconds)}s`;
      miniCdReadout.textContent = compactText;

      const hitZeroNow = lastTotalSeconds !== null && lastTotalSeconds > 0 && totalSeconds === 0;
      lastTotalSeconds = totalSeconds;

      if (countdownCard.classList.contains("is-minimized") || (floatingWin && !floatingWin.closed)) {
        document.title = isJan1
          ? `HAPPY NEW YEAR ${currentYear}!`
          : `${compactText} — NY ${displayTargetYear}`;
      }

      if (floatingWin && !floatingWin.closed && floatingTimerEl && floatingYearEl && floatingClockEl) {
        floatingYearEl.textContent = String(isJan1 ? currentYear : displayTargetYear);
        floatingTimerEl.textContent = (isJan1 || hitZeroNow) ? `🎆 HAPPY NEW YEAR ${displayTargetYear}!` : compactText;
        floatingTimerEl.classList.toggle("ny-hit", isJan1 || hitZeroNow);
        floatingClockEl.textContent = tzMode === "pht"
          ? `${pad2(pht.hours)}:${pad2(pht.minutes)}:${pad2(pht.seconds)} PHT`
          : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      }

      if (hitZeroNow) {
        const wasTest = testCountdownTargetMs !== null;
        testCountdownTargetMs = null;
        const celebYear = wasTest ? displayTargetYear : currentYear;
        if (!wasTest) {
          midnightCelebratedYear = celebYear;
        }
        previewActive = wasTest;
        showHappyNewYear2027(celebYear, 30000);
        if (wasTest) {
          if (previewTimeoutId) window.clearTimeout(previewTimeoutId);
          previewTimeoutId = window.setTimeout(() => {
            previewActive = false;
          }, 30000);
        }
      } else if (isJan1) {
        celebrationYear.textContent = String(currentYear);
        midnightBanner.classList.remove("hidden");
        const activeHours = tzMode === "pht" ? pht.hours : now.getHours();
        const activeMinutes = tzMode === "pht" ? pht.minutes : now.getMinutes();
        if (midnightCelebratedYear !== currentYear && activeHours === 0 && activeMinutes < 5) {
          midnightCelebratedYear = currentYear;
          showHappyNewYear2027(currentYear, 30000);
        }
      } else if (!previewActive) {
        midnightBanner.classList.add("hidden");
      }
    }

    let previewActive = false;
    let previewTimeoutId = null;

    function launch2027Preview() {
      previewActive = true;
      const targetYear = Number(targetYearDisplay.textContent) || 2027;
      showHappyNewYear2027(targetYear, 20000);
      if (previewTimeoutId) window.clearTimeout(previewTimeoutId);
      previewTimeoutId = window.setTimeout(() => {
        previewActive = false;
        updateClockAndCountdown();
      }, 20000);
    }

    testCountdownBtn?.addEventListener("click", () => {
      audio.unlockAudio();
      previewActive = false;
      const wholeNowSec = Math.floor(getCorrectedNowMs() / 1000);
      testCountdownTargetMs = (wholeNowSec + 5) * 1000;
      lastTotalSeconds = 5;
      scheduleCountdownTick(true);
    });

    previewCelebrationBtn.addEventListener("click", launch2027Preview);
    fullscreenFireworksBtn.addEventListener("click", launch2027Preview);

    nyMoreFireworksBtn.addEventListener("click", () => {
      audio.unlockAudio();
      celebrationFireworks.triggerCelebration(12000);
      stageFireworks.launchSalvo(7);
    });

    nyCloseOverlayBtn.addEventListener("click", () => {
      nyOverlay.classList.add("hidden");
    });

    function scheduleCountdownTick(runNow = true) {
      if (countdownTickTimer) {
        window.clearTimeout(countdownTickTimer);
        countdownTickTimer = null;
      }
      if (runNow) {
        updateClockAndCountdown();
      }
      const msIntoSecond = ((getCorrectedNowMs() % 1000) + 1000) % 1000;
      const delay = 1000 - msIntoSecond + 15;
      countdownTickTimer = window.setTimeout(() => scheduleCountdownTick(true), delay);
    }

    // Online / Offline Status & Alert (probes real internet instead of trusting navigator.onLine alone)
    let networkToastTimer = null;
    let isTrulyOnline = navigator.onLine !== false;
    let probeInFlight = false;

    function showNetworkAlert(isOnline) {
      if (!networkAlertToast) return;
      if (networkToastTimer) {
        window.clearTimeout(networkToastTimer);
        networkToastTimer = null;
      }
      networkAlertToast.classList.toggle("is-offline", !isOnline);
      networkAlertIcon.textContent = isOnline ? "🟢" : "🟠";
      networkAlertTitle.textContent = isOnline
        ? "Online Mode — Connected"
        : "Offline Mode — Still Working";
      networkAlertDesc.textContent = isOnline
        ? "Internet connected. Countdown synced & TV Patrol on YouTube is ready."
        : "No internet, but Countdown, Lights, Snow, Fireworks & Saved MP3s keep working.";
      networkAlertToast.classList.remove("hidden");

      networkToastTimer = window.setTimeout(() => {
        networkAlertToast.classList.add("hidden");
      }, isOnline ? 6000 : 10000);
    }

    function applyNetworkState(online, notifyUser = false) {
      const nextState = Boolean(online);
      const changed = nextState !== isTrulyOnline;
      isTrulyOnline = nextState;

      if (networkStatusPill && networkStatusLabel) {
        networkStatusPill.classList.toggle("is-online", nextState);
        networkStatusPill.classList.toggle("is-offline", !nextState);
        networkStatusLabel.textContent = nextState ? "Online" : "Offline (Ready)";
      }
      if (notifyUser || changed) {
        showNetworkAlert(nextState);
      }
    }

    async function checkRealConnectivity(forceNotifyOnOffline = false) {
      if (navigator.onLine === false) {
        applyNetworkState(false, forceNotifyOnOffline || isTrulyOnline);
        return false;
      }
      if (window.location.protocol === "file:") {
        applyNetworkState(false, forceNotifyOnOffline);
        return false;
      }
      if (probeInFlight) return isTrulyOnline;
      probeInFlight = true;

      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 3500) : null;

      try {
        const res = await fetch(`./manifest.webmanifest?__netcheck=${Date.now()}`, {
          method: "HEAD",
          cache: "no-store",
          signal: controller ? controller.signal : undefined
        });
        const ok = Boolean(res && res.ok);
        const wasOffline = !isTrulyOnline;
        applyNetworkState(ok, (ok && wasOffline) || (!ok && forceNotifyOnOffline));
        if (ok && wasOffline) {
          syncServerTime();
        }
        return ok;
      } catch {
        applyNetworkState(false, forceNotifyOnOffline || isTrulyOnline);
        return false;
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
        probeInFlight = false;
      }
    }

    window.addEventListener("online", () => {
      checkRealConnectivity(false);
    });
    window.addEventListener("offline", () => {
      applyNetworkState(false, true);
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        checkRealConnectivity(false);
      }
    });
    networkStatusPill?.addEventListener("click", async () => {
      const ok = await checkRealConnectivity(true);
      showNetworkAlert(ok);
    });
    networkAlertClose?.addEventListener("click", () => {
      networkAlertToast?.classList.add("hidden");
    });

    // Initial UI + real connectivity probe (catches Windows/TV Wi-Fi off even when navigator.onLine stays true)
    applyNetworkState(navigator.onLine !== false, navigator.onLine === false);
    checkRealConnectivity(true);
    window.setInterval(() => {
      if (!document.hidden) {
        checkRealConnectivity(false);
      }
    }, 8000);

    scheduleCountdownTick(true);
    syncServerTime();

    // 5. Family Greeting Customization
    const savedSignature = localStorage.getItem(STORAGE_KEYS.familySignature);
    if (savedSignature) {
      familySignatureText.textContent = savedSignature;
      familyNameInput.value = savedSignature;
    }

    familyForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = familyNameInput.value.trim();
      const finalText = value || "From Our Home to Yours — Happy Holidays!";
      familySignatureText.textContent = finalText;
      localStorage.setItem(STORAGE_KEYS.familySignature, finalText);
    });

    // 6. Top Controls: Lights, Snow, TV Fullscreen
    lightsModeBtn.addEventListener("click", () => {
      const mode = lights.cycleMode();
      lightsModeLabel.textContent = mode;
    });

    snowToggleBtn.addEventListener("click", () => {
      const nextState = !snow.enabled;
      snow.setEnabled(nextState);
      snowToggleBtn.setAttribute("aria-pressed", String(nextState));
      snowToggleBtn.style.opacity = nextState ? "1" : "0.6";
    });

    let tvWakeLock = null;

    async function requestTvWakeLock() {
      try {
        if ("wakeLock" in navigator && !tvWakeLock) {
          tvWakeLock = await navigator.wakeLock.request("screen");
          tvWakeLock.addEventListener("release", () => {
            tvWakeLock = null;
          });
        }
      } catch {
        // Ignore on unsupported TV browsers
      }
    }

    // Keep TV screen awake on interaction and when tab returns visible
    document.addEventListener("pointerdown", requestTvWakeLock, { once: true, passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        requestTvWakeLock();
        if (audio.isPlaying && !audio.isMuted) {
          startVisualizer();
        }
      }
    });

    // TV Up / Down Scroll Controls
    function updateScrollButtons() {
      if (!scrollUpBtn || !scrollDownBtn) return;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      scrollUpBtn.disabled = window.scrollY <= 12;
      scrollDownBtn.disabled = window.scrollY >= maxScroll - 12;
    }

    scrollUpBtn?.addEventListener("click", () => {
      const step = Math.max(260, Math.round(window.innerHeight * 0.78));
      window.scrollBy({ top: -step, behavior: "smooth" });
    });

    scrollDownBtn?.addEventListener("click", () => {
      const step = Math.max(260, Math.round(window.innerHeight * 0.78));
      window.scrollBy({ top: step, behavior: "smooth" });
    });

    window.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons);
    updateScrollButtons();

    // Install on TV (PWA + Smart TV Install Guide)
    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    let deferredInstallPrompt = null;
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (isStandalone && installTvLabel) {
      installTvLabel.textContent = "Installed on TV";
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      triggerNativeInstallBtn?.classList.remove("hidden");
      if (installModalStatus) {
        installModalStatus.innerHTML = "Your TV/browser is ready for one-tap installation. Click <strong>Install App Now</strong> below.";
      }
      if (installTvModal && !installTvModal.classList.contains("hidden")) {
        promptNativeInstall();
      }
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      triggerNativeInstallBtn?.classList.add("hidden");
      if (installTvLabel) {
        installTvLabel.textContent = "Installed on TV";
      }
      installTvModal?.classList.add("hidden");
    });

    async function promptNativeInstall() {
      if (!deferredInstallPrompt) return false;
      deferredInstallPrompt.prompt();
      const result = await deferredInstallPrompt.userChoice.catch(() => null);
      if (result && result.outcome === "accepted") {
        deferredInstallPrompt = null;
        installTvModal?.classList.add("hidden");
        return true;
      }
      return false;
    }

    installTvBtn?.addEventListener("click", async () => {
      if (isStandalone) return;
      if (deferredInstallPrompt) {
        await promptNativeInstall();
        return;
      }
      if (window.location.protocol === "file:" && installModalStatus) {
        installModalStatus.textContent = "Automatic installation only works when opened from your hosted HTTPS site (not a local file://).";
      } else if (installModalStatus) {
        installModalStatus.textContent = "This TV browser does not support automatic website installation (Smart TV browsers block websites from installing apps on their own). Use your TV browser's ★ Bookmark / Add to Home button instead:";
      }
      installTvModal?.classList.remove("hidden");
    });

    triggerNativeInstallBtn?.addEventListener("click", async () => {
      await promptNativeInstall();
    });

    closeInstallModalBtn?.addEventListener("click", () => {
      installTvModal?.classList.add("hidden");
    });
    doneInstallModalBtn?.addEventListener("click", () => {
      installTvModal?.classList.add("hidden");
    });
    installTvModal?.addEventListener("click", (e) => {
      if (e.target === installTvModal) {
        installTvModal.classList.add("hidden");
      }
    });

    // 7. Interactive Fireworks Controls & Sound
    function syncFireworksSoundButton() {
      const on = audio.fireworksSoundEnabled;
      fireworksSoundBtn.classList.toggle("active", on);
      fireworksSoundBtn.setAttribute("aria-pressed", String(on));
      fireworksSoundBtn.textContent = on ? "🔊 Firework Sound: ON" : "🔇 Firework Sound: OFF";
    }
    syncFireworksSoundButton();

    fireworksSoundBtn.addEventListener("click", async () => {
      await audio.unlockAudio();
      audio.setFireworksSoundEnabled(!audio.fireworksSoundEnabled);
      syncFireworksSoundButton();
      if (audio.fireworksSoundEnabled) {
        stageFireworks.launchRandom();
      }
    });

    fireworksCanvas.addEventListener("click", async (e) => {
      await audio.unlockAudio();
      const rect = fireworksCanvas.getBoundingClientRect();
      stageFireworks.launchTo(e.clientX - rect.left, e.clientY - rect.top);
    });

    launchBurstBtn.addEventListener("click", async () => {
      await audio.unlockAudio();
      stageFireworks.launchSalvo(8);
    });

    function syncAutoFireworksButton() {
      autoFireworksBtn.classList.toggle("active", stageFireworks.autoShow);
      autoFireworksBtn.setAttribute("aria-pressed", String(stageFireworks.autoShow));
      autoFireworksBtn.textContent = stageFireworks.autoShow ? "✨ Auto Show: ON" : "✨ Auto Show: OFF";
    }
    syncAutoFireworksButton();

    autoFireworksBtn.addEventListener("click", async () => {
      await audio.unlockAudio();
      stageFireworks.autoShow = !stageFireworks.autoShow;
      syncAutoFireworksButton();
    });

    // 9. Keyboard & TV Remote Shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "Escape" && !installTvModal?.classList.contains("hidden")) {
        e.preventDefault();
        installTvModal.classList.add("hidden");
      } else if (e.key === "Escape" && !nyOverlay.classList.contains("hidden")) {
        e.preventDefault();
        nyOverlay.classList.add("hidden");
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        audio.toggleMute();
      } else if (e.code === "Space" && tag !== "BUTTON" && tag !== "A") {
        e.preventDefault();
        audio.togglePlay();
      }
    });
  });
})();
