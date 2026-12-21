# Data protection file: SecretSanta 2026

Version 1.0 · 21 December 2026 · Owner: the operator named in [src/lib/legal.js](../../src/lib/legal.js)

This is the controller's accountability record (UK GDPR Art. 5(2) and Art. 30; Sri Lanka PDPA
Part I and s.12). It describes what personal data SecretSanta processes, why, on what lawful basis,
who else touches it, how long it is kept, and how it is protected.

---

## 1. The service in one paragraph

SecretSanta is a free, non-commercial web app for organising gift exchanges among friends. A
host creates a "room", shares a code, people join with a display name, names are drawn at random,
and each person privately sees who they buy for. Each person has a wishlist and there is a room chat.
There are no accounts, emails, passwords, payments, adverts, analytics or tracking.

## 2. Roles

| Party | Role | Notes |
|---|---|---|
| The operator (individual) | **Controller** | Decides purposes and means. Not a company. Non-commercial. |
| Supabase Inc. | **Processor** | Database, guest sign-in, realtime. Project `rplzdbdmvjvlhnssqypd`, region eu-west-1 (Ireland), hosted on AWS. |
| GitHub Inc. (Microsoft) | **Hosting provider** | GitHub Pages serves the static website files. It acts as an independent controller for its own security logs. |
| Room hosts | Users | Hosts choose who to invite and can delete their room. They are not controllers of the platform; using it for a private gift exchange is personal/household activity (UK GDPR Art. 2(2)(c)). |

No other recipients. No data is sold or shared for marketing.

## 3. Record of processing activities (ROPA)

| # | Activity | Data subjects | Personal data | Purpose | Lawful basis (UK GDPR / Sri Lanka PDPA) | Retention |
|---|---|---|---|---|---|---|
| 1 | Guest sign-in | Everyone who creates or joins a room | Random user ID (UUID), session tokens, sign-in time; IP address and user agent in Supabase Auth logs | Let a browser return to its rooms without an account; stop impersonation | Art. 6(1)(b) contract / PDPA Sch. I contractual necessity | Guest ID: deleted 7 days after creation if in no room, otherwise with the last room. Logs: provider's short rolling period |
| 2 | Rooms | Host | Room name, description, exchange date, budget, currency, size limit, host's user ID | Run the exchange the host asked for | Art. 6(1)(b) / PDPA contractual necessity | 60 days after exchange date, max 12 months, or earlier if host deletes |
| 3 | Participants | Hosts and guests | Display name (1–40 chars), optional country, join time, user ID | Show who is in the room; run the draw | Art. 6(1)(b) / PDPA contractual necessity | Same as room |
| 4 | The draw | Participants | Giver → recipient pairs | Secret Santa assignment | Art. 6(1)(b) / PDPA contractual necessity | Same as room |
| 5 | Wishlists | Participants | Gift ideas, links, notes, interests, favourite colours | Help their Santa choose a gift | Art. 6(1)(b) / PDPA contractual necessity | Same as room |
| 6 | Chat | Participants | Messages, time, author (hidden from everyone else for anonymous messages) | Let the room coordinate | Art. 6(1)(b) / PDPA contractual necessity | Same as room |
| 7 | Abuse prevention | Everyone | Counts of rooms/messages per user ID per hour | Stop spam and abuse; keep the service available | Art. 6(1)(f) legitimate interests / PDPA Sch. I legitimate interests (see §5) | Uses the data above; no extra store |
| 8 | Website delivery | All visitors | IP address, user agent, requested URL (GitHub's logs) | Serve and secure the website | Art. 6(1)(f) legitimate interests (GitHub's own controller processing) | Per GitHub's privacy statement |
| 9 | Handling requests and incidents | People who contact the operator | Email address, message, what they ask for | Respond to rights requests, complaints, breaches | Art. 6(1)(c) legal obligation | 2 years after the matter is closed, then deleted |

**Not processed:** emails (except people who contact the operator), phone numbers, postal addresses,
payment data, dates of birth, photos, location beyond optional country, special category data
(Art. 9), criminal offence data (Art. 10). Users are told not to post these (Privacy Policy §2,
Terms §5).

**Visit counter:** `public.visit_counts` holds one number per day (times the site was opened). The browser calls `count_visit()` once per page load, sending no identifiers, and nothing is stored on the device, so PECR reg. 6 doesn't apply and no personal data is processed. Supabase's own request logs (activity 8) are unchanged.

