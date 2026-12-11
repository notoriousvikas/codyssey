from fastapi import APIRouter
from app.api.v1.routers.auth import router as auth_router
from app.api.v1.routers.problems import router as problems_router
from app.api.v1.routers.execution_submissions import (
    execution_router,
    submissions_router,
)
from app.api.v1.routers.platform import (
    leaderboard_router,
    progress_router,
    users_router,
)
from app.api.v1.routers.labs import router as labs_router
from app.api.v1.routers.devlabs import router as devlabs_router
from app.api.v1.routers.debugging import router as debugging_router
from app.api.v1.routers.projects import router as projects_router
from app.api.v1.routers.reverse_classroom import router as reverse_classroom_router
from app.api.v1.routers.mentor import router as mentor_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(labs_router)
api_router.include_router(devlabs_router)
api_router.include_router(debugging_router)
api_router.include_router(problems_router)
api_router.include_router(submissions_router)
api_router.include_router(projects_router)
api_router.include_router(execution_router)
api_router.include_router(progress_router)
api_router.include_router(leaderboard_router)
api_router.include_router(reverse_classroom_router)
api_router.include_router(mentor_router)
