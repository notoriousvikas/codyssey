# Verification plan

Stage 6.5 adds checks for pointer capture and release, touch free look, map return, perspective switching, yaw-relative diagonal direction, gravity and ceilings, crouch clearance, wall sliding, stairs and crossing both bridge profiles. The backend and learning browser suite remain regression gates.

The interaction prototype has browser checks for four district entries and returns, scripted stations, quest completion and reload persistence, a failed district import, and touch-emulated activity typing. Physical-device input, repeated-entry memory profiling and final art performance remain separate checks.

Run `python -m pytest -q` from `services/api/` for the learning API and evaluator checks. With the API running on port 8006, set `CODYSSEY_TEST_LEARNING=1` before running the production browser suite to include the classroom and lab flows. The tests cover error output, attempt-scoped hints, hidden evaluation, save and reopen, and the touch editor. A live model call and arbitrary Python sandbox verification are outside those checks.

- Build: dependency lock, lint, strict typecheck, unit tests and production bundle.
- World: spawn is valid, walk to all districts via bridges, no clip through walls or fall into water, reset position works, scene transitions restore location; check real bounding boxes.
- Input: WASD/arrows, E, M, touch joystick, direct district navigation; keyboard focus, ESC, no movement while editor/dialog active; reduced motion and screen-reader alternative.
- Visual: compare screenshots from spawn, plaza and each landmark; inspect occlusion, contrast, asset consistency and mobile portrait layout.
- Performance: record device/browser/resolution, frame time/FPS and load time at spawn and busiest district; test low quality mode and repeated interior transitions for leaks. Targets are 30 FPS mobile/60 desktop, not measured yet.
- Learning: array indexing lesson, actual buggy loop output, progressively bounded hints, reverse teach rubric, unseen variant and verified mastery. Reject wrong explanation and score spoofing.
- Security: reject oversized/unauthorized inputs; runner timeouts, memory/output limits, no network/host data/credentials; verify user isolation; disable execution if checks fail. Test prompt injection and solution leakage.
- Persistence: restart/reload, duplicate submissions, leaderboard tie ordering, server-authoritative XP and state. No fabricated leaderboard data.
- Demo: run one end-to-end learning journey; capture screenshot/video and actual test results in BUILD_STATUS. Mark failures and untested items openly.
