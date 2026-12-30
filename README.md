# RupeeWise

Know your money. Own your choices.

A personal finance tracker for Android, built with Expo (React Native). Everything stays on your phone: no account, no server, no internet needed. Only the bill scanner goes online.

It has accounts, income and expenses, categories, transfers, a searchable history, a dashboard, analytics, a bill scanner, a lock screen, and backup and restore. See [docs/SPEC.md](docs/SPEC.md) for the plan.

`backend/` holds the API of version 1. The app does not use it any more; see [backend/README.md](backend/README.md).

## Try it from your computer

You need Node.js 22.13 or newer (an even-numbered version: 22, 24 or 26) and the Expo Go app on your phone, supporting Expo SDK 58.

```bash
cd frontend
npm install
npx expo start
```

Scan the QR code with your phone, on the same Wi-Fi as your computer. Press `w` instead for a browser preview.

Expo Go keeps its own copy of the data, separate from the installed app. Use it for trying things out, not for your real records.

## Install it on your phone

You need a free [Expo account](https://expo.dev/signup). Expo builds the app on its servers.

```bash
cd frontend
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p android --profile phone
```

Let Expo create the signing key when it asks. When the build finishes, open its link on your phone and install the APK. Android asks you to allow installs from your browser. `init` adds a project id to `app.json`; commit it.

**To update,** raise `versionCode` in `app.json`, run the `build` command again and install the new APK over the old one. Your data stays. Make a backup first, and never uninstall the app to update it: that deletes your data.

## Your data

- It is in one SQLite database inside the app. Uninstalling the app or clearing its storage deletes it.
- **Back it up:** Profile > Backup and restore > Make a backup file, and choose Google Drive. Home reminds you when transactions have been without a backup for a week.
- **New phone:** install the app and choose Restore from a backup file on the first screen, then add your Gemini key again.
- The backup is a readable file, so keep it private. It does not contain your Gemini key.
- The CSV export is for spreadsheets. It cannot be restored from.

## Bill scanner

It sends a photo to Google's Gemini API, fills in the details, and saves an expense only after you have checked them.

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey). Leave billing off: the scanner then costs nothing, and stops for a while if you reach Google's free limits.
2. In the app, open Profile > Bill scanner and paste it. Never put it in this repository or a chat.

On the free plan [Google may use what you send](https://ai.google.dev/gemini-api/terms) to improve its products, and people may review it, so do not scan bills with medical, bank or identity details. The app sends the photo without its location data, plus the names of your expense categories. It keeps the details it read but not the photo.

Google often answers that a model is overloaded. The app then asks three other free models, for up to a minute in all. Google plans to [shut down](https://ai.google.dev/gemini-api/docs/deprecations) the first one, `gemini-3.1-flash-lite`, on 7 May 2027; the others take over then. The list is `MODELS` in `frontend/services/gemini.ts`.

## Tests

```bash
cd frontend && npm test && npm run typecheck
```

They run the real services and SQL in Node, with fakes for the phone's own modules. Google is never contacted. The fingerprint prompt, share sheet and camera can only be checked on a phone.

## How it fits together

- **Layers:** `app/` (screens) → `features/` (components and hooks) → `services/` (rules) → `repositories/` (SQL) → `database/` (connection, tables, migrations).
- **Money:** whole paise in the database, text such as `"1500.50"` everywhere else, never a fraction of a JavaScript number. Amounts are positive; the type decides the sign. Balances are derived, never stored.
- **Rules:** an account with history is archived rather than deleted, archived accounts take no new entries, a category in use cannot be deleted, and dates cannot be in the future.
- **Analytics:** worked out from the transactions for a given date range. Transfers are never counted, subcategories count under their parent, and the total balance includes archived accounts. A range that starts on the 1st is compared with the same days of the month before; any other range with the same number of days just before it. Weeks start on Monday.
- **Bills:** the same photo is never sent twice or added twice. Deleting the expense also forgets its bill.
- **Lock:** uses the phone's own fingerprint, face or PIN, when the app starts and after a minute away. The database itself is not encrypted by the app; Android keeps it private to the app.
- **Ready for sync:** ids are unique across phones, every row has `updated_at`, and `deleted_records` remembers deletions.
