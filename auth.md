# Authentication Architecture — ZeroSend

## Overview

ZeroSend uses a **hybrid authentication** model:

| Method | Purpose |
|--------|---------|
| **Email + Password** | Traditional credential-based signup/login |
| **Google OAuth 2.0** | Social login via Google account |
| **GitHub OAuth** | Social login via GitHub account |

All three methods converge into a **single unified user record** and share the same **opaque-token session layer** — no JWTs.

---

## Why Opaque Tokens (Not JWTs)

| Concern | JWT | Opaque Token ✅ |
|---------|-----|-----------------|
| Immediate revocation | ❌ Must blacklist (`jti`) or wait for expiry | ✅ Delete row from `sessions` table |
| Token size | Larger (header.payload.signature) | ~64-char random hex string |
| DB lookup per request | Not needed (self-contained) | Required (1 indexed SELECT) |
| Sensitive data in token | Base64-visible claims | Nothing — just a random reference |
| Horizontal scaling | Easier (stateless) | Needs shared session store (DB / Redis) |

**Our choice:** Since ZeroSend is a single-service app (not microservices), the one-query-per-request cost is negligible, and we gain instant revocation + simpler security posture.

### Token Mechanics

```
token = secrets.token_hex(32)  →  64-char hex string
```

- Stored **hashed** (`SHA-256`) in the `sessions` table — if the DB leaks, raw tokens are safe.
- Sent to the client as an `HttpOnly`, `Secure`, `SameSite=Lax` cookie named `session_token`.
- Looked up on every authenticated request via a FastAPI dependency.

---

## Supabase GoTrue — How They Handle Auth (Research)

Supabase's auth service is **GoTrue** (a Go server). It's worth studying because they're one of the few platforms that claim "JWT + instant revocation." Here's how it actually works and what we can learn.

### Architecture Overview

```
┌───────────┐     ┌──────────┐     ┌──────────┐     ┌──────────────┐
│  Client    │────▶│  Kong    │────▶│  GoTrue  │────▶│  PostgreSQL  │
│  (SDK)     │◀────│  Gateway │◀────│  (Auth)  │◀────│  auth schema │
└───────────┘     └──────────┘     └──────────┘     └──────────────┘
```

- **GoTrue** validates credentials, issues JWTs, manages refresh tokens
- All auth data lives in a dedicated `auth` schema (not exposed via API)
- Client SDKs handle token persistence, auto-refresh, and cookie management

### The session_id-in-JWT Trick

Supabase JWTs include a **`session_id` claim** — a UUID that maps to a row in `auth.sessions`:

```json
{
  "sub": "user-uuid",
  "session_id": "session-uuid",   // ← this is the key
  "role": "authenticated",
  "exp": 1709640000
}
```

**How "revocation" works:**
1. JWT is short-lived (default 1 hour, recommended 5 min for sensitive apps)
2. On `signOut()`, Supabase **deletes the session row** from `auth.sessions` and **revokes the refresh token**
3. The access token JWT itself **remains valid until expiry** — it's NOT instantly invalidated
4. For true instant invalidation, you must add a **server-side check**: query `auth.sessions` to verify the `session_id` still exists

> **Key insight:** When Supabase adds the DB check for instant revocation, they're effectively doing what opaque tokens do — a database lookup on every request. The JWT is just carrying metadata at that point.

### Supabase's Database Schema (4 tables)

| Table | Purpose |
|-------|---------|
| `auth.users` | Central user record — `id`, `email`, `encrypted_password`, `phone`, `email_confirmed_at`, `banned_until`, `raw_user_meta_data` (JSONB), `role`, `aud` |
| `auth.identities` | Multi-provider support — `user_id`, `provider` (email/google/github), `provider_id`, `identity_data` (JSONB). A user can have N identities |
| `auth.sessions` | Active sessions — `id` (the `session_id` in JWT), `user_id`, `created_at`, `updated_at`, `not_after` (time-box expiry) |
| `auth.refresh_tokens` | Token chain — `token`, `user_id`, `session_id`, `parent` (previous token in chain), `revoked` (boolean) |