**Browser storage (PECR reg. 6):** Supabase session token, and the last-used name and country
(`secretsanta-guest`) in `localStorage`. Both are strictly necessary for the service the user asked
for, so no consent is needed. No cookies, no analytics, no third-party requests (fonts are self-hosted
since 21 Dec 2026; previously loaded from Google Fonts).

## 4. Data inventory (where each field lives)

| Store | Table / key | Fields | Who can read (enforced by database RLS) |
|---|---|---|---|
| Supabase Auth | `auth.users` | id, is_anonymous, created_at, last sign-in | Nobody via the API |
| Supabase DB | `rooms` | name, description, event_date, budget, currency, max_participants, host_user_id, status | Room members |
| | `participants` | name, country, user_id, joined_at | Room members |
| | `assignments` | giver_id, recipient_id | **Only the giver** |
| | `wishlist_items` / `wishlist_profiles` | title, link, note / interests, colours, notes | **Owner and their Santa only** |
| | `messages` | body, anonymous, author_id (null if anonymous) | Room members |
| | `message_authors` | who wrote an anonymous message | **Only the author** |
| | `return_tokens` | SHA-256 of a participant's return code (room code + 8-character personal code; only if they made one) | **Nobody** via the API; used only to move their place to another browser |
| | `return_attempts` | guest ID and time of each wrong return code; deleted after 1 hour | **Nobody** via the API; only used to limit guessing to 10 wrong codes per hour |
| | `room_bans` | guest ID of someone the host removed, and when | **Nobody** via the API; only used to stop them rejoining that room |
| Browser | `localStorage` | session token; last name and country | The user's own browser |

Writes go through `SECURITY DEFINER` functions that check the caller (host-only actions, member-only
actions, rate limits) or tightly scoped RLS policies. See `supabase/migrations/`.

## 5. Legitimate interests assessment (activities 7 and 8)

- **Purpose:** keep the service secure and available, and stop spam and abuse (for example,
  mass room creation).
- **Necessity:** rate limits need to count actions per user, and servers need IP addresses to
  deliver pages and block attacks. There is no less intrusive way to do this.
- **Balancing:** the data is minimal and isn't used for anything else. It isn't combined with
  other data or used to profile anyone, and logs are short-lived. Users would reasonably expect
  any website to do this. Nothing has a legal or similarly significant effect on them.
- **Outcome:** legitimate interests apply. People can object under Art. 21; an objection is
  handled by deleting their room data, as described in [incidents-and-requests.md](incidents-and-requests.md).

## 6. Processors, transfers and safeguards

| Provider | Data | Location | Transfer safeguard | Contract |
|---|---|---|---|---|
| Supabase Inc. | All database and auth data | AWS eu-west-1, Ireland (EU) | UK→EU: UK adequacy regulations for the EEA. Any Supabase access from the US or elsewhere: EU SCCs + UK International Data Transfer Addendum in Supabase's DPA. Sri Lanka→EU: the same binding safeguards (PDPA s.26) | Supabase DPA (**operator to sign and keep a copy**) |
| GitHub Inc. | Visitor IP and request logs | US/global CDN | EU–US Data Privacy Framework + UK Extension (GitHub is certified) | GitHub Terms of Service and Privacy Statement |
| Amazon Web Services | Infrastructure under Supabase | Ireland | Sub-processor under Supabase's DPA | Via Supabase |

## 7. Retention schedule (enforced in code)

| Data | Rule | Mechanism |
|---|---|---|
| Room and everything in it | Deleted 60 days after exchange date, or 12 months after creation, whichever comes first | `public.run_retention()` runs daily at 03:17 UTC via `pg_cron` (job `secretsanta-retention`) |
| Room, on request | Deleted immediately | Host uses "Delete room permanently" (calls `public.delete_room`), or operator deletes on a verified request |
| Guest sign-in IDs | Deleted after 7 days if not in any room | `run_retention()` |
| Supabase/GitHub logs and backups | Provider's rolling period | Provider policy |
| Correspondence about requests/incidents | 2 years after closure | Operator's own mailbox |

Retention values are also shown to users from [src/lib/legal.js](../../src/lib/legal.js). Change both together.

## 8. Security measures (UK GDPR Art. 32; PDPA s.10)

