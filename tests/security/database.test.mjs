// Database security tests: runs the real migrations in an in-memory Postgres (PGlite) with
// stand-ins for Supabase's auth schema and roles, then checks every access rule.
// Run: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
const db = new PGlite()
const results = []
const ok = (name, cond, extra = '') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`) }
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create table auth.users (id uuid primary key, is_anonymous boolean not null default true, created_at timestamptz not null default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`)
// Load every migration in order (or the files given on the command line).
const dir = new URL('../../supabase/migrations/', import.meta.url)
const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(dir).filter((f) => f.endsWith('.sql')).sort().map((f) => new URL(f, dir))
for (const f of files) await db.exec(readFileSync(f, 'utf8'))
const users = { host: '11111111-1111-1111-1111-111111111111', bob: '22222222-2222-2222-2222-222222222222', cat: '33333333-3333-3333-3333-333333333333', eve: '44444444-4444-4444-4444-444444444444' }
for (const id of Object.values(users)) await db.query('insert into auth.users (id) values ($1)', [id])
// run a query as a given guest, with RLS applied
async function as(user, sql, params = []) {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [users[user]])
  await db.exec('set role authenticated')
  try { return { rows: (await db.query(sql, params)).rows } } catch (e) { return { error: e.message } } finally { await db.exec('reset role') }
}
const code = (await as('host', `select public.create_room('Test room','', current_date + 4, 25, 'gbp', 20, 'Host', 'UK') as c`)).rows[0].c
ok('create_room returns a 6-char code', /^[A-Z2-9]{6}$/.test(code), code)
ok('room_preview works before joining', (await as('bob', `select * from public.room_preview($1)`, [code.toLowerCase()])).rows[0]?.participant_count === 1)
ok('non-member cannot read the room', (await as('bob', `select * from public.rooms`)).rows.length === 0)
const draw2 = await as('host', `select public.draw_names(id) from public.rooms`)
ok('draw needs 3 people', /at least 3/.test(draw2.error ?? ''), draw2.error)
await as('bob', `select public.join_room($1, 'Bob', 'US')`, [code])
await as('cat', `select public.join_room($1, 'Cat', 'IN')`, [code])
ok('member reads participants', (await as('bob', `select * from public.participants`)).rows.length === 3)
ok('non-member still sees nothing', (await as('eve', `select * from public.participants`)).rows.length === 0)
const room = (await as('host', `select id from public.rooms`)).rows[0].id
ok('guest cannot draw', /Only the host/.test((await as('bob', `select public.draw_names($1)`, [room])).error ?? ''))
ok('guest cannot insert assignments directly', !!(await as('bob', `insert into public.assignments select $1, id, id from public.participants limit 1`, [room])).error)
ok('guest cannot update rooms directly', !!(await as('bob', `update public.rooms set status = 'closed'`)).error)
const d = await as('host', `select public.draw_names($1)`, [room])
ok('host draws', !d.error, d.error ?? '')
for (const u of ['host', 'bob', 'cat']) {
  const r = await as(u, `select * from public.assignments`)
  ok(`${u} sees exactly one assignment (their own)`, r.rows.length === 1)
}
await db.exec('reset role')
const all = (await db.query(`select a.giver_id, a.recipient_id from public.assignments a`)).rows
ok('derangement: 3 givers, 3 distinct recipients, no self', all.length === 3 && new Set(all.map(r => r.recipient_id)).size === 3 && all.every(r => r.giver_id !== r.recipient_id))
// many draws: never a self-match
let selfMatches = 0
for (let i = 0; i < 200; i++) { await as('host', `select public.draw_names($1)`, [room]); const rows = (await db.query(`select * from public.assignments where giver_id = recipient_id`)).rows; selfMatches += rows.length }
ok('200 redraws: no self-matches', selfMatches === 0)
ok('join after draw is refused', /already been drawn/.test((await as('eve', `select public.join_room($1, 'Eve', '')`, [code])).error ?? ''))
// wishlists
await as('bob', `insert into public.wishlist_items (participant_id, room_id, title) values (public.my_participant_id($1), $1, 'Socks')`, [room])
await as('cat', `insert into public.wishlist_items (participant_id, room_id, title) values (public.my_participant_id($1), $1, 'Tea')`, [room])
await as('host', `insert into public.wishlist_items (participant_id, room_id, title) values (public.my_participant_id($1), $1, 'Book')`, [room])
const fake = await as('bob', `insert into public.wishlist_items (participant_id, room_id, title) select id, room_id, 'Hack' from public.participants where name = 'Cat'`)
ok('cannot add items to someone else\'s wishlist', !!fake.error)
const badLink = await as('bob', `insert into public.wishlist_items (participant_id, room_id, title, link) values (public.my_participant_id($1), $1, 'x', 'javascript:alert(1)')`, [room])
ok('javascript: links rejected', !!badLink.error)
for (const u of ['host', 'bob', 'cat']) {
  const mine = (await as(u, `select public.my_participant_id($1) as me, public.my_recipient_id($1) as rec`, [room])).rows[0]
  const items = (await as(u, `select participant_id from public.wishlist_items`)).rows.map(r => r.participant_id)
  ok(`${u} sees only own + recipient wishlist`, items.length === 2 && items.includes(mine.me) && items.includes(mine.rec))
}
// chat anonymity
await as('bob', `select public.send_message($1, 'hello all', false)`, [room])
await as('cat', `select public.send_message($1, 'secret question', true)`, [room])
const msgs = (await as('host', `select author_id, anonymous, body from public.messages order by created_at`)).rows
ok('host sees both messages', msgs.length === 2)
ok('anonymous message has no author', msgs.find(m => m.anonymous)?.author_id === null)
ok('host cannot see who wrote it', (await as('host', `select * from public.message_authors`)).rows.length === 0)
ok('author can see they wrote it', (await as('cat', `select * from public.message_authors`)).rows.length === 1)
ok('non-member cannot send', !!(await as('eve', `select public.send_message($1, 'hi', false)`, [room])).error)
// host controls
ok('guest cannot close room', /Only the host/.test((await as('bob', `select public.close_room($1)`, [room])).error ?? ''))
ok('my_rooms lists rooms', (await as('cat', `select * from public.my_rooms()`)).rows.length === 1)
// samples
const code2 = (await as('eve', `select public.create_room('Solo','', current_date + 4, 10, 'USD', 20, 'Eve', '') as c`)).rows[0].c
const room2 = (await as('eve', `select id from public.rooms`)).rows[0].id
const n = (await as('eve', `select public.add_sample_friends($1) as n`, [room2])).rows[0]?.n
ok('add_sample_friends adds 5', n === 5, String(n))
ok('sample messages seeded', (await as('eve', `select * from public.messages`)).rows.length === 3)
ok('solo draw with samples works', !(await as('eve', `select public.draw_names($1)`, [room2])).error)
const rec = (await as('eve', `select public.my_recipient_id($1) as r`, [room2])).rows[0].r
ok('eve can read her sample recipient wishlist', (await as('eve', `select * from public.wishlist_items where participant_id = $1`, [rec])).rows.length === 2)
ok('rooms isolated between hosts', (await as('host', `select * from public.rooms`)).rows.length === 1)
ok('anon role cannot call functions', !!(await (async () => { await db.exec(`set role anon`); try { await db.query(`select * from public.room_preview('X')`); return null } catch (e) { return e.message } finally { await db.exec('reset role') } })()))
ok('host closes', !(await as('host', `select public.close_room($1)`, [room])).error)
ok('no messages in closed room', /closed/.test((await as('bob', `select public.send_message($1, 'late', false)`, [room])).error ?? ''))
// ---- deletion & retention
ok('guest cannot delete room', /Only the host/.test((await as('bob', `select public.delete_room($1)`, [room])).error ?? ''))
ok('guests cannot run retention', !!(await as('bob', `select public.run_retention()`)).error)
ok('outsider cannot delete room', !!(await as('eve', `select public.delete_room($1)`, [room])).error)
ok('host can delete room', !(await as('host', `select public.delete_room($1)`, [room])).error)
await db.exec('reset role')
ok('room deletion cascades everywhere', Number((await db.query(`select (select count(*) from public.participants where room_id = $1) + (select count(*) from public.assignments where room_id = $1) + (select count(*) from public.messages where room_id = $1) + (select count(*) from public.wishlist_items where room_id = $1) as n`, [room])).rows[0].n) === 0)
await db.query(`update public.rooms set event_date = current_date - 61 where id = $1`, [room2])
await db.query(`insert into auth.users (id, created_at) values ('55555555-5555-5555-5555-555555555555', now() - interval '8 days')`)
const ret = (await db.query(`select public.run_retention() as r`)).rows[0].r
ok('retention deletes rooms 60 days after the exchange', ret.rooms_deleted === 1, JSON.stringify(ret))
ok('retention deletes old guest sign-ins that are in no room', ret.guests_deleted === 1)
ok('retention keeps recent guest sign-ins', Number((await db.query(`select count(*) as n from auth.users where id = $1`, [users.bob])).rows[0].n) === 1)


