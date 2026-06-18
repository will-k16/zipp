-- ============================================================================
-- Zipp — migration 02
-- New features: avatars, username cooldown, custom username color,
--               comments (replies), admin image tools (spoiler).
-- Run this whole file once in the Supabase SQL Editor. Safe to re-run.
-- ============================================================================

-- ---- new columns -----------------------------------------------------------
alter table public.users add column if not exists username_changed_at timestamptz;
alter table public.users add column if not exists uname_custom_color  text;
alter table public.posts add column if not exists spoiler_text         text;

-- ---- comments / replies ----------------------------------------------------
create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  body        text not null check (char_length(body) <= 2000),
  is_anonymous boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists idx_comments_post on public.comments(post_id);

alter table public.comments enable row level security;

drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments for select using (true);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert with check (user_id = auth.uid());

drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete
  using (user_id = auth.uid() or public.is_admin());

-- ---- shop: add the custom username color (20 Cred) -------------------------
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
    else null end;
  if v_cost is null then raise exception 'Unknown item'; end if;

  select shop_items into v_items from public.users where id = v_uid;
  if v_items ? p_item then raise exception 'Already owned'; end if;

  v_avail := public.available_cred(v_uid);
  if v_avail < v_cost then raise exception 'Insufficient Cred'; end if;

  -- all username colors (presets + custom) are mutually exclusive
  if p_item like 'uname_%' then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into v_items
      from jsonb_array_elements_text(v_items) x where x not like 'uname_%';
  end if;

  update public.users
    set shop_items = v_items || to_jsonb(p_item), cred = cred - v_cost
    where id = v_uid;
  insert into public.shop_purchases(user_id, item_id, cred_spent) values (v_uid, p_item, v_cost);
end; $$;

grant execute on function public.buy_shop_item(text) to authenticated;

-- ---- storage: make sure avatar uploads are allowed -------------------------
--   (Profile pictures upload to the "avatars" bucket. Create that bucket in the
--    dashboard with "Public bucket" ON if you haven't already.)
drop policy if exists "zipp upload avatars" on storage.objects;
create policy "zipp upload avatars" on storage.objects
  for insert to authenticated with check ( bucket_id = 'avatars' );

drop policy if exists "zipp read avatars" on storage.objects;
create policy "zipp read avatars" on storage.objects
  for select using ( bucket_id = 'avatars' );

-- ============================================================================
-- Done.
-- ============================================================================
