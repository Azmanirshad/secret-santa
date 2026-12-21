// Live security test against the Supabase project in .env, using only the public (anon)
// key, i.e. exactly what any visitor or attacker has. It creates one room named
// "Security test (safe to ignore)" with 4 guest sign-ins, then deletes the room.
// Run: npm run test:live
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
const env = Object.fromEntries(readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_ANON_KEY
// Test rooms don't add to the site's daily room total.
const mk = () => createClient(URL_, KEY, { auth: { persistSession: false }, global: { headers: { 'x-secretsanta-no-count': '1' } } })
const out = []; const ok = (n, c, x = '') => out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? '  — ' + x : ''}`)
const denied = (r) => !!r.error || (Array.isArray(r.data) && r.data.length === 0) || r.count === 0
const deniedStrict = (r) => !!r.error

// ---- 0. public key is only the anon role
const payload = KEY.split('.').length === 3 ? JSON.parse(Buffer.from(KEY.split('.')[1], 'base64url').toString()) : { role: KEY.startsWith('sb_publishable_') ? 'anon' : '?' }
ok('website key is the public anon key (not service_role)', payload.role === 'anon', `role=${payload.role}`)

// ---- 1. no session at all
const nobody = mk()
for (const t of ['rooms', 'participants', 'assignments', 'messages', 'message_authors', 'wishlist_items', 'wishlist_profiles'])
  ok(`no session: cannot read ${t}`, denied(await nobody.from(t).select('*').limit(5)))
ok('no session: cannot create a room', deniedStrict(await nobody.rpc('create_room', { p_name: 'x', p_description: '', p_event_date: '2027-01-01', p_budget: 1, p_currency: 'GBP', p_max_participants: 5, p_host_name: 'x', p_country: '' })))
ok('no session: cannot preview rooms', deniedStrict(await nobody.rpc('room_preview', { p_code: 'AAAAAA' })))
ok('no session: cannot insert rows', deniedStrict(await nobody.from('messages').insert({ room_id: crypto.randomUUID(), body: 'x' })))
ok('no session: cannot run retention', deniedStrict(await nobody.rpc('run_retention')))
const gql = await (await fetch(`${URL_}/graphql/v1`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ __schema { queryType { fields { name } } } }' }) })).json().catch(() => ({}))
const gqlFields = gql?.data?.__schema?.queryType?.fields?.map((f) => f.name).filter((n) => !['node'].includes(n)) ?? []
ok('GraphQL exposes no tables to visitors', gqlFields.length === 0, gqlFields.join(',') || (gql.errors?.[0]?.message ?? 'no data'))
const authAdmin = await fetch(`${URL_}/auth/v1/admin/users`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
ok('auth admin API refused with public key', authAdmin.status === 401 || authAdmin.status === 403, `HTTP ${authAdmin.status}`)

// ---- set up a room with signed-in guests
const [host, bob, cat, eve] = [mk(), mk(), mk(), mk()]
for (const c of [host, bob, cat, eve]) { const { error } = await c.auth.signInAnonymously(); if (error) { console.log('signin failed', error.message); process.exit(1) } }
const date = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10)
const { data: code, error: e1 } = await host.rpc('create_room', { p_name: 'Security test (safe to ignore)', p_description: '', p_event_date: date, p_budget: 20, p_currency: 'GBP', p_max_participants: 10, p_host_name: 'Host', p_country: 'UK' })
ok('set-up: host creates room', !!code && !e1, e1?.message)
await bob.rpc('join_room', { p_code: code, p_name: 'Bob', p_country: 'US' })
await cat.rpc('join_room', { p_code: code, p_name: 'Cat', p_country: 'IN' })
const room = (await host.from('rooms').select('id').eq('code', code).single()).data.id
const bobMe = (await bob.rpc('my_participant_id', { p_room: room })).data
const catMe = (await cat.rpc('my_participant_id', { p_room: room })).data
const hostMe = (await host.rpc('my_participant_id', { p_room: room })).data

// ---- 2. outsider (signed in, not a member) knows the room id
for (const t of ['rooms', 'participants', 'messages', 'wishlist_items', 'wishlist_profiles']) {
  const col = t === 'rooms' ? 'id' : 'room_id'
  ok(`outsider: cannot read ${t} of a room they know the id of`, denied(await eve.from(t).select('*').eq(col, room)))
}
ok('outsider: cannot send a message', deniedStrict(await eve.rpc('send_message', { p_room: room, p_body: 'hi', p_anonymous: false })))
ok('outsider: cannot change room settings', deniedStrict(await eve.rpc('update_room', { p_room: room, p_name: 'pwned', p_description: '', p_event_date: date, p_budget: 1, p_currency: 'GBP', p_max_participants: 10 })))
ok('outsider: cannot remove people', deniedStrict(await eve.rpc('remove_participant', { p_participant: bobMe })))
ok('outsider: cannot close the room', deniedStrict(await eve.rpc('close_room', { p_room: room })))
ok('outsider: cannot delete the room', deniedStrict(await eve.rpc('delete_room', { p_room: room })))
ok('outsider: cannot draw names', deniedStrict(await eve.rpc('draw_names', { p_room: room })))
ok('outsider: cannot add a participant directly', deniedStrict(await eve.from('participants').insert({ room_id: room, name: 'Eve' })))

// ---- 3. members trying to go beyond their rights
ok('guest: cannot draw', deniedStrict(await bob.rpc('draw_names', { p_room: room })))
ok('guest: cannot change settings', deniedStrict(await bob.rpc('update_room', { p_room: room, p_name: 'pwned', p_description: '', p_event_date: date, p_budget: 1, p_currency: 'GBP', p_max_participants: 10 })))
ok('guest: cannot remove others', deniedStrict(await bob.rpc('remove_participant', { p_participant: catMe })))
ok('guest: cannot delete the room', deniedStrict(await bob.rpc('delete_room', { p_room: room })))
ok('guest: cannot update rooms table directly', denied(await bob.from('rooms').update({ status: 'closed' }).eq('id', room).select()))
ok('guest: cannot rename another participant', denied(await bob.from('participants').update({ name: 'X' }).eq('id', catMe).select()))
ok('guest: cannot delete participants directly', denied(await bob.from('participants').delete().eq('id', catMe).select()))
ok('guest: cannot insert messages bypassing checks', deniedStrict(await bob.from('messages').insert({ room_id: room, body: 'forged', anonymous: false, author_id: catMe })))
ok('guest: cannot write to another person\'s wishlist', deniedStrict(await bob.from('wishlist_items').insert({ participant_id: catMe, room_id: room, title: 'forged' })))
ok('guest: javascript: links refused', deniedStrict(await bob.from('wishlist_items').insert({ participant_id: bobMe, room_id: room, title: 'x', link: 'javascript:alert(1)' })))
ok('guest: over-long message refused', deniedStrict(await bob.rpc('send_message', { p_room: room, p_body: 'x'.repeat(1001), p_anonymous: false })))
ok('guest: cannot run retention', deniedStrict(await bob.rpc('run_retention')))
ok('guest: cannot write assignments before draw', deniedStrict(await bob.from('assignments').insert({ room_id: room, giver_id: bobMe, recipient_id: catMe })))

// ---- 4. the draw stays secret
ok('host draws', !(await host.rpc('draw_names', { p_room: room })).error)
for (const [n, c] of [['host', host], ['bob', bob], ['cat', cat], ['outsider', eve]]) {
  const rows = (await c.from('assignments').select('giver_id').eq('room_id', room)).data ?? []
  ok(`${n} sees ${n === 'outsider' ? 'no' : 'only their own'} match`, n === 'outsider' ? rows.length === 0 : rows.length === 1)
}
ok('guest: cannot change their match', denied(await bob.from('assignments').update({ recipient_id: bobMe }).eq('giver_id', bobMe).select()))
ok('guest: cannot delete matches', denied(await bob.from('assignments').delete().eq('room_id', room).select()))
ok('host: cannot read other people\'s matches', ((await host.from('assignments').select('giver_id').eq('room_id', room)).data ?? []).every((r) => r.giver_id === hostMe))
ok('join after the draw refused', deniedStrict(await eve.rpc('join_room', { p_code: code, p_name: 'Eve', p_country: '' })))

// ---- 5. anonymous chat
await cat.rpc('send_message', { p_room: room, p_body: '<img src=x onerror=alert(1)> anonymous', p_anonymous: true })
const anon = (await host.from('messages').select('author_id, anonymous').eq('room_id', room).eq('anonymous', true)).data?.[0]
ok('anonymous message stored without author', anon?.author_id === null)
ok('host cannot find who wrote it', ((await host.from('message_authors').select('*')).data ?? []).length === 0)
ok('other guests cannot find who wrote it', ((await bob.from('message_authors').select('*')).data ?? []).length === 0)

// ---- 6. wishlist visibility after draw
await bob.from('wishlist_items').insert({ participant_id: bobMe, room_id: room, title: 'Socks' })
for (const [n, c] of [['host', host], ['cat', cat]]) {
  const rec = (await c.rpc('my_recipient_id', { p_room: room })).data
  const seen = ((await c.from('wishlist_items').select('id').eq('participant_id', bobMe)).data ?? []).length
  ok(`${n} ${rec === bobMe ? 'is Bob\'s Santa and sees' : 'is not Bob\'s Santa and cannot see'} his wishlist`, rec === bobMe ? seen === 1 : seen === 0)
}

// ---- 6b. removing someone after the draw, and blocking rejoin (second room)
{
  const { data: c2 } = await host.rpc('create_room', { p_name: 'Security test 2 (safe to ignore)', p_description: '', p_event_date: date, p_budget: 10, p_currency: 'GBP', p_max_participants: 4, p_host_name: 'Host', p_country: '' })
  for (const [c, n] of [[bob, 'Bob'], [cat, 'Cat'], [eve, 'Eve']]) await c.rpc('join_room', { p_code: c2, p_name: n, p_country: '' })
  const r2 = (await host.from('rooms').select('id').eq('code', c2).single()).data.id
  const eveMe = (await eve.rpc('my_participant_id', { p_room: r2 })).data
  await host.rpc('draw_names', { p_room: r2 })
  ok('guest: cannot remove others after the draw', deniedStrict(await bob.rpc('remove_participant', { p_participant: eveMe })))
  const rm = await host.rpc('remove_participant', { p_participant: eveMe })
  ok('host removes after draw → names redrawn', rm.data === 'redrawn', rm.error?.message ?? rm.data)
  ok('everyone left still sees exactly one match', (await Promise.all([host, bob, cat].map((c) => c.from('assignments').select('giver_id').eq('room_id', r2)))).every((r) => r.data?.length === 1))
  const room2 = (await host.from('rooms').select('draw_count, status').eq('id', r2).single()).data
  ok('room shows it was redrawn', room2?.draw_count === 2 && room2?.status === 'drawn')
  ok('removed person cannot see the room any more', ((await eve.from('rooms').select('id').eq('id', r2)).data ?? []).length === 0)
  ok('removed person cannot rejoin', /removed you/.test((await eve.rpc('join_room', { p_code: c2, p_name: 'Eve', p_country: '' })).error?.message ?? ''))
  ok('nobody can read the removed list', denied(await host.from('room_bans').select('*')))
  ok('host cannot remove themselves', deniedStrict(await host.rpc('remove_participant', { p_participant: (await host.rpc('my_participant_id', { p_room: r2 })).data })))
  ok('host cannot set the size limit below the people already in', deniedStrict(await host.rpc('update_room', { p_room: r2, p_name: 'x', p_description: '', p_event_date: date, p_budget: 1, p_currency: 'GBP', p_max_participants: 2 })))
  await host.rpc('delete_room', { p_room: r2 })
}

// ---- 6c. return links: get back in from another device
{
  const phone = mk(); await phone.auth.signInAnonymously()
  const bobMatch = (await bob.from('assignments').select('recipient_id').eq('room_id', room).single()).data?.recipient_id
  const { data: tok } = await bob.rpc('create_return_link', { p_room: room })
  ok('member gets a return code: room code + personal code', new RegExp(`^${code}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$`).test(tok ?? ''))
  ok('outsider cannot make a return link', deniedStrict(await eve.rpc('create_return_link', { p_room: room })))
  ok('nobody can read return links', denied(await bob.from('return_tokens').select('*')))
  ok('no session: cannot use a return link', deniedStrict(await nobody.rpc('use_return_link', { p_token: tok })))
  ok('wrong return code refused', (await phone.rpc('use_return_link', { p_token: `${code}-AAAA-AAAA` })).data === null)
  ok('nobody can read wrong tries', denied(await bob.from('return_attempts').select('*')))
  ok('typed codes open the room on a new device', (await phone.rpc('use_return_link', { p_token: tok.toLowerCase().replaceAll('-', ' ') })).data === code)
  ok('new device is now Bob, with his match', (await phone.from('assignments').select('recipient_id').eq('room_id', room).single()).data?.recipient_id === bobMatch)
  ok('old device lost access', ((await bob.from('assignments').select('*').eq('room_id', room)).data ?? []).length === 0)
  ok('same link moves Bob back', (await bob.rpc('use_return_link', { p_token: tok })).data === code && ((await bob.from('assignments').select('*').eq('room_id', room)).data ?? []).length === 1)
  await phone.auth.signOut()
}

// ---- 7. host deletes: everything really goes
const del = await host.rpc('delete_room', { p_room: room })
if (del.error && /function|schema cache/i.test(del.error.message)) {
  ok('host deletes room (needs migration 2)', false, 'delete_room not deployed yet')
  await host.rpc('close_room', { p_room: room })
} else {
  ok('host can delete the room', !del.error, del.error?.message)
  ok('after delete: room gone for host', ((await host.from('rooms').select('id').eq('id', room)).data ?? []).length === 0)
  ok('after delete: room code no longer works', ((await bob.rpc('room_preview', { p_code: code })).data ?? []).length === 0)
}
for (const c of [host, bob, cat, eve]) await c.auth.signOut()
console.log(out.join('\n'))
const fails = out.filter((l) => l.startsWith('FAIL')).length
console.log(`${out.length - fails}/${out.length} passed`)
process.exit(fails ? 1 : 0)
