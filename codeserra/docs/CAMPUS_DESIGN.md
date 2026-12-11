# Neo-Japanese Knowledge Campus
Proposed direction: stylized low-poly, traditional Japanese architecture with subtle futuristic learning technology. Adapt to real model art style. No copied game locations/assets. Warm afternoon sun, natural materials, atmospheric depth; avoid cyberpunk overload, identical boxes, flat random scatter and oversized floating cards.

## Blueprint (provisional)
```text
                 NORTH / distant mountains
   Knowledge Temple        Innovation Workshop
           |                      |
      bridge A ~~~ river ~~~ bridge B
             \                  /
               Knowledge Plaza
             /         |        \
       Mentor Dojo     |      Battle Arena
                       |
                 Torii / Spawn
                     SOUTH
```
Ground plane ~120 × 120 units, X east, Z south. Candidate positions (X,Z): spawn (0,52), gate (0,43), plaza (0,0), Learn (-32,-32), Practice (32,-32), Teach (-32,26), Compete (32,26). River near Z=-18; path crossings at X≈±20. Use actual bounds to refine; path width ~3–5 units, plaza radius ~9–12, landmark footprints ~12–20. Assume 1 unit ~1m only after model normalization; verify clearance, bridge slope and camera. Entrances face accessible paths. Provide perimeter scenery and expansion land, not mandatory long walks. Make all routes passable and discoverable.

## Stage 2 placement for review

The 120 × 120 footprint, south axis and four-district route pattern are preserved. Scale remains provisional at about one unit per metre.

| Landmark | Blueprint (X, Z) | Greybox (X, Z) | Placement rationale |
|---|---|---|---|
| Player spawn | (0, 52) | (0, 52) | Faces through the Torii along the main path |
| Torii | (0, 43) | (0, 43) | Frames the plaza and the temple approach |
| Knowledge Plaza | (0, 0) | (0, 0) | 10-unit radius with circulation around a 3.24-unit Core base |
| Knowledge Temple | (-32, -32) | (-33, -38) | Leaves room for the raised approach on the north bank |
| Innovation Workshop | (32, -32) | (34, -36) | Offsets the northern roofline and aligns its court to the east bridge |
| Mentor Dojo | (-32, 26) | (-33, 23) | Turns the porch towards the plaza and makes room for a garden |
| Battle Arena | (32, 26) | (34, 29) | Staggers the south-east silhouette and opens toward the approach |
| West bridge | (-20, ~-18) | (-20, -18.78) | Matches the middle of the river at the crossing |
| East bridge | (20, ~-18) | (21, -17.29) | Offsets the crossing and aligns the workshop approach |

Main paths are 4–4.8 units wide. Two 3-unit garden paths provide alternate walks between the entrance and plaza. The bridge module has an 18.4-unit length and a 4.4-unit deck width. Straight end approaches align the path edges to the ramp. The 0.36-unit rise over each 4.6-unit run is a 7.8% grade. The temple approach rises 0.44 units over 5.6 units, or 7.9%. Courtyard arrivals and the exterior transition anchor use the configured building orientation and footprint.

The plaza is the route junction. Pedestrian circulation goes around the Core pedestal on the stone platform. A low northern rise and faceted ridgeline frame the campus, with open reserves near the east and west edges. The render mesh shows the river cut. Stage 3 can derive collision from the terrain profile, bridge deck profiles, entrance ramps and landmark envelopes.

[Campus overview](evidence/stage-2-overview.png) · [South entry](evidence/stage-2-spawn.png) · [Mobile overview](evidence/stage-2-mobile-map.png)

## Landmarks
- Spawn: vermilion Torii, stone path, lanterns, guide NPC and clear view toward plaza.
- Plaza: circular sandstone gathering space, floating Knowledge Core, subtle rings, gardens and signposts; core has state-driven illumination.
- Learn: pagoda/temple, layered roof, warm gold knowledge emblem, lesson entrance.
- Practice: timber workshop, teal technical props, holographic terminal and lab entrance.
- Teach: distinct peaceful wooden dojo, Zen garden, purple accent, AI student placement; main USP deserves strong visual prominence.
- Compete: open circular/octagonal arena, banners, seating, amber accents and leaderboard; no actual combat.

## Palette
Vermilion #B74438; Sakura #E8A9BD; Bamboo #52765A; Sandstone #D8C5A4; Timber #543E32; Knowledge cyan #67D9D4; Mentor purple #9274BA; Gold #D9AC59. Preserve material consistency; accent colors never sole indicator of meaning.

## Camera and interaction
Default exploration places the perspective camera at eye height. Use mouse or touch free look, camera-relative WASD or arrows, E or tap for interaction, M for the map, and V for optional third person. Overhead views support map inspection. Pause movement and release pointer capture in dialogs. Preserve direct district selection and reduced motion. [Camera](CAMERA_SYSTEM.md) · [Controls](CONTROL_SPECIFICATION.md)

## Progression

The interactive preview starts with an avatar at the south gate. Manual input interrupts the walk-in, and reduced motion skips it. The temple, workshop and dojo have distinct room layouts within a shared shell. Battle Arena uses a separate open-air interaction space. The Journey of Knowledge tracks seven visits and conversations locally.
Unexplored, available, in-progress, completed, mastered. Campus responds to server-verified progression with core energy and district lanterns. Do not lock basic navigation behind achievements. Mock progression is visibly marked and separate from real state.
