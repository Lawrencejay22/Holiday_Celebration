(() => {
  "use strict";

  const BULB_PALETTE = [
    { color: "#ff4d5a", glow: "rgba(255, 77, 90, 0.72)" },
    { color: "#ffd166", glow: "rgba(255, 209, 102, 0.72)" },
    { color: "#34d399", glow: "rgba(52, 211, 153, 0.7)" },
    { color: "#60a5fa", glow: "rgba(96, 165, 250, 0.7)" },
    { color: "#f9a8d4", glow: "rgba(249, 168, 212, 0.7)" }
  ];

  const LIGHT_MODES = ["Twinkle", "Chase", "Wave", "Steady", "Off"];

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
      const count = Math.max(14, Math.min(48, Math.floor(window.innerWidth / 34)));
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
        this.tick += 1;
        this.renderFrame();
      }, 280);
    }

    renderFrame() {
      const mode = this.getMode();
      this.bulbs.forEach((bulb, idx) => {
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
      });
    }
  }

  class SnowEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.enabled = true;
      this.flakes = [];
      this.width = 0;
      this.height = 0;
      this.rafId = null;

      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.start();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(130, Math.max(45, Math.floor((this.width * this.height) / 16000)));
      while (this.flakes.length < targetCount) {
        this.flakes.push(this.createFlake(true));
      }
      if (this.flakes.length > targetCount) {
        this.flakes.length = targetCount;
      }
    }

    createFlake(randomY = false) {
      const radius = 1.2 + Math.random() * 3.2;
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -10,
        r: radius,
        vy: 0.45 + radius * 0.35 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.55
      };
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }

    start() {
      const step = () => {
        if (this.enabled) {
          this.ctx.clearRect(0, 0, this.width, this.height);
          for (let i = 0; i < this.flakes.length; i++) {
            const f = this.flakes[i];
            f.phase += 0.015;
            f.x += f.vx + Math.sin(f.phase) * 0.35;
            f.y += f.vy;

            if (f.y > this.height + 10) {
              this.flakes[i] = this.createFlake(false);
            } else {
              if (f.x > this.width + 10) f.x = -10;
              if (f.x < -10) f.x = this.width + 10;

              this.ctx.beginPath();
              this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              this.ctx.fillStyle = `rgba(244, 249, 255, ${f.alpha})`;
              this.ctx.fill();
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
      this.ctx = canvas.getContext("2d");
      this.autoShow = Boolean(options.autoShow);
      this.transparentBg = Boolean(options.transparentBg);
      this.onLaunch = typeof options.onLaunch === "function" ? options.onLaunch : null;
      this.onExplode = typeof options.onExplode === "function" ? options.onExplode : null;
      this.rockets = [];
      this.particles = [];
      this.width = 0;
      this.height = 0;
      this.lastAutoLaunch = 0;
      this.celebrationUntil = 0;

      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.start();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      const frames = 28 + Math.random() * 14;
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
    }

    launchRandom() {
      const tx = this.width * (0.12 + Math.random() * 0.76);
      const ty = this.height * (0.14 + Math.random() * 0.42);
      this.launchTo(tx, ty);
    }

    launchSalvo(count = 6) {
      for (let i = 0; i < count; i++) {
        window.setTimeout(() => this.launchRandom(), i * 130);
      }
    }

    triggerCelebration(durationMs = 15000) {
      this.celebrationUntil = Date.now() + durationMs;
      this.launchSalvo(7);
    }

    explode(x, y, baseHue) {
      if (this.onExplode) this.onExplode();
      const count = 48 + Math.floor(Math.random() * 34);
      const secondaryHue = (baseHue + 42) % 360;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 1.6 + Math.random() * 4.4;
        const hue = i % 3 === 0 ? secondaryHue : baseHue;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.014,
          size: 1.7 + Math.random() * 2.1,
          hue
        });
      }
    }

    start() {
      const loop = (now) => {
        if (this.transparentBg) {
          this.ctx.clearRect(0, 0, this.width, this.height);
        } else {
          this.ctx.fillStyle = "rgba(5, 10, 20, 0.24)";
          this.ctx.fillRect(0, 0, this.width, this.height);
        }

        const inCelebration = Date.now() < this.celebrationUntil;
        const interval = inCelebration ? 360 : 1150;
        if ((this.autoShow || inCelebration) && now - this.lastAutoLaunch > interval) {
          this.lastAutoLaunch = now;
          this.launchRandom();
        }

        // Update rockets
        for (let i = this.rockets.length - 1; i >= 0; i--) {
          const r = this.rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 7) r.trail.shift();

          r.x += r.vx;
          r.y += r.vy;

          this.ctx.beginPath();
          this.ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
          this.ctx.fillStyle = `hsl(${r.hue}, 100%, 75%)`;
          this.ctx.fill();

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

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.vx *= 0.982;
          p.vy = p.vy * 0.982 + 0.045;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            this.particles.splice(i, 1);
            continue;
          }

          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          this.ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${p.alpha})`;
          this.ctx.fill();
        }

        window.requestAnimationFrame(loop);
      };

      window.requestAnimationFrame(loop);
    }
  }

  window.HolidayVisuals = {
    ChristmasLightsController,
    SnowEngine,
    FireworksEngine
  };
})();
