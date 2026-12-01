// PRISM DIVE — the world: spawning, movement, catching, chains, waves,
// near misses, shards, lives and game over. No drawing here; render.js
// reads this state. No input handling here; input.js feeds it a state.

import {
  BAND_BOTTOM, BAND_TOP, BASE_POINTS, CATCHER_RADIUS, CATCHER_SPEED,
  CATCHES_PER_WAVE, COLORS, DASH_COOLDOWN, DASH_SPEED, DASH_TIME,
  DEEP_MULTIPLIER, FALL_SPEED_PER_WAVE, FALL_SPEED_START, INVULNERABLE_TIME,
  MAX_CHAIN, NEAR_MISS_BAND, NEAR_MISS_POINTS, ORB_RADIUS, RISK_LINE,
  SHARD_CHANCE_MAX, SHARD_CHANCE_PER_WAVE, SHARD_CHANCE_START,
  SHARD_RADIUS, SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_START, START_LIVES,
  VIEW,
} from './config.js';
import { clamp, dist, mulberry32, randInt, randRange } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  // A fixed starfield, drawn from the same stream so it is stable per seed.
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      r: randRange(rng, 0.6, 2.2),
      tw: randRange(rng, 0, Math.PI * 2),
    });
  }
  return {
    seed,
    rng,
    time: 0,
    over: false,
    overReason: '',
    score: 0,
    lives: START_LIVES,
    wave: 1,
    catches: 0,
    chain: 0,
    bestChain: 0,
    attune: randInt(rng, 0, COLORS.length - 1),
    nearMisses: 0,
    shardsDodged: 0,
    player: {
      x: VIEW.width / 2, y: 560, vx: 0,
      dash: 0, dashCd: 0, dashDir: 1,
      invuln: 0, flash: 0, tilt: 0,
    },
    orbs: [],
    shards: [],
    popups: [],
    particles: [],
    banners: [],
    stars,
    spawnIn: 0.4,
    shake: 0,
    waveAnnounce: 0,
  };
}

function fallSpeed(world) {
  return FALL_SPEED_START + (world.wave - 1) * FALL_SPEED_PER_WAVE;
}

function spawnInterval(world) {
  return Math.max(
    SPAWN_INTERVAL_MIN,
    SPAWN_INTERVAL_START - (world.wave - 1) * 0.05,
  );
}

function shardChance(world) {
  return Math.min(
    SHARD_CHANCE_MAX,
    SHARD_CHANCE_START + (world.wave - 1) * SHARD_CHANCE_PER_WAVE,
  );
}

function addPopup(world, x, y, text, color, big) {
  world.popups.push({ x, y, text, color, big: !!big, life: 1 });
}

function addBanner(world, text, sub, color) {
  world.banners.push({ text, sub: sub || '', color, life: 2.2 });
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = randRange(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      color, r: randRange(world.rng, 2, 5), life: randRange(world.rng, 0.3, 0.7),
    });
  }
}

function spawnFaller(world) {
  const x = randRange(world.rng, 40, VIEW.width - 40);
  const speed = fallSpeed(world) * randRange(world.rng, 0.85, 1.25);
  if (world.rng() < shardChance(world)) {
    world.shards.push({
      x, y: -30, vy: speed * 1.25, vx: randRange(world.rng, -30, 30),
      r: SHARD_RADIUS, rot: randRange(world.rng, 0, Math.PI), spin: randRange(world.rng, -2.4, 2.4),
      scored: false,
    });
  } else {
    world.orbs.push({
      x, y: -30, vy: speed, vx: randRange(world.rng, -24, 24),
      r: ORB_RADIUS, color: randInt(world.rng, 0, COLORS.length - 1),
      phase: randRange(world.rng, 0, Math.PI * 2),
      missed: false, nearCounted: false,
    });
  }
}

function catchOrb(world, orb, audio) {
  const p = world.player;
  const deep = orb.y > RISK_LINE;
  if (orb.color === world.attune) {
    world.chain = Math.min(MAX_CHAIN, world.chain + 1);
  } else {
    // A new colour breaks the chain and becomes the attunement.
    world.attune = orb.color;
    world.chain = 1;
    audio.mismatch();
    addPopup(world, orb.x, orb.y - 26, 'NEW COLOUR', COLORS[orb.color].glow, false);
  }
  world.bestChain = Math.max(world.bestChain, world.chain);
  const mult = world.chain * (deep ? DEEP_MULTIPLIER : 1);
  const pts = BASE_POINTS * mult;
  world.score += pts;
  world.catches += 1;
  const label = deep ? `+${pts} DEEP x${mult}` : `+${pts} x${world.chain}`;
  addPopup(world, orb.x, orb.y - 26, label, COLORS[orb.color].glow, deep);
  burst(world, orb.x, orb.y, COLORS[orb.color].main, deep ? 14 : 8, 220);
  audio.catch(world.chain, deep);
  const wave = 1 + Math.floor(world.catches / CATCHES_PER_WAVE);
  if (wave > world.wave) {
    world.wave = wave;
    world.waveAnnounce = 2.0;
    addBanner(world, `WAVE ${wave}`, 'faster · more shards', '#fde68a');
    audio.wave();
  }
}

