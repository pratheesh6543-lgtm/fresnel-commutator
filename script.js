/**
 * Fresnel Commutator — Core Game Architecture
 * Coastal Lighthouse Theme (Initial Build)
 */
(() => {
  'use strict';

  /* -------------------------------------------------------------------------- */
  /* Configuration                                                              */
  /* -------------------------------------------------------------------------- */
  const GameConfig = {
    title: 'Fresnel Commutator',
    version: '0.1.0',
    palette: {
      skyTop: '#06101c',
      skyMid: '#0d2236',
      skyHorizon: '#1c3f57',
      moon: '#f5ecd7',
      seaDeep: '#071a29',
      seaMid: '#0e2d42',
      seaCrest: '#316a84',
      beamCore: 'rgba(255, 246, 204, 0.65)',
      beamMid: 'rgba(255, 200, 92, 0.24)',
      beamEdge: 'rgba(255, 180, 64, 0)',
      towerLight: '#ece5d6',
      towerShadow: '#cfc6b3',
      towerStripe: '#b84a39',
      roof: '#8f382c',
      brass: '#d8a64e',
      cliffDark: '#0f1821',
      cliffLight: '#1c2b38',
    },
    beam: {
      autoSweepSpeed: 0.42, // radians per second
      manualSpeed: 1.65,    // radians per second
      spread: 0.16,         // half-angle in radians
    },
    environment: {
      starCount: 110,
      mistCount: 28,
      waveLayers: 4,
    },
  };

  /* -------------------------------------------------------------------------- */
  /* Asset Manager                                                              */
  /* -------------------------------------------------------------------------- */
  class AssetManager {
    constructor() {
      this.data = {};
      this.images = new Map();
    }

    async loadJSON(key, url) {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const json = await res.json();
        this.data[key] = json;
        return json;
      } catch {
        // Gracefully fall back when opened directly via file://
        return null;
      }
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Input Handler                                                              */
  /* -------------------------------------------------------------------------- */
  class InputHandler {
    constructor(canvas) {
      this.canvas = canvas;
      this.keys = new Set();
      this.pointer = { x: 0, y: 0, active: false };
      this.callbacks = {
        onTogglePause: null,
        onToggleSweep: null,
      };

      this._bindEvents();
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        this.keys.add(e.code);

        if (e.code === 'KeyP' && typeof this.callbacks.onTogglePause === 'function') {
          this.callbacks.onTogglePause();
        }
        if (e.code === 'Space' && typeof this.callbacks.onToggleSweep === 'function') {
          this.callbacks.onToggleSweep();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      const updatePointer = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = clientX - rect.left;
        this.pointer.y = clientY - rect.top;
        this.pointer.active = true;
      };

      this.canvas.addEventListener('mousemove', (e) => {
        updatePointer(e.clientX, e.clientY);
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.pointer.active = false;
      });

      this.canvas.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length > 0) {
            updatePointer(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
    }

    getRotationInput() {
      let dir = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir += 1;
      return dir;
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Audio Manager (Web Audio ready for coastal ambience)                       */
  /* -------------------------------------------------------------------------- */
  class AudioManager {
    constructor() {
      this.enabled = false;
      this.ctx = null;
      this.ambientGain = null;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this._ensureContext();
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        if (this.ambientGain) {
          this.ambientGain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 0.4);
        }
      } else if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.25);
      }
      return this.enabled;
    }

    _ensureContext() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      // Gentle filtered noise simulating distant ocean surf
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();

      this.ambientGain = gain;
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Renderer                                                                   */
  /* -------------------------------------------------------------------------- */
  class Renderer {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.config = config;
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.stars = [];
      this.mist = [];

      this.resize();
      this._initAtmosphere();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    _initAtmosphere() {
      this.stars = Array.from({ length: this.config.environment.starCount }, () => ({
        x: Math.random(),
        y: Math.random() * 0.62,
        r: Math.random() * 1.4 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.2 + 0.5,
      }));

      this.mist = Array.from({ length: this.config.environment.mistCount }, () => ({
        x: Math.random(),
        y: 0.56 + Math.random() * 0.36,
        radius: 50 + Math.random() * 110,
        speed: 0.008 + Math.random() * 0.015,
        alpha: 0.02 + Math.random() * 0.04,
      }));
    }

    getLampOrigin() {
      const x = this.width * 0.24;
      const horizonY = this.height * 0.66;
      const towerHeight = Math.min(this.height * 0.38, 280);
      return {
        x,
        y: horizonY - towerHeight + 18,
        baseY: horizonY,
        towerHeight,
      };
    }

    render(state, time) {
      const ctx = this.ctx;
      const { width: w, height: h } = this;
      const horizonY = h * 0.66;
      const lamp = this.getLampOrigin();

      ctx.clearRect(0, 0, w, h);

      this._drawSky(ctx, w, h, horizonY);
      this._drawStars(ctx, w, h, time);
      this._drawMoon(ctx, w, h);
      this._drawFresnelBeam(ctx, lamp, w, h, state.beamAngle);
      this._drawSea(ctx, w, h, horizonY, time);
      this._drawMist(ctx, w, h, time);
      this._drawCliff(ctx, w, h, horizonY, lamp.x);
      this._drawLighthouse(ctx, lamp, state.beamAngle, time);
      this._drawVignette(ctx, w, h);
    }

    _drawSky(ctx, w, h, horizonY) {
      const p = this.config.palette;
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
      grad.addColorStop(0, p.skyTop);
      grad.addColorStop(0.6, p.skyMid);
      grad.addColorStop(1, p.skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, horizonY + 2);
    }

    _drawStars(ctx, w, h, time) {
      ctx.save();
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
        ctx.fillStyle = `rgba(245, 240, 224, ${twinkle * 0.78})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMoon(ctx, w, h) {
      const mx = w * 0.78;
      const my = h * 0.2;
      const mr = Math.min(w, h) * 0.045;

      const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.2);
      glow.addColorStop(0, 'rgba(245, 236, 215, 0.28)');
      glow.addColorStop(0.5, 'rgba(130, 175, 200, 0.08)');
      glow.addColorStop(1, 'rgba(130, 175, 200, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.config.palette.moon;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawFresnelBeam(ctx, lamp, w, h, angle) {
      const p = this.config.palette;
      const reach = Math.hypot(w, h) * 1.15;
      const spread = this.config.beam.spread;

      // Primary and opposing Fresnel lens beams
      const angles = [angle, angle + Math.PI];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const intensity = i === 0 ? 1 : 0.45;
        const grad = ctx.createRadialGradient(lamp.x, lamp.y, 10, lamp.x, lamp.y, reach);
        grad.addColorStop(0, i === 0 ? p.beamCore : 'rgba(255, 224, 150, 0.28)');
        grad.addColorStop(0.28, i === 0 ? p.beamMid : 'rgba(255, 190, 90, 0.12)');
        grad.addColorStop(1, p.beamEdge);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lamp.x, lamp.y);
        ctx.arc(lamp.x, lamp.y, reach, a - spread, a + spread);
        ctx.closePath();
        ctx.globalAlpha = intensity;
        ctx.fill();
      }

      // Soft ambient halo around lantern room
      const halo = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 90);
      halo.addColorStop(0, 'rgba(255, 244, 196, 0.85)');
      halo.addColorStop(0.35, 'rgba(255, 198, 86, 0.28)');
      halo.addColorStop(1, 'rgba(255, 198, 86, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, 90, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawSea(ctx, w, h, horizonY, time) {
      const p = this.config.palette;
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, p.seaMid);
      seaGrad.addColorStop(0.45, '#0a2234');
      seaGrad.addColorStop(1, p.seaDeep);
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Subtle moon shimmer column
      const mx = w * 0.78;
      ctx.save();
      for (let i = 0; i < 18; i++) {
        const t = i / 18;
        const y = horizonY + 8 + t * (h - horizonY - 12);
        const waveOffset = Math.sin(time * 1.4 + i * 0.9) * (6 + t * 14);
        const width = 22 + t * 90 + Math.sin(time * 2 + i) * 10;
        ctx.fillStyle = `rgba(245, 236, 215, ${(1 - t * 0.65) * 0.12})`;
        ctx.fillRect(mx - width / 2 + waveOffset, y, width, 2);
      }
      ctx.restore();

      // Layered coastal swells
      const layers = this.config.environment.waveLayers;
      for (let l = 0; l < layers; l++) {
        const depth = l / (layers - 1);
        const baseY = horizonY + 18 + depth * (h - horizonY) * 0.72;
        const amp = 3 + depth * 9;
        const freq = 0.008 - depth * 0.0025;
        const speed = 0.6 + l * 0.25;

        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const y =
            baseY +
            Math.sin(x * freq + time * speed + l * 1.7) * amp +
            Math.cos(x * freq * 1.8 - time * speed * 0.6) * (amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        ctx.fillStyle = `rgba(7, 25, 39, ${0.28 + depth * 0.34})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(92, 162, 190, ${0.14 + (1 - depth) * 0.12})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    _drawMist(ctx, w, h, time) {
      ctx.save();
      for (const m of this.mist) {
        const px = ((m.x + time * m.speed) % 1.2 - 0.1) * w;
        const py = m.y * h;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, m.radius);
        grad.addColorStop(0, `rgba(180, 214, 228, ${m.alpha})`);
        grad.addColorStop(1, 'rgba(180, 214, 228, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCliff(ctx, w, h, horizonY, towerX) {
      const p = this.config.palette;
      const cliffPeakY = horizonY - 4;
      const rightEdge = Math.min(towerX + w * 0.18, w * 0.48);

      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, horizonY - 42);
      ctx.lineTo(towerX * 0.45, horizonY - 26);
      ctx.lineTo(towerX - 42, cliffPeakY);
      ctx.lineTo(towerX + 54, cliffPeakY + 2);
      ctx.lineTo(towerX + 108, horizonY + 28);
      ctx.lineTo(rightEdge, horizonY + 62);
      ctx.lineTo(rightEdge + 40, h);
      ctx.closePath();

      const cliffGrad = ctx.createLinearGradient(0, cliffPeakY, 0, h);
      cliffGrad.addColorStop(0, p.cliffLight);
      cliffGrad.addColorStop(1, p.cliffDark);
      ctx.fillStyle = cliffGrad;
      ctx.fill();
    }

    _drawLighthouse(ctx, lamp, beamAngle, time) {
      const p = this.config.palette;
      const { x, y: lampY, baseY, towerHeight } = lamp;
      const bottomHalfW = 30;
      const topHalfW = 16;
      const bodyTopY = lampY + 20;

      // Tower stone foundation
      ctx.fillStyle = '#243442';
      ctx.fillRect(x - bottomHalfW - 8, baseY - 12, (bottomHalfW + 8) * 2, 16);

      // Tower body
      ctx.beginPath();
      ctx.moveTo(x - bottomHalfW, baseY - 6);
      ctx.lineTo(x - topHalfW, bodyTopY);
      ctx.lineTo(x + topHalfW, bodyTopY);
      ctx.lineTo(x + bottomHalfW, baseY - 6);
      ctx.closePath();
      ctx.fillStyle = p.towerLight;
      ctx.fill();

      // Subtle shaded right edge for cylindrical depth
      ctx.beginPath();
      ctx.moveTo(x + 2, baseY - 6);
      ctx.lineTo(x + 1, bodyTopY);
      ctx.lineTo(x + topHalfW, bodyTopY);
      ctx.lineTo(x + bottomHalfW, baseY - 6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 28, 42, 0.22)';
      ctx.fill();

      // Crimson maritime stripes
      const drawStripe = (t0, t1) => {
        const y0 = baseY - 6 - (baseY - 6 - bodyTopY) * t0;
        const y1 = baseY - 6 - (baseY - 6 - bodyTopY) * t1;
        const w0 = bottomHalfW + (topHalfW - bottomHalfW) * t0;
        const w1 = bottomHalfW + (topHalfW - bottomHalfW) * t1;
        ctx.beginPath();
        ctx.moveTo(x - w0, y0);
        ctx.lineTo(x - w1, y1);
        ctx.lineTo(x + w1, y1);
        ctx.lineTo(x + w0, y0);
        ctx.closePath();
        ctx.fillStyle = p.towerStripe;
        ctx.fill();
      };
      drawStripe(0.24, 0.42);
      drawStripe(0.62, 0.78);

      // Small arched tower windows
      ctx.fillStyle = 'rgba(255, 214, 120, 0.72)';
      ctx.fillRect(x - 3, baseY - towerHeight * 0.36, 6, 11);
      ctx.fillRect(x - 2.5, baseY - towerHeight * 0.62, 5, 9);

      // Gallery deck / railing
      ctx.fillStyle = '#1b2b38';
      ctx.fillRect(x - topHalfW - 8, bodyTopY - 4, (topHalfW + 8) * 2, 6);
      ctx.fillStyle = p.brass;
      ctx.fillRect(x - topHalfW - 6, bodyTopY - 6, (topHalfW + 6) * 2, 2);

      // Lantern room glass housing
      const glassH = 26;
      const glassW = topHalfW * 1.5;
      ctx.fillStyle = 'rgba(22, 38, 54, 0.85)';
      ctx.fillRect(x - glassW / 2, lampY - glassH / 2 + 4, glassW, glassH);

      // Inner Fresnel lens glow with gentle commutator rotation pulse
      const corePulse = 0.85 + 0.15 * Math.sin(time * 3 + beamAngle * 2);
      const lensGrad = ctx.createRadialGradient(x, lampY, 1, x, lampY, glassW * 0.7);
      lensGrad.addColorStop(0, `rgba(255, 250, 224, ${corePulse})`);
      lensGrad.addColorStop(0.55, 'rgba(255, 200, 82, 0.75)');
      lensGrad.addColorStop(1, 'rgba(255, 180, 64, 0.15)');
      ctx.fillStyle = lensGrad;
      ctx.fillRect(x - glassW / 2 + 2, lampY - glassH / 2 + 6, glassW - 4, glassH - 4);

      // Rotating brass commutator ring indicator
      const markerX = x + Math.cos(beamAngle) * (glassW * 0.36);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(markerX - 1.5, lampY - glassH / 2 + 6, 3, glassH - 4);

      // Lantern dome roof
      ctx.beginPath();
      ctx.moveTo(x - topHalfW - 3, lampY - glassH / 2 + 5);
      ctx.quadraticCurveTo(x, lampY - glassH - 8, x + topHalfW + 3, lampY - glassH / 2 + 5);
      ctx.closePath();
      ctx.fillStyle = p.roof;
      ctx.fill();

      // Lightning rod spire
      ctx.strokeStyle = p.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, lampY - glassH - 1);
      ctx.lineTo(x, lampY - glassH - 14);
      ctx.stroke();
    }

    _drawVignette(ctx, w, h) {
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.35,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(2, 8, 16, 0.52)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Game Engine                                                                */
  /* -------------------------------------------------------------------------- */
  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.assets = new AssetManager();
      this.input = new InputHandler(this.canvas);
      this.audio = new AudioManager();
      this.renderer = new Renderer(this.canvas, GameConfig);

      this.state = {
        mode: 'standby', // 'standby' | 'running' | 'paused'
        beamAngle: -0.18,
        autoSweep: true,
        elapsed: 0,
      };

      this.ui = {
        overlay: document.getElementById('overlay'),
        overlayTitle: document.getElementById('overlay-title'),
        overlayDesc: document.getElementById('overlay-desc'),
        btnStart: document.getElementById('btn-start'),
        btnPause: document.getElementById('btn-pause'),
        btnAudio: document.getElementById('btn-toggle-audio'),
        hudAngle: document.getElementById('hud-angle'),
        hudPhase: document.getElementById('hud-phase'),
        hudState: document.getElementById('hud-state'),
      };

      this._lastTimestamp = 0;
      this._rafId = null;

      this._bindUI();
      this._bindInputCallbacks();
      this._loadInitialAssets();
      this._startLoop();
    }

    async _loadInitialAssets() {
      const config = await this.assets.loadJSON('config', 'assets/data/config.json');
      if (config && config.title) {
        document.title = config.title;
      }
    }

    _bindUI() {
      window.addEventListener('resize', () => this.renderer.resize());

      this.ui.btnStart.addEventListener('click', () => {
        if (this.state.mode === 'standby' || this.state.mode === 'paused') {
          this.setMode('running');
        }
      });

      this.ui.btnPause.addEventListener('click', () => {
        this.togglePause();
      });

      this.ui.btnAudio.addEventListener('click', () => {
        const on = this.audio.toggle();
        this.ui.btnAudio.textContent = on ? 'Sound: On' : 'Sound: Off';
        this.ui.btnAudio.setAttribute('aria-pressed', String(on));
      });
    }

    _bindInputCallbacks() {
      this.input.callbacks.onTogglePause = () => {
        if (this.state.mode !== 'standby') {
          this.togglePause();
        }
      };

      this.input.callbacks.onToggleSweep = () => {
        if (this.state.mode === 'running') {
          this.state.autoSweep = !this.state.autoSweep;
        }
      };
    }

    setMode(nextMode) {
      this.state.mode = nextMode;

      if (nextMode === 'running') {
        this.ui.overlay.classList.remove('visible');
        this.ui.hudState.textContent = 'Active';
        this.ui.btnPause.textContent = 'Pause';
      } else if (nextMode === 'paused') {
        this.ui.overlayTitle.textContent = 'Beacon Paused';
        this.ui.overlayDesc.textContent =
          'The Fresnel commutator is held in place. Resume whenever you are ready to continue.';
        this.ui.btnStart.textContent = 'Resume';
        this.ui.overlay.classList.add('visible');
        this.ui.hudState.textContent = 'Paused';
        this.ui.btnPause.textContent = 'Resume';
      } else {
        this.ui.hudState.textContent = 'Standby';
      }
    }

    togglePause() {
      if (this.state.mode === 'running') {
        this.setMode('paused');
      } else if (this.state.mode === 'paused') {
        this.setMode('running');
      }
    }

    _startLoop() {
      this._lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this._lastTimestamp) / 1000, 0.05);
        this._lastTimestamp = now;

        this.update(dt);
        this.renderer.render(this.state, this.state.elapsed);
        this._updateHUD();

        this._rafId = window.requestAnimationFrame(tick);
      };
      this._rafId = window.requestAnimationFrame(tick);
    }

    update(dt) {
      if (this.state.mode !== 'paused') {
        this.state.elapsed += dt;
      }

      if (this.state.mode === 'standby') {
        // Gentle idle sweep on the title screen
        this.state.beamAngle += GameConfig.beam.autoSweepSpeed * 0.55 * dt;
        return;
      }

      if (this.state.mode !== 'running') {
        return;
      }

      const rotInput = this.input.getRotationInput();
      if (rotInput !== 0) {
        this.state.beamAngle += rotInput * GameConfig.beam.manualSpeed * dt;
        this.state.autoSweep = false;
      } else if (this.input.pointer.active) {
        const lamp = this.renderer.getLampOrigin();
        const targetAngle = Math.atan2(
          this.input.pointer.y - lamp.y,
          this.input.pointer.x - lamp.x
        );
        const diff = Math.atan2(
          Math.sin(targetAngle - this.state.beamAngle),
          Math.cos(targetAngle - this.state.beamAngle)
        );
        this.state.beamAngle += diff * Math.min(1, dt * 6);
      } else if (this.state.autoSweep) {
        this.state.beamAngle += GameConfig.beam.autoSweepSpeed * dt;
      }
    }

    _updateHUD() {
      let deg = Math.round(((this.state.beamAngle * 180) / Math.PI) % 360);
      if (deg < 0) deg += 360;
      this.ui.hudAngle.textContent = `${String(deg).padStart(3, '0')}°`;
      this.ui.hudPhase.textContent = this.state.autoSweep ? 'Auto' : 'Manual';
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Bootstrap                                                                  */
  /* -------------------------------------------------------------------------- */
  window.addEventListener('DOMContentLoaded', () => {
    window.fresnelGame = new GameEngine();
  });
})();
