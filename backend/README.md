# Snackify Backend

Minimal Express API to back Snackify with snacks, ratings, comments, and leaderboard data.

## Quick start

```bash
cd backend
npm install
npm run dev
# server defaults to http://localhost:4000
```

## Environment

- Node 18+ recommended
- `PORT` (optional) to change default port

## API overview

- `GET /api/health` — uptime check
- `GET /api/snacks` — list snacks with rating summary
- `GET /api/snacks/:id` — single snack with ratings summary + entries
- `POST /api/snacks` — create snack `{ name, country, description, type, imageUrl, photographer?, tags?, taste?, spiciness?, uniqueness? }`
- `GET /api/snacks/:id/ratings` — rating summary and entries
- `POST /api/snacks/:id/ratings` — add rating `{ taste, spiciness, uniqueness }`
- `GET /api/snacks/:id/comments` — list comments
- `POST /api/snacks/:id/comments` — add comment `{ text, author? }`
- `GET /api/leaderboard` — computed leaderboards (top rated, spiciest, most unique, by country, sweet foods)

## Data storage

- Persists to `backend/data/db.json` (auto-created on first run from `seed/snacks.json`)
- Runtime writes are ignored by git via `backend/.gitignore`

## Notes

- Ratings are averaged using the seeded counts plus submitted ratings.
- Leaderboard calculations mirror the front-end logic: overall average is the mean of taste, spiciness, and uniqueness.
- Static serving of the repo root is enabled for convenience; feel free to remove if you host frontend separately.

