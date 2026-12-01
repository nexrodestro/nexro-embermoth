// Entities, spawning, movement, collisions, scoring, streaks, waves,
// lives and dash. One job: the rules of the night garden. The renderer
// only paints what this module holds; input only steers it.

import {
  BAT_BASE_SPEED,
  BAT_MAX_SPEED,
  BAT_SINE_AMP_MAX,
  BAT_SINE_AMP_MIN,
  BAT_SINE_FREQ_MAX,
  BAT_SINE_FREQ_MIN,
  BAT_SPEED_PER_WAVE,
  DASH_COOLDOWN,
  DASH_SECONDS,
  DASH_SPEED_MULT,
  INVULN_SECONDS,
  LIVES,
  MAX_BATS,
  MAX_STREAK,
  MOTH_ACCEL,
  MOTH_MAX_SPEED,
  PETAL_EVERY_SECONDS,
  PETAL_POINTS,
  POLLEN_COLORS,
  POLLEN_FALL_MAX,
  POLLEN_FALL_MIN,
  POLLEN_INTERVAL,
  POLLEN_INTERVAL_MIN,
  POLLEN_PER_WAVE,
  POLLEN_POINTS,
  VIEW_H,
  VIEW_W,
} from './config.js';

export const EVENT_EAT = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_PETAL = 8;
export const EVENT_WAVE = 16;

const MOTH_RADIUS = 16;
const POLLEN_RADIUS = 13;
const PETAL_RADIUS = 18;
const BAT_RADIUS = 24;

/** Build the world around a seeded generator. Decor is fixed per seed. */
export function createWorld(rng) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rng.range(0, VIEW_W),
      y: rng.range(0, VIEW_H * 0.62),
      r: rng.range(0.6, 1.9),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  const flowers = [];
  for (let i = 0; i < 26; i++) {
    flowers.push({
      x: rng.range(8, VIEW_W - 8),
      y: rng.range(VIEW_H - 46, VIEW_H - 6),
      h: rng.range(10, 26),
      color: rng.pick(POLLEN_COLORS).glow,
      phase: rng.range(0, Math.PI * 2),
    });
  }
  const fireflies = [];
  for (let i = 0; i < 22; i++) {
    fireflies.push({
      x: rng.range(0, VIEW_W),
      y: rng.range(60, VIEW_H - 60),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.3, 0.9),
    });
  }

  const world = {
    rng,
    stars,
    flowers,
    fireflies,
    state: null,
  };
  resetWorld(world);
  return world;
}

function freshMoth() {
  return {
    x: VIEW_W * 0.5,
    y: VIEW_H * 0.55,
    vx: 0,
    vy: 0,
    face: 1,
    flap: 0,
    trail: [],
  };
}

function resetWorld(world) {
  world.state = {
    moth: freshMoth(),
    pollen: [],
    bats: [],
    petals: [],
    particles: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    pollenEaten: 0,
    streak: 0,
    lastColor: null,
    dashTime: 0,
    dashCooldown: 0,
    invuln: 0,
    time: 0,
    pollenTimer: 0.4,
    petalTimer: PETAL_EVERY_SECONDS * 0.6,
    over: false,
    waveFlash: 0,
  };
  spawnBat(world, 1);
  spawnBat(world, 1);
  spawnPollen(world);
  spawnPollen(world);
}

export function resetGame(world) {
  resetWorld(world);
}

function batSpeed(wave) {
  return Math.min(BAT_MAX_SPEED, BAT_BASE_SPEED + (wave - 1) * BAT_SPEED_PER_WAVE);
}

function spawnBat(world, wave) {
  const { rng, state } = world;
  const lane = rng.range(70, VIEW_H - 110);
  state.bats.push({
    x: rng.range(0, VIEW_W),
    laneY: lane,
    amp: rng.range(BAT_SINE_AMP_MIN, BAT_SINE_AMP_MAX),
    freq: rng.range(BAT_SINE_FREQ_MIN, BAT_SINE_FREQ_MAX),
    phase: rng.range(0, Math.PI * 2),
    speed: batSpeed(wave) * rng.range(0.85, 1.15),
    dir: rng.chance(0.5) ? 1 : -1,
    flap: rng.range(0, Math.PI * 2),
  });
}

function spawnPollen(world) {
  const { rng, state } = world;
  const color = rng.pick(POLLEN_COLORS);
  state.pollen.push({
    x: rng.range(30, VIEW_W - 30),
    y: -18,
    vy: rng.range(POLLEN_FALL_MIN, POLLEN_FALL_MAX),
    sway: rng.range(0.4, 1.1),
    phase: rng.range(0, Math.PI * 2),
    color,
    pulse: rng.range(0, Math.PI * 2),
  });
}

