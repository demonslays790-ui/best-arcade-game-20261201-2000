// PRISM DIVE — entry point. Runs the live game in a browser, or stages
// one deterministic screenshot scene when the page opens with
// ?shot=<name>&seed=N: the scene is played forward by the real rules,
// rendered once, and the page signals window.__shotReady so a screenshot
// tool can capture the frame.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);
let world = createWorld(seed);
let screen = 'title';
let best = null;
try {
  best = window.localStorage.getItem(BEST_KEY);
} catch {
  best = null;
}

function saveBest() {
  const text = `${world.score} pts · wave ${world.wave} · best chain x${world.bestChain}`;
  try {
    window.localStorage.setItem(BEST_KEY, text);
  } catch {
    // Private mode: the game plays on without a saved best.
  }
  best = text;
}

function restart() {
  // Instant restart: a fresh world in place, no reload, no wait.
  world = createWorld((Date.now() % 2147483647) + 1);
  screen = 'play';
  audio.start();
}

if (shot) {
  // Screenshot mode: stage the scene with the real rules, render once.
  try {
    audio.setMuted(true);
    const staged = stageShot(shot, world, audio);
    screen = staged.screen;
    render(ctx, world, screen, best);
    window.__shotReady = true;
  } catch (err) {
    window.__shotError = String(err?.message || err);
    console.error(err);
  }
} else {
  let last = performance.now();
  let acc = 0;
  let endCounted = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    audio.setMuted(input.muted);

    if (screen === 'title') {
      // The title hangs over a fresh, gently falling world.
      if (input.pressed.has('start') || input.clicked) {
        audio.unlock();
        screen = 'play';
        audio.start();
        input.clicked = false;
      } else {
        // Idle attract mode: let orbs drift down behind the title.
        acc += dt;
        while (acc >= STEP) {
          acc -= STEP;
          stepWorld(world, STEP, input, audio, true);
        }
      }
      render(ctx, world, 'title', best);
      input.pressed.clear();
      input.clicked = false;
      return;
    }

    if (input.paused && screen === 'play') screen = 'pause';
    else if (!input.paused && screen === 'pause') screen = 'play';

    if (screen === 'play' && !input.paused) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        stepWorld(world, STEP, input, audio);
        input.pressed.clear();
        input.clicked = false;
        if (world.over) { screen = 'over'; break; }
      }
      if (world.over && !endCounted) {
        endCounted = true;
        saveBest();
      }
    }
    if (screen === 'over') {
      if (input.pressed.has('start') || input.pressed.has('restart')) {
        endCounted = false;
        restart();
        input.pressed.clear();
        input.clicked = false;
        render(ctx, world, screen, best);
        return;
      }
      input.pressed.clear();
      input.clicked = false;
    }
    if (screen === 'play' || screen === 'pause') {
      input.pressed.clear();
      input.clicked = false;
    }
    render(ctx, world, screen, best);
  }
  requestAnimationFrame(frame);
}
