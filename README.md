# FinSync (Family Finance Sync)

> **"One family, one shared financial workspace, controlled by the Family Head with role-based permissions."**

FinSync is a full-stack family financial management platform powered by **React + Vite + TypeScript** (`frontend/`), **Express + TypeScript** (`backend/`), **MongoDB 8.2.2 Community** (`db/` -> `mongodb://localhost:27017/FinSync`), and an integrated **Google Gemini AI Mini Chatbot** (`MiniFinBot` + `AI Advisor`).

---

## Organized Folder Structure

```
FInSync/
├── frontend/       # React + Vite + TypeScript UI, contexts, features, styles
├── backend/        # Express REST API server, auth, MongoDB controllers, Gemini AI proxy
├── db/             # Mongoose connection, 18 collection models, seeds, diagnostics, legacy DB files
├── docs/           # Architecture & MongoDB setup documentation
├── .env            # Local configuration (MongoDB URI, JWT secret, Gemini API key)
├── .env.example    # Environment template
└── package.json    # Monorepo workspace scripts
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/MONGODB_SETUP.md](docs/MONGODB_SETUP.md) for complete details.

---

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Verify MongoDB (localhost:27017/FinSync) connection
npm run db:check

# 3. Seed demo workspace into MongoDB FinSync (safe/idempotent)
npm run db:seed

# 4. Run both Backend (port 5000) & Frontend (port 5173)
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API & Health Check:** `http://localhost:5000/api/health`
- **MongoDB Compass URI:** `mongodb://localhost:27017/FinSync`
# FinSync