**Notable design choices:**
- `identities` (not `oauth_accounts`) — more generic, also stores `email` as a "provider"
- `refresh_tokens.parent` — enables **chain tracking** for reuse detection
- `users.banned_until` — time-boxed bans without deleting the user
- No `password_hash` on users directly — it's `encrypted_password` on the user table itself

### Refresh Token Rotation & Reuse Detection

This is Supabase's most clever security mechanism:

```
Login → RT₁ (active)

RT₁ used → RT₂ (active), RT₁ marked revoked
RT₂ used → RT₃ (active), RT₂ marked revoked

If someone steals and uses RT₁ again:
  → RT₁ is already revoked
  → Supabase detects reuse → kills ENTIRE session
  → All descendant tokens (RT₂, RT₃) invalidated
```

Each refresh token has a `parent` field pointing to the previous token. If a revoked token is reused outside the 10-second grace window, the whole session is terminated.

**Grace window (10 seconds):** Allows the same refresh token to be used twice in quick succession (e.g., SSR server refreshes, then client refreshes with the same token). This prevents false-positive session kills from network race conditions.

### How Supabase Handles User Banning

- `auth.users.banned_until` — set via Admin API
- Can be a future timestamp (temporary ban) or far-future (permanent)
- Banned users get "Invalid login credentials" on login attempts
- Active JWTs of banned users **still work** until expiry unless you add a `pgrst.db_pre_request` hook:

```sql
-- PostgreSQL pre-request hook to check bans
CREATE OR REPLACE FUNCTION check_user_banned()
RETURNS void AS $$
DECLARE
  user_banned_until timestamptz;
BEGIN
  SELECT banned_until INTO user_banned_until
  FROM auth.users
  WHERE id = auth.uid();
  
  IF user_banned_until IS NOT NULL AND user_banned_until > now() THEN
    RAISE EXCEPTION 'User is banned' USING ERRCODE = '42501';
  END IF;
END;
$$ LANGUAGE plpgsql;

ALTER DATABASE postgres SET pgrst.db_pre_request = 'check_user_banned';
```

### Supabase Logout Scopes

| Scope | Behavior |
|-------|----------|
| `local` | Kills current session only |
| `global` | Kills ALL sessions for this user (all devices) |
| `others` | Kills all sessions EXCEPT current one |

---

## Supabase vs Our Approach — Head-to-Head

| Aspect | Supabase (JWT + Refresh) | Our Choice (Opaque Tokens) |
|--------|--------------------------|----------------------------|
| **Instant revocation** | ❌ Not by default. JWT stays valid until expiry. Need DB check to truly revoke | ✅ Delete session row = instant |
| **DB hit per request** | Optional (only if you add session validation) | Always (1 indexed SELECT) |
| **Complexity** | Higher — 4 tables, refresh rotation, reuse detection, token chain | Lower — 1 session table, straightforward |
| **Offline/edge validation** | ✅ JWT can be verified without DB (if you skip session check) | ❌ Always needs DB |
| **Microservices** | Better — JWT can be passed between services | Worse — every service needs session DB access |
| **Token theft detection** | ✅ Refresh token reuse detection catches stolen tokens | ❌ If opaque token is stolen, no chain to detect |
| **Implementation effort** | More code — dual token management, rotation logic | Less code — one token, one table |

### Verdict: Opaque Tokens Are the Right Call for ZeroSend

Supabase's approach is optimized for **their architecture** — a platform where thousands of apps use their auth service and DB queries are expensive at scale. The JWT approach lets them offload validation to PostgREST without hitting GoTrue's DB on every request.

For **ZeroSend** (single-service, single-DB, not a platform):
- The "JWT without DB check" mode gives you a **false sense of security** — revoked users can still act for minutes
- The "JWT with DB check" mode is **functionally identical to opaque tokens** but with more complexity
- Opaque tokens give us **identical security guarantees** with **half the code**

