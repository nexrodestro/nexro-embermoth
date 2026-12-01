// All drawing of the night garden: sky, moon, hills, flowers, fireflies,
// moth, bats, pollen, petals and particles. One job: paint the world. It
// never changes the world, and it never draws the HUD or the screens.

import { DASH_COOLDOWN, PALETTE, PETAL_COLOR, VIEW_H, VIEW_W } from './config.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glowCircle(ctx, x, y, r, core, glow) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
  g.addColorStop(0, glow);
  g.addColorStop(0.45, core);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = g;
  circle(ctx, x, y, r * 2.6);
  ctx.globalAlpha = 1;
  ctx.fillStyle = core;
  circle(ctx, x, y, r);
}

function drawSky(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, faint and twinkling.
  for (const s of world.stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.fillStyle = '#e8ecff';
    circle(ctx, s.x, s.y, s.r);
  }
  ctx.globalAlpha = 1;

  // The big pale moon, upper right, with a soft halo.
  const mx = VIEW_W - 150;
  const my = 92;
  const halo = ctx.createRadialGradient(mx, my, 40, mx, my, 150);
  halo.addColorStop(0, PALETTE.moonGlow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  circle(ctx, mx, my, 150);
  ctx.fillStyle = PALETTE.moon;
  circle(ctx, mx, my, 58);
  ctx.fillStyle = 'rgba(180, 165, 120, 0.35)';
  circle(ctx, mx - 18, my - 12, 9);
  circle(ctx, mx + 14, my + 16, 7);
  circle(ctx, mx + 20, my - 22, 5);
}

function drawHills(ctx, time) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, 330 + Math.sin(x * 0.006 + 1.2) * 26);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, 392 + Math.sin(x * 0.008 + 4.0) * 18);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
}

function drawFlowers(ctx, world, time) {
  for (const f of world.flowers) {
    const sway = Math.sin(time * 0.9 + f.phase) * 2;
    ctx.strokeStyle = PALETTE.flowerStem;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x, VIEW_H - 4);
    ctx.quadraticCurveTo(f.x + sway, VIEW_H - f.h / 2, f.x + sway * 1.6, VIEW_H - f.h);
    ctx.stroke();
    const pulse = 0.7 + 0.3 * Math.sin(time * 1.6 + f.phase);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = f.color;
    circle(ctx, f.x + sway * 1.6, VIEW_H - f.h, 3.4);
    ctx.globalAlpha = 1;
  }
}

function drawFireflies(ctx, world, time) {
  for (const f of world.fireflies) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(time * f.speed + f.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe98a';
    circle(ctx, f.x, f.y, 2.2);
  }
  ctx.globalAlpha = 1;
}

function drawPollen(ctx, state, time) {
  for (const p of state.pollen) {
    const r = 9 + Math.sin(p.pulse) * 1.6;
    glowCircle(ctx, p.x, p.y, r, p.color.core, p.color.glow);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    circle(ctx, p.x - 3, p.y - 3, 2.4);
  }
}

function drawPetals(ctx, state) {
  for (const p of state.petals) {
    const wobble = Math.sin(p.phase) * 4;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 46);
    g.addColorStop(0, 'rgba(255, 214, 10, 0.55)');
    g.addColorStop(1, 'rgba(255, 214, 10, 0)');
    ctx.fillStyle = g;
    circle(ctx, p.x, p.y, 46);
    ctx.fillStyle = PETAL_COLOR.core;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + p.phase * 0.2;
      ctx.beginPath();
      ctx.ellipse(
        p.x + Math.cos(a) * 11,
        p.y + Math.sin(a) * 11,
        9,
        5.5,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = PETAL_COLOR.dark;
    circle(ctx, p.x + wobble * 0.2, p.y, 4.5);
  }
}

function drawBat(ctx, b, time) {
  const y = b.laneY + Math.sin(time * b.freq + b.phase) * b.amp;
  const flap = Math.sin(b.flap) * 0.55;
  ctx.save();
  ctx.translate(b.x, y);
  // Wings: dark purple, flapping hard — the shape reads at a glance.
  ctx.fillStyle = PALETTE.batWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(18, -16 - flap * 22, 38, -6 - flap * 26);
    ctx.quadraticCurveTo(26, 4, 20, 8);
    ctx.quadraticCurveTo(12, 12, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.batBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Horned ears.
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-11, -15);
  ctx.lineTo(-4, -8);
  ctx.closePath();
  ctx.moveTo(8, -6);
  ctx.lineTo(11, -15);
  ctx.lineTo(4, -8);
  ctx.closePath();
  ctx.fill();
  // Glowing eyes — the nearest threat always reads.
  ctx.fillStyle = PALETTE.batEye;
  circle(ctx, -5, -2, 2.6);
  circle(ctx, 5, -2, 2.6);
  ctx.restore();
}

function drawMoth(ctx, state, time) {
  const m = state.moth;
  const flashing = state.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  // Glowing body trail.
  for (let i = m.trail.length - 1; i >= 0; i--) {
    const t = m.trail[i];
    const a = 0.28 * (1 - i / m.trail.length);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe9a8';
    circle(ctx, t.x, t.y, 7 * (1 - i / m.trail.length) + 2);
  }
  ctx.globalAlpha = 1;
  ctx.translate(m.x, m.y);
  ctx.scale(m.face, 1);
  const flap = Math.sin(m.flap) * 0.75;
  // Wings: pale gold, broad, flapping.
  ctx.fillStyle = PALETTE.mothWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.rotate(-0.5 - flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(-4, -14, 15, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.mothWingEdge;
    ctx.beginPath();
    ctx.ellipse(-4, -14, 15, 9, -0.4, 0.35, 1.1);
    ctx.fill();
    ctx.fillStyle = PALETTE.mothWing;
    ctx.restore();
  }
  // Body and head.
  ctx.fillStyle = flashing ? '#ffffff' : PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 12, -1, 4);
  // Antennae.
  ctx.strokeStyle = PALETTE.mothWingEdge;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(13, -3);
  ctx.quadraticCurveTo(20, -10, 24, -8);
  ctx.moveTo(13, 1);
  ctx.quadraticCurveTo(20, -4, 25, -1);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#241a12';
  circle(ctx, 13, -2, 1.4);
  ctx.restore();

  // Dash cooldown: a small bar under the moth while it recharges.
  if (state.dashCooldown > 0 && state.dashTime <= 0) {
    const frac = 1 - state.dashCooldown / DASH_COOLDOWN;
    ctx.fillStyle = 'rgba(10, 12, 34, 0.7)';
    ctx.fillRect(m.x - 22, m.y + 26, 44, 5);
    ctx.fillStyle = '#7ef0d4';
    ctx.fillRect(m.x - 22, m.y + 26, 44 * frac, 5);
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(p.life / p.maxLife, 0);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole world: garden first, then its creatures. */
export function drawWorld(ctx, world, time) {
  const { state } = world;
  drawSky(ctx, world, time);
  drawHills(ctx, time);
  drawFlowers(ctx, world, time);
  drawFireflies(ctx, world, time);
  drawPollen(ctx, state, time);
  drawPetals(ctx, state);
  for (const b of state.bats) drawBat(ctx, b, time);
  drawMoth(ctx, state, time);
  drawParticles(ctx, state);
}