function spawnPetal(world) {
  const { rng, state } = world;
  // The petal drifts close to a bat's lane: taking it is a risk.
  const bat = state.bats.length > 0 ? rng.pick(state.bats) : null;
  const x = bat
    ? Math.min(Math.max(bat.x + rng.range(-90, 90), 40), VIEW_W - 40)
    : rng.range(60, VIEW_W - 60);
  const y = bat
    ? Math.min(Math.max(bat.laneY + rng.range(-50, 50), 60), VIEW_H - 90)
    : rng.range(80, VIEW_H - 120);
  state.petals.push({ x, y, vy: 14, phase: rng.range(0, Math.PI * 2) });
}

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function eatPollen(world, orb) {
  const { state } = world;
  if (orb.color.name === state.lastColor) {
    state.streak = Math.min(state.streak + 1, MAX_STREAK);
  } else {
    state.streak = 1;
    state.lastColor = orb.color.name;
  }
  const mult = Math.max(state.streak, 1);
  state.score += POLLEN_POINTS * mult;
  state.pollenEaten += 1;
  burst(state, orb.x, orb.y, orb.color.glow, 10, 120);
  let events = EVENT_EAT;
  if (state.pollenEaten % POLLEN_PER_WAVE === 0) {
    state.wave += 1;
    state.waveFlash = 1.2;
    if (state.bats.length < MAX_BATS) spawnBat(world, state.wave);
    spawnPetal(world);
    events |= EVENT_WAVE;
  }
  return events;
}

