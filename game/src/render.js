// PRISM DIVE — every pixel on screen: the deep-sea backdrop, the risk
// line, orbs, shards, the prism catcher, particles, popups and the HUD.
// The HUD is drawn on every gameplay frame: score at the top centre,
// lives in the top-left corner, wave in the top-right.

import {
  BAND_TOP, BAND_BOTTOM, COLORS, RISK_LINE, SHARD_COLOR, VIEW,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0b1026');
  g.addColorStop(0.55, '#101736');
  g.addColorStop(1, '#1b0f2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Twinkling stars.
  for (const s of world.stars) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#c7d2fe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The deep zone below the risk line glows faintly: points live down there.
  const deep = ctx.createLinearGradient(0, RISK_LINE, 0, VIEW.height);
  deep.addColorStop(0, 'rgba(251,191,36,0.00)');
  deep.addColorStop(1, 'rgba(251,191,36,0.10)');
  ctx.fillStyle = deep;
  ctx.fillRect(0, RISK_LINE, VIEW.width, VIEW.height - RISK_LINE);

  // Risk line: dashed amber, labelled.
  ctx.save();
  ctx.strokeStyle = 'rgba(251,191,36,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, RISK_LINE);
  ctx.lineTo(VIEW.width, RISK_LINE);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(253,230,138,0.9)';
  ctx.textAlign = 'left';
  ctx.fillText('— DEEP ZONE · CATCH BELOW FOR x2 —', 16, RISK_LINE - 10);
  ctx.restore();

  // Catch-band hint.
  ctx.strokeStyle = 'rgba(148,163,184,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, BAND_TOP);
  ctx.lineTo(VIEW.width, BAND_TOP);
  ctx.stroke();
}

function drawOrb(ctx, o, time) {
  const c = COLORS[o.color];
  const pulse = 1 + 0.12 * Math.sin(time * 5 + o.phase);
  ctx.save();
  ctx.shadowColor = c.main;
  ctx.shadowBlur = 18;
  const r = o.r * pulse;
  const g = ctx.createRadialGradient(o.x - r * 0.3, o.y - r * 0.3, r * 0.1, o.x, o.y, r);
  g.addColorStop(0, c.glow);
  g.addColorStop(0.55, c.main);
  g.addColorStop(1, c.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(o.x - r * 0.35, o.y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.shadowColor = SHARD_COLOR;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#0f0f0f';
  ctx.strokeStyle = SHARD_COLOR;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const spikes = 8;
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? s.r + 7 : s.r - 3;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = SHARD_COLOR;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const c = COLORS[world.attune];
  if (p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) return; // blink
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  // Dash cooldown ring.
  if (p.dashCd > 0) {
    ctx.strokeStyle = 'rgba(226,232,240,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + (1 - p.dashCd / 1.4) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowColor = c.main;
  ctx.shadowBlur = 26;
  // The prism: a diamond with a bright core.
  const g = ctx.createLinearGradient(0, -30, 0, 30);
  g.addColorStop(0, c.glow);
  g.addColorStop(0.5, c.main);
  g.addColorStop(1, c.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 32);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Attunement label under the prism.
  ctx.save();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = c.glow;
  ctx.fillText(`MATCH ${c.name}`, p.x, p.y + 52);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.6);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.4));
    ctx.font = pp.big ? '800 26px system-ui, sans-serif' : '700 17px system-ui, sans-serif';
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);

  // Lives — top-left corner, hearts.
  ctx.save();
  ctx.font = '28px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.lives ? '#fb7185' : 'rgba(148,163,184,0.35)';
    ctx.fillText('♥', 22 + i * 34, 33);
  }
  ctx.restore();

  // Score — top centre, biggest text on the screen.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('SCORE', VIEW.width / 2, 16);
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 42);
  ctx.restore();

  // Wave — top-right corner.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('WAVE', VIEW.width - 24, 16);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(String(world.wave), VIEW.width - 24, 42);
  ctx.restore();

  // Chain meter under the score.
  if (world.chain >= 2) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillStyle = COLORS[world.attune].glow;
    ctx.fillText(`CHAIN x${world.chain}`, VIEW.width / 2, 84);
    ctx.fillStyle = 'rgba(148,163,184,0.5)';
    ctx.fillRect(VIEW.width / 2 - 60, 94, 120, 5);
    ctx.fillStyle = COLORS[world.attune].main;
    ctx.fillRect(VIEW.width / 2 - 60, 94, 120 * (world.chain / 12), 5);
    ctx.restore();
  }

  // Banners (wave up, shard hit).
  ctx.save();
  ctx.textAlign = 'center';
  let by = 150;
  for (const b of world.banners) {
    ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, VIEW.width / 2, by);
    if (b.sub) {
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(b.sub, VIEW.width / 2, by + 26);
    }
    by += 70;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawColourKey(ctx, world) {
  // Bottom-left: the four colours, active one raised — the rule at a glance.
  ctx.save();
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(226,232,240,0.75)';
  ctx.fillText('CATCH THE GLOWING COLOUR', 16, VIEW.height - 52);
  for (let i = 0; i < COLORS.length; i += 1) {
    const x = 22 + i * 30;
    const y = VIEW.height - 30;
    const active = i === world.attune;
    ctx.shadowColor = COLORS[i].main;
    ctx.shadowBlur = active ? 14 : 0;
    ctx.fillStyle = COLORS[i].main;
    ctx.beginPath();
    ctx.arc(x, y - (active ? 6 : 0), active ? 11 : 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(title, VIEW.width / 2, 220);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 290 + i * 34);
  });
  ctx.restore();
}

export function render(ctx, world, screen, best) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const o of world.orbs) drawOrb(ctx, o, world.time);
  for (const s of world.shards) drawShard(ctx, s);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  if (screen === 'play' || screen === 'pause') {
    drawHud(ctx, world);
    drawColourKey(ctx, world);
  }

  if (screen === 'title') {
    drawHud(ctx, world);
    overlay(ctx, 'PRISM DIVE', [
      'Catch falling light. Chain ONE colour to multiply your score.',
      'Catch below the gold line for DOUBLE points. Dodge the black shards.',
      'Near misses pay too — skim an orb to bank bonus points.',
      '',
      '← → or mouse to move · ↑ ↓ to dive · SPACE to dash',
      '3 lives · waves get faster · chain up to x12',
      '',
      'ENTER or CLICK to dive in',
    ], '#22d3ee');
    if (best) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`BEST: ${best}`, VIEW.width / 2, 560);
      ctx.restore();
    }
  } else if (screen === 'pause') {
    overlay(ctx, 'PAUSED', ['Press P to keep diving'], '#fde68a');
  } else if (screen === 'over') {
    drawHud(ctx, world);
    overlay(ctx, 'GAME OVER', [
      world.overReason || 'THE DIVE ENDS',
      '',
      `FINAL SCORE  ${world.score}`,
      `WAVE REACHED  ${world.wave}   ·   BEST CHAIN  x${world.bestChain}`,
      `ORBS CAUGHT  ${world.catches}   ·   NEAR MISSES  ${world.nearMisses}`,
      best ? `BEST  ${best}` : '',
      '',
      'Press R or ENTER to dive again — instantly',
    ], '#fb7185');
  }
  // Red flash on a shard hit.
  if (world.player.flash > 0) {
    ctx.fillStyle = `rgba(244,63,94,${world.player.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
}
