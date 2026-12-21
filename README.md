# Ghibli Worlds

A narrative single-page experience built on the [Studio Ghibli API](https://ghibliapi.vercel.app), enriched with Wikidata/Wikipedia (extra films) and AniList (characters). Visitors scroll through an introduction, the films, and the directors. Registered users can **Save** or **Favorite (★)** films and characters, add notes and ratings, and manage them in **My Collection**.

**Stack:** Laravel 12 · Inertia 2 · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · PostgreSQL · Pest

Repository: https://github.com/luschx/ghibli_worlds

---

## Requirements

- PHP 8.2+ (with `pdo_pgsql`, `mbstring`, `xml`, `curl` extensions)
- Composer 2
- Node.js 20+ and npm
- PostgreSQL 14+

## Setup

```bash
# 1. Clone
git clone https://github.com/luschx/ghibli_worlds.git
cd ghibli_worlds

# 2. Install dependencies
composer install
npm ci

# 3. Environment
cp .env.example .env        # Windows PowerShell: copy .env.example .env
php artisan key:generate
```

### 4. Create the database

Create an empty PostgreSQL database (default name `ghibli_worlds`):

```bash
psql -U postgres -c "CREATE DATABASE ghibli_worlds;"
```

Then open `.env` and set your credentials:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=ghibli_worlds
DB_USERNAME=postgres
DB_PASSWORD=your_password_here
```

> Never commit `.env`; it contains your database password.

### 5. Migrate (and optionally seed)

```bash
php artisan migrate
php artisan db:seed         # optional: creates test@example.com (password: "password")
```

The `sessions` and `cache` tables are created by the migrations, because `.env.example` uses `SESSION_DRIVER=database` and `CACHE_STORE=database`.

### 6. Run

Two terminals:

```bash
php artisan serve           # http://127.0.0.1:8000
npm run dev                 # Vite dev server
```

Or build once for production-style assets: `npm run build`.

Open http://127.0.0.1:8000. You can browse the journey without an account; register or log in to save and favorite.

## Tests and code style

```bash
php artisan test            # Pest; uses in-memory SQLite, external APIs are faked
npm run build               # production build
./vendor/bin/pint           # PHP formatting
npm run lint                # ESLint
```

GitHub Actions runs the tests and linters on every push (`.github/workflows`).

---

## Features

| Area | What it does |
|---|---|
| Narrative journey (`/`) | Intro, The Films, The Directors, with animated transitions |
| Auth | Register, login, logout, password reset, profile and password settings (Laravel starter kit) |
| Favorites CRUD | Save / star films and characters, edit notes, rate, remove. Routes require login and users can only change **their own** records (403 otherwise) |
| My Collection (`/favorites`) | Favorites and Saved sections |
| Validation | Server-side validation on every write; errors shown inline |

## Data sources, caching and fallback

| Source | Used for | Cache |
|---|---|---|
| Ghibli API | Films, people, locations, species, vehicles | 24 h. Ghibli data rarely changes, so a day keeps pages fast without going stale |
| Wikidata SPARQL | Extra Ghibli films not in the Ghibli API (ids prefixed `wd-`) | Cached |
| AniList GraphQL | Characters for films | Per-film cache; misses cached for 1 day; requests throttled and 429-aware |

**Failure handling (`GhibliService`):**
1. Fresh cache (24 h) is used first.
2. On API failure a failure flag backs off for 60 s so the page is not slowed by repeated timeouts.
3. A permanent "stale" copy of the last good response is served if available.
4. Otherwise it falls back to seed JSON in `database/seeders/data/ghibli/`.

The journey page therefore still loads when every external API is down (covered by a test).

### Preparing the offline demo

Open the journey once while online so films, extras and characters are cached in the database, then test with Wi-Fi off. Ghibli data has a bundled seed fallback; AniList and Wikidata data only exists once cached, so warm it first.

## Sessions, cookies and requests

- Laravel stores the session in the `sessions` table (`SESSION_DRIVER=database`). The browser keeps only an encrypted session cookie (`laravel_session`) containing an id, never the user data.
- A second cookie, `XSRF-TOKEN`, carries the CSRF token that Inertia/Axios send back as a header on every state-changing request (POST/PATCH/DELETE).
- "Remember me" adds a long-lived `remember_web_…` cookie.
- Inertia sends the first visit as a normal HTML request, then navigations as XHR requests (`X-Inertia` header) that return JSON props.

## Project structure (key files)

```
app/Services/GhibliService.php        Ghibli API + cache + fallback
app/Services/ExtraFilms.php           Wikidata extra films
app/Services/AniListCharacters.php    AniList characters, throttling
app/Services/DirectorProfiles.php     Director info
app/Http/Controllers/JourneyController.php
app/Http/Controllers/FavoriteController.php
app/Models/Favorite.php
resources/js/pages/journey.tsx        Narrative page
resources/js/pages/favorites/index.tsx
resources/js/pages/settings/*.tsx
tests/Feature/                        Pest tests
```

## Credits and AI disclosure

- Data: [Studio Ghibli API](https://ghibliapi.vercel.app), [Wikidata](https://www.wikidata.org), [AniList](https://anilist.co).
- Base: Laravel React starter kit (auth and settings scaffolding), shadcn/ui components.
- AI assistance: Claude (Anthropic) was used for code generation, debugging and review.
- Studio Ghibli names and imagery belong to their respective owners; this is a non-commercial student project.