**What we SHOULD borrow from Supabase:**
1. ✅ `banned_until` column on users — cleaner than a boolean `is_active`
2. ✅ Logout scopes (local / global / others) — we should support at minimum `local` + `global`
3. ✅ Session metadata tracking (IP, user-agent) — already in our schema
4. ✅ Their `identities` table concept — our `oauth_accounts` table serves the same purpose

---

## OAuth 2.0 Flows

Both Google and GitHub use the **Authorization Code** grant (server-side exchange).

### Google OAuth 2.0

```
┌──────────┐         ┌───────────┐         ┌───────────────┐
│  Browser  │──1──▶  │  FastAPI   │──2──▶  │ Google Auth   │
│           │◀─5──  │  Backend   │◀─3──  │ Server        │
│           │        │           │──4──▶  │ Token Endpoint│
└──────────┘         └───────────┘         └───────────────┘
```

| Step | Action |
|------|--------|
| 1 | User clicks "Login with Google" → browser hits `GET /api/auth/google` |
| 2 | Backend redirects to `https://accounts.google.com/o/oauth2/v2/auth` with `client_id`, `redirect_uri`, `scope=openid email profile`, `state` (CSRF token) |
| 3 | User consents → Google redirects to `GET /api/auth/google/callback?code=...&state=...` |
| 4 | Backend exchanges `code` for tokens via `POST https://oauth2.googleapis.com/token` (sends `client_id`, `client_secret`, `code`, `redirect_uri`) |
| 5 | Backend fetches `GET https://www.googleapis.com/oauth2/v3/userinfo`, creates/links user, creates session, sets cookie, redirects to `/d/dashboard` |

**Scopes requested:** `openid`, `email`, `profile`

**Google Console setup:**
- Create an OAuth 2.0 Client ID (Web application type)
- Add authorized redirect URI: `http://localhost:7007/api/auth/google/callback` (dev) and the production URL
- Store `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`

### GitHub OAuth

Same pattern, different endpoints:

| Step | Endpoint |
|------|----------|
| Authorize | `GET https://github.com/login/oauth/authorize?client_id=...&redirect_uri=...&scope=user:email&state=...` |
| Token exchange | `POST https://github.com/login/oauth/access_token` (body: `client_id`, `client_secret`, `code`) |
| User info | `GET https://api.github.com/user` + `GET https://api.github.com/user/emails` (for primary email) |

**GitHub Developer setup:**
- Register a new OAuth App at `github.com/settings/developers`
- Callback URL: `http://localhost:7007/api/auth/github/callback`
- Store `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`

---

## Email + Password Auth

### Signup (`POST /api/auth/signup`)

1. Validate email format + password rules (min 8 chars, 1 uppercase, 1 number, 1 special char — mirrors frontend)
2. Check `users` table for existing email → 409 Conflict if taken
3. Hash password with `bcrypt` (or `argon2`)
4. Insert into `users` (with `auth_provider = 'email'`)
5. Create session → set cookie → return user data

### Login (`POST /api/auth/login`)

1. Look up user by email
2. Verify password hash
3. Create session → set cookie → return user data

### Password Reset (future)

- `POST /api/auth/forgot-password` → generates a time-limited reset token, sends email
- `POST /api/auth/reset-password` → validates token, updates password hash

---

## Account Linking

When a user signs up with email and later clicks "Login with Google" (or vice versa), we need to handle merging:

| Scenario | Behavior |
|----------|----------|
| OAuth login, email already exists with `auth_provider = 'email'` | Link the OAuth account to the existing user (add row to `oauth_accounts`) |
| OAuth login, email already exists with different OAuth provider | Link additional OAuth provider |
| OAuth login, no user with that email | Create new user + OAuth account |
| Email signup, email already exists (from OAuth) | Reject — tell user to log in with their OAuth provider, or allow them to set a password to enable email login too |

The `oauth_accounts` table makes this possible — a user can have 0–N linked OAuth providers.

---

## Database Schema

