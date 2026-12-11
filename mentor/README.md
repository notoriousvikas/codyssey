# Codyss(e)y 3D AI Mentor (Astra)

This folder contains the complete 3D AI Mentor implementation (backend + frontend) mirrored with its repository relative paths so you can push it directly or copy it into any branch/repo.

## Included Files

### Backend (`services/labs-api/`)
- `app/mentor/` — Activity aggregator, deterministic analyzer, Groq AI mentor conversation service, roadmap & weekly report services, and Pydantic schemas.
- `app/api/v1/routers/mentor.py` — `/api/v1/mentor/*` endpoints (`overview`, `roadmap`, `weekly-report`, `chat`, `speak`).
- `app/api/v1/router.py` & `app/db/database.py` — Router registration and MongoDB collection indexes.
- `tests/test_mentor_api.py` — Backend API tests.

### Frontend (`apps/web/`)
- `src/world/player/MentorNpc.tsx` — Stylized 3D humanoid mentor NPC with idle, player-facing, and speaking animations.
- `src/features/edu/components/CampusMentorDialog.tsx` & `.css` — Compact floating dialogue UI with Sarvam TTS / Web Speech API voice output.
- `src/features/edu/services/mentorService.ts` & `src/features/edu/types/mentor.ts` — API client & TypeScript types.
- Campus integration: `src/world/config/campus.ts`, `types.ts`, `src/world/greybox/KnowledgePlaza.tsx`, `src/world/interactions/districtScenes.ts`, `src/world/player/traversal.ts`, `src/world/scene/WorldViewport.tsx`, `src/ui/hud/ActivityDialog.tsx`, `src/state/useCampusStore.ts`, `src/features/edu/campusRouter.ts`.
