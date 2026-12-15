# FinSync MongoDB & Gemini AI Setup Guide

## MongoDB Configuration
- **Connection URI:** `mongodb://localhost:27017/FinSync`
- **Database Name:** `FinSync`
- **Edition:** MongoDB 8.2.2 Community (Standalone)

### Collections Managed by `@finsync/db`
- `users` — Registered user profiles & hashed credentials
- `families` — Multi-tenant family workspaces
- `family_members` — Family member profiles, roles, allowances, spending limits, and permission overrides
- `categories` — Income and expense categories
- `accounts` — Bank accounts, cash vaults, and wallets (stored in integer paise)
- `transactions` — Income, expense, and internal transfer ledger entries
- `budgets` — Monthly/weekly family budgets and category allocations
- `savings_goals` — Family savings goals and progress
- `expense_requests` — Member spending requests & approval workflow
- `recurring_transactions` — Recurring bills & subscriptions
- `approval_rules` — Threshold-based approval rules
- `notifications` — User notifications
- `audit_logs` — Immutable family audit trail
- `loans` — Loans & EMI schedule tracking
- `investments` — Investment portfolio assets
- `shared_expenses` — Split bills & share settlements
- `invitations` — Family invitation codes & links
- `allowances` — Allowance rules

### Useful Commands
```bash
# Check MongoDB connection & collection document counts
npm run db:check

# Seed initial Vignesh Family demo workspace into FinSync
npm run db:seed

# Start Backend API (port 5000) + Frontend (port 5173)
npm run dev
```

## Gemini Mini Chatbot (`MiniFinBot` & `AiAdvisorPage`)
- Server-side endpoint: `POST /api/ai/chat`
- Status endpoint: `GET /api/ai/status`
- API key is read strictly on the backend from `GEMINI_API_KEY` in `.env` (never exposed to browser JavaScript).
- Default model: `GEMINI_MODEL=gemini-3.5-flash-lite` (with automatic fallback).