### `users`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `UUID` (PK) | `uuid4`, default generated |
| `email` | `VARCHAR(255)` | **UNIQUE**, indexed, NOT NULL |
| `name` | `VARCHAR(255)` | From signup form or OAuth profile |
| `password_hash` | `VARCHAR(255)` | NULL for OAuth-only users |
| `avatar_url` | `TEXT` | From OAuth profile picture (nullable) |
| `email_verified` | `BOOLEAN` | Default `false`; set `true` on OAuth login or email verification |
| `banned_until` | `TIMESTAMP` | NULL = not banned; future timestamp = temp ban; far-future = permanent (borrowed from Supabase) |
| `created_at` | `TIMESTAMP` | Default `now()` |
| `updated_at` | `TIMESTAMP` | Auto-updated on change |

### `oauth_accounts`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `UUID` (PK) | |
| `user_id` | `UUID` (FK → users.id) | ON DELETE CASCADE |
| `provider` | `VARCHAR(50)` | `'google'` or `'github'` |
| `provider_user_id` | `VARCHAR(255)` | The provider's unique user ID |
| `provider_email` | `VARCHAR(255)` | Email from the provider |
| `access_token` | `TEXT` | Encrypted at rest (nullable — we may not need to call provider APIs later) |
| `refresh_token` | `TEXT` | Encrypted at rest (nullable) |
| `token_expires_at` | `TIMESTAMP` | Nullable |
| `created_at` | `TIMESTAMP` | |
| `updated_at` | `TIMESTAMP` | |

**Unique constraint:** `(provider, provider_user_id)` — one Google account can only link to one user.

### `sessions`

| Column | Type | Notes |
|--------|------|-------|
| `id` | `UUID` (PK) | |
| `user_id` | `UUID` (FK → users.id) | ON DELETE CASCADE |
| `token_hash` | `VARCHAR(64)` | SHA-256 hash of the opaque token. **UNIQUE**, indexed |
| `ip_address` | `VARCHAR(45)` | Client IP at session creation |
| `user_agent` | `TEXT` | Browser user-agent string |
| `expires_at` | `TIMESTAMP` | Token expiry (e.g. 30 days from creation) |
| `created_at` | `TIMESTAMP` | |

**Cleanup:** A periodic task (or DB query in the auth dependency) should delete rows where `expires_at < now()`.

### ER Diagram

```
┌────────────┐       ┌──────────────────┐       ┌────────────┐
│   users     │──1:N──│  oauth_accounts   │       │  sessions   │
│             │       │                  │       │            │
│ id (PK)     │       │ id (PK)          │       │ id (PK)    │
│ email       │       │ user_id (FK)     │       │ user_id(FK)│
│ name        │       │ provider         │       │ token_hash │
│ password_   │       │ provider_user_id │       │ ip_address │
│   hash      │       │ provider_email   │       │ user_agent │
│ avatar_url  │       │ access_token     │       │ expires_at │
│ email_      │       │ refresh_token    │       │ created_at │
│   verified  │       │ token_expires_at │       │            │
│ is_active   │       │ created_at       │       └────────────┘
│ created_at  │       │ updated_at       │             │
│ updated_at  │       └──────────────────┘             │
│             │                                        │
│             │────────────────────1:N──────────────────┘
└────────────┘
```

---

## API Endpoints Summary

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/api/auth/signup` | ❌ | Email+password registration |
| `POST` | `/api/auth/login` | ❌ | Email+password login |
| `POST` | `/api/auth/logout` | ✅ | Destroy session(s). Query param `scope=local` (default) or `scope=global` (all devices) |
| `GET` | `/api/auth/me` | ✅ | Return current user profile |
| `GET` | `/api/auth/google` | ❌ | Redirect to Google consent screen |
| `GET` | `/api/auth/google/callback` | ❌ | Handle Google redirect, create session |
| `GET` | `/api/auth/github` | ❌ | Redirect to GitHub consent screen |
| `GET` | `/api/auth/github/callback` | ❌ | Handle GitHub redirect, create session |

---

## Python Dependencies Needed

| Package | Purpose |
|---------|---------|
| `authlib` | OAuth 2.0 client (handles Google + GitHub flows) |
| `httpx` | HTTP client for token exchange + userinfo calls (required by authlib) |
| `bcrypt` | Password hashing |
| `python-multipart` | Form data parsing (FastAPI needs this for OAuth) |
| `cachetools` | In-process TTL cache for session/API key validation |

---

## Environment Variables

```env
# Google OAuth
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# GitHub OAuth
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...

