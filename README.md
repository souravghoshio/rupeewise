# RupeeWise

Know your money. Own your choices.

A personal finance tracker: an Expo (React Native) app in `frontend/` and a FastAPI + PostgreSQL API in `backend/`.

**Status:** Phases 1 to 3 are built: register/login, accounts, income and expenses, categories, transfers, a searchable transaction history, the Home dashboard, and Analytics. The bill scanner arrives in Phase 4. See [docs/SPEC.md](docs/SPEC.md) for the plan.

## What you need

- Python 3.11 or newer
- Node.js 22.13 or newer (an even-numbered version: 22, 24 or 26)
- A free [Neon](https://neon.com) PostgreSQL database
- The Expo Go app on your phone, supporting Expo SDK 58

## 1. Start the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
cp .env.example .env               # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `backend/.env` (see the table below), then create the tables and start the API:

```bash
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/health. `{"status":"ok"}` means the API and database are both working. Interactive API docs are at http://localhost:8000/docs.

`--host 0.0.0.0` lets your phone reach the API over Wi-Fi.

## 2. Start the app

In a second terminal:

```bash
cd frontend
npm install
npx expo start
```

Scan the QR code with your phone, on the same Wi-Fi as your computer. Press `w` instead for a browser preview.

If the phone says it could not reach RupeeWise, open `http://YOUR-COMPUTER-IP:8000/health` in the phone's browser. If that fails too, your firewall is probably blocking port 8000. The app cannot find the API by itself in Expo's `--tunnel` mode; set `EXPO_PUBLIC_API_URL` for that.

## 3. Use it away from home

To run the backend on AWS Lambda and install the app on your phone, follow [docs/DEPLOY.md](docs/DEPLOY.md).

## Environment variables

`backend/.env` (never commit it):

| Variable | Required | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon's pooled connection string |
| `JWT_SECRET_KEY` | Yes | Signs logins, 32+ characters. Generate: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `MIGRATION_DATABASE_URL` | No | Neon's direct string (no `-pooler`), used only by Alembic |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Login lifetime, default 10080 (7 days) |
| `ALLOW_REGISTRATION` | No | `false` closes new sign-ups, default `true` |
| `CORS_ORIGINS` | No | Allowed browser origins, default `http://localhost:8081` |
| `ENVIRONMENT` | No | `production` hides the API docs |
| `TEST_DATABASE_URL` | For tests | A separate throwaway database with "test" in its name |

`frontend/.env` (optional):

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | API address. Worked out automatically in development; required for release builds, where it should be `https://` |

## Database migrations

Run these in `backend/` with the virtual environment active:

```bash
alembic upgrade head                               # apply all migrations
alembic revision --autogenerate -m "what changed"  # after editing app/models; read the result
alembic check                                      # models and migrations agree?
alembic downgrade -1                               # undo the last one (deletes its data)
```

## Tests

Create a second database in Neon named `rupeewise_test` and set `TEST_DATABASE_URL`. **Its tables are dropped on every run.**

```bash
cd backend && python -m pytest && ruff check .
cd frontend && npm run typecheck
```

If ROS is installed, its packages break pytest through `PYTHONPATH`. Run `PYTHONPATH= python -m pytest` instead.

No second Neon database? Docker works too:

```bash
docker run -d --rm --name rupeewise-test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=rupeewise_test -p 127.0.0.1:5433:5432 postgres:17
# TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:5433/rupeewise_test
```

## How it fits together

- **Backend:** `api` (HTTP) → `services` (rules) → `repositories` (queries) → `models` (tables).
- **Isolation:** every table of user data carries `user_id`, and composite foreign keys make PostgreSQL itself reject a transaction that points at another user's account or category.
- **Money:** `NUMERIC(14,2)`, always positive; the transaction type decides the sign. Balances are derived, never stored.
- **Rules:** an account with history is archived rather than deleted, archived accounts take no new entries, a category in use cannot be deleted, and dates cannot be in the future.
- **Analytics:** `/analytics/*` works every figure out from the transactions table for a given date range. Transfers are never counted, subcategories count under their parent, and the total balance includes archived accounts. A range that starts on the 1st is compared with the same days of the month before; any other range with the same number of days just before it. Weeks start on Monday.
- **Amounts in the API** are text, such as `"1500.50"`, so no client rounds them.
- **Login limit:** 5 failed logins for one email from one address in 15 minutes, 30 from all addresses. They are counted in `login_attempts`, because Lambda keeps nothing between runs.
- **Errors:** always `{"error": {"code", "message", "fields"}}`.
- **Frontend:** screens in `app/`, feature code in `features/`, all network calls in `services/`, colours only in `constants/theme.ts`.
