-- Step Tracker: accounts, friends, daily steps and leaderboard.
-- Applied to the hosted project on 2026-12-17 (version 20261217214528).

-- One profile per signed-in user.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New walker',
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_at timestamptz not null default now()
);

-- Friendships are stored in both directions so lookups stay simple.
create table public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

-- One row per person per day; the app upserts it whenever new steps arrive.
create table public.daily_steps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  steps integer not null check (steps >= 0),
  source text,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Create a profile automatically on sign-up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', 'New walker'));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is `other` me or one of my friends?
create function public.is_me_or_friend(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select other = auth.uid()
      or exists (select 1 from friendships where user_id = auth.uid() and friend_id = other);
$$;

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.daily_steps enable row level security;

create policy "see self and friends" on public.profiles
  for select to authenticated using (public.is_me_or_friend(id));
create policy "edit own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "see own friendships" on public.friendships
  for select to authenticated using (user_id = auth.uid());
create policy "remove own friendships" on public.friendships
  for delete to authenticated using (user_id = auth.uid());

create policy "see self and friends steps" on public.daily_steps
  for select to authenticated using (public.is_me_or_friend(user_id));
create policy "write own steps" on public.daily_steps
  for insert to authenticated with check (user_id = auth.uid());
create policy "update own steps" on public.daily_steps
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Accept a friend's invite code. Creates the friendship both ways.
create function public.accept_invite(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  inviter uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into inviter from profiles where invite_code = upper(trim(code));
  if inviter is null then raise exception 'Invite code not found'; end if;
  if inviter = auth.uid() then raise exception 'That is your own code'; end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), inviter), (inviter, auth.uid())
  on conflict do nothing;
  return inviter;
end $$;

-- Leaderboard of me and my friends between two dates (inclusive).
create function public.leaderboard(start_day date, end_day date)
returns table (user_id uuid, display_name text, total_steps bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, coalesce(sum(d.steps), 0) as total_steps
  from profiles p
  left join daily_steps d on d.user_id = p.id and d.day between start_day and end_day
  where public.is_me_or_friend(p.id)
  group by p.id, p.display_name
  order by total_steps desc;
$$;

-- Only signed-in users may call these; the sign-up trigger is never callable directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_me_or_friend(uuid) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.leaderboard(date, date) from public, anon;
grant execute on function public.is_me_or_friend(uuid) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.leaderboard(date, date) to authenticated;

-- Push live updates to the app when friends' steps change.
alter publication supabase_realtime add table public.daily_steps;
