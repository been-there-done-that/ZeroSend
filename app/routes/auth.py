from fastapi import APIRouter, Depends, HTTPException, Response, Request, status
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr, Field
from starlette.responses import RedirectResponse

from app.database import get_db
from app.models import User, OAuthAccount, Session as SessionModel
from app.auth import (
    hash_password, verify_password, create_session, 
    revoke_session, revoke_all_sessions, get_current_user, hash_token, _session_cache
)
from app.oauth import oauth
from app.config import settings
from datetime import datetime, timezone

router = APIRouter()

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    name: str | None = None

class LoginRequest(BaseModel):
    email: str
    password: str

class UpdateProfileRequest(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)

@router.post("/signup")
def signup(req: SignupRequest, request: Request, response: Response, db: DBSession = Depends(get_db)):
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
        
    hashed = hash_password(req.password)
    user = User(email=req.email, name=req.name, password_hash=hashed)
    db.add(user)
    db.flush()  # Populate user.id
    
    token = create_session(db, user_id=user.id, ip_address=request.client.host if request.client else None, user_agent=request.headers.get('user-agent'))
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        max_age=settings.SESSION_MAX_AGE_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE
    )
    
    return {"id": user.id, "email": user.email, "name": user.name}


@router.post("/login")
def login(req: LoginRequest, request: Request, response: Response, db: DBSession = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not user.password_hash:
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    token = create_session(db, user_id=user.id, ip_address=request.client.host if request.client else None, user_agent=request.headers.get('user-agent'))
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        max_age=settings.SESSION_MAX_AGE_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE
    )
    
    return {"id": user.id, "email": user.email, "name": user.name}


@router.post("/logout")
def logout(request: Request, response: Response, scope: str = "local", db: DBSession = Depends(get_db)):
    token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not token:
        return {"status": "ok"}
        
    current_user = None
    try:
        # We need the user to do a global logout. 
        # get_current_user implicitly does the DB check.
        current_user = get_current_user(request, db)
    except HTTPException:
        pass
        
    if scope == "global" and current_user:
        revoke_all_sessions(db, current_user.id)
    else:
        revoke_session(db, token)
        
    response.delete_cookie(settings.SESSION_COOKIE_NAME)
    return {"status": "ok"}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "avatar_url": user.avatar_url,
        "banned_until": user.banned_until,
        "created_at": str(user.created_at) if user.created_at else None
    }


@router.patch("/me")
def update_me(req: UpdateProfileRequest, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    if req.name is not None:
        user.name = req.name.strip()
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "avatar_url": user.avatar_url,
        "banned_until": user.banned_until,
        "created_at": str(user.created_at) if user.created_at else None
    }


@router.get("/sessions")
def get_sessions(request: Request, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    sessions = db.query(SessionModel).filter(
        SessionModel.user_id == user.id,
        SessionModel.expires_at > datetime.now(timezone.utc)
    ).order_by(SessionModel.created_at.desc()).all()
    
    current_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    current_hash = hash_token(current_token) if current_token else None
    
    return [
        {
            "id": s.id,
            "ip_address": s.ip_address,
            "user_agent": s.user_agent,
            "created_at": str(s.created_at) if s.created_at else None,
            "expires_at": str(s.expires_at) if s.expires_at else None,
            "is_current": s.token_hash == current_hash
        }
        for s in sessions
    ]

@router.delete("/sessions/{session_id}")
def delete_session(session_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.user_id == user.id
    ).first()
    
    if not session:
        raise HTTPException(status_code=400, detail="Session not found")
        
    token_hash = session.token_hash
    db.delete(session)
    _session_cache.pop(token_hash, None)
    
    return {"status": "ok"}

@router.delete("/sessions")
def delete_all_sessions(request: Request, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    # Delete all sessions for the user
    sessions_to_delete = db.query(SessionModel).filter(SessionModel.user_id == user.id).all()
    
    for session in sessions_to_delete:
        _session_cache.pop(session.token_hash, None)
        db.delete(session)
        
    return {"status": "ok"}

@router.get("/google")
async def login_google(request: Request, next_url: str = "/d/dashboard"):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    
    # Store where to bounce the user back to after OAuth
    request.session["oauth_next_url"] = next_url
    
    # Build the callback URI dynamically based on the incoming request host
    redirect_uri = str(request.url_for('auth_google_callback'))
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def auth_google_callback(request: Request, db: DBSession = Depends(get_db)):
    token_data = await oauth.google.authorize_access_token(request)
    userinfo = token_data.get('userinfo')
    if not userinfo:
        raise HTTPException(status_code=400, detail="Failed to get user info from Google")
        
    google_id = userinfo.get("sub")
    email = userinfo.get("email")
    name = userinfo.get("name")
    picture = userinfo.get("picture")
    
    # 1. Existing OAuth match?
    oauth_account = db.query(OAuthAccount).filter(
        OAuthAccount.provider == "google",
        OAuthAccount.provider_user_id == google_id
    ).first()
    
    if oauth_account:
        user = oauth_account.user
    else:
        # 2. Existing Email match? (Link account)
        user = db.query(User).filter(User.email == email).first()
        if not user:
            # 3. Completely new user
            user = User(email=email, name=name, avatar_url=picture, email_verified=True)
            db.add(user)
            db.flush()  # Populate user.id
        
        new_oauth = OAuthAccount(
            user_id=user.id,
            provider="google",
            provider_user_id=google_id,
            provider_email=email,
            access_token=token_data.get("access_token"),
            refresh_token=token_data.get("refresh_token")
            # Can also handle expiry if present
        )
        db.add(new_oauth)

    # Issue session
    token = create_session(db, user_id=user.id, ip_address=request.client.host if request.client else None, user_agent=request.headers.get('user-agent'))
    
    # Retrieve the intended destination, fallback to relative path
    next_url = request.session.pop("oauth_next_url", "/d/dashboard")
    
    response = RedirectResponse(url=next_url)
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        max_age=settings.SESSION_MAX_AGE_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE
    )
    return response
