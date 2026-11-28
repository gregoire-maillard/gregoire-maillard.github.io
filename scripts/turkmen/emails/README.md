# Daily Turkmen emails to learners

Same system as `scripts/turkish/emails/` (MAIL-1): Resend Broadcasts, with a personal unsubscribe link, skipping
anyone who unsubscribed (from this email or from a Daily Turkish one: Resend keeps one unsubscribe per address).

## "Daily Turkmen is now on iPhone" (MAIL-TK)

Only to Daily Turkmen learners who don't have the app yet.

| File | What it is |
|---|---|
| `app-launch.html` | The email, in Daily Turkmen's look (green, carpet border, göl diamonds) |
| `app-launch-users.sql` | The Supabase query: Turkmen learners, minus those who surely have the Turkmen app |
| `send-app-launch.mjs` | Sends a test, uploads them to the Resend segment "Daily Turkmen learners without the app", sends |

The App Store link (id6838563421) is already in the script. Sender: `Daily Turkmen <hello@dailyturkish.app>`, the
domain already verified in Resend (the Turkmen sign-in emails come from it too). To use `@dailyturkmen.app`, first add
and verify that domain in Resend → Domains, then change `FROM`.

Who has the app: both apps write the same `profiles.last_app_at`, so a learner of both courses who used an app may have
only the Daily Turkish one. The query keeps them by default (see the (*) line to leave them out).

1. Resend → API Keys → Create API key, **Full access**.
2. Test: `RESEND_API_KEY=re_xxx node scripts/turkmen/emails/send-app-launch.mjs test you@example.com Grégoire`
3. Supabase → SQL Editor → paste `app-launch-users.sql` → Run → Export → Download CSV (keep it in Downloads).
4. Upload: `RESEND_API_KEY=re_xxx node scripts/turkmen/emails/send-app-launch.mjs upload ~/Downloads/<the file>.csv`
5. Send: `RESEND_API_KEY=re_xxx node scripts/turkmen/emails/send-app-launch.mjs send`, then type `send`.
6. Delete the CSV and the API key.

Personalisation: `{{{contact.first_name|dostum}}}` (first word of the display name, or "dostum", my friend) and
`{{{RESEND_UNSUBSCRIBE_URL}}}`. Keep both as written. A contact already in Resend from the Daily Turkish email keeps
the first name it had.
