// The screenshot scenes behind ?shot=start|play|combo|end. Each one plays
// the real rules forward from a fresh seeded world with a scripted pilot
// (steer the prism to the attuned-colour orbs, dive low for deep catches,
// dodge the shards — or, for the end scene, fly straight into them), so
// every frame is what a short game really looks like and the same seed
// always gives the same frame. No state is faked: every count on screen
// was earned by play.

import { BAND_BOTTOM, BAND_TOP, RISK_LINE, STEP } from './config.js';
import { clamp, dist } from './random.js';
import { stepWorld } from './world.js';
import { createVirtualInput } from './input.js';

const SAMPLE = STEP;

/** Steer the catcher toward (x, y) with the keys; returns true on arrival. */
function steerTo(input, world, x, y, arrive = 14) {
  const p = world.player;
  const dx = x - p.x;
  const dy = y - p.y;
  input.keys.clear();
  if (Math.abs(dx) > arrive) input.keys.add(dx > 0 ? 'right' : 'left');
  if (Math.abs(dy) > arrive) input.keys.add(dy > 0 ? 'down' : 'up');
  if (Math.abs(dx) > 240 && p.dashCd <= 0) input.pressed.add('dash');
  return Math.abs(dx) <= arrive && Math.abs(dy) <= arrive;
}

/** A shard is about to hit the catcher: step sideways away from it. */
function shardThreat(world) {
  const p = world.player;
  for (const s of world.shards) {
    if (s.y > p.y - 170 && s.y < p.y + 40 && Math.abs(s.x - p.x) < 90) return s;
  }
  return null;
}

function nearest(list, x, y, pred) {
  let best = null;
  let bestD = Infinity;
  for (const e of list) {
    if (pred && !pred(e)) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

function stepOnce(world, input, audio) {
  stepWorld(world, SAMPLE, input, audio);
  input.pressed.clear();
  input.clicked = false;
}

/** A non-matching orb is about to be caught by accident: step away. */
function wrongOrbThreat(world) {
  const p = world.player;
  for (const o of world.orbs) {
    if (o.color === world.attune) continue;
    if (o.y > p.y - 130 && o.y < p.y + 50 && Math.abs(o.x - p.x) < 64) return o;
  }
  return null;
}

/**
 * One pilot step: dodge any incoming shard, sidestep any wrong-colour orb
 * that would break the chain, otherwise chase the nearest orb of the
 * attuned colour. `low` hunts deep catches: the catcher only dives below
 * the risk line once its target is nearly there, so it does not sit in the
 * deep zone collecting wrong colours. Returns the orb being chased, if any.
 */
function pilotStep(world, input, low) {
  const p = world.player;
  const threat = shardThreat(world);
  if (threat) {
    // Sidestep away from the shard's x.
    input.keys.clear();
    input.keys.add(threat.x >= p.x ? 'left' : 'right');
    if (p.dashCd <= 0) input.pressed.add('dash');
    return null;
  }
  const wrong = wrongOrbThreat(world);
  if (wrong) {
    input.keys.clear();
    input.keys.add(wrong.x >= p.x ? 'left' : 'right');
    return null;
  }
  const target = nearest(world.orbs, p.x, p.y, (o) => o.color === world.attune && o.y < p.y + 30);
  if (!target) {
    // Nothing to chase: hold position, low if we are hunting deep catches.
    steerTo(input, world, p.x, low ? BAND_BOTTOM - 8 : 560, 8);
    return null;
  }
  if (low && target.y < 470) {
    // Track it from mid-band until it is nearly at the deep zone.
    steerTo(input, world, target.x, 560, 12);
    return target;
  }
  const ty = low ? Math.max(target.y, RISK_LINE + 24) : target.y;
  steerTo(input, world, target.x, ty, 12);
  return target;
}

/** Run the pilot for up to `seconds`, stopping early when `done` says so. */
function runPilot(world, input, audio, seconds, done, low) {
  const n = Math.round(seconds / SAMPLE);
  for (let i = 0; i < n; i += 1) {
    pilotStep(world, input, low);
    stepOnce(world, input, audio);
    if (world.over) break;
    if (done && done(world)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: start (title over a live world), play (mid-game, chain going),
 * combo (high chain, deep catch just landed), end (game over, final score).
 */
export function stageShot(name, world, audio) {
  const input = createVirtualInput();
  world.popups.length = 0;
  world.banners.length = 0;

  if (name === 'start') {
    // Let a few orbs fall so the title hangs over a live, moving world.
    runPilot(world, input, audio, 3.5, null, false);
    world.popups.length = 0;
    return { screen: 'title', input };
  }

  if (name === 'play') {
    runPilot(world, input, audio, 22, (w) => w.catches >= 9 && w.chain >= 3, false);
    return { screen: 'play', input };
  }

  if (name === 'combo') {
    // Hunt deep: park low and chain the attuned colour until the chain is
    // high and a deep catch just landed (its popup is still on screen).
    runPilot(world, input, audio, 150, (w) => {
      if (w.chain < 8) return false;
      return w.popups.some((pp) => pp.text.includes('DEEP'));
    }, true);
    return { screen: 'play', input };
  }

  // end: earn a score first, then fly into the shards until the dive ends.
  runPilot(world, input, audio, 25, (w) => w.catches >= 6, false);
  let guard = 0;
  while (!world.over && guard < 60 * 150) {
    guard += 1;
    const p = world.player;
    if (p.invuln > 0) {
      // Freshly hit: drift clear while the invulnerability runs out.
      input.keys.clear();
      input.keys.add('left');
      stepOnce(world, input, audio);
      continue;
    }
    const s = nearest(world.shards, p.x, p.y);
    if (!s) {
      input.keys.clear();
      stepOnce(world, input, audio);
      continue;
    }
    steerTo(input, world, s.x, s.y, 6);
    stepOnce(world, input, audio);
  }
  world.shake = 0;
  world.popups.length = 0;
  world.banners.length = 0;
  return { screen: world.over ? 'over' : 'play', input };
}
