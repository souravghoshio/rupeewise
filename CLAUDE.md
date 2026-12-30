# RupeeWise

Read README.md for setup and docs/SPEC.md for requirements. Phases 1 to 4 and version 2 (offline first) are done; Phase 5 is next.

The app runs on the phone alone; there is no backend. Version 1's API is only in the Git history, last in commit `7c3288f`.

## Working rules

- Work one phase at a time. Explain the planned changes before starting a phase.
- Read existing code before changing it. Avoid needless abstraction.
- No mock data in production screens. Seed data is for development only.
- Do not say something works unless it was run and tested.
- Never commit `.env` or put secrets in the frontend. The user's Gemini key lives only in `services/secret-storage.ts`: never in the database, a backup, a log or a URL.

## App (`frontend/`)

- Expo SDK 58, Expo Router (`app/`), NativeWind 4 with Tailwind 3. See frontend/AGENTS.md.
- Screen → React Query hook (`features/*/hooks.ts`) → service (rules) → repository (all SQL) → `database/`. No business logic in components.
- Every write goes through `write()` in `database/connection.ts`, which gives it a transaction and a turn. Never call it inside another `write()`: that waits forever.
- Money is whole paise (INTEGER) in the database and `Money` text elsewhere; convert with `toPaise` and `fromPaise`. Amounts are positive; the type gives the sign.
- Balance = opening balance + income - expenses + transfers in - transfers out. Never store it.
- A released step in `database/migrations.ts` never changes: real data depends on it. Add another step, and make sure older backup files still restore.
- Keep `id`, `updated_at` and `deleted_records` right on every change; a later sync needs them.
- Throw `AppError` for problems the user can fix.
- Only `services/gemini.ts` knows the AI provider. Tests replace `fetch` and never contact Google.
- Charts over time go through `features/analytics/components/chart-frame.tsx`. `tslib` is listed in package.json only because react-native-gifted-charts needs it without declaring it.
- Use theme classes (`bg-surface`, `text-ink-muted`), never raw hex values.
- Run `npm test` and `npm run typecheck` in `frontend/`.
