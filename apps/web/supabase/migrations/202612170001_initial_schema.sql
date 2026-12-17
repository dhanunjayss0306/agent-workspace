-- Initial Do4You database. No demo tournaments or scores are inserted.
create table public.volunteer_approvals (
  email text primary key check (email = lower(trim(email))),
  approved_at timestamptz not null default now(),
  source text not null default 'google_form'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  role text not null default 'player' check (role in ('main_admin', 'volunteer_host', 'player')),
  created_at timestamptz not null default now()
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (length(trim(name)) > 0),
  sport text not null unique check (sport in ('cricket', 'badminton', 'football')),
  tournament_format text not null check (tournament_format in ('Knockout', 'Round Robin', 'League', 'Group + Knockout')),
  location text not null default '',
  venue text not null default '',
  start_date date,
  end_date date,
  registration_deadline date,
  max_teams integer not null check (max_teams >= 2),
  team_size integer not null check (team_size >= 1),
  status text not null default 'open' check (status in ('open', 'live', 'completed')),
  organizer_name text not null default '',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null unique references public.tournaments(id) on delete cascade,
  sport text not null check (sport in ('cricket', 'badminton', 'football')),
  side_a text not null check (length(trim(side_a)) > 0),
  side_b text not null check (length(trim(side_b)) > 0),
  rules jsonb not null default '{}'::jsonb,
  round_label text not null default 'Final',
  court_or_ground text not null default '',
  scheduled_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (lower(trim(side_a)) <> lower(trim(side_b)))
);

create table public.match_assignments (
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  team_name text not null check (length(trim(team_name)) > 0),
  captain_name text not null check (length(trim(captain_name)) > 0),
  players text[] not null default '{}',
  status text not null default 'pending' check (status in ('approved', 'pending')),
  created_at timestamptz not null default now()
);

create table public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  revision integer not null check (revision > 0),
  event_id text not null,
  event_type text not null check (event_type in ('start', 'finish', 'rally', 'delivery', 'goal', 'own_goal', 'undo', 'correction')),
  event_data jsonb not null,
  actor_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (match_id, revision),
  unique (match_id, event_id),
  check (event_data ->> 'id' = event_id),
  check (event_data ->> 'type' = event_type),
  check (event_data ->> 'actorId' = actor_id::text)
);

create index match_events_match_revision_idx on public.match_events (match_id, revision);
create index registrations_tournament_idx on public.registrations (tournament_id);
create index match_assignments_user_idx on public.match_assignments (user_id);

create function public.current_user_role() returns text
language sql stable security definer set search_path = public, pg_temp
as $$ select p.role from public.profiles p where p.id = auth.uid() $$;

create function public.is_assigned_to_match(target_match_id uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$ select exists (select 1 from public.match_assignments a where a.match_id = target_match_id and a.user_id = auth.uid()) $$;

create function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  account_email text := lower(trim(coalesce(new.email, '')));
  approved_volunteer boolean;
begin
  select exists (select 1 from public.volunteer_approvals a where a.email = account_email) into approved_volunteer;
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id, account_email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    case when approved_volunteer then 'volunteer_host' else 'player' end
  ) on conflict (id) do update set email = excluded.email;
  if approved_volunteer then delete from public.volunteer_approvals where email = account_email; end if;
  return new;
end;
$$;
create trigger on_auth_user_created_do4you after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

create function public.mark_tournament_live_after_first_event() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.event_type in ('start', 'rally', 'delivery', 'goal', 'own_goal') then
    update public.tournaments t set status = 'live'
    from public.matches m where m.id = new.match_id and t.id = m.tournament_id and t.status = 'open';
  end if;
  return new;
end;
$$;
create trigger on_match_event_mark_tournament_live after insert on public.match_events
  for each row execute procedure public.mark_tournament_live_after_first_event();

create function public.create_tournament_with_match(
  p_name text, p_sport text, p_format text, p_location text, p_venue text,
  p_start_date date, p_end_date date, p_registration_deadline date,
  p_max_teams integer, p_team_size integer, p_organizer_name text,
  p_side_a text, p_side_b text, p_scheduled_at timestamptz
) returns table (new_tournament_id uuid, new_tournament_code text, new_match_id uuid)
language plpgsql security invoker set search_path = public, pg_temp
as $$
declare
  inserted_tournament_id uuid;
  inserted_tournament_code text;
  inserted_match_id uuid;
  sport_code text;
  match_rules jsonb;
