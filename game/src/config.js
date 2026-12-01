// PRISM DIVE — tuning and constants. One place for every number the
// rules use, so a balance change is a one-line edit here.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'prism-dive-best';

// The four light colours an orb can be. The catcher is attuned to one of
// them at a time; catching the attuned colour grows the chain.
export const COLORS = [
  { name: 'CYAN', main: '#22d3ee', glow: '#67e8f9', dark: '#0e7490' },
  { name: 'MAGENTA', main: '#f472b6', glow: '#f9a8d4', dark: '#be185d' },
  { name: 'AMBER', main: '#fbbf24', glow: '#fde68a', dark: '#b45309' },
  { name: 'LIME', main: '#a3e635', glow: '#d9f99d', dark: '#4d7c0f' },
];
export const SHARD_COLOR = '#f43f5e';

// The catch band: the catcher lives between these y values. Catches below
// RISK_LINE pay double — the deep zone is where the points are, and where
// the shards fall fastest.
export const BAND_TOP = 500;
export const BAND_BOTTOM = 668;
export const RISK_LINE = 606;
export const CATCHER_START_Y = 560;

// Scoring.
export const BASE_POINTS = 10;
export const DEEP_MULTIPLIER = 2;
export const NEAR_MISS_POINTS = 5;
export const MAX_CHAIN = 12;
export const START_LIVES = 3;

// Waves: every CATCHES_PER_WAVE catches the wave rises — faster falls,
// denser spawns, more shards.
export const CATCHES_PER_WAVE = 18;
export const SPAWN_INTERVAL_START = 0.85;
export const SPAWN_INTERVAL_MIN = 0.34;
export const FALL_SPEED_START = 150;
export const FALL_SPEED_PER_WAVE = 22;
export const SHARD_CHANCE_START = 0.10;
export const SHARD_CHANCE_PER_WAVE = 0.035;
export const SHARD_CHANCE_MAX = 0.34;

// Movement and feel.
export const CATCHER_SPEED = 560;
export const CATCHER_RADIUS = 30;
export const ORB_RADIUS = 16;
export const SHARD_RADIUS = 15;
export const DASH_SPEED = 1150;
export const DASH_TIME = 0.16;
export const DASH_COOLDOWN = 1.4;
export const INVULNERABLE_TIME = 1.4;
export const NEAR_MISS_BAND = 78;
