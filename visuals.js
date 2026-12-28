(() => {
  "use strict";

  const BULB_PALETTE = [
    { color: "#ff4d5a", glow: "rgba(255, 77, 90, 0.65)" },
    { color: "#ffd166", glow: "rgba(255, 209, 102, 0.65)" },
    { color: "#34d399", glow: "rgba(52, 211, 153, 0.62)" },
    { color: "#60a5fa", glow: "rgba(96, 165, 250, 0.62)" },
    { color: "#f9a8d4", glow: "rgba(249, 168, 212, 0.62)" }
  ];

  const LIGHT_MODES = ["Twinkle", "Chase", "Wave", "Steady", "Off"];

  function getOptimalDpr() {
    // Keep 1x DPR on large TV/desktop screens so 4K/1080p TVs don't overdraw 4x canvas pixels
    if (window.innerWidth >= 1024) return 1;
    return Math.min(window.devicePixelRatio || 1, 1.5);
  }

  class ChristmasLightsController {
    constructor(containerEl) {
      this.container = containerEl;
      this.bulbs = [];
      this.modeIndex = 0;
      this.tick = 0;
      this.intervalId = null;

      this.buildStrand();
      window.addEventListener("resize", () => this.buildStrand());
      this.start();
    }

    buildStrand() {
      if (!this.container) return;
      const count = Math.max(12, Math.min(28, Math.floor(window.innerWidth / 52)));
      this.container.innerHTML = "";
      this.bulbs = [];

      for (let i = 0; i < count; i++) {
        const bulb = document.createElement("span");
        const palette = BULB_PALETTE[i % BULB_PALETTE.length];
        bulb.className = "light-bulb";
        bulb.style.setProperty("--bulb-color", palette.color);
        bulb.style.setProperty("--bulb-glow", palette.glow);
        this.container.appendChild(bulb);
        this.bulbs.push(bulb);
      }
      this.renderFrame();
    }

    getMode() {
      return LIGHT_MODES[this.modeIndex];
    }

    cycleMode() {
      this.modeIndex = (this.modeIndex + 1) % LIGHT_MODES.length;
      this.renderFrame();
      return this.getMode();
    }

    start() {
      if (this.intervalId) return;
      this.intervalId = window.setInterval(() => {
        if (document.hidden) return;
        const mode = this.getMode();
        if (mode === "Steady" || mode === "Off") return;
        this.tick += 1;
        this.renderFrame();
      }, 320);
    }

    renderFrame() {
      const mode = this.getMode();
      for (let idx = 0; idx < this.bulbs.length; idx++) {
        const bulb = this.bulbs[idx];
        let lit = true;
        if (mode === "Off") {
          lit = false;
        } else if (mode === "Steady") {
          lit = true;
        } else if (mode === "Twinkle") {
          lit = (idx + this.tick) % 2 === 0 || (idx * 3 + this.tick) % 5 === 0;
        } else if (mode === "Chase") {
          lit = idx % 3 === this.tick % 3;
        } else if (mode === "Wave") {
          const wavePos = this.tick % this.bulbs.length;
          const dist = Math.abs(idx - wavePos);
          lit = dist <= 3 || dist >= this.bulbs.length - 3;
        }
        bulb.classList.toggle("dim", !lit);
      }
    }
  }

  class SnowEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.enabled = true;
      this.flakes = [];
      this.width = 0;
      this.height = 0;
      this.rafId = null;
      this.lastFrameTime = 0;

      // Pre-render a single snowflake sprite for fast GPU drawImage instead of 130 arc() paths/frame
      this.sprite = document.createElement("canvas");
      this.sprite.width = 12;
      this.sprite.height = 12;
      const sCtx = this.sprite.getContext("2d");
      const grad = sCtx.createRadialGradient(6, 6, 1, 6, 6, 6);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 12, 12);

      this.resize();
      window.addEventListener("resize", () => this.resize());
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && this.enabled) {
          this.lastFrameTime = 0;
          this.ensureLoop();
        }
      });
      this.ensureLoop();
    }

    resize() {
      const dpr = getOptimalDpr();
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(60, Math.max(24, Math.floor((this.width * this.height) / 34000)));
      while (this.flakes.length < targetCount) {
        this.flakes.push(this.createFlake(true));
      }
      if (this.flakes.length > targetCount) {
        this.flakes.length = targetCount;
      }
    }

    createFlake(randomY = false) {
      const size = 4 + Math.random() * 6;
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -12,
        size,
        vy: 0.75 + size * 0.14 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2
      };
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        if (this.rafId) {
          window.cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        this.ctx.clearRect(0, 0, this.width, this.height);
      } else {
        this.lastFrameTime = 0;
        this.ensureLoop();
      }
    }

    ensureLoop() {
      if (this.rafId || !this.enabled || document.hidden) return;
      const step = (now) => {
        if (!this.enabled || document.hidden) {
          this.rafId = null;
          return;
        }

        // Cap ambient snow at ~30 FPS to keep Smart TV UI & scrolling silky smooth
        if (now - this.lastFrameTime >= 32) {
          const dt = this.lastFrameTime ? Math.min(2.2, (now - this.lastFrameTime) / 32) : 1;
          this.lastFrameTime = now;
          this.ctx.clearRect(0, 0, this.width, this.height);

          for (let i = 0; i < this.flakes.length; i++) {
            const f = this.flakes[i];
            f.phase += 0.03 * dt;
            f.x += (f.vx + Math.sin(f.phase) * 0.35) * dt;
            f.y += f.vy * dt;

            if (f.y > this.height + 12) {
              this.flakes[i] = this.createFlake(false);
            } else {
              if (f.x > this.width + 12) f.x = -12;
              if (f.x < -12) f.x = this.width + 12;
              this.ctx.drawImage(this.sprite, f.x, f.y, f.size, f.size);
            }
          }
        }
        this.rafId = window.requestAnimationFrame(step);
      };
      this.rafId = window.requestAnimationFrame(step);
    }
  }

  class FireworksEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this._autoShow = Boolean(options.autoShow);
      this.transparentBg = Boolean(options.transparentBg);
      this.onLaunch = typeof options.onLaunch === "function" ? options.onLaunch : null;
      this.onExplode = typeof options.onExplode === "function" ? options.onExplode : null;
      this.rockets = [];
      this.particles = [];
      this.width = 0;
      this.height = 0;
      this.lastAutoLaunch = 0;
      this.celebrationUntil = 0;
      this.rafId = null;

      this.resize();
      window.addEventListener("resize", () => this.resize());
      if (this._autoShow) {
        this.wake();
      }
    }

    get autoShow() {
      return this._autoShow;
    }

    set autoShow(value) {
      this._autoShow = Boolean(value);
      if (this._autoShow) {
        this.wake();
      }
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = getOptimalDpr();
      this.width = Math.max(300, rect.width || window.innerWidth);
      this.height = Math.max(220, rect.height || window.innerHeight);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    launchTo(targetX, targetY) {
      const startX = this.width * (0.25 + Math.random() * 0.5);
      const startY = this.height - 6;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const frames = 26 + Math.random() * 12;
      const hue = Math.floor(Math.random() * 360);

      this.rockets.push({
        x: startX,
        y: startY,
        vx: dx / frames,
        vy: dy / frames,
        targetY,
        hue,
        trail: []
      });
      if (this.onLaunch) this.onLaunch();
      this.wake();
    }

    launchRandom() {
      const tx = this.width * (0.12 + Math.random() * 0.76);
      const ty = this.height * (0.14 + Math.random() * 0.42);
      this.launchTo(tx, ty);
    }

    launchSalvo(count = 6) {
      for (let i = 0; i < count; i++) {
        window.setTimeout(() => this.launchRandom(), i * 140);
      }
    }

    triggerCelebration(durationMs = 15000) {
      this.celebrationUntil = Date.now() + durationMs;
      this.wake();
      this.launchSalvo(6);
    }

    explode(x, y, baseHue) {
      if (this.onExplode) this.onExplode();
      // Cap total active particles so Smart TVs stay smooth even during big salvos
      if (this.particles.length > 320) return;
      const count = 36 + Math.floor(Math.random() * 20);
      const secondaryHue = (baseHue + 42) % 360;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 1.6 + Math.random() * 4.2;
        const hue = i % 3 === 0 ? secondaryHue : baseHue;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.015 + Math.random() * 0.015,
          size: 2 + Math.random() * 2,
          hue
        });
      }
    }

    wake() {
      if (this.rafId) return;

      const loop = (now) => {
        const inCelebration = Date.now() < this.celebrationUntil;
        const active = this.rockets.length > 0 || this.particles.length > 0 || this._autoShow || inCelebration;

        if (!active) {
          if (this.transparentBg) {
            this.ctx.clearRect(0, 0, this.width, this.height);
          } else {
            this.ctx.fillStyle = "rgba(5, 10, 20, 1)";
            this.ctx.fillRect(0, 0, this.width, this.height);
          }
          this.rafId = null;
          return;
        }

        if (this.transparentBg) {
          this.ctx.clearRect(0, 0, this.width, this.height);
        } else {
          this.ctx.fillStyle = "rgba(5, 10, 20, 0.28)";
          this.ctx.fillRect(0, 0, this.width, this.height);
        }

        const interval = inCelebration ? 420 : 1200;
        if ((this._autoShow || inCelebration) && now - this.lastAutoLaunch > interval) {
          this.lastAutoLaunch = now;
          this.launchRandom();
        }

        // Update rockets
        for (let i = this.rockets.length - 1; i >= 0; i--) {
          const r = this.rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 5) r.trail.shift();

          r.x += r.vx;
          r.y += r.vy;

          this.ctx.fillStyle = `hsl(${r.hue}, 100%, 75%)`;
          this.ctx.fillRect(r.x - 2, r.y - 2, 4, 4);

          if (r.trail.length > 1) {
            this.ctx.beginPath();
            this.ctx.moveTo(r.trail[0].x, r.trail[0].y);
            for (let t = 1; t < r.trail.length; t++) {
              this.ctx.lineTo(r.trail[t].x, r.trail[t].y);
            }
            this.ctx.strokeStyle = `hsla(${r.hue}, 100%, 70%, 0.45)`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
          }

          if (r.y <= r.targetY) {
            this.explode(r.x, r.y, r.hue);
            this.rockets.splice(i, 1);
          }
        }

        // Update particles using fillRect (dramatically faster than arc() paths on Smart TV GPUs)
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.vx *= 0.98;
          p.vy = p.vy * 0.98 + 0.05;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            this.particles.splice(i, 1);
            continue;
          }

          this.ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${p.alpha})`;
          this.ctx.fillRect(p.x, p.y, p.size, p.size);
        }

        this.rafId = window.requestAnimationFrame(loop);
      };

      this.rafId = window.requestAnimationFrame(loop);
    }
  }

  window.HolidayVisuals = {
    ChristmasLightsController,
    SnowEngine,
    FireworksEngine
  };
})();
