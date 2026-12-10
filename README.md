# Karna: Resurgence

Browser-based open-world prototype. Daytime is investigation and hacking; nighttime is Asura combat.
Vertical slice for Chapter I.

## Run locally

Requires Node 18+.

```bash
npm install
npm run dev
```

Open http://localhost:5173

You must serve over HTTP — `file://` breaks ES modules.

## Deploy to Render

1. Push this repo to GitHub.
2. Render dashboard → **New → Blueprint** → pick the repo.
3. `render.yaml` is detected; accept it.
4. Deploy. Static site, no build step, free tier works.

Or manually: **New → Static Site**, leave build command empty, publish directory `.`.

## Deploy to GitHub Pages

Settings → Pages → Source: `main` / root. Note Pages adds latency on first load.

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | WASD | D-pad |
| Look | drag mouse | drag screen |
| Attack | click | HIT |
| Spear | right-click | — |
| Kavacha | Q | Q |
| Interact | E | E |
| Jump | Space | — |
| Flip day/night | T | — |

## Architecture

- `src/state.js` — single shared game object
- `src/config.js` — all tuning in one place
- `src/world.js` — city generation, lighting, collision
- `src/player.js` — controller and camera
- `src/enemies.js` — spawning and AI
- `src/combat.js` — damage, weapons, death
- `src/ui.js` — HUD, minimap, toasts
- `src/main.js` — wiring and loop

## Known limits

- Collision is AABB only, no slopes or stairs
- No asset loading pipeline yet — all geometry is procedural
- Single flat district, no streaming