# Session
SESSION_SECRET_KEY=<random-64-char-hex>   # for signing CSRF state params
SESSION_COOKIE_NAME=session_token
SESSION_MAX_AGE_DAYS=30

# Database
DATABASE_URL=sqlite:///./v1.db
```

---

## Session & API Key Validation — Caching Strategy

The "DB lookup per request" cost of opaque tokens can be eliminated with caching. Here's the research on approaches and our recommendation.

### Approach Comparison

| Strategy | Lookup Speed | Memory | Deletion | False Positives | Complexity |
|----------|-------------|--------|----------|-----------------|------------|
| **DB only** (no cache) | ~1-5ms (indexed) | 0 | Instant | None | Trivial |
| **Bloom filter** (revocation set) | ~200ns | Tiny (~40MB/100M) | ❌ Can't delete from standard bloom | Yes — valid tokens flagged as revoked | High |
| **In-memory dict/LRU** (positive cache) | ~50ns (Python dict) | Moderate | ✅ Instant `del` | None | Low |
| **Redis** (external cache) | ~1ms (network hop) | Shared | ✅ Instant `DEL` | None | Medium |

### Why NOT Bloom Filters

Bloom filters are great for "is this token in the revoked set?" — but they have critical drawbacks for our use case:

1. **Can't remove entries** — Standard bloom filters are append-only. If a user logs back in after a revocation, you can't un-revoke the old check. You'd need a Counting Bloom Filter or Cuckoo Filter, adding complexity.
2. **False positives** — A valid session might be flagged as "possibly revoked," forcing a DB fallback anyway. At low scale, you'd get near-zero benefit over just caching.
3. **Overkill** — Bloom filters shine at 10M+ entries. ZeroSend will have thousands of active sessions, not millions. A Python `dict` handles this in microseconds with zero false positives.

### Recommended: In-Process TTL Cache (Positive Cache)

Cache **active sessions** in memory. On revocation, delete from cache immediately. Simple, zero false positives, zero network hops.

```
Request with token
        │
        ▼
┌─────────────────┐     HIT     ┌──────────────┐
│ In-Memory Cache  │───────────▶│ Return user   │
│ (token_hash →    │            │ data from     │
│  user_data, ttl) │            │ cache         │
└────────┬────────┘            └──────────────┘
         │ MISS
         ▼
┌─────────────────┐     FOUND   ┌──────────────┐
│ DB Lookup        │───────────▶│ Cache it      │
│ (sessions table) │            │ (TTL = 5 min) │
└────────┬────────┘            │ Return user   │
         │ NOT FOUND           └──────────────┘
         ▼
┌─────────────────┐
│ 401 Unauthorized │
└─────────────────┘
```

**Pseudocode (Python):**

```python
from cachetools import TTLCache
import hashlib

# In-process cache: token_hash → user dict, max 10k entries, 5-min TTL
_session_cache: TTLCache = TTLCache(maxsize=10_000, ttl=300)

def validate_session(raw_token: str) -> User | None:
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    
    # 1. Check cache first (O(1), ~50ns)
    if (cached := _session_cache.get(token_hash)) is not None:
        return cached
    
    # 2. Cache miss → DB lookup (~1-5ms)
    session = db.query(Session).filter_by(
        token_hash=token_hash
    ).first()
    
    if session is None or session.expires_at < now():
        return None
    
    user = session.user
    if user.banned_until and user.banned_until > now():
        return None
    
    # 3. Populate cache
    _session_cache[token_hash] = user
    return user

