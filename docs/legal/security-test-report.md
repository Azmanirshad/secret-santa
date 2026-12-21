# Security test report

Re-run these tests before every release and whenever the database or the app changes how it uses
data. Add a new dated section at the top each time and keep the old ones.

How to run:

| Suite | Command | What it does |
|---|---|---|
| Database rules | `npm run test:db` | Loads every migration in `supabase/migrations/` into an in-memory Postgres and tests each access rule as different users |
| Live attack tests | `npm run test:live` | Uses only the public website key against the real Supabase project, like an attacker would. Creates one test room and deletes it afterwards |
| Supabase advisors | `npx supabase@latest db advisors --remote --level info` | Supabase's own security and performance linter |
| Dependencies | `npm audit` | Known vulnerabilities in npm packages |

---

## 21 December 2026: version 1.2 (visit counter, stats page, return links)

| Suite | Result |
|---|---|
| Database rules | **86 / 86 passed**. New: the visit counter can't be read or changed by visitors; the stats need the right key; room totals are counted; return links (only the owner can make one, the hash table is unreadable, a wrong link is refused, the place moves with its match and host powers, an old link stops working after a new one, a removed person's link stops working) |
| Live attack tests (production) | **75 / 75 passed** (9 new for return links) |
| Browser test (live site) | Guest makes a return link → a brand-new browser opens it and lands in the room as that guest ("Welcome back") → the old browser, once reloaded, is sent to the Join page. Stats page works with the private link; a wrong key shows nothing |

New stored data: `visit_counts` (one number per day for visits and rooms created; not personal), `stats_access`
(hash of the owner's stats key), `return_tokens` (hash of a participant's return link, deleted with them).

---

## 21 December 2026: version 1.1 (removing people after the draw)

Change: migration `20261221180000_remove_after_draw_and_bans.sql`. Hosts can remove people after the
draw (names are redrawn automatically, or the draw is cancelled if fewer than 3 remain). Removed
guests can't rejoin that room. Rooms count their draws so members are told when names were redrawn.

| Suite | Result |
|---|---|
| Database rules | **61 / 61 passed** (17 new: removal before/after draw, redraw is a valid derangement without the removed person, reopening below 3 people, blocked rejoin, the removed list is unreadable, the host can't be removed, the size limit can't go below the current headcount) |
| Live attack tests (production, after the migration) | **66 / 66 passed** (9 new, same areas) |
| Browser test (preview mode) | Remove before draw; remove after draw (confirmation explains the redraw, notice shown, "Check your new match"); remove down to 2 people cancels the draw; the room size limit shows "Full · 3 / 3" with a "Change the size limit" link |

