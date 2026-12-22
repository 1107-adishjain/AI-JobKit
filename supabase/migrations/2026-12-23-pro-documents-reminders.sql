-- Run once in the Supabase SQL editor (after schema.sql). Safe to run again.

-- Buying any pack makes the account Pro: tailored resume + cover letter PDFs unlock.
alter table public.profiles add column if not exists is_pro boolean not null default false;

-- The tailored resume generated for a kit (cached, so the PDF is free to re-download).
alter table public.kits add column if not exists tailored_resume jsonb;

-- Follow-up reminder emails: when each one was sent, so a reminder goes out once.
alter table public.kits add column if not exists reminder_day3_sent_at timestamptz;
alter table public.kits add column if not exists reminder_day7_sent_at timestamptz;

-- Users may change only a kit's status and sent time. Everything else (the kit
-- itself, the tailored resume, reminder bookkeeping) is written by the server.
revoke update on public.kits from authenticated;
grant update (status, sent_at) on public.kits to authenticated;

-- A purchase now also turns on Pro.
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
  update public.profiles set credits = credits + p_credits, is_pro = true where id = p_user;
  return true;
end;
$$;
revoke execute on function public.grant_purchase(text, uuid, integer, integer, text) from public, anon, authenticated;
