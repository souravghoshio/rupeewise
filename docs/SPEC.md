# RupeeWise requirements

Condensed from the original brief. Phases 1 and 2 are complete and described in README.md.

INR only at first. No bank integration. Never ask for or store bank logins, card PINs or OTPs.

## Phase 2: Core finance

**API**, with pagination, validation and proper status codes:
- `GET/POST /accounts`, `GET/PATCH/DELETE /accounts/{id}`
- `GET/POST /transactions`, `GET/PATCH/DELETE /transactions/{id}`
- `GET/POST /categories`, `PATCH/DELETE /categories/{id}`
- `GET/POST /transfers`

**Accounts:** add, edit, archive. Types: savings, current, cash, digital wallet, other. Fields: name, bank name (optional for cash and wallets), type, opening balance, currency, created date, active status. Show derived balances.

**Income:** amount, category, account and date required; description optional. Add, edit, delete, filter.

**Expenses:** amount, parent category, payment account and date required; subcategory, description and merchant optional.

**Categories:** defaults are created at sign-up. Custom categories and subcategories (two levels only).

**Transactions screen:** one list of income and expenses with a clear credit/debit distinction. Search; filter by date range, account, category and type; sort by newest, oldest and amount; view details, edit, delete.

**Transfers:** decrease the source and increase the destination; never count as income or expense.

**Navigation:** a prominent Add Transaction action reachable from the main interface.

## Phase 3: Dashboard and analytics

**API:** `GET /analytics/summary`, `/analytics/category-breakdown`, `/analytics/income-expense`, `/analytics/trends`

**Dashboard:** total balance; income, expenses and net savings for a selectable month; category spending chart; income versus expense chart; recent transactions; quick actions for Add Income, Add Expense, Add Account and Scan Bill.

**Analytics:** monthly expenses by category, income versus expenses, spending trend, category comparison, savings trend, top categories. Monthly, weekly and custom ranges.

Every figure comes from the database. Handle empty data.

## Phase 4: AI bill scanner

**API:** `POST /receipts/upload`, `GET /receipts/{id}`, `POST /receipts/{id}/confirm`

Capture or pick an image, send it to the backend, extract merchant, date, total, tax, line items and a suggested category, show an editable review screen, and create the expense only after the user confirms.

- Never save an unconfirmed expense automatically.
- Handle poor images and failed extraction. Validate the total. Avoid duplicate receipts.
- Store receipt metadata and extraction status.
- Keep the OCR/AI provider behind a replaceable service interface. No hardcoded API keys.
- The rest of the app must not depend on this feature.

## Phase 5: Testing and refinement

Validate all calculations; test authentication, user isolation, transfers, edits and deletions, and edge cases; improve responsiveness, error handling and loading states.

## Design

Clean, premium and minimal, with rounded cards, consistent spacing and clear icons. No heavy gradients or shadows. Light mode first; dark mode later. Tokens are in `frontend/constants/theme.ts`.
