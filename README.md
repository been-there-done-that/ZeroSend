# ZeroSend

A modern platform for transactional and marketing email automation.

## Project Structure

This project consists of a FastAPI backend and a SvelteKit frontend.

- `app/` - FastAPI backend application code
- `alembic/` - Database migrations
- `ui/` - SvelteKit frontend application code

## Getting Started

### Prerequisites

- [uv](https://github.com/astral-sh/uv) (Python package manager)
- [bun](https://bun.sh/) (JavaScript runtime/package manager)
- Python 3.13+

### 1. Setup Environment Variables

Copy the example `.env` file or create one in the root directory:

```bash
# .env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
SESSION_SECRET_KEY=your_generated_secret_key
SESSION_MAX_AGE_DAYS=30
DATABASE_URL=sqlite:///./v1.db
CORS_ORIGINS=["http://localhost:5173"]
```

### 2. Backend Setup & Database Migrations

Install backend dependencies using `uv`:

```bash
uv sync
```

Initialize the database by running Alembic migrations. This will create the necessary tables (`users`, `oauth_accounts`, `sessions`):

```bash
uv run alembic upgrade head
```

*Note: Whenever you modify the SQLAlchemy models in `app/models.py`, you need to generate a new migration and apply it:*
```bash
# Generate migration
uv run alembic revision --autogenerate -m "description_of_changes"
# Apply migration
uv run alembic upgrade head
```

### 3. Frontend Setup

Install frontend dependencies using `bun`:

```bash
cd ui
bun install
```

### 4. Running the Application

You can start both the backend and frontend concurrently from the root directory:

```bash
bun dev
```

Alternatively, you can run them separately:

**Backend:**
```bash
uv run uvicorn main:app --port 7007 --reload
```

**Frontend:**
```bash
cd ui
bun run dev
```

The application will be available at `http://localhost:5173`.
