# FinSync — System Architecture & Folder Organization

FinSync is organized into modular workspaces under the root monorepo:

```
FInSync/
├── frontend/                 # React 19 + TypeScript + Vite Client Application
│   ├── public/               # Static icons & favicon
│   ├── src/
│   │   ├── assets/           # Static images & SVGs
│   │   ├── components/
│   │   │   ├── auth/         # Login, Register, Email Verification, ProtectedRoute
│   │   │   ├── chat/         # MiniFinBot floating Gemini AI chatbot
│   │   │   ├── layout/       # TopMenubar, DesktopSidebar, MobileBottomNav
│   │   │   └── modals/       # Workspace action modals
│   │   ├── context/          # AuthContext, FamilyContext, FamilyFinanceContext
│   │   ├── data/             # Demo seed fallback data
│   │   ├── features/         # Feature modules (dashboard, transactions, budgets, loans, etc.)
│   │   ├── firebase/         # Auth service wrapper (MongoDB-first with legacy fallback)
│   │   ├── router/           # Client-side router
│   │   ├── services/         # mongoDataService, api.ts, legacy supabase/firebase services
│   │   ├── styles/           # index.css, App.css
│   │   ├── types/            # TypeScript domain contracts
│   │   └── utils/            # Currency paise math, financial engine, RBAC permissions
│   ├── index.html
│   ├── package.json
│   ├── tsconfig*.json
│   └── vite.config.ts        # Proxies /api -> http://127.0.0.1:5000
│
├── backend/                  # Express + TypeScript REST API Server
│   ├── src/
│   │   ├── config/           # Environment & database initialization
│   │   ├── controllers/      # Route controllers (auth, workspace, transactions, accounts, budgets, goals, requests, members, financeModules, ai, health)
│   │   ├── middleware/       # JWT auth middleware & error handlers
│   │   ├── routes/           # Modular Express router mounted at /api
│   │   ├── services/         # Workspace hydration, atomic balance adjustments, audit logging
│   │   └── server.ts         # Express server entrypoint
│   ├── package.json
│   └── tsconfig.json
│
├── db/                       # Dedicated MongoDB Layer (localhost:27017/FinSync)
│   ├── connection/           # Mongoose connection pooling & stats helper
│   ├── models/               # 18 Mongoose models & indexes
│   ├── seeds/                # Demo seed data & idempotent seed runner
│   ├── scripts/              # Connection diagnostic script (checkConnection.ts)
│   ├── legacy/               # Archived Firebase / Firestore / migration artifacts
│   ├── index.ts
│   └── package.json
│
├── docs/                     # Architecture & MongoDB documentation
├── .env                      # Local environment variables (MongoDB, JWT, Gemini API key)
├── .env.example              # Safe environment variable template
└── package.json              # Root workspace scripts (dev, build, lint, db:check, db:seed)
```
