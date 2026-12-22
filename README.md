# SecretSanta

Run a Secret Santa with friends anywhere. One person makes a room, everyone joins with a code, and the app draws the names. No accounts, no emails.

**Live:** https://azmanirshad.github.io/secret-santa/

![A room after the draw: room code, six participants, a countdown and links to the reveal, wishlist and chat](docs/images/room.jpg)

## Features

- **Rooms with a code:** the host sets a name, date, budget, currency and size limit, then shares a 6-character code or link.
- **Join with just a name:** no sign-up. An optional country shows where everyone is.
- **Private draw:** each person sees only who they are buying for. Hosts can remove people at any time; after the draw, names are redrawn automatically.
- **Wishlists:** add gift ideas for your own Secret Santa.
- **Room chat:** with the option to post as a Secret Santa and hide your name.
- **Get back in from any phone:** a room code plus a personal code (and a link) puts you back in your place, with your match and wishlist.
- **Private stats:** a daily count of visits and rooms created, with nothing stored about visitors.

| Private reveal | Getting back in from another phone |
|---|---|
| ![The reveal screen: You have Maria A., Spain](docs/images/reveal.jpg) | ![Four phone screens: invite pop-up, saving your codes, typing them on another phone, back in the room](docs/images/codes.jpg) |

## How it works

- **Frontend:** React 19 and Vite, hosted on GitHub Pages.
- **Backend:** Supabase (Postgres, anonymous guest sign-in, Realtime). There is no custom server.
- **Privacy is enforced in the database:** every table has Row Level Security, and every change goes through a `SECURITY DEFINER` function that checks the caller. A guest can only ever read their own match, their room and the wishlist they are allowed to see.
- **Return codes:** only a SHA-256 of a personal code is stored, and wrong codes are limited to 10 an hour per guest.
- **Data is deleted automatically:** rooms go 60 days after the exchange date, through a daily `pg_cron` job.
- The schema lives in [supabase/migrations/](supabase/migrations/).

## Run locally

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

Without Supabase keys, the app runs in **preview mode**: rooms are saved in this browser only, and the Join page offers a demo room with sample friends.

To connect Supabase:

1. Create a project at [supabase.com](https://supabase.com), and turn on **Authentication → Sign In / Providers → Anonymous sign-ins**.
2. Apply the migrations: `npx supabase link`, then `npx supabase db push`.
3. Put the Project URL and the **publishable** key in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

Never put a `service_role` or secret key in this repository or the frontend.

## Deploy

Every push to `main` builds and deploys to GitHub Pages ([.github/workflows](.github/workflows/)). The build reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the repository's Actions **variables**. If you rename the repository, change `base` in [vite.config.js](vite.config.js).

## Tests

```bash
npm run test:db     # every access rule, against the real migrations, in an in-memory Postgres (PGlite)
npm run test:live   # attack tests against the Supabase project in .env, using only the public key
```

Results are in [docs/legal/security-test-report.md](docs/legal/security-test-report.md).

## Privacy and legal

The Privacy Policy (`/#/privacy`) and Terms (`/#/terms`) read the operator details and retention periods from [src/lib/legal.js](src/lib/legal.js). The data protection file, breach plan and request procedures are in [docs/legal/](docs/legal/README.md).

## Credits

Idea and engineering by [Azman Irshad](https://azmanirshad.github.io/azman-portfolio/). UI/UX design and testing by Claude Code.
