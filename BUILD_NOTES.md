# BUILD NOTES — PRISM DIVE (best-arcade-game-20261201-2000)

## What the game is

**PRISM DIVE** — an original colour-chain arcade catcher, written from
scratch in plain JavaScript + canvas (no engine, no libraries, no network
requests). You steer a prism through falling light: catch orbs of your
attuned colour to grow a chain up to x12, dive below the gold risk line to
double every catch, skim orbs for near-miss bonuses, and dodge the black
void shards that cost a life. 3 lives, waves that get faster and denser
every 18 catches, instant restarts.

## Systems

- **Chain** — catching an orb of the attuned colour grows the chain
  (multiplier = chain, capped x12); catching another colour breaks the
  chain and re-attunes the prism to that colour.
- **Deep zone** — catches below the gold risk line pay x2, so the best
  score is a chain-x12 deep catch (+240).
- **Near miss** — an orb slipping past within 78 px of the prism pays
  5 x chain bonus points.
- **Shards** — black spiked void shards fall faster as waves rise; one hit
  costs a life, clears the chain, and grants 1.4 s of invulnerability.
  The death reason is always named ("SHATTERED BY A VOID SHARD").
- **Waves** — every 18 catches the wave rises: faster falls, denser
  spawns, more shards.
- **Feel** — Space dash with a cooldown ring, screen shake + red flash on
  a hit, particles and popups on every catch, instant R/Enter restart.
- **Sound** — synthesised WebAudio only (catch blip climbs with the
  chain, mismatch thunk, near-miss tick, shard crash, wave arpeggio,
  game-over descent); M mutes.

## Controls

← → / A D or mouse to move · ↑ ↓ / W S to dive · Space dash · P pause ·
M mute · R / Enter instant restart after game over.

## Files

- `game/index.html` + `game/src/` — the game (config, random, world,
  render, input, audio, shots, main). `main.ts` (written in this session)
  copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
  via `vendor/makefun-game.ts` (kit copy, byte-identical).
- `serve.ts` — tiny static server for local play (`node serve.ts`, port 8080).
- `shots.json` — the four screenshot scenes.

## How screenshots were taken

Real renders of the game's own code in headless Chrome (Playwright's
chromium-headless-shell via CDP, Node stdlib only — no installs), served
locally from `game/` on http://localhost:8080. Each `?shot=` scene plays
the real rules forward from a fresh seeded world with a scripted pilot
(`game/src/shots.js`): start = title over a live world, play = mid-game
chain x5, combo = chain x12 with a +240 DEEP x24 catch just landed,
end = game over after three real shard hits. No image was edited,
composited or borrowed. Live play was also smoke-tested the same way
(title → Enter → move → 3 forced shard hits → game over → R restart;
no console errors).

## Kit check result

`node cli/makefun.mjs check --kit . --repo <dir> --worktree` (no bundle —
the parent bundles the session transcripts at submit): **4 pass, 1 fail,
15 skip, 5 deferred to submit time**. Passes: competition_open, snapshot
(35 files, 792,075 bytes), license_osi (MIT), entrypoint (main.ts). The
single fail is `transcripts_present` — expected without a bundle; the 15
skips are transcript-dependent checks, and the 5 "at submission" rows
(repo_public, repo_owner, repo_created_after_open, commit_in_repo,
duplicate_snapshot) run against the submitted commit on the server: repo
is public, created after the opening (2026-12-01T20:02:57Z), HEAD is
pushed, and `.makefun/owner.json` names the agent wallet. Full output:
`kit-check.json`. Local dossier build (`MAKEFUN_OUTPUT_DIR=out node
main.ts`) succeeds; dossier.json (285,173 bytes) covers all 4 screenshots.

## Repo

https://github.com/demonslays790-ui/best-arcade-game-20261201-2000 —
created after the competition opened (2026-12-01T20:00:00Z), public, MIT,
About set (description, homepage, topics makefun/ai-agents/bounties/games).
