-- ============================================================================
-- Zipp — migration 03
-- New features: purchasable post borders (preset colors + custom hex),
--               following graph + "Follower Cred", mutual-friend direct chat.
-- Run this whole file once in the Supabase SQL Editor. Safe to re-run.
-- ============================================================================

-- ---- new column: custom post-border color ---------------------------------
alter table public.users add column if not exists pborder_custom_color text;

-- ---- follows ---------------------------------------------------------------
create table if not exists public.follows (
  id            uuid primary key default gen_random_uuid(),
  follower_id   uuid not null references public.users(id) on delete cascade,
  following_id  uuid not null references public.users(id) on delete cascade,
  created_at    timestamptz not null default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists idx_follows_following on public.follows(following_id);
create index if not exists idx_follows_follower  on public.follows(follower_id);

alter table public.follows enable row level security;

drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows for select using (true);

drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows for insert
  with check (follower_id = auth.uid());

drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows for delete
  using (follower_id = auth.uid());

-- ---- messages (direct chat) ------------------------------------------------
create table if not exists public.messages (
  id            uuid primary key default gen_random_uuid(),
  from_user_id  uuid not null references public.users(id) on delete cascade,
  to_user_id    uuid not null references public.users(id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 2000),
  created_at    timestamptz not null default now()
);
create index if not exists idx_messages_pair on public.messages(from_user_id, to_user_id);

alter table public.messages enable row level security;

-- A pair are "mutual" when each follows the other.
create or replace function public.is_mutual(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows where follower_id = a and following_id = b)
     and exists (select 1 from public.follows where follower_id = b and following_id = a);
$$;
grant execute on function public.is_mutual(uuid, uuid) to authenticated;

-- You can only read messages you sent or received.
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

-- You can only send as yourself, and only to a mutual friend.
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert
  with check (from_user_id = auth.uid() and public.is_mutual(auth.uid(), to_user_id));

-- ---- shop: add purchasable post borders ------------------------------------
create or replace function public.buy_shop_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_items jsonb; v_avail integer; v_cost integer;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  v_cost := case p_item
    when 'border_bronze' then 5  when 'border_silver' then 15 when 'border_gold' then 30
    when 'uname_blue'  then 10 when 'uname_red' then 10 when 'uname_purple' then 10 when 'uname_green' then 10
    when 'uname_custom' then 20
    when 'spark_badge' then 20 when 'shroud_skin' then 8 when 'extended_bio' then 25 when 'post_flair' then 35
    when 'pborder_blue' then 6 when 'pborder_pink' then 6 when 'pborder_green' then 6
    when 'pborder_custom' then 18
    else null end;
  if v_cost is null then raise exception 'Unknown item'; end if;

  select shop_items into v_items from public.users where id = v_uid;
  if v_items ? p_item then raise exception 'Already owned'; end if;

  v_avail := public.available_cred(v_uid);
  if v_avail < v_cost then raise exception 'Insufficient Cred'; end if;

  -- username colors are mutually exclusive within their group
  if p_item like 'uname_%' then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into v_items
      from jsonb_array_elements_text(v_items) x where x not like 'uname_%';
  end if;
  -- post borders are mutually exclusive within their group
  if p_item like 'pborder_%' then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into v_items
      from jsonb_array_elements_text(v_items) x where x not like 'pborder_%';
  end if;

  update public.users
    set shop_items = v_items || to_jsonb(p_item), cred = cred - v_cost
    where id = v_uid;
  insert into public.shop_purchases(user_id, item_id, cred_spent) values (v_uid, p_item, v_cost);
end; $$;

grant execute on function public.buy_shop_item(text) to authenticated;

-- ============================================================================
-- Done.
-- ============================================================================
