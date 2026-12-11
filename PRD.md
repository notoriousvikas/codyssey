# Product requirements — CODYSSEY
Status: proposed hackathon MVP, not implemented.

## Problem and outcome
Passive consumption, dependence on complete AI answers, weak debugging and inadequate evidence of understanding. Build a campus that guides students through learn → practice → teach → compete → independently demonstrate mastery.

## Scope
P0 campus: spawn, plaza, four districts, responsive HUD, desktop/mobile input, collision, direct access, entrance interaction and saved progress. P0 education: one Python arrays/indexing lesson; one debugging exercise; controlled progressive hints; one reverse-classroom task; independent variant and basic asynchronous competition/leaderboard. P1: knowledge core/lantern progression, ambient effects, map markers. Out of scope: real-time multiplayer, webcam analysis, many subjects, full interiors for every building.

## Journey and acceptance
- Spawn: player sees campus objective and control hints, can skip tutorial and use accessible district navigation.
- Learn: AI teacher explains zero-based indexing with visual array and a comprehension question.
- Practice: edit/run buggy loop; test results show actual output; first hint asks reasoning rather than supplying patch. Hint tiers are selected by server policy.
- Teach: AI student presents misconception; learner identifies root cause, explains, corrects and answers follow-up. Evaluate with rubric for identification, explanation, reasoning and independent correction. Label LLM judgments as provisional and retain evidence.
- Compete: timed fresh task, deterministic tests, server timestamps and leaderboard; no fabricated competitors.
- Master: require a separate unseen variant passed without solution-revealing assistance plus explanation criteria; XP alone is not proof. Persist server-verified state; activate corresponding world landmark.

## Quality targets (provisional)

Stage 6.5 exploration defaults to a human-scale perspective camera and camera-relative movement. Mouse or touch free look remains available through exterior and interior scenes. Overhead views support maps and inspection. Activity dialogs release the cursor and pause movement.
All four districts accessible from spawn; no path blockers or fall-through; mobile touch and keyboard usable; reduced motion; direct navigation without requiring precise 3D movement; target 30 FPS on representative mid-range mobile and 60 FPS desktop, measured rather than claimed. Track actual load times and device specs.

## Success demo
A student starts at gate, enters temple, explains indexing, fixes lab error, teaches AI, passes fresh problem and sees core light up. Show one complete learning cycle before adding breadth.