// ---- removing people (before and after the draw) and blocking rejoin
users.dan = '66666666-6666-6666-6666-666666666666'
await db.query('insert into auth.users (id) values ($1)', [users.dan])
const code3 = (await as('host', `select public.create_room('Removal test','', current_date + 9, 20, 'GBP', 8, 'Host', 'UK') as c`)).rows[0].c
for (const [u, n] of [['bob', 'Bob'], ['cat', 'Cat'], ['dan', 'Dan'], ['eve', 'Eve']]) await as(u, `select public.join_room($1, $2, '')`, [code3, n])
const room3 = (await as('host', `select id from public.rooms where code = $1`, [code3])).rows[0].id
const pid = async (u) => (await as(u, `select public.my_participant_id($1) as p`, [room3])).rows[0].p
const evePid = await pid('eve')
ok('guest cannot remove others', /Only the host/.test((await as('bob', `select public.remove_participant($1)`, [evePid])).error ?? ''))
ok('host removes before draw', (await as('host', `select public.remove_participant($1) as r`, [evePid])).rows?.[0]?.r === 'removed')
ok('removed person cannot rejoin', /removed you/.test((await as('eve', `select public.join_room($1, 'Eve again', '')`, [code3])).error ?? ''))
ok('removed person no longer sees the room', (await as('eve', `select * from public.rooms where id = $1`, [room3])).rows.length === 0)
ok('nobody can read the removed list', !!(await as('host', `select * from public.room_bans`)).error)
ok('host draws with 4 people', !(await as('host', `select public.draw_names($1)`, [room3])).error)
await db.exec('reset role')
const dc = async () => (await db.query(`select status, draw_count from public.rooms where id = $1`, [room3])).rows[0]
ok('draw_count is 1 after first draw', (await dc()).draw_count === 1)
const danPid = await pid('dan')
ok('host removes after draw → names redrawn', (await as('host', `select public.remove_participant($1) as r`, [danPid])).rows?.[0]?.r === 'redrawn')
await db.exec('reset role')
const a3 = (await db.query(`select giver_id, recipient_id from public.assignments where room_id = $1`, [room3])).rows
ok('redraw: 3 matches, all distinct, nobody has themselves', a3.length === 3 && new Set(a3.map((r) => r.recipient_id)).size === 3 && a3.every((r) => r.giver_id !== r.recipient_id))
ok('redraw: nobody still has the removed person', a3.every((r) => r.recipient_id !== danPid && r.giver_id !== danPid))
ok('draw_count is 2 after the redraw', (await dc()).draw_count === 2 && (await dc()).status === 'drawn')
ok('each remaining person sees exactly one new match', (await Promise.all(['host', 'bob', 'cat'].map((u) => as(u, `select * from public.assignments where room_id = $1`, [room3])))).every((r) => r.rows.length === 1))
ok('person removed after the draw cannot rejoin', /removed you/.test((await as('dan', `select public.join_room($1, 'Dan', '')`, [code3])).error ?? ''))
ok('removing down to 2 people reopens the room', (await as('host', `select public.remove_participant($1) as r`, [await pid('bob')])).rows?.[0]?.r === 'reopened')
await db.exec('reset role')
ok('reopened room has no matches and is open', (await dc()).status === 'open' && (await db.query(`select count(*)::int as n from public.assignments where room_id = $1`, [room3])).rows[0].n === 0)
ok('host still cannot be removed', /host can.t be removed/.test((await as('host', `select public.remove_participant(public.my_participant_id($1))`, [room3])).error ?? ''))
ok('member limit: host cannot set it below the current count', /more people than that/.test((await as('host', `select public.update_room($1, 'Removal test', '', current_date + 9, 20, 'GBP', 1)`, [room3])).error ?? ''))

