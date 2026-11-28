-- Daily Turkmen: who gets the "now on iPhone" email (MAIL-TK).
-- Supabase → SQL Editor → New query → paste → Run → Export → Download CSV.
-- Read-only: it changes nothing.
--
-- KEEP THE CSV OUT OF THIS REPO. The repo is public (GitHub Pages), so a CSV of e-mail
-- addresses committed here would be published. Leave it in Downloads and delete it afterwards.
--
-- One row per Daily Turkmen learner (a row in public.enrollments with lang = 'tk') whose email is confirmed,
-- who doesn't have the Daily Turkmen app yet.
--
-- "Has the app": both iPhone apps write the same column, public.profiles.last_app_at (MAIL-2), so it can't say WHICH
-- app was used. This query reads it like this:
--   · last_app_at set and no Turkish course (no 'tr' row)  → it can only be the Daily Turkmen app: left out.
--   · last_app_at set and a Turkish course too             → maybe only the Daily Turkish app: KEPT (they get it).
--     To leave those out as well, remove the two dashes in front of the line marked (*) below.
-- The column `why` says which case each row is; the send script reads only email and first_name.

select
  u.email,
  coalesce(split_part(btrim(p.display_name), ' ', 1), '') as first_name,
  case when p.last_app_at is not null then 'also learns Turkish, used an app (maybe Daily Turkish only)'
       else 'no app used' end as why
from public.enrollments e
join auth.users u on u.id = e.user_id
left join public.profiles p on p.user_id = u.id
where e.lang = 'tk'
  and u.email is not null
  and u.email_confirmed_at is not null
  and u.deleted_at is null
  and coalesce(u.is_anonymous, false) = false
  -- Leave out whoever surely has the Daily Turkmen app:
  and not (
    (p.last_app_at is not null or u.raw_user_meta_data ->> 'signup_platform' = 'ios-app')
    and not exists (select 1 from public.enrollments t where t.user_id = u.id and t.lang = 'tr')
  )
  -- (*) and p.last_app_at is null
order by u.created_at;

-- Before exporting, to see the numbers (run on its own):
-- select
--   count(*)                                                                    as turkmen_learners,
--   count(*) filter (where p.last_app_at is not null and not exists
--     (select 1 from public.enrollments t where t.user_id = e.user_id and t.lang = 'tr')) as surely_have_turkmen_app,
--   count(*) filter (where p.last_app_at is not null and exists
--     (select 1 from public.enrollments t where t.user_id = e.user_id and t.lang = 'tr')) as unsure_also_turkish
-- from public.enrollments e left join public.profiles p using (user_id)
-- where e.lang = 'tk';
