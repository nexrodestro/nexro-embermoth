// Keyboard, mouse steering, dash, pause and mute keys. One job: turn raw
// browser events into the steering vector and the one-shot actions the loop
// consumes. Nothing here knows the game's rules.

import { KEYS, VIEW_H, VIEW_W } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

/** Create input bound to the canvas. */
export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let dashQueued = false;
  let mouse = null; // {x, y} in canvas coordinates, or null when idle.
  let mouseAge = 0;

  function canvasPoint(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * VIEW_W,
      y: ((clientY - r.top) / r.height) * VIEW_H,
    };
  }

  function onKeyDown(e) {
    if (KEYS.confirm.includes(e.code) && !e.repeat) actions |= ACTION_CONFIRM;
    if (KEYS.pause.includes(e.code) && !e.repeat) actions |= ACTION_PAUSE;
    if (KEYS.mute.includes(e.code) && !e.repeat) actions |= ACTION_MUTE;
    if (KEYS.restart.includes(e.code) && !e.repeat) actions |= ACTION_RESTART;
    if (KEYS.dash.includes(e.code) && !e.repeat) dashQueued = true;
    if (
      KEYS.up.includes(e.code) ||
      KEYS.down.includes(e.code) ||
      KEYS.left.includes(e.code) ||
      KEYS.right.includes(e.code) ||
      KEYS.dash.includes(e.code)
    ) {
      keys.add(e.code);
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    mouse = canvasPoint(e.clientX, e.clientY);
    mouseAge = 0;
  }

  function onPointerDown(e) {
    mouse = canvasPoint(e.clientX, e.clientY);
    mouseAge = 0;
    actions |= ACTION_CONFIRM;
  }

  function onBlur() {
    keys.clear();
    mouse = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  function keyHeld(list) {
    return list.some((code) => keys.has(code));
  }

  return {
    /**
     * Steering for this frame, from the moth's position: arrow keys / WASD
     * win while held; otherwise the moth steers toward the pointer, if the
     * pointer moved recently. Returns {x, y} in [-1, 1].
     */
    steer(mothX, mothY) {
      let x = 0;
      let y = 0;
      if (keyHeld(KEYS.left)) x -= 1;
      if (keyHeld(KEYS.right)) x += 1;
      if (keyHeld(KEYS.up)) y -= 1;
      if (keyHeld(KEYS.down)) y += 1;
      if (x !== 0 || y !== 0) {
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len };
      }
      if (mouse) {
        mouseAge += 1;
        const dx = mouse.x - mothX;
        const dy = mouse.y - mothY;
        const d = Math.hypot(dx, dy);
        if (d > 14 && mouseAge < 600) {
          const pull = Math.min(1, d / 90);
          return { x: (dx / d) * pull, y: (dy / d) * pull };
        }
      }
      return { x: 0, y: 0 };
    },
    /** True once per Space press, then consumed. */
    takeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },
    /** One-shot actions queued since the last take, then consumed. */
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
  };
}