// ---- visit counter
const anonCall = async (sql) => { await db.exec('set role anon'); try { await db.query(sql); return null } catch (e) { return e.message } finally { await db.exec('reset role') } }
ok('visitors (no session) can count a visit', (await anonCall(`select public.count_visit()`)) === null)
await as('bob', `select public.count_visit()`)
await db.exec('reset role')
ok('visit counter adds up per day', (await db.query(`select visits from public.visit_counts where day = (now() at time zone 'utc')::date`)).rows[0]?.visits === 2)
ok('visitors cannot read the counter', !!(await anonCall(`select * from public.visit_counts`)))
ok('guests cannot change the counter', !!(await as('bob', `update public.visit_counts set visits = 999999`)).error)

// ---- private stats page
await db.exec('reset role')
await db.query(`insert into public.stats_access (key_hash) values (sha256(convert_to('test-key-for-stats', 'UTF8')))`)
const anonStats = async (key) => { await db.exec('set role anon'); try { return { rows: (await db.query(`select * from public.visit_stats($1)`, [key])).rows } } catch (e) { return { error: e.message } } finally { await db.exec('reset role') } }
ok('stats: right key returns daily visits', (await anonStats('test-key-for-stats')).rows?.[0]?.visits === 2)
ok('stats: wrong key is refused', /isn.t valid/.test((await anonStats('wrong-key')).error ?? ''))
ok('stats: empty key is refused', !!(await anonStats('')).error)
ok('stats: nobody can read the key table', !!(await as('bob', `select * from public.stats_access`)).error)

