# Short links: web frontend

A React and TypeScript interface for the URL shortener API in the parent folder.

## Run locally

Start the backend from the repository root, in UTC so dates display correctly:

```bash
cp .env.example .env   # first time only, then set a password
docker compose up -d
./mvnw spring-boot:run -Dspring-boot.run.jvmArguments=-Duser.timezone=UTC
```

Then, in `frontend/`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server proxies `/api` to the backend.

If port 8080 is taken, run the backend elsewhere and tell both sides:

```bash
SERVER_PORT=8081 APP_BASE_URL=http://localhost:8081 ./mvnw spring-boot:run -Dspring-boot.run.jvmArguments=-Duser.timezone=UTC
VITE_API_PROXY_TARGET=http://localhost:8081 npm run dev
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e      # needs the backend running; first run: npx playwright install chromium
```

## Configuration

| Variable | Used by | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | frontend build | Backend address. Leave empty in development. |
| `VITE_API_PROXY_TARGET` | dev server | Backend behind the proxy, default `http://localhost:8080` |
| `APP_BASE_URL` | backend | Start of every short URL |
| `APP_CORS_ALLOWED_ORIGINS` | backend | Origins of the deployed frontend, comma separated |

## Limits of this version

- The API cannot list links, so "Recent links" is stored in this browser. It is not synced between devices, and clearing site data removes it. Removing an entry does not delete the link.
- Statistics are a total click count and the creation date.
- There are no accounts: anyone who knows a short code can see its statistics.
