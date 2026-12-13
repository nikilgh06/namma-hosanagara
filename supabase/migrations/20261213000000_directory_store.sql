begin;

-- Keep the app's existing document format during the move off local disk.
-- The revision guards each read-modify-write across function instances.
create table if not exists public.directory_store (
  id integer primary key check (id = 1),
  revision uuid not null default gen_random_uuid(),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

alter table public.directory_store enable row level security;
revoke all on public.directory_store from public, anon, authenticated, service_role;
grant select, update on public.directory_store to service_role;

insert into public.directory_store (id, state) values (1, '{}') on conflict do nothing;

create table if not exists public.directory_rate_limits (
  key text primary key,
  hits bigint not null,
  reset_at timestamptz not null
);

create index if not exists directory_rate_limits_reset_at_idx
  on public.directory_rate_limits (reset_at);

alter table public.directory_rate_limits enable row level security;
revoke all on public.directory_rate_limits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.directory_rate_limits to service_role;

create or replace function public.take_directory_rate_limit(
  p_key text, p_limit integer, p_window_ms integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  current_time_at timestamptz := clock_timestamp();
  current_hits bigint;
begin
  if random() < 0.01 then
    delete from public.directory_rate_limits where key in (
      select key from public.directory_rate_limits
      where reset_at <= current_time_at
      order by reset_at limit 200 for update skip locked
    );
  end if;

  insert into public.directory_rate_limits as bucket (key, hits, reset_at)
  values (p_key, 1, current_time_at + p_window_ms * interval '1 millisecond')
  on conflict (key) do update set
    hits = case when bucket.reset_at <= current_time_at then 1 else bucket.hits + 1 end,
    reset_at = case when bucket.reset_at <= current_time_at then excluded.reset_at else bucket.reset_at end
  returning hits into current_hits;

  return current_hits <= p_limit;
end;
$$;

revoke all on function public.take_directory_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.take_directory_rate_limit(text, integer, integer) to service_role;

commit;
