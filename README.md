# Full Stack User Authentication System

A full stack user authentication system built with **Next.js (App Router, TypeScript)**, **NestJS**, **Prisma**, and **PostgreSQL**.

## Features

- User registration with unique email validation and `bcrypt` password hashing
- Login with short-lived JWT access token (15m) and long-lived refresh token (7d)
- `httpOnly` cookie storage for tokens (with Bearer token fallback for API/Swagger clients)
- Refresh token hashing (`SHA-256`) and persistence in PostgreSQL for revocation and rotation
- Logout that revokes the refresh token in the database and clears auth cookies
- Protected frontend routes (`/dashboard`, `/profile`) guarded by Next.js middleware and client auth guard
- Global auth state managed with Zustand and transparent token refresh on `401`
- Swagger API documentation at `/api/docs`

## Project Structure

```
.
├── backend/                # NestJS REST API + Prisma + PostgreSQL
│   ├── prisma/             # Schema and SQL migrations
│   └── src/
│       ├── auth/           # Register, login, refresh, logout, JWT strategy/guard
│       ├── users/          # User queries and /users/me profile endpoint
│       └── prisma/         # PrismaService module
├── frontend/               # Next.js (App Router) + Zustand + Tailwind CSS
│   └── src/
│       ├── app/            # /, /login, /register, /dashboard, /profile
│       ├── components/     # Navbar, AuthGuard
│       ├── lib/            # Fetch wrapper with automatic token refresh
│       ├── store/          # Zustand auth store
│       └── middleware.ts   # Route protection
└── docker-compose.yml      # Local PostgreSQL instance
```

## Prerequisites

- Node.js 20+
- Docker (for PostgreSQL) or a local PostgreSQL 16+ instance

## Getting Started

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Configure and Run the Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run start:dev
```

The API runs on `http://localhost:3001` and Swagger docs are available at `http://localhost:3001/api/docs`.

### 3. Configure and Run the Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default / Example |
| --- | --- | --- |
| `PORT` | Backend server port | `3001` |
| `NODE_ENV` | Environment mode (`development` / `production`) | `development` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:3000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres_password@localhost:5433/auth_db?schema=public` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens | *(set a strong secret)* |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | *(set a strong secret)* |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |

### Frontend (`frontend/.env.local`)

| Variable | Description | Default |
| --- | --- | --- |
| `BACKEND_URL` | Backend base URL used by Next.js `/api/*` rewrites | `http://localhost:3001` |

## Running Tests and Linting

```bash
# Backend unit tests & lint
cd backend
npm test
npm run lint

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```

## Architecture & Trade-offs

- **Next.js App Router + API Rewrites**: Proxying `/api/*` through `next.config.ts` keeps auth cookies first-party on `localhost:3000`, avoids CORS issues, and lets Next.js middleware inspect cookie presence before rendering protected pages.
- **httpOnly Cookies + Refresh Token Rotation**: Storing JWTs in `httpOnly` cookies prevents XSS token theft (no `localStorage` usage). Refresh tokens are hashed with SHA-256 before being stored in `refresh_tokens`, and each refresh rotates the token and revokes the previous one.
- **Prisma + PostgreSQL**: Provides type-safe queries and reproducible SQL migrations (`prisma/migrations`).
