# Susu Circle — Operations Runbook

This runbook lets any teammate diagnose, repair, and roll back the live Susu Circle application without guesswork.

---

## 1. System Overview & Service Map

| Layer | Host | Source Directory | Purpose |
| --- | --- | --- | --- |
| **Frontend (SPA)** | Vercel | Root (`.`, `src/`) | React + Vite UI, Axios client (`src/api.js`) with `8000ms` timeout and `getWithRetry` for `GET` requests |
| **Backend (REST API)** | Render | `susu-circle-api/` | Express 5 API (`server.js`), request `logger`, `requireDb` 503 guard, central `errorHandler` |
| **Database** | MongoDB Atlas | `susu-circle-api/config/db.js` | Persistent storage for `User`, `Group`, `Member`, and `Contribution` models |

Key resilience protections in place:
- **Fail-fast startup:** `connectDB` exits with code `1` and a clear, secret-free message if `MONGO_URI` is missing or Atlas is unreachable.
- **Database 503 guard:** `requireDb` blocks `/auth`, `/groups`, `/members`, and `/contributions` with `503` when MongoDB is disconnected, instead of letting requests hang.
- **Read-only retries:** `getWithRetry` retries transient network/timeout/5xx errors up to 2 times for `GET` requests only (never `POST`, `PATCH`, or `DELETE`).
- **Safe production errors:** `errorHandler` returns a plain sentence for `500` errors in production and never leaks stack traces or secrets.

---

## 2. Health Checks & Log Inspection

Always check the API health endpoint before changing code:

1. Open `GET /health` on the Render service URL.
   - **Healthy (`200 OK`):**
     ```json
     { "status": "ok", "database": "connected", "uptime": 124 }
     ```
   - **Degraded (`503 Service Unavailable`):**
     ```json
     { "status": "degraded", "database": "disconnected", "uptime": 12 }
     ```
2. Open **Render → Service → Logs** to inspect request timing and errors:
   - Normal request line: `[2026-12-05T17:32:35.238Z] GET /groups 200 (14ms)`
   - Guarded DB outage line: `[2026-12-05T17:32:35.249Z] GET /groups 503 (0ms)`
   - Error line: `[2026-12-05T17:32:35.303Z] ERROR GET /groups?token=%5BREDACTED%5D -> 500: ...`
   - **Secret safety:** Request headers (`Authorization`), request bodies (`password`), sensitive query params, and MongoDB credentials are never logged or are automatically redacted.

---

## 3. Failure Triage & Repair Playbook

| Symptom Users See | Likely Cause | How to Verify | How to Repair |
| --- | --- | --- | --- |
| `"Could not reach the server..."` or `"The server took too long to answer..."` + **Try again** button | Render free-tier cold start (>8s) or `VITE_API_URL` misconfigured | Hit `/health` directly; check Browser DevTools → Network | Wait 15s and click **Try again**; if `/health` works but browser fails, fix `VITE_API_URL` in Vercel and redeploy |
| `"The database is temporarily unavailable. Please try again in a moment."` (`503`) | MongoDB Atlas paused, IP allowlist blocked, or bad `MONGO_URI` | `/health` returns `503` with `database: "disconnected"` | Check MongoDB Atlas cluster status and Network Access (`0.0.0.0/0` for Render); verify `MONGO_URI` in Render and restart service |
| Browser Console shows CORS error or `403 Origin ... not allowed by CORS` | `CLIENT_URL` on Render does not match the Vercel production or preview URL | Check `Origin` header in DevTools Network tab | Add the exact Vercel URL (with `https://`, no trailing slash) to `CLIENT_URL` on Render (comma-separated) and save |
| `"Invalid or expired token."` (`401`) on writes | User JWT expired (7-day TTL) or `JWT_SECRET` rotated on Render | Check `/auth/login` works and returns a new token | Ask user to log out and log back in; confirm `JWT_SECRET` on Render was not changed accidentally |
| `"Something went wrong on our end. Please try again in a moment."` (`500`) | Unhandled exception in an API route | Check Render Logs for the `ERROR METHOD /path -> 500` line | Inspect the logged error message, fix the bug or bad data, push to `main`, or roll back (Section 4) |

---

## 4. Rollback & Redeploy Procedures

- **Frontend Rollback (Vercel):**
  1. Open the Vercel project → **Deployments** tab.
  2. Locate the last known healthy production deployment.
  3. Click the **`...`** menu → **Promote to Production** (takes effect immediately without rebuilding).
- **Backend Rollback (Render):**
  1. Open the Render service → **Events** / **Deploys** tab.
  2. Click **Rollback to this deploy** on the last healthy deploy.
- **Git Rollback (Both):**
  1. Run `git revert <bad-commit>` on `main` and push to GitHub.
  2. Render and Vercel automatically rebuild and deploy the reverted commit.
- **Environment Variable Redeploys:**
  - Changing `VITE_API_URL` on Vercel **requires a rebuild/redeploy** because Vite bakes `VITE_*` variables into `dist/` at build time.
  - Changing `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, or `NODE_ENV` on Render triggers an automatic service restart.

---

## 5. Environment Variables (Names Only)

> Never commit `.env` files or paste real secrets, tokens, or connection strings into this runbook.

| Variable Name | Service | Required | Rebuild Needed? |
| --- | --- | --- | --- |
| `VITE_API_URL` | Vercel (Frontend) | Yes | Yes (baked at build time) |
| `PORT` | Render (Backend) | Auto-set by Render | No |
| `NODE_ENV` | Render (Backend) | Yes (`production`) | No (restart only) |
| `MONGO_URI` | Render (Backend) | Yes | No (restart only) |
| `JWT_SECRET` | Render (Backend) | Yes | No (restart only) |
| `CLIENT_URL` | Render (Backend) | Yes | No (restart only) |
