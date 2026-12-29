/**
 * Fresnel Commutator — Core Game Architecture
 * 2D Side-Scrolling Coastal Lighthouse Platformer Environment
 */
(() => {
  'use strict';

  /* -------------------------------------------------------------------------- */
  /* Configuration                                                              */
  /* -------------------------------------------------------------------------- */
  const GameConfig = {
    title: 'Fresnel Commutator',
    version: '0.2.0',
    world: {
      width: 2800,
      scrollSpeed: 420,
      lighthouseX: 620,
      horizonRatio: 0.66,
    },
    palette: {
      skyTop: '#06101c',
      skyMid: '#0e2438',
      skyLower: '#183a52',
      skyHorizon: '#2a566d',
      horizonWarm: 'rgba(232, 168, 108, 0.16)',
      moon: '#f5ecd7',
      seaDeep: '#061826',
      seaMid: '#0d2c42',
      seaFar: '#143c54',
      seaFoam: 'rgba(182, 224, 238, 0.36)',
      beamCore: 'rgba(255, 246, 204, 0.65)',
      beamMid: 'rgba(255, 200, 92, 0.23)',
      beamEdge: 'rgba(255, 180, 64, 0)',
      towerLight: '#ece5d6',
      towerStripe: '#b84a39',
      roof: '#8f382c',
      brass: '#d8a64e',
      cliffDark: '#0e1720',
      cliffMid: '#1a2a36',
      cliffHighlight: '#273c4b',
      grassTop: '#2d5747',
      grassHighlight: '#41765f',
      woodDark: '#3f2d21',
      woodMid: '#5c4230',
      woodLight: '#7a5941',
    },
    beam: {
      autoSweepSpeed: 0.38,
      manualSpeed: 1.65,
      spread: 0.155,
    },
    environment: {
      starCount: 120,
      cloudCount: 9,
      mistCount: 30,
      gullCount: 6,
      waveLayers: 5,
    },
  };

  /* -------------------------------------------------------------------------- */
  /* World Level Layout (Side-Scrolling Coastal Platformer Scenery)             */
  /* -------------------------------------------------------------------------- */
  const WorldLayout = {
    // Platformer ledges relative to horizonY (negative = above sea level)
    platforms: [
      { x: 0, width: 320, topOffset: -18, hasGrass: true, hasRocks: true },
      { x: 320, width: 470, topOffset: -64, hasGrass: true, hasRocks: true }, // Main lighthouse cliff
      { x: 960, width: 280, topOffset: -26, hasGrass: true, hasRocks: true },
      { x: 1380, width: 340, topOffset: -48, hasGrass: true, hasRocks: true },
      { x: 1860, width: 300, topOffset: -20, hasGrass: true, hasRocks: true },
      { x: 2290, width: 510, topOffset: -54, hasGrass: true, hasRocks: true },
    ],
    // Timber boardwalk bridges spanning cliff gaps
    bridges: [
      { x1: 785, y1: -56, x2: 968, y2: -22 },
      { x1: 1234, y1: -22, x2: 1388, y2: -42 },
      { x1: 1712, y1: -42, x2: 1868, y2: -16 },
      { x1: 2152, y1: -16, x2: 2298, y2: -48 },
    ],
    // Harbor lanterns perched along platforms
    lanterns: [
      { x: 210, yOffset: -18 },
      { x: 430, yOffset: -64 },
      { x: 750, yOffset: -64 },
      { x: 1090, yOffset: -26 },
      { x: 1540, yOffset: -48 },
      { x: 1990, yOffset: -20 },
      { x: 2430, yOffset: -54 },
      { x: 2660, yOffset: -54 },
    ],
    // Midground sea stacks (parallax 0.55)
    seaStacks: [
      { x: 260, w: 72, h: 78 },
      { x: 890, w: 54, h: 52 },
      { x: 1340, w: 96, h: 92 },
      { x: 1940, w: 68, h: 64 },
    ],
    // Coastal pine trees on cliffs
    trees: [
      { x: 95, yOffset: -18, scale: 0.9 },
      { x: 145, yOffset: -18, scale: 0.72 },
      { x: 375, yOffset: -64, scale: 0.85 },
      { x: 1015, yOffset: -26, scale: 0.8 },
      { x: 1170, yOffset: -26, scale: 0.96 },
      { x: 1435, yOffset: -48, scale: 1.05 },
      { x: 1485, yOffset: -48, scale: 0.74 },
      { x: 1920, yOffset: -20, scale: 0.88 },
      { x: 2360, yOffset: -54, scale: 0.95 },
      { x: 2540, yOffset: -54, scale: 1.1 },
      { x: 2595, yOffset: -54, scale: 0.82 },
    ],
    // Moored boats & buoys in the midground ocean
    boats: [
      { x: 1060, scale: 1.0, phase: 0.2 },
      { x: 2120, scale: 0.82, phase: 2.1 },
    ],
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

    getHorizontalInput() {
      let dir = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir += 1;
      return dir;
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Audio Manager (Web Audio coastal surf ambience)                            */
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
      this.clouds = [];
      this.mist = [];
      this.gulls = [];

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
        y: Math.random() * 0.56,
        r: Math.random() * 1.4 + 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.3 + 0.45,
      }));

      this.clouds = Array.from({ length: this.config.environment.cloudCount }, (_, i) => ({
        x: (i / this.config.environment.cloudCount) * 1.4 - 0.2,
        y: 0.14 + Math.random() * 0.34,
        w: 160 + Math.random() * 200,
        h: 30 + Math.random() * 26,
        speed: 0.004 + Math.random() * 0.006,
        alpha: 0.08 + Math.random() * 0.09,
      }));

      this.mist = Array.from({ length: this.config.environment.mistCount }, () => ({
        x: Math.random(),
        y: 0.56 + Math.random() * 0.36,
        radius: 60 + Math.random() * 120,
        speed: 0.009 + Math.random() * 0.015,
        alpha: 0.02 + Math.random() * 0.04,
      }));

      this.gulls = Array.from({ length: this.config.environment.gullCount }, (_, i) => ({
        x: Math.random() * 1.4,
        y: 0.22 + (i % 3) * 0.08 + Math.random() * 0.05,
        speed: 0.028 + Math.random() * 0.022,
        flapSpeed: 3.5 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        scale: 0.7 + Math.random() * 0.5,
      }));
    }

    getHorizonY() {
      return this.height * this.config.world.horizonRatio;
    }

    getLampOrigin(cameraX) {
      const horizonY = this.getHorizonY();
      const baseY = horizonY - 64;
      const towerHeight = Math.min(this.height * 0.36, 255);
      return {
        x: this.config.world.lighthouseX - cameraX,
        y: baseY - towerHeight + 18,
        baseY,
        towerHeight,
      };
    }

    render(state, time) {
      const ctx = this.ctx;
      const { width: w, height: h } = this;
      const horizonY = this.getHorizonY();
      const camX = state.cameraX;
      const lamp = this.getLampOrigin(camX);

      ctx.clearRect(0, 0, w, h);

      // 1. Sky & Celestial Layers
      this._drawSky(ctx, w, h, horizonY);
      this._drawStars(ctx, w, h, camX, time);
      this._drawMoon(ctx, w, h, camX);
      this._drawClouds(ctx, w, h, camX, time);

      // 2. Distant Parallax Scenery (Headlands & Island with Mini Beacon)
      this._drawDistantHeadlands(ctx, w, horizonY, camX);
      this._drawDistantIsland(ctx, w, horizonY, camX, time);

      // 3. Seagulls soaring across sky
      this._drawSeagulls(ctx, w, h, camX, time);

      // 4. Midground Ocean & Sea Stacks
      this._drawOceanBase(ctx, w, h, horizonY, camX, time);
      this._drawSeaStacks(ctx, w, horizonY, camX);
      this._drawBoats(ctx, w, horizonY, camX, time);

      // 5. Rotating Fresnel Lighthouse Beam (behind hero tower, over midground)
      this._drawFresnelBeam(ctx, lamp, w, h, state.beamAngle);

      // 6. Foreground Layered Ocean Waves & Drifting Mist
      this._drawForegroundWaves(ctx, w, h, horizonY, camX, time);
      this._drawMist(ctx, w, h, camX, time);

      // 7. Side-Scrolling Platformer Terrain (Bridges, Cliffs, Trees, Lanterns)
      this._drawBridges(ctx, horizonY, camX);
      this._drawPlatforms(ctx, h, horizonY, camX);
      this._drawTrees(ctx, horizonY, camX, time);
      this._drawLanterns(ctx, horizonY, camX, time);

      // 8. Hero Coastal Lighthouse & Keeper's Cottage
      this._drawKeepersCottage(ctx, horizonY, camX);
      this._drawLighthouse(ctx, lamp, state.beamAngle, time);

      // 9. Atmospheric Vignette
      this._drawVignette(ctx, w, h);
    }

    _drawSky(ctx, w, h, horizonY) {
      const p = this.config.palette;
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
      grad.addColorStop(0, p.skyTop);
      grad.addColorStop(0.5, p.skyMid);
      grad.addColorStop(0.84, p.skyLower);
      grad.addColorStop(1, p.skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Subtle warm coastal horizon band
      const warm = ctx.createLinearGradient(0, horizonY - 90, 0, horizonY);
      warm.addColorStop(0, 'rgba(232, 168, 108, 0)');
      warm.addColorStop(1, p.horizonWarm);
      ctx.fillStyle = warm;
      ctx.fillRect(0, horizonY - 90, w, 90);
    }

    _drawStars(ctx, w, h, camX, time) {
      ctx.save();
      for (const s of this.stars) {
        const sx = ((s.x * w - camX * 0.04) % w + w) % w;
        const sy = s.y * h;
        const twinkle = 0.4 + 0.6 * Math.sin(time * s.speed + s.phase);
        ctx.fillStyle = `rgba(245, 240, 224, ${twinkle * 0.8})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMoon(ctx, w, h, camX) {
      const mx = w * 0.78 - camX * 0.03;
      const my = h * 0.19;
      const mr = Math.min(w, h) * 0.046;

      const glow = ctx.createRadialGradient(mx, my, mr * 0.35, mx, my, mr * 4.5);
      glow.addColorStop(0, 'rgba(245, 236, 215, 0.32)');
      glow.addColorStop(0.45, 'rgba(130, 175, 200, 0.1)');
      glow.addColorStop(1, 'rgba(130, 175, 200, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.config.palette.moon;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawClouds(ctx, w, h, camX, time) {
      ctx.save();
      for (const c of this.clouds) {
        const span = w + 420;
        const cx = (((c.x * w + time * c.speed * w - camX * 0.08) % span) + span) % span - 210;
        const cy = c.y * h;
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, c.w * 0.55);
        grad.addColorStop(0, `rgba(130, 168, 192, ${c.alpha})`);
        grad.addColorStop(1, 'rgba(130, 168, 192, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.w * 0.55, c.h, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawDistantHeadlands(ctx, w, horizonY, camX) {
      const offset = -camX * 0.12;
      ctx.save();
      ctx.fillStyle = '#112a3d';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let x = -120; x <= w + 180; x += 40) {
        const wx = x - offset;
        const ridge =
          Math.sin(wx * 0.0032) * 34 +
          Math.cos(wx * 0.0075 + 1.2) * 18 +
          Math.sin(wx * 0.0014) * 24;
        ctx.lineTo(x, horizonY - Math.max(8, 38 + ridge));
      }
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawDistantIsland(ctx, w, horizonY, camX, time) {
      const islandX = 1120 - camX * 0.24;
      if (islandX < -260 || islandX > w + 260) return;

      ctx.save();
      // Island silhouette
      ctx.fillStyle = '#102736';
      ctx.beginPath();
      ctx.moveTo(islandX - 180, horizonY + 2);
      ctx.quadraticCurveTo(islandX - 110, horizonY - 46, islandX - 40, horizonY - 58);
      ctx.quadraticCurveTo(islandX + 25, horizonY - 76, islandX + 95, horizonY - 38);
      ctx.quadraticCurveTo(islandX + 145, horizonY - 18, islandX + 185, horizonY + 2);
      ctx.closePath();
      ctx.fill();

      // Tiny pine silhouettes on the island
      const pineOffsets = [-75, -52, -28, 38, 62, 84];
      for (let i = 0; i < pineOffsets.length; i++) {
        const px = islandX + pineOffsets[i];
        const py = horizonY - (i < 3 ? 44 : 36);
        const h = 16 + (i % 2) * 8;
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px - 6, py);
        ctx.lineTo(px + 6, py);
        ctx.closePath();
        ctx.fill();
      }

      // Secondary distant beacon blinking softly
      const bx = islandX + 12;
      const by = horizonY - 76;
      const blink = Math.max(0, Math.sin(time * 2.1));
      ctx.fillStyle = '#0d2230';
      ctx.fillRect(bx - 3, by, 6, 18);
      if (blink > 0.2) {
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        g.addColorStop(0, `rgba(255, 224, 150, ${blink * 0.9})`);
        g.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSeagulls(ctx, w, h, camX, time) {
      ctx.save();
      ctx.strokeStyle = 'rgba(218, 232, 240, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const g of this.gulls) {
        const span = w + 160;
        const gx = (((g.x * w + time * g.speed * w - camX * 0.2) % span) + span) % span - 80;
        const gy = g.y * h + Math.sin(time * 1.1 + g.phase) * 8;
        const wing = Math.sin(time * g.flapSpeed + g.phase) * 5 * g.scale;
        const s = 8 * g.scale;
        ctx.beginPath();
        ctx.moveTo(gx - s, gy + wing);
        ctx.quadraticCurveTo(gx - s * 0.4, gy - 4 * g.scale, gx, gy);
        ctx.quadraticCurveTo(gx + s * 0.4, gy - 4 * g.scale, gx + s, gy + wing);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawOceanBase(ctx, w, h, horizonY, camX, time) {
      const p = this.config.palette;
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, p.seaFar);
      seaGrad.addColorStop(0.38, p.seaMid);
      seaGrad.addColorStop(1, p.seaDeep);
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Moon reflection shimmer column
      const mx = w * 0.78 - camX * 0.03;
      ctx.save();
      for (let i = 0; i < 20; i++) {
        const t = i / 20;
        const y = horizonY + 6 + t * (h - horizonY - 10);
        const sway = Math.sin(time * 1.5 + i * 0.9) * (6 + t * 14);
        const rw = 24 + t * 92 + Math.sin(time * 2 + i) * 10;
        ctx.fillStyle = `rgba(245, 236, 215, ${(1 - t * 0.65) * 0.14})`;
        ctx.fillRect(mx - rw / 2 + sway, y, rw, 2);
      }
      ctx.restore();
    }

    _drawSeaStacks(ctx, w, horizonY, camX) {
      ctx.save();
      for (const s of WorldLayout.seaStacks) {
        const sx = s.x - camX * 0.55;
        if (sx < -140 || sx > w + 140) continue;

        ctx.fillStyle = '#112331';
        ctx.beginPath();
        ctx.moveTo(sx - s.w * 0.55, horizonY + 26);
        ctx.lineTo(sx - s.w * 0.35, horizonY - s.h * 0.65);
        ctx.lineTo(sx - s.w * 0.1, horizonY - s.h);
        ctx.lineTo(sx + s.w * 0.25, horizonY - s.h * 0.78);
        ctx.lineTo(sx + s.w * 0.5, horizonY + 26);
        ctx.closePath();
        ctx.fill();

        // Rim highlight
        ctx.strokeStyle = 'rgba(130, 178, 198, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawBoats(ctx, w, horizonY, camX, time) {
      ctx.save();
      for (const b of WorldLayout.boats) {
        const bx = b.x - camX * 0.65;
        if (bx < -120 || bx > w + 120) continue;
        const bob = Math.sin(time * 1.8 + b.phase) * 3.5;
        const tilt = Math.cos(time * 1.4 + b.phase) * 0.05;
        const by = horizonY + 22 + bob;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(tilt);
        ctx.scale(b.scale, b.scale);

        // Hull
        ctx.fillStyle = '#2c221d';
        ctx.beginPath();
        ctx.moveTo(-26, -2);
        ctx.lineTo(28, -2);
        ctx.lineTo(18, 9);
        ctx.lineTo(-18, 9);
        ctx.closePath();
        ctx.fill();

        // Mast & Sail
        ctx.strokeStyle = '#6c5340';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(0, -38);
        ctx.stroke();

        ctx.fillStyle = 'rgba(232, 224, 206, 0.75)';
        ctx.beginPath();
        ctx.moveTo(2, -35);
        ctx.quadraticCurveTo(18, -20, 15, -5);
        ctx.lineTo(2, -5);
        ctx.closePath();
        ctx.fill();

        // Warm bow lantern
        ctx.fillStyle = '#ffcf56';
        ctx.beginPath();
        ctx.arc(24, -4, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    }

    _drawFresnelBeam(ctx, lamp, w, h, angle) {
      const p = this.config.palette;
      const reach = Math.hypot(w, h) * 1.2;
      const spread = this.config.beam.spread;
      const angles = [angle, angle + Math.PI];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const intensity = i === 0 ? 1 : 0.42;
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

      const halo = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 96);
      halo.addColorStop(0, 'rgba(255, 244, 196, 0.85)');
      halo.addColorStop(0.35, 'rgba(255, 198, 86, 0.28)');
      halo.addColorStop(1, 'rgba(255, 198, 86, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, 96, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawForegroundWaves(ctx, w, h, horizonY, camX, time) {
      const layers = this.config.environment.waveLayers;
      for (let l = 0; l < layers; l++) {
        const depth = l / (layers - 1);
        const baseY = horizonY + 14 + depth * (h - horizonY) * 0.78;
        const amp = 3 + depth * 10;
        const freq = 0.0085 - depth * 0.002;
        const speed = 0.65 + l * 0.22;
        const parallax = 0.4 + depth * 0.55;

        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 22) {
          const wx = x + camX * parallax;
          const y =
            baseY +
            Math.sin(wx * freq + time * speed + l * 1.7) * amp +
            Math.cos(wx * freq * 1.8 - time * speed * 0.65) * (amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        ctx.fillStyle = `rgba(6, 22, 36, ${0.24 + depth * 0.36})`;
        ctx.fill();

        // Crisp translucent foam crest
        ctx.strokeStyle = `rgba(148, 206, 226, ${0.14 + (1 - depth) * 0.14})`;
        ctx.lineWidth = l === 0 ? 1.2 : 1.8;
        ctx.stroke();
      }
    }

    _drawMist(ctx, w, h, camX, time) {
      ctx.save();
      for (const m of this.mist) {
        const span = w + 320;
        const px = (((m.x * w + time * m.speed * w - camX * 0.45) % span) + span) % span - 160;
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

    _drawBridges(ctx, horizonY, camX) {
      const p = this.config.palette;
      ctx.save();
      for (const br of WorldLayout.bridges) {
        const x1 = br.x1 - camX;
        const y1 = horizonY + br.y1;
        const x2 = br.x2 - camX;
        const y2 = horizonY + br.y2;

        // Hanging guide rope
        ctx.strokeStyle = 'rgba(205, 178, 138, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1 - 16);
        ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) - 4, x2, y2 - 16);
        ctx.stroke();

        // Timber deck beam
        ctx.strokeStyle = p.woodMid;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = p.woodLight;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1 - 3);
        ctx.lineTo(x2, y2 - 3);
        ctx.stroke();

        // Posts
        ctx.fillStyle = p.woodDark;
        ctx.fillRect(x1 - 3, y1 - 18, 6, 22);
        ctx.fillRect(x2 - 3, y2 - 18, 6, 22);
      }
      ctx.restore();
    }

    _drawPlatforms(ctx, h, horizonY, camX) {
      const p = this.config.palette;
      ctx.save();
      for (const plat of WorldLayout.platforms) {
        const x = plat.x - camX;
        const y = horizonY + plat.topOffset;
        const w = plat.width;

        if (x + w < -60 || x > this.width + 60) continue;

        // Cliff rock body
        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, p.cliffHighlight);
        grad.addColorStop(0.28, p.cliffMid);
        grad.addColorStop(1, p.cliffDark);
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(x - 18, h);
        ctx.lineTo(x - 10, y + 26);
        ctx.lineTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w + 12, y + 28);
        ctx.lineTo(x + w + 24, h);
        ctx.closePath();
        ctx.fill();

        // Faceted rock striation lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1.5;
        for (let rx = x + 36; rx < x + w - 20; rx += 64) {
          ctx.beginPath();
          ctx.moveTo(rx, y + 12);
          ctx.lineTo(rx - 14, y + 86);
          ctx.stroke();
        }

        // Grassy turf cap for crisp platformer readability
        if (plat.hasGrass) {
          ctx.fillStyle = p.grassTop;
          ctx.fillRect(x - 2, y - 3, w + 4, 11);
          ctx.fillStyle = p.grassHighlight;
          ctx.fillRect(x - 2, y - 3, w + 4, 3);
        }
      }
      ctx.restore();
    }

    _drawTrees(ctx, horizonY, camX, time) {
      ctx.save();
      for (const t of WorldLayout.trees) {
        const x = t.x - camX;
        const y = horizonY + t.yOffset;
        if (x < -80 || x > this.width + 80) continue;
        const sway = Math.sin(time * 1.3 + t.x * 0.01) * 2.5 * t.scale;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(t.scale, t.scale);

        // Trunk
        ctx.fillStyle = '#2d221c';
        ctx.fillRect(-3.5, -22, 7, 22);

        // Tiered pine canopy
        const tiers = [
          { y: -16, w: 22, h: 24, c: '#1c3b34' },
          { y: -32, w: 18, h: 22, c: '#234b40' },
          { y: -46, w: 13, h: 20, c: '#2c5d4e' },
        ];
        for (const tier of tiers) {
          ctx.fillStyle = tier.c;
          ctx.beginPath();
          ctx.moveTo(sway, tier.y - tier.h);
          ctx.lineTo(-tier.w, tier.y);
          ctx.lineTo(tier.w, tier.y);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    }

    _drawLanterns(ctx, horizonY, camX, time) {
      ctx.save();
      for (const l of WorldLayout.lanterns) {
        const x = l.x - camX;
        const y = horizonY + l.yOffset;
        if (x < -60 || x > this.width + 60) continue;

        const flicker = 0.88 + 0.12 * Math.sin(time * 5.2 + l.x);

        // Iron post
        ctx.fillStyle = '#1b2630';
        ctx.fillRect(x - 2, y - 34, 4, 34);
        ctx.fillRect(x - 6, y - 35, 12, 3);

        // Warm lantern glow
        const glow = ctx.createRadialGradient(x, y - 38, 1, x, y - 38, 28);
        glow.addColorStop(0, `rgba(255, 220, 120, ${0.65 * flicker})`);
        glow.addColorStop(1, 'rgba(255, 180, 64, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 38, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe599';
        ctx.fillRect(x - 3, y - 41, 6, 6);
      }
      ctx.restore();
    }

    _drawKeepersCottage(ctx, horizonY, camX) {
      const cx = this.config.world.lighthouseX - 96 - camX;
      const cy = horizonY - 64;
      if (cx < -160 || cx > this.width + 160) return;

      ctx.save();
      // Cottage body
      ctx.fillStyle = '#dfd7c5';
      ctx.fillRect(cx - 42, cy - 36, 84, 36);

      // Pitched slate roof
      ctx.fillStyle = '#243546';
      ctx.beginPath();
      ctx.moveTo(cx - 48, cy - 35);
      ctx.lineTo(cx, cy - 62);
      ctx.lineTo(cx + 48, cy - 35);
      ctx.closePath();
      ctx.fill();

      // Chimney
      ctx.fillStyle = '#7c342b';
      ctx.fillRect(cx - 28, cy - 60, 10, 18);

      // Warm lit window
      ctx.fillStyle = '#ffcf6b';
      ctx.fillRect(cx + 8, cy - 24, 16, 14);
      ctx.fillStyle = '#243546';
      ctx.fillRect(cx + 15.5, cy - 24, 1.5, 14);
      ctx.fillRect(cx + 8, cy - 17.5, 16, 1.5);

      // Door
      ctx.fillStyle = '#5a3928';
      ctx.fillRect(cx - 24, cy - 24, 14, 24);
      ctx.restore();
    }

    _drawLighthouse(ctx, lamp, beamAngle, time) {
      const p = this.config.palette;
      const { x, y: lampY, baseY, towerHeight } = lamp;
      if (x < -120 || x > this.width + 120) return;

      const bottomHalfW = 30;
      const topHalfW = 16;
      const bodyTopY = lampY + 20;

      // Stone plinth
      ctx.fillStyle = '#243442';
      ctx.fillRect(x - bottomHalfW - 8, baseY - 12, (bottomHalfW + 8) * 2, 14);

      // Tower body
      ctx.beginPath();
      ctx.moveTo(x - bottomHalfW, baseY - 4);
      ctx.lineTo(x - topHalfW, bodyTopY);
      ctx.lineTo(x + topHalfW, bodyTopY);
      ctx.lineTo(x + bottomHalfW, baseY - 4);
      ctx.closePath();
      ctx.fillStyle = p.towerLight;
      ctx.fill();

      // Cylindrical shadow side
      ctx.beginPath();
      ctx.moveTo(x + 2, baseY - 4);
      ctx.lineTo(x + 1, bodyTopY);
      ctx.lineTo(x + topHalfW, bodyTopY);
      ctx.lineTo(x + bottomHalfW, baseY - 4);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 28, 42, 0.22)';
      ctx.fill();

      // Crimson maritime stripes
      const drawStripe = (t0, t1) => {
        const y0 = baseY - 4 - (baseY - 4 - bodyTopY) * t0;
        const y1 = baseY - 4 - (baseY - 4 - bodyTopY) * t1;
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

      // Arched tower windows
      ctx.fillStyle = 'rgba(255, 214, 120, 0.76)';
      ctx.fillRect(x - 3, baseY - towerHeight * 0.36, 6, 11);
      ctx.fillRect(x - 2.5, baseY - towerHeight * 0.62, 5, 9);

      // Gallery deck & brass railing
      ctx.fillStyle = '#1b2b38';
      ctx.fillRect(x - topHalfW - 8, bodyTopY - 4, (topHalfW + 8) * 2, 6);
      ctx.fillStyle = p.brass;
      ctx.fillRect(x - topHalfW - 6, bodyTopY - 6, (topHalfW + 6) * 2, 2);

      // Lantern room glass
      const glassH = 26;
      const glassW = topHalfW * 1.5;
      ctx.fillStyle = 'rgba(22, 38, 54, 0.85)';
      ctx.fillRect(x - glassW / 2, lampY - glassH / 2 + 4, glassW, glassH);

      // Inner Fresnel lens glow
      const corePulse = 0.86 + 0.14 * Math.sin(time * 3 + beamAngle * 2);
      const lensGrad = ctx.createRadialGradient(x, lampY, 1, x, lampY, glassW * 0.7);
      lensGrad.addColorStop(0, `rgba(255, 250, 224, ${corePulse})`);
      lensGrad.addColorStop(0.55, 'rgba(255, 200, 82, 0.75)');
      lensGrad.addColorStop(1, 'rgba(255, 180, 64, 0.15)');
      ctx.fillStyle = lensGrad;
      ctx.fillRect(x - glassW / 2 + 2, lampY - glassH / 2 + 6, glassW - 4, glassH - 4);

      // Rotating commutator lens indicator
      const markerX = x + Math.cos(beamAngle) * (glassW * 0.36);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(markerX - 1.5, lampY - glassH / 2 + 6, 3, glassH - 4);

      // Dome roof & lightning rod
      ctx.beginPath();
      ctx.moveTo(x - topHalfW - 3, lampY - glassH / 2 + 5);
      ctx.quadraticCurveTo(x, lampY - glassH - 8, x + topHalfW + 3, lampY - glassH / 2 + 5);
      ctx.closePath();
      ctx.fillStyle = p.roof;
      ctx.fill();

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
        Math.min(w, h) * 0.36,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(2, 8, 16, 0.5)');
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
        beamAngle: -0.14,
        autoSweep: true,
        cameraX: 0,
        cameraVelX: 0,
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
        this.state.beamAngle += GameConfig.beam.autoSweepSpeed * 0.5 * dt;
        // Subtle idle coastal drift preview
        const maxScroll = Math.max(0, GameConfig.world.width - this.renderer.width);
        this.state.cameraX = Math.min(maxScroll, (Math.sin(this.state.elapsed * 0.12) * 0.5 + 0.5) * 240);
        return;
      }

      if (this.state.mode !== 'running') {
        return;
      }

      // Smooth side-scrolling camera movement
      const dir = this.input.getHorizontalInput();
      const targetVel = dir * GameConfig.world.scrollSpeed;
      this.state.cameraVelX += (targetVel - this.state.cameraVelX) * Math.min(1, dt * 8);
      const maxScroll = Math.max(0, GameConfig.world.width - this.renderer.width);
      this.state.cameraX = Math.max(0, Math.min(maxScroll, this.state.cameraX + this.state.cameraVelX * dt));

      // Beam aiming or auto-sweep
      if (this.input.pointer.active) {
        const lamp = this.renderer.getLampOrigin(this.state.cameraX);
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
