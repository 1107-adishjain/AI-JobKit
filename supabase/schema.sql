-- JobKit schema. Run once in the Supabase SQL editor.

-- One row per user. New users start with 3 free kits.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  credits integer not null default 3 check (credits >= 0),
  created_at timestamptz not null default now()
);

-- Every generated kit, which doubles as the application tracker.
create table if not exists public.kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null,
  role text not null,
  job_description text not null,
  output jsonb not null,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'followed_up', 'replied', 'rejected')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists kits_user_created on public.kits (user_id, created_at desc);

-- One row per paid Stripe Checkout Session. The unique key makes the
-- webhook idempotent: Stripe retries deliveries, credits are added once.
create table if not exists public.payments (
  stripe_session_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  credits integer not null check (credits > 0),
  amount_total integer not null,
  currency text not null,
  created_at timestamptz not null default now()
);

-- Create the profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Take one credit atomically. Returns the remaining balance, or null when
-- the user has none left, so two parallel requests can't spend the same credit.
create or replace function public.consume_credit(p_user uuid)
returns integer language sql security definer set search_path = public as $$
  update public.profiles set credits = credits - 1
  where id = p_user and credits > 0
  returning credits;
$$;

-- Give a credit back when generation fails after it was taken.
create or replace function public.refund_credit(p_user uuid)
returns void language sql security definer set search_path = public as $$
  update public.profiles set credits = credits + 1 where id = p_user;
$$;

-- Record a payment and add its credits in one transaction. A second call with
-- the same session id inserts nothing and adds nothing.
create or replace function public.grant_purchase(
  p_session text, p_user uuid, p_credits integer, p_amount integer, p_currency text
) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.payments (stripe_session_id, user_id, credits, amount_total, currency)
  values (p_session, p_user, p_credits, p_amount, p_currency)
  on conflict (stripe_session_id) do nothing;
  if not found then
    return false;
  end if;
  update public.profiles set credits = credits + p_credits where id = p_user;
  return true;
end;
$$;

-- Row level security: users only ever see their own rows.
alter table public.profiles enable row level security;
alter table public.kits enable row level security;
alter table public.payments enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "own kits read" on public.kits;
create policy "own kits read" on public.kits for select using (auth.uid() = user_id);
drop policy if exists "own kits insert" on public.kits;
create policy "own kits insert" on public.kits for insert with check (auth.uid() = user_id);
drop policy if exists "own kits update" on public.kits;
create policy "own kits update" on public.kits for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own kits delete" on public.kits;
create policy "own kits delete" on public.kits for delete using (auth.uid() = user_id);

drop policy if exists "own payments" on public.payments;
create policy "own payments" on public.payments for select using (auth.uid() = user_id);

-- Credits change only through the functions above. The server calls them with
-- the service-role key; browsers can't call them directly.
revoke execute on function public.consume_credit(uuid) from public, anon, authenticated;
revoke execute on function public.refund_credit(uuid) from public, anon, authenticated;
revoke execute on function public.grant_purchase(text, uuid, integer, integer, text) from public, anon, authenticated;