New stored data: `room_bans` (room, removed guest's ID, time). It has no API access and is deleted with the room.
The data protection file has been updated.

---

## 21 December 2026: version 1.0 (pre-launch)

Tester: the operator, with Claude Code (AI coding assistant). Target: Supabase project
`rplzdbdmvjvlhnssqypd` (eu-west-1) and https://azmanirshad.github.io/secret-santa/.

### Summary

| Suite | Result |
|---|---|
| Database rules (both migrations) | **44 / 44 passed** |
| Live attack tests (production, after migration 2) | **57 / 57 passed** (an earlier run before migration 2: 54 / 55, only because `delete_room` wasn't deployed yet) |
| Supabase security advisors | No errors. Warnings reviewed below: all intended, or fixed in migration 2 |
| `npm audit` (all and production-only) | **0 vulnerabilities** |
| Secrets scan of the live website bundle and the Git history | **No secret keys** found. Only the public anon key; commits use the GitHub no-reply email |
| Content-Security-Policy check in Chrome | Fonts and Supabase load; requests to any other site are **blocked** |

### What was tested

**Visitors with no session (public key only)**: cannot read any table (rooms, participants,
matches, messages, anonymous-author records, wishlists, profiles); cannot create or preview rooms;
cannot insert rows; cannot run retention. GraphQL is disabled. The Auth admin API refuses the public
key (HTTP 403). The website key decodes to role `anon`, never `service_role`.

**Signed-in outsiders who know a room's internal ID**: cannot read its rooms, participants, messages,
wishlists or profiles; cannot send messages, change settings, remove people, close, delete, or draw;
cannot insert themselves directly; cannot join after the draw.

**Room members trying to exceed their rights**: cannot draw, change settings, remove others,
delete the room, update the rooms table directly, rename or delete other participants, forge
messages as someone else, write to another person's wishlist, store `javascript:` links, send
over-long messages, run retention, or write match rows.

**Secrecy of the draw**: each person (host included) sees exactly one match: their own. Outsiders
see none. Nobody can change or delete matches. The derangement holds over 200 redraws with no one
ever drawing themselves (database suite).

**Anonymous chat**: anonymous messages are stored without an author. Neither the host nor other
guests can find out who wrote them; only the author can.

**Wishlists**: only the owner and the person who drew them can see them.

**Deletion and retention (database suite)**: only the host can delete a room; deletion cascades to
participants, matches, messages and wishlists. Guests can't run retention. Retention deletes rooms
60 days after the exchange and guest sign-ins older than 7 days that are in no room, and keeps
recent guests.

### Supabase advisor findings and decisions

| Finding | Decision |
|---|---|
| Signed-in users can execute SECURITY DEFINER functions (`create_room`, `join_room`, `draw_names`, …) | **Intended.** These are the app's API. Each one checks `auth.uid()` and the caller's role in the room. EXECUTE is revoked from `anon`. |
| `public.rls_auto_enable()` executable by signed-in users | Supabase's event-trigger helper (it can't be called directly anyway). **Fixed:** EXECUTE revoked in migration 2. |
| "Anonymous access policies" on all tables | **Intended.** The app uses Supabase anonymous sign-in instead of accounts. Every policy is scoped to room membership, as tested above. |
| `realtime.messages` anonymous policy | False positive: the advisor matched the policy name on `public.messages`. There are no policies on `realtime.messages`. |
| Leaked password protection disabled | Not applicable: no passwords are used. |
| Unindexed foreign keys; per-row `auth.uid()` in one policy | Performance only. **Fixed** in migration 2 (indexes added; policy uses `(select auth.uid())`). |

### Changes made as a result of this review

- New migration `20261221120000_retention_and_deletion.sql`: host delete, daily retention job,
  advisor fixes.
- Fonts self-hosted (removes the visitor IP transfer to Google).
- Content-Security-Policy and referrer policy added to the production build.
- "Delete room permanently" added to Room settings.

### Outstanding

- [x] Migration 2 applied to production on 21 Dec 2026; `npm run test:live` re-run: 57 / 57 passed.
- [x] `secretsanta-retention` job confirmed in `cron.job` (daily 03:17 UTC, active).
- [x] All test data deleted from production on 21 Dec 2026: 4 test rooms and 16 test guest
      sign-ins. Afterwards the database held 0 rooms, 0 participants, 0 messages, 0 wishlist
      items and 0 users.
- [x] Switched the website to the new publishable key (`sb_publishable_…`) and **disabled the
      legacy JWT keys** (old `anon` and `service_role`). Checked afterwards: the old anon key is
      refused (HTTP 401), the new key works, `npm run test:live` 57 / 57 passed, and a live browser
      test (create room → second guest joins → host deletes room → "Room not found") succeeded.

### Known limitations (accepted)

- **Lost browser = lost access.** There are no accounts, so access can't be recovered. This is a
  deliberate privacy trade-off, and users are told about it in the FAQ and Terms.
- **Room codes are 6 characters.** Guessing one only lets someone see the room's name and
  headcount, and join before the draw (which the host can see and undo). It doesn't reveal any
  data. Supabase limits how many guest sign-ins each IP address can create per hour, which slows down guessing.
- **GitHub Pages can't send HTTP security headers.** The CSP is delivered as a `<meta>` tag
  instead. Clickjacking protection (`frame-ancestors`) isn't possible this way. That risk is low,
  because the app has no one-click destructive actions: deleting a room needs the code typed in.
