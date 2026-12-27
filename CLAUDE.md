# RupeeWise

Read README.md for setup and docs/SPEC.md for requirements. Phases 1 to 4 are done; Phase 5 is next.

## Working rules

- Work one phase at a time. Explain the planned changes before starting a phase.
- Read existing code before changing it. Avoid needless abstraction.
- No mock data in production screens. Seed data is for development only.
- Do not say something works unless it was run and tested.
- Never commit `.env` or put secrets in the frontend.

## Backend

- Route → service → repository → model. Routes hold no logic; repositories hold all queries.
- Every query on user data filters by the current user's id. Another user's row is a 404.
- Money is `Decimal` / `NUMERIC(14,2)`, never float. Amounts are positive; the type gives the sign.
- Balance = opening balance + income - expenses + transfers in - transfers out. Never store it.
- Raise `AppError` subclasses so every error keeps the same shape.
- Only `get_bill_reader` in `api/deps.py` knows the AI provider. Tests replace it and never contact Google.
- A model change needs an Alembic migration; `test_models_and_migrations_match` checks this.
- `deploy/` packages the API for AWS Lambda (docs/DEPLOY.md). Lambda keeps no files or memory between runs, so store state in the database.
- Run `python -m pytest` and `ruff check .` in `backend/`.

## Frontend

- Expo SDK 58, Expo Router (`app/`), NativeWind 4 with Tailwind 3. See frontend/AGENTS.md.
- API calls only in `services/`; React Query hooks in `features/*/hooks.ts`; no business logic in components.
- Charts over time go through `features/analytics/components/chart-frame.tsx`. `tslib` is listed in package.json only because react-native-gifted-charts needs it without declaring it.
- Use theme classes (`bg-surface`, `text-ink-muted`), never raw hex values.
- Run `npm run typecheck` in `frontend/`.
