-- Gate Rush accounts: a nickname + a password the player chooses, so their progress follows
-- them to any browser. No email. Run this once in the Supabase SQL Editor of the same project
-- as the leaderboard (gate-rush-leaderboard.sql). Running it again is safe.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.gate_rush_accounts (
  nick          text primary key,
  pass_hash     text not null,                          -- bcrypt, never the password itself
  token         uuid not null default gen_random_uuid(), -- what a signed-in browser keeps
  player        uuid,                                   -- the leaderboard player id
  save          jsonb,                                  -- the whole game save
  fails         integer not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists gate_rush_accounts_nick_ci on public.gate_rush_accounts (lower(nick));
create unique index if not exists gate_rush_accounts_token on public.gate_rush_accounts (token);

-- Players never read the table directly: only through the four functions below.
alter table public.gate_rush_accounts enable row level security;
revoke all on public.gate_rush_accounts from anon, authenticated;

-- Create an account for a nickname. Errors come back as {"error": ...} so a failed attempt is still recorded.
create or replace function public.gate_rush_register(p_nick text, p_pass text, p_player uuid, p_save jsonb)
returns json
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_nick  text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
  v_token uuid;
begin
  if char_length(v_nick) < 2 or char_length(v_nick) > 16 or v_nick ~ '[[:cntrl:]<>"\\/]' then
    return json_build_object('error', 'invalid nickname');
  end if;
  if p_pass is null or char_length(p_pass) < 4 or char_length(p_pass) > 64 then
    return json_build_object('error', 'invalid password');
  end if;
  if p_save is not null and pg_column_size(p_save) > 200000 then
    return json_build_object('error', 'save too big');
  end if;
  if exists (select 1 from public.gate_rush_accounts where lower(nick) = lower(v_nick)) then
    return json_build_object('error', 'taken');
  end if;
  insert into public.gate_rush_accounts (nick, pass_hash, player, save)
  values (v_nick, crypt(p_pass, gen_salt('bf', 8)), p_player, p_save)
  returning token into v_token;
  return json_build_object('nick', v_nick, 'token', v_token);
end;
$$;

-- Sign in. Five wrong passwords in a row lock the account for 5 minutes.
create or replace function public.gate_rush_login(p_nick text, p_pass text)
returns json
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_row public.gate_rush_accounts%rowtype;
begin
  select * into v_row from public.gate_rush_accounts
   where lower(nick) = lower(btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'))) for update;
  if not found then return json_build_object('error', 'wrong'); end if;
  if v_row.locked_until is not null and v_row.locked_until > now() then
    return json_build_object('error', 'locked');
  end if;
  if v_row.pass_hash <> crypt(coalesce(p_pass, ''), v_row.pass_hash) then
    update public.gate_rush_accounts
       set fails = v_row.fails + 1,
           locked_until = case when v_row.fails + 1 >= 5 then now() + interval '5 minutes' else null end
     where nick = v_row.nick;
    return json_build_object('error', 'wrong');
  end if;
  update public.gate_rush_accounts set fails = 0, locked_until = null where nick = v_row.nick;
  return json_build_object('nick', v_row.nick, 'token', v_row.token, 'save', v_row.save);
end;
$$;

-- Save the progress of a signed-in browser.
create or replace function public.gate_rush_sync(p_token uuid, p_save jsonb)
returns json
language plpgsql volatile security definer
set search_path = public
as $$
begin
  if p_save is null or pg_column_size(p_save) > 200000 then return json_build_object('error', 'invalid'); end if;
  update public.gate_rush_accounts set save = p_save, updated_at = now() where token = p_token;
  if not found then return json_build_object('error', 'signed out'); end if;
  return json_build_object('ok', true);
end;
$$;

-- Load the progress of a signed-in browser (to continue on another one).
create or replace function public.gate_rush_load(p_token uuid)
returns json
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_row public.gate_rush_accounts%rowtype;
begin
  select * into v_row from public.gate_rush_accounts where token = p_token;
  if not found then return json_build_object('error', 'signed out'); end if;
  return json_build_object('nick', v_row.nick, 'save', v_row.save);
end;
$$;

revoke all on function public.gate_rush_register(text, text, uuid, jsonb) from public;
revoke all on function public.gate_rush_login(text, text) from public;
revoke all on function public.gate_rush_sync(uuid, jsonb) from public;
revoke all on function public.gate_rush_load(uuid) from public;
grant execute on function public.gate_rush_register(text, text, uuid, jsonb) to anon, authenticated;
grant execute on function public.gate_rush_login(text, text) to anon, authenticated;
grant execute on function public.gate_rush_sync(uuid, jsonb) to anon, authenticated;
grant execute on function public.gate_rush_load(uuid) to anon, authenticated;

-- To delete an account (e.g. an inappropriate nickname):
--   delete from public.gate_rush_accounts where nick = 'TheirNickname';
-- To reset a forgotten password, delete the account; the player keeps their progress on their
-- own browser and can create the account again.
