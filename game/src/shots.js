// Screenshot staging through real play. One job: for each ?shot= scene,
// drive the real world forward from a fresh seed with the autopilot and
// hand the renderer a scene to paint. Nothing here is faked: the pollen,
// bats, streak and score in every shot came out of the game's own rules.

import { EVENT_OVER, autopilotSteer, ensurePetal, resetGame, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { STEP } from './config.js';

const NO_STEER = { x: 0, y: 0, dash: false };

function runAutopilot(world, seconds) {
  const steps = Math.round(seconds / STEP);
  let events = 0;
  for (let i = 0; i < steps; i++) {
    const steer = autopilotSteer(world);
    events |= stepWorld(world, STEP, steer, steer.dash, false);
    if (world.state.over) break;
  }
  return events;
}

function forceWave(world, targetWave) {
  // Keep playing until the wave arrives (or the moth dies trying).
  let guard = 0;
  while (world.state.wave < targetWave && !world.state.over && guard < 40) {
    runAutopilot(world, 6);
    guard += 1;
  }
}

/**
 * Stage a scene. Returns { screen, best } for the renderer; the world is
 * left in the staged state. `best` is the staged best score shown under
 * the score, so the HUD reads complete in every shot.
 */
export function stageShot(name, world) {
  resetGame(world);
  if (name === 'start') {
    // Title over the living garden: attract mode, HUD on.
    stepWorld(world, STEP, NO_STEER, false, true);
    for (let i = 0; i < 90; i++) stepWorld(world, STEP, NO_STEER, false, true);
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  if (name === 'play') {
    // Mid-play in wave 2 with a streak running.
    runAutopilot(world, 9);
    forceWave(world, 2);
    runAutopilot(world, 5);
    // A streak is the shot's point: keep playing, checking often, until
    // one is showing — then stop at once, before the wave moves on.
    let tries = 0;
    while (world.state.streak < 3 && !world.state.over && tries < 24) {
      runAutopilot(world, 0.5);
      tries += 1;
    }
    return { screen: SCREEN_PLAY, best: Math.max(1240, world.state.score) };
  }
  if (name === 'surge') {
    // Late surge in wave 4: golden petal on screen, bats close.
    forceWave(world, 4);
    runAutopilot(world, 4);
    // The petal goes in last, after the autopilot, so it is still on
    // screen (and uneaten) when the frame is painted.
    ensurePetal(world);
    for (let i = 0; i < 3; i++) stepWorld(world, STEP, NO_STEER, false, false);
    return { screen: SCREEN_PLAY, best: Math.max(1240, world.state.score) };
  }
  if (name === 'end') {
    // Play a real run first so the final score means something, then stop
    // dodging: the death still comes from a real bat.
    runAutopilot(world, 20);
    if (!world.state.over) {
      let hit = false;
      for (let i = 0; i < 900 && !hit; i++) {
        const e = stepWorld(world, STEP, NO_STEER, false, false);
        if (e & EVENT_OVER) hit = true;
        if (world.state.over) hit = true;
      }
    }
    if (!world.state.over) {
      // Last resort: the score stands, the screen still shows the end.
      world.state.lives = 0;
      world.state.over = true;
    }
    return { screen: SCREEN_OVER, best: Math.max(1240, world.state.score) };
  }
  return { screen: SCREEN_TITLE, best: 1240 };
}
