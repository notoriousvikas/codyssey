# Coding agent rules
Read README, PRD, ARCHITECTURE, SKILLS and relevant docs first. Source pitch describes intended features, not completed work. User decisions override proposed design; record decisions in BUILD_STATUS.

1. Audit repo/assets before coding. Never invent model paths, licenses, animations or tests. Prefer existing compatible assets.
2. Work one roadmap stage at a time. Start with a plan, explicit scope, affected files and acceptance criteria. Stage 0 is audit only. Obtain team approval for map/style changes before implementation.
3. Preserve existing work; inspect git status; avoid unrelated edits, destructive commands, force push, secrets and unsolicited deployment. No external purchases or downloads with unclear terms.
4. Build modular typed components; avoid one huge scene file. Keep accessibility and mobile navigation intact. Use deterministic placement instead of random scatter; camera and collision validate against real model bounds. Preserve eye-level first-person exploration and keep overhead views for maps and inspection.
5. Prefer original reusable design over generic templates. No copyrighted game assets, unlicensed components or visual cloning. Record provenance and modifications.
6. Never execute arbitrary learner code on API host. Server owns scores; no client-trusted mastery. Treat AI responses as untrusted.
7. Run appropriate checks; report commands, results, screenshots when available, actual FPS/device, known limitations and changed files. Update BUILD_STATUS; never mark unverified tasks complete.
8. Commit only scoped changes when requested/authorized. No fake success. Stop at stage gate and describe unresolved blockers.