- **Transport:** HTTPS everywhere (GitHub Pages enforces HTTPS with HSTS; Supabase API is TLS only).
- **At rest:** Supabase encrypts databases and backups at rest (AES-256).
- **Access control:** Row Level Security on every table. The public API key is the `anon` key only.
  Visitors with no session can read or change nothing. Signed-in guests can read only rooms they
  belong to. Matches are visible only to the giver, wishlists only to the owner and their Santa,
  and anonymous authors only to themselves.
- **Least privilege:** all privileged actions are server-side functions with `search_path` pinned
  and EXECUTE revoked from `public`/`anon`. Retention can't be called from the API at all.
- **Input limits:** length limits on all text; wishlist links must be `http(s)://`
  (`javascript:` refused); React escapes all user text.
- **Browser hardening:** Content-Security-Policy (scripts only from the site; network only to the
  Supabase project), strict referrer policy, no third-party scripts, fonts or trackers.
- **Abuse limits:** per-user hourly limits on room creation and messages.
- **Secrets:** the Supabase service and secret keys are never in the repo, the website, `.env` or
  CI variables. Commits use a GitHub no-reply email.
- **Testing:** automated database tests (PGlite) and live attack tests. Results are in
  [security-test-report.md](security-test-report.md).
- **Operator account security:** use strong unique passwords and two-factor authentication on
  GitHub and Supabase.

## 9. DPIA screening (UK GDPR Art. 35; ICO screening checklist)

| ICO high-risk indicator | Present? |
|---|---|
| Large-scale processing | No: small friend groups, minimal fields |
| Special category / criminal data | No: not requested; users told not to post it |
| Systematic monitoring, tracking or profiling | No |
| Automated decisions with legal or similar effects | No: random gift pairing only |
| Children's data targeted | No: minimum age 13; under-18s need a parent's permission |
| Innovative technology | No |
| Data matching or combining datasets | No |
| Invisible processing | No: everything is user-entered and explained |
| Denial of a service or opportunity | No |
| Risk of physical harm | Low: the app never asks for addresses; Terms forbid posting them |

**Conclusion:** a full DPIA is not required. Review this if any new data type, provider or
feature is added.

## 10. Children

Minimum age 13 (the UK age for information society services, Data Protection Act 2018 s.9).
Under-18s are asked to get a parent's or guardian's permission (this also matches Sri Lanka's PDPA,
where a child is anyone under 18). The service is not aimed at children and collects no age data.
If the operator learns that a child under 13 has used it, that child's data is deleted (see
[incidents-and-requests.md](incidents-and-requests.md)).

## 11. Representatives (UK/EU GDPR Art. 27)

While the operator is outside the UK and EU, an Art. 27 representative would normally be needed.
SecretSanta relies on the Art. 27(2)(a) exemption, because its processing is:
- **occasional**: a seasonal gift exchange, with data deleted automatically;
- **not large-scale**, and involves **no special category or criminal data**;
- **unlikely to result in a risk** to people's rights, given the minimal fields, strict access
  rules and the DPIA screening above.

This should be reviewed if usage grows substantially. Once the operator lives in the UK, no UK
representative is needed. For EU users the same exemption applies.

## 12. Change log

| Date | Change |
|---|---|
| 21 Dec 2026 | The visit and room totals skip the owner's devices and test runs (a browser flag plus an `x-secretsanta-no-count` request header). No new data is collected. Today's totals were corrected to remove test traffic. |
| 21 Dec 2026 | Return codes: the return link is now the room code plus an 8-character personal code (40 random bits) that can be typed on the "Get back in" page. Wrong codes are counted per guest session in `return_attempts` (deleted after 1 hour) and limited to 10 per hour. Old links still work. Privacy Policy v1.3. |
| 21 Dec 2026 | Return links: a participant can make a private link to get back in from another device. Only its SHA-256 is stored (`return_tokens`), deleted with the participant. Privacy Policy v1.2. |
| 21 Dec 2026 | Daily total of rooms created added to `visit_counts` (one number per day, nothing copied from the room). Shown with visits on the owner's private stats page. |
| 21 Dec 2026 | Added an anonymous daily visit counter (one number per day, no identifiers). Privacy Policy §4 updated. |
| 21 Dec 2026 | Hosts can remove people after the draw (names are redrawn automatically). Removed guests' IDs are kept in `room_bans` so they can't rejoin; deleted with the room. |
| 21 Dec 2026 | First version. Added room deletion and automatic retention. Self-hosted fonts (removed Google Fonts transfer). Added CSP. Published Privacy Policy and Terms. |
