-- Daily Turkish, French edition (turkish/FR.md 8.2): the French flashcard schedules online.
-- Supabase → SQL Editor → New query → paste → Run. Run it AFTER supabase-v2-multilang.sql. Safe to run again.
--
-- The French pair of directions (fc-0042:tr-fr, fc-0042:fr-tr) gets a column of its own, enrollments.cards_fr
-- ({ schema: 1, updated, cards }), because the app's versions up to 1.2 read the cards column with the English pair only
-- and write it back without the keys they don't know. Those versions never select this column, so they can't erase it.
-- turkish-account.js splits the four directions when it writes the row and joins them when it reads it. Until this has
-- run, the row has no cards_fr key: the account code doesn't send it, and the French schedules stay in the browser
-- (and in exported files). The row-level policy "own enrollments" already covers every column of the row.

alter table public.enrollments add column if not exists cards_fr jsonb;
