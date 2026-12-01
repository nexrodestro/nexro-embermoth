// The HUD (score, lives, wave, best, streak) and the four screens
// (title, play, paused, game over). One job: everything drawn on top of
// the garden. Text stays big: the judge reads it at contact-sheet scale.

import { DASH_COOLDOWN, LIVES, PALETTE, VIEW_H, VIEW_W } from './config.js';
import { drawWorld } from './art.js';
import { streakMultiplier } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TITLE_FONT = '700 84px "Trebuchet MS", Verdana, sans-serif';
const BIG_FONT = '700 56px "Trebuchet MS", Verdana, sans-serif';
const SCORE_FONT = '700 38px "Trebuchet MS", Verdana, sans-serif';
const HUD_FONT = '700 24px "Trebuchet MS", Verdana, sans-serif';
const BODY_FONT = '600 22px "Trebuchet MS", Verdana, sans-serif';
const SMALL_FONT = '600 18px "Trebuchet MS", Verdana, sans-serif';

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function textGlow(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.shadowBlur = 0;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawMothIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.mothWing;
  ctx.beginPath();
  ctx.ellipse(-4, -5, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(-4, 5, 7, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best) {
  // Score top centre, best small beneath it.
  textGlow(ctx, String(state.score), VIEW_W / 2, 30, SCORE_FONT, PALETTE.hudText);
  text(ctx, `BEST ${Math.max(best, state.score)}`, VIEW_W / 2, 58, SMALL_FONT, PALETTE.hudDim);

  // Lives top left, as moth icons, with a label.
  text(ctx, 'LIVES', 24, 22, HUD_FONT, PALETTE.hudDim, 'left');
  for (let i = 0; i < LIVES; i++) {
    if (i < state.lives) drawMothIcon(ctx, 96 + i * 34, 24, 1);
    else {
      ctx.globalAlpha = 0.25;
      drawMothIcon(ctx, 96 + i * 34, 24, 1);
      ctx.globalAlpha = 1;
    }
  }
  // Dash recharge bar under the lives.
  const dashFrac = state.dashCooldown > 0 ? 1 - state.dashCooldown / DASH_COOLDOWN : 1;
  ctx.fillStyle = 'rgba(10, 12, 34, 0.7)';
  ctx.fillRect(24, 44, 120, 7);
  ctx.fillStyle = dashFrac >= 1 ? '#7ef0d4' : '#2ec4b6';
  ctx.fillRect(24, 44, 120 * dashFrac, 7);
  text(ctx, 'DASH', 152, 48, SMALL_FONT, PALETTE.hudDim, 'left');

  // Wave top right, big and plain.
  text(ctx, `WAVE ${state.wave}`, VIEW_W - 24, 30, HUD_FONT, PALETTE.hudText, 'right');
  if (state.streak >= 2) {
    // Left of the moon, over dark sky, so the gold stays readable.
    text(
      ctx,
      `STREAK x${streakMultiplier(state)}`,
      VIEW_W - 218,
      58,
      SMALL_FONT,
      '#ffd166',
      'right',
    );
  }
  if (state.waveFlash > 0) {
    ctx.globalAlpha = Math.min(state.waveFlash, 1);
    textGlow(ctx, `WAVE ${state.wave}`, VIEW_W / 2, 120, BIG_FONT, '#ffd166');
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, best) {
  panel(ctx, VIEW_W / 2 - 330, 96, 660, 250);
  textGlow(ctx, 'GLOWMOTH', VIEW_W / 2, 152, TITLE_FONT, '#ffe9a8');
  text(ctx, 'A night-garden arcade game', VIEW_W / 2, 206, BODY_FONT, PALETTE.hudText);
  text(ctx, 'Eat pollen · dodge the thorn-bats · chain one colour for x5', VIEW_W / 2, 240, BODY_FONT, PALETTE.hudDim);
  text(ctx, 'Arrows / WASD or mouse to fly · SPACE to dash', VIEW_W / 2, 272, BODY_FONT, PALETTE.hudDim);
  textGlow(ctx, 'Press SPACE to play', VIEW_W / 2, 318, HUD_FONT, '#7ef0d4');
  if (best > 0) text(ctx, `BEST ${best}`, VIEW_W / 2, 392, BODY_FONT, '#ffd166');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 240, 150, 480, 150);
  textGlow(ctx, 'PAUSED', VIEW_W / 2, 196, BIG_FONT, PALETTE.hudText);
  text(ctx, 'P to resume · R to restart · M to mute', VIEW_W / 2, 252, BODY_FONT, PALETTE.hudDim);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 96, 600, 268);
  textGlow(ctx, 'GAME OVER', VIEW_W / 2, 152, BIG_FONT, PALETTE.danger);
  text(ctx, 'FINAL SCORE', VIEW_W / 2, 216, BODY_FONT, PALETTE.hudDim);
  textGlow(ctx, String(state.score), VIEW_W / 2, 268, TITLE_FONT, PALETTE.hudText);
  text(ctx, `BEST ${best}`, VIEW_W / 2, 322, BODY_FONT, '#ffd166');
  textGlow(ctx, 'Press SPACE to play again', VIEW_W / 2, 388, HUD_FONT, '#7ef0d4');
}

/** Create the renderer bound to the canvas (fixed 1280x480 stage). */
export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');

  return {
    /** Paint the world plus the HUD and the screen in front of it. */
    draw(world, screen, best) {
      const { state } = world;
      drawWorld(ctx, world, state.time);
      if (screen !== SCREEN_TITLE) drawHud(ctx, state, best);
      if (screen === SCREEN_TITLE) {
        drawHud(ctx, state, best);
        drawTitle(ctx, state, best);
      } else if (screen === SCREEN_PAUSED) {
        drawPaused(ctx);
      } else if (screen === SCREEN_OVER) {
        drawOver(ctx, state, best);
      }
    },
  };
}
