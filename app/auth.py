import hashlib
import secrets
from datetime import datetime, timedelta, timezone
import bcrypt
from cachetools import TTLCache
from fastapi import Request, HTTPException, status, Depends
from sqlalchemy.orm import Session as DBSession, joinedload

from app.database import get_db
from app.models import User, Session
from app.config import settings

# In-process cache: token_hash → User model, max 10k entries, 5-min TTL
_session_cache: TTLCache = TTLCache(maxsize=10_000, ttl=300)


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a bcrypt hash."""
    return bcrypt.checkpw(
        plain_password.encode("utf-8"), 
        hashed_password.encode("utf-8")
    )


def hash_token(raw_token: str) -> str:
    """Hash an opaque token using SHA-256 for DB lookup."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_session(db: DBSession, user_id: str, ip_address: str | None = None, user_agent: str | None = None) -> str:
    """Create a new session, returning the raw opaque token."""
    raw_token = secrets.token_hex(32)
    token_hash = hash_token(raw_token)
    
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.SESSION_MAX_AGE_DAYS)
    
    db_session = Session(
        user_id=user_id,
        token_hash=token_hash,
        ip_address=ip_address,
        user_agent=user_agent,
        expires_at=expires_at
    )
    db.add(db_session)
    
    return raw_token


def validate_session(db: DBSession, raw_token: str) -> User | None:
    """Validate a token using TTLCache first, then DB."""
    token_hash = hash_token(raw_token)
    
    # 1. Check in-process cache
    if (cached_user := _session_cache.get(token_hash)) is not None:
        return cached_user
        
    # 2. Cache miss -> DB lookup
    session = db.query(Session).options(joinedload(Session.user)).filter(Session.token_hash == token_hash).first()
    
    if session is None:
        return None
        
    # Check session expiry
    # Make expires_at UTC aware if it's naive (SQLite hack)
    exp = session.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
        
    if exp < datetime.now(timezone.utc):
        return None
        
    user = session.user
    
    # Check user ban status
    if user.banned_until:
        ban_until = user.banned_until
        if ban_until.tzinfo is None:
            ban_until = ban_until.replace(tzinfo=timezone.utc)
        if ban_until > datetime.now(timezone.utc):
            return None
            
    # We need to detach the user from the SQLAlchemy session 
    # before caching it, otherwise subsequent requests using the 
    # cached object will throw DetachedInstanceError when accessing fields.
    db.refresh(user) # ensure all fields are loaded
    db.expunge(user)
    
    # Populating cache
    _session_cache[token_hash] = user
    return user


def revoke_session(db: DBSession, raw_token: str):
    """Delete a specific session and evict from cache."""
    token_hash = hash_token(raw_token)
    db.query(Session).filter(Session.token_hash == token_hash).delete()
    _session_cache.pop(token_hash, None)


def revoke_all_sessions(db: DBSession, user_id: str):
    """Delete all sessions for a user (Global Logout)."""
    hashes = db.query(Session.token_hash).filter(Session.user_id == user_id).all()
    db.query(Session).filter(Session.user_id == user_id).delete()
    for (h,) in hashes:
        _session_cache.pop(h, None)


def get_current_user(request: Request, db: DBSession = Depends(get_db)) -> User:
    """FastAPI dependency to extract and validate the session cookie."""
    session_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not session_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
        
    user = validate_session(db, session_token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session"
        )
        
    return user
