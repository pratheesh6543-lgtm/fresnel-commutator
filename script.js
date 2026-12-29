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
    fog: {
      defaultLevel: 0,
      levels: [
        { name: 'Clear Harbor', intensity: 0.25 },
        { name: 'Drifting Mist', intensity: 0.52 },
        { name: 'Dense Squall', intensity: 0.78 },
      ],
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
    // Elevated coastal platforms / stone ledges at different heights (jumpable one-way)
    ledges: [
      { x: 165, width: 110, topOffset: -102, height: 14 },
      { x: 640, width: 120, topOffset: -138, height: 14 },
      { x: 840, width: 96, topOffset: -110, height: 14 },
      { x: 1030, width: 128, topOffset: -108, height: 14 },
      { x: 1220, width: 112, topOffset: -156, height: 14 },
      { x: 1490, width: 136, topOffset: -128, height: 14 },
      { x: 1740, width: 104, topOffset: -98, height: 14 },
      { x: 1940, width: 124, topOffset: -114, height: 14 },
      { x: 2130, width: 112, topOffset: -152, height: 14 },
      { x: 2420, width: 140, topOffset: -134, height: 14 },
    ],
    // Interactive electrical commutator switches placed across cliffs and ledges
    switches: [
      { id: 'sw-1', label: 'West Pier', x: 220, yOffset: -18, active: false },
      { id: 'sw-2', label: 'Tower Relay', x: 700, yOffset: -138, active: false },
      { id: 'sw-3', label: 'Mid Reef', x: 1094, yOffset: -108, active: false },
      { id: 'sw-4', label: 'East Bluff', x: 1558, yOffset: -128, active: false },
      { id: 'sw-5', label: 'Harbor Point', x: 2490, yOffset: -134, active: false },
    ],
    // Rotating electrical rotor mechanisms integrated into the coastal circuit
    rotors: [
      { id: 'rot-1', label: 'West Rotor', x: 920, yOffset: -185, radius: 34, angle: 0, speed: 0.9, dir: 1 },
      { id: 'rot-2', label: 'East Rotor', x: 1810, yOffset: -175, radius: 38, angle: 1.1, speed: 1.25, dir: -1 },
    ],
    // Lightweight movable coastal props (pushed by periodic wind gusts)
    props: [
      { x: 110, minX: 16, maxX: 296, yOffset: -18, w: 18, h: 16, vx: 0, kind: 'crate' },
      { x: 560, minX: 340, maxX: 760, yOffset: -64, w: 16, h: 18, vx: 0, kind: 'barrel' },
      { x: 1050, minX: 970, maxX: 1215, yOffset: -26, w: 18, h: 16, vx: 0, kind: 'crate' },
      { x: 1460, minX: 1390, maxX: 1695, yOffset: -48, w: 16, h: 18, vx: 0, kind: 'barrel' },
      { x: 2390, minX: 2305, maxX: 2770, yOffset: -54, w: 18, h: 16, vx: 0, kind: 'crate' },
    ],
    // Lightweight electrical tokens (affected by gravity, platforms & wind gusts)
    tokens: [
      { id: 'tok-1', x: 520, yOffset: -90, spawnX: 520, spawnY: -90, vx: 0, vy: 0, radius: 10, onGround: false, carried: false, slotted: false },
      { id: 'tok-2', x: 1120, yOffset: -60, spawnX: 1120, spawnY: -60, vx: 0, vy: 0, radius: 10, onGround: false, carried: false, slotted: false },
      { id: 'tok-3', x: 1960, yOffset: -140, spawnX: 1960, spawnY: -140, vx: 0, vy: 0, radius: 10, onGround: false, carried: false, slotted: false },
    ],
    // Electrical sockets that accept lightweight tokens to boost the circuit
    sockets: [
      { id: 'soc-1', x: 390, yOffset: -64, radius: 16, filledBy: null },
      { id: 'soc-2', x: 1590, yOffset: -48, radius: 16, filledBy: null },
      { id: 'soc-3', x: 2560, yOffset: -54, radius: 16, filledBy: null },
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
  /* Puzzle Definitions (3 Logical & Achievable Coastal Stages)                 */
  /* -------------------------------------------------------------------------- */
  const PuzzleDefinitions = [
    {
      name: 'Level 1: Light Shore',
      fogLevel: 0,
      windScale: 0.55,
      requiredSwitches: ['sw-1', 'sw-2', 'sw-3'],
      requiredRotorDirs: {},
      requiredTokens: 0,
      hint: 'Activate West Pier, Tower Relay & Mid Reef switches.',
    },
    {
      name: 'Level 2: Stormy Lighthouse',
      fogLevel: 1,
      windScale: 1.0,
      requiredSwitches: ['sw-1', 'sw-2', 'sw-3', 'sw-4', 'sw-5'],
      requiredRotorDirs: { 'rot-1': 1, 'rot-2': -1 },
      requiredTokens: 1,
      hint: 'All 5 switches ON, West Rotor CW, East Rotor CCW, 1 token slotted.',
    },
    {
      name: 'Level 3: The Final Beacon',
      fogLevel: 2,
      windScale: 1.45,
      requiredSwitches: ['sw-1', 'sw-2', 'sw-3', 'sw-4', 'sw-5'],
      requiredRotorDirs: { 'rot-1': 1, 'rot-2': -1 },
      requiredTokens: 3,
      hint: 'All 5 switches ON, rotors aligned, and all 3 tokens slotted.',
    },
  ];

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
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        this.keys.add(e.code);

        if (e.code === 'KeyP' && typeof this.callbacks.onTogglePause === 'function') {
          this.callbacks.onTogglePause();
        }
        if (e.code === 'KeyE' && typeof this.callbacks.onToggleSweep === 'function') {
          this.callbacks.onToggleSweep();
        }
        if (e.code === 'KeyR' && typeof this.callbacks.onReverseRotor === 'function') {
          this.callbacks.onReverseRotor();
        }
        if (e.code === 'KeyF' && typeof this.callbacks.onInteractToken === 'function') {
          this.callbacks.onInteractToken();
        }
        if (e.code === 'KeyC' && typeof this.callbacks.onVerifyPuzzle === 'function') {
          this.callbacks.onVerifyPuzzle();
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

    isJumpPressed() {
      return this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp');
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Player Character (Lighthouse Keeper)                                       */
  /* -------------------------------------------------------------------------- */
  class Player {
    constructor(spawnX, spawnGroundOffset) {
      // Logical dimensions
      this.width = 28;
      this.height = 52;

      // World-space position (y is relative to horizonY so it adapts on resize)
      this.spawnX = spawnX;
      this.spawnGroundOffset = spawnGroundOffset;
      this.x = spawnX;
      this.y = spawnGroundOffset - this.height; // top of bounding box, relative to horizonY

      // Physics
      this.vx = 0;
      this.vy = 0;
      this.moveSpeed = 260;
      this.accel = 1800;
      this.airAccel = 1150;
      this.friction = 1550;
      this.airDrag = 280;
      this.gravity = 1320;
      this.fallGravityMult = 1.25;
      this.maxFallSpeed = 860;
      this.jumpVelocity = -515;
      this.onGround = true;

      // Jump feel & anti-infinite-jump guards
      this.coyoteTime = 0.1;
      this.coyoteTimer = 0;
      this.jumpBufferTime = 0.1;
      this.jumpBufferTimer = 0;
      this.jumpWasPressed = false;

      // Facing & animation status
      this.facing = 1; // 1 = right, -1 = left
      this.animState = 'idle'; // 'idle' | 'walk' | 'jump' | 'fall'
      this.animTime = 0;
      this.squashX = 1;
      this.squashY = 1;
    }

    reset() {
      this.x = this.spawnX;
      this.y = this.spawnGroundOffset - this.height;
      this.vx = 0;
      this.vy = 0;
      this.onGround = true;
      this.facing = 1;
      this.animState = 'idle';
      this.squashX = 1;
      this.squashY = 1;
    }

    /** Returns the highest platform, ledge, or bridge surface Y offset beneath the player's feet. */
    _getSurfaceBelow(prevBottom, nextBottom) {
      const leftX = this.x + 4;
      const rightX = this.x + this.width - 4;
      const centerX = this.x + this.width * 0.5;
      let surface = null;

      const checkFlat = (x, w, top, tolerance = 12) => {
        if (rightX >= x && leftX <= x + w) {
          if (prevBottom <= top + tolerance && nextBottom >= top) {
            if (surface === null || top < surface) surface = top;
          }
        }
      };

      for (const plat of WorldLayout.platforms) {
        checkFlat(plat.x, plat.width, plat.topOffset - 2, 12);
      }

      for (const ledge of WorldLayout.ledges) {
        checkFlat(ledge.x, ledge.width, ledge.topOffset, 10);
      }

      for (const br of WorldLayout.bridges) {
        const minX = Math.min(br.x1, br.x2);
        const maxX = Math.max(br.x1, br.x2);
        if (rightX >= minX && leftX <= maxX) {
          const clampedX = Math.max(minX, Math.min(maxX, centerX));
          const t = (clampedX - br.x1) / (br.x2 - br.x1);
          const top = br.y1 + (br.y2 - br.y1) * t - 3;
          if (prevBottom <= top + 14 && nextBottom >= top) {
            if (surface === null || top < surface) surface = top;
          }
        }
      }

      return surface;
    }

    update(dt, input, worldWidth) {
      const dir = input.getHorizontalInput();

      // Horizontal acceleration & friction (smooth ground and air control)
      const currentAccel = this.onGround ? this.accel : this.airAccel;
      const currentDrag = this.onGround ? this.friction : this.airDrag;

      if (dir !== 0) {
        this.facing = dir;
        this.vx += dir * currentAccel * dt;
        if (Math.abs(this.vx) > this.moveSpeed) {
          this.vx = Math.sign(this.vx) * this.moveSpeed;
        }
      } else {
        const decel = currentDrag * dt;
        if (Math.abs(this.vx) <= decel) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * decel;
        }
      }

      // Jump input handling (fresh-press only to prevent unlimited/auto jumping)
      const jumpPressed = input.isJumpPressed();
      const jumpJustPressed = jumpPressed && !this.jumpWasPressed;
      this.jumpWasPressed = jumpPressed;

      if (jumpJustPressed) {
        this.jumpBufferTimer = this.jumpBufferTime;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.onGround) {
        this.coyoteTimer = this.coyoteTime;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      // Execute jump only when buffered and grounded (or within coyote grace window)
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = this.jumpVelocity;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.18;
      }

      // Variable jump height when releasing jump early while rising
      if (!jumpPressed && this.vy < -180) {
        this.vy *= 0.88;
      }

      // Integrate motion & enforce game world boundaries
      const prevBottom = this.y + this.height;
      this.x += this.vx * dt;

      const minX = 16;
      const maxX = worldWidth - this.width - 16;
      if (this.x <= minX) {
        this.x = minX;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x >= maxX) {
        this.x = maxX;
        if (this.vx > 0) this.vx = 0;
      }

      // Gravity (slightly stronger on descent for crisp platformer feel) & terminal velocity
      const grav = this.vy > 0 ? this.gravity * this.fallGravityMult : this.gravity;
      this.vy = Math.min(this.maxFallSpeed, this.vy + grav * dt);
      this.y += this.vy * dt;
      const nextBottom = this.y + this.height;

      // Ground & bridge collision
      const surface = this.vy >= 0 ? this._getSurfaceBelow(prevBottom, nextBottom) : null;
      if (surface !== null) {
        if (!this.onGround && this.vy > 180) {
          this.squashX = 1.16;
          this.squashY = 0.85;
        }
        this.y = surface - this.height;
        this.vy = 0;
        this.onGround = true;
      } else {
        this.onGround = false;
      }

      // Respawn if fallen into the sea
      if (this.y > 220) {
        this.reset();
      }

      // Smoothly recover squash & stretch
      this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

      // Update animation status
      const nextState = !this.onGround
        ? this.vy < 0
          ? 'jump'
          : 'fall'
        : Math.abs(this.vx) > 18
          ? 'walk'
          : 'idle';

      if (nextState !== this.animState) {
        this.animState = nextState;
        this.animTime = 0;
      } else {
        this.animTime += dt;
      }
    }

    draw(ctx, horizonY, camX, elapsed) {
      const screenX = this.x - camX + this.width * 0.5;
      const feetY = horizonY + this.y + this.height;

      ctx.save();
      ctx.translate(screenX, feetY);

      // Soft ground contact shadow when near a surface
      if (this.onGround) {
        ctx.fillStyle = 'rgba(4, 12, 20, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.scale(this.facing * this.squashX, this.squashY);

      const t = this.animTime;
      const isWalk = this.animState === 'walk';
      const isJump = this.animState === 'jump';
      const isFall = this.animState === 'fall';

      // Pose parameters per animation state
      const breath = this.animState === 'idle' ? Math.sin(elapsed * 2.8) * 1.3 : 0;
      const walkBob = isWalk ? Math.abs(Math.sin(t * 10)) * 3.2 : 0;
      const stride = isWalk ? Math.sin(t * 10) : 0;
      const lean = isWalk ? 0.08 : isJump ? 0.06 : isFall ? -0.05 : 0;

      const backLegAngle = isJump ? -0.45 : isFall ? 0.25 : stride * 0.55;
      const frontLegAngle = isJump ? 0.55 : isFall ? -0.2 : -stride * 0.55;
      const backArmAngle = isJump ? -0.7 : isFall ? -1.1 : -stride * 0.45;
      const frontArmAngle = isJump ? -0.9 : isFall ? -1.25 : stride * 0.35 - 0.15;
      const coatFlare = isJump || isFall ? 5 : isWalk ? 2 + Math.abs(stride) * 2.5 : 0;

      const hipY = -17 - walkBob;
      const torsoTopY = hipY - 19 + breath;

      // Helper for drawing a booted leg
      const drawLeg = (angle, shade) => {
        ctx.save();
        ctx.translate(0, hipY);
        ctx.rotate(angle);
        ctx.fillStyle = shade;
        ctx.fillRect(-3.5, 0, 7, 13);
        // Sea boot
        ctx.fillStyle = '#1b2026';
        ctx.fillRect(-4, 11, 10, 6);
        ctx.restore();
      };

      // Back leg & back arm
      drawLeg(backLegAngle, '#26323e');
      ctx.save();
      ctx.translate(-2, torsoTopY + 5);
      ctx.rotate(backArmAngle);
      ctx.fillStyle = '#c49328';
      ctx.fillRect(-2.5, 0, 5, 13);
      ctx.restore();

      // Torso & yellow oilskin raincoat
      ctx.save();
      ctx.rotate(lean);

      // Flowing scarf behind neck
      const scarfWave = Math.sin(elapsed * (isWalk || !this.onGround ? 12 : 4)) * 3.5;
      ctx.fillStyle = '#b84a39';
      ctx.beginPath();
      ctx.moveTo(-2, torsoTopY + 1);
      ctx.quadraticCurveTo(-11, torsoTopY + 4 + scarfWave, -17, torsoTopY + 7 - scarfWave * 0.4);
      ctx.lineTo(-15, torsoTopY + 11 - scarfWave * 0.4);
      ctx.quadraticCurveTo(-9, torsoTopY + 8 + scarfWave, -1, torsoTopY + 5);
      ctx.closePath();
      ctx.fill();

      // Oilskin coat body
      ctx.fillStyle = '#e0ae38';
      ctx.beginPath();
      ctx.moveTo(-8, torsoTopY + 1);
      ctx.lineTo(8, torsoTopY + 1);
      ctx.lineTo(10 + coatFlare, hipY + 7);
      ctx.lineTo(-10 - coatFlare, hipY + 7);
      ctx.closePath();
      ctx.fill();

      // Coat shadow fold & buttons
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.beginPath();
      ctx.moveTo(2, torsoTopY + 1);
      ctx.lineTo(8, torsoTopY + 1);
      ctx.lineTo(10 + coatFlare, hipY + 7);
      ctx.lineTo(3, hipY + 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#5a4320';
      ctx.fillRect(-0.5, torsoTopY + 7, 1.8, 2);
      ctx.fillRect(-0.5, torsoTopY + 13, 1.8, 2);

      // Head
      const headY = torsoTopY - 7;
      ctx.fillStyle = '#f0ccb0';
      ctx.beginPath();
      ctx.arc(0, headY, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#1b2026';
      ctx.beginPath();
      ctx.arc(3.4, headY - 0.5, 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Sou'wester rain hat
      ctx.fillStyle = '#c89526';
      ctx.beginPath();
      ctx.moveTo(-11, headY - 3);
      ctx.quadraticCurveTo(0, headY - 14, 10, headY - 3);
      ctx.lineTo(11, headY - 1);
      ctx.lineTo(-12, headY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6b84c';
      ctx.beginPath();
      ctx.arc(0, headY - 5, 6.2, Math.PI, 0);
      ctx.fill();

      ctx.restore();

      // Front leg
      drawLeg(frontLegAngle, '#324252');

      // Front arm + glowing brass hand lantern
      ctx.save();
      ctx.translate(3, torsoTopY + 5);
      ctx.rotate(frontArmAngle);
      ctx.fillStyle = '#e0ae38';
      ctx.fillRect(-2.5, 0, 5, 12);
      ctx.fillStyle = '#f0ccb0';
      ctx.beginPath();
      ctx.arc(0, 13, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Hand lantern
      const lanternX = 2;
      const lanternY = 17;
      const glow = ctx.createRadialGradient(lanternX, lanternY, 1, lanternX, lanternY, 22);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
      glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5a4320';
      ctx.fillRect(lanternX - 3, lanternY - 4, 6, 8);
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(lanternX - 2, lanternY - 2, 4, 4);
      ctx.restore();

      ctx.restore();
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

      // 6. Foreground Layered Ocean Waves, Drifting Mist & Configurable Sea Fog
      this._drawForegroundWaves(ctx, w, h, horizonY, camX, time);
      this._drawMist(ctx, w, h, camX, time);
      this._drawSeaFogLayers(ctx, w, h, horizonY, camX, state.fogIntensity, time);

      // 7. Side-Scrolling Platformer Terrain & Electrical Circuit Pathways
      this._drawElectricalConnections(ctx, horizonY, camX, lamp, time);
      this._drawRotors(ctx, horizonY, camX, state.nearbyRotorId, time);
      this._drawBridges(ctx, horizonY, camX);
      this._drawPlatforms(ctx, h, horizonY, camX);
      this._drawLedges(ctx, horizonY, camX);
      this._drawTrees(ctx, horizonY, camX, time);
      this._drawLanterns(ctx, horizonY, camX, time);
      this._drawSwitches(ctx, horizonY, camX, state.nearbySwitchId, time);

      // 8. Hero Coastal Lighthouse & Keeper's Cottage
      this._drawKeepersCottage(ctx, horizonY, camX);
      this._drawLighthouse(ctx, lamp, state.beamAngle, time);

      // 9. Main Player Character, Coastal Props, Sockets & Lightweight Tokens
      this._drawProps(ctx, horizonY, camX);
      this._drawSockets(ctx, horizonY, camX, time);
      this._drawTokens(ctx, horizonY, camX, state.nearbyTokenId, time);
      if (state.player) {
        state.player.draw(ctx, horizonY, camX, time);
      }

      // 10. Dynamic Coastal Wind Gust Streaks
      this._drawWindGusts(ctx, w, h, state.wind, time);

      // 11. Atmospheric Vignette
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
      const activeCount = WorldLayout.switches.filter((s) => s.active).length;
      const total = WorldLayout.switches.length;
      const charge = activeCount / total;
      const allComplete = activeCount === total;
      const spread = this.config.beam.spread * (0.75 + charge * 0.45);
      const angles = [angle, angle + Math.PI];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const intensity = (i === 0 ? 1 : 0.42) * (0.45 + charge * 0.72);
        const grad = ctx.createRadialGradient(lamp.x, lamp.y, 10, lamp.x, lamp.y, reach);
        grad.addColorStop(
          0,
          allComplete
            ? 'rgba(235, 255, 250, 0.85)'
            : i === 0
            ? p.beamCore
            : 'rgba(255, 224, 150, 0.28)'
        );
        grad.addColorStop(
          0.28,
          allComplete
            ? 'rgba(130, 255, 224, 0.26)'
            : i === 0
            ? p.beamMid
            : 'rgba(255, 190, 90, 0.12)'
        );
        grad.addColorStop(1, p.beamEdge);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lamp.x, lamp.y);
        ctx.arc(lamp.x, lamp.y, reach, a - spread, a + spread);
        ctx.closePath();
        ctx.globalAlpha = Math.min(1, intensity);
        ctx.fill();
      }

      const haloRadius = 86 + charge * 56;
      const halo = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, haloRadius);
      halo.addColorStop(
        0,
        allComplete ? 'rgba(220, 255, 245, 0.95)' : 'rgba(255, 244, 196, 0.85)'
      );
      halo.addColorStop(
        0.35,
        allComplete ? 'rgba(110, 255, 210, 0.36)' : 'rgba(255, 198, 86, 0.28)'
      );
      halo.addColorStop(1, 'rgba(255, 198, 86, 0)');
      ctx.globalAlpha = 0.55 + charge * 0.45;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, haloRadius, 0, Math.PI * 2);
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

    _drawSeaFogLayers(ctx, w, h, horizonY, camX, fogIntensity = 0.25, time) {
      const intensity = Math.max(0, Math.min(1, fogIntensity));
      if (intensity <= 0.01) return;

      ctx.save();

      // Atmospheric horizon visibility veil (fades distant scenery while keeping foreground crisp)
      const veil = ctx.createLinearGradient(0, horizonY - 120, 0, h);
      veil.addColorStop(0, `rgba(140, 178, 194, ${intensity * 0.08})`);
      veil.addColorStop(0.55, `rgba(128, 168, 186, ${intensity * 0.22})`);
      veil.addColorStop(1, `rgba(74, 118, 138, ${intensity * 0.16})`);
      ctx.fillStyle = veil;
      ctx.fillRect(0, horizonY - 120, w, h - horizonY + 120);

      // Rolling layered sea fog banks
      const bands = 4;
      for (let b = 0; b < bands; b++) {
        const y = horizonY - 18 + b * 46;
        const speed = 14 + b * 9;
        const drift = (time * speed - camX * (0.28 + b * 0.1)) % 360;
        const alpha = (0.06 + b * 0.025) * intensity;

        ctx.fillStyle = `rgba(182, 214, 226, ${alpha})`;
        for (let x = -360 + drift; x < w + 360; x += 360) {
          ctx.beginPath();
          ctx.ellipse(x, y, 220, 38 + b * 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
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

    _drawLedges(ctx, horizonY, camX) {
      const p = this.config.palette;
      ctx.save();
      for (const l of WorldLayout.ledges) {
        const x = l.x - camX;
        const y = horizonY + l.topOffset;
        if (x + l.width < -40 || x > this.width + 40) continue;

        // Subtle timber support brackets
        ctx.fillStyle = p.woodDark;
        ctx.fillRect(x + 12, y + l.height - 2, 6, 12);
        ctx.fillRect(x + l.width - 18, y + l.height - 2, 6, 12);

        // Elevated stone/timber ledge body
        ctx.fillStyle = p.woodMid;
        ctx.fillRect(x, y, l.width, l.height);

        // Top mossy/timber highlight for clear landing contrast
        ctx.fillStyle = p.woodLight;
        ctx.fillRect(x - 2, y - 1, l.width + 4, 4);
        ctx.fillStyle = p.grassHighlight;
        ctx.fillRect(x + 6, y - 2, l.width - 12, 2);

        // Bottom shadow trim
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x, y + l.height - 3, l.width, 3);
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

    _drawElectricalConnections(ctx, horizonY, camX, lamp, time) {
      const junctionX = lamp.x;
      const junctionY = lamp.baseY - 12;
      const activeCount = WorldLayout.switches.filter((s) => s.active).length;
      const allComplete = activeCount === WorldLayout.switches.length;

      ctx.save();

      // Main vertical riser conduit from lighthouse junction up to Fresnel commutator
      ctx.beginPath();
      ctx.moveTo(junctionX, junctionY);
      ctx.lineTo(lamp.x, lamp.y + 12);
      ctx.lineWidth = allComplete ? 5 : 3;
      ctx.strokeStyle = allComplete
        ? 'rgba(110, 255, 210, 0.72)'
        : activeCount > 0
        ? 'rgba(255, 207, 86, 0.45)'
        : 'rgba(140, 160, 175, 0.22)';
      ctx.stroke();

      // Draw each switch-to-lighthouse pathway
      for (let i = 0; i < WorldLayout.switches.length; i++) {
        const sw = WorldLayout.switches[i];
        const sx = sw.x - camX;
        const sy = horizonY + sw.yOffset - 10;
        const dropOffset = 18 + (i % 3) * 14;
        const midY = Math.max(sy, junctionY) + dropOffset;

        // Smooth curved conduit path
        const buildPath = () => {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.bezierCurveTo(
            sx + (junctionX - sx) * 0.25,
            midY,
            junctionX - (junctionX - sx) * 0.25,
            midY,
            junctionX,
            junctionY
          );
        };

        if (sw.active) {
          // Glowing energized outer bloom
          buildPath();
          ctx.strokeStyle = allComplete
            ? 'rgba(110, 255, 210, 0.28)'
            : 'rgba(255, 207, 86, 0.22)';
          ctx.lineWidth = 8;
          ctx.stroke();

          // Bright energized core
          buildPath();
          ctx.strokeStyle = allComplete ? '#6effd2' : '#ffcf56';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Animated traveling energy pulse dashes
          ctx.save();
          ctx.setLineDash([12, 22]);
          ctx.lineDashOffset = -(time * (allComplete ? 95 : 65) + i * 17);
          buildPath();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.85;
          ctx.stroke();
          ctx.restore();
        } else {
          // Inactive insulated cable
          buildPath();
          ctx.strokeStyle = 'rgba(28, 44, 58, 0.72)';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Faint dashed copper indicator showing incomplete circuit
          ctx.save();
          ctx.setLineDash([6, 10]);
          buildPath();
          ctx.strokeStyle = 'rgba(201, 88, 68, 0.42)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Junction box node at lighthouse base
      const nodeGlow = allComplete
        ? 'rgba(110, 255, 210, 0.5)'
        : activeCount > 0
        ? 'rgba(255, 207, 86, 0.35)'
        : 'rgba(201, 88, 68, 0.25)';
      const grad = ctx.createRadialGradient(junctionX, junctionY, 1, junctionX, junctionY, 22);
      grad.addColorStop(0, nodeGlow);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(junctionX, junctionY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = allComplete ? '#6effd2' : activeCount > 0 ? '#ffcf56' : '#c95844';
      ctx.beginPath();
      ctx.arc(junctionX, junctionY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawRotors(ctx, horizonY, camX, nearbyRotorId, time) {
      const activeCount = WorldLayout.switches.filter((s) => s.active).length;
      const energized = activeCount > 0;
      const allComplete = activeCount === WorldLayout.switches.length;

      ctx.save();
      for (const r of WorldLayout.rotors) {
        const x = r.x - camX;
        const y = horizonY + r.yOffset;
        if (x < -100 || x > this.width + 100) continue;

        const isNearby = r.id === nearbyRotorId;

        // Ambient glow when energized by active switches
        if (energized) {
          const glow = ctx.createRadialGradient(x, y, 4, x, y, r.radius + 26);
          glow.addColorStop(
            0,
            allComplete ? 'rgba(110, 255, 210, 0.34)' : 'rgba(255, 207, 86, 0.24)'
          );
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y, r.radius + 26, 0, Math.PI * 2);
          ctx.fill();
        }

        // Fixed mounting ring
        ctx.strokeStyle = allComplete
          ? '#6effd2'
          : energized
          ? 'rgba(255, 207, 86, 0.65)'
          : 'rgba(140, 160, 175, 0.38)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating brass rotor blades & copper contacts
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r.angle);

        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.strokeStyle = '#d8a64e';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(r.radius - 4, 0);
          ctx.stroke();

          ctx.fillStyle = allComplete ? '#6effd2' : energized ? '#ffe599' : '#6c7c88';
          ctx.beginPath();
          ctx.arc(r.radius - 4, 0, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Central hub
        ctx.fillStyle = '#243442';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = allComplete ? '#6effd2' : energized ? '#ffcf56' : '#c95844';
        ctx.beginPath();
        ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Interaction prompt
        if (isNearby) {
          const floatY = y - r.radius - 18 + Math.sin(time * 4.5) * 3;
          const dirText = r.dir > 0 ? 'CW' : 'CCW';
          const label = `[R] Reverse (${dirText})`;
          ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
          const pillW = ctx.measureText(label).width + 16;
          ctx.fillStyle = 'rgba(11, 27, 43, 0.9)';
          ctx.strokeStyle = '#ffcf56';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(x - pillW / 2, floatY - 11, pillW, 22, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffe394';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, x, floatY + 0.5);
        }
      }
      ctx.restore();
    }

    _drawSwitches(ctx, horizonY, camX, nearbySwitchId, time) {
      ctx.save();
      for (const sw of WorldLayout.switches) {
        const x = sw.x - camX;
        const y = horizonY + sw.yOffset;
        if (x < -80 || x > this.width + 80) continue;

        const isActive = sw.active;
        const isNearby = sw.id === nearbySwitchId;

        // Soft ambient glow when active
        if (isActive) {
          const pulse = 0.8 + 0.2 * Math.sin(time * 5 + sw.x);
          const halo = ctx.createRadialGradient(x, y - 22, 2, x, y - 22, 42);
          halo.addColorStop(0, `rgba(110, 255, 210, ${0.42 * pulse})`);
          halo.addColorStop(0.55, `rgba(255, 207, 86, ${0.18 * pulse})`);
          halo.addColorStop(1, 'rgba(110, 255, 210, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(x, y - 22, 42, 0, Math.PI * 2);
          ctx.fill();
        }

        // Mounting pedestal
        ctx.fillStyle = '#253442';
        ctx.fillRect(x - 10, y - 28, 20, 28);
        ctx.fillStyle = '#18242e';
        ctx.fillRect(x - 13, y - 4, 26, 4);

        // Brass housing border
        ctx.strokeStyle = isActive ? '#7cf7d0' : 'rgba(216, 166, 78, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 9, y - 27, 18, 22);

        // Status indicator lamp
        ctx.fillStyle = isActive ? '#6effd2' : '#c95844';
        ctx.beginPath();
        ctx.arc(x, y - 20, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Commutator lever arm (tilts right when active, left when inactive)
        ctx.save();
        ctx.translate(x, y - 10);
        ctx.rotate(isActive ? 0.58 : -0.58);
        ctx.strokeStyle = '#d8a64e';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -16);
        ctx.stroke();

        ctx.fillStyle = isActive ? '#fff4cc' : '#8c6d3a';
        ctx.beginPath();
        ctx.arc(0, -16, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Interaction indicator when player is nearby
        if (isNearby) {
          const floatY = y - 52 + Math.sin(time * 4.5) * 3;
          const label = isActive ? '[E] Deactivate' : '[E] Activate';
          ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
          const textW = ctx.measureText(label).width;
          const pillW = textW + 16;
          const pillH = 22;

          ctx.fillStyle = 'rgba(11, 27, 43, 0.9)';
          ctx.strokeStyle = isActive ? '#6effd2' : '#ffcf56';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(x - pillW / 2, floatY - pillH / 2, pillW, pillH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isActive ? '#9effdf' : '#ffe394';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, x, floatY + 0.5);
        }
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

      // Rotating commutator lens indicator & central beacon-prism assembly
      this._drawBeaconPrismCommutator(ctx, x, lampY, glassW, glassH, beamAngle, time);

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

    _drawBeaconPrismCommutator(ctx, cx, cy, glassW, glassH, beamAngle, time) {
      const switches = WorldLayout.switches;
      const activeCount = switches.filter((s) => s.active).length;
      const charge = activeCount / switches.length;
      const allComplete = activeCount === switches.length;

      ctx.save();
      ctx.translate(cx, cy + 4);

      // Concentric Fresnel glass prism rings
      const rings = [glassW * 0.22, glassW * 0.34, glassW * 0.45];
      for (let i = 0; i < rings.length; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, rings[i], 0, Math.PI * 2);
        ctx.strokeStyle = allComplete
          ? `rgba(140, 255, 224, ${0.48 + i * 0.14})`
          : charge > 0
          ? `rgba(255, 214, 112, ${0.28 + charge * 0.35})`
          : 'rgba(180, 204, 220, 0.24)';
        ctx.lineWidth = i === 1 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // 5 brass electrical terminals around the commutator ring (one per switch)
      for (let i = 0; i < switches.length; i++) {
        const angle = (i / switches.length) * Math.PI * 2 - Math.PI / 2 + beamAngle * 0.25;
        const tx = Math.cos(angle) * (glassW * 0.47);
        const ty = Math.sin(angle) * (glassH * 0.42);
        const on = switches[i].active;

        // Wire spoke from terminal into central prism
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(0, 0);
        ctx.strokeStyle = on
          ? allComplete
            ? 'rgba(110, 255, 210, 0.72)'
            : 'rgba(255, 207, 86, 0.65)'
          : 'rgba(120, 140, 155, 0.25)';
        ctx.lineWidth = on ? 1.5 : 0.8;
        ctx.stroke();

        // Terminal pin node
        ctx.fillStyle = on ? (allComplete ? '#6effd2' : '#ffcf56') : '#5a4630';
        ctx.beginPath();
        ctx.arc(tx, ty, on ? 2.4 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Refracted light transmission rays when energized
      if (activeCount > 0) {
        const rayCount = allComplete ? 8 : 3 + activeCount;
        const rayColors = ['#fff5cc', '#ffcf56', '#7cf7d0', '#ffe49e'];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < rayCount; i++) {
          const a = beamAngle + (i / rayCount) * Math.PI * 2 + time * (allComplete ? 0.9 : 0.35);
          const len = (allComplete ? 36 : 16 + charge * 18) * (0.85 + 0.15 * Math.sin(time * 6 + i));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.75);
          ctx.strokeStyle = rayColors[i % rayColors.length];
          ctx.globalAlpha = allComplete ? 0.75 : 0.42 * charge;
          ctx.lineWidth = allComplete ? 2.2 : 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Central rotating diamond crystal prism
      ctx.save();
      ctx.rotate(beamAngle * (allComplete ? 2.2 : 1));
      const pr = 5.5 + charge * 2;
      ctx.beginPath();
      ctx.moveTo(0, -pr * 1.25);
      ctx.lineTo(pr, 0);
      ctx.lineTo(0, pr * 1.25);
      ctx.lineTo(-pr, 0);
      ctx.closePath();

      const prismGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, pr * 1.3);
      if (allComplete) {
        prismGrad.addColorStop(0, '#ffffff');
        prismGrad.addColorStop(0.55, '#8effdf');
        prismGrad.addColorStop(1, '#ffcf56');
      } else if (activeCount > 0) {
        prismGrad.addColorStop(0, '#fff9df');
        prismGrad.addColorStop(0.65, '#ffcf56');
        prismGrad.addColorStop(1, 'rgba(216, 166, 78, 0.5)');
      } else {
        prismGrad.addColorStop(0, 'rgba(215, 232, 242, 0.65)');
        prismGrad.addColorStop(1, 'rgba(92, 124, 146, 0.35)');
      }
      ctx.fillStyle = prismGrad;
      ctx.fill();
      ctx.strokeStyle = allComplete ? '#ffffff' : 'rgba(255, 238, 190, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    _drawProps(ctx, horizonY, camX) {
      ctx.save();
      for (const prop of WorldLayout.props) {
        const x = prop.x - camX;
        const y = horizonY + prop.yOffset - prop.h;
        if (x < -40 || x > this.width + 40) continue;

        if (prop.kind === 'crate') {
          ctx.fillStyle = '#6b4c35';
          ctx.fillRect(x, y, prop.w, prop.h);
          ctx.strokeStyle = '#3f2d21';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, y + 0.5, prop.w - 1, prop.h - 1);
          ctx.beginPath();
          ctx.moveTo(x + 2, y + 2);
          ctx.lineTo(x + prop.w - 2, y + prop.h - 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#5a3d2b';
          ctx.beginPath();
          ctx.roundRect(x, y, prop.w, prop.h, 4);
          ctx.fill();
          ctx.fillStyle = '#2d3b46';
          ctx.fillRect(x, y + 4, prop.w, 2);
          ctx.fillRect(x, y + prop.h - 6, prop.w, 2);
        }
      }
      ctx.restore();
    }

    _drawSockets(ctx, horizonY, camX, time) {
      ctx.save();
      for (const soc of WorldLayout.sockets) {
        const x = soc.x - camX;
        const y = horizonY + soc.yOffset;
        if (x < -60 || x > this.width + 60) continue;

        const filled = Boolean(soc.filledBy);
        const pulse = 0.75 + 0.25 * Math.sin(time * 4 + soc.x);

        // Soft glowing socket ring
        ctx.fillStyle = filled ? `rgba(110, 255, 210, ${0.22 * pulse})` : 'rgba(255, 207, 86, 0.1)';
        ctx.beginPath();
        ctx.arc(x, y - 10, soc.radius + 8, 0, Math.PI * 2);
        ctx.fill();

        // Brass pedestal receptacle
        ctx.fillStyle = '#1e2c3a';
        ctx.fillRect(x - 14, y - 8, 28, 8);
        ctx.strokeStyle = filled ? '#6effd2' : 'rgba(255, 207, 86, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 12, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTokens(ctx, horizonY, camX, nearbyTokenId, time) {
      ctx.save();
      for (const tok of WorldLayout.tokens) {
        const x = tok.x - camX;
        const y = horizonY + tok.yOffset;
        if (x < -60 || x > this.width + 60) continue;

        const isNearby = tok.id === nearbyTokenId && !tok.carried;
        const pulse = 0.8 + 0.2 * Math.sin(time * 5 + tok.x);

        // Ambient glow
        const g = ctx.createRadialGradient(x, y, 2, x, y, 24);
        g.addColorStop(0, tok.slotted ? 'rgba(110, 255, 210, 0.85)' : 'rgba(255, 214, 112, 0.75)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Outer brass ring
        ctx.fillStyle = '#d8a64e';
        ctx.beginPath();
        ctx.arc(x, y, tok.radius, 0, Math.PI * 2);
        ctx.fill();

        // Luminous electrical core
        ctx.fillStyle = tok.slotted ? '#6effd2' : '#fff3c4';
        ctx.beginPath();
        ctx.arc(x, y, tok.radius * 0.56, 0, Math.PI * 2);
        ctx.fill();

        // Pickup prompt
        if (isNearby) {
          const floatY = y - 28 + Math.sin(time * 5) * 2.5;
          const label = '[F] Pick Up';
          ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
          const pillW = ctx.measureText(label).width + 14;
          ctx.fillStyle = 'rgba(11, 27, 43, 0.9)';
          ctx.strokeStyle = '#ffcf56';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x - pillW / 2, floatY - 10, pillW, 20, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffe394';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, x, floatY + 0.5);
        }
      }
      ctx.restore();
    }

    _drawWindGusts(ctx, w, h, wind, time) {
      if (!wind || Math.abs(wind.strength) < 0.08) return;
      const intensity = Math.abs(wind.strength);
      const dir = Math.sign(wind.strength);

      ctx.save();
      ctx.strokeStyle = `rgba(210, 236, 246, ${0.12 + intensity * 0.22})`;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';

      const count = 14;
      for (let i = 0; i < count; i++) {
        const speed = (280 + (i % 4) * 90) * intensity;
        const rawX = (i * 197 + time * speed * dir) % (w + 220);
        const sx = rawX < -110 ? rawX + w + 220 : rawX;
        const sy = 90 + ((i * 83) % Math.max(120, h - 180));
        const len = 36 + (i % 3) * 28 + intensity * 28;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + len * dir, sy + Math.sin(time * 4 + i) * 3);
        ctx.stroke();
      }
      ctx.restore();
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

      this.player = new Player(480, -66);

      this.state = {
        mode: 'standby', // 'standby' | 'running' | 'paused'
        beamAngle: -0.14,
        autoSweep: true,
        cameraX: 0,
        cameraVelX: 0,
        elapsed: 0,
        player: this.player,
        nearbySwitchId: null,
        nearbyRotorId: null,
        nearbyTokenId: null,
        carriedToken: null,
        wind: { strength: 0, timer: 0, active: false, dir: 1 },
        fogLevel: GameConfig.fog.defaultLevel,
        fogIntensity: GameConfig.fog.levels[GameConfig.fog.defaultLevel].intensity,
        puzzleIndex: 0,
        allSolved: false,
      };

      this.ui = {
        overlay: document.getElementById('overlay'),
        overlayTitle: document.getElementById('overlay-title'),
        overlayDesc: document.getElementById('overlay-desc'),
        btnStart: document.getElementById('btn-start'),
        btnPause: document.getElementById('btn-pause'),
        btnCheck: document.getElementById('btn-check-puzzle'),
        btnAudio: document.getElementById('btn-toggle-audio'),
        toast: document.getElementById('puzzle-toast'),
        hudPuzzle: document.getElementById('hud-puzzle'),
        hudSwitches: document.getElementById('hud-switches'),
        hudCircuit: document.getElementById('hud-circuit'),
        hudWind: document.getElementById('hud-wind'),
        hudTokens: document.getElementById('hud-tokens'),
        hudAnim: document.getElementById('hud-anim'),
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

      if (this.ui.btnCheck) {
        this.ui.btnCheck.addEventListener('click', () => {
          this.verifyPuzzle();
        });
      }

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
        if (this.state.mode !== 'running') return;

        // Prioritize toggling a nearby electrical switch; otherwise toggle beam sweep
        const nearby = this._findNearbySwitch();
        if (nearby) {
          nearby.active = !nearby.active;
          return;
        }
        this.state.autoSweep = !this.state.autoSweep;
      };

      this.input.callbacks.onReverseRotor = () => {
        if (this.state.mode !== 'running') return;
        const nearbyRotor = this._findNearbyRotor();
        if (nearbyRotor) {
          nearbyRotor.dir *= -1;
        }
      };

      this.input.callbacks.onInteractToken = () => {
        if (this.state.mode !== 'running') return;
        if (this.state.carriedToken) {
          // Drop/toss carried token
          const tok = this.state.carriedToken;
          tok.carried = false;
          tok.vx = this.player.facing * 130;
          tok.vy = -190;
          this.state.carriedToken = null;
          return;
        }
        const nearbyTok = this._findNearbyToken();
        if (nearbyTok) {
          // Free any socket it was previously inside
          for (const soc of WorldLayout.sockets) {
            if (soc.filledBy === nearbyTok.id) soc.filledBy = null;
          }
          nearbyTok.slotted = false;
          nearbyTok.carried = true;
          this.state.carriedToken = nearbyTok;
        }
      };

      this.input.callbacks.onVerifyPuzzle = () => {
        if (this.state.mode === 'running') {
          this.verifyPuzzle();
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

      // Update player character physics & animation
      this.player.update(dt, this.input, GameConfig.world.width);

      // Update nearby interactive electrical switch, rotor & token detection
      const nearby = this._findNearbySwitch();
      this.state.nearbySwitchId = nearby ? nearby.id : null;
      const nearbyRotor = this._findNearbyRotor();
      this.state.nearbyRotorId = nearbyRotor ? nearbyRotor.id : null;
      const nearbyTok = this._findNearbyToken();
      this.state.nearbyTokenId = nearbyTok ? nearbyTok.id : null;

      // Subtle dynamic sea fog breathing around the configured level intensity
      const baseFog = GameConfig.fog.levels[this.state.fogLevel]?.intensity ?? 0.25;
      this.state.fogIntensity = Math.max(
        0.05,
        Math.min(0.95, baseFog + Math.sin(this.state.elapsed * 0.28) * 0.08)
      );

      // Periodic dynamic coastal wind gusts (scaled by active level difficulty)
      const currentLevel = PuzzleDefinitions[this.state.puzzleIndex];
      const windScale = currentLevel ? currentLevel.windScale : 1.0;
      const wState = this.state.wind;
      wState.timer += dt;
      const cycle = wState.timer % 9.5;
      if (cycle < 3.6) {
        // Smooth gust swell
        const target = Math.sin((cycle / 3.6) * Math.PI) * wState.dir * windScale;
        wState.strength += (target - wState.strength) * Math.min(1, dt * 5);
        wState.active = true;
      } else {
        wState.strength += (0 - wState.strength) * Math.min(1, dt * 4);
        if (wState.active && cycle > 9.3) {
          wState.dir *= -1;
          wState.active = false;
        }
      }

      // Push lightweight coastal props across platforms with wind gusts
      for (const prop of WorldLayout.props) {
        prop.vx += wState.strength * 140 * dt;
        prop.vx *= Math.pow(0.25, dt);
        prop.x += prop.vx * dt;
        if (prop.x < prop.minX) {
          prop.x = prop.minX;
          prop.vx = 0;
        } else if (prop.x > prop.maxX) {
          prop.x = prop.maxX;
          prop.vx = 0;
        }
      }

      // Update lightweight electrical tokens (gravity, wind push, platforms & sockets)
      for (const tok of WorldLayout.tokens) {
        if (tok.carried) {
          tok.x = this.player.x + this.player.width * 0.5 + this.player.facing * 12;
          tok.yOffset = this.player.y - 10 + Math.sin(this.state.elapsed * 5) * 3;
          tok.vx = 0;
          tok.vy = 0;
          continue;
        }
        if (tok.slotted) continue;

        const prevBottom = tok.yOffset + tok.radius;
        tok.vx += wState.strength * 155 * dt;
        tok.vx *= Math.pow(0.45, dt);
        tok.x = Math.max(16, Math.min(GameConfig.world.width - 16, tok.x + tok.vx * dt));

        tok.vy = Math.min(720, tok.vy + 980 * dt);
        tok.yOffset += tok.vy * dt;
        const nextBottom = tok.yOffset + tok.radius;

        // Platform & ledge collision for token
        let surface = null;
        for (const plat of WorldLayout.platforms) {
          if (tok.x >= plat.x && tok.x <= plat.x + plat.width) {
            const top = plat.topOffset - 2;
            if (prevBottom <= top + 12 && nextBottom >= top) {
              if (surface === null || top < surface) surface = top;
            }
          }
        }
        for (const ledge of WorldLayout.ledges) {
          if (tok.x >= ledge.x && tok.x <= ledge.x + ledge.width) {
            const top = ledge.topOffset;
            if (prevBottom <= top + 10 && nextBottom >= top) {
              if (surface === null || top < surface) surface = top;
            }
          }
        }

        if (surface !== null && tok.vy >= 0) {
          tok.yOffset = surface - tok.radius;
          tok.vy = 0;
          tok.onGround = true;
        } else {
          tok.onGround = false;
        }

        // Respawn if blown into the ocean
        if (tok.yOffset > 210) {
          tok.x = tok.spawnX;
          tok.yOffset = tok.spawnY;
          tok.vx = 0;
          tok.vy = 0;
        }

        // Snap into nearby empty electrical socket
        for (const soc of WorldLayout.sockets) {
          if (!soc.filledBy && Math.hypot(tok.x - soc.x, tok.yOffset - (soc.yOffset - 12)) < 24) {
            soc.filledBy = tok.id;
            tok.x = soc.x;
            tok.yOffset = soc.yOffset - 12;
            tok.vx = 0;
            tok.vy = 0;
            tok.slotted = true;
            break;
          }
        }
      }

      // Update rotating electrical rotors (spin faster with switches + wind gust torque)
      const activeCount = WorldLayout.switches.filter((s) => s.active).length;
      const speedMult = 0.25 + (activeCount / WorldLayout.switches.length) * 1.45;
      for (const r of WorldLayout.rotors) {
        const windTorque = wState.strength * 0.85;
        r.angle += (r.dir * r.speed * speedMult + windTorque) * dt;
      }

      // Smooth side-scrolling camera following the player
      const targetCamX = this.player.x + this.player.width * 0.5 - this.renderer.width * 0.4;
      const maxScroll = Math.max(0, GameConfig.world.width - this.renderer.width);
      const clampedTarget = Math.max(0, Math.min(maxScroll, targetCamX));
      this.state.cameraX += (clampedTarget - this.state.cameraX) * Math.min(1, dt * 6);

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

    _findNearbySwitch() {
      const px = this.player.x + this.player.width * 0.5;
      const py = this.player.y + this.player.height;
      let closest = null;
      let bestDist = 68;

      for (const sw of WorldLayout.switches) {
        const dist = Math.hypot(px - sw.x, py - sw.yOffset);
        if (dist <= bestDist) {
          bestDist = dist;
          closest = sw;
        }
      }
      return closest;
    }

    _findNearbyRotor() {
      const px = this.player.x + this.player.width * 0.5;
      const py = this.player.y + this.player.height * 0.5;
      let closest = null;
      let bestDist = 140;

      for (const r of WorldLayout.rotors) {
        const dist = Math.hypot(px - r.x, py - r.yOffset);
        if (dist <= bestDist) {
          bestDist = dist;
          closest = r;
        }
      }
      return closest;
    }

    _findNearbyToken() {
      const px = this.player.x + this.player.width * 0.5;
      const py = this.player.y + this.player.height * 0.5;
      let closest = null;
      let bestDist = 56;

      for (const tok of WorldLayout.tokens) {
        if (tok.carried) continue;
        const dist = Math.hypot(px - tok.x, py - tok.yOffset);
        if (dist <= bestDist) {
          bestDist = dist;
          closest = tok;
        }
      }
      return closest;
    }

    showToast(message, kind = 'info') {
      if (!this.ui.toast) return;
      this.ui.toast.textContent = message;
      this.ui.toast.className = `puzzle-toast visible ${kind}`;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.ui.toast.classList.remove('visible');
      }, 3200);
    }

    verifyPuzzle() {
      if (this.state.allSolved) {
        this.showToast('All 3 Fresnel puzzles solved!', 'success');
        return;
      }

      const puzzle = PuzzleDefinitions[this.state.puzzleIndex];
      const missing = [];

      // Check required switches
      const inactiveReq = puzzle.requiredSwitches.filter((id) => {
        const sw = WorldLayout.switches.find((s) => s.id === id);
        return !sw || !sw.active;
      });
      if (inactiveReq.length > 0) {
        missing.push(`${inactiveReq.length} switch(es) OFF`);
      }

      // Check required rotor directions
      for (const [rotId, reqDir] of Object.entries(puzzle.requiredRotorDirs)) {
        const rotor = WorldLayout.rotors.find((r) => r.id === rotId);
        if (rotor && rotor.dir !== reqDir) {
          missing.push(`${rotor.label} must be ${reqDir > 0 ? 'CW' : 'CCW'}`);
        }
      }

      // Check required slotted tokens
      const slottedCount = WorldLayout.tokens.filter((t) => t.slotted).length;
      if (slottedCount < puzzle.requiredTokens) {
        missing.push(`${puzzle.requiredTokens - slottedCount} more token(s) to slot`);
      }

      if (missing.length > 0) {
        this.showToast(`Incomplete — ${missing.join(', ')}`, 'warn');
        return;
      }

      // Puzzle solved! Advance level & apply its fog/wind difficulty
      if (this.state.puzzleIndex < PuzzleDefinitions.length - 1) {
        this.loadLevel(this.state.puzzleIndex + 1);
      } else {
        this.state.allSolved = true;
        this.showToast('The Final Beacon lit! All 3 levels complete!', 'success');
      }
    }

    loadLevel(index) {
      this.state.puzzleIndex = Math.max(0, Math.min(PuzzleDefinitions.length - 1, index));
      const lvl = PuzzleDefinitions[this.state.puzzleIndex];
      this.state.fogLevel = lvl.fogLevel;
      this.player.reset();
      this.showToast(`${lvl.name} — ${lvl.hint}`, 'success');
    }

    _updateHUD() {
      let deg = Math.round(((this.state.beamAngle * 180) / Math.PI) % 360);
      if (deg < 0) deg += 360;
      const animLabel =
        this.player.animState.charAt(0).toUpperCase() + this.player.animState.slice(1);
      const activeCount = WorldLayout.switches.filter((s) => s.active).length;
      const allActive = activeCount === WorldLayout.switches.length;
      if (this.ui.hudPuzzle) {
        this.ui.hudPuzzle.textContent = this.state.allSolved
          ? 'Done!'
          : `${this.state.puzzleIndex + 1}/${PuzzleDefinitions.length}`;
        this.ui.hudPuzzle.style.color = this.state.allSolved ? '#6effd2' : '#ffcf56';
      }
      if (this.ui.hudSwitches) {
        this.ui.hudSwitches.textContent = `${activeCount}/${WorldLayout.switches.length}`;
      }
      if (this.ui.hudTokens) {
        const slottedCount = WorldLayout.tokens.filter((t) => t.slotted).length;
        this.ui.hudTokens.textContent = `${slottedCount}/${WorldLayout.tokens.length}`;
        this.ui.hudTokens.style.color =
          slottedCount === WorldLayout.tokens.length ? '#6effd2' : '#ffcf56';
      }
      if (this.ui.hudWind) {
        const s = this.state.wind.strength;
        if (Math.abs(s) < 0.14) {
          this.ui.hudWind.textContent = 'Calm';
          this.ui.hudWind.style.color = '#9eb3c4';
        } else {
          this.ui.hudWind.textContent = s > 0 ? 'Gust →' : '← Gust';
          this.ui.hudWind.style.color = '#8fd8f0';
        }
      }
      if (this.ui.hudCircuit) {
        this.ui.hudCircuit.textContent = allActive
          ? 'Complete'
          : activeCount > 0
          ? 'Partial'
          : 'Open';
        this.ui.hudCircuit.style.color = allActive
          ? '#6effd2'
          : activeCount > 0
          ? '#ffcf56'
          : '#c95844';
      }
      this.ui.hudAnim.textContent = animLabel;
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
