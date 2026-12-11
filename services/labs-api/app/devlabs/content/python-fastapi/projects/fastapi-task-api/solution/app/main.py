from fastapi import FastAPI
from app.db import init_db
from app.auth import router as auth_router
from app.routers.tasks import router as tasks_router

init_db()
app = FastAPI(title="FastAPI Task Manager")
app.include_router(auth_router)
app.include_router(tasks_router)
