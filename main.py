import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.config import settings
from app.database import engine, Base
from app.routes.auth import router as auth_router
from app.routes.contacts import router as contacts_router
from app.routes.groups import router as groups_router
from app.routes.imports import router as imports_router
from app.routes.domains import router as domains_router
from app.routes.senders import router as senders_router

app = FastAPI(title="ZeroSend")

# Add SessionMiddleware for Authlib (OAuth state)
app.add_middleware(
    SessionMiddleware, 
    secret_key=settings.SESSION_SECRET_KEY,
    max_age=settings.SESSION_MAX_AGE_DAYS * 24 * 60 * 60
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Artificial Delay for Local Testing Middleware
@app.middleware("http")
async def add_artificial_delay(request: Request, call_next):
    # Only delay backend API calls to see frontend loaders
    if request.url.path.startswith("/api/"):
        await asyncio.sleep(1.0)
    response = await call_next(request)
    return response

app.include_router(auth_router, prefix="/api/auth", tags=["Auth"])
app.include_router(contacts_router, prefix="/api/v1/contacts", tags=["Contacts"])
app.include_router(groups_router, prefix="/api/v1/groups", tags=["Groups"])
app.include_router(imports_router, prefix="/api/v1/imports", tags=["Imports"])
app.include_router(domains_router, prefix="/api/v1/domains", tags=["Domains"])
app.include_router(senders_router, prefix="/api/v1/senders", tags=["Senders"])

@app.get("/api/healthz")
def health_check():
    return {"status": "ok"}