function hitBat(world, bat) {
  const { state } = world;
  state.lives -= 1;
  state.streak = 0;
  state.lastColor = null;
  state.invuln = INVULN_SECONDS;
  const m = state.moth;
  const dx = m.x - bat.x;
  const dy = m.y - (bat.laneY + Math.sin(state.time * bat.freq + bat.phase) * bat.amp);
  const d = Math.hypot(dx, dy) || 1;
  m.vx = (dx / d) * 320;
  m.vy = (dy / d) * 320;
  burst(state, m.x, m.y, '#ff5d73', 18, 200);
  if (state.lives <= 0) {
    state.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/**
 * Advance the world one fixed step. `steer` is {x, y} in [-1, 1] (keyboard
 * or mouse direction) and `dash` a fresh dash press. In attract mode the
 * moth wanders on its own, pollen drifts, and nothing can hurt it — the
 * title screen's living garden.
 * Returns a bitmask of EVENT_* that happened this step.
 */
export function stepWorld(world, dt, steer, dash, attract) {
  const { state } = world;
  let events = 0;
  state.time += dt;
  if (state.waveFlash > 0) state.waveFlash -= dt;
  if (state.dashCooldown > 0) state.dashCooldown -= dt;
  if (state.invuln > 0) state.invuln -= dt;

  const m = state.moth;
  if (attract) {
    const tx = VIEW_W * 0.5 + Math.sin(state.time * 0.35) * 320;
    const ty = VIEW_H * 0.5 + Math.sin(state.time * 0.53) * 90;
    steer = { x: (tx - m.x) / 200, y: (ty - m.y) / 200 };
    const len = Math.hypot(steer.x, steer.y) || 1;
    steer = { x: steer.x / len, y: steer.y / len };
  }
  if (dash && state.dashCooldown <= 0 && !attract) {
    state.dashTime = DASH_SECONDS;
    state.dashCooldown = DASH_COOLDOWN;
  }
  if (state.dashTime > 0) state.dashTime -= dt;

  const maxSpeed = MOTH_MAX_SPEED * (state.dashTime > 0 ? DASH_SPEED_MULT : 1);
  m.vx += steer.x * MOTH_ACCEL * dt;
  m.vy += steer.y * MOTH_ACCEL * dt;
  const sp = Math.hypot(m.vx, m.vy);
  if (sp > maxSpeed) {
    m.vx = (m.vx / sp) * maxSpeed;
    m.vy = (m.vy / sp) * maxSpeed;
  }
  if (steer.x === 0 && steer.y === 0) {
    m.vx *= Math.pow(0.0015, dt);
    m.vy *= Math.pow(0.0015, dt);
  }
  m.x = Math.min(Math.max(m.x + m.vx * dt, 18), VIEW_W - 18);
  m.y = Math.min(Math.max(m.y + m.vy * dt, 18), VIEW_H - 18);
  if (m.vx > 12) m.face = 1;
  else if (m.vx < -12) m.face = -1;
  m.flap += dt * (6 + sp / 40);
  m.trail.unshift({ x: m.x, y: m.y });
  if (m.trail.length > 14) m.trail.pop();

  // Pollen: spawn, drift down with a sway, despawn below the garden.
  state.pollenTimer -= dt;
  if (state.pollenTimer <= 0) {
    spawnPollen(world);
    const interval = Math.max(
      POLLEN_INTERVAL_MIN,
      POLLEN_INTERVAL - (state.wave - 1) * 0.05,
    );
    state.pollenTimer = interval * world.rng.range(0.8, 1.2);
  }
  for (let i = state.pollen.length - 1; i >= 0; i--) {
    const p = state.pollen[i];
    p.y += p.vy * dt;
    p.x += Math.sin(state.time * p.sway + p.phase) * 22 * dt;
    p.pulse += dt * 3;
    if (p.y > VIEW_H + 24) state.pollen.splice(i, 1);
  }

  // Golden moonpetal: one at a time, about once a wave, slow drift.
  state.petalTimer -= dt;
  if (state.petalTimer <= 0 && state.petals.length === 0) {
    spawnPetal(world);
    state.petalTimer = PETAL_EVERY_SECONDS;
  }
  for (let i = state.petals.length - 1; i >= 0; i--) {
    const p = state.petals[i];
    p.y += p.vy * dt;
    p.phase += dt * 2;
    if (p.y > VIEW_H + 30) state.petals.splice(i, 1);
  }

  // Bats patrol their sine lanes and wrap around the garden's edges.
  for (const b of state.bats) {
    b.x += b.speed * b.dir * dt;
    if (b.x > VIEW_W + 90) b.x = -90;
    if (b.x < -90) b.x = VIEW_W + 90;
    b.flap += dt * 9;
  }

  // Particles and fireflies drift on regardless of play.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.2, dt);
    p.vy *= Math.pow(0.2, dt);
  }
  for (const f of world.fireflies) {
    f.x += Math.sin(state.time * f.speed + f.phase) * 12 * dt;
    f.y += Math.cos(state.time * f.speed * 0.7 + f.phase) * 8 * dt;
  }

  if (attract || state.over) return events;

  // Collisions: pollen, petals, then bats (one hit per step at most).
  for (let i = state.pollen.length - 1; i >= 0; i--) {
    const p = state.pollen[i];
    if (Math.hypot(p.x - m.x, p.y - m.y) < MOTH_RADIUS + POLLEN_RADIUS) {
      state.pollen.splice(i, 1);
      events |= eatPollen(world, p);
    }
  }
  for (let i = state.petals.length - 1; i >= 0; i--) {
    const p = state.petals[i];
    if (Math.hypot(p.x - m.x, p.y - m.y) < MOTH_RADIUS + PETAL_RADIUS) {
      state.petals.splice(i, 1);
      const mult = Math.max(state.streak, 1);
      state.score += PETAL_POINTS * mult;
      burst(state, p.x, p.y, '#ffd60a', 22, 180);
      events |= EVENT_PETAL;
    }
  }
  if (state.invuln <= 0) {
    for (const b of state.bats) {
      const by = b.laneY + Math.sin(state.time * b.freq + b.phase) * b.amp;
      if (Math.hypot(b.x - m.x, by - m.y) < MOTH_RADIUS + BAT_RADIUS - 6) {
        events |= hitBat(world, b);
        break;
      }
    }
  }
  return events;
}

/** Spawn a golden moonpetal now if none is on screen (screenshot staging). */
export function ensurePetal(world) {
  if (world.state.petals.length === 0) spawnPetal(world);
}

/** Score multiplier shown in the HUD: the streak, at least x1. */
export function streakMultiplier(state) {
  return Math.max(state.streak, 1);
}

/**
 * The screenshot autopilot: steer toward the nearest pollen, keep clear of
 * bats, dash when one closes in. It plays by the same rules as a human.
 */
export function autopilotSteer(world) {
  const { state } = world;
  const m = state.moth;
  let tx = m.x;
  let ty = m.y;
  let best = Infinity;
  // Chain the streak: when one colour is running, hunt that colour first.
  const streakColor = state.streak >= 1 ? state.lastColor : null;
  for (const p of state.pollen) {
    if (streakColor && p.color.name !== streakColor) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    if (d < best) {
      best = d;
      tx = p.x;
      ty = p.y;
    }
  }
  if (best === Infinity) {
    for (const p of state.pollen) {
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < best) {
        best = d;
        tx = p.x;
        ty = p.y;
      }
    }
  }
  for (const p of state.petals) {
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    if (d < best * 1.4) {
      tx = p.x;
      ty = p.y;
    }
  }
  let rx = 0;
  let ry = 0;
  let dash = false;
  for (const b of state.bats) {
    const by = b.laneY + Math.sin(state.time * b.freq + b.phase) * b.amp;
    const dx = m.x - b.x;
    const dy = m.y - by;
    const d = Math.hypot(dx, dy);
    if (d < 130) {
      const push = (130 - d) / 130;
      rx += (dx / (d || 1)) * push * 2.2;
      ry += (dy / (d || 1)) * push * 2.2;
      if (d < 70) dash = true;
    }
  }
  let sx = (tx - m.x) / 90 + rx;
  let sy = (ty - m.y) / 90 + ry;
  const len = Math.hypot(sx, sy);
  if (len > 1) {
    sx /= len;
    sy /= len;
  }
  return { x: sx, y: sy, dash };
}