begin
  if auth.uid() is null or public.current_user_role() <> 'main_admin' then
    raise exception 'Only the Main Admin can create tournaments.' using errcode = '42501';
  end if;
  if p_sport not in ('cricket', 'badminton', 'football') then
    raise exception 'Choose Cricket, Badminton, or Football.' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_side_a, ''))) = 0 or length(trim(coalesce(p_side_b, ''))) = 0
      or lower(trim(p_side_a)) = lower(trim(p_side_b)) then
    raise exception 'Enter two different participants.' using errcode = '22023';
  end if;
  sport_code := case p_sport when 'cricket' then 'CRI' when 'badminton' then 'BDM' else 'FTB' end;
  match_rules := case p_sport
    when 'badminton' then '{"bestOf":3,"pointsToWin":21,"winBy":2,"maxPoints":30,"initialServer":"A"}'::jsonb
    when 'cricket' then '{"oversPerInnings":10,"wicketsPerInnings":10}'::jsonb
    else '{"durationMinutes":90}'::jsonb
  end;

  insert into public.tournaments (
    code, name, sport, tournament_format, location, venue, start_date, end_date,
    registration_deadline, max_teams, team_size, organizer_name, created_by
  ) values (
    'D4Y-' || sport_code || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    trim(p_name), p_sport, p_format, coalesce(trim(p_location), ''), coalesce(trim(p_venue), ''),
    p_start_date, p_end_date, p_registration_deadline, p_max_teams, p_team_size,
    coalesce(trim(p_organizer_name), ''), auth.uid()
  ) returning id, code into inserted_tournament_id, inserted_tournament_code;
  insert into public.matches (
    tournament_id, sport, side_a, side_b, rules, round_label, court_or_ground,
    scheduled_at, created_by
  ) values (
    inserted_tournament_id, p_sport, trim(p_side_a), trim(p_side_b), match_rules,
    'Final', coalesce(trim(p_venue), ''), p_scheduled_at, auth.uid()
  ) returning id into inserted_match_id;
  return query select inserted_tournament_id, inserted_tournament_code, inserted_match_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.tournaments enable row level security;
alter table public.matches enable row level security;
alter table public.match_assignments enable row level security;
alter table public.registrations enable row level security;
alter table public.match_events enable row level security;
alter table public.volunteer_approvals enable row level security;

create policy "Profiles are visible to the account owner and admins" on public.profiles
  for select to authenticated using (id = auth.uid() or public.current_user_role() = 'main_admin');

create policy "Tournaments are public" on public.tournaments for select to anon, authenticated using (true);
create policy "Main Admin creates tournaments" on public.tournaments for insert to authenticated
  with check (public.current_user_role() = 'main_admin' and created_by = auth.uid());
create policy "Main Admin updates tournaments" on public.tournaments for update to authenticated
  using (public.current_user_role() = 'main_admin') with check (public.current_user_role() = 'main_admin');
create policy "Main Admin deletes tournaments" on public.tournaments for delete to authenticated
  using (public.current_user_role() = 'main_admin');

create policy "Matches are public" on public.matches for select to anon, authenticated using (true);
create policy "Main Admin creates matches" on public.matches for insert to authenticated
  with check (public.current_user_role() = 'main_admin' and created_by = auth.uid());
create policy "Main Admin updates matches" on public.matches for update to authenticated
  using (public.current_user_role() = 'main_admin') with check (public.current_user_role() = 'main_admin');
create policy "Main Admin deletes matches" on public.matches for delete to authenticated
  using (public.current_user_role() = 'main_admin');

create policy "Users and admins read match assignments" on public.match_assignments for select to authenticated
  using (user_id = auth.uid() or public.current_user_role() = 'main_admin');
create policy "Main Admin assigns volunteer hosts" on public.match_assignments for insert to authenticated
  with check (
    public.current_user_role() = 'main_admin' and assigned_by = auth.uid()
    and exists (select 1 from public.profiles p where p.id = user_id and p.role = 'volunteer_host')
  );
create policy "Main Admin removes volunteer assignments" on public.match_assignments for delete to authenticated
  using (public.current_user_role() = 'main_admin');

create policy "Registrations are public" on public.registrations for select to anon, authenticated using (true);
create policy "Players submit their own registrations" on public.registrations for insert to authenticated
  with check (user_id = auth.uid() and public.current_user_role() = 'player');
create policy "Main Admin updates registrations" on public.registrations for update to authenticated
  using (public.current_user_role() = 'main_admin') with check (public.current_user_role() = 'main_admin');
create policy "Main Admin deletes registrations" on public.registrations for delete to authenticated
  using (public.current_user_role() = 'main_admin');

create policy "Match event ledger is public" on public.match_events for select to anon, authenticated using (true);
create policy "Only admins and assigned hosts append match events" on public.match_events for insert to authenticated
  with check (
    actor_id = auth.uid() and (
      public.current_user_role() = 'main_admin'
      or (public.current_user_role() = 'volunteer_host' and public.is_assigned_to_match(match_id))
    )
  );

grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_assigned_to_match(uuid) to authenticated;
grant execute on function public.create_tournament_with_match(text, text, text, text, text, date, date, date, integer, integer, text, text, text, timestamptz) to authenticated;
grant select on public.tournaments, public.matches, public.registrations, public.match_events to anon, authenticated;
grant select on public.profiles, public.match_assignments to authenticated;
grant insert, update, delete on public.tournaments, public.matches to authenticated;
grant insert, update, delete on public.match_assignments, public.registrations to authenticated;
grant insert on public.match_events to authenticated;

do $$
declare table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['tournaments', 'matches', 'registrations', 'match_events', 'profiles', 'match_assignments'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
          and schemaname = 'public' and tablename = table_name) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end;
$$;
