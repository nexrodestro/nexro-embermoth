// Tuning numbers, palette, wave table and key bindings for Glowmoth.
// One job: every magic number the rest of the game reads lives here, so a
// play-test retune touches this file and nothing else.

export const VIEW_W = 1280;
export const VIEW_H = 480;
export const STEP = 1 / 60;
export const BEST_KEY = 'glowmoth.best';

export const LIVES = 3;
export const POLLEN_POINTS = 10;
export const PETAL_POINTS = 100;
export const POLLEN_PER_WAVE = 10;
export const MAX_STREAK = 5;
export const MAX_BATS = 8;
export const INVULN_SECONDS = 2;

// Moth flight: top speed a touch faster than the fastest bat, so a good
// line always escapes; dash roughly doubles speed for a fifth of a second.
export const MOTH_ACCEL = 2600;
export const MOTH_MAX_SPEED = 350;
export const DASH_SPEED_MULT = 2.1;
export const DASH_SECONDS = 0.2;
export const DASH_COOLDOWN = 1.0;

// Spawning: a new pollen about once a second, quickening with the wave;
// a bat joins each wave up to the cap; a golden moonpetal about once a wave.
export const POLLEN_INTERVAL = 0.95;
export const POLLEN_INTERVAL_MIN = 0.45;
export const POLLEN_FALL_MIN = 28;
export const POLLEN_FALL_MAX = 62;
export const PETAL_EVERY_SECONDS = 12;

// Bats patrol sine lanes: base speed grows with the wave, capped below the
// moth so the player can always outrun the fastest lane.
export const BAT_BASE_SPEED = 90;
export const BAT_SPEED_PER_WAVE = 14;
export const BAT_MAX_SPEED = 300;
export const BAT_SINE_AMP_MIN = 26;
export const BAT_SINE_AMP_MAX = 70;
export const BAT_SINE_FREQ_MIN = 0.9;
export const BAT_SINE_FREQ_MAX = 1.9;

export const POLLEN_COLORS = [
  { name: 'amber', core: '#ffd166', glow: '#ffb703', dark: '#b97e0e' },
  { name: 'teal', core: '#7ef0d4', glow: '#2ec4b6', dark: '#0f7a6d' },
  { name: 'rose', core: '#ff9ebb', glow: '#ef476f', dark: '#a11d42' },
];
export const PETAL_COLOR = { core: '#ffe98a', glow: '#ffd60a', dark: '#c79a00' };

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1b2350',
  skyLow: '#2c2a5e',
  moon: '#f4ead2',
  moonGlow: 'rgba(244, 234, 210, 0.28)',
  hillFar: '#232a55',
  hillNear: '#171d3d',
  ground: '#10142e',
  flowerStem: '#2f7d4f',
  mothBody: '#fff3c4',
  mothWing: '#ffe9a8',
  mothWingEdge: '#e8a33d',
  batBody: '#3b2a5e',
  batWing: '#2a1d45',
  batEye: '#ff5d73',
  hudText: '#f7f3e3',
  hudDim: '#b9b3d6',
  panel: 'rgba(10, 12, 34, 0.78)',
  panelEdge: '#6f6bb0',
  danger: '#ff5d73',
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  dash: ['Space'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  confirm: ['Space', 'Enter'],
};
