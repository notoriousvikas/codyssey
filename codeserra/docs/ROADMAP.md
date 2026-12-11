# Roadmap and gates
All stages planned. Four parallel roles: A world/art; B gameplay/UI; C AI pedagogy; D backend/runner. Coordinate contracts before parallel work; assign individuals separately.

| Stage | Scope | Gate |
|---|---|---|
| 0 Audit | inspect repo and models; licenses; style and scale report | team approves plan; no app coding |
| 1 Foundation | app scaffold, dependency lock, config, loading/error states | typecheck/build pass |
| 2 Blockout | terrain, paths, river, bridges, four landmark placeholders | scale and map approved with screenshots |
| 3 Gameplay | movement, camera, collisions, mobile input, entrances | all routes traversable, no stuck/fall issues |
| 4 Art | approved models, gardens, lighting, atmosphere | visual coherence and measured performance |
| 5 UI/interactions | HUD, minimap, dialogue, direct navigation, transitions | keyboard/touch and return position work |
| 6 Learning | one lesson, lab, safe runner, policy-controlled hints | actual tests and hint boundary verified |
| 6.5 Immersive gameplay | first-person camera, fixed-step walking physics, touch look and aimed interactions | eye-level gameplay and learning regression evidence approved |
| 7 Teach/mastery | rubric, unseen assessment, leaderboard, persisted progress | full demo cycle passes |
| 8 Polish | core/lantern progression, accessibility, mobile QA, demo | test evidence and known limitations recorded |

Keep changes narrow. If time runs short, prioritize complete one-topic journey over decorative effects, extra interiors or multiplayer. End each stage with BUILD_STATUS update and actual checks; do not claim deployment until verified.
