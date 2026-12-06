# Susu Circle API

Express REST API for the Susu Circle savings group app, backed by MongoDB and Mongoose with JWT authentication and group ownership checks.

## Tech Stack

- Node.js (ES Modules, `"type": "module"`)
- [Express](https://expressjs.com/)
- [Mongoose](https://mongoosejs.com/) for MongoDB schemas and queries
- [cors](https://github.com/expressjs/cors)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) for password hashing
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) for JWT tokens
- [dotenv](https://github.com/motdotla/dotenv) for loading `.env`

## Folder Structure

```text
susu-circle-api/
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── contributionsController.js
│   ├── groupsController.js
│   └── membersController.js
├── middleware/
│   ├── errorHandler.js
│   ├── findGroup.js
│   ├── logger.js
│   ├── notFound.js
│   ├── requireAuth.js
│   ├── requireGroupOwner.js
│   ├── validateContribution.js
│   └── validateGroup.js
├── models/
│   ├── Contribution.js
│   ├── Group.js
│   ├── Member.js
│   └── User.js
├── routes/
│   ├── auth.js
│   ├── contributions.js
│   ├── groups.js
│   └── members.js
├── test/
│   ├── auth.test.js
│   ├── contributions.test.js
│   ├── groups.test.js
│   ├── helpers.js
│   ├── setup.js
│   └── totals.test.js
├── utils/
│   ├── asyncHandler.js
│   ├── httpError.js
│   ├── jwt.js
│   ├── totals.js
│   └── validators.js
├── .env.example
├── .gitignore
├── app.js
├── package.json
├── package-lock.json
├── README.md
├── server.js
└── vitest.config.js
```

## Getting Started

1. **Create a free MongoDB Atlas cluster** at [cloud.mongodb.com](https://cloud.mongodb.com):
   - Create an M0 free-tier cluster.
   - Add a database user (username and password).
   - Allow network access (e.g. `0.0.0.0/0` for development or your current IP).
   - Copy your connection string (`mongodb+srv://...`).

2. **Install dependencies:**

   ```bash
   cd susu-circle-api
   npm install
   ```

3. **Create a `.env` file** (never committed to git — listed in `.gitignore`) from `.env.example`:

   ```env
   PORT=4000
   JWT_SECRET=replace-with-a-long-random-secret
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/susu-circle?retryWrites=true&w=majority
   ```

4. **Start the server:**

   ```bash
   npm run dev
   ```

`connectDB()` runs before `app.listen(...)` so the server only starts after MongoDB is connected. The server listens on `http://localhost:4000` by default.

## Testing

The API uses **Vitest** and **Supertest** against an isolated `susu-test` database (never touching development or production data).

### How to Run the Tests

1. _(Optional)_ Set `MONGO_URI_TEST` in `susu-circle-api/.env` to a test database whose name ends in `-test` (for example `.../susu-test?retryWrites=true&w=majority`). If `MONGO_URI_TEST` is not set, `test/setup.js` automatically starts an in-memory `susu-test` MongoDB instance.
2. Run the suite from `susu-circle-api`:

   ```bash
   npm test
   ```

### What the Tests Cover

- **Unit tests (`test/totals.test.js`)**: Tests `calculateContributionTotal` with standard amounts, empty/null inputs, floating-point rounding (`10.1 + 20.2 === 30.3`), and invalid/non-positive values.
- **Auth (`test/auth.test.js`)**: Registration (`201`), duplicate email rejection (`409`), login (`200`), invalid password rejection (`401`), and unauthenticated route protection (`401`).
- **Groups & Health (`test/groups.test.js`)**: `/health` check (`200`), group creation (`201`), paginated listing (`200`), `/groups/mine` filtering, owner updates (`PATCH`), cascade deletion (`DELETE`), plus failure paths (`400` validation, `403` non-owner, `400` malformed ObjectId, `404` missing group).
- **Contributions (`test/contributions.test.js`)**: Creating contributions (`201`), listing by group (`GET /contributions?groupId=...`), server-computed `totalSaved` (`GET /groups/:id/contributions`), deleting contributions (`204`), and failure paths (`400` invalid amount, `404` missing group, `400` bad ObjectId).
- **Isolation (`test/setup.js`)**: Empties every collection in `susu-test` after each test (`afterEach`) and uses `getToken` (`test/helpers.js`) for authenticated requests.

### Scripts

| Script  | Command                  | Description                       |
| ------- | ------------------------ | --------------------------------- |
| `dev`   | `node --watch server.js` | Starts the server in watch mode   |
| `start` | `node server.js`         | Starts the server                 |
| `test`  | `vitest run`             | Runs the Vitest + Supertest suite |

## Models

- **`User`** (`models/User.js`): `name` (required), `email` (required, unique, lowercase), `passwordHash` (required), `timestamps`
- **`Group`** (`models/Group.js`): `ownerId` (ObjectId ref `User`, required), `name` (required), `amount` (Number > 0, required), `frequency` (`'weekly'` | `'monthly'`, default `'weekly'`), `startDate` (YYYY-MM-DD, default today), `timestamps`
- **`Member`** (`models/Member.js`): `groupId` (ObjectId ref `Group`, required), `name` (required), `paid` (Boolean, default `false`), `timestamps`
- **`Contribution`** (`models/Contribution.js`): `groupId` (ObjectId ref `Group`, required), `memberId` (ObjectId ref `Member`, default `null`), `memberName` (required), `amount` (Number > 0, required), `date` (YYYY-MM-DD, default today), `timestamps`

## Middleware

1. **`logger`** (`middleware/logger.js`): Global request logger recording method, URL, status code, and duration.
2. **`requireAuth`** (`middleware/requireAuth.js`): Protects every `POST`, `PATCH`, and `DELETE` route on `/groups`, `/members`, and `/contributions`. Expects `Authorization: Bearer <token>`, verifies the JWT with `JWT_SECRET`, attaches `req.user`, or forwards `401`.
3. **`findGroup`** (`middleware/findGroup.js`): Validates `:id` as a MongoDB ObjectId (`400` if malformed), looks up the group with `Group.findById`, and attaches `req.group` or forwards `404`.
4. **`requireGroupOwner`** (`middleware/requireGroupOwner.js`): Runs on `PATCH /groups/:id` and `DELETE /groups/:id`. Checks `String(req.group.ownerId) === String(req.user.id)` and forwards `403` for any other user.
5. **`validateGroup` / `validateGroupUpdate`** (`middleware/validateGroup.js`): Validates group payloads and attaches `req.validatedGroup` / `req.validatedGroupUpdate`.
6. **`validateContribution`** (`middleware/validateContribution.js`): Validates contribution payloads and checks group/member existence in MongoDB.
7. **`notFound`** (`middleware/notFound.js`) and **`errorHandler`** (`middleware/errorHandler.js`): Handle unknown routes (`404`), Mongoose `CastError`/`ValidationError` (`400`), duplicate keys (`409`), and centralized JSON error responses.

## Deployment

- **Live API URL:** `https://<your-render-service>.onrender.com` _(update after deploying on Render)_
- **Health Endpoint:** `GET /health` — returns `{ status, database, uptime }` (`200` when MongoDB is connected, `503` otherwise)

### Environment Variables

Set these in the Render dashboard (**Environment** tab) — never commit `.env` to GitHub:

| Variable     | Purpose                               | Production Value Notes                                                                               |
| ------------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `PORT`       | Port the HTTP server binds to         | Provided automatically by Render (fallback `4000` locally)                                           |
| `JWT_SECRET` | Secret key for signing/verifying JWTs | Generate a **new** random secret for production (separate from local dev)                            |
| `MONGO_URI`  | MongoDB Atlas connection string       | Point to the production database name `susu-prod` (e.g. `.../susu-prod?retryWrites=true&w=majority`) |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS   | Set to your Vercel production URL (and comma-separated preview URLs when testing branches)           |

### Render Web Service Settings

- **Root Directory:** `susu-circle-api`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`

### Seeding Production Data

Run the idempotent seed script against `susu-prod` (e.g. from your terminal with the production `MONGO_URI`, or via Render Shell):

```bash
npm run seed
```

This creates one test user (`demo@susucircle.app` / `SusuDemo123!`) and one sample group (`Sample Susu Circle`).

### Week 18 Deployment Checklist

- [x] `PORT` read from `process.env`, `start` script (`node server.js`), and `engines` field in `package.json`
- [x] `npm start` works locally
- [x] Project on GitHub with no `.env` file committed and `.env.example` listing every variable name
- [x] `GET /health` route reporting database connection status
- [ ] Production database `susu-prod` configured with a new production `JWT_SECRET`
- [ ] Render Web Service created with Root Directory `susu-circle-api`, Build Command `npm install`, Start Command `npm start`, and all env vars set
- [ ] Production data seeded (`npm run seed`: one test user and one sample group)
- [ ] Live URL verified in Thunder Client (register, login, create group, add contribution)
- [ ] README updated with the live Render URL
