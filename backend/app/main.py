
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database.connection import Base, engine
from app import models

from app.api.routes.auth import router as auth_router
from app.api.routes.projects import router as projects_router
from app.api.routes.tasks import router as tasks_router
from app.api.routes.team_members import router as team_members_router
from app.api.routes.expenses import router as expenses_router
from app.api.routes.risks import router as risks_router
from app.api.routes.evm import router as evm_router
from app.api.routes.analytics import router as analytics_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ProjectPulse AI",
    description="AI-powered Software Project and Financial Risk Management",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://project-pulse-ai-sand.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(team_members_router)
app.include_router(expenses_router)
app.include_router(risks_router)
app.include_router(evm_router)
app.include_router(analytics_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to ProjectPulse AI",
        "status": "Backend running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/database-check")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "success"
        }

    except Exception as e:
        return {
            "database": "disconnected",
            "error": str(e)
        }
