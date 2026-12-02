"""
Career Fit AI - Backend API
FastAPI-powered backend for career guidance, resume analysis, and job discovery
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from fastapi.staticfiles import StaticFiles
import os

# Import Routers
from api.auth import router as auth_router
from api.jobs import router as jobs_router
from api.ai import router as ai_router
from api.general import router as general_router
from api.notifications import router as notification_router

app = FastAPI(
    title="Career Fit AI API",
    description="AI-powered career guidance and placement assistant",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    swagger_ui_oauth2_redirect_url="/api/docs/oauth2-redirect",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router, prefix="/api")
app.include_router(jobs_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(notification_router, prefix="/api")
app.include_router(general_router, prefix="/api")

from db.mongo_manager import mongo_manager

@app.on_event("startup")
async def startup_db_client():
    await mongo_manager.connect()

@app.on_event("shutdown")
async def shutdown_db_client():
    await mongo_manager.disconnect()

@app.get("/api")
async def root():
    return {"message": "Career Fit AI API", "version": "1.0.0", "status": "active"}

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


# Keep the single-process local workflow, but let the frontend service own static
# files on Vercel. A backend-only build must not require a sibling directory.
frontend_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")
if not os.getenv("VERCEL") and os.path.isdir(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
