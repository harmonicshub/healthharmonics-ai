-- Run in the Supabase SQL Editor. This read-only query returns one aggregate row.
-- Pilot membership means signup attribution through the Aba link, not residence.
with pilot_accounts as (
  select id, created_at, email_confirmed_at
  from auth.users
  where raw_user_meta_data ->> 'hh_pilot' = 'aba'
),
activity as (
  select usage.user_id,
         count(*) as chat_days,
         sum(usage.requests) as requests,
         coalesce(sum(usage.requests) filter (where usage.day >= current_date - 6), 0) as requests_last_7_days
  from public.hh_usage as usage
  join pilot_accounts on pilot_accounts.id = usage.user_id
  group by usage.user_id
)
select count(*) as registrations,
       count(*) filter (where pilot_accounts.created_at >= now() - interval '7 days') as registrations_last_7_days,
       count(pilot_accounts.email_confirmed_at) as confirmed_accounts,
       count(activity.user_id) as accounts_with_chat_requests,
       count(*) filter (where activity.chat_days >= 2) as accounts_returning_on_another_day,
       count(*) filter (where activity.requests_last_7_days > 0) as active_chat_accounts_last_7_days,
       coalesce(sum(activity.requests), 0) as chat_requests,
       coalesce(sum(activity.requests_last_7_days), 0) as chat_requests_last_7_days
from pilot_accounts
left join activity on activity.user_id = pilot_accounts.id;
