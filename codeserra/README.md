# CODYSSEY

**Explore. Learn. Build. Master.**

An AI-powered 3D educational universe by ExecuteOrExit (Team 0014), CMRIT CodeRush 2.0. Students learn, practice, teach AI and compete in a living Neo-Japanese campus. The distinctive feature is reverse teaching with independent mastery verification, not just XP or passing tests.

**Status:** First-person campus prototype. Click the world for mouse look. Use WASD or the touch joystick to move, E to interact, V for third person and M for the map. Drag to look on touch or when pointer capture is unavailable. [Controls](docs/CONTROL_SPECIFICATION.md) · [Build status](docs/BUILD_STATUS.md)

## Run the Python learning cycle

Keep the campus preview running and start the learning API from the repository root in a second terminal.

```sh
cd services/api
python -m pip install -r requirements.txt
python -m uvicorn learning.main:app --host 127.0.0.1 --port 8006
```

Talk to Sensei in Knowledge Temple to open the lesson. Talk to Kaito in Innovation Workshop to run the starter code, request a hint and submit a correction. The local API stores progress in SQLite. It evaluates a bounded set of list-lesson operations and does not execute arbitrary Python. Keep it on loopback for this prototype.

The built-in coach works without credentials. Set `OPENAI_API_KEY` and `CODYSSEY_COACH_MODEL` in the API process environment to enable optional selection from approved teaching cards. The provider receives only the curated cards and their question identifier.

## Run the campus preview

Use Node.js 24 or 26 with npm.

```sh
cd apps/web
npm ci
npm run dev
```

Open the URL printed by Vite. The browser requires WebGL 2. To change the default graphics preset, create `.env.local` from [the example](apps/web/.env.example) and set `VITE_DEFAULT_GRAPHICS` to `low`, `balanced` or `high`. Vite exposes `VITE_` values to the browser. Keep credentials outside those variables.

Run the same checks as the [web workflow](.github/workflows/web.yml) from `apps/web/`.

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run build` includes strict TypeScript checking. `npm run preview` serves the production bundle for manual checks. The browser suite starts and stops its own preview. To use an installed Chrome browser, set `PLAYWRIGHT_CHANNEL=chrome` in your shell before running it.

[Campus overview](docs/evidence/stage-2-overview.png) · [South entrance](docs/evidence/stage-2-spawn.png) · [Mobile screenshot](docs/evidence/stage-2-mobile.png)

## Frontend structure

```text
apps/web/
  src/
    app/                 App shell, styles and render boundary
    config/              Public environment defaults
    state/               Zustand camera target and quality state
    ui/hud/              Graphics control
    ui/minimap/          Campus overview and camera target selector
    world/
      scene/             WebGL viewport and renderer lifecycle
      config/            Typed campus, connections and graphics settings
      terrain/           Terrain, river, routes and surface profiles
      districts/         Building, entrance and district definitions
      greybox/           Torii, plaza, roofs and wayfinding forms
      assets/            Asset types, manifest, variants and model loader
      player/            Initial spawn transform
      camera/            Campus inspection framing
      interactions/      Config-driven camera targets
      effects/           Lighting, shadow and fog configuration
  public/assets/         Buildings, characters, vegetation, environment, textures and animations
  tests/                 Vitest unit tests and Playwright browser smoke tests
```

See the [asset pipeline guide](apps/web/ASSETS.md) for file approval, credits and model conventions. The exact installed versions are in [package.json](apps/web/package.json) and [the lockfile](apps/web/package-lock.json).

## Start here

| Document | Purpose |
|---|---|
| [PRD.md](PRD.md) | Product requirements, scope and acceptance criteria |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, modules, data and security boundaries |
| [AGENTS.md](AGENTS.md) | Shared coding-agent instructions |
| [CLAUDE.md](CLAUDE.md) | Claude Code project entry point |
| [SKILLS.md](SKILLS.md) | Required capabilities and reusable workflows |
| [CAMPUS_DESIGN.md](docs/CAMPUS_DESIGN.md) | Theme, world map, dimensions and art direction |
| [ASSET_SOURCES.md](docs/ASSET_SOURCES.md) | 3D models, UI components, licenses and import process |
| [ROADMAP.md](docs/ROADMAP.md) | Incremental delivery gates and team ownership |
| [TEST_PLAN.md](docs/TEST_PLAN.md) | Verification checklist |
| [BUILD_STATUS.md](docs/BUILD_STATUS.md) | Actual progress and open decisions |
| [ASSET_REGISTER.csv](docs/ASSET_REGISTER.csv) | Asset candidates, evidence and gaps |

## Architecture

The foundation uses React, Vite, strict TypeScript, Three.js, React Three Fiber, Drei, Zustand and Lucide. The [architecture document](ARCHITECTURE.md) covers later campus, education and service work. The [roadmap](docs/ROADMAP.md) defines each stage gate.

## Project principles
Asset-first design; coherent world; accessible direct navigation; mobile compatibility; no untrusted code on the API host; no secrets in git; no invented test results or assets. Source pitch: CODYSSEY CodeRush 2.0, slides 1–8 (provided to the team separately).