function hitShard(world, shard, audio) {
  const p = world.player;
  world.lives -= 1;
  world.chain = 0;
  p.invuln = INVULNERABLE_TIME;
  p.flash = 0.5;
  world.shake = 14;
  burst(world, shard.x, shard.y, '#f43f5e', 26, 340);
  burst(world, p.x, p.y, COLORS[world.attune].main, 12, 260);
  audio.shard();
  if (world.lives <= 0) {
    world.over = true;
    world.overReason = 'SHATTERED BY A VOID SHARD';
    audio.over();
  } else {
    addBanner(world, 'SHARD HIT!', `${world.lives} ${world.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, '#f43f5e');
    audio.hurt();
  }
}

function stepPlayer(world, dt, input) {
  const p = world.player;
  let mx = 0;
  let my = 0;
  if (input.keys.has('left')) mx -= 1;
  if (input.keys.has('right')) mx += 1;
  if (input.keys.has('up')) my -= 1;
  if (input.keys.has('down')) my += 1;

  // Mouse steering: the catcher chases the pointer when it moved lately.
  if (input.mouseActive && mx === 0 && my === 0) {
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    if (Math.abs(dx) > 6) mx = clamp(dx / 60, -1, 1);
    if (Math.abs(dy) > 6) my = clamp(dy / 60, -1, 1);
  }

  if (input.pressed.has('dash') && p.dashCd <= 0 && (mx !== 0 || my !== 0)) {
    p.dash = DASH_TIME;
    p.dashCd = DASH_COOLDOWN;
    p.dashDir = mx !== 0 ? Math.sign(mx) : 1;
  }
  if (p.dash > 0) {
    p.dash -= dt;
    p.x += p.dashDir * DASH_SPEED * dt;
  } else {
    p.x += mx * CATCHER_SPEED * dt;
    p.y += my * CATCHER_SPEED * 0.8 * dt;
  }
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.x = clamp(p.x, 28, VIEW.width - 28);
  p.y = clamp(p.y, BAND_TOP, BAND_BOTTOM);
  p.tilt = clamp(mx * 0.35, -0.35, 0.35);
  p.invuln = Math.max(0, p.invuln - dt);
  p.flash = Math.max(0, p.flash - dt);
}

function stepFallers(world, dt, input, audio) {
  const p = world.player;
  // Orbs.
  for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
    const o = world.orbs[i];
    o.y += o.vy * dt;
    o.x += o.vx * dt + Math.sin(world.time * 2 + o.phase) * 12 * dt;
    o.x = clamp(o.x, 20, VIEW.width - 20);
    const d = dist(o.x, o.y, p.x, p.y);
    if (d < o.r + CATCHER_RADIUS - 4) {
      catchOrb(world, o, audio);
      world.orbs.splice(i, 1);
      continue;
    }
    // Near miss: it slipped past the catcher, close enough to feel.
    if (!o.nearCounted && o.y > p.y + 10 && Math.abs(o.x - p.x) < NEAR_MISS_BAND + o.r) {
      o.nearCounted = true;
      const pts = NEAR_MISS_POINTS * Math.max(1, world.chain);
      world.score += pts;
      world.nearMisses += 1;
      addPopup(world, o.x, p.y - 44, `NEAR MISS +${pts}`, '#e2e8f0', false);
      audio.nearMiss();
    }
    if (o.y > VIEW.height + 30) world.orbs.splice(i, 1);
  }
  // Shards.
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    s.y += s.vy * dt;
    s.x += s.vx * dt;
    s.rot += s.spin * dt;
    s.x = clamp(s.x, 20, VIEW.width - 20);
    if (p.invuln <= 0 && dist(s.x, s.y, p.x, p.y) < s.r + CATCHER_RADIUS - 6) {
      hitShard(world, s, audio);
      world.shards.splice(i, 1);
      if (world.over) return;
      continue;
    }
    if (s.y > VIEW.height + 30) {
      world.shardsDodged += 1;
      world.shards.splice(i, 1);
    }
  }
}

export function stepWorld(world, dt, input, audio, attract) {
  if (world.over) return;
  world.time += dt;
  world.waveAnnounce = Math.max(0, world.waveAnnounce - dt);
  world.shake = Math.max(0, world.shake - dt * 30);

  if (attract) {
    // Attract mode behind the title: fallers drift down, nothing is
    // caught and nothing can hurt the player.
    world.spawnIn -= dt;
    if (world.spawnIn <= 0) {
      spawnFaller(world);
      world.spawnIn = spawnInterval(world) * (0.75 + world.rng() * 0.5);
    }
    for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
      const o = world.orbs[i];
      o.y += o.vy * dt;
      o.x += o.vx * dt + Math.sin(world.time * 2 + o.phase) * 12 * dt;
      if (o.y > VIEW.height + 30) world.orbs.splice(i, 1);
    }
    for (let i = world.shards.length - 1; i >= 0; i -= 1) {
      const s = world.shards[i];
      s.y += s.vy * dt;
      s.x += s.vx * dt;
      if (s.y > VIEW.height + 30) world.shards.splice(i, 1);
    }
    return;
  }

  stepPlayer(world, dt, input);

  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    spawnFaller(world);
    world.spawnIn = spawnInterval(world) * (0.75 + world.rng() * 0.5);
  }
  stepFallers(world, dt, input, audio);

  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const pp = world.popups[i];
    pp.life -= dt * 0.9;
    pp.y -= 34 * dt;
    if (pp.life <= 0) world.popups.splice(i, 1);
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.banners.length - 1; i >= 0; i -= 1) {
    const b = world.banners[i];
    b.life -= dt;
    if (b.life <= 0) world.banners.splice(i, 1);
  }
}
