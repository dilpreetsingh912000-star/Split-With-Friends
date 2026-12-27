-- Split with friends: database setup for Supabase.
-- Paste the whole file into Supabase > SQL Editor and press Run, once, on a new project.
-- It follows docs/DATA.md. If any part fails, nothing is created.
-- There are no passwords or keys in this file.

begin;

-- ---------- Tables ----------

create table public.trips (
  code        text primary key check (code ~ '^[A-Za-z0-9_-]{22,64}$'),
  name        text not null check (char_length(trim(name)) between 1 and 40),
  creator     uuid not null default auth.uid(),
  created_at  timestamptz not null default now()
);

create table public.friends (
  id         uuid primary key default gen_random_uuid(),
  trip_code  text not null references public.trips on delete cascade,
  name       text not null check (char_length(trim(name)) between 1 and 24),
  upi_id     text check (upi_id ~ '^[A-Za-z0-9._-]{2,255}@[A-Za-z0-9.-]{2,64}$'),
  picked_by  uuid,
  unique (trip_code, id),
  unique (trip_code, picked_by)          -- one name per phone per trip
);
create unique index friends_name_once on public.friends (trip_code, lower(trim(name)));

create table public.expenses (
  id             uuid primary key default gen_random_uuid(),
  trip_code      text not null references public.trips on delete cascade,
  title          text not null check (char_length(trim(title)) between 1 and 60),
  amount         integer not null check (amount between 1 and 10000000),   -- whole rupees
  paid_by        uuid not null,
  split_between  uuid[] not null check (cardinality(split_between) >= 1),
  turn           integer not null default 0 check (turn >= 0),
  added_by       uuid not null default auth.uid(),
  added_at       timestamptz not null default now(),
  foreign key (trip_code, paid_by) references public.friends (trip_code, id)
);
create index on public.expenses (trip_code);

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  trip_code    text not null references public.trips on delete cascade,
  from_friend  uuid not null,
  to_friend    uuid not null,
  amount       integer not null check (amount > 0),
  marked_by    uuid not null default auth.uid(),
  marked_at    timestamptz not null default now(),
  check (from_friend <> to_friend),
  foreign key (trip_code, from_friend) references public.friends (trip_code, id),
  foreign key (trip_code, to_friend)   references public.friends (trip_code, id)
);
create index on public.payments (trip_code);

create table public.visitors (
  trip_code     text not null references public.trips on delete cascade,
  phone         uuid not null,
  first_opened  timestamptz not null default now(),
  primary key (trip_code, phone)
);

-- ---------- Questions the rules ask ----------

create function public.is_visitor(code_in text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.visitors v where v.trip_code = code_in and v.phone = auth.uid());
$$;

create function public.is_creator(code_in text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trips t where t.code = code_in and t.creator = auth.uid());
$$;

create function public.is_person(code_in text, friend_in uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friends f
                 where f.trip_code = code_in and f.id = friend_in and f.picked_by = auth.uid());
$$;

-- ---------- Actions that need their own checks ----------

-- Opening a trip link. This is the only way to become a visitor of someone else's trip.
create function public.open_trip(code_in text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.trips where code = code_in) then
    return false;
  end if;
  insert into public.visitors (trip_code, phone) values (code_in, auth.uid()) on conflict do nothing;
  return true;
end $$;

