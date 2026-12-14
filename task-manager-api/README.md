# Task Manager API

## Run locally

```bash
cp .env.example .env
cp .env.example .env
docker compose up -d postgres
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The API listens on `http://localhost:3000`; health is available at `GET /health`.
Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to independent random values in `.env`; startup fails if either is missing or empty.
Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to independent random values in `.env`; startup fails if either is missing or empty.

## Web app

The React/Vite app lives beside this API project in `../frontend` and runs separately.
Install its dependencies once, then use the API project's convenience commands:

```bash
npm ci --prefix ../frontend
npm run web:dev
```

Open `http://localhost:5173`. Vite proxies `/auth`, `/tasks`, and `/health` to the local API.
For a production build, set `VITE_API_URL` to the public API origin and run `npm run web:build`.
Set `WEB_ORIGIN` on the API to the deployed frontend origin (or comma-separated origins) to allow browser requests.

## Test

```bash
npm run format:check
npm run test:coverage
npm run format:check
npm run web:test
npm run lint
npm run build
npm run web:build
```

Backend Jest and frontend Vitest coverage each enforce at least 80% line coverage.
API integration tests use PostgreSQL, so start the local database and configure `DATABASE_URL` before running them.
API integration tests use PostgreSQL, so start the local database and configure `DATABASE_URL` before running them.