// ---- rooms created counter
await db.exec('reset role')
const roomsToday = async () => (await db.query(`select rooms from public.visit_counts where day = (now() at time zone 'utc')::date`)).rows[0]?.rooms ?? 0
const before = await roomsToday()
await as('cat', `select public.create_room('Counter test','', current_date + 3, 5, 'GBP', 5, 'Cat', '')`)
await db.exec('reset role')
ok('creating a room adds 1 to today\'s rooms', (await roomsToday()) === before + 1)
await db.query(`select set_config('request.headers', '{"x-secretsanta-no-count":"1"}', false)`)
await as('cat', `select public.create_room('Test run room','', current_date + 3, 5, 'GBP', 5, 'Cat', '')`)
await db.query(`select set_config('request.headers', '{}', false)`)
ok('rooms made by test runs / the owner are not counted', (await roomsToday()) === before + 1)
const st = (await anonStats('test-key-for-stats')).rows?.[0]
ok('stats include rooms created', st && 'rooms' in st && st.rooms === before + 1)
ok('guests cannot call the room counter directly', !!(await as('bob', `select public.count_room_created()`)).error)

// ---- return links (get back in from another device)
users.fay = '77777777-7777-7777-7777-777777777777'; users.gus = '88888888-8888-8888-8888-888888888888'; users.hal = '99999999-9999-9999-9999-999999999999'
for (const u of ['fay', 'gus', 'hal']) await db.query('insert into auth.users (id) values ($1)', [users[u]])
const code4 = (await as('host', `select public.create_room('Return test','', current_date + 9, 20, 'GBP', 10, 'Host', 'UK') as c`)).rows[0].c
for (const [u, n] of [['bob', 'Bob'], ['cat', 'Cat'], ['eve', 'Eve']]) await as(u, `select public.join_room($1, $2, '')`, [code4, n])
const room4 = (await as('host', `select id from public.rooms where code = $1`, [code4])).rows[0].id
await as('host', `select public.draw_names($1)`, [room4])
const bobMatch = (await as('bob', `select recipient_id from public.assignments where room_id = $1`, [room4])).rows[0].recipient_id
const tok = (await as('bob', `select public.create_return_link($1) as t`, [room4])).rows[0]?.t
ok('member gets a return code: room code + 8-character personal code', new RegExp(`^${code4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$`).test(tok ?? ''))
ok('outsider cannot make a return link', !!(await as('fay', `select public.create_return_link($1)`, [room4])).error)
ok('nobody can read return links', !!(await as('bob', `select * from public.return_tokens`)).error)
ok('visitors (no session) cannot use return links', !!(await (async () => { await db.exec('set role anon'); try { await db.query(`select public.use_return_link($1)`, [tok]) } catch (e) { return e.message } finally { await db.exec('reset role') } })()))
ok('wrong return code refused', (await as('fay', `select public.use_return_link('nope') as c`)).rows?.[0]?.c === null)
ok('wrong tries are not readable', !!(await as('fay', `select * from public.return_attempts`)).error)
ok('typed code works in lower case with spaces', (await as('fay', `select public.use_return_link($1) as c`, [' ' + tok.toLowerCase().replaceAll('-', ' ') + ' '])).rows?.[0]?.c === code4)
ok('new device is now Bob and sees Bob\'s match', (await as('fay', `select recipient_id from public.assignments where room_id = $1`, [room4])).rows?.[0]?.recipient_id === bobMatch)
ok('old device no longer has the room', (await as('bob', `select * from public.rooms where id = $1`, [room4])).rows.length === 0)
ok('same link moves Bob back to the first device', (await as('bob', `select public.use_return_link($1) as c`, [tok])).rows?.[0]?.c === code4 && (await as('bob', `select * from public.assignments where room_id = $1`, [room4])).rows.length === 1)
ok('a browser already in the room as someone else is refused', /already in that room/.test((await as('cat', `select public.use_return_link($1)`, [tok])).error ?? ''))
const tok2 = (await as('bob', `select public.create_return_link($1) as t`, [room4])).rows[0].t
ok('making a new code disables the old one', (await as('gus', `select public.use_return_link($1) as c`, [tok])).rows?.[0]?.c === null && !!tok2)
const hostTok = (await as('host', `select public.create_return_link($1) as t`, [room4])).rows[0].t
await as('gus', `select public.use_return_link($1)`, [hostTok])
ok('host link moves host powers to the new device', !(await as('gus', `select public.draw_names($1)`, [room4])).error)
ok('old host device loses host powers', !!(await as('host', `select public.draw_names($1)`, [room4])).error)
const eveTok = (await as('eve', `select public.create_return_link($1) as t`, [room4])).rows[0].t
await as('gus', `select public.remove_participant(id) from public.participants where room_id = $1 and name = 'Eve'`, [room4])
ok('removed person\'s return code stops working', (await as('hal', `select public.use_return_link($1) as c`, [eveTok])).rows?.[0]?.c === null)
// Old 64-character links made before personal codes still work.
const bobPid = (await db.query(`select id from public.participants where room_id = $1 and name = 'Bob'`, [room4])).rows[0].id
const legacy = 'ab'.repeat(32)
await db.query(`update public.return_tokens set token_hash = sha256(convert_to($1, 'UTF8')) where participant_id = $2`, [legacy, bobPid])
ok('old 64-character links still work', (await as('hal', `select public.use_return_link($1) as c`, [legacy])).rows?.[0]?.c === code4)
// Guessing limit: 10 wrong codes an hour per guest session, then even the right code is refused.
users.ivy = 'aaaaaaaa-0000-0000-0000-00000000000a'; await db.query('insert into auth.users (id) values ($1)', [users.ivy])
for (let i = 0; i < 10; i++) await as('ivy', `select public.use_return_link($1)`, [`${code4}-AAAA-AAA${'ABCDEFGHJK'[i]}`])
ok('11th try within an hour is blocked', /Too many wrong codes/.test((await as('ivy', `select public.use_return_link($1)`, [legacy])).error ?? ''))
await db.query(`update public.return_attempts set at = now() - interval '61 minutes' where user_id = $1`, [users.ivy])
ok('tries reset after an hour', (await as('ivy', `select public.use_return_link($1) as c`, [legacy])).rows?.[0]?.c === code4)
console.log(results.join('\n'))
const failed = results.filter(r => r.startsWith('FAIL')).length
console.log(`${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
