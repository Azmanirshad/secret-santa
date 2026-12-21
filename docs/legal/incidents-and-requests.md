# Incidents and data requests: what to do

Keep this short and practical. When something happens, follow the steps and **write things down
as you go** (dates, what you knew, what you did). The written record is your best defence.

Keep the records **privately** (your own notes or cloud drive), never in this public repo.

---

## A. Personal data breach

A breach is any accidental or unlawful loss, change, disclosure of or access to personal data.
For example: someone finds a way to read other people's matches or wishlists, the Supabase
secret key leaks, the database is deleted by mistake, or your Supabase or GitHub account is taken over.

### First hour: contain
1. **Stop the leak.**
   - Key leaked: in Supabase go to Project Settings → API keys and **rotate the keys**. If it's the
     public key, update the GitHub repo variable `VITE_SUPABASE_ANON_KEY` and redeploy.
   - Account compromised: change the password, sign out all sessions, check 2FA, review
     GitHub/Supabase access logs and collaborators.
   - App bug exposing data: take the site offline (GitHub → Settings → Pages → unpublish, or
     revert the commit) or pause the Supabase project until fixed.
2. **Preserve evidence.** Take screenshots and save logs (Supabase → Logs), the commit that
   caused it, and timestamps.

### Within 24 hours: assess
3. Write down what data was involved, roughly how many people and rooms, when it started and
   ended, and who could have seen it.
4. **Assess the risk to people**, not to you. Names and wishlists exposed to strangers: usually
   low risk. Data linked to real identities, addresses, or anything sensitive: higher.

### Within 72 hours of becoming aware: notify, if required
5. **UK (ICO):** report within 72 hours **unless the breach is unlikely to result in a risk to
   people's rights** (UK GDPR Art. 33). If unsure, report: it can be updated later.
   Report at `ico.org.uk/for-organisations/report-a-breach/` or call the ICO helpline.
6. **Sri Lanka (DPA):** notify the Data Protection Authority as its rules require (PDPA s.23).
   Check dpa.gov.lk for the current form and deadline.
7. **EU users affected:** you may need to notify an EU authority too. Ireland's Data Protection
   Commission is the natural choice because the data is stored there.
8. **Tell affected people without undue delay if the risk is high** (Art. 34). There are no
   emails, so post a notice on the website and ask hosts to tell their rooms. Explain what
   happened, what data, what you've done, what they can do, and how to contact you.

### Afterwards
9. Fix the cause, add a test for it to the security suite, and re-run all tests.
10. **Log every breach, even ones you didn't need to report** (Art. 33(5)): date, facts,
    effects, actions, and why you did or didn't notify.

---

## B. Requests from people about their data

You must reply **within one month** of receiving the request; this can be extended by two more
months for complex cases, if you tell the person within the first month. Requests are free.
They can arrive in any form (email, a chat message, a post), and don't need to use the words
"GDPR" or "subject access".

### 1. Log it
Record the date received, the person's contact details, their room code and name, and what
they're asking for.

### 2. Check it's really them
There are no accounts, so ask for details that only a member of that room would know. For
example: the room code, the display name they used, the room name or exchange date, and an
item on their wishlist. Ask only for what's needed. If you can't confirm who they are, explain
why and don't release the data. Deleting data on request carries less risk than handing it over.

### 3. Find the data
In the Supabase dashboard → SQL editor (it runs with full access, so be careful), for example:

```sql
-- Find the room and the person
select r.id as room_id, r.name, r.event_date, p.id as participant_id, p.name, p.country, p.user_id
from public.rooms r join public.participants p on p.room_id = r.id
where r.code = 'ABC123' and p.name ilike 'Sarah%';

-- Everything about one participant (replace the id)
select 'wish' as kind, title, link, note, created_at from public.wishlist_items where participant_id = '<participant_id>'
union all select 'profile', interests, colours, notes, updated_at from public.wishlist_profiles where participant_id = '<participant_id>'
union all select 'message', body, anonymous::text, '', created_at from public.messages where author_id = '<participant_id>'
union all select 'anon message', m.body, 'true', '', m.created_at from public.message_authors a join public.messages m on m.id = a.message_id where a.participant_id = '<participant_id>';
```

### 4. Respond, depending on what they asked for

| Request | What to do |
|---|---|
| **Access** (Art. 15) | Send their data, for example as a copy of the query results. Also explain the purposes, recipients (Supabase, GitHub), retention and their rights; you can point to the Privacy Policy. Don't include other people's data. In particular, **never reveal who drew them** unless the exchange is over and the giver agrees. Remove the names of other participants unless they're needed. |
| **Correction** (Art. 16) | Most things they can change themselves (wishlist; name by re-joining). Otherwise update the row. |
| **Erasure** (Art. 17) | If they're the host: delete the room in Room settings, or run `delete from public.rooms where id = '<room_id>';`. If they're a guest before the draw: `delete from public.participants where id = '<participant_id>';`. After the draw, removing one person breaks the exchange for others, so explain the options. You can delete their wishlist and messages and replace their name with "Former member", or delete the whole room with the host's agreement. In most cases you should erase: you have no strong reason to keep this data. |
| **Restriction / objection** (Art. 18, 21) | Usually the same outcome as erasure for this service. |
| **Portability** (Art. 20) | Provide the same data as for access, in JSON or CSV. |
| **Child's data** | Delete it. |

### 5. Close it
Record what you did and when you replied. Keep the record for 2 years, then delete it.

---

## C. Complaints and regulator letters

- Reply politely and promptly. Most complaints end when the data is deleted.
- If a regulator contacts you: don't ignore it, keep to their deadline, and send this folder
  ([data-protection-file.md](data-protection-file.md), [security-test-report.md](security-test-report.md)) as evidence of how the service works.
- Consider getting legal advice at that point.

## D. Police or court requests

Only disclose data in response to a valid legal request (a court order, or a lawful request under
DPA 2018 Sch. 2 para. 2 for crime prevention). Disclose the minimum needed and record what was
shared and why. If a request seems suspicious, verify it independently before replying.
