from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.router import api_router
from app.core.config import settings
from app.db.database import db_manager
from app.seed import seed_dev_data
from app.seed_labs import seed_labs_data
from app.seed_projects import seed_projects_data
from app.debugging.store import seed_debugging_challenges
from app.reverse_classroom.rag_service import seed_reverse_classroom_kb
from app.services.sandbox_client import sandbox_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db_manager.connect()
    await seed_dev_data(db_manager.db)
    await seed_projects_data(db_manager.db)
    await seed_labs_data(db_manager.db)
    await seed_debugging_challenges(db_manager.db)
    await seed_reverse_classroom_kb(db_manager.db)
    yield
    await db_manager.disconnect()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["Health"])
async def health_check():
    sandbox_ok = await sandbox_client.health()
    return {
        "status": "ok",
        "database_mode": "in_memory" if settings.USE_IN_MEMORY_DB else "mongodb",
        "sandbox_connected": sandbox_ok,
    }