def revoke_session(token_hash: str):
    """Called on logout — delete from DB AND cache."""
    db.query(Session).filter_by(token_hash=token_hash).delete()
    _session_cache.pop(token_hash, None)  # ← instant cache eviction

def revoke_all_sessions(user_id: str):
    """Global logout — nuke all sessions for user."""
    hashes = db.query(Session.token_hash).filter_by(user_id=user_id).all()
    db.query(Session).filter_by(user_id=user_id).delete()
    for (h,) in hashes:
        _session_cache.pop(h, None)  # evict each from cache
```

**Key properties:**
- **Cache HIT = no DB call.** 99%+ of requests hit cache after first auth.
- **Cache MISS = 1 DB call** + populate cache for next time.
- **Revocation = instant.** `pop()` from cache + `DELETE` from DB in the same call.
- **TTL = 5 min.** Even if somehow cache eviction fails, stale entries auto-expire.
- **Worst case = DB fallback.** If the process restarts, cache is cold, but the system still works — just slower until cache warms up.

### API Key Validation — Same Pattern

API keys for programmatic access follow the **exact same caching pattern**:

```python
# Same TTL cache for API keys
_apikey_cache: TTLCache = TTLCache(maxsize=50_000, ttl=300)

def validate_api_key(raw_key: str) -> User | None:
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    
    if (cached := _apikey_cache.get(key_hash)) is not None:
        return cached
    
    api_key = db.query(ApiKey).filter_by(key_hash=key_hash, is_active=True).first()
    if api_key is None:
        return None
    
    user = api_key.user
    _apikey_cache[key_hash] = user
    return user

def revoke_api_key(key_hash: str):
    db.query(ApiKey).filter_by(key_hash=key_hash).update({"is_active": False})
    _apikey_cache.pop(key_hash, None)
```

**`api_keys` table** (to add to schema):

| Column | Type | Notes |
|--------|------|-------|
| `id` | `UUID` (PK) | |
| `user_id` | `UUID` (FK → users.id) | ON DELETE CASCADE |
| `key_hash` | `VARCHAR(64)` | SHA-256 hash of the raw key. **UNIQUE**, indexed |
| `name` | `VARCHAR(255)` | User-given label ("Production Key", "Testing") |
| `prefix` | `VARCHAR(8)` | First 8 chars of the key (for UI display: `sk_live_a1b2...`) |
| `scopes` | `TEXT` | Comma-separated or JSON array of allowed scopes |
| `is_active` | `BOOLEAN` | Default `true`; set `false` on revoke |
| `last_used_at` | `TIMESTAMP` | Updated on each use (debounced) |
| `expires_at` | `TIMESTAMP` | Nullable — for time-limited keys |
| `created_at` | `TIMESTAMP` | |

### When to Upgrade to Redis

Stick with in-process `TTLCache` until any of these become true:

| Trigger | Why Redis |
|---------|-----------|
| Multiple backend processes (gunicorn workers, horizontal scaling) | Each process has its own cache — revocation in one process doesn't invalidate others |
| Cache needs to survive restarts | In-process cache is gone on restart — Redis persists |
| You need to share auth state with other services | Redis is network-accessible |

For now (single uvicorn process), `cachetools.TTLCache` is the right call — zero infrastructure, zero latency overhead, instant eviction.

---

## Security Checklist

- [x] Opaque tokens stored hashed (SHA-256) — raw token never in DB
- [x] Passwords hashed with bcrypt (cost factor 12)
- [x] Session cookie: `HttpOnly`, `Secure` (prod), `SameSite=Lax`
- [x] OAuth `state` parameter with CSRF protection
- [x] OAuth redirect URIs pre-registered & validated
- [x] Rate limit login/signup endpoints (future: via middleware)
- [x] Expired sessions auto-cleaned
- [x] OAuth tokens at rest encrypted (if stored)
- [x] Session cache eviction on logout/revoke — no stale sessions
- [x] API keys stored hashed — raw key shown only once at creation
- [x] Cache TTL capped at 5 min — bounded staleness window
