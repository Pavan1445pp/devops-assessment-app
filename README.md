# devops-assessment-app

A small Node.js web service for the DevOps assessment. It shows a status page and a health check, and can
count visits in PostgreSQL. Your job is to deploy it, not to change it.

## Requirements

- Node.js 20 or newer, and npm
- Optional: PostgreSQL 13 or newer, for the visit counter

## Build and run

```sh
npm ci           # install exactly the versions in package-lock.json
npm run build    # compile TypeScript from src/ into dist/
npm start        # run dist/server.js
```

`npm test` builds the app and runs its tests.

## Settings

The app reads its settings from environment variables only. `.env.example` lists them. The app does not
read a `.env` file by itself: how the variables reach the process is up to you.

| Variable | Required | Default | Meaning |
| --- | --- | --- | --- |
| `APP_SECRET` | yes | none | A random value of at least 16 characters. The app refuses to start without it. |
| `PORT` | no | `3000` | The port the app listens on. |
| `HOST` | no | `127.0.0.1` | The address the app listens on. The default accepts connections from the same machine only. |
| `APP_ENV` | no | `development` | A label shown on the status page, for example `production`. |
| `DATABASE_URL` | no | none | A PostgreSQL connection string, `postgres://user:password@host:5432/dbname`. Turns on the visit counter; the app creates its table itself. |

If a setting is missing or wrong, the app prints what is wrong and exits with code 1.

## Endpoints

| Path | Returns |
| --- | --- |
| `/` | The status page: version, environment, server name, uptime, the protocol the visitor used, the visitor's address, the visit count and a fingerprint of the secret |
| `/health` | `200` with `{"status":"ok",...}`; `503` if a database is configured but unreachable |

The status page shows the protocol and address the visitor used. Behind a reverse proxy on the same machine, the
app trusts the proxy's `X-Forwarded-For` and `X-Forwarded-Proto` headers, so the page shows the real visitor and
`HTTPS` when the proxy passes them on.

## Logs

The app writes one JSON line per request to standard output, and errors to standard error. It writes no log
files itself.

## Stopping

On `SIGTERM` or `SIGINT` the app stops accepting connections, finishes the requests in progress and exits.
