# Sweety – Blood Glucose Tracker

A small full-stack app for keeping track of up to four daily blood glucose readings, with daily, month-to-date and previous-month summaries. Built with React + Vite, Node.js/Express and PostgreSQL. Each reading belongs to the signed-in user.

## What you need

- Node.js 20 or newer and npm
- PostgreSQL 14 or newer, running locally
- A terminal (PowerShell on Windows works)

## First-time setup

1. Install PostgreSQL from [postgresql.org/download](https://www.postgresql.org/download/) if it is not installed. During setup, note the password you choose for the `postgres` user.
2. Create a database named `sweety`. In pgAdmin, right-click **Databases → Create → Database**, enter `sweety`, and save. Alternatively, use `createdb -U postgres sweety` in a terminal.
3. In the project root, copy `.env.example` to `.env` and edit `DATABASE_URL` to use your PostgreSQL username and password. For example: `postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety`. Change `JWT_SECRET` to a long private random string. `.env` is ignored by git; never commit it.
4. Install dependencies from the project root:

   ```powershell
   npm run install:all
   ```

5. Create the database tables:

   ```powershell
   npm --prefix server run db:init
   ```

   The server loads the project-root `.env` automatically, so these commands can be run directly in PowerShell without setting `DOTENV_CONFIG_PATH`.

   Sample data is optional and for a **local database only**. To seed it, edit your local `.env`: set `ALLOW_DEMO_SEED=true`, set a demo email ending in `.test`, and choose a unique password with at least 16 characters. Then run `npm --prefix server run db:seed`. The script refuses remote database URLs, resets readings for that local demo account when rerun, and never prints its password.

   If you ran an older version of the seed script against a hosted database, check its `users` table for the old shared demo account `demo@sweety.local`. If that seeded account exists, delete that account in pgAdmin; its sample readings are deleted with it. Do not delete other users.

## Run the app

From the project root, start both the API and frontend:

```powershell
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://localhost:4000> and has a health check at `/api/health`. Create your own account. If you opted into local seeding, sign in with the credentials you chose privately in your local `.env`.

## Publish the frontend with GitHub Pages

GitHub Pages publishes static files. It can host the built React frontend, but it does not run the Express API or PostgreSQL database. Those need a separate API and database host. This repository includes a GitHub Actions workflow for the frontend; the workflow expects the deployed API URL in the `VITE_API_URL` repository variable.

1. Deploy a PostgreSQL database and the API on a server host (for example, Render). For the API service, use this repository with **Root Directory** `server`, **Build Command** `npm ci`, and **Start Command** `npm start`.
2. Set these API service environment variables in the hosting dashboard:
   - `DATABASE_URL`: the database host's connection URL (use the private/internal URL if the API and database share a host).
   - `JWT_SECRET`: a new, long random secret. Do not reuse the example value.
   - `CLIENT_ORIGIN`: `https://naufil-shemle.github.io` (the site origin, without the repository path).
3. Initialize the hosted database once. For Render, copy the database's external URL into your local root `.env` as `DATABASE_URL` and run `npm --prefix server run db:init` from this project folder. Keep the URL private and never commit `.env`.
4. After the API is live, copy its base URL, such as `https://your-api.onrender.com` (omit `/api`). In GitHub, open **Settings → Secrets and variables → Actions → Variables**, add a repository variable named `VITE_API_URL` with that URL.
5. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
6. Push the `.github/workflows/pages.yml` workflow to the `main` branch. GitHub Actions builds and deploys the frontend at <https://naufil-shemle.github.io/sweety-blood-glucose-tracker/>. Check the **Actions** tab for the deploy result.

The `VITE_API_URL` variable is included in the public frontend build, so it must contain only the API address, never a password or secret. The API's `CLIENT_ORIGIN` must match the Pages site origin so browsers can make cross-origin API requests. The React app cannot save or load readings until the API and database are deployed and configured.

More details: [GitHub Pages with Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Render Express deployment](https://render.com/docs/deploy-node-express-app), and [Render environment variables](https://render.com/docs/configure-environment-variables).

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run client and server together |
| `npm --prefix server run dev` | Run just the API |
| `npm --prefix client run dev` | Run just the frontend |
| `npm --prefix client run build` | Build the frontend for production |
| `npm --prefix server test` | Run reading validation tests (no database needed) |
| `npm --prefix server run db:init` | Create/update the database tables |
| `npm --prefix server run db:seed` | Create/reset a local-only demo user and readings (requires explicit opt-in in `.env`) |

## API overview

- `POST /api/auth/register` and `POST /api/auth/login`
- Authenticated `GET /api/readings?date=YYYY-MM-DD&page=1&limit=20`, `POST /api/readings`, `PUT /api/readings/:id`, `DELETE /api/readings/:id`
- Authenticated `GET /api/reports?date=YYYY-MM-DD` (daily, month-to-date and previous month)

The API validates reading values (whole number, 40–600 mg/dl), dates, unique daily slots and the four-per-day cap. Passwords use bcrypt hashes. JWT bearer tokens protect reading and report endpoints, and SQL queries scope records to the authenticated account.

## Tests and screenshots

Run the backend validation unit tests with `npm --prefix server test`; they cover required values, range boundaries, whole numbers, calendar dates, slots and future dates. API integration tests against a disposable test database and React Testing Library form tests would be useful next steps. For the requested demo screenshots/recording, run the app, sign in, capture the daily view and reports, then save the files in `outputs/` before submitting.

## Notes

- **Assumptions:** Dates are calendar dates in the user's local timezone; readings have one of four fixed slots. Average values are rounded to one decimal. “Monthly” means the entire previous calendar month, even when the selected date is earlier in the current month.
- The seed script has no shared demo password and refuses to run against a remote database. Do not put demo credentials in GitHub or seed a hosted database.
- **With more time:** Add automated API and frontend tests, deployment and database migration guidance, rate limiting and refresh-token/session management, and a short captured product walkthrough. This assignment is a learning project, not a substitute for clinical advice.

## Submission checklist

- Create a public GitHub repository and make regular commits as you work; push the project after adding your own `.env`-free setup verification.
- Keep `.env` and real credentials out of git.
- Add screenshots or a 2–3 minute recording to `outputs/` before submitting.
