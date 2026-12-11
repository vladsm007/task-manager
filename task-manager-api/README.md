# Task Manager API

## Run locally

```bash
docker compose up -d postgres
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The API listens on `http://localhost:3000`; health is available at `GET /health`.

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
npm run test:coverage
npm run web:test
npm run lint
npm run build
npm run web:build
```

Backend Jest and frontend Vitest coverage each enforce at least 80% line coverage.