-- "That's me". Works only on a name nobody has picked.
create function public.pick_name(friend_in uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.friends set picked_by = auth.uid()
   where id = friend_in and picked_by is null and public.is_visitor(trip_code);
  return found;
end $$;

-- The creator frees a name. The old UPI ID goes too, so the next person cannot inherit it.
create function public.free_name(friend_in uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.friends set picked_by = null, upi_id = null
   where id = friend_in and public.is_creator(trip_code) and picked_by is distinct from auth.uid();
  return found;
end $$;

-- Add, change or remove (send an empty value) a UPI ID.
create function public.set_upi(friend_in uuid, upi_in text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.friends set upi_id = nullif(trim(upi_in), '')
   where id = friend_in and (picked_by = auth.uid() or public.is_creator(trip_code));
  return found;
end $$;

-- The creator of a trip is its first visitor.
create function public.add_creator_as_visitor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.visitors (trip_code, phone) values (new.code, new.creator);
  return new;
end $$;
create trigger trips_creator_visits after insert on public.trips
  for each row execute function public.add_creator_as_visitor();

-- Everyone in "split between" must belong to this trip, once each.
create function public.check_split() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.friends
    where trip_code = new.trip_code and id = any (new.split_between) for share;
  if (select count(*) from public.friends
       where trip_code = new.trip_code and id = any (new.split_between))
     <> cardinality(new.split_between) then
    raise exception 'Split between must list people from this trip, once each';
  end if;
  return new;
end $$;
create trigger expenses_check_split before insert or update on public.expenses
  for each row execute function public.check_split();

-- A friend who shares an expense cannot be removed. (Deleting the whole trip is still allowed.)
create function public.keep_used_friends() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.trips where code = old.trip_code)
     and exists (select 1 from public.expenses
                  where trip_code = old.trip_code and old.id = any (split_between)) then
    raise exception 'This friend is part of an expense';
  end if;
  return old;
end $$;
create trigger friends_keep_used before delete on public.friends
  for each row execute function public.keep_used_friends();

-- ---------- Who can do what ----------

alter table public.trips    enable row level security;
alter table public.friends  enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.visitors enable row level security;

-- Start from nothing, then allow only what docs/DATA.md allows.
revoke all on public.trips, public.friends, public.expenses, public.payments, public.visitors
  from public, anon, authenticated;

grant select, delete on public.trips to authenticated;
grant insert (code, name) on public.trips to authenticated;
grant update (name) on public.trips to authenticated;

grant select, delete on public.friends to authenticated;
grant insert (id, trip_code, name) on public.friends to authenticated;

grant select, delete on public.expenses to authenticated;
grant insert (id, trip_code, title, amount, paid_by, split_between, turn) on public.expenses to authenticated;
grant update (title, amount, paid_by, split_between) on public.expenses to authenticated;

grant select, delete on public.payments to authenticated;
grant insert (id, trip_code, from_friend, to_friend, amount) on public.payments to authenticated;

grant select on public.visitors to authenticated;

create policy see on public.trips for select to authenticated
  using (creator = auth.uid() or public.is_visitor(code));
create policy add on public.trips for insert to authenticated
  with check (creator = auth.uid());
create policy change on public.trips for update to authenticated
  using (creator = auth.uid()) with check (creator = auth.uid());
create policy remove on public.trips for delete to authenticated
  using (creator = auth.uid());

create policy see on public.friends for select to authenticated
  using (public.is_visitor(trip_code));
create policy add on public.friends for insert to authenticated
  with check (public.is_visitor(trip_code));
create policy remove on public.friends for delete to authenticated
  using (public.is_creator(trip_code) and picked_by is distinct from auth.uid());

create policy see on public.expenses for select to authenticated
  using (public.is_visitor(trip_code));
create policy add on public.expenses for insert to authenticated
  with check (public.is_visitor(trip_code) and added_by = auth.uid());
create policy change on public.expenses for update to authenticated
  using (added_by = auth.uid() or public.is_creator(trip_code))
  with check (public.is_visitor(trip_code));
create policy remove on public.expenses for delete to authenticated
  using (added_by = auth.uid() or public.is_creator(trip_code));

create policy see on public.payments for select to authenticated
  using (public.is_visitor(trip_code));
create policy add on public.payments for insert to authenticated
  with check (public.is_visitor(trip_code)
              and (public.is_creator(trip_code) or public.is_person(trip_code, to_friend)));
create policy remove on public.payments for delete to authenticated
  using (public.is_creator(trip_code) or public.is_person(trip_code, to_friend));

create policy see_own on public.visitors for select to authenticated
  using (phone = auth.uid());

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.is_visitor(text), public.is_creator(text), public.is_person(text, uuid),
  public.open_trip(text), public.pick_name(uuid), public.free_name(uuid), public.set_upi(uuid, text)
  to authenticated;

commit;
