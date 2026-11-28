-- Daily Turkish, CHARS-1 (28 Nov 2026): two new characters, Simitçi and Şahmeran, can be saved in profiles.avatar.
-- Supabase → SQL Editor → New query → paste → Run. Safe to run again.
-- (Martı, the new A1 character, keeps the A1 id 'a1', so it needs nothing.)

-- Drop whichever check the avatar column has now (its name depends on how it was made), then add the new list.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%avatar%'
  loop
    execute format('alter table public.profiles drop constraint %I', c);
  end loop;
end $$;

alter table public.profiles add constraint profiles_avatar_check
  check (avatar in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'simitci', 'sahmeran'));
