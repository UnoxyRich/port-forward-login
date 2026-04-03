# Port Forward Login

Mirror one local HTTP/HTTPS website behind username/password authentication with separate admin login and user management.

## What is implemented now

- Express backend with:
  - User and admin login
  - Admin user creation/listing/disable actions
   - Root login page on the backend (`/`)
  - Authenticated mirror proxy route (`/mirror/*`)
- Next.js frontend pages for:
  - User login
  - Admin login
  - Admin users management
  - Mirror launcher page
- SQLite persistence for users

## Quick start

Option A (interactive setup + start server):

- `./start.sh`

Option B (manual):

1. Copy env:
   - `cp .env.example .env`
2. Install dependencies:
   - `npm install`
3. Run your local target website (example: `http://127.0.0.1:8080`).
4. Start apps:
   - Backend: `npm run dev:server`
   - Frontend: `npm run dev:client`

Default ports:
- Backend: `http://localhost:4000`
- Frontend: `http://localhost:3000`

The backend root now serves the login page for unauthenticated visitors and proxies the upstream app from the same root after login, so visiting `http://localhost:4000` works for both the login screen and mirrored content.

## First login

On first backend start, the admin user from `.env` is created automatically if it does not exist.

- Admin username: `ADMIN_BOOTSTRAP_USER`
- Admin password: `ADMIN_BOOTSTRAP_PASS`

User flow on the backend port:

- Open `http://localhost:4000`
- Enter username and password on the login page
- On success, the server sets the session cookie and reloads `/`, which then proxies the upstream app

## API overview

- `POST /api/auth/login` (user/admin login)
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/admin/users` (admin only)
- `POST /api/admin/users` (admin only)
- `PATCH /api/admin/users/:id/status` (admin only)
- `ALL /mirror/*` (authenticated users)

## Security notes

- This MVP is single-upstream only via `UPSTREAM_ORIGIN`.
- Proxy destination is locked to prevent open-proxy abuse.
- Use HTTPS + secure cookies before internet exposure.
- Replace bootstrap admin password immediately.
