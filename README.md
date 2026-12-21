# SecretSanta 2026

A cross-country Secret Santa web app. This starter includes the first responsive landing-page design and the deployment scaffold. Room, draw, wishlist, chat and tracking features are added in subsequent implementation stages.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A GitHub account
- A free Supabase project for multiplayer features

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Without Supabase keys the app runs in **preview mode**: rooms are saved in this browser only, and a demo room with sample friends is available from the Join page.

## Connect Supabase (Stage 3)

1. Create a free project at [supabase.com](https://supabase.com) (for example `secret-santa-2026`).
2. **Authentication → Sign In / Providers → Anonymous sign-ins**: turn it **on**. Guests use this instead of accounts. Turning on CAPTCHA (Authentication → Attack Protection) is recommended before sharing the site widely.
3. **SQL Editor → New query**: paste all of [`supabase/migrations/20261221000000_init.sql`](supabase/migrations/20261221000000_init.sql) and run it once.
4. **Project Settings → API**: copy the Project URL and the `anon` / publishable key into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Restart `npm run dev`. The yellow preview banner disappears.

To test a room alone, open it in several browsers or private windows (each is a separate guest). While running `npm run dev`, hosts also get an **Add sample friends** button.

## GitHub Pages

1. Create a **public** GitHub repository named `secret-santa`.
2. Push this project to the `main` branch.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, select **GitHub Actions**.
5. The included workflow builds and deploys on every push to `main`.
6. Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as `.env`).
7. The site URL will be `https://YOUR-USERNAME.github.io/secret-santa/`.

If you choose a different repository name, update the `base` value in `vite.config.js` to match it (the path must start and end with `/`).

## Security notes

- Never put a Supabase `service_role` key in this frontend repository.
- The browser may use only the Supabase publishable/anon key, with Row Level Security enabled on every exposed table.
- Private assignments must be returned through a carefully permission-checked database function or equivalent server-side operation; do not download all pairings to the browser.
- Guest access uses Supabase anonymous sign-in. A guest's browser storage is their session; clearing browser data or switching devices can lose access unless a recovery flow is added.
- GitHub Pages is static hosting. Supabase provides the database and backend capabilities.

## Security tests

```bash
npm run test:db     # every access rule, against the real migrations, in an in-memory Postgres
npm run test:live   # attack tests against the Supabase project in .env (public key only)
npm audit
```

Results are recorded in [docs/legal/security-test-report.md](docs/legal/security-test-report.md).

## Privacy and legal

The Privacy Policy (`/#/privacy`) and Terms (`/#/terms`) read the operator's name, contact email
and retention periods from [src/lib/legal.js](src/lib/legal.js). The data protection file, breach plan and
request procedures are in [docs/legal/](docs/legal/README.md).

## Planned features

- Rooms, invite codes and guest participants
- Private, locked Secret Santa draw with exclusions
- Wishlists and gift ideas
- Anonymous chat
- Gift status tracking and budget tools
- Local-time event display and multi-currency support
- Reveal-day identity reveal and festive animations
